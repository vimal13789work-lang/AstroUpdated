/**
 * Dual-Engine Offline Ephemeris Manager
 *
 * Manages the user's choice between:
 *  - 'low'  (Default): Built-in `astronomy-engine` (NASA VSOP87 + IAU 2000B, ~120 KB, MIT, instant offline)
 *  - 'high' (Optional): Downloadable Swiss Ephemeris WASM + JPL DE431 `.se1` tables (~2.72 MB, milliarcsecond)
 *
 * When the user opts in to the High Size Engine, this module streams the 3 static
 * files from `/ephemeris/*` with byte-accurate download progress, persists them in
 * browser Cache Storage (with IndexedDB fallback), and thereafter initializes and runs
 * Swiss Ephemeris 100% OFFLINE directly from local browser storage with zero network calls.
 */

import {
  type AyanamsaSystem,
  type LunarNodeMode,
  getCustomAyanamsaOffsetDeg,
} from './jyotishCore';

export type AstroEngineTier = 'low' | 'high';

export interface SwissEphPackFileSpec {
  id: 'runtime' | 'wasm' | 'data';
  filename: string;
  url: string;
  mimeType: string;
  expectedBytes: number;
  labelEn: string;
  labelHi: string;
}

export const SWISS_EPH_PACK_VERSION = '2.10.03-de431-1800-2399';
export const SWISS_EPH_CACHE_NAME = 'astropi-swisseph-pack-v1';
const IDB_NAME = 'astropi_swisseph_offline_v1';
const IDB_STORE = 'pack_files';

export const STORAGE_ASTRO_ENGINE_TIER_KEY = 'astropi_astro_engine_tier_v1';
export const STORAGE_SWISSEPH_META_KEY = 'astropi_swisseph_pack_meta_v1';

export const SWISS_EPH_FILES: readonly SwissEphPackFileSpec[] = [
  {
    id: 'runtime',
    filename: 'swisseph.js',
    url: '/ephemeris/swisseph.js',
    mimeType: 'application/javascript',
    expectedBytes: 74272,
    labelEn: 'WebAssembly Runtime Loader',
    labelHi: 'वेब-असेंबली रनटाइम लोडर',
  },
  {
    id: 'wasm',
    filename: 'swisseph.wasm',
    url: '/ephemeris/swisseph.wasm',
    mimeType: 'application/wasm',
    expectedBytes: 561871,
    labelEn: 'Swiss Ephemeris Core Engine',
    labelHi: 'स्विस इफेमेरिस कोर बाइनरी',
  },
  {
    id: 'data',
    filename: 'swisseph.data',
    url: '/ephemeris/swisseph.data',
    mimeType: 'application/octet-stream',
    expectedBytes: 2151204,
    labelEn: 'JPL DE431 Ephemeris Tables (1800–2399)',
    labelHi: 'JPL DE431 ग्रह व चन्द्र तालिकाएँ (1800–2399)',
  },
] as const;

export const SWISS_EPH_EXPECTED_TOTAL_BYTES = SWISS_EPH_FILES.reduce(
  (sum, f) => sum + f.expectedBytes,
  0
);

export type DownloadStage =
  | 'idle'
  | 'downloading'
  | 'initializing'
  | 'ready'
  | 'error';

export interface SwissEphDownloadProgress {
  stage: DownloadStage;
  loadedBytes: number;
  totalBytes: number;
  percent: number;
  currentFileEn: string;
  currentFileHi: string;
  currentFileIndex: number;
  totalFiles: number;
  errorMessage?: string;
}

export interface SwissEphStoredMeta {
  version: string;
  downloadedAt: string;
  totalBytes: number;
}

export interface HighPrecisionEngineStatus {
  selectedTier: AstroEngineTier;
  activeTier: AstroEngineTier;
  isDownloaded: boolean;
  isLoadedInMemory: boolean;
  isInitializing: boolean;
  storedBytes: number;
  downloadedAt: string | null;
  packVersion: string;
  wasmSupported: boolean;
}

// Emscripten compiled Swiss Ephemeris C module interface
interface EmscriptenSweModule {
  ccall: (
    ident: string,
    returnType: 'number' | 'string' | 'void' | null,
    argTypes: ('number' | 'string' | 'pointer')[],
    args: (number | string)[]
  ) => number | string | void;
  _malloc: (size: number) => number;
  _free: (ptr: number) => void;
  HEAPF64: Float64Array;
  HEAP32?: Int32Array;
  stringToUTF8?: (str: string, outPtr: number, maxBytesToWrite: number) => void;
  UTF8ToString?: (ptr: number) => string;
}

