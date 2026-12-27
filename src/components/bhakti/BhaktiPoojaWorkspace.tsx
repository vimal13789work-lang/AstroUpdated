import { appNow } from '../../lib/cityTime';
import { isHidden } from '../../data/unverifiedFeatures';
import { SadhanaPracticeViews } from './SadhanaPracticeViews';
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
import { VedicKathaStoriesView } from './VedicKathaStoriesView';
import { SadhanaDailyTrackerCard } from './SadhanaDailyTrackerCard';
import { SadhanaCompanionToolkit } from './SadhanaCompanionToolkit';
import { useToast } from '../../context/ToastContext';
import {
  PaathStats,
  UX_STORAGE_KEYS,
  loadPaathStats,
  loadRecentScriptureIds,
  markPaathCompleted,
  playGentleBell,
  recordRecentScripture,
  triggerHaptic,
} from '../../lib/uxEnhancements';
import { MotionSubTabBar } from '../ui';
import type { SadhanaModeId } from '../../types/navigation';

const STORAGE_BHAKTI_FAVS_KEY = 'surya_panchang_bhakti_favorites_v1';
const STORAGE_BHAKTI_FONT_KEY = 'surya_panchang_bhakti_fontsize_v1';
const STORAGE_BHAKTI_JAPA_MAP_KEY = 'astropi_bhakti_japa_map_v1';
type ReaderSurfaceTheme = 'parchment' | 'ivory' | 'night-amber';

type ReaderFontSize = 'sm' | 'md' | 'lg';
type CategoryFilter = 'all' | 'favorites' | BhaktiCategoryId;

export const CATEGORY_EN_LABEL_MAP: Record<BhaktiCategoryId, string> = {
  aarti: 'Aarti',
  chalisa: 'Chalisa',
  stotram: 'Stotram',
  ashtakam: 'Ashtakam',
  stuti: 'Stuti',
  satnaam: '108 Names',
  suktam: 'Suktam',
  mantra: 'Mantras',
  katha: 'Katha',
  pooja: 'Pooja Vidhi',
  vrat: 'Vrat & Fast',
};

export function getCategoryFilterEnLabel(cat: CategoryFilter): string {
  if (cat === 'all') return 'All Texts';
  if (cat === 'favorites') return 'Saved Bookmarks';
  return CATEGORY_EN_LABEL_MAP[cat] || cat;
}

export function getCategoryIcon(category: BhaktiCategoryId): string {
  switch (category) {
    case 'aarti':
      return 'music_note';
    case 'chalisa':
      return 'auto_stories';
    case 'stotram':
      return 'temple_hindu';
    case 'ashtakam':
      return 'spa';
    case 'stuti':
      return 'favorite';
    case 'satnaam':
      return 'format_list_numbered';
    case 'suktam':
      return 'menu_book';
    case 'mantra':
      return 'flare';
    case 'vrat':
      return 'calendar_month';
    case 'pooja':
      return 'local_fire_department';
    case 'katha':
      return 'history_edu';
    default:
      return 'auto_awesome';
  }
}

export function normalizeSearchText(text: string): string {
  return text
    .toLowerCase()
    .replace(/[०]/g, '0')
    .replace(/[१]/g, '1')
    .replace(/[२]/g, '2')
    .replace(/[३]/g, '3')
    .replace(/[४]/g, '4')
    .replace(/[५]/g, '5')
    .replace(/[६]/g, '6')
    .replace(/[७]/g, '7')
    .replace(/[८]/g, '8')
    .replace(/[९]/g, '9')
    .replace(/strotam/g, 'stotram')
    .replace(/astakam/g, 'ashtakam')
    .replace(/chalisha/g, 'chalisa')
    .replace(/shatnam/g, 'satnaam')
    .replace(/sooktam/g, 'suktam')
    .replace(/[\u0902\u0901]/g, 'म')
    .trim();
}

export function matchesBhaktiQuery(entry: BhaktiEntry, rawQ: string): boolean {
  if (!rawQ.trim()) return true;
  const q = rawQ.trim().toLowerCase();
  const normQ = normalizeSearchText(rawQ);
  const qTerms = normQ.split(/\s+/).filter(Boolean);

  if (
    entry.titleHi.toLowerCase().includes(q) ||
    entry.keywords.toLowerCase().includes(q) ||
    entry.deityNameHi.toLowerCase().includes(q)
  ) {
    return true;
  }

  const haystack = normalizeSearchText(
    `${entry.titleHi} ${entry.subtitleHi} ${entry.deityNameHi} ${entry.category} ${CATEGORY_EN_LABEL_MAP[entry.category] || ''} ${entry.keywords} ${entry.bestDayHi} ${entry.sourceHi || ''}`
  );

  return qTerms.every((term) => haystack.includes(term));
}

const POPULAR_SEARCH_CHIPS = [
  { hi: 'हनुमान चालीसा', en: 'Hanuman Chalisa', q: 'हनुमान चालीसा' },
  { hi: 'शिव तांडव', en: 'Shiv Tandav', q: 'शिव तांडव' },
  { hi: 'श्री सूक्तम्', en: 'Shri Suktam', q: 'श्री सूक्त' },
  { hi: '१०८ नाम', en: '108 Divine Names', q: '१०८' },
  { hi: 'खाटू श्याम आरती', en: 'Khatu Shyam', q: 'खाटू श्याम' },
  { hi: 'महिषासुरमर्दिनी', en: 'Mahishasuramardini', q: 'महिषासुरमर्दिनी' },
  { hi: 'रुद्राष्टकम्', en: 'Rudrashtakam', q: 'रुद्राष्टक' },
  { hi: 'विष्णु सहस्रनाम', en: 'Vishnu Sahasranamam', q: 'सहस्रनाम' },
  { hi: 'कनकधारा', en: 'Kanakadhara', q: 'कनकधारा' },
  { hi: 'सूर्य अष्टकम्', en: 'Surya Ashtakam', q: 'सूर्य अष्टक' },
  { hi: 'पुरुष सूक्तम्', en: 'Purusha Suktam', q: 'पुरुष सूक्त' },
  { hi: 'गणेश आरती', en: 'Ganesh Aarti', q: 'गणेश आरती' },
];

interface BhaktiPoojaWorkspaceProps {
  panchang: PanchangData;
  languageMode: AppLanguageMode;
  routeCategory?: BhaktiCategoryId;
  routeEntryId?: string | null;
  onRouteChange?: (category: BhaktiCategoryId, entryId: string | null) => void;
  /** Date used by the practice tracker / mantra views (defaults to today). */
  selectedDate?: Date;
  /** Open a specific section (e.g. from an old "मन" link). */
  requestedMode?: SadhanaModeId | null;
  onModeChange?: (mode: SadhanaModeId) => void;
}

