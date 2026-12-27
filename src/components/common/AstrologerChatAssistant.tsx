import { MessageCircle } from 'lucide-react';
import { getPreferredScrollBehavior } from '../../lib/uxEnhancements';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAmbientAudio } from '../../context/AmbientAudioContext';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useOnChartChange, useUserProfile } from '../../context/UserProfileContext';
import {
  buildAstrologerChartContext,
  buildStarterPromptsForLens,
  type ConsultationDepthMode,
  type ConsultationLensId,
} from '../../lib/astrologerChatContext';
import { getPlanetNameEn } from '../../lib/dashaTransitionEngine';
import type { PanchangData } from '../../lib/vedicPanchang';
import { AcharyaAudioButton } from './AcharyaAudioButton';
import { useToast } from '../../context/ToastContext';
import {
  CURATED_ASTROLOGER_PROMPTS,
  PROMPT_LIBRARY_CATEGORIES,
  type CuratedPromptItem,
} from '../../data/astrologerPromptLibrary';
import { generateOfflineAcharyaQa } from '../../lib/offlineClientEngine';

export type ChatLanguagePref = 'auto' | 'hi' | 'en';
type ChatTextSize = 'sm' | 'md' | 'lg';
type ChatDensity = 'comfortable' | 'compact';

interface PinnedInsightItem {
  id: string;
  profileId: string;
  profileName: string;
  text: string;
  lens?: ConsultationLensId;
  remedy?: AstrologerChatRemedy;
  savedAt: number;
}

export interface AstrologerChatRemedy {
  id: string;
  title: string;
  detail: string;
}

export interface AstrologerChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  followUps?: string[];
  remedy?: AstrologerChatRemedy;
  lens?: ConsultationLensId;
  depth?: ConsultationDepthMode;
  timestamp: number;
  error?: string;
}

interface LensMeta {
  id: ConsultationLensId;
  labelEn: string;
  labelHi: string;
  icon: string;
}

const CONSULTATION_LENSES: LensMeta[] = [
  { id: 'general', labelEn: 'General', labelHi: 'समग्र', icon: 'auto_awesome' },
  { id: 'lalkitab', labelEn: 'Lal Kitab', labelHi: 'लाल किताब', icon: 'menu_book' },
  { id: 'career', labelEn: 'Career', labelHi: 'करियर', icon: 'work' },
  { id: 'marriage', labelEn: 'Marriage', labelHi: 'विवाह', icon: 'favorite' },
  { id: 'health', labelEn: 'Health', labelHi: 'स्वास्थ्य', icon: 'self_improvement' },
  { id: 'dasha', labelEn: 'Dasha', labelHi: 'दशा', icon: 'schedule' },
  { id: 'remedies', labelEn: 'Upaay', labelHi: 'उपाय', icon: 'spa' },
];

const STORAGE_PREFIX = 'astropi_ai_astrologer_chat_v1_';
const PINNED_INSIGHTS_KEY = 'astropi_chat_pinned_insights_v1';
const CHAT_DISPLAY_PREFS_KEY = 'astropi_chat_display_prefs_v1';

function loadPinnedInsights(): PinnedInsightItem[] {
  try {
    const raw = localStorage.getItem(PINNED_INSIGHTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is PinnedInsightItem =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'string' &&
        typeof item.text === 'string'
    );
  } catch {
    return [];
  }
}

function savePinnedInsights(items: PinnedInsightItem[]): void {
  try {
    localStorage.setItem(PINNED_INSIGHTS_KEY, JSON.stringify(items.slice(0, 60)));
  } catch {
    // ignore quota errors
  }
}

function loadChatDisplayPrefs(): { textSize: ChatTextSize; density: ChatDensity } {
  try {
    const raw = localStorage.getItem(CHAT_DISPLAY_PREFS_KEY);
    if (!raw) return { textSize: 'md', density: 'comfortable' };
    const parsed = JSON.parse(raw) as { textSize?: ChatTextSize; density?: ChatDensity };
    return {
      textSize:
        parsed.textSize === 'sm' || parsed.textSize === 'md' || parsed.textSize === 'lg'
          ? parsed.textSize
          : 'md',
      density:
        parsed.density === 'compact' || parsed.density === 'comfortable'
          ? parsed.density
          : 'comfortable',
    };
  } catch {
    return { textSize: 'md', density: 'comfortable' };
  }
}