// Swiss Ephemeris C constants
const SE_ECL_NUT = -1;
const SE_SUN = 0;
const SE_MOON = 1;
const SE_MERCURY = 2;
const SE_VENUS = 3;
const SE_MARS = 4;
const SE_JUPITER = 5;
const SE_SATURN = 6;
const SE_MEAN_NODE = 10;
const SE_TRUE_NODE = 11;
const SE_EARTH = 14;

const SEFLG_SWIEPH = 2;
const SEFLG_HELCTR = 8;
const SEFLG_TOPOCTR = 32768;
const SE_SIDM_FAGAN_BRADLEY = 0;
const SE_SIDM_LAHIRI = 1;
const SE_SIDM_RAMAN = 3;
const SE_SIDM_KRISHNAMURTI = 5;
const SE_SIDM_TRUE_CITRA = 27;
const SE_SIDM_TRUE_PUSHYA = 29;
const SE_CALC_RISE = 1;
const SE_CALC_SET = 2;
const SE_CALC_MTRANSIT = 4;

const AYANAMSA_SIDM_MAP: Record<AyanamsaSystem, number> = {
  lahiri: SE_SIDM_LAHIRI,
  kp: SE_SIDM_KRISHNAMURTI,
  raman: SE_SIDM_RAMAN,
  fagan_bradley: SE_SIDM_FAGAN_BRADLEY,
  true_citra: SE_SIDM_TRUE_CITRA,
  pushya_paksha: SE_SIDM_TRUE_PUSHYA,
  custom: SE_SIDM_LAHIRI,
};

const PLANET_ID_MAP: Record<
  'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn',
  number
> = {
  mercury: SE_MERCURY,
  venus: SE_VENUS,
  mars: SE_MARS,
  jupiter: SE_JUPITER,
  saturn: SE_SATURN,
};

const DEG2RAD = Math.PI / 180;

function mod360(deg: number): number {
  const r = deg % 360;
  return r < 0 ? r + 360 : r;
}

interface ScratchBuffers {
  resultPtr: number; // 6 doubles
  serrPtr: number; // 256 bytes
  cuspsPtr: number; // 13 doubles
  ascmcPtr: number; // 10 doubles
  geoPtr: number; // 3 doubles
  tretPtr: number; // 10 doubles
  emptyStrPtr: number; // 4 bytes (NUL-terminated empty string)
}

// Module-level runtime singleton (used synchronously by highPrecisionEphemeris.ts)
let selectedTierState: AstroEngineTier = loadSavedEngineTier();
let sweModule: EmscriptenSweModule | null = null;
let scratch: ScratchBuffers | null = null;
let initInFlight: Promise<boolean> | null = null;
let lastInitError: string | null = null;

export function isWebAssemblySupported(): boolean {
  try {
    return (
      typeof WebAssembly === 'object' &&
      typeof WebAssembly.instantiate === 'function'
    );
  } catch {
    return false;
  }
}

export function loadSavedEngineTier(): AstroEngineTier {
  try {
    const raw = localStorage.getItem(STORAGE_ASTRO_ENGINE_TIER_KEY);
    if (raw === 'high') return 'high';
  } catch {
    // ignore
  }
  return 'low';
}

function saveEngineTier(tier: AstroEngineTier): void {
  try {
    localStorage.setItem(STORAGE_ASTRO_ENGINE_TIER_KEY, tier);
  } catch {
    // ignore
  }
}

export function loadStoredPackMeta(): SwissEphStoredMeta | null {
  try {
    const raw = localStorage.getItem(STORAGE_SWISSEPH_META_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SwissEphStoredMeta>;
    if (
      parsed &&
      typeof parsed.version === 'string' &&
      typeof parsed.downloadedAt === 'string' &&
      typeof parsed.totalBytes === 'number'
    ) {
      return {
        version: parsed.version,
        downloadedAt: parsed.downloadedAt,
        totalBytes: parsed.totalBytes,
      };
    }
  } catch {
    // ignore
  }
  return null;
}

function saveStoredPackMeta(meta: SwissEphStoredMeta | null): void {
  try {
    if (!meta) {
      localStorage.removeItem(STORAGE_SWISSEPH_META_KEY);
    } else {
      localStorage.setItem(STORAGE_SWISSEPH_META_KEY, JSON.stringify(meta));
    }
  } catch {
    // ignore
  }
}

export function formatMegabytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0.00 MB';
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(0)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

// ---------------------------------------------------------------------------
// Offline Storage Layer (Cache Storage API primary + IndexedDB fallback)
// ---------------------------------------------------------------------------

function hasCacheApi(): boolean {
  try {
    return (
      typeof globalThis !== 'undefined' &&
      'caches' in globalThis &&
      Boolean((globalThis as { caches?: CacheStorage }).caches)
    );
  } catch {
    return false;
  }
}

function openIdb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB open failed'));
  });
}