/** 10 Sadhana sections in 3 simple groups. */
const SADHANA_GROUPS: {
  id: 'path' | 'jap' | 'pragati';
  icon: string;
  hi: string;
  en: string;
  modes: { id: SadhanaModeId; icon: string; hi: string; en: string }[];
}[] = [
  {
    id: 'path',
    icon: 'menu_book',
    hi: 'पाठ व कथा',
    en: 'Read & Listen',
    modes: [
      { id: 'library', icon: 'menu_book', hi: 'आरती, चालीसा, स्तोत्र', en: 'Library' },
      { id: 'katha', icon: 'auto_stories', hi: 'कहानी / कथा', en: 'Katha' },
      { id: 'shastra', icon: 'history_edu', hi: 'शास्त्रीय मार्गदर्शिका', en: 'Scriptural Guide' },
      { id: 'prashnavali', icon: 'grid_on', hi: 'राम प्रश्नावली', en: 'Prashnavali' },
    ],
  },
  {
    id: 'jap',
    icon: 'radio_button_checked',
    hi: 'जप, मंत्र व ध्यान',
    en: 'Japa, Mantra & Dhyana',
    modes: [
      { id: 'mala', icon: 'radio_button_checked', hi: 'डिजिटल माला', en: 'Digital Mala' },
      ...(isHidden('daily-mantras') ? [] : [{ id: 'mantra-rituals' as const, icon: 'spa', hi: 'आज के मंत्र व अनुष्ठान', en: "Today's Mantras" }]),
      ...(isHidden('yantra-mudra') ? [] : [{ id: 'yantra' as const, icon: 'filter_vintage', hi: 'यन्त्र व मुद्रा', en: 'Yantra & Mudra' }]),
    ],
  },
  {
    id: 'pragati',
    icon: 'task_alt',
    hi: 'संकल्प व प्रगति',
    en: 'Sankalpa & Progress',
    modes: [
      { id: 'tracker', icon: 'task_alt', hi: 'साधना प्रगति व डायरी', en: 'Tracker & Journal' },
      { id: 'sankalp', icon: 'volunteer_activism', hi: 'संकल्प', en: 'Sankalpa' },
      { id: 'anushthan', icon: 'event_repeat', hi: '४०-दिन अनुष्ठान', en: 'Anushthan' },
    ],
  },
];

const allowedMode = (mode: SadhanaModeId): SadhanaModeId =>
  (mode === 'yantra' && isHidden('yantra-mudra')) || (mode === 'mantra-rituals' && isHidden('daily-mantras')) ? 'library' : mode;