function loadSavedMessages(profileId: string): AstrologerChatMessage[] {
  try {
    const raw = localStorage.getItem(`${STORAGE_PREFIX}${profileId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (m): m is AstrologerChatMessage =>
          typeof m === 'object' &&
          m !== null &&
          typeof m.id === 'string' &&
          (m.role === 'user' || m.role === 'model') &&
          typeof m.text === 'string'
      )
      .slice(-24);
  } catch {
    return [];
  }
}

function saveMessages(profileId: string, messages: AstrologerChatMessage[]): void {
  try {
    const clean = messages.filter((m) => !m.error && m.text.trim().length > 0).slice(-24);
    localStorage.setItem(`${STORAGE_PREFIX}${profileId}`, JSON.stringify(clean));
  } catch {
    // ignore quota errors
  }
}

function stableRemedyId(title: string, detail: string): string {
  const input = `${title.trim().toLowerCase()}::${detail.trim().toLowerCase()}`;
  let hash = 5381;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 33) ^ input.charCodeAt(i);
  }
  return `chat_upaay_${(hash >>> 0).toString(36)}`;
}

function parseAstrologerOutput(rawText: string): {
  body: string;
  remedy?: AstrologerChatRemedy;
  followUps: string[];
} {
  const remedyMarker = '---REMEDY---';
  const followMarker = '---FOLLOWUPS---';

  const remedyIdx = rawText.indexOf(remedyMarker);
  const followIdx = rawText.indexOf(followMarker);

  // Determine where the main body ends (earliest marker, or partial trailing marker during streaming)
  const validIndices = [remedyIdx, followIdx].filter((i) => i !== -1);
  let bodyEnd = validIndices.length > 0 ? Math.min(...validIndices) : rawText.length;

  // Hide any partial streaming marker at the tail (e.g. "---", "---REM", "---FOLLOW")
  if (validIndices.length === 0) {
    const partialMatch = rawText.match(/\n?---[A-Z-]{0,14}$/);
    if (partialMatch && typeof partialMatch.index === 'number') {
      bodyEnd = partialMatch.index;
    }
  }

  const body = rawText.slice(0, bodyEnd).trimEnd();

  let remedy: AstrologerChatRemedy | undefined;
  if (remedyIdx !== -1) {
    const remStart = remedyIdx + remedyMarker.length;
    const remEnd =
      followIdx !== -1 && followIdx > remedyIdx ? followIdx : rawText.length;
    const remRaw = rawText
      .slice(remStart, remEnd)
      .replace(/\n?---[A-Z-]{0,14}$/, '')
      .trim();
    if (remRaw) {
      const firstLine = remRaw.split('\n').find((l) => l.trim().length > 0) ?? '';
      const pipeParts = firstLine.split('|').map((s) => s.trim());
      if (pipeParts.length >= 2 && pipeParts[0].length >= 3 && pipeParts[1].length >= 6) {
        const title = pipeParts[0].replace(/^[-•*\s]+/, '');
        const detail = pipeParts.slice(1).join(' | ');
        remedy = {
          id: stableRemedyId(title, detail),
          title,
          detail,
        };
      }
    }
  }

  let followUps: string[] = [];
  if (followIdx !== -1) {
    const fStart = followIdx + followMarker.length;
    const fEnd =
      remedyIdx !== -1 && remedyIdx > followIdx ? remedyIdx : rawText.length;
    const tail = rawText.slice(fStart, fEnd).trim();
    followUps = tail
      .split('|')
      .map((s) => s.replace(/^[-•*\d.)\s]+/, '').trim())
      .filter((s) => s.length >= 6)
      .slice(0, 3);
  }

  return { body, remedy, followUps };
}

function formatMessageTime(ts: number): string {
  try {
    return new Date(ts).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

/**
 * Safely renders ### Headings, > Mantra Blockquotes, bullet/numbered lists,
 * and **bold** inline segments without any raw HTML injection.
 */
function renderFormattedLines(text: string): React.ReactNode {
  const renderInlineBold = (line: string) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
        return (
          <strong
            key={idx}
            className="font-semibold text-light-on-surface dark:text-dark-on-surface"
          >
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
  };

  const blocks = text.split(/\n{2,}/).filter((b) => b.trim().length > 0);
  return blocks.map((block, bIdx) => {
    const lines = block.split('\n').filter((l) => l.trim().length > 0);
    if (lines.length === 0) return null;

    // Heading block (### Title), optionally followed by body lines in the same block
    if (/^#{2,4}\s+/.test(lines[0])) {
      const headingText = lines[0].replace(/^#{2,4}\s+/, '').replace(/\*\*/g, '').trim();
      const rest = lines.slice(1);
      return (
        <div key={bIdx} className="flex flex-col gap-1.5 pt-1 first:pt-0">
          <h4 className="font-headline text-title-sm font-semibold text-light-primary dark:text-dark-primary tracking-tight">
            {headingText}
          </h4>
          {rest.length > 0 && renderFormattedLines(rest.join('\n\n'))}
        </div>
      );
    }

    // Mantra / Sacred Verse Blockquote (> ...)
    if (lines.every((l) => /^\s*>\s?/.test(l))) {
      const quoteText = lines.map((l) => l.replace(/^\s*>\s?/, '').trim()).join('\n');
      return (
        <blockquote
          key={bIdx}
          className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-3.5 py-2.5 flex items-start gap-2.5"
        >
          <span
            className="font-headline text-title-sm text-light-primary dark:text-dark-primary shrink-0 leading-snug"
            aria-hidden="true"
          >
            ॐ
          </span>
          <p className="font-headline text-body-md text-light-on-surface dark:text-dark-on-surface leading-relaxed whitespace-pre-line">
            {renderInlineBold(quoteText)}
          </p>
        </blockquote>
      );
    }

    // Numbered list
    if (lines.every((l) => /^\s*\d+\.\s+/.test(l))) {
      return (
        <ol
          key={bIdx}
          className="space-y-1.5 pl-5 list-decimal text-light-on-surface dark:text-dark-on-surface"
        >
          {lines.map((line, lIdx) => (
            <li key={lIdx} className="leading-relaxed">
              {renderInlineBold(line.replace(/^\s*\d+\.\s+/, ''))}
            </li>
          ))}
        </ol>
      );
    }

    // Bullet list
    if (lines.every((l) => /^\s*[•\-*]\s+/.test(l))) {
      return (
        <ul
          key={bIdx}
          className="space-y-1.5 pl-4 list-disc text-light-on-surface dark:text-dark-on-surface"
        >
          {lines.map((line, lIdx) => (
            <li key={lIdx} className="leading-relaxed">
              {renderInlineBold(line.replace(/^\s*[•\-*]\s+/, ''))}
            </li>
          ))}
        </ul>
      );
    }

    // Mixed lines inside one block (e.g., intro line + > mantra or bullets without blank line)
    const hasSpecialChild = lines.some(
      (l) => /^#{2,4}\s+/.test(l) || /^\s*>\s?/.test(l) || /^\s*([•\-*]|\d+\.)\s+/.test(l)
    );
    if (hasSpecialChild && lines.length > 1) {
      return (
        <div key={bIdx} className="flex flex-col gap-1.5">
          {lines.map((line, lIdx) => {
            if (/^#{2,4}\s+/.test(line)) {
              return (
                <h4
                  key={lIdx}
                  className="font-headline text-title-sm font-semibold text-light-primary dark:text-dark-primary pt-1"
                >
                  {line.replace(/^#{2,4}\s+/, '').replace(/\*\*/g, '').trim()}
                </h4>
              );
            }
            if (/^\s*>\s?/.test(line)) {
              return (
                <blockquote
                  key={lIdx}
                  className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-3.5 py-2 flex items-start gap-2"
                >
                  <span
                    className="font-headline text-title-sm text-light-primary dark:text-dark-primary shrink-0 leading-snug"
                    aria-hidden="true"
                  >
                    ॐ
                  </span>
                  <span className="font-headline text-body-md text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                    {renderInlineBold(line.replace(/^\s*>\s?/, '').trim())}
                  </span>
                </blockquote>
              );
            }
            if (/^\s*([•\-*]|\d+\.)\s+/.test(line)) {
              return (
                <div
                  key={lIdx}
                  className="flex items-start gap-2 pl-1 text-light-on-surface dark:text-dark-on-surface leading-relaxed"
                >
                  <span
                    className="text-light-primary dark:text-dark-primary shrink-0 select-none"
                    aria-hidden="true"
                  >
                    •
                  </span>
                  <span>{renderInlineBold(line.replace(/^\s*([•\-*]|\d+\.)\s+/, ''))}</span>
                </div>
              );
            }
            return (
              <p
                key={lIdx}
                className="leading-relaxed text-light-on-surface dark:text-dark-on-surface"
              >
                {renderInlineBold(line)}
              </p>
            );
          })}
        </div>
      );
    }

    return (
      <p key={bIdx} className="leading-relaxed text-light-on-surface dark:text-dark-on-surface">
        {lines.map((line, lIdx) => (
          <React.Fragment key={lIdx}>
            {lIdx > 0 && <br />}
            {renderInlineBold(line)}
          </React.Fragment>
        ))}
      </p>
    );
  });
}

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}
interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
}
interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}
interface SpeechRecognitionInstanceLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}
type SpeechRecognitionCtor = new () => SpeechRecognitionInstanceLike;

interface AstrologerChatPanelProps {
  panchang?: PanchangData | null;
  mode?: 'drawer' | 'page';
  onCloseDrawer?: () => void;
}

export const AstrologerChatPanel: React.FC<AstrologerChatPanelProps> = ({
  panchang,
  mode = 'page',
  onCloseDrawer,
}) => {
  const { languageMode } = useAppSettings();
  const {
    activeProfileId,
    savedProfiles,
    selectFamilyProfile,
    completedRemedyIds,
    toggleCompletedRemedyId,
    kundali,
    transitKundali,
    dasha,
    doshReport,
    yogasReport,
    ashtakavargaReport,
    selectedDate,
  } = useUserProfile();

  const { showToast } = useToast();
  const isEn = languageMode === 'en';
  const [langPref, setLangPref] = useState<ChatLanguagePref>('auto');
  const [focusLens, setFocusLens] = useState<ConsultationLensId>('general');
  const [depthMode, setDepthMode] = useState<ConsultationDepthMode>('quick');
  const [showChartInspector, setShowChartInspector] = useState(false);
  const [showPromptLibrary, setShowPromptLibrary] = useState(false);
  const [promptLibCat, setPromptLibCat] =
    useState<CuratedPromptItem['category']>('career');
  const [chatTab, setChatTab] = useState<'chat' | 'saved'>('chat');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchLensFilter, setSearchLensFilter] = useState<ConsultationLensId | 'all'>('all');
  const [pinnedInsights, setPinnedInsights] = useState<PinnedInsightItem[]>(loadPinnedInsights);
  const initialDisplayPrefs = useMemo(() => loadChatDisplayPrefs(), []);
  const [chatTextSize, setChatTextSize] = useState<ChatTextSize>(initialDisplayPrefs.textSize);
  const [chatDensity, setChatDensity] = useState<ChatDensity>(initialDisplayPrefs.density);
  const [copiedMsgId, setCopiedMsgId] = useState<string | null>(null);
  const [messages, setMessages] = useState<AstrologerChatMessage[]>(() =>
    loadSavedMessages(activeProfileId)
  );
  const [input, setInput] = useState('');
  const [isStreaming, setIsStreaming] = useState(false);
  const [isListening, setIsListening] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const scrollEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(
        CHAT_DISPLAY_PREFS_KEY,
        JSON.stringify({ textSize: chatTextSize, density: chatDensity })
      );
    } catch {
      // ignore
    }
  }, [chatTextSize, chatDensity]);

  const speechSupported = useMemo(() => {
    if (typeof window === 'undefined') return false;
    const w = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  }, []);

  // जन्म विवरण बदलने के बाद पुरानी कुंडली वाली बातें AI को संदर्भ में न जाएँ
  const chartChangedAtRef = useRef(0);
  const chartOwnerRef = useRef(activeProfileId);
  useOnChartChange(() => {
    abortRef.current?.abort();
    setIsStreaming(false);
    chartChangedAtRef.current = chartOwnerRef.current === activeProfileId ? Date.now() : 0;
    chartOwnerRef.current = activeProfileId;
  });

  // Load saved messages whenever user switches Kundali profile
  useEffect(() => {
    abortRef.current?.abort();
    setIsStreaming(false);
    setMessages(loadSavedMessages(activeProfileId));
  }, [activeProfileId]);

  // Persist completed messages
  useEffect(() => {
    if (!isStreaming) {
      saveMessages(activeProfileId, messages);
    }
  }, [activeProfileId, messages, isStreaming]);

  // Auto-scroll to newest message while streaming
  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: getPreferredScrollBehavior(), block: 'end' });
  }, [messages, isStreaming]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      recognitionRef.current?.stop();
    };
  }, []);

  const chartContext = useMemo(
    () =>
      buildAstrologerChartContext({
        kundali,
        transitKundali,
        dasha,
        doshReport,
        yogasReport,
        ashtakavargaReport,
        selectedDate,
        panchang,
      }),
    [
      kundali,
      transitKundali,
      dasha,
      doshReport,
      yogasReport,
      ashtakavargaReport,
      selectedDate,
      panchang,
    ]
  );

  const starterPrompts = useMemo(
    () => buildStarterPromptsForLens(kundali, dasha, focusLens),
    [kundali, dasha, focusLens]
  );

  const runConsultationRequest = async (
    cleanQ: string,
    baseMessages: AstrologerChatMessage[],
    options?: { lens?: ConsultationLensId; depth?: ConsultationDepthMode }
  ) => {
    const activeLens = options?.lens ?? focusLens;
    const activeDepth = options?.depth ?? depthMode;

    const userMsg: AstrologerChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: cleanQ,
      lens: activeLens,
      depth: activeDepth,
      timestamp: Date.now(),
    };
    const assistantId = `m-${Date.now() + 1}`;
    const placeholderMsg: AstrologerChatMessage = {
      id: assistantId,
      role: 'model',
      text: '',
      lens: activeLens,
      depth: activeDepth,
      timestamp: Date.now() + 1,
    };

    const historyPayload = baseMessages
      .filter((m) => !m.error && m.text.trim().length > 0 && m.timestamp >= chartChangedAtRef.current)
      .slice(-8)
      .map((m) => ({
        role: m.role,
        text: m.text,
      }));

    setMessages([...baseMessages, userMsg, placeholderMsg]);
    setInput('');
    setIsStreaming(true);

    const buildOfflineAssistantReply = () => {
      const useEn = langPref === 'en' || (langPref === 'auto' && isEn);
      const ans = generateOfflineAcharyaQa({
        question: cleanQ,
        kundali,
        dasha,
        yogasReport,
        doshReport,
        ashtakavargaReport,
        panchang: panchang ?? undefined,
        isEn: useEn,
        sessionKey: `chat_${activeProfileId}`,
      });
      const factorsBlock =
        ans.chartFactorsHi.length > 0
          ? `\n\n### ${useEn ? 'Chart Factors' : 'कुंडली आधार'}\n${ans.chartFactorsHi.map((f) => `- ${f}`).join('\n')}`
          : '';
      const timingBlock = ans.timingGuidanceHi
        ? `\n\n### ${useEn ? 'Timing Window' : 'समय एवं दशा'}\n${ans.timingGuidanceHi}`
        : '';
      const firstRemedy = ans.practicalUpayaHi[0];
      return {
        text: `${ans.directAnswerHi}${factorsBlock}${timingBlock}`,
        remedy: firstRemedy
          ? {
              id: stableRemedyId(useEn ? 'Offline Acharya Upaay' : 'शास्त्रीय उपाय', firstRemedy),
              title: useEn ? 'Chart-Grounded Upaay' : 'शास्त्रीय उपाय',
              detail: firstRemedy,
            }
          : undefined,
        followUps: ans.followUpSuggestionsHi,
      };
    };

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      const off = buildOfflineAssistantReply();
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId
            ? { ...m, text: off.text, remedy: off.remedy, followUps: off.followUps }
            : m
        )
      );
      setIsStreaming(false);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch('/api/astrologer-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          message: cleanQ,
          languagePref: langPref,
          focusLens: activeLens,
          depthMode: activeDepth,
          history: historyPayload,
          chartContext,
        }),
      });

      const contentType = response.headers.get('content-type') ?? '';
      if (!response.ok && !contentType.includes('text/event-stream')) {
        let errText = isEn
          ? 'Unable to connect to the AI Astrologer. Please try again.'
          : 'आचार्य चैट से जुड़ने में त्रुटि आई। कृपया पुनः प्रयास करें।';
        try {
          const errJson = (await response.json()) as { error?: string };
          if (errJson.error) errText = errJson.error;
        } catch {
          // keep default
        }
        throw new Error(errText);
      }

      if (!response.body) {
        throw new Error(
          isEn ? 'Empty response stream received.' : 'कोई उत्तर प्राप्त नहीं हुआ।'
        );
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';
      let accumulated = '';
      let streamError: string | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const events = buffer.split('\n\n');
        buffer = events.pop() ?? '';

        for (const evt of events) {
          const line = evt.split('\n').find((l) => l.startsWith('data: '));
          if (!line) continue;
          const jsonStr = line.slice(6).trim();
          if (!jsonStr) continue;
          try {
            const payload = JSON.parse(jsonStr) as {
              delta?: string;
              done?: boolean;
              error?: string;
            };
            if (payload.error) {
              streamError = payload.error;
              break;
            }
            if (payload.delta) {
              accumulated += payload.delta;
              const parsed = parseAstrologerOutput(accumulated);
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? {
                        ...m,
                        text: parsed.body,
                        remedy: parsed.remedy,
                        followUps: parsed.followUps,
                      }
                    : m
                )
              );
            }
          } catch {
            // ignore malformed chunk
          }
        }
        if (streamError) break;
      }

      if (streamError) {
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, error: streamError } : m))
        );
      } else {
        const finalParsed = parseAstrologerOutput(accumulated);
        if (!finalParsed.body) {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    error: isEn
                      ? 'No reply was generated. Please try asking again.'
                      : 'कोई उत्तर प्राप्त नहीं हुआ। कृपया पुनः पूछें।',
                  }
                : m
            )
          );
        } else {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    text: finalParsed.body,
                    remedy: finalParsed.remedy,
                    followUps: finalParsed.followUps,
                  }
                : m
            )
          );
        }
      }
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId && !m.text
              ? {
                  ...m,
                  text: isEn ? '(Response stopped.)' : '(उत्तर रोक दिया गया।)',
                }
              : m
          )
        );
      } else {
        const off = buildOfflineAssistantReply();
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, text: off.text, remedy: off.remedy, followUps: off.followUps }
              : m
          )
        );
      }
    } finally {
      abortRef.current = null;
      setIsStreaming(false);
    }
  };

  const sendQuestion = async (rawQuestion: string) => {
    const cleanQ = rawQuestion.trim();
    if (!cleanQ || isStreaming) return;
    await runConsultationRequest(cleanQ, messages);
  };

  const handleRegenerateAtIndex = (assistantIdx: number) => {
    if (isStreaming) return;
    let userIdx = -1;
    for (let i = assistantIdx - 1; i >= 0; i -= 1) {
      if (messages[i].role === 'user') {
        userIdx = i;
        break;
      }
    }
    if (userIdx === -1) return;
    const question = messages[userIdx].text;
    const trimmedHistory = messages.slice(0, userIdx);
    void runConsultationRequest(question, trimmedHistory, {
      lens: messages[assistantIdx]?.lens ?? focusLens,
      depth: depthMode,
    });
  };

  const handleCopyMessage = async (msg: AstrologerChatMessage) => {
    try {
      const fullText = msg.remedy
        ? `${msg.text}\n\n${isEn ? 'Recommended Upaay' : 'सुझाया गया उपाय'}: ${msg.remedy.title} — ${msg.remedy.detail}`
        : msg.text;
      await navigator.clipboard.writeText(fullText);
      setCopiedMsgId(msg.id);
      showToast(isEn ? 'Reply copied to clipboard' : 'उत्तर कॉपी हो गया', { tone: 'success' });
      window.setTimeout(() => {
        setCopiedMsgId((prev) => (prev === msg.id ? null : prev));
      }, 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const togglePinMessage = (msg: AstrologerChatMessage) => {
    const exists = pinnedInsights.some((p) => p.id === msg.id);
    if (exists) {
      const updated = pinnedInsights.filter((p) => p.id !== msg.id);
      setPinnedInsights(updated);
      savePinnedInsights(updated);
      showToast(isEn ? 'Removed from Saved Insights' : 'सहेजे गए निष्कर्ष से हटाया गया', {
        tone: 'info',
      });
    } else {
      const entry: PinnedInsightItem = {
        id: msg.id,
        profileId: activeProfileId,
        profileName: kundali.name.trim() || (isEn ? 'Your Chart' : 'आपकी कुंडली'),
        text: msg.text,
        lens: msg.lens,
        remedy: msg.remedy,
        savedAt: Date.now(),
      };
      const updated = [entry, ...pinnedInsights];
      setPinnedInsights(updated);
      savePinnedInsights(updated);
      showToast(isEn ? 'Saved to Acharya Insights' : 'आचार्य निष्कर्ष में सहेजा गया', {
        tone: 'success',
      });
    }
  };

  const removePinnedInsight = (id: string) => {
    const updated = pinnedInsights.filter((p) => p.id !== id);
    setPinnedInsights(updated);
    savePinnedInsights(updated);
  };

  const filteredMessages = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return messages.filter((m) => {
      if (searchLensFilter !== 'all' && (m.lens ?? 'general') !== searchLensFilter) {
        return false;
      }
      if (!q) return true;
      const inText = m.text.toLowerCase().includes(q);
      const inRemedy = m.remedy
        ? `${m.remedy.title} ${m.remedy.detail}`.toLowerCase().includes(q)
        : false;
      return inText || inRemedy;
    });
  }, [messages, searchQuery, searchLensFilter]);

  const chatBodyTextClass =
    chatTextSize === 'sm'
      ? 'text-[12.5px]'
      : chatTextSize === 'lg'
        ? 'text-[15.5px]'
        : 'text-body-sm';
  const chatCardPadClass = chatDensity === 'compact' ? 'p-2.5 sm:p-3 gap-2' : 'p-3.5 sm:p-4 gap-2.5';

  const quickComposerActions = useMemo(
    () => [
      {
        id: 'today_transit',
        labelEn: "Ask Today's Transit",
        labelHi: 'आज का गोचर पूछें',
        promptEn:
          "How do today's Moon, Jupiter, and Saturn transits interact with my natal chart and what is the wisest focus for today?",
        promptHi:
          'आज का चन्द्र, गुरु और शनि का गोचर मेरी जन्म कुंडली पर कैसा प्रभाव डाल रहा है और आज किस कार्य पर ध्यान देना श्रेष्ठ है?',
      },
      {
        id: 'weakest_planet',
        labelEn: 'Explain Weakest Planet',
        labelHi: 'सबसे कमजोर ग्रह समझें',
        promptEn:
          'Which planet is weakest in my Shadbala or dignity, how does it show up in daily life, and what simple practical Upaay strengthens it?',
        promptHi:
          'मेरी कुंडली में सबसे कमजोर ग्रह कौन-सा है, इसका दैनिक जीवन पर क्या असर है, और इसे बल देने का सबसे सरल व्यावहारिक उपाय क्या है?',
      },
      {
        id: 'lal_kitab_today',
        labelEn: 'Lal Kitab Upaay for Today',
        labelHi: 'आज का लाल किताब उपाय',
        promptEn:
          'Give me a plain-spoken Good/Bad summary for today plus my best daytime Lal Kitab household Upaay and what I should NOT donate based on my chart.',
        promptHi:
          'आज का सरल शुभ-अशुभ सार, मेरी कुंडली के अनुसार दिन-कालीन लाल किताब घरेलू उपाय और दान सावधानी बताएं।',
      },
      {
        id: 'next_sandhi',
        labelEn: 'Next Dasha Sandhi',
        labelHi: 'आगामी दशा संधि',
        promptEn:
          'Explain my upcoming Antardasha / Pratyantardasha Sandhi transition dates, what shifts to expect, and how to prepare spiritually and practically.',
        promptHi:
          'मेरी आगामी अन्तर्दशा / प्रत्यन्तर्दशा संधि की तिथियाँ, आने वाले बदलाव और इसके लिए व्यावहारिक व आध्यात्मिक तैयारी बताएं।',
      },
    ],
    []
  );

  const handleExportTranscript = () => {
    const validMessages = messages.filter((m) => !m.error && m.text.trim().length > 0);
    if (validMessages.length === 0) return;

    const headerLines = [
      `============================================================`,
      `ACHARYA JYOTISH — PERSONAL KUNDALI CONSULTATION TRANSCRIPT`,
      `============================================================`,
      `Native: ${chartContext.name}`,
      `Birth: ${chartContext.birthSummary}`,
      `Lagna & Moon: ${chartContext.lagnaMoonSummary}`,
      `Active Dasha: ${chartContext.dashaSummary}`,
      `Exported: ${new Date().toLocaleString(isEn ? 'en-IN' : 'hi-IN')}`,
      `============================================================`,
      ``,
    ];

    const bodyLines = validMessages.flatMap((m) => {
      const who = m.role === 'user' ? chartContext.name : 'Acharya Jyotish';
      const time = formatMessageTime(m.timestamp);
      const lines = [`[${time}] ${who}:`, m.text];
      if (m.remedy) {
        lines.push(`Upaay: ${m.remedy.title} — ${m.remedy.detail}`);
      }
      lines.push('');
      return lines;
    });

    const blob = new Blob([[...headerLines, ...bodyLines].join('\n')], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const safeName = (chartContext.name || 'kundali')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    a.href = url;
    a.download = `acharya-consultation-${safeName || 'chart'}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  const handleStopStreaming = () => {
    abortRef.current?.abort();
  };

  const handleClearChat = () => {
    abortRef.current?.abort();
    setIsStreaming(false);
    setMessages([]);
    try {
      localStorage.removeItem(`${STORAGE_PREFIX}${activeProfileId}`);
    } catch {
      // ignore
    }
  };

  const handleToggleVoiceInput = () => {
    if (!speechSupported) return;
    if (isListening) {
      recognitionRef.current?.stop();
      setIsListening(false);
      return;
    }
    const w = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) return;

    const rec = new Ctor();
    rec.lang =
      langPref === 'en' ? 'en-IN' : langPref === 'hi' ? 'hi-IN' : isEn ? 'en-IN' : 'hi-IN';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim();
      if (transcript) {
        setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        inputRef.current?.focus();
      }
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);
    recognitionRef.current = rec;
    setIsListening(true);
    try {
      rec.start();
    } catch {
      setIsListening(false);
    }
  };

  const isDrawer = mode === 'drawer';
  const mahaLabel = isEn
    ? `${getPlanetNameEn(dasha.activeMahadasha.planet.key)}/${getPlanetNameEn(dasha.activeAntardasha.planet.key)}/${getPlanetNameEn(dasha.activePratyantardasha.planet.key)}`
    : `${dasha.activeMahadasha.planet.nameHi}/${dasha.activeAntardasha.planet.nameHi}/${dasha.activePratyantardasha.planet.nameHi}`;

  const activeLensMeta =
    CONSULTATION_LENSES.find((l) => l.id === focusLens) ?? CONSULTATION_LENSES[0];

  const getLensLabel = (id?: ConsultationLensId) => {
    const found = CONSULTATION_LENSES.find((l) => l.id === (id ?? 'general'));
    if (!found) return isEn ? 'General' : 'समग्र';
    return isEn ? found.labelEn : found.labelHi;
  };

  return (
    <div
      className={`flex flex-col ${
        isDrawer
          ? 'h-full bg-light-surface-container-lowest dark:bg-dark-surface-container-low'
          : 'rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low min-h-[660px]'
      }`}
    >
      {/* Archival Header + Profile Switcher + Action Controls */}
      <header className="px-4 sm:px-5 pt-3.5 pb-2.5 border-b border-light-outline-variant dark:border-dark-outline-variant flex flex-col gap-2.5 shrink-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0 flex flex-col gap-0.5">
            <h2 className="font-headline text-title-lg font-bold text-light-on-surface dark:text-dark-on-surface truncate">
              {isEn ? 'Acharya AI Astrologer' : 'आचार्य ज्योतिष संवाद'}
            </h2>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {savedProfiles.length > 1 ? (
                <select
                  value={activeProfileId}
                  onChange={(e) => selectFamilyProfile(e.target.value)}
                  aria-label={isEn ? 'Switch family Kundali profile' : 'परिवार की कुंडली बदलें'}
                  className="max-w-[155px] truncate rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-1.5 py-0.5 text-body-xs font-medium text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
                >
                  {savedProfiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.relationHi})
                    </option>
                  ))}
                </select>
              ) : (
                <span className="font-medium text-light-on-surface dark:text-dark-on-surface truncate">
                  {kundali.name.trim() || (isEn ? 'Your Chart' : 'आपकी कुंडली')}
                </span>
              )}
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">
                {kundali.lagnaRashiNameHi} {isEn ? 'Lagna' : 'लग्न'}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums whitespace-nowrap">{mahaLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Prompt Library Toggle (#37) */}
            <button
              type="button"
              onClick={() => {
                setShowPromptLibrary((prev) => !prev);
                setChatTab('chat');
              }}
              aria-expanded={showPromptLibrary}
              title={isEn ? '32 Curated Jyotish Questions' : '३२ चुने हुए ज्योतिष प्रश्न'}
              className={`px-2 py-1 rounded border text-[11px] font-medium transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                showPromptLibrary
                  ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary'
                  : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:border-light-primary'
              }`}
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                menu_book
              </span>
              <span className="hidden sm:inline">
                {isEn
                  ? `Prompts (${CURATED_ASTROLOGER_PROMPTS.length})`
                  : `प्रश्न (${CURATED_ASTROLOGER_PROMPTS.length})`}
              </span>
            </button>

            {/* Saved Insights Tab Toggle (#36) */}
            <button
              type="button"
              onClick={() => setChatTab((prev) => (prev === 'saved' ? 'chat' : 'saved'))}
              title={isEn ? 'Saved Acharya Insights' : 'सहेजे गए आचार्य निष्कर्ष'}
              className={`px-2 py-1 rounded border text-[11px] font-medium transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                chatTab === 'saved'
                  ? 'border-light-primary dark:border-dark-primary bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:border-light-primary'
              }`}
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                bookmark
              </span>
              <span className="font-mono tabular-nums">{pinnedInsights.length}</span>
            </button>

            <button
              type="button"
              onClick={() => setShowChartInspector((prev) => !prev)}
              aria-expanded={showChartInspector}
              title={
                isEn
                  ? 'Inspect exact Kundali data sent to Acharya'
                  : 'आचार्य को भेजे जा रहे कुंडली डेटा को देखें'
              }
              className={`px-2 py-1 rounded border text-[11px] font-medium transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                showChartInspector
                  ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary'
                  : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:border-light-primary'
              }`}
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                dataset
              </span>
              <span className="hidden md:inline">{isEn ? 'Chart Data' : 'कुंडली डेटा'}</span>
            </button>

            {messages.some((m) => !m.error && m.text.trim().length > 0) && (
              <button
                type="button"
                onClick={handleExportTranscript}
                title={isEn ? 'Download consultation transcript (.txt)' : 'संवाद सुरक्षित करें (.txt)'}
                aria-label={
                  isEn ? 'Download consultation transcript' : 'संवाद डाउनलोड करें'
                }
                className="p-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:border-light-primary transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  download
                </span>
              </button>
            )}

            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleClearChat}
                title={isEn ? 'New conversation' : 'नई बातचीत शुरू करें'}
                aria-label={isEn ? 'New conversation' : 'नई बातचीत शुरू करें'}
                className="p-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:border-light-primary transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                  refresh
                </span>
              </button>
            )}

            {isDrawer && onCloseDrawer && (
              <button
                type="button"
                onClick={onCloseDrawer}
                aria-label={isEn ? 'Close chat assistant' : 'चैट बंद करें'}
                className="p-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
              >
                <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                  close
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Consultation Focus Lenses + Depth & Language Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
          <div
            className="flex items-center gap-1 flex-wrap max-w-full"
            role="tablist"
            aria-label={isEn ? 'Consultation focus lens' : 'परामर्श विषय चुनें'}
          >
            {CONSULTATION_LENSES.map((lens) => {
              const active = focusLens === lens.id;
              return (
                <button
                  key={lens.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFocusLens(lens.id)}
                  className={`px-2 py-1 rounded border text-[11px] font-medium transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 ${
                    active
                      ? 'border-light-primary dark:border-dark-primary bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/60 dark:bg-dark-surface-container/60 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  <span className="material-symbols-outlined text-[13px]" aria-hidden="true">
                    {lens.icon}
                  </span>
                  <span>{isEn ? lens.labelEn : lens.labelHi}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {/* Quick vs Deep Parashari Consultation Toggle */}
            <div
              className="inline-flex rounded border border-light-outline-variant dark:border-dark-outline-variant p-0.5 bg-light-surface-container-low dark:bg-dark-surface-container text-[11px]"
              role="group"
              aria-label={isEn ? 'Analysis depth' : 'विश्लेषण गहराई'}
            >
              {(
                [
                  { id: 'quick', label: isEn ? 'Quick' : 'संक्षिप्त' },
                  { id: 'deep', label: isEn ? 'Deep' : 'विस्तृत' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDepthMode(opt.id)}
                  className={`px-2 py-0.5 rounded transition-colors whitespace-nowrap shrink-0 ${
                    depthMode === opt.id
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-medium'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Language Selector */}
            <div
              className="inline-flex rounded border border-light-outline-variant dark:border-dark-outline-variant p-0.5 bg-light-surface-container-low dark:bg-dark-surface-container text-[11px]"
              role="group"
              aria-label={isEn ? 'Response language' : 'उत्तर की भाषा'}
            >
              {(
                [
                  { id: 'auto', label: isEn ? 'Auto' : 'स्वतः' },
                  { id: 'hi', label: 'हिन्दी' },
                  { id: 'en', label: 'EN' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLangPref(opt.id)}
                  className={`px-1.5 py-0.5 rounded transition-colors whitespace-nowrap shrink-0 ${
                    langPref === opt.id
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-medium'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {/* Chat Text Size & Compact Density Toggle (#38) */}
            <div
              className="hidden sm:inline-flex items-center rounded border border-light-outline-variant dark:border-dark-outline-variant p-0.5 bg-light-surface-container-low dark:bg-dark-surface-container text-[10px]"
              role="group"
              aria-label={isEn ? 'Chat text size and density' : 'चैट फ़ॉन्ट और सघनता'}
            >
              {(['sm', 'md', 'lg'] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  onClick={() => setChatTextSize(sz)}
                  title={isEn ? `Text size: ${sz.toUpperCase()}` : `अक्षर आकार`}
                  className={`px-1.5 py-0.5 rounded font-mono tabular-nums transition-colors ${
                    chatTextSize === sz
                      ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-semibold'
                      : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {sz === 'sm' ? 'A-' : sz === 'md' ? 'A' : 'A+'}
                </button>
              ))}
              <button
                type="button"
                onClick={() =>
                  setChatDensity((d) => (d === 'comfortable' ? 'compact' : 'comfortable'))
                }
                title={
                  chatDensity === 'compact'
                    ? isEn
                      ? 'Switch to comfortable spacing'
                      : 'सामान्य अंतराल'
                    : isEn
                      ? 'Switch to compact spacing'
                      : 'सघन अंतराल'
                }
                className={`px-1.5 py-0.5 rounded transition-colors ${
                  chatDensity === 'compact'
                    ? 'bg-light-primary/15 dark:bg-dark-primary/20 text-light-primary dark:text-dark-primary font-semibold'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                <span className="material-symbols-outlined text-[13px] align-middle" aria-hidden="true">
                  {chatDensity === 'compact' ? 'density_small' : 'density_medium'}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* 24-Question Categorized Prompt Library Drawer (#37) */}
        {showPromptLibrary && (
          <div className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/80 dark:bg-dark-surface-container/80 p-3 flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-title text-label-md font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn
                  ? `${CURATED_ASTROLOGER_PROMPTS.length} Curated Jyotish Consultation Prompts`
                  : `${CURATED_ASTROLOGER_PROMPTS.length} चुने हुए वैदिक ज्योतिष परामर्श प्रश्न`}
              </span>
              <button
                type="button"
                onClick={() => setShowPromptLibrary(false)}
                className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-primary transition-colors"
              >
                {isEn ? 'Close' : 'बंद करें'}
              </button>
            </div>
            <div className="flex items-center gap-1 flex-wrap">
              {PROMPT_LIBRARY_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setPromptLibCat(cat.id)}
                  className={`px-2 py-1 rounded border text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                    promptLibCat === cat.id
                      ? 'border-light-primary dark:border-dark-primary bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant'
                  }`}
                >
                  {isEn ? cat.labelEn : cat.labelHi}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {CURATED_ASTROLOGER_PROMPTS.filter((p) => p.category === promptLibCat).map(
                (item) => (
                  <button
                    key={item.id}
                    type="button"
                    disabled={isStreaming}
                    onClick={() => {
                      setFocusLens(item.lens);
                      setShowPromptLibrary(false);
                      setChatTab('chat');
                      void sendQuestion(isEn ? item.promptEn : item.promptHi);
                    }}
                    className="text-left p-2.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low hover:border-light-primary transition-colors flex flex-col gap-1"
                  >
                    <span className="text-[11px] font-semibold text-light-primary dark:text-dark-primary">
                      {isEn ? item.titleEn : item.titleHi}
                    </span>
                    <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2 leading-snug">
                      {isEn ? item.promptEn : item.promptHi}
                    </span>
                  </button>
                )
              )}
            </div>
          </div>
        )}

        {/* In-Chat Keyword Search & Lens Filter Bar (#35) */}
        {chatTab === 'chat' && messages.length > 2 && (
          <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50">
            <div className="relative flex-1 min-w-[160px]">
              <span
                className="material-symbols-outlined text-[15px] text-light-on-surface-variant dark:text-dark-on-surface-variant absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              >
                search
              </span>
              <input
                type="text"
                inputMode="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') setSearchQuery('');
                }}
                placeholder={
                  isEn
                    ? 'Search conversation keywords or remedies…'
                    : 'बातचीत या उपाय में शब्द खोजें…'
                }
                aria-label={isEn ? 'Search chat messages' : 'चैट में खोजें'}
                className="w-full pl-7 pr-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
              />
            </div>
            <select
              value={searchLensFilter}
              onChange={(e) =>
                setSearchLensFilter(e.target.value as ConsultationLensId | 'all')
              }
              aria-label={isEn ? 'Filter messages by lens' : 'विषय के अनुसार फ़िल्टर'}
              className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-2 py-1 text-xs text-light-on-surface dark:text-dark-on-surface"
            >
              <option value="all">{isEn ? 'All Topics' : 'सभी विषय'}</option>
              {CONSULTATION_LENSES.map((l) => (
                <option key={l.id} value={l.id}>
                  {isEn ? l.labelEn : l.labelHi}
                </option>
              ))}
            </select>
            {(searchQuery || searchLensFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSearchLensFilter('all');
                }}
                className="text-[11px] font-medium text-light-primary dark:text-dark-primary hover:underline whitespace-nowrap shrink-0"
              >
                {isEn ? 'Clear' : 'साफ़ करें'} ({filteredMessages.length})
              </button>
            )}
          </div>
        )}

        {/* Expandable Transparent Chart Snapshot Inspector */}
        {showChartInspector && (
          <div className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/75 dark:bg-dark-surface-container/75 p-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-body-xs">
            <div>
              <span className="font-semibold text-light-primary dark:text-dark-primary block">
                {isEn ? 'Lagna, Moon & Nakshatra' : 'लग्न, चन्द्र व नक्षत्र'}
              </span>
              <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-snug">
                {chartContext.lagnaMoonSummary}
              </p>
            </div>
            <div>
              <span className="font-semibold text-light-primary dark:text-dark-primary block">
                {isEn ? 'Shadbala & Functional Roles' : 'षड्बल व कारक ग्रह'}
              </span>
              <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-snug">
                {chartContext.strengthSummary}
              </p>
            </div>
            <div>
              <span className="font-semibold text-light-primary dark:text-dark-primary block">
                {isEn ? 'Upcoming Dasha Sandhi' : 'आगामी दशा संधि'}
              </span>
              <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-snug font-mono tabular-nums text-[11px]">
                {chartContext.nextTransitionSummary}
              </p>
            </div>
            {chartContext.roadmapSummary && (
            <div>
              <span className="font-semibold text-light-primary dark:text-dark-primary block">
                {isEn ? '12-Month Peak vs. Caution' : 'आगामी १२ माह के श्रेष्ठ व सावधानी काल'}
              </span>
              <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-snug">
                {chartContext.roadmapSummary}
              </p>
            </div>
            )}
            <div className="sm:col-span-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 pt-2">
              <span className="font-semibold text-amber-900 dark:text-amber-300 block">
                {isEn ? 'Lal Kitab Balance, Varshaphal & Rins' : 'लाल किताब संतुलन, वर्षफल व कर्मिक ऋण'}
              </span>
              <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-snug">
                {chartContext.lalKitabSummary}
              </p>
              <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-snug font-mono tabular-nums text-[11px] mt-0.5">
                {chartContext.lalKitabVarshaphalSummary} · {chartContext.lalKitabRinsSummary}
              </p>
            </div>
          </div>
        )}
      </header>

      {/* Scrollable Conversation Area or Saved Insights Tab (#36) */}
      <div
        className={`flex-1 overflow-y-auto px-4 sm:px-5 py-4 flex flex-col gap-4 ${
          isDrawer ? '' : 'max-h-[560px]'
        } overscroll-contain`}
      >
        {chatTab === 'saved' ? (
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
              <div>
                <h3 className="font-headline text-title-sm font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Saved Acharya Insights' : 'सहेजे गए आचार्य निष्कर्ष'}
                </h3>
                <p className="text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn
                    ? 'Bookmarked replies from your consultations remain stored on this device.'
                    : 'आपके सहेजे गए मार्गदर्शन व उपाय यहाँ सुरक्षित रहते हैं।'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setChatTab('chat')}
                className="px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:border-light-primary whitespace-nowrap shrink-0 transition-colors"
              >
                {isEn ? 'Back to Chat' : 'चैट पर लौटें'}
              </button>
            </div>
            {pinnedInsights.length === 0 ? (
              <p className="text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant py-8 text-center">
                {isEn
                  ? 'No saved insights yet. Click the bookmark button on any Acharya reply to save it here.'
                  : 'अभी कोई निष्कर्ष सहेजा नहीं गया है। किसी भी आचार्य उत्तर पर बुकमार्क आइकन दबाकर यहाँ सहेजें।'}
              </p>
            ) : (
              pinnedInsights.map((item) => (
                <article
                  key={item.id}
                  className={`flex flex-col rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container/60 ${chatCardPadClass}`}
                >
                  <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-light-outline-variant/50 dark:border-dark-outline-variant/50 text-[11px]">
                    <span className="font-semibold text-light-primary dark:text-dark-primary">
                      {item.profileName} · {getLensLabel(item.lens)}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono tabular-nums text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {new Date(item.savedAt).toLocaleDateString(isEn ? 'en-IN' : 'hi-IN')}
                      </span>
                      <button
                        type="button"
                        onClick={() => removePinnedInsight(item.id)}
                        className="text-light-error dark:text-dark-error hover:underline"
                      >
                        {isEn ? 'Remove' : 'हटाएँ'}
                      </button>
                    </div>
                  </div>
                  <div className={`flex flex-col gap-2 ${chatBodyTextClass}`}>
                    {renderFormattedLines(item.text)}
                  </div>
                  {item.remedy && (
                    <p className="text-xs text-light-primary dark:text-dark-primary pt-1 border-t border-light-outline-variant/40 dark:border-dark-outline-variant/40">
                      ✦ {item.remedy.title} — {item.remedy.detail}
                    </p>
                  )}
                </article>
              ))
            )}
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col gap-4 my-auto py-2">
            <div className="flex flex-col gap-1.5">
              <p className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface">
                {isEn
                  ? `Namaste ${kundali.name.trim() || ''}, what would you like to ask about your Kundali?`
                  : `नमस्ते ${kundali.name.trim() || ''} जी, अपनी कुंडली, दशा या उपाय के बारे में क्या जानना चाहते हैं?`}
              </p>
              <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                {isEn
                  ? `Active focus: ${activeLensMeta.labelEn}. Every reply reads all 12 Bhavesh lords, Parashari Drishti, D9/D10, Shadbala, active MD/AD/PD, upcoming Dasha Sandhi dates, and your 12-month peak/caution windows.`
                  : `चयनित विषय: ${activeLensMeta.labelHi}। प्रत्येक उत्तर आपके १२ भावेश, ग्रह दृष्टि, D9/D10, षड्बल, वर्तमान महादशा/अन्तर्दशा/प्रत्यन्तर्दशा, आगामी दशा संधियों और १२-माह के शुभ/सावधानी कालों पर आधारित होगा।`}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {starterPrompts.map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => sendQuestion(isEn ? sp.promptEn : sp.promptHi)}
                  disabled={isStreaming}
                  className="text-left p-3 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/70 dark:bg-dark-surface-container/70 hover:border-light-primary dark:hover:border-dark-primary transition-colors flex flex-col gap-1"
                >
                  <span className="font-title text-label-md font-semibold text-light-primary dark:text-dark-primary">
                    {isEn ? sp.labelEn : sp.labelHi}
                  </span>
                  <span className="font-body text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2 leading-snug">
                    {isEn ? sp.promptEn : sp.promptHi}
                  </span>
                </button>
              ))}
            </div>
          </div>
        ) : filteredMessages.length === 0 ? (
          <div className="py-10 text-center text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn
              ? 'No messages match your search or topic filter.'
              : 'आपकी खोज या फ़िल्टर से कोई संवाद मेल नहीं खाता।'}
          </div>
        ) : (
          filteredMessages.map((msg) => {
            const idx = messages.findIndex((m) => m.id === msg.id);
            const isLast = idx === messages.length - 1;
            const isMsgStreaming = isLast && isStreaming && msg.role === 'model';
            const timeLabel = formatMessageTime(msg.timestamp);

            if (msg.role === 'user') {
              return (
                <div key={msg.id} className="flex flex-col items-end gap-1">
                  <div className={`max-w-[85%] rounded-md px-3.5 py-2.5 bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary leading-relaxed ${chatBodyTextClass}`}>
                    {msg.text}
                  </div>
                  {timeLabel && (
                    <span className="font-mono tabular-nums text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant pr-0.5">
                      {timeLabel}
                    </span>
                  )}
                </div>
              );
            }

            const isRemedyDone = msg.remedy
              ? completedRemedyIds.includes(msg.remedy.id)
              : false;
            const isPinned = pinnedInsights.some((p) => p.id === msg.id);

            return (
              <article
                key={msg.id}
                className={`flex flex-col rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container/60 ${chatCardPadClass}`}
              >
                {/* Assistant Card Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-title text-label-md font-semibold text-light-primary dark:text-dark-primary">
                      {isEn ? 'Acharya Counsel' : 'आचार्य मार्गदर्शन'}
                    </span>
                    <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                      · {getLensLabel(msg.lens)}
                      {msg.depth === 'deep'
                        ? isEn
                          ? ' · Deep'
                          : ' · विस्तृत'
                        : ''}
                    </span>
                    {timeLabel && (
                      <span className="font-mono tabular-nums text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant whitespace-nowrap">
                        {timeLabel}
                      </span>
                    )}
                  </div>

                  {!isMsgStreaming && msg.text && !msg.error && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => togglePinMessage(msg)}
                        title={
                          isPinned
                            ? isEn
                              ? 'Remove from Saved Insights'
                              : 'बुकमार्क हटाएँ'
                            : isEn
                              ? 'Save to Insights'
                              : 'निष्कर्ष में सहेजें'
                        }
                        aria-label={isEn ? 'Bookmark insight' : 'निष्कर्ष सहेजें'}
                        className={`p-1 rounded border transition-colors shrink-0 ${
                          isPinned
                            ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary'
                            : 'border-light-outline-variant/80 dark:border-dark-outline-variant/80 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:border-light-primary'
                        }`}
                      >
                        <span
                          className="material-symbols-outlined text-[14px]"
                          aria-hidden="true"
                        >
                          {isPinned ? 'bookmark_added' : 'bookmark_add'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopyMessage(msg)}
                        title={isEn ? 'Copy reply' : 'उत्तर कॉपी करें'}
                        aria-label={isEn ? 'Copy reply' : 'उत्तर कॉपी करें'}
                        className="px-2 py-1 rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:border-light-primary transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0"
                      >
                        <span
                          className="material-symbols-outlined text-[14px]"
                          aria-hidden="true"
                        >
                          {copiedMsgId === msg.id ? 'check' : 'content_copy'}
                        </span>
                        <span>
                          {copiedMsgId === msg.id
                            ? isEn
                              ? 'Copied'
                              : 'कॉपी हुआ'
                            : isEn
                              ? 'Copy'
                              : 'कॉपी'}
                        </span>
                      </button>

                      {isLast && (
                        <button
                          type="button"
                          onClick={() => handleRegenerateAtIndex(idx)}
                          title={isEn ? 'Regenerate answer' : 'पुनः उत्तर प्राप्त करें'}
                          aria-label={isEn ? 'Regenerate answer' : 'पुनः उत्तर प्राप्त करें'}
                          className="p-1 rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface hover:border-light-primary transition-colors shrink-0"
                        >
                          <span
                            className="material-symbols-outlined text-[14px]"
                            aria-hidden="true"
                          >
                            replay
                          </span>
                        </button>
                      )}

                      <AcharyaAudioButton
                        text={msg.text}
                        lang={/[\u0900-\u097F]/.test(msg.text) ? 'hi' : 'en'}
                        labelEn="Listen"
                        labelHi="सुनें"
                        compact
                      />
                    </div>
                  )}
                </div>

                {/* Message Body or Error */}
                {msg.error ? (
                  <div className="flex flex-col gap-2 text-body-sm text-light-error dark:text-dark-error">
                    <p>▲ {msg.error}</p>
                    <button
                      type="button"
                      onClick={() => handleRegenerateAtIndex(idx)}
                      className="self-start px-3 py-1 rounded border border-light-error/50 dark:border-dark-error/50 text-label-sm font-medium hover:bg-light-error/10 dark:hover:bg-dark-error/10 transition-colors whitespace-nowrap shrink-0"
                    >
                      {isEn ? 'Retry Question' : 'पुनः प्रयास करें'}
                    </button>
                  </div>
                ) : (
                  <div className={`flex flex-col gap-2.5 ${chatBodyTextClass}`}>
                    {msg.text ? (
                      <>
                        {renderFormattedLines(msg.text)}
                        {isMsgStreaming && (
                          <span className="text-[11px] font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                            {isEn ? 'Writing counsel…' : 'मार्गदर्शन लिखा जा रहा है…'}
                          </span>
                        )}
                      </>
                    ) : (
                      <span className="text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {msg.depth === 'deep'
                          ? isEn
                            ? 'Synthesizing 12 houses, Drishti, D9/D10 & Dasha Sandhi…'
                            : '१२ भावों, ग्रह दृष्टि, D9/D10 और दशा संधि का गहन अध्ययन हो रहा है…'
                          : isEn
                            ? 'Reading your Kundali, Dasha & transits…'
                            : 'आपकी कुंडली, दशा और गोचर का अध्ययन हो रहा है…'}
                      </span>
                    )}
                  </div>
                )}

                {/* Actionable Trackable Upaay Card */}
                {!isMsgStreaming && !msg.error && msg.remedy && (
                  <div className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="min-w-0 flex flex-col gap-0.5">
                      <span className="font-title text-[11px] font-semibold uppercase tracking-wide text-light-primary dark:text-dark-primary">
                        ✦ {isEn ? 'Recommended Upaay' : 'सुझाया गया उपाय'} · {msg.remedy.title}
                      </span>
                      <p className="font-body text-body-xs text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                        {msg.remedy.detail}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleCompletedRemedyId(msg.remedy!.id)}
                      className={`px-2.5 py-1.5 rounded border text-label-sm font-medium transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 self-start sm:self-center ${
                        isRemedyDone
                          ? 'border-emerald-700/60 dark:border-emerald-400/60 bg-emerald-700/10 dark:bg-emerald-400/15 text-emerald-800 dark:text-emerald-300'
                          : 'border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary hover:bg-light-primary/10'
                      }`}
                    >
                      <span
                        className="material-symbols-outlined text-[15px]"
                        aria-hidden="true"
                      >
                        {isRemedyDone ? 'check_circle' : 'add_task'}
                      </span>
                      <span>
                        {isRemedyDone
                          ? isEn
                            ? 'Practiced'
                            : 'किया गया'
                          : isEn
                            ? 'Track Upaay'
                            : 'उपाय सहेजें'}
                      </span>
                    </button>
                  </div>
                )}

                {/* Contextual Follow-up Prompts */}
                {!isMsgStreaming && !msg.error && msg.followUps && msg.followUps.length > 0 && (
                  <div className="pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex flex-wrap gap-1.5">
                    {msg.followUps.map((q, qIdx) => (
                      <button
                        key={qIdx}
                        type="button"
                        onClick={() => sendQuestion(q)}
                        disabled={isStreaming}
                        className="text-left px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-body-xs text-light-on-surface dark:text-dark-on-surface hover:border-light-primary dark:hover:border-dark-primary transition-colors"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                )}
              </article>
            );
          })
        )}
        <div ref={scrollEndRef} />
      </div>

      {/* Composer Footer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          setChatTab('chat');
          void sendQuestion(input);
        }}
        className="px-4 sm:px-5 py-3 border-t border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 flex flex-col gap-2 shrink-0"
      >
        {/* One-Click Quick-Action Chips Above Composer (#39) */}
        {messages.length > 0 && !isStreaming && (
          <div className="flex items-center gap-1.5 flex-wrap">
            {quickComposerActions.map((qa) => (
              <button
                key={qa.id}
                type="button"
                onClick={() => {
                  setChatTab('chat');
                  void sendQuestion(isEn ? qa.promptEn : qa.promptHi);
                }}
                className="px-2 py-0.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-[11px] font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary hover:text-light-primary transition-colors whitespace-nowrap shrink-0"
              >
                + {isEn ? qa.labelEn : qa.labelHi}
              </button>
            ))}
          </div>
        )}
        <div className="flex items-end gap-2">
          <textarea aria-label="Text entry in Astrologer Chat Assistant"
            ref={inputRef}
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void sendQuestion(input);
              }
            }}
            placeholder={
              isEn
                ? `Ask about ${activeLensMeta.labelEn.toLowerCase()} in English, Hindi, or Hinglish…`
                : `${activeLensMeta.labelHi} के बारे में हिन्दी, हिंग्लिश या अंग्रेज़ी में पूछें…`
            }
            className="flex-1 resize-none min-h-[42px] max-h-28 px-3 py-2.5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-body-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
          />

          {speechSupported && (
            <button
              type="button"
              onClick={handleToggleVoiceInput}
              disabled={isStreaming}
              aria-label={isListening ? 'Stop voice input' : 'Speak question'}
              title={
                isListening
                  ? isEn
                    ? 'Stop listening'
                    : 'सुनना बंद करें'
                  : isEn
                    ? 'Ask by voice (Hindi/English)'
                    : 'बोलकर प्रश्न पूछें'
              }
              className={`h-[42px] w-[42px] rounded border flex items-center justify-center transition-colors shrink-0 ${
                isListening
                  ? 'border-light-error dark:border-dark-error bg-light-error/12 dark:bg-dark-error/20 text-light-error dark:text-dark-error'
                  : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:border-light-primary'
              } disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60`}
            >
              <span className="material-symbols-outlined text-[19px]" aria-hidden="true">
                {isListening ? 'mic_off' : 'mic'}
              </span>
            </button>
          )}

          {isStreaming ? (
            <button
              type="button"
              onClick={handleStopStreaming}
              className="h-[42px] px-3.5 rounded border border-light-error dark:border-dark-error text-light-error dark:text-dark-error text-label-md font-medium hover:bg-light-error/10 dark:hover:bg-dark-error/10 transition-colors inline-flex items-center gap-1 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                stop
              </span>
              <span>{isEn ? 'Stop' : 'रोकें'}</span>
            </button>
          ) : (
            <button
              type="submit"
              disabled={input.trim().length < 2}
              className="h-[42px] px-4 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md font-medium hover:opacity-95 disabled:opacity-45 transition-opacity inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
            >
              <span className="material-symbols-outlined text-[17px]" aria-hidden="true">
                send
              </span>
              <span>{isEn ? 'Ask' : 'पूछें'}</span>
            </button>
          )}
        </div>

        <div className="flex items-center justify-between text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <span>
            {depthMode === 'deep'
              ? isEn
                ? 'Deep Parashari Mode active · Detailed house, Drishti, D9/D10 & Sandhi breakdown'
                : 'विस्तृत पराशरी मोड सक्रिय · भाव, दृष्टि, D9/D10 और दशा संधि सहित विश्लेषण'
              : isEn
                ? 'Quick Mode active · Crisp takeaways & practical Upaay'
                : 'संक्षिप्त मोड सक्रिय · स्पष्ट निष्कर्ष और व्यावहारिक उपाय'}
          </span>
          <span className="hidden sm:inline font-mono tabular-nums">
            {isEn ? 'Enter to send' : 'भेजने के लिए Enter'}
          </span>
        </div>
      </form>
    </div>
  );
};