async function idbPut(key: string, blob: Blob): Promise<void> {
  const db = await openIdb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(blob, key);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('IndexedDB write failed'));
    };
  });
}

async function idbGet(key: string): Promise<Blob | null> {
  const db = await openIdb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readonly');
    const req = tx.objectStore(IDB_STORE).get(key);
    req.onsuccess = () => {
      const res = req.result;
      db.close();
      resolve(res instanceof Blob ? res : null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error ?? new Error('IndexedDB read failed'));
    };
  });
}

async function idbClearAll(): Promise<void> {
  try {
    const db = await openIdb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // ignore
  }
}

async function storePackFileOffline(
  spec: SwissEphPackFileSpec,
  buffer: ArrayBuffer
): Promise<void> {
  const blob = new Blob([buffer], { type: spec.mimeType });
  if (hasCacheApi()) {
    try {
      const cache = await caches.open(SWISS_EPH_CACHE_NAME);
      const response = new Response(blob, {
        status: 200,
        headers: {
          'Content-Type': spec.mimeType,
          'Content-Length': String(buffer.byteLength),
          'X-AstroPI-Pack-Version': SWISS_EPH_PACK_VERSION,
        },
      });
      await cache.put(spec.url, response);
      return;
    } catch {
      // Fallback to IndexedDB below
    }
  }
  await idbPut(spec.filename, blob);
}

async function readPackFileOffline(
  spec: SwissEphPackFileSpec
): Promise<Blob | null> {
  if (hasCacheApi()) {
    try {
      const cache = await caches.open(SWISS_EPH_CACHE_NAME);
      const match = await cache.match(spec.url);
      if (match) {
        const ab = await match.arrayBuffer();
        if (ab.byteLength > 0) {
          return new Blob([ab], { type: spec.mimeType });
        }
      }
    } catch {
      // Try IndexedDB fallback
    }
  }
  try {
    const blob = await idbGet(spec.filename);
    if (blob && blob.size > 0) {
      return new Blob([await blob.arrayBuffer()], { type: spec.mimeType });
    }
  } catch {
    // ignore
  }
  return null;
}

/**
 * Checks whether all 3 Swiss Ephemeris pack files are present in local offline storage.
 */
export async function checkOfflinePackIntegrity(): Promise<{
  isDownloaded: boolean;
  storedBytes: number;
}> {
  let totalBytes = 0;
  for (const spec of SWISS_EPH_FILES) {
    const blob = await readPackFileOffline(spec);
    if (!blob || blob.size < 1024) {
      return { isDownloaded: false, storedBytes: 0 };
    }
    totalBytes += blob.size;
  }
  return { isDownloaded: true, storedBytes: totalBytes };
}

// ---------------------------------------------------------------------------
// WASM Initialization (100% Offline from Local Storage)
// ---------------------------------------------------------------------------

function allocateScratch(mod: EmscriptenSweModule): ScratchBuffers {
  const emptyStrPtr = mod._malloc(4);
  if (typeof mod.stringToUTF8 === 'function') {
    mod.stringToUTF8('', emptyStrPtr, 4);
  } else if (mod.HEAPF64?.buffer) {
    new Uint8Array(mod.HEAPF64.buffer)[emptyStrPtr] = 0;
  }
  return {
    resultPtr: mod._malloc(6 * 8),
    serrPtr: mod._malloc(256),
    cuspsPtr: mod._malloc(13 * 8),
    ascmcPtr: mod._malloc(10 * 8),
    geoPtr: mod._malloc(3 * 8),
    tretPtr: mod._malloc(10 * 8),
    emptyStrPtr,
  };
}

