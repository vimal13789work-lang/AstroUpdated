import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BHAKTI_CATEGORY_TABS,
  BHAKTI_ENTRIES,
  BhaktiCategoryId,
  BhaktiEntry,
  DEITY_FILTER_OPTIONS,
  DeityFilterId,
} from '../../data/bhaktiLibrary';
import { PanchangData } from '../../lib/vedicPanchang';
import { AppLanguageMode } from '../../lib/i18n';
import {
  AudioRecitationChunk,
  DEVOTIONAL_VOICE_OPTIONS,
  DevotionalTanpuraDrone,
  GeminiTtsVoiceId,
  buildRecitationChunks,
  fetchGeminiTtsAudioUrl,
  formatAudioTime,
  playDeviceSpeechFallback,
} from '../../lib/bhaktiAudioEngine';
import { SankalpGeneratorPanel } from './SankalpGeneratorPanel';
import { VratRemindersView } from './VratRemindersView';
import { DigitalMalaTimerView } from './DigitalMalaTimerView';
import { VedicAmbientSoundscapePanel } from './VedicAmbientSoundscapePanel';
import { PrashnavaliView } from './PrashnavaliView';
import { AnushthanPlannerView } from './AnushthanPlannerView';
import { YantraMudraStudioView } from './YantraMudraStudioView';

const STORAGE_BHAKTI_FAVS_KEY = 'surya_panchang_bhakti_favorites_v1';
const STORAGE_BHAKTI_FONT_KEY = 'surya_panchang_bhakti_fontsize_v1';
const STORAGE_BHAKTI_JAPA_MAP_KEY = 'astropi_bhakti_japa_map_v1';

type ReaderFontSize = 'sm' | 'md' | 'lg';
type CategoryFilter = 'all' | 'favorites' | BhaktiCategoryId;

interface BhaktiPoojaWorkspaceProps {
  panchang: PanchangData;
  languageMode: AppLanguageMode;
  routeCategory?: BhaktiCategoryId;
  routeEntryId?: string | null;
  onRouteChange?: (category: BhaktiCategoryId, entryId: string | null) => void;
}