interface FloatingAstrologerChatDrawerProps {
  panchang: PanchangData;
  isHidden?: boolean;
}

export const FloatingAstrologerChatDrawer: React.FC<FloatingAstrologerChatDrawerProps> = ({
  panchang,
  isHidden = false,
}) => {
  const { languageMode } = useAppSettings();
  const { isPlaying } = useAmbientAudio();
  const isEn = languageMode === 'en';
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handleToggleEvent = () => setIsOpen((prev) => !prev);
    window.addEventListener('astropi-toggle-astrologer-chat', handleToggleEvent);
    return () => window.removeEventListener('astropi-toggle-astrologer-chat', handleToggleEvent);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen]);

  // सिर्फ़ तैरता बटन छिपता है; पन्ने के अपने बटन से चैट फिर भी खुलती है
  if (isHidden && !isOpen) return null;

  return (
    <>
      {/* Bottom-Right Floating Launch Button (Hidden on print and when drawer is open) */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label={
            isEn ? 'Open AI Astrologer Chat Assistant' : 'आचार्य ज्योतिष चैट खोलें'
          }
          data-chat-bubble
          className={`fixed ${
            isPlaying
              ? 'bottom-[calc(142px+env(safe-area-inset-bottom))] lg:bottom-5'
              : 'bottom-[calc(76px+env(safe-area-inset-bottom))] lg:bottom-5'
          } right-3 sm:right-5 z-40 inline-flex items-center justify-center gap-2 w-12 h-12 md:w-auto md:h-11 md:px-4 rounded-full bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-lg hover:opacity-95 active:scale-95 transition-all whitespace-nowrap shrink-0 print:hidden motion-reduce:transition-none`}
        >
          <MessageCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
          {/* On phones the label is hidden so the round button does not cover cards */}
          <span className="hidden md:inline font-body text-label-md font-semibold">
            {isEn ? 'Ask Astrologer' : 'आचार्य चैट'}
          </span>
        </button>
      )}

      {/* Slide-Over Consultation Drawer */}
      {isOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-xs print:hidden"
            role="dialog"
            aria-modal="true"
            aria-label={isEn ? 'AI Astrologer Chat Assistant' : 'आचार्य ज्योतिष संवाद'}
            onClick={(e) => {
              if (e.target === e.currentTarget) setIsOpen(false);
            }}
          >
            <div className="w-full max-w-xl h-full border-l border-light-outline-variant dark:border-dark-outline-variant shadow-2xl">
              <AstrologerChatPanel
                panchang={panchang}
                mode="drawer"
                onCloseDrawer={() => setIsOpen(false)}
              />
            </div>
          </div>,
          document.body
        )}
    </>
  );
};