function validatePackBuffer(spec: SwissEphPackFileSpec, buffer: ArrayBuffer): void {
  if (buffer.byteLength < 1024) {
    throw new Error(`Downloaded file ${spec.filename} is incomplete (${buffer.byteLength} bytes).`);
  }
  const head = new Uint8Array(buffer, 0, Math.min(64, buffer.byteLength));
  if (spec.id === 'wasm') {
    // WebAssembly binary magic header: 0x00 0x61 0x73 0x6d ("\0asm")
    if (head[0] !== 0x00 || head[1] !== 0x61 || head[2] !== 0x73 || head[3] !== 0x6d) {
      throw new Error(
        'Invalid swisseph.wasm binary header (server may have returned an HTML fallback page).'
      );
    }
    return;
  }
  const headStr = new TextDecoder('utf-8', { fatal: false }).decode(head).trimStart();
  if (headStr.startsWith('<!') || headStr.toLowerCase().startsWith('<html')) {
    throw new Error(
      `Invalid ${spec.filename}: received HTML page instead of ephemeris asset.`
    );
  }
}

/**
 * Loads Swiss Ephemeris strictly from locally cached offline blobs (zero network calls).
 */
export async function initializeSwissEphFromOfflineStorage(): Promise<boolean> {
  if (sweModule && scratch) return true;
  if (!isWebAssemblySupported()) {
    lastInitError = 'WebAssembly is not supported in this browser.';
    return false;
  }
  if (initInFlight) return initInFlight;

  lastInitError = null;

  initInFlight = (async () => {
    const objectUrls: string[] = [];
    try {
      const [jsBlob, wasmBlob, dataBlob] = await Promise.all(
        SWISS_EPH_FILES.map((spec) => readPackFileOffline(spec))
      );
      if (!jsBlob || !wasmBlob || !dataBlob) {
        lastInitError = 'One or more offline ephemeris files are missing from local storage.';
        return false;
      }

      const [wasmBuffer, dataBuffer] = await Promise.all([
        wasmBlob.arrayBuffer(),
        dataBlob.arrayBuffer(),
      ]);

      validatePackBuffer(SWISS_EPH_FILES[1], wasmBuffer);
      validatePackBuffer(SWISS_EPH_FILES[2], dataBuffer);

      const jsUrl = URL.createObjectURL(jsBlob);
      const wasmUrl = URL.createObjectURL(wasmBlob);
      const dataUrl = URL.createObjectURL(dataBlob);
      objectUrls.push(jsUrl, wasmUrl, dataUrl);

      let imported: {
        default?: (config?: Record<string, unknown>) => Promise<EmscriptenSweModule>;
      };
      try {
        imported = (await import(/* @vite-ignore */ jsUrl)) as {
          default?: (config?: Record<string, unknown>) => Promise<EmscriptenSweModule>;
        };
      } catch (blobImportErr) {
        // Fallback if strict CSP blocks dynamic import of blob: module URLs
        imported = (await import(/* @vite-ignore */ SWISS_EPH_FILES[0].url)) as {
          default?: (config?: Record<string, unknown>) => Promise<EmscriptenSweModule>;
        };
        if (!imported?.default) throw blobImportErr;
      }

      const factory = imported?.default;
      if (typeof factory !== 'function') {
        throw new Error('Swiss Ephemeris WASM loader factory not found.');
      }

      // Instantiate WASM and preload JPL DE431 data directly from in-memory ArrayBuffers
      // so zero network/blob fetch calls are required during initialization.
      let rejectInstantiation: ((err: unknown) => void) | null = null;
      const instantiationErrorPromise = new Promise<never>((_, reject) => {
        rejectInstantiation = reject;
      });

      const mod = await Promise.race([
        factory({
          getPreloadedPackage: () => dataBuffer,
          instantiateWasm: (
            imports: WebAssembly.Imports,
            successCallback: (instance: WebAssembly.Instance) => void
          ) => {
            WebAssembly.instantiate(wasmBuffer, imports)
              .then((res) => {
                successCallback(res.instance);
              })
              .catch((err) => {
                rejectInstantiation?.(err);
              });
            return {};
          },
          locateFile: (filePath: string) => {
            if (filePath.endsWith('.wasm')) return wasmUrl;
            if (filePath.endsWith('.data')) return dataUrl;
            return filePath;
          },
        }),
        instantiationErrorPromise,
      ]);

      // Configure Swiss Ephemeris virtual path (preloaded by swisseph.data) and official Lahiri Ayanamsa
      mod.ccall('swe_set_ephe_path', 'void', ['string'], ['sweph']);
      mod.ccall(
        'swe_set_sid_mode',
        'void',
        ['number', 'number', 'number'],
        [SE_SIDM_LAHIRI, 0, 0]
      );

      scratch = allocateScratch(mod);
      sweModule = mod;
      return true;
    } catch (err) {
      lastInitError = err instanceof Error ? err.message : String(err);
      console.warn('[AstroPI] Failed to initialize offline Swiss Ephemeris:', err);
      sweModule = null;
      scratch = null;
      return false;
    } finally {
      for (const u of objectUrls) {
        try {
          URL.revokeObjectURL(u);
        } catch {
          // ignore
        }
      }
      initInFlight = null;
    }
  })();

  return initInFlight;
}