function loadFavorites(): string[] {
  try {
    const raw = localStorage.getItem(STORAGE_BHAKTI_FAVS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

function loadFontSize(): ReaderFontSize {
  try {
    const raw = localStorage.getItem(STORAGE_BHAKTI_FONT_KEY);
    if (raw === 'sm' || raw === 'md' || raw === 'lg') return raw;
  } catch {
    // ignore
  }
  return 'md';
}

function loadJapaMap(): Record<string, { count: number; malas: number }> {
  try {
    const raw = localStorage.getItem(STORAGE_BHAKTI_JAPA_MAP_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, { count: number; malas: number }>;
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function playSoftBeadClick(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.16);
    window.setTimeout(() => {
      void ctx.close().catch(() => undefined);
    }, 220);
  } catch {
    // ignore
  }
}

export const BhaktiPoojaWorkspace: React.FC<BhaktiPoojaWorkspaceProps> = ({
  panchang,
  languageMode,
  routeCategory,
  routeEntryId,
  onRouteChange,
}) => {
  const isEn = languageMode === 'en';

  const [categoryFilter, setCategoryFilterState] = useState<CategoryFilter>(
    routeCategory ?? 'aarti'
  );
  const [deityFilter, setDeityFilter] = useState<DeityFilterId>(() => {
    if (routeEntryId) {
      const match = BHAKTI_ENTRIES.find((e) => e.id === routeEntryId);
      if (match) return match.deityGroup;
    }
    return 'ganesh';
  });
  const [isDeityPillsOpen, setIsDeityPillsOpen] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedId, setSelectedIdState] = useState<string>(
    () => routeEntryId ?? BHAKTI_ENTRIES.find((e) => e.deityGroup === 'ganesh')?.id ?? BHAKTI_ENTRIES[0]?.id ?? ''
  );

  useEffect(() => {
    if (routeCategory) {
      setCategoryFilterState(routeCategory);
    }
    if (routeEntryId) {
      setSelectedIdState(routeEntryId);
      const match = BHAKTI_ENTRIES.find((e) => e.id === routeEntryId);
      if (match) {
        setDeityFilter(match.deityGroup);
      }
    }
  }, [routeCategory, routeEntryId]);

  const setCategoryFilter = (next: CategoryFilter) => {
    setCategoryFilterState(next);
    if (next !== 'all' && next !== 'favorites') {
      onRouteChange?.(next, null);
    }
  };

  const setSelectedId = (nextId: string) => {
    setSelectedIdState(nextId);
    const entry = BHAKTI_ENTRIES.find((e) => e.id === nextId);
    if (entry) {
      onRouteChange?.(entry.category, entry.id);
    }
  };

  const [favorites, setFavorites] = useState<string[]>(() => loadFavorites());
  const [fontSize, setFontSize] = useState<ReaderFontSize>(() => loadFontSize());
  const [showMeanings, setShowMeanings] = useState<boolean>(true);
  const [checkedSamagri, setCheckedSamagri] = useState<Record<string, boolean>>({});
  const [workspaceMode, setWorkspaceMode] = useState<
    'library' | 'mala' | 'prashnavali' | 'anushthan' | 'yantra' | 'sankalp'
  >('library');

  // 108-bead Japa counter state per entry
  const [japaMap, setJapaMap] = useState<Record<string, { count: number; malas: number }>>(
    () => loadJapaMap()
  );
  const [japaTarget, setJapaTarget] = useState<number>(108);
  const [japaChimeOn, setJapaChimeOn] = useState<boolean>(true);
  const [showJapaDrawer, setShowJapaDrawer] = useState<boolean>(false);

  // Gemini TTS Audio Recitation + Tanpura Drone state
  const [voice, setVoice] = useState<GeminiTtsVoiceId>('Kore');
  const [tanpuraEnabled, setTanpuraEnabled] = useState<boolean>(false);
  const [isAudioLoading, setIsAudioLoading] = useState<boolean>(false);
  const [isAudioPlaying, setIsAudioPlaying] = useState<boolean>(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const [audioCurrentSec, setAudioCurrentSec] = useState<number>(0);
  const [audioDurationSec, setAudioDurationSec] = useState<number>(0);
  const [activeChunkIndex, setActiveChunkIndex] = useState<number>(0);
  const [activeGlobalLineIdx, setActiveGlobalLineIdx] = useState<number>(-1);

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const cancelSpeechRef = useRef<(() => void) | null>(null);
  const tanpuraRef = useRef<DevotionalTanpuraDrone | null>(null);
  const chunksRef = useRef<AudioRecitationChunk[]>([]);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    tanpuraRef.current = new DevotionalTanpuraDrone();
    return () => {
      abortRef.current?.abort();
      cancelSpeechRef.current?.();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (audioElRef.current) {
        audioElRef.current.pause();
        audioElRef.current = null;
      }
      tanpuraRef.current?.dispose();
      tanpuraRef.current = null;
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_BHAKTI_FAVS_KEY, JSON.stringify(favorites));
    } catch {
      // ignore
    }
  }, [favorites]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_BHAKTI_FONT_KEY, fontSize);
    } catch {
      // ignore
    }
  }, [fontSize]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_BHAKTI_JAPA_MAP_KEY, JSON.stringify(japaMap));
    } catch {
      // ignore
    }
  }, [japaMap]);

  useEffect(() => {
    if (tanpuraEnabled) {
      tanpuraRef.current?.start();
    } else {
      tanpuraRef.current?.fadeOut();
    }
  }, [tanpuraEnabled]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return BHAKTI_ENTRIES.filter((entry) => {
      if (categoryFilter === 'favorites') {
        if (!favorites.includes(entry.id)) return false;
      } else if (categoryFilter !== 'all' && entry.category !== categoryFilter) {
        return false;
      }
      if (!q && deityFilter !== 'all' && entry.deityGroup !== deityFilter) {
        return false;
      }
      if (!q) return true;
      return (
        entry.titleHi.toLowerCase().includes(q) ||
        entry.subtitleHi.toLowerCase().includes(q) ||
        entry.deityNameHi.toLowerCase().includes(q) ||
        entry.keywords.toLowerCase().includes(q)
      );
    });
  }, [categoryFilter, deityFilter, searchQuery, favorites]);

  const groupedEntries = useMemo(() => {
    if (categoryFilter !== 'aarti' && categoryFilter !== 'stuti') {
      return null;
    }
    const map = new Map<string, { deityNameHi: string; entries: BhaktiEntry[] }>();
    for (const entry of filteredEntries) {
      const key = entry.deityGroup;
      if (!map.has(key)) {
        map.set(key, { deityNameHi: entry.deityNameHi, entries: [] });
      }
      map.get(key)!.entries.push(entry);
    }
    const order: DeityFilterId[] = ['ganesh', 'shiva', 'vishnu-ram-krishna', 'devi', 'hanuman', 'navagraha'];
    const result: { deityGroup: string; deityNameHi: string; entries: BhaktiEntry[] }[] = [];
    for (const gId of order) {
      if (map.has(gId)) {
        const item = map.get(gId)!;
        result.push({ deityGroup: gId, deityNameHi: item.deityNameHi, entries: item.entries });
      }
    }
    for (const [gId, item] of map.entries()) {
      if (!order.includes(gId as DeityFilterId)) {
        result.push({ deityGroup: gId, deityNameHi: item.deityNameHi, entries: item.entries });
      }
    }
    return result;
  }, [filteredEntries, categoryFilter]);

  const activeEntry: BhaktiEntry | null = useMemo(() => {
    return (
      filteredEntries.find((e) => e.id === selectedId) ??
      filteredEntries[0] ??
      BHAKTI_ENTRIES[0] ??
      null
    );
  }, [filteredEntries, selectedId]);

  // Flat list of verse lines for audio chunking & line highlighting
  const flatLines = useMemo(() => {
    if (!activeEntry) return [];
    const lines: string[] = [];
    for (const st of activeEntry.stanzas) {
      for (const ln of st.lines) {
        if (ln.trim()) lines.push(ln.trim());
      }
    }
    return lines;
  }, [activeEntry]);

  // Stop active audio cleanly when switching texts
  const stopAudioRecitation = () => {
    abortRef.current?.abort();
    cancelSpeechRef.current?.();
    cancelSpeechRef.current = null;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current = null;
    }
    setIsAudioPlaying(false);
    setIsAudioLoading(false);
    setAudioCurrentSec(0);
    setAudioDurationSec(0);
    setActiveGlobalLineIdx(-1);
    setActiveChunkIndex(0);
    setAudioError(null);
  };

  useEffect(() => {
    stopAudioRecitation();
    if (activeEntry?.japaTarget) {
      setJapaTarget(activeEntry.japaTarget);
    } else {
      setJapaTarget(108);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeEntry?.id]);

  const playChunkAtIndex = async (
    chunks: AudioRecitationChunk[],
    chunkIdx: number
  ) => {
    if (!activeEntry || chunkIdx >= chunks.length) {
      setIsAudioPlaying(false);
      setActiveGlobalLineIdx(-1);
      return;
    }

    const chunk = chunks[chunkIdx];
    setActiveChunkIndex(chunkIdx);
    setIsAudioLoading(true);
    setAudioError(null);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const { objectUrl } = await fetchGeminiTtsAudioUrl({
        scriptHi: chunk.scriptText,
        voiceName: voice,
        mode: 'bhakti',
        signal: controller.signal,
      });

      if (controller.signal.aborted) return;

      if (audioElRef.current) {
        audioElRef.current.pause();
      }
      const audio = new Audio(objectUrl);
      audioElRef.current = audio;

      audio.onloadedmetadata = () => {
        setAudioDurationSec(audio.duration || 0);
      };
      audio.ontimeupdate = () => {
        setAudioCurrentSec(audio.currentTime);
        if (audio.duration > 0) {
          const ratio = audio.currentTime / audio.duration;
          const seg = chunk.lineTimeline.find(
            (s) => ratio >= s.startRatio && ratio <= s.endRatio
          );
          if (seg) {
            setActiveGlobalLineIdx(chunk.globalLineIndices[seg.index] ?? -1);
          }
        }
      };
      audio.onended = () => {
        if (chunkIdx + 1 < chunks.length) {
          void playChunkAtIndex(chunks, chunkIdx + 1);
        } else {
          setIsAudioPlaying(false);
          setActiveGlobalLineIdx(-1);
        }
      };
      audio.onerror = () => {
        setIsAudioPlaying(false);
        setIsAudioLoading(false);
        setAudioError(
          isEn
            ? 'Unable to play generated audio.'
            : 'ऑडियो चलाने में समस्या आई।'
        );
      };

      await audio.play();
      setIsAudioLoading(false);
      setIsAudioPlaying(true);
    } catch {
      if (controller.signal.aborted) return;
      // Fallback seamlessly to device speech synthesis
      const cancel = playDeviceSpeechFallback({
        text: chunk.scriptText,
        lang: 'hi-IN',
        onStart: () => {
          setIsAudioLoading(false);
          setIsAudioPlaying(true);
          setAudioError(null);
        },
        onEnd: () => {
          if (chunkIdx + 1 < chunks.length) {
            void playChunkAtIndex(chunks, chunkIdx + 1);
          } else {
            setIsAudioPlaying(false);
            setActiveGlobalLineIdx(-1);
            cancelSpeechRef.current = null;
          }
        },
        onError: () => {
          setIsAudioLoading(false);
          setIsAudioPlaying(false);
          setAudioError(
            isEn
              ? 'Audio recitation unavailable offline.'
              : 'ऑडियो पाठ सेवा अभी अनुपलब्ध है।'
          );
        },
      });

      if (cancel) {
        cancelSpeechRef.current = cancel;
      } else {
        setIsAudioLoading(false);
        setIsAudioPlaying(false);
        setAudioError(
          isEn
            ? 'Gemini TTS recitation unavailable.'
            : 'ऑडियो पाठ सेवा अभी अनुपलब्ध है।'
        );
      }
    }
  };

  const handleToggleRecitation = () => {
    if (isAudioPlaying) {
      stopAudioRecitation();
      return;
    }
    if (audioElRef.current && audioElRef.current.paused && audioCurrentSec > 0) {
      void audioElRef.current.play();
      setIsAudioPlaying(true);
      return;
    }
    const chunks = buildRecitationChunks(flatLines, 2600);
    chunksRef.current = chunks;
    if (chunks.length === 0) return;
    void playChunkAtIndex(chunks, 0);
  };

  const toggleFavorite = (id: string) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [id, ...prev]
    );
  };

  const activeEntryJapa = activeEntry
    ? japaMap[activeEntry.id] ?? { count: 0, malas: 0 }
    : { count: 0, malas: 0 };

  const handleTapBead = () => {
    if (!activeEntry) return;
    if (japaChimeOn) playSoftBeadClick();
    setJapaMap((prev) => {
      const cur = prev[activeEntry.id] ?? { count: 0, malas: 0 };
      const nextCount = cur.count + 1;
      if (nextCount >= japaTarget) {
        return {
          ...prev,
          [activeEntry.id]: { count: 0, malas: cur.malas + 1 },
        };
      }
      return {
        ...prev,
        [activeEntry.id]: { count: nextCount, malas: cur.malas },
      };
    });
  };

  const handleResetEntryJapa = () => {
    if (!activeEntry) return;
    setJapaMap((prev) => ({
      ...prev,
      [activeEntry.id]: { count: 0, malas: 0 },
    }));
  };

  const todayRecommended = useMemo(
    () =>
      BHAKTI_ENTRIES.filter((e) => e.weekdayIndex === panchang.weekdayIndex).slice(
        0,
        3
      ),
    [panchang.weekdayIndex]
  );

  const fontSizeClass =
    fontSize === 'sm'
      ? 'text-sm leading-relaxed'
      : fontSize === 'lg'
        ? 'text-lg leading-loose'
        : 'text-base leading-relaxed';

  const isMantraActive = activeEntry?.category === 'mantra' || showJapaDrawer;
  const japaProgressPct = Math.min(
    100,
    Math.round((activeEntryJapa.count / Math.max(1, japaTarget)) * 100)
  );

  // Track global line index across stanzas while rendering
  let runningLineIdx = 0;

  return (
    <div className="flex flex-col gap-6">
      {/* Workspace Editorial Header */}
      <section className="flex flex-col gap-2.5 border-b border-light-outline-variant dark:border-dark-outline-variant pb-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              {
                id: 'library',
                icon: 'menu_book',
                hi: 'पुस्तकालय',
                en: 'Library',
              },
              {
                id: 'mala',
                icon: 'radio_button_checked',
                hi: 'डिजिटल माला',
                en: 'Digital Mala',
              },
              {
                id: 'prashnavali',
                icon: 'grid_on',
                hi: 'प्रश्नावली',
                en: 'Prashnavali',
              },
              {
                id: 'anushthan',
                icon: 'event_repeat',
                hi: '४०-दिन अनुष्ठान',
                en: 'Anushthan',
              },
              {
                id: 'yantra',
                icon: 'spa',
                hi: 'यन्त्र व मुद्रा',
                en: 'Yantra & Mudra',
              },
            ] as const
          ).map((m) => {
            const active = workspaceMode === m.id;
            const tooltipText =
              m.id === 'library'
                ? isEn
                  ? `${BHAKTI_ENTRIES.length} Sacred Texts Available Offline · ${panchang.weekdayHi}`
                  : `${BHAKTI_ENTRIES.length} प्रामाणिक पाठ ऑफ़लाइन उपलब्ध · ${panchang.weekdayHi}`
                : undefined;
            return (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setWorkspaceMode(m.id)}
                title={tooltipText}
                className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all inline-flex items-center gap-1.5 shrink-0 ${
                  active
                    ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-md shadow-amber-500/25 font-bold scale-[1.02]'
                    : 'border border-amber-200/70 dark:border-amber-800/60 bg-white/80 dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-amber-50 dark:hover:bg-amber-950/40'
                }`}
              >
                <span className={`material-symbols-outlined text-[15px] ${active ? 'text-white' : 'text-amber-600 dark:text-amber-400'}`} aria-hidden="true">
                  {m.icon}
                </span>
                <span>{isEn ? m.en : m.hi}</span>
              </button>
            );
          })}
          <button
            type="button"
            role="tab"
            aria-selected={workspaceMode === 'sankalp'}
            onClick={() => setWorkspaceMode('sankalp')}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all inline-flex items-center gap-1.5 shrink-0 ${
              workspaceMode === 'sankalp'
                ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-md shadow-amber-500/25 font-bold scale-[1.02]'
                : 'border border-amber-200/70 dark:border-amber-800/60 bg-white/80 dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-amber-50 dark:hover:bg-amber-950/40'
            }`}
            title={isEn ? 'Live-Panchang Sankalp Generator' : 'लाइव पंचांग संकल्प जनरेटर'}
          >
            <span className={`material-symbols-outlined text-[15px] ${workspaceMode === 'sankalp' ? 'text-white' : 'text-amber-600 dark:text-amber-400'}`} aria-hidden="true">volunteer_activism</span>
            <span>{isEn ? 'Sankalp' : 'संकल्प'}</span>
          </button>
          <div className="relative shrink-0 w-full sm:w-48 ml-auto">
            <span
              className="material-symbols-outlined text-[18px] text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            >
              search
            </span>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                isEn
                  ? 'Search Aarti, Mantra...'
                  : 'आरती, मंत्र खोजें...'
              }
              className="w-full min-h-[40px] pl-9 pr-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs text-light-on-surface dark:text-dark-on-surface placeholder:text-light-outline dark:placeholder:text-dark-outline focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
            />
          </div>
        </div>

        {/* Compact Ambient Vedic Soundscape Bar (next line after search box) */}
        <VedicAmbientSoundscapePanel languageMode={languageMode} compact={true} />
      </section>



        {/* Deity Quick-Filter Bar (Left Aligned) */}
        {workspaceMode === 'library' && (
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-start gap-1.5" role="tablist" aria-label={isEn ? 'Deity Filter' : 'देवता फ़िल्टर'}>
              {DEITY_FILTER_OPTIONS.filter((d) => d.id !== 'all').map((d) => {
                const active = isDeityPillsOpen && deityFilter === d.id;
                const deityIcons: Record<string, string> = {
                  ganesh: 'temple_hindu',
                  shiva: 'nights_stay',
                  'vishnu-ram-krishna': 'local_florist',
                  devi: 'flare',
                  hanuman: 'local_fire_department',
                  navagraha: 'wb_sunny',
                };
                const iconName = deityIcons[d.id] ?? 'auto_awesome';

                return (
                  <button
                    key={d.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => {
                      if (isDeityPillsOpen && deityFilter === d.id) {
                        setIsDeityPillsOpen(false);
                      } else {
                        setDeityFilter(d.id);
                        setIsDeityPillsOpen(true);
                      }
                    }}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all inline-flex items-center gap-1.5 whitespace-nowrap ${
                      active
                        ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-md shadow-amber-500/25 font-bold scale-[1.02]'
                        : 'border border-amber-200/70 dark:border-amber-800/60 bg-white/80 dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-amber-50 dark:hover:bg-amber-950/40'
                    }`}
                  >
                    <span
                      className={`material-symbols-outlined text-[15px] ${
                        active ? 'text-white' : 'text-amber-600 dark:text-amber-400'
                      }`}
                      aria-hidden="true"
                    >
                      {iconName}
                    </span>
                    <span>{d.labelHi}</span>
                  </button>
                );
              })}
            </div>

            {/* Today's Pick & Sacred Text Pills (visible only after clicking a deity pill or searching) */}
            {(isDeityPillsOpen || searchQuery.trim().length > 0) && (
            <div className="flex flex-col gap-2 pt-2 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50">
              {todayRecommended.length > 0 && todayRecommended[0].deityGroup === deityFilter && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-xs font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant mr-1">
                    {isEn ? "Today's Pick:" : 'आज का विशेष पाठ:'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryFilter('all');
                      setDeityFilter(todayRecommended[0].deityGroup);
                      setIsDeityPillsOpen(true);
                      setSelectedId(todayRecommended[0].id);
                    }}
                    title={`${todayRecommended[0].titleHi} · ${todayRecommended[0].readTimeHi}`}
                    className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all inline-flex items-center gap-1.5 whitespace-nowrap ${
                      activeEntry?.id === todayRecommended[0].id
                        ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-md shadow-amber-500/25 font-bold scale-[1.02]'
                        : 'border border-amber-200/70 dark:border-amber-800/60 bg-white/80 dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-amber-50 dark:hover:bg-amber-950/40'
                    }`}
                  >
                    <span
                      className={`material-symbols-outlined text-[15px] ${
                        activeEntry?.id === todayRecommended[0].id
                          ? 'text-white'
                          : 'text-amber-600 dark:text-amber-400'
                      }`}
                      aria-hidden="true"
                    >
                      star
                    </span>
                    <span>{todayRecommended[0].titleHi}</span>
                  </button>
                </div>
              )}

              {groupedEntries ? (
                <div className="flex flex-col gap-2">
                  {groupedEntries.map((group) => (
                    <div key={group.deityGroup} className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] font-bold text-amber-700 dark:text-amber-300 uppercase tracking-wider mr-1 shrink-0">
                        {group.deityNameHi}:
                      </span>
                      {group.entries.map((entry) => {
                        const active = activeEntry?.id === entry.id;
                        const isFav = favorites.includes(entry.id);
                        return (
                          <button
                            key={entry.id}
                            type="button"
                            onClick={() => setSelectedId(entry.id)}
                            title={`${entry.titleHi} · ${entry.readTimeHi}`}
                            className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all inline-flex items-center gap-1.5 whitespace-nowrap ${
                              active
                                ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-md shadow-amber-500/25 font-bold scale-[1.02]'
                                : 'border border-amber-200/70 dark:border-amber-800/60 bg-white/80 dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-amber-50 dark:hover:bg-amber-950/40'
                            }`}
                          >
                            <span
                              className={`material-symbols-outlined text-[15px] ${
                                active ? 'text-white' : 'text-amber-600 dark:text-amber-400'
                              }`}
                              aria-hidden="true"
                            >
                              {entry.category === 'aarti' ? 'music_note' : 'menu_book'}
                            </span>
                            <span>{entry.titleHi}</span>
                            {isFav && (
                              <span
                                className={`material-symbols-outlined material-symbols-filled text-[13px] ${
                                  active ? 'text-white' : 'text-amber-600 dark:text-amber-400'
                                }`}
                                aria-hidden="true"
                              >
                                bookmark
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-1.5">
                  {filteredEntries.map((entry) => {
                    const active = activeEntry?.id === entry.id;
                    const isFav = favorites.includes(entry.id);
                    return (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => setSelectedId(entry.id)}
                        title={`${entry.titleHi} · ${entry.deityNameHi} · ${entry.readTimeHi}`}
                        className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-all inline-flex items-center gap-1.5 whitespace-nowrap ${
                          active
                            ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-md shadow-amber-500/25 font-bold scale-[1.02]'
                            : 'border border-amber-200/70 dark:border-amber-800/60 bg-white/80 dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-amber-50 dark:hover:bg-amber-950/40'
                        }`}
                      >
                        <span
                          className={`material-symbols-outlined text-[15px] ${
                            active ? 'text-white' : 'text-amber-600 dark:text-amber-400'
                          }`}
                          aria-hidden="true"
                        >
                          {entry.category === 'aarti' ? 'music_note' : 'menu_book'}
                        </span>
                        <span>{entry.titleHi}</span>
                        {isFav && (
                          <span
                            className={`material-symbols-outlined material-symbols-filled text-[13px] ${
                              active ? 'text-white' : 'text-amber-600 dark:text-amber-400'
                            }`}
                            aria-hidden="true"
                          >
                            bookmark
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {filteredEntries.length === 0 && (
                <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 text-center text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn
                    ? 'No devotional texts match your filter.'
                    : 'खोज के अनुसार कोई पाठ नहीं मिला।'}
                </div>
              )}
            </div>
            )}
          </div>
        )}

      {workspaceMode === 'mala' ? (
        <DigitalMalaTimerView />
      ) : workspaceMode === 'prashnavali' ? (
        <PrashnavaliView panchang={panchang} languageMode={languageMode} />
      ) : workspaceMode === 'anushthan' ? (
        <AnushthanPlannerView panchang={panchang} languageMode={languageMode} />
      ) : workspaceMode === 'yantra' ? (
        <YantraMudraStudioView languageMode={languageMode} />
      ) : workspaceMode === 'sankalp' ? (
        <div className="max-w-4xl mx-auto w-full">
          <SankalpGeneratorPanel
            panchang={panchang}
            languageMode={languageMode}
          />
        </div>
      ) : categoryFilter === 'vrat' ? (
        <VratRemindersView panchang={panchang} languageMode={languageMode} />
      ) : (
        /* Full-width Scripture Reader */
        <section className="w-full">
        {/* Main Column: Scripture Reader + Audio Recitation + 108 Japa Counter */}
        <div className="w-full flex flex-col gap-4">
          {activeEntry ? (
            <>
              {/* Audio Recitation & Tanpura Bar */}
              <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-4 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleToggleRecitation}
                      disabled={isAudioLoading}
                      className="inline-flex items-center gap-1.5 px-4 min-h-[38px] rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white shadow-md shadow-orange-500/25 disabled:opacity-50 text-xs font-bold whitespace-nowrap transition-all active:scale-95"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        {isAudioLoading
                          ? 'hourglass_top'
                          : isAudioPlaying
                            ? 'pause'
                            : 'play_arrow'}
                      </span>
                      <span>
                        {isAudioLoading
                          ? isEn
                            ? 'Generating...'
                            : 'पाठ तैयार...'
                          : isAudioPlaying
                            ? isEn
                              ? 'Pause'
                              : 'रोकें'
                            : isEn
                              ? 'Recite Audio'
                              : 'ऑडियो पाठ'}
                      </span>
                    </button>

                    {(isAudioPlaying || audioCurrentSec > 0) && (
                      <button
                        type="button"
                        onClick={stopAudioRecitation}
                        aria-label={isEn ? 'Stop audio' : 'ऑडियो बंद करें'}
                        className="w-9 h-9 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error"
                      >
                        <span className="material-symbols-outlined text-[18px]">stop</span>
                      </button>
                    )}

                    <select
                      aria-label={isEn ? 'Voice selector' : 'पाठ स्वर'}
                      value={voice}
                      onChange={(e) => {
                        stopAudioRecitation();
                        setVoice(e.target.value as GeminiTtsVoiceId);
                      }}
                      className="min-h-[38px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-2.5 text-xs text-light-on-surface dark:text-dark-on-surface"
                    >
                      {DEVOTIONAL_VOICE_OPTIONS.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.labelHi}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setTanpuraEnabled((prev) => {
                          const next = !prev;
                          if (next) {
                            tanpuraRef.current?.start();
                          } else {
                            tanpuraRef.current?.fadeOut();
                          }
                          return next;
                        });
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 min-h-[34px] rounded-lg border text-xs font-medium transition-colors ${
                        tanpuraEnabled
                          ? 'border-light-tertiary dark:border-dark-tertiary bg-light-tertiary dark:bg-dark-tertiary text-light-on-tertiary dark:text-dark-on-tertiary'
                          : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                        graphic_eq
                      </span>
                      <span>{isEn ? '136Hz Om' : 'ॐ तानपुरा'}</span>
                    </button>

                    {audioDurationSec > 0 && (
                      <span className="font-mono text-xs tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {formatAudioTime(audioCurrentSec)} / {formatAudioTime(audioDurationSec)}
                      </span>
                    )}
                  </div>
                </div>

                {audioDurationSec > 0 && (
                  <div className="h-1.5 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                    <div
                      className="h-full bg-light-primary dark:bg-dark-primary transition-all duration-150"
                      style={{
                        width: `${Math.min(100, (audioCurrentSec / audioDurationSec) * 100)}%`,
                      }}
                    />
                  </div>
                )}

                {chunksRef.current.length > 1 && isAudioPlaying && (
                  <div className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn
                      ? `Recitation Part ${activeChunkIndex + 1} / ${chunksRef.current.length}`
                      : `पाठ खंड ${activeChunkIndex + 1} / ${chunksRef.current.length}`}
                  </div>
                )}

                {audioError && (
                  <p className="text-xs text-light-error dark:text-dark-error">
                    {audioError}
                  </p>
                )}
              </article>

              {/* Interactive 108-Bead Jap Counter (Always open for Mantras, toggleable for others) */}
              {isMantraActive && (
                <article className="rounded-xl border border-light-primary/35 dark:border-dark-primary/35 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-5 flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="font-title text-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                        {isEn ? '108-Bead Japa Mala Counter' : '१०८ मनका जप माला काउंटर'}
                      </h3>
                      <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn
                          ? `Completed Malas: ${activeEntryJapa.malas}`
                          : `पूर्ण मालाएँ: ${activeEntryJapa.malas}`}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {([11, 21, 54, 108] as const).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setJapaTarget(t)}
                          className={`px-2 py-1 rounded text-[11px] font-mono tabular-nums font-medium ${
                            japaTarget === t
                              ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                              : 'border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Bead Progress Bar */}
                  <div className="h-2 rounded-full bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                    <div
                      className="h-full bg-light-secondary dark:bg-dark-secondary transition-all duration-150"
                      style={{ width: `${japaProgressPct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-1">
                    <div className="flex items-baseline gap-1 font-mono tabular-nums">
                      <span className="text-3xl font-bold text-light-primary dark:text-dark-primary">
                        {activeEntryJapa.count}
                      </span>
                      <span className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        / {japaTarget}
                      </span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setJapaChimeOn((v) => !v)}
                        aria-label={isEn ? 'Toggle bead chime' : 'मनका ध्वनि'}
                        className="w-9 h-9 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant"
                        title={japaChimeOn ? 'Sound On' : 'Muted'}
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          {japaChimeOn ? 'volume_up' : 'volume_off'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={handleResetEntryJapa}
                        aria-label={isEn ? 'Reset Japa' : 'जप रीसेट'}
                        className="w-9 h-9 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error"
                      >
                        <span className="material-symbols-outlined text-[18px]">refresh</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleTapBead}
                        className="inline-flex items-center gap-1.5 px-5 min-h-[42px] rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container active:scale-95 transition-transform text-xs font-semibold whitespace-nowrap"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          touch_app
                        </span>
                        <span>{isEn ? '+1 Bead' : '+१ मनका जप'}</span>
                      </button>
                    </div>
                  </div>
                </article>
              )}

              {/* Devanagari Scripture Reader Card */}
              <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-6 flex flex-col gap-5">
                <header className="flex flex-wrap items-start justify-between gap-3 border-b border-light-outline-variant dark:border-dark-outline-variant pb-4">
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-medium text-light-secondary dark:text-dark-secondary">
                      {activeEntry.deityNameHi} · {activeEntry.bestDayHi}
                    </div>
                    <h2 className="font-headline text-2xl font-bold text-light-on-surface dark:text-dark-on-surface mt-1">
                      {activeEntry.titleHi}
                    </h2>
                    <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                      {activeEntry.subtitleHi}
                    </p>
                  </div>

                  {/* Reader Utility Controls */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {activeEntry.category !== 'mantra' && (
                      <button
                        type="button"
                        onClick={() => setShowJapaDrawer((v) => !v)}
                        className={`px-2.5 min-h-[34px] rounded-lg border text-xs font-medium transition-colors ${
                          showJapaDrawer
                            ? 'border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary'
                            : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                        }`}
                      >
                        {isEn ? '108 Jap' : '१०८ जप'}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setShowMeanings((v) => !v)}
                      className={`px-2.5 min-h-[34px] rounded-lg border text-xs font-medium transition-colors ${
                        showMeanings
                          ? 'border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary'
                          : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                      }`}
                    >
                      {isEn ? 'Meaning' : 'भावार्थ'}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setFontSize((prev) =>
                          prev === 'sm' ? 'md' : prev === 'md' ? 'lg' : 'sm'
                        )
                      }
                      aria-label={isEn ? 'Cycle text size' : 'अक्षर आकार बदलें'}
                      className="px-2.5 min-h-[34px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-semibold text-light-on-surface dark:text-dark-on-surface"
                    >
                      {fontSize === 'sm' ? 'A-' : fontSize === 'lg' ? 'A+' : 'A'}
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleFavorite(activeEntry.id)}
                      aria-label={isEn ? 'Bookmark' : 'बुकमार्क'}
                      className="w-9 h-9 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-secondary dark:text-dark-secondary hover:bg-light-surface-container"
                    >
                      <span
                        className={`material-symbols-outlined text-[18px] ${
                          favorites.includes(activeEntry.id)
                            ? 'material-symbols-filled'
                            : ''
                        }`}
                      >
                        {favorites.includes(activeEntry.id)
                          ? 'bookmark'
                          : 'bookmark_border'}
                      </span>
                    </button>
                  </div>
                </header>

                {/* Opening Verse if present */}
                {activeEntry.openingVerseHi && (
                  <div className="p-3.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container text-sm font-medium text-light-primary dark:text-dark-primary leading-relaxed">
                    {activeEntry.openingVerseHi}
                  </div>
                )}

                {/* Stanzas */}
                <div className="flex flex-col gap-5 max-h-[520px] overflow-y-auto pr-2">
                  {activeEntry.stanzas.map((stanza, sIdx) => (
                    <div
                      key={sIdx}
                      className={`flex flex-col gap-1.5 ${
                        sIdx > 0
                          ? 'pt-4 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60'
                          : ''
                      }`}
                    >
                      {stanza.headingHi && (
                        <h3 className="text-xs font-semibold text-light-secondary dark:text-dark-secondary">
                          {stanza.headingHi}
                        </h3>
                      )}
                      {stanza.lines.map((line, lIdx) => {
                        const myLineIdx = line.trim() ? runningLineIdx++ : -1;
                        const isHighlighted =
                          isAudioPlaying &&
                          activeGlobalLineIdx >= 0 &&
                          myLineIdx === activeGlobalLineIdx;
                        return (
                          <p
                            key={lIdx}
                            className={`${fontSizeClass} rounded px-1.5 -mx-1.5 transition-colors ${
                              isHighlighted
                                ? 'bg-light-secondary-container/40 dark:bg-dark-secondary-container/40 text-light-primary dark:text-dark-primary font-semibold'
                                : 'text-light-on-surface dark:text-dark-on-surface'
                            }`}
                          >
                            {line}
                          </p>
                        );
                      })}
                      {showMeanings && stanza.meaningHi && (
                        <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed mt-1">
                          {stanza.meaningHi}
                        </p>
                      )}
                    </div>
                  ))}
                </div>

                {/* Samagri Checklist, Vidhi & Phalashruti */}
                {(activeEntry.poojaSamagriHi?.length ||
                  activeEntry.vidhiTipHi ||
                  activeEntry.phalaShrutiHi) && (
                  <div className="pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3 text-xs">
                    {activeEntry.poojaSamagriHi && activeEntry.poojaSamagriHi.length > 0 && (
                      <div>
                        <div className="font-semibold text-light-on-surface dark:text-dark-on-surface mb-2">
                          {isEn ? 'Pooja Samagri Checklist' : 'पूजन सामग्री सूची'}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                          {activeEntry.poojaSamagriHi.map((item, idx) => {
                            const key = `${activeEntry.id}-${idx}`;
                            const checked = Boolean(checkedSamagri[key]);
                            return (
                              <label
                                key={key}
                                className="flex items-center gap-2 p-2 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container cursor-pointer"
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    setCheckedSamagri((prev) => ({
                                      ...prev,
                                      [key]: !prev[key],
                                    }))
                                  }
                                  className="rounded accent-light-primary dark:accent-dark-primary"
                                />
                                <span
                                  className={
                                    checked
                                      ? 'line-through text-light-on-surface-variant dark:text-dark-on-surface-variant'
                                      : 'text-light-on-surface dark:text-dark-on-surface'
                                  }
                                >
                                  {item}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {activeEntry.vidhiTipHi && (
                      <div className="p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container">
                        <span className="font-semibold text-light-primary dark:text-dark-primary">
                          {isEn ? 'Recitation Vidhi: ' : 'पाठ विधि: '}
                        </span>
                        <span className="text-light-on-surface dark:text-dark-on-surface">
                          {activeEntry.vidhiTipHi}
                        </span>
                      </div>
                    )}

                    {activeEntry.phalaShrutiHi && (
                      <div className="p-3 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container">
                        <span className="font-semibold text-light-tertiary dark:text-dark-tertiary">
                          {isEn ? 'Phalashruti: ' : 'फलश्रुति: '}
                        </span>
                        <span className="text-light-on-surface dark:text-dark-on-surface">
                          {activeEntry.phalaShrutiHi}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </article>
            </>
          ) : null}
        </div>

      </section>
      )}
    </div>
  );
};