function findSadhanaGroup(mode: SadhanaModeId) {
  return SADHANA_GROUPS.find((g) => g.modes.some((m) => m.id === mode)) ?? SADHANA_GROUPS[0];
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

let sharedBeadAudioCtx: AudioContext | null = null;

function playSoftBeadClick(): void {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedBeadAudioCtx || sharedBeadAudioCtx.state === 'closed') {
      sharedBeadAudioCtx = new AudioCtx();
    }
    const ctx = sharedBeadAudioCtx;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => undefined);
    }
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(528, ctx.currentTime);
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.08, ctx.currentTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => {
      try {
        osc.disconnect();
        gain.disconnect();
      } catch {
        // ignore
      }
    };
    osc.start();
    osc.stop(ctx.currentTime + 0.16);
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
  selectedDate,
  requestedMode,
  onModeChange,
}) => {
  const isEn = languageMode === 'en';
  const { showToast } = useToast();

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
    setRecentScriptureIds(recordRecentScripture(nextId));
    const entry = BHAKTI_ENTRIES.find((e) => e.id === nextId);
    if (entry) {
      onRouteChange?.(entry.category, entry.id);
    }
  };

  const [favorites, setFavorites] = useState<string[]>(() => loadFavorites());
  const [fontSize, setFontSize] = useState<ReaderFontSize>(() => loadFontSize());
  const [showMeanings, setShowMeanings] = useState<boolean>(true);
  const [focusReader, setFocusReader] = useState<boolean>(false);
  const [copiedEntry, setCopiedEntry] = useState<boolean>(false);
  const [activeManualStanza, setActiveManualStanza] = useState<number | null>(null);
  const [checkedSamagri, setCheckedSamagri] = useState<Record<string, boolean>>({});
  const [workspaceMode, setModeState] = useState<SadhanaModeId>(allowedMode(requestedMode ?? 'library'));
  const setWorkspaceMode = (mode: SadhanaModeId) => {
    setModeState(mode);
    onModeChange?.(mode);
  };
  useEffect(() => {
    if (requestedMode) setModeState(allowedMode(requestedMode));
  }, [requestedMode]);
  const activeSadhanaGroup = findSadhanaGroup(workspaceMode);

  // UX Upgrades: Collapsible Companion Dock, Recent Scriptures, Paath Stats, Teleprompter, Reader Theme, Audio Speed
  const [companionDockOpen, setCompanionDockOpen] = useState<boolean>(false);
  const [recentScriptureIds, setRecentScriptureIds] = useState<string[]>(() =>
    loadRecentScriptureIds()
  );
  const [paathStats, setPaathStats] = useState<PaathStats>(() => loadPaathStats());
  const [readerTheme, setReaderTheme] = useState<ReaderSurfaceTheme>(() => {
    try {
      const saved = localStorage.getItem(UX_STORAGE_KEYS.READER_THEME);
      if (saved === 'ivory' || saved === 'night-amber') return saved;
    } catch {
      // ignore
    }
    return 'parchment';
  });
  const [autoScrollActive, setAutoScrollActive] = useState<boolean>(false);
  const [autoScrollSpeed, setAutoScrollSpeed] = useState<'slow' | 'medium' | 'fast'>('medium');
  const [readerScrollPct, setReaderScrollPct] = useState<number>(0);
  const [audioRate, setAudioRate] = useState<0.75 | 1 | 1.25>(1);
  const readerScrollRef = useRef<HTMLDivElement | null>(null);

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
    try {
      localStorage.setItem(UX_STORAGE_KEYS.READER_THEME, readerTheme);
    } catch {
      // ignore
    }
  }, [readerTheme]);

  useEffect(() => {
    if (audioElRef.current) {
      audioElRef.current.playbackRate = audioRate;
    }
  }, [audioRate]);

  useEffect(() => {
    if (!autoScrollActive) return;
    const speedPxPerTick = autoScrollSpeed === 'slow' ? 0.6 : autoScrollSpeed === 'fast' ? 2.1 : 1.2;
    const timer = window.setInterval(() => {
      const el = readerScrollRef.current;
      if (!el) return;
      const maxScroll = el.scrollHeight - el.clientHeight;
      if (maxScroll <= 0) {
        setAutoScrollActive(false);
        return;
      }
      if (el.scrollTop + speedPxPerTick >= maxScroll) {
        el.scrollTop = maxScroll;
        setReaderScrollPct(100);
        setAutoScrollActive(false);
        showToast(isEn ? 'Reached end of scripture' : 'पाठ के अंत तक पहुँचे', 'info');
      } else {
        el.scrollTop += speedPxPerTick;
        setReaderScrollPct(Math.round((el.scrollTop / maxScroll) * 100));
      }
    }, 35);
    return () => window.clearInterval(timer);
  }, [autoScrollActive, autoScrollSpeed, isEn, showToast]);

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

  useEffect(() => {
    setActiveManualStanza(null);
  }, [selectedId]);

  const totalMatchesAcrossAll = useMemo(() => {
    const q = searchQuery.trim();
    if (!q) return 0;
    return BHAKTI_ENTRIES.filter((entry) => matchesBhaktiQuery(entry, q)).length;
  }, [searchQuery]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim();
    return BHAKTI_ENTRIES.filter((entry) => {
      if (categoryFilter === 'favorites') {
        if (!favorites.includes(entry.id)) return false;
      } else if (categoryFilter !== 'all' && entry.category !== categoryFilter) {
        return false;
      }
      if (!q && categoryFilter !== 'favorites' && deityFilter !== 'all' && entry.deityGroup !== deityFilter) {
        return false;
      }
      if (!q) return true;
      return matchesBhaktiQuery(entry, q);
    });
  }, [categoryFilter, deityFilter, searchQuery, favorites]);

  const activeEntry: BhaktiEntry | null = useMemo(() => {
    return (
      filteredEntries.find((e) => e.id === selectedId) ??
      filteredEntries[0] ??
      BHAKTI_ENTRIES[0] ??
      null
    );
  }, [filteredEntries, selectedId]);

  const navPool = filteredEntries.length > 0 ? filteredEntries : BHAKTI_ENTRIES;
  const activeNavIdx = activeEntry ? navPool.findIndex((e) => e.id === activeEntry.id) : -1;
  const handleCycleEntry = (delta: number) => {
    if (navPool.length <= 1) return;
    const base = activeNavIdx >= 0 ? activeNavIdx : 0;
    const nextIdx = (base + delta + navPool.length) % navPool.length;
    setSelectedId(navPool[nextIdx].id);
  };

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
      audio.playbackRate = audioRate;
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

  const handleCopyScripture = async (entry: BhaktiEntry) => {
    const body = entry.stanzas
      .map((s) =>
        [s.headingHi ? `${s.headingHi}` : '', ...s.lines, s.meaningHi ? `(${s.meaningHi})` : '']
          .filter(Boolean)
          .join('\n')
      )
      .join('\n\n');
    const text = `${entry.titleHi}\n${entry.subtitleHi}\n\n${body}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedEntry(true);
      window.setTimeout(() => setCopiedEntry(false), 2000);
    } catch {
      // Ignore clipboard denial
    }
  };

  const activeEntryJapa = activeEntry
    ? japaMap[activeEntry.id] ?? { count: 0, malas: 0 }
    : { count: 0, malas: 0 };

  const handleTapBeadBy = (delta: number) => {
    if (!activeEntry) return;
    if (japaChimeOn) playSoftBeadClick();
    triggerHaptic('light');
    setJapaMap((prev) => {
      const cur = prev[activeEntry.id] ?? { count: 0, malas: 0 };
      const total = cur.count + delta;
      const addedMalas = Math.floor(total / japaTarget);
      const rem = total % japaTarget;
      if (addedMalas > 0) {
        triggerHaptic('success');
        if (japaChimeOn) playGentleBell(528, 0.5);
        showToast(
          isEn ? `Completed ${addedMalas} Mala round!` : `${addedMalas} माला जप पूर्ण हुआ!`,
          'success'
        );
      }
      return {
        ...prev,
        [activeEntry.id]: { count: rem, malas: cur.malas + addedMalas },
      };
    });
  };

  const handleTapBead = () => handleTapBeadBy(1);

  const handleMarkPaathDone = () => {
    if (!activeEntry) return;
    const now = appNow();
    const dKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
    const updated = markPaathCompleted(activeEntry.id, dKey);
    setPaathStats(updated);
    triggerHaptic('success');
    playGentleBell(528, 0.5);
    showToast(
      isEn
        ? `Paath completed! Total completions: ${updated.totalCompleted}`
        : `पाठ पूर्ण चिह्नित! कुल पूर्ण पाठ: ${updated.totalCompleted}`,
      'success'
    );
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

  const activeEntryIndex = activeEntry
    ? filteredEntries.findIndex((e) => e.id === activeEntry.id)
    : -1;
  const prevEntry = activeEntryIndex > 0 ? filteredEntries[activeEntryIndex - 1] : null;
  const nextEntry =
    activeEntryIndex >= 0 && activeEntryIndex < filteredEntries.length - 1
      ? filteredEntries[activeEntryIndex + 1]
      : null;

  return (
    <div className="flex flex-col gap-5">
      {/* Workspace Mode Switcher + Search (Hidden in Focus Reader unless toggled back) */}
      {!focusReader && (
        <section className="flex flex-col gap-3 rounded-2xl border border-amber-200/80 dark:border-amber-800/50 bg-gradient-to-br from-amber-50/85 via-white to-rose-50/75 dark:from-amber-950/30 dark:via-dark-surface-container-low dark:to-rose-950/20 p-3.5 shadow-xs">
          {/* Step 1: pick a group (3) — Step 2: pick a section inside it */}
          <MotionSubTabBar
            className="ws-nav"
            layoutId="bhakti-group-subtabs"
            ariaLabel={isEn ? 'Sadhana groups' : 'साधना समूह'}
            accent="rose"
            size="sm"
            activeId={activeSadhanaGroup.id}
            onSelect={(groupId) => {
              const group = SADHANA_GROUPS.find((g) => g.id === groupId);
              if (group && group.id !== activeSadhanaGroup.id) setWorkspaceMode(group.modes[0].id);
            }}
            items={SADHANA_GROUPS.map((g) => ({
              id: g.id,
              icon: g.icon,
              label: isEn ? g.en : g.hi,
            }))}
          />
          <MotionSubTabBar
            className="ws-nav"
            layoutId="bhakti-mode-subtabs"
            ariaLabel={isEn ? 'Sadhana sections' : 'साधना अनुभाग'}
            accent="amber"
            size="sm"
            activeId={workspaceMode}
            onSelect={setWorkspaceMode}
            items={activeSadhanaGroup.modes.map((m) => ({
              id: m.id,
              icon: m.icon,
              label: isEn ? m.en : m.hi,
            }))}
          />

          {/* Collapsible Sadhana Companion Dock (keeps scriptures immediately above the fold) */}
          <div className="rounded-xl border border-amber-200/70 dark:border-amber-800/50 bg-white/85 dark:bg-dark-surface-container/75 px-3.5 py-2.5 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span className="font-bold text-amber-950 dark:text-amber-100 inline-flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-orange-600 dark:text-amber-400" aria-hidden="true">spa</span>
                  {isEn ? 'Sadhana Soundscape & Daily Tracker' : 'साधना ध्वनि एवं दैनिक प्रगति पैनल'}
                </span>
                <span className="px-2 py-0.5 rounded-lg bg-amber-100/85 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200 font-mono text-[11px] font-bold tabular-nums">
                  {isEn
                    ? `Paaths completed: ${paathStats.totalCompleted}`
                    : `कुल पूर्ण पाठ: ${paathStats.totalCompleted}`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setCompanionDockOpen((v) => !v)}
                aria-expanded={companionDockOpen}
                className="px-3 py-1.5 rounded-xl border border-amber-300/80 dark:border-amber-700/60 bg-amber-50/70 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-950 dark:text-amber-200 text-[11px] font-bold inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors"
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  {companionDockOpen ? 'unfold_less' : 'unfold_more'}
                </span>
                <span>
                  {companionDockOpen
                    ? isEn
                      ? 'Hide Companion Dock'
                      : 'पैनल संक्षिप्त करें'
                    : isEn
                      ? 'Open Soundscape & Tracker'
                      : 'ध्वनि व साधना ट्रैकर खोलें'}
                </span>
              </button>
            </div>
            {companionDockOpen && (
              <div className="flex flex-col gap-3 pt-2 border-t border-amber-200/60 dark:border-amber-800/50">
                <VedicAmbientSoundscapePanel languageMode={languageMode} compact={true} />
                <SadhanaDailyTrackerCard languageMode={languageMode} />
                <SadhanaCompanionToolkit panchang={panchang} />
              </div>
            )}
          </div>
        </section>
      )}

      {/* Compact Single-Row Library Controls (Category + Deity + Horizontal Scripture Strip) */}
      {workspaceMode === 'library' && !focusReader && (
        <section className="flex flex-col gap-3">
          {/* Recently Read Scriptures Strip */}
          {recentScriptureIds.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap text-[11px]">
              <span className="text-[10px] uppercase tracking-wide font-semibold text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0 inline-flex items-center gap-1">
                <span className="material-symbols-outlined text-[14px] text-amber-600" aria-hidden="true">history</span>
                {isEn ? 'Recent:' : 'हालिया पाठ:'}
              </span>
              {recentScriptureIds.slice(0, 6).map((rid) => {
                const item = BHAKTI_ENTRIES.find((e) => e.id === rid);
                if (!item) return null;
                return (
                  <button
                    key={rid}
                    type="button"
                    onClick={() => {
                      setCategoryFilterState('all');
                      setDeityFilter('all');
                      setSelectedId(item.id);
                    }}
                    className={`px-2.5 py-1 rounded-lg border whitespace-nowrap shrink-0 font-medium ${
                      activeEntry?.id === item.id
                        ? 'border-amber-600 bg-amber-600 text-white'
                        : 'border-light-outline-variant dark:border-dark-outline-variant hover:border-amber-500'
                    } transition-colors`}
                  >
                    {item.titleHi}
                  </button>
                );
              })}
            </div>
          )}

          {/* Pustakalay Instant Scripture Search Bar */}
          <div className="flex flex-col gap-2 rounded-xl border border-amber-200/80 dark:border-amber-800/70 bg-gradient-to-r from-amber-50/60 via-orange-50/40 to-amber-50/60 dark:from-amber-950/25 dark:via-dark-surface-container dark:to-amber-950/25 p-3 sm:p-3.5 shadow-2xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900 dark:text-amber-200">
                <span className="material-symbols-outlined text-amber-600 dark:text-amber-400 text-[18px]" aria-hidden="true">
                  temple_hindu
                </span>
                <span>{isEn ? 'Pustakalay Scripture Search' : 'पुस्तकालय पाठ खोज'}</span>
                <span className="text-[11px] font-normal text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  · {BHAKTI_ENTRIES.length} {isEn ? 'scriptures' : 'प्रामाणिक पाठ'}
                </span>
              </div>
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="self-end sm:self-auto text-[11px] font-semibold text-amber-800 dark:text-amber-300 hover:underline inline-flex items-center gap-1"
                >
                  <span className="material-symbols-outlined text-[13px]" aria-hidden="true">close</span>
                  <span>{isEn ? 'Clear Search' : 'खोज साफ़ करें'}</span>
                </button>
              )}
            </div>

            <div className="relative flex items-center">
              <div className="absolute left-3.5 flex items-center pointer-events-none text-amber-700 dark:text-amber-400">
                <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
                  search
                </span>
              </div>
              <input
                type="text"
                inputMode="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setSearchQuery('');
                  }
                }}
                placeholder={
                  isEn
                    ? 'Search Aarti, Stotram, Stuti, Ashtakam, Chalisa, 108 Names, Suktam by title...'
                    : 'आरती, स्तोत्रम्, स्तुति, अष्टकम्, चालीसा, शतनाम, सूक्तम् शीर्षक से खोजें...'
                }
                aria-label={isEn ? 'Search scriptures by title' : 'शीर्षक द्वारा पाठ खोजें'}
                className="w-full min-h-[42px] pl-10 pr-24 rounded-xl border border-amber-300/80 dark:border-amber-700/80 bg-white/95 dark:bg-dark-surface-container text-xs sm:text-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/60 dark:placeholder:text-dark-on-surface-variant/60 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-600 dark:focus:border-amber-400 shadow-2xs transition-all motion-reduce:transition-none"
              />
              <div className="absolute right-2.5 flex items-center gap-1.5">
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label={isEn ? 'Clear search text' : 'खोज शब्द साफ़ करें'}
                    className="w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">close</span>
                  </button>
                )}
                <span className="text-[11px] font-semibold text-amber-900 dark:text-amber-200 bg-amber-100/90 dark:bg-amber-900/60 px-2 py-0.5 rounded-md border border-amber-300/60 dark:border-amber-700/60 tabular-nums">
                  {filteredEntries.length} {isEn ? 'found' : 'उपलब्ध'}
                </span>
              </div>
            </div>

            {/* Quick Suggestion Chips when no active search query */}
            {!searchQuery.trim() ? (
              <div className="flex items-center gap-1.5 flex-wrap py-0.5 text-[11px]">
                <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant shrink-0 font-medium text-[11px]">
                  {isEn ? 'Quick Find:' : 'त्वरित खोज:'}
                </span>
                {POPULAR_SEARCH_CHIPS.map((chip) => (
                  <button
                    key={chip.q}
                    type="button"
                    onClick={() => {
                      setSearchQuery(chip.q);
                      setCategoryFilter('all');
                      setDeityFilter('all');
                    }}
                    className="shrink-0 px-2.5 py-1 rounded-lg border border-amber-200/80 dark:border-amber-800/60 bg-white/80 dark:bg-dark-surface-container text-amber-950 dark:text-amber-100 hover:bg-amber-100/80 dark:hover:bg-amber-900/40 hover:border-amber-400 transition-colors inline-flex items-center gap-1"
                  >
                    <span className="material-symbols-outlined text-[13px] text-amber-600 dark:text-amber-400" aria-hidden="true">
                      auto_stories
                    </span>
                    <span>{isEn ? chip.en : chip.hi}</span>
                  </button>
                ))}
              </div>
            ) : (
              /* Scope reminder if search is scoped to a specific category */
              categoryFilter !== 'all' && categoryFilter !== 'favorites' && (
                <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-amber-900 dark:text-amber-200 bg-amber-100/60 dark:bg-amber-950/50 px-2.5 py-1 rounded-lg border border-amber-200 dark:border-amber-800/60">
                  <span>
                    {isEn
                      ? `Showing ${filteredEntries.length} matches within "${getCategoryFilterEnLabel(categoryFilter)}"`
                      : `'${BHAKTI_CATEGORY_TABS.find((c) => c.id === categoryFilter)?.labelHi || categoryFilter}' श्रेणी में ${filteredEntries.length} पाठ`}
                  </span>
                  {totalMatchesAcrossAll > filteredEntries.length && (
                    <button
                      type="button"
                      onClick={() => setCategoryFilter('all')}
                      className="font-bold underline text-amber-800 dark:text-amber-300 hover:text-amber-950 dark:hover:text-amber-100 transition-colors"
                    >
                      {isEn
                        ? `Show all ${totalMatchesAcrossAll} matches across library`
                        : `सभी श्रेणियों के ${totalMatchesAcrossAll} पाठ देखें`}
                    </button>
                  )}
                </div>
              )
            )}
          </div>

          {/* Live Search Results Preview Cards Grid */}
          {searchQuery.trim() && filteredEntries.length > 0 && (
            <div className="rounded-xl border border-amber-200 dark:border-amber-800/80 bg-white/70 dark:bg-dark-surface-container-low p-3 flex flex-col gap-2">
              <div className="text-[11px] font-bold uppercase tracking-wider text-amber-900 dark:text-amber-200 flex items-center justify-between">
                <span>
                  {isEn
                    ? `Matching Scriptures (${filteredEntries.length})`
                    : `खोज परिणाम — संबंधित पाठ (${filteredEntries.length})`}
                </span>
                <span className="text-[10px] font-normal text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'Tap any scripture to read' : 'पाठ पढ़ने हेतु स्पर्श करें'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-56 overflow-y-auto pr-1 overscroll-contain">
                {filteredEntries.map((entry) => {
                  const active = activeEntry?.id === entry.id;
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => setSelectedId(entry.id)}
                      className={`p-2.5 rounded-lg border text-left flex items-start gap-2.5 transition-all ${
                        active
                          ? 'border-amber-500 bg-amber-500/15 shadow-2xs ring-1 ring-amber-500/30'
                          : 'border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-white/90 dark:bg-dark-surface-container hover:border-amber-400 dark:hover:border-amber-600'
                      } motion-reduce:transition-none`}
                    >
                      <span
                        className={`w-7 h-7 rounded-md flex items-center justify-center shrink-0 text-[16px] ${
                          active
                            ? 'bg-amber-600 text-white'
                            : 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300'
                        }`}
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                          {getCategoryIcon(entry.category)}
                        </span>
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-amber-800 dark:text-amber-300">
                            {isEn
                              ? CATEGORY_EN_LABEL_MAP[entry.category]
                              : BHAKTI_CATEGORY_TABS.find((t) => t.id === entry.category)?.labelHi}
                          </span>
                          <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                            {entry.readTimeHi}
                          </span>
                        </div>
                        <div className="text-xs font-bold text-light-on-surface dark:text-dark-on-surface truncate mt-0.5">
                          {entry.titleHi}
                        </div>
                        <div className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                          {entry.deityNameHi}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          {/* Auto-arranging Category Filter, Saved Bookmarks, Today's Pick, & Deity Filters */}
          <div className="flex flex-col gap-2 rounded-xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest/80 dark:bg-dark-surface-container/30 p-2.5 sm:p-3 shadow-2xs">
            {/* Row 1: Auto-arranging Category Filter Pills + Saved Bookmarks + Today's Pick (Auto-wraps into 1, 2, or 3 lines based on screen size) */}
            <div
              className="flex flex-wrap items-center gap-1.5 sm:gap-2"
              role="tablist"
              aria-label={isEn ? 'Scripture Categories' : 'पाठ श्रेणियाँ'}
            >
              <button
                type="button"
                role="tab"
                aria-selected={categoryFilter === 'all'}
                onClick={() => setCategoryFilter('all')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-all inline-flex items-center gap-1.5 ${
                  categoryFilter === 'all'
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-2xs font-bold'
                    : 'border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-white/90 dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high'
                } motion-reduce:transition-none`}
              >
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                  grid_view
                </span>
                <span>{isEn ? 'All Texts' : 'सभी पाठ'}</span>
              </button>

              {BHAKTI_CATEGORY_TABS.map((cat) => {
                const active = categoryFilter === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setCategoryFilter(cat.id)}
                    className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1.5 transition-all ${
                      active
                        ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-2xs font-bold'
                        : 'border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-white/90 dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high'
                    } motion-reduce:transition-none`}
                  >
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                      {getCategoryIcon(cat.id)}
                    </span>
                    <span>{isEn ? CATEGORY_EN_LABEL_MAP[cat.id] : cat.labelHi}</span>
                  </button>
                );
              })}

              <button
                type="button"
                role="tab"
                aria-selected={categoryFilter === 'favorites'}
                onClick={() => setCategoryFilter('favorites')}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap inline-flex items-center gap-1 transition-all ${
                  categoryFilter === 'favorites'
                    ? 'bg-amber-600 text-white shadow-2xs font-bold'
                    : 'border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-white/90 dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high'
                } motion-reduce:transition-none`}
              >
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">bookmark</span>
                <span>
                  {isEn ? 'Saved' : 'सहेजे गए'} ({favorites.length})
                </span>
              </button>

              {todayRecommended.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCategoryFilter('all');
                    setDeityFilter(todayRecommended[0].deityGroup);
                    setIsDeityPillsOpen(true);
                    setSelectedId(todayRecommended[0].id);
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-amber-300/80 dark:border-amber-800/70 bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/40 dark:to-orange-950/30 text-xs font-semibold whitespace-nowrap text-amber-900 dark:text-amber-200 inline-flex items-center gap-1 hover:border-amber-400 dark:hover:border-amber-700 transition-all shadow-2xs motion-reduce:transition-none"
                >
                  <span className="material-symbols-outlined text-[14px] text-amber-600 dark:text-amber-400" aria-hidden="true">
                    star
                  </span>
                  <span>
                    {isEn ? "Today's Pick:" : 'आज का विशेष:'} {todayRecommended[0].titleHi}
                  </span>
                </button>
              )}
            </div>

            {/* Row 2: Auto-arranging Deity Quick Filter (Auto-wraps into 1, 2, or 3 lines based on screen size) */}
            {categoryFilter !== 'favorites' && categoryFilter !== 'vrat' && (
              <div
                className="flex flex-wrap items-center gap-1.5 sm:gap-2 pt-2 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40"
                role="tablist"
                aria-label={isEn ? 'Deity Filter' : 'देवता फ़िल्टर'}
              >
                <div className="flex items-center gap-1 text-[11px] font-bold text-amber-900 dark:text-amber-200 mr-0.5 shrink-0">
                  <span className="material-symbols-outlined text-[14px] text-amber-600 dark:text-amber-400" aria-hidden="true">
                    temple_hindu
                  </span>
                  <span>{isEn ? 'Deity:' : 'देवता:'}</span>
                </div>

                {DEITY_FILTER_OPTIONS.map((d) => {
                  const active = (d.id === 'all' && !isDeityPillsOpen) || (isDeityPillsOpen && deityFilter === d.id);
                  return (
                    <button
                      key={d.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => {
                        if (d.id === 'all') {
                          setDeityFilter('all');
                          setIsDeityPillsOpen(false);
                        } else {
                          setDeityFilter(d.id);
                          setIsDeityPillsOpen(true);
                        }
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap transition-all inline-flex items-center gap-1 ${
                        active
                          ? 'bg-amber-600 text-white shadow-2xs font-bold'
                          : 'border border-amber-200/70 dark:border-amber-800/60 bg-white/90 dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-amber-50 dark:hover:bg-amber-950/40 hover:border-amber-400'
                      } motion-reduce:transition-none`}
                    >
                      {d.id === 'all' && (
                        <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                          diversity_3
                        </span>
                      )}
                      <span>{d.id === 'all' ? (isEn ? 'All Deities' : 'सभी देव') : d.labelHi}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Row 3: Auto-arranging Scripture Selector (Wraps across 1, 2, or 3 lines) */}
          {categoryFilter !== 'vrat' && (
            filteredEntries.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5 py-1.5 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 pt-2 max-h-56 overflow-y-auto overscroll-contain">
                {filteredEntries.map((entry) => {
                  const active = activeEntry?.id === entry.id;
                  const isFav = favorites.includes(entry.id);
                  return (
                    <button
                      key={entry.id}
                      type="button"
                      onClick={() => setSelectedId(entry.id)}
                      title={`${entry.titleHi} · ${entry.deityNameHi} · ${entry.readTimeHi}`}
                      className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5 ${
                        active
                          ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-2xs'
                          : 'border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-light-primary/60'
                      }`}
                    >
                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                        {getCategoryIcon(entry.category)}
                      </span>
                      <span>{entry.titleHi}</span>
                      {isFav && (
                        <span className="material-symbols-outlined material-symbols-filled text-[13px]" aria-hidden="true">
                          bookmark
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 flex flex-col items-center gap-2.5 text-center text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                <span>
                  {searchQuery
                    ? isEn
                      ? `No scriptures matching "${searchQuery}" in ${categoryFilter !== 'all' ? getCategoryFilterEnLabel(categoryFilter) : 'selected filters'}.`
                      : `"${searchQuery}" के लिए ${categoryFilter !== 'all' ? (BHAKTI_CATEGORY_TABS.find((c) => c.id === categoryFilter)?.labelHi || categoryFilter) : 'चयनित फ़िल्टर'} में कोई पाठ नहीं मिला।`
                    : isEn
                      ? 'No devotional texts match your current filter or bookmarks.'
                      : 'चयनित फ़िल्टर या बुकमार्क के अनुसार कोई पाठ नहीं मिला।'}
                </span>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {searchQuery && categoryFilter !== 'all' && totalMatchesAcrossAll > 0 && (
                    <button
                      type="button"
                      onClick={() => setCategoryFilter('all')}
                      className="px-3 min-h-[34px] rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 whitespace-nowrap shadow-2xs transition-colors"
                    >
                      {isEn ? `Search all categories (${totalMatchesAcrossAll} found)` : `सभी श्रेणियों में खोजें (${totalMatchesAcrossAll} मिले)`}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setCategoryFilter('all');
                      setDeityFilter('all');
                      setIsDeityPillsOpen(false);
                    }}
                    className="px-3 min-h-[34px] rounded-lg border border-light-primary dark:border-dark-primary text-xs font-semibold text-light-primary dark:text-dark-primary hover:bg-light-primary/10 dark:hover:bg-dark-primary/15 whitespace-nowrap transition-colors"
                  >
                    {isEn ? 'Reset Filters & Show All' : 'फ़िल्टर हटाएँ (सभी पाठ)'}
                  </button>
                </div>
              </div>
            )
          )}
        </section>
      )}

      {workspaceMode === 'mantra-rituals' || workspaceMode === 'tracker' || workspaceMode === 'shastra' ? (
        <SadhanaPracticeViews
          view={workspaceMode}
          panchang={panchang}
          selectedDate={selectedDate ?? appNow()}
          languageMode={languageMode}
        />
      ) : workspaceMode === 'mala' ? (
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
      ) : workspaceMode === 'katha' ? (
        <VedicKathaStoriesView languageMode={languageMode} />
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
                      className="inline-flex items-center gap-1.5 px-4 min-h-[38px] rounded-xl bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 text-white shadow-md shadow-orange-500/25 disabled:opacity-50 text-xs font-bold whitespace-nowrap transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 motion-reduce:transition-none"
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
                        className="w-9 h-9 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">stop</span>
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

                    {/* Audio Playback Speed (0.75x / 1x / 1.25x) */}
                    <div className="inline-flex items-center rounded-lg border border-light-outline-variant dark:border-dark-outline-variant p-0.5 text-[11px] font-mono tabular-nums">
                      {([0.75, 1, 1.25] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setAudioRate(r)}
                          className={`px-1.5 py-0.5 rounded font-semibold ${
                            audioRate === r
                              ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                              : 'text-light-on-surface-variant'
                          }`}
                        >
                          {r}x
                        </button>
                      ))}
                    </div>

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
                      className="h-full bg-light-primary dark:bg-dark-primary transition-all duration-150 motion-reduce:transition-none"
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
                <article className="rounded-xl border border-light-primary/35 dark:border-dark-primary/35 bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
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
                          className={`px-2.5 py-1.5 sm:px-2 sm:py-1 rounded text-[11px] font-mono tabular-nums font-medium ${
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
                      className="h-full bg-light-secondary dark:bg-dark-secondary transition-all duration-150 motion-reduce:transition-none"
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
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                          {japaChimeOn ? 'volume_up' : 'volume_off'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={handleResetEntryJapa}
                        aria-label={isEn ? 'Reset Japa' : 'जप रीसेट'}
                        className="w-9 h-9 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-error focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
                      >
                        <span className="material-symbols-outlined text-[18px]" aria-hidden="true">refresh</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleTapBeadBy(11)}
                        className="px-2.5 min-h-[42px] rounded-lg border border-light-primary/60 dark:border-dark-primary/60 text-light-primary dark:text-dark-primary hover:bg-light-primary/10 dark:hover:bg-dark-primary/10 font-mono tabular-nums text-xs font-bold whitespace-nowrap transition-colors"
                      >
                        +11
                      </button>
                      <button
                        type="button"
                        onClick={() => handleTapBeadBy(21)}
                        className="px-2.5 min-h-[42px] rounded-lg border border-light-primary/60 dark:border-dark-primary/60 text-light-primary dark:text-dark-primary hover:bg-light-primary/10 dark:hover:bg-dark-primary/10 font-mono tabular-nums text-xs font-bold whitespace-nowrap transition-colors"
                      >
                        +21
                      </button>
                      <button
                        type="button"
                        onClick={handleTapBead}
                        className="inline-flex items-center gap-1.5 px-5 min-h-[42px] rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container dark:hover:bg-dark-primary-container active:scale-95 transition-transform text-xs font-semibold whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 motion-reduce:transition-none"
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

              {/* Devanagari Scripture Reader Card (with 3 Surface Themes) */}
              <article
                className={`rounded-xl border p-4 sm:p-6 flex flex-col gap-5 transition-colors ${
                  readerTheme === 'ivory'
                    ? 'border-[#DDD3C1] bg-[#FFFDF8] text-[#1F1711]'
                    : readerTheme === 'night-amber'
                      ? 'border-[#4D3B2B] bg-[#18120D] text-[#F2DEC0]'
                      : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low'
                }`}
              >
                <header className="flex flex-wrap items-start justify-between gap-3 border-b border-light-outline-variant dark:border-dark-outline-variant pb-4">
                  <div className="min-w-0 flex-1 basis-full sm:basis-auto">
                    <div className="flex items-center gap-2 flex-wrap text-xs font-medium text-light-secondary dark:text-dark-secondary">
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-200 border border-amber-300/60 dark:border-amber-800/60 inline-flex items-center gap-1">
                        <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                          {getCategoryIcon(activeEntry.category)}
                        </span>
                        <span>
                          {isEn
                            ? CATEGORY_EN_LABEL_MAP[activeEntry.category] || activeEntry.category
                            : BHAKTI_CATEGORY_TABS.find((t) => t.id === activeEntry.category)?.labelHi || activeEntry.category}
                        </span>
                      </span>
                      <span>·</span>
                      <span>{activeEntry.deityNameHi}</span>
                      <span>·</span>
                      <span>{activeEntry.bestDayHi}</span>
                    </div>
                    <h2 className="font-headline text-xl sm:text-2xl font-bold text-light-on-surface dark:text-dark-on-surface mt-1.5">
                      {activeEntry.titleHi}
                    </h2>
                    <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1">
                      {activeEntry.subtitleHi}
                    </p>
                  </div>

                  {/* Reader Utility Controls */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {navPool.length > 1 && (
                      <div className="inline-flex items-center rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container overflow-hidden">
                        <button
                          type="button"
                          onClick={() => handleCycleEntry(-1)}
                          aria-label={isEn ? 'Previous scripture' : 'पिछला पाठ'}
                          title={isEn ? 'Previous scripture' : 'पिछला पाठ'}
                          className="w-8 h-[34px] flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors"
                        >
                          <span className="material-symbols-outlined text-[17px]" aria-hidden="true">chevron_left</span>
                        </button>
                        <span className="px-1.5 text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {(activeNavIdx >= 0 ? activeNavIdx : 0) + 1}/{navPool.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCycleEntry(1)}
                          aria-label={isEn ? 'Next scripture' : 'अगला पाठ'}
                          title={isEn ? 'Next scripture' : 'अगला पाठ'}
                          className="w-8 h-[34px] flex items-center justify-center text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container-high transition-colors"
                        >
                          <span className="material-symbols-outlined text-[17px]" aria-hidden="true">chevron_right</span>
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setFocusReader((v) => !v)}
                      className={`px-2.5 min-h-[34px] rounded-lg border text-xs font-semibold inline-flex items-center gap-1 transition-colors ${
                        focusReader
                          ? 'border-amber-500 bg-amber-600 text-white'
                          : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary'
                      }`}
                      title={isEn ? 'Distraction-free full-height reader' : 'एकाग्र पठन मोड'}
                    >
                      <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                        {focusReader ? 'close_fullscreen' : 'open_in_full'}
                      </span>
                      <span>{focusReader ? (isEn ? 'Exit Focus' : 'बाहर आएँ') : isEn ? 'Focus' : 'एकाग्र'}</span>
                    </button>

                    {activeEntry.category !== 'mantra' && (
                      <button
                        type="button"
                        onClick={() => setShowJapaDrawer((v) => !v)}
                        className={`px-2.5 min-h-[34px] rounded-lg border text-xs font-medium inline-flex items-center gap-1 transition-colors ${
                          showJapaDrawer
                            ? 'border-amber-500 bg-amber-500/10 text-amber-800 dark:text-amber-200 font-semibold'
                            : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface hover:border-light-primary'
                        }`}
                        title={isEn ? 'Toggle Japa Counter' : '१०८ जप माला खोलें'}
                      >
                        <span className="material-symbols-outlined text-[14px]" aria-hidden="true">counter_1</span>
                        <span>{activeEntry.category === 'satnaam' ? (isEn ? '108 Jap' : '१०८ नामावली जप') : (isEn ? '108 Jap' : '१०८ जप')}</span>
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
                      onClick={() => void handleCopyScripture(activeEntry)}
                      aria-label={isEn ? 'Copy scripture text' : 'पाठ कॉपी करें'}
                      title={isEn ? 'Copy Text' : 'पाठ कॉपी करें'}
                      className="w-9 h-9 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                        {copiedEntry ? 'check' : 'content_copy'}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => window.print()}
                      aria-label={isEn ? 'Print scripture' : 'पाठ प्रिंट करें'}
                      title={isEn ? 'Print Scripture' : 'पाठ प्रिंट करें'}
                      className="w-9 h-9 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary transition-colors"
                    >
                      <span className="material-symbols-outlined text-[18px]" aria-hidden="true">print</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleFavorite(activeEntry.id)}
                      aria-label={isEn ? 'Bookmark' : 'बुकमार्क'}
                      className="w-9 h-9 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant flex items-center justify-center text-light-secondary dark:text-dark-secondary hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors"
                    >
                      <span
                        className={`material-symbols-outlined text-[18px] ${
                          favorites.includes(activeEntry.id)
                            ? 'material-symbols-filled'
                            : ''
                        }`}
                       aria-hidden="true">
                        {favorites.includes(activeEntry.id)
                          ? 'bookmark'
                          : 'bookmark_border'}
                      </span>
                    </button>
                  </div>
                </header>

                {/* Teleprompter Auto-Scroll, Reader Surface Theme & Mark Paath Complete Bar */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] rounded-lg border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 px-3 py-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setAutoScrollActive((v) => !v)}
                      className={`px-2.5 py-1 rounded-md font-semibold inline-flex items-center gap-1 whitespace-nowrap ${
                        autoScrollActive
                          ? 'bg-amber-600 text-white'
                          : 'border border-light-outline-variant dark:border-dark-outline-variant hover:border-amber-600'
                      } transition-colors`}
                    >
                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">
                        {autoScrollActive ? 'pause' : 'play_arrow'}
                      </span>
                      <span>{autoScrollActive ? (isEn ? 'Pause Scroll' : 'स्क्रॉल रोकें') : isEn ? 'Auto-Scroll' : 'ऑटो-स्क्रॉल'}</span>
                    </button>
                    <div className="inline-flex rounded-md border border-light-outline-variant dark:border-dark-outline-variant p-0.5">
                      {(['slow', 'medium', 'fast'] as const).map((sp) => (
                        <button
                          key={sp}
                          type="button"
                          onClick={() => setAutoScrollSpeed(sp)}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                            autoScrollSpeed === sp
                              ? 'bg-amber-600 text-white'
                              : 'text-light-on-surface-variant'
                          }`}
                        >
                          {sp === 'slow' ? (isEn ? 'Slow' : 'धीमा') : sp === 'fast' ? (isEn ? 'Fast' : 'तेज़') : isEn ? 'Med' : 'मध्यम'}
                        </button>
                      ))}
                    </div>
                    <div className="inline-flex rounded-md border border-light-outline-variant dark:border-dark-outline-variant p-0.5">
                      {(
                        [
                          { id: 'parchment', en: 'Parchment', hi: 'पत्र' },
                          { id: 'ivory', en: 'Ivory', hi: 'श्वेत' },
                          { id: 'night-amber', en: 'Night', hi: 'रात्रि' },
                        ] as const
                      ).map((t) => (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setReaderTheme(t.id)}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-semibold ${
                            readerTheme === t.id
                              ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                              : 'text-light-on-surface-variant'
                          }`}
                        >
                          {isEn ? t.en : t.hi}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleMarkPaathDone}
                    className="px-2.5 py-1 rounded-md bg-emerald-700 text-white font-semibold hover:bg-emerald-800 inline-flex items-center gap-1 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[14px]" aria-hidden="true">task_alt</span>
                    <span>
                      {isEn
                        ? `Mark Paath Complete (${paathStats.byEntryId[activeEntry.id] ?? 0})`
                        : `पाठ पूर्ण (${paathStats.byEntryId[activeEntry.id] ?? 0})`}
                    </span>
                  </button>
                </div>

                {!focusReader && (
                  <div className="h-1 w-full rounded-full bg-light-outline-variant/40 dark:bg-dark-outline-variant/40 overflow-hidden">
                    <div
                      className="h-full bg-amber-600 transition-all duration-150 motion-reduce:transition-none"
                      style={{ width: `${readerScrollPct}%` }}
                    />
                  </div>
                )}

                {/* Opening Verse if present */}
                {activeEntry.openingVerseHi && (
                  <div className="p-3.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container text-sm font-medium text-light-primary dark:text-dark-primary leading-relaxed">
                    {activeEntry.openingVerseHi}
                  </div>
                )}

                {/* Stanza Count & Interactive Verse Marker */}
                <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  <span className="font-mono tabular-nums">
                    {isEn
                      ? `${activeEntry.stanzas.length} sections · ${activeEntry.readTimeHi}`
                      : `${activeEntry.stanzas.length} अनुच्छेद · ${activeEntry.readTimeHi}`}
                  </span>
                  <span>
                    {activeManualStanza !== null
                      ? isEn
                        ? `Reading spot: Section ${activeManualStanza + 1}`
                        : `सक्रिय पठन: खंड ${activeManualStanza + 1}`
                      : isEn
                        ? 'Tap any verse to mark reading spot'
                        : 'पठन चिह्नित करने हेतु किसी भी श्लोक पर टैप करें'}
                  </span>
                </div>

                {/* Stanzas */}
                <div
                  ref={readerScrollRef}
                  onScroll={(e) => {
                    const el = e.currentTarget;
                    const max = el.scrollHeight - el.clientHeight;
                    if (max > 0) setReaderScrollPct(Math.round((el.scrollTop / max) * 100));
                  }}
                  className={`flex flex-col gap-5 ${
                    focusReader ? '' : 'max-h-[540px] overflow-y-auto pr-2'
                  } overscroll-contain`}
                >
                  {activeEntry.stanzas.map((stanza, sIdx) => {
                    const isManuallyPinned = activeManualStanza === sIdx;
                    return (
                    <div
                      key={sIdx}
                      onClick={() =>
                        setActiveManualStanza((prev) => (prev === sIdx ? null : sIdx))
                      }
                      className={`flex flex-col gap-1.5 rounded-xl p-2 -mx-2 cursor-pointer transition-colors ${
                        isManuallyPinned
                          ? 'bg-amber-50/80 dark:bg-amber-950/35 ring-1 ring-amber-400/50 dark:ring-amber-700/50'
                          : 'hover:bg-light-surface-container-low/60 dark:hover:bg-dark-surface-container/40'
                      } ${
                        sIdx > 0
                          ? 'border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50 pt-4'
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
                  );
                  })}
                </div>

                {/* Previous / Next Sacred Text Stepper */}
                {(prevEntry || nextEntry) && (
                  <div className="pt-3 border-t border-light-outline-variant/70 dark:border-dark-outline-variant/70 flex items-center justify-between gap-3">
                    {prevEntry ? (
                      <button
                        type="button"
                        onClick={() => setSelectedId(prevEntry.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:border-light-primary truncate max-w-[48%] transition-colors"
                      >
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">chevron_left</span>
                        <span className="truncate">{prevEntry.titleHi}</span>
                      </button>
                    ) : <span />}
                    {nextEntry && (
                      <button
                        type="button"
                        onClick={() => setSelectedId(nextEntry.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:border-light-primary truncate max-w-[48%] transition-colors"
                      >
                        <span className="truncate">{nextEntry.titleHi}</span>
                        <span className="material-symbols-outlined text-[16px]" aria-hidden="true">chevron_right</span>
                      </button>
                    )}
                  </div>
                )}

                {/* Samagri Checklist, Vidhi & Phalashruti */}
                {(activeEntry.poojaSamagriHi?.length ||
                  activeEntry.vidhiTipHi ||
                  activeEntry.phalaShrutiHi) && (
                  <div className="pt-4 border-t border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-3 text-xs">
                    {activeEntry.poojaSamagriHi && activeEntry.poojaSamagriHi.length > 0 && (() => {
                      const totalItems = activeEntry.poojaSamagriHi.length;
                      const checkedCount = activeEntry.poojaSamagriHi.filter(
                        (_, i) => checkedSamagri[`${activeEntry.id}-${i}`]
                      ).length;
                      return (
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <div className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                            {isEn
                              ? `Pooja Samagri Checklist (${checkedCount}/${totalItems})`
                              : `पूजन सामग्री सूची (${checkedCount}/${totalItems})`}
                          </div>
                          {checkedCount > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setCheckedSamagri((prev) => {
                                  const next = { ...prev };
                                  activeEntry.poojaSamagriHi?.forEach((_, i) => {
                                    delete next[`${activeEntry.id}-${i}`];
                                  });
                                  return next;
                                });
                              }}
                              className="text-[11px] font-semibold text-light-primary dark:text-dark-primary hover:underline"
                            >
                              {isEn ? 'Reset Checklist' : 'सूची रीसेट करें'}
                            </button>
                          )}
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
                                <input aria-label="Toggle option in Bhakti Pooja Workspace"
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
                      );
                    })()}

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