// ---------------------------------------------------------------------------
// Streaming Download with Real Byte Progress
// ---------------------------------------------------------------------------

async function fetchWithProgress(
  url: string,
  signal: AbortSignal | undefined,
  onChunkBytes: (chunkLen: number, headerTotal: number | null) => void
): Promise<ArrayBuffer> {
  const response = await fetch(url, { cache: 'no-store', signal });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} while downloading ${url}`);
  }

  const contentLengthHeader = response.headers.get('Content-Length');
  const headerTotal =
    contentLengthHeader && Number(contentLengthHeader) > 0
      ? Number(contentLengthHeader)
      : null;

  if (!response.body || typeof response.body.getReader !== 'function') {
    const ab = await response.arrayBuffer();
    onChunkBytes(ab.byteLength, ab.byteLength);
    return ab;
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let received = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      received += value.byteLength;
      onChunkBytes(value.byteLength, headerTotal);
    }
  }

  const merged = new Uint8Array(received);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged.buffer;
}

/**
 * Downloads the High Size Swiss Ephemeris WASM + JPL DE431 pack with real byte progress,
 * stores it locally for 100% offline execution, initializes it, and activates 'high' mode.
 */
export async function downloadAndInstallHighPrecisionPack(
  onProgress: (progress: SwissEphDownloadProgress) => void,
  signal?: AbortSignal
): Promise<{ totalBytes: number; downloadedAt: string }> {
  if (!isWebAssemblySupported()) {
    throw new Error('WebAssembly is not supported in this browser.');
  }

  const perFileExpected = SWISS_EPH_FILES.map((f) => f.expectedBytes);
  const perFileLoaded = SWISS_EPH_FILES.map(() => 0);

  const emitProgress = (
    stage: DownloadStage,
    fileIndex: number,
    errorMessage?: string
  ) => {
    const spec = SWISS_EPH_FILES[Math.min(fileIndex, SWISS_EPH_FILES.length - 1)];
    const totalBytes = perFileExpected.reduce((s, n) => s + n, 0);
    const loadedBytes = Math.min(
      totalBytes,
      perFileLoaded.reduce((s, n) => s + n, 0)
    );
    const percent =
      stage === 'ready' || stage === 'initializing'
        ? 100
        : totalBytes > 0
          ? Math.min(99, Math.round((loadedBytes / totalBytes) * 100))
          : 0;

    onProgress({
      stage,
      loadedBytes,
      totalBytes,
      percent,
      currentFileEn: spec.labelEn,
      currentFileHi: spec.labelHi,
      currentFileIndex: fileIndex + 1,
      totalFiles: SWISS_EPH_FILES.length,
      errorMessage,
    });
  };

  let actualStoredBytes = 0;

  for (let i = 0; i < SWISS_EPH_FILES.length; i++) {
    const spec = SWISS_EPH_FILES[i];
    emitProgress('downloading', i);

    const buffer = await fetchWithProgress(
      spec.url,
      signal,
      (chunkLen, headerTotal) => {
        perFileLoaded[i] += chunkLen;
        if (headerTotal && headerTotal > perFileExpected[i]) {
          perFileExpected[i] = headerTotal;
        }
        emitProgress('downloading', i);
      }
    );

    validatePackBuffer(spec, buffer);

    perFileExpected[i] = buffer.byteLength;
    perFileLoaded[i] = buffer.byteLength;
    actualStoredBytes += buffer.byteLength;

    await storePackFileOffline(spec, buffer);
    emitProgress('downloading', i);
  }

  emitProgress('initializing', SWISS_EPH_FILES.length - 1);

  const ok = await initializeSwissEphFromOfflineStorage();
  if (!ok) {
    throw new Error(
      lastInitError
        ? `WebAssembly engine failed to initialize: ${lastInitError}`
        : 'Files downloaded, but WebAssembly engine failed to initialize.'
    );
  }

  const downloadedAt = new Date().toISOString();
  saveStoredPackMeta({
    version: SWISS_EPH_PACK_VERSION,
    downloadedAt,
    totalBytes: actualStoredBytes,
  });

  selectedTierState = 'high';
  saveEngineTier('high');

  emitProgress('ready', SWISS_EPH_FILES.length - 1);
  return { totalBytes: actualStoredBytes, downloadedAt };
}

/**
 * Deletes the locally cached Swiss Ephemeris pack and reverts cleanly to the Low Size Engine.
 */
export async function removeHighPrecisionPack(): Promise<void> {
  if (hasCacheApi()) {
    try {
      await caches.delete(SWISS_EPH_CACHE_NAME);
    } catch {
      // ignore
    }
  }
  await idbClearAll();
  saveStoredPackMeta(null);
  sweModule = null;
  scratch = null;
  selectedTierState = 'low';
  saveEngineTier('low');
}

export function setSelectedAstroEngineTier(tier: AstroEngineTier): void {
  selectedTierState = tier;
  saveEngineTier(tier);
}

export function getSelectedAstroEngineTier(): AstroEngineTier {
  return selectedTierState;
}

export function isSwissEphLoadedInMemory(): boolean {
  return Boolean(sweModule && scratch);
}

/**
 * Returns true ONLY when the user selected High Size Engine AND it is actively
 * loaded in WebAssembly memory ready for synchronous calculations.
 */
export function isHighPrecisionEngineActive(): boolean {
  return selectedTierState === 'high' && Boolean(sweModule && scratch);
}

export function getActiveAstroEngineTier(): AstroEngineTier {
  return isHighPrecisionEngineActive() ? 'high' : 'low';
}

// ---------------------------------------------------------------------------
// Synchronous Swiss Ephemeris Calculation Bridge
// (Called transparently by highPrecisionEphemeris.ts when High Engine is active)
// ---------------------------------------------------------------------------

function sweCalcUtArray(jd: number, body: number, flags: number): Float64Array | null {
  if (!sweModule || !scratch) return null;
  const ret = sweModule.ccall(
    'swe_calc_ut',
    'number',
    ['number', 'number', 'number', 'pointer', 'pointer'],
    [jd, body, flags, scratch.resultPtr, scratch.serrPtr]
  ) as number;
  if (typeof ret !== 'number' || ret < 0) return null;
  const start = scratch.resultPtr >> 3;
  return sweModule.HEAPF64.slice(start, start + 6);
}

export function sweGetNutation(jd: number): {
  dPsiDeg: number;
  dEpsDeg: number;
  meanObliquityDeg: number;
  trueObliquityDeg: number;
} | null {
  const arr = sweCalcUtArray(jd, SE_ECL_NUT, 0);
  if (!arr) return null;
  return {
    trueObliquityDeg: arr[0],
    meanObliquityDeg: arr[1],
    dPsiDeg: arr[2],
    dEpsDeg: arr[3],
  };
}

export function sweGetLahiriAyanamsa(
  jd: number,
  system: AyanamsaSystem = 'lahiri',
  customOffsetDeg?: number
): number | null {
  if (!sweModule) return null;
  const sidm = AYANAMSA_SIDM_MAP[system] ?? SE_SIDM_LAHIRI;
  sweModule.ccall('swe_set_sid_mode', 'void', ['number', 'number', 'number'], [sidm, 0, 0]);
  const val = sweModule.ccall(
    'swe_get_ayanamsa_ut',
    'number',
    ['number'],
    [jd]
  );
  if (typeof val !== 'number' || !Number.isFinite(val)) return null;
  const extraOffset =
    system === 'custom'
      ? (customOffsetDeg ?? getCustomAyanamsaOffsetDeg())
      : 0;
  return val + extraOffset;
}

export function sweGetSunTropical(jd: number): {
  lon: number;
  lat: number;
  obliquity: number;
} | null {
  const sun = sweCalcUtArray(jd, SE_SUN, SEFLG_SWIEPH);
  const nut = sweGetNutation(jd);
  if (!sun || !nut) return null;
  return {
    lon: mod360(sun[0]),
    lat: sun[1],
    obliquity: nut.trueObliquityDeg,
  };
}

export function sweGetMoonTropical(jd: number): {
  lon: number;
  lat: number;
  distAU: number;
} | null {
  const moon = sweCalcUtArray(jd, SE_MOON, SEFLG_SWIEPH);
  if (!moon) return null;
  return {
    lon: mod360(moon[0]),
    lat: moon[1],
    distAU: moon[2],
  };
}

export function sweGetMoonTropicalTopocentric(
  jd: number,
  lat: number,
  lon: number,
  elevationMeters = 0
): {
  lon: number;
  lat: number;
  distAU: number;
} | null {
  if (!sweModule || !scratch) return null;
  sweModule.ccall(
    'swe_set_topo',
    'void',
    ['number', 'number', 'number'],
    [lon, lat, Math.max(0, elevationMeters)]
  );
  const moon = sweCalcUtArray(jd, SE_MOON, SEFLG_SWIEPH | SEFLG_TOPOCTR);
  if (!moon) return null;
  return {
    lon: mod360(moon[0]),
    lat: moon[1],
    distAU: moon[2],
  };
}

export function sweGetPlanetTropicalLon(
  planet: 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn',
  jd: number
): number | null {
  const arr = sweCalcUtArray(jd, PLANET_ID_MAP[planet], SEFLG_SWIEPH);
  return arr ? mod360(arr[0]) : null;
}

export function sweGetPlanetTropicalCoords(
  planet: 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn',
  jd: number
): { lon: number; lat: number } | null {
  const arr = sweCalcUtArray(jd, PLANET_ID_MAP[planet], SEFLG_SWIEPH);
  return arr ? { lon: mod360(arr[0]), lat: arr[1] } : null;
}

export function sweGetRahuTropicalLon(
  jd: number,
  nodeMode: LunarNodeMode = 'mean'
): number | null {
  const body = nodeMode === 'true' ? SE_TRUE_NODE : SE_MEAN_NODE;
  const arr = sweCalcUtArray(jd, body, SEFLG_SWIEPH);
  return arr ? mod360(arr[0]) : null;
}

export function sweGetHeliocentricPosition(
  bodyKey: 'earth' | 'mercury' | 'venus' | 'mars' | 'jupiter' | 'saturn',
  jd: number
): { tropicalLon: number; xAU: number; yAU: number; rAU: number } | null {
  const bodyId = bodyKey === 'earth' ? SE_EARTH : PLANET_ID_MAP[bodyKey];
  const arr = sweCalcUtArray(jd, bodyId, SEFLG_SWIEPH | SEFLG_HELCTR);
  if (!arr) return null;
  const lonDeg = mod360(arr[0]);
  const latDeg = arr[1];
  const rAU = arr[2];
  const cosLat = Math.cos(latDeg * DEG2RAD);
  const lonRad = lonDeg * DEG2RAD;
  return {
    tropicalLon: lonDeg,
    xAU: rAU * cosLat * Math.cos(lonRad),
    yAU: rAU * cosLat * Math.sin(lonRad),
    rAU,
  };
}

export function sweGetAscendantTropicalLon(
  jd: number,
  lat: number,
  lon: number
): number | null {
  if (!sweModule || !scratch) return null;
  const ret = sweModule.ccall(
    'swe_houses',
    'number',
    ['number', 'number', 'number', 'number', 'pointer', 'pointer'],
    [jd, lat, lon, 'P'.charCodeAt(0), scratch.cuspsPtr, scratch.ascmcPtr]
  ) as number;
  if (typeof ret !== 'number' || ret < 0) return null;
  const asc = sweModule.HEAPF64[scratch.ascmcPtr >> 3];
  return Number.isFinite(asc) ? mod360(asc) : null;
}

export function sweGetPlacidusCuspsTropical(
  jd: number,
  lat: number,
  lon: number
): { cusps: number[]; ascendant: number; mc: number } | null {
  if (!sweModule || !scratch) return null;
  const ret = sweModule.ccall(
    'swe_houses',
    'number',
    ['number', 'number', 'number', 'number', 'pointer', 'pointer'],
    [jd, lat, lon, 'P'.charCodeAt(0), scratch.cuspsPtr, scratch.ascmcPtr]
  ) as number;
  if (typeof ret !== 'number' || ret < 0) return null;
  const cBase = scratch.cuspsPtr >> 3;
  const aBase = scratch.ascmcPtr >> 3;
  const cusps: number[] = [];
  for (let i = 1; i <= 12; i++) {
    cusps.push(mod360(sweModule.HEAPF64[cBase + i]));
  }
  return {
    cusps,
    ascendant: mod360(sweModule.HEAPF64[aBase]),
    mc: mod360(sweModule.HEAPF64[aBase + 1]),
  };
}

function sweRiseTransJd(
  startJdUt: number,
  bodyId: number,
  rsmi: number,
  lat: number,
  lon: number,
  elevationMeters = 0
): number | null {
  if (!sweModule || !scratch) return null;
  const geoBase = scratch.geoPtr >> 3;
  // Swiss Ephemeris geopos order: [longitude, latitude, altitude]
  sweModule.HEAPF64[geoBase] = lon;
  sweModule.HEAPF64[geoBase + 1] = lat;
  sweModule.HEAPF64[geoBase + 2] = Math.max(0, elevationMeters);

  const ret = sweModule.ccall(
    'swe_rise_trans',
    'number',
    [
      'number',
      'number',
      'pointer',
      'number',
      'number',
      'pointer',
      'number',
      'number',
      'pointer',
      'pointer',
    ],
    [
      startJdUt,
      bodyId,
      scratch.emptyStrPtr,
      SEFLG_SWIEPH,
      rsmi,
      scratch.geoPtr,
      1013.25,
      15.0,
      scratch.tretPtr,
      scratch.serrPtr,
    ]
  ) as number;

  if (typeof ret !== 'number' || ret < 0) return null;
  const eventJd = sweModule.HEAPF64[scratch.tretPtr >> 3];
  return Number.isFinite(eventJd) && eventJd > 0 ? eventJd : null;
}

export function sweCalculateSunTimes(
  year: number,
  month: number,
  day: number,
  lat: number,
  lon: number,
  tzOffset: number,
  elevationMeters = 0
): { sunriseMin: number; sunsetMin: number; solarNoonMin: number } | null {
  if (!sweModule || !scratch) return null;
  const localMidnightUtcMs =
    Date.UTC(year, month - 1, day, 0, 0, 0) - tzOffset * 3600000;
  const startJdUt = localMidnightUtcMs / 86400000 + 2440587.5;

  const riseJd = sweRiseTransJd(startJdUt, SE_SUN, SE_CALC_RISE, lat, lon, elevationMeters);
  const setJd = sweRiseTransJd(startJdUt, SE_SUN, SE_CALC_SET, lat, lon, elevationMeters);
  const noonJd = sweRiseTransJd(startJdUt, SE_SUN, SE_CALC_MTRANSIT, lat, lon, elevationMeters);

  if (riseJd === null || setJd === null) return null;

  const sunriseMin = (riseJd - startJdUt) * 1440;
  const sunsetMin = (setJd - startJdUt) * 1440;
  const solarNoonMin =
    noonJd !== null ? (noonJd - startJdUt) * 1440 : (sunriseMin + sunsetMin) / 2;

  return { sunriseMin, sunsetMin, solarNoonMin };
}

export function sweCalculateMoonRiseSet(
  year: number,
  month: number,
  day: number,
  lat: number,
  lon: number,
  tzOffset: number
): { moonriseMin: number | null; moonsetMin: number | null } | null {
  if (!sweModule || !scratch) return null;
  const localMidnightUtcMs =
    Date.UTC(year, month - 1, day, 0, 0, 0) - tzOffset * 3600000;
  const startJdUt = localMidnightUtcMs / 86400000 + 2440587.5;

  const riseJd = sweRiseTransJd(startJdUt, SE_MOON, SE_CALC_RISE, lat, lon);
  const setJd = sweRiseTransJd(startJdUt, SE_MOON, SE_CALC_SET, lat, lon);

  const riseMin = riseJd !== null ? (riseJd - startJdUt) * 1440 : null;
  const setMin = setJd !== null ? (setJd - startJdUt) * 1440 : null;

  return {
    moonriseMin:
      riseMin !== null && riseMin >= 0 && riseMin < 1440
        ? Math.round(riseMin)
        : null,
    moonsetMin:
      setMin !== null && setMin >= 0 && setMin < 1440 ? Math.round(setMin) : null,
  };
}
