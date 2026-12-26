import React, { useState, useMemo, useRef, useEffect } from 'react';
import { AppLanguageMode } from '../../lib/i18n';
import {
  VEDIC_KATHA_ENTRIES,
  VedicKathaEntry,
  getStoryAstroPills,
} from '../../data/vedicKathaLibrary';
import {
  DEVOTIONAL_VOICE_OPTIONS,
  DevotionalTanpuraDrone,
  GeminiTtsVoiceId,
  fetchGeminiTtsAudioUrl,
  formatAudioTime,
  playDeviceSpeechFallback,
} from '../../lib/bhaktiAudioEngine';

interface VedicKathaStoriesViewProps {
  languageMode: AppLanguageMode;
}

export const VedicKathaStoriesView: React.FC<VedicKathaStoriesViewProps> = ({ languageMode }) => {
  const isEn = languageMode === 'en';
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeStory, setActiveStory] = useState<VedicKathaEntry | null>(VEDIC_KATHA_ENTRIES[0]);
  const [isReaderModalOpen, setIsReaderModalOpen] = useState<boolean>(false);
  const [readerFontSize, setReaderFontSize] = useState<'sm' | 'md' | 'lg'>('md');
  const [copiedMantra, setCopiedMantra] = useState<boolean>(false);

  // Audio Narration State
  const [playingStoryId, setPlayingStoryId] = useState<string | null>(null);
  const [isAudioLoading, setIsAudioLoading] = useState<boolean>(false);
  const [isAudioPlaying, setIsAudioPlaying] = useState<boolean>(false);
  const [audioCurrentTime, setAudioCurrentTime] = useState<number>(0);
  const [audioDuration, setAudioDuration] = useState<number>(0);
  const [isTanpuraDroneOn, setIsTanpuraDroneOn] = useState<boolean>(true);
  const [narrationVoice, setNarrationVoice] = useState<GeminiTtsVoiceId>('Kore');
  const [playbackSpeed, setPlaybackSpeed] = useState<number>(1.0);
  const [audioErrorMessage, setAudioErrorMessage] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const tanpuraDroneRef = useRef<DevotionalTanpuraDrone | null>(null);
  const stopDeviceFallbackRef = useRef<(() => void) | null>(null);

  // Initialize and cleanup audio on unmount
  useEffect(() => {
    tanpuraDroneRef.current = new DevotionalTanpuraDrone();
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (stopDeviceFallbackRef.current) {
        stopDeviceFallbackRef.current();
        stopDeviceFallbackRef.current = null;
      }
      if (tanpuraDroneRef.current) {
        tanpuraDroneRef.current.dispose();
        tanpuraDroneRef.current = null;
      }
    };
  }, []);

  const categories = [
    { id: 'all', hi: 'सभी कथाएं', en: 'All Stories', icon: 'auto_stories' },
    { id: 'nakshatra', hi: '२८ नक्षत्र उद्भव व रहस्य', en: '28 Nakshatra Origins', icon: 'flare' },
    { id: 'cosmic', hi: 'पौराणिक महा-आख्यान', en: 'Cosmic Legends', icon: 'all_inclusive' },
    { id: 'avatar', hi: 'अवतार व भक्त लीला', en: 'Avatars & Bhakti', icon: 'temple_hindu' },
  ];

  /** फ़ोन पर एक बार में आठ कथाएँ */
  const [shownOnPhone, setShownOnPhone] = useState(8);
  const filteredStories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return VEDIC_KATHA_ENTRIES.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) {
        return false;
      }
      if (!q) return true;
      const pills = getStoryAstroPills(item);
      const haystack = `${item.titleHi} ${item.titleEn} ${item.subtitleHi} ${item.subtitleEn} ${item.deityHi} ${item.deityEn} ${item.astrologicalMeaningHi} ${item.astrologicalMeaningEn} ${pills.nakshatraInfluenceHi} ${pills.nakshatraInfluenceEn} ${pills.hiddenMeaningHi} ${pills.hiddenMeaningEn} ${item.tags.join(' ')}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [selectedCategory, searchQuery]);

  const activeStoryIndex = activeStory ? filteredStories.findIndex((s) => s.id === activeStory.id) : -1;
  const prevStory = activeStoryIndex > 0 ? filteredStories[activeStoryIndex - 1] : null;
  const nextStory = activeStoryIndex >= 0 && activeStoryIndex < filteredStories.length - 1 ? filteredStories[activeStoryIndex + 1] : null;

  const currentPlayingStory = useMemo(() => {
    if (!playingStoryId) return null;
    return VEDIC_KATHA_ENTRIES.find((s) => s.id === playingStoryId) || null;
  }, [playingStoryId]);

  const handleOpenStory = (story: VedicKathaEntry) => {
    setActiveStory(story);
    setIsReaderModalOpen(true);
  };

  const handleCopyMantra = async (mantra: string) => {
    try {
      await navigator.clipboard.writeText(mantra);
      setCopiedMantra(true);
      window.setTimeout(() => setCopiedMantra(false), 2000);
    } catch {
      // Clipboard blocked in restricted context
    }
  };

  const stopAllAudio = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (stopDeviceFallbackRef.current) {
      stopDeviceFallbackRef.current();
      stopDeviceFallbackRef.current = null;
    }
    if (tanpuraDroneRef.current) {
      tanpuraDroneRef.current.fadeOut();
    }
    setIsAudioPlaying(false);
    setIsAudioLoading(false);
    setAudioCurrentTime(0);
  };

  const handleToggleTanpura = () => {
    setIsTanpuraDroneOn((prev) => {
      const next = !prev;
      if (next) {
        if (isAudioPlaying) {
          tanpuraDroneRef.current?.start();
        }
      } else {
        tanpuraDroneRef.current?.fadeOut();
      }
      return next;
    });
  };

  const fallbackToDevice = (script: string) => {
    setIsAudioLoading(false);
    const cancel = playDeviceSpeechFallback({
      text: script,
      lang: 'hi-IN',
      onStart: () => {
        setIsAudioPlaying(true);
        if (isTanpuraDroneOn) {
          tanpuraDroneRef.current?.start();
        }
      },
      onEnd: () => {
        setIsAudioPlaying(false);
        setAudioCurrentTime(0);
        tanpuraDroneRef.current?.fadeOut();
      },
      onError: () => {
        setIsAudioPlaying(false);
        tanpuraDroneRef.current?.fadeOut();
        setAudioErrorMessage(
          isEn
            ? 'Unable to play narration audio. Please try again.'
            : 'ऑडियो वाचन प्रारंभ नहीं हो सका। कृपया पुनः प्रयास करें।'
        );
      },
    });
    stopDeviceFallbackRef.current = cancel;
  };

  const handleStartNarration = async (story: VedicKathaEntry) => {
    // If currently playing or paused on this exact story, toggle play/pause
    if (playingStoryId === story.id) {
      if (isAudioPlaying) {
        if (audioRef.current) {
          audioRef.current.pause();
        } else if (stopDeviceFallbackRef.current) {
          window.speechSynthesis?.pause();
        }
        tanpuraDroneRef.current?.fadeOut();
        setIsAudioPlaying(false);
      } else {
        if (audioRef.current) {
          audioRef.current.play().catch(() => {});
        } else if (stopDeviceFallbackRef.current) {
          window.speechSynthesis?.resume();
        }
        if (isTanpuraDroneOn) {
          tanpuraDroneRef.current?.start();
        }
        setIsAudioPlaying(true);
      }
      return;
    }

    // New story selected: stop previous and start fresh
    stopAllAudio();
    setPlayingStoryId(story.id);
    setIsAudioLoading(true);
    setAudioErrorMessage(null);

    const pills = getStoryAstroPills(story);
    const script = [
      `${story.titleHi}।`,
      `अधिष्ठाता देव: ${story.deityHi}।`,
      `नक्षत्र प्रभाव: ${pills.nakshatraInfluenceHi}।`,
      `गूढ़ ज्योतिषीय रहस्य: ${pills.hiddenMeaningHi}।`,
      `पौराणिक आख्यान:`,
      ...story.storyHi,
      `ज्योतिषीय महत्व व जीवन दर्शन:`,
      story.astrologicalMeaningHi,
      story.practicalWisdomHi,
      story.keyMantraHi ? `सिद्ध मंत्र: ${story.keyMantraHi}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    if (isTanpuraDroneOn) {
      tanpuraDroneRef.current?.start();
    }

    try {
      const { objectUrl } = await fetchGeminiTtsAudioUrl({
        scriptHi: script,
        voiceName: narrationVoice,
        mode: 'katha',
      });

      const audio = new Audio(objectUrl);
      audio.playbackRate = playbackSpeed;
      audioRef.current = audio;

      audio.ontimeupdate = () => {
        setAudioCurrentTime(audio.currentTime);
        setAudioDuration(audio.duration || 0);
      };

      audio.onended = () => {
        setIsAudioPlaying(false);
        setAudioCurrentTime(0);
        tanpuraDroneRef.current?.fadeOut();
      };

      audio.onerror = () => {
        fallbackToDevice(script);
      };

      await audio.play();
      setIsAudioLoading(false);
      setIsAudioPlaying(true);
    } catch {
      fallbackToDevice(script);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    if (audioRef.current && Number.isFinite(val)) {
      audioRef.current.currentTime = val;
      setAudioCurrentTime(val);
    }
  };

  const handleChangeSpeed = (newSpeed: number) => {
    setPlaybackSpeed(newSpeed);
    if (audioRef.current) {
      audioRef.current.playbackRate = newSpeed;
    }
  };

  const fontSizeClass =
    readerFontSize === 'sm'
      ? 'text-sm leading-relaxed'
      : readerFontSize === 'lg'
        ? 'text-lg leading-loose'
        : 'text-base leading-relaxed';

  const activeAstroPills = activeStory ? getStoryAstroPills(activeStory) : null;

  return (
    <div className="flex flex-col gap-5 w-full pb-20">
      {/* Header Banner */}
      <section className="rounded-2xl border border-amber-200/90 dark:border-amber-800/80 bg-gradient-to-r from-amber-500/10 via-orange-500/5 to-amber-500/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0 shadow-sm mt-0.5">
            <span className="material-symbols-outlined text-[24px]" aria-hidden="true">auto_stories</span>
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="font-headline text-lg sm:text-xl font-bold text-amber-950 dark:text-amber-100">
                {isEn ? 'Kahani / Katha: Vedic Mythology & Guided Audio Narration' : 'कहानी / पौराणिक कथा एवं गाइडेड ऑडियो वाचन'}
              </h2>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 dark:bg-amber-900/60 text-amber-900 dark:text-amber-200 border border-amber-300/60 dark:border-amber-700/60">
                {VEDIC_KATHA_ENTRIES.length} {isEn ? 'Stories' : 'कथाएं'}
              </span>
            </div>
            <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5 max-w-2xl">
              {isEn
                ? 'Immerse in authentic guided audio narrations with soothing Tanpura background drones, Nakshatra influences, and hidden astrological wisdom.'
                : 'सभी २८ नक्षत्रों व पौराणिक आख्यानों का शांत तानपुरा पृष्ठभूमि सहित प्रामाणिक गाइडेड ऑडियो वाचन सुनें एवं गूढ़ ज्योतिषीय प्रभाव जानें।'}
            </p>
          </div>
        </div>

        {/* Quick Search */}
        <div className="relative w-full sm:w-64 shrink-0">
          <span className="material-symbols-outlined text-[18px] text-amber-700 dark:text-amber-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true">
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
            aria-label={isEn ? 'Search Vedic stories' : 'वैदिक कथाएं खोजें'}
            placeholder={isEn ? 'Search nakshatra, deity or astrology...' : 'नक्षत्र प्रभाव या ज्योतिष खोजें...'}
            className="w-full min-h-[44px] sm:min-h-[40px] pl-9 pr-11 rounded-xl border border-amber-300/80 dark:border-amber-700/80 bg-white dark:bg-dark-surface-container text-xs text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/60 dark:placeholder:text-dark-on-surface-variant/60 focus:outline-none focus:ring-2 focus:ring-amber-500/30"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label={isEn ? 'Clear search' : 'खोज हटाएँ'}
              className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] sm:min-w-[32px] sm:min-h-[32px] flex items-center justify-center rounded-lg text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface transition-colors"
            >
              <span className="material-symbols-outlined text-[16px]" aria-hidden="true">close</span>
            </button>
          )}
        </div>
      </section>

      {/* Category Pills & Quick Nakshatra Strip (Auto-arranging responsive layout) */}
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2 py-0.5">
          {categories.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap min-h-[44px] sm:min-h-[36px] ${
                  active
                    ? 'bg-amber-600 text-white shadow-2xs font-bold'
                    : 'border border-amber-200/80 dark:border-amber-800/60 bg-white/80 dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-amber-50 dark:hover:bg-amber-950/40'
                }`}
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">{cat.icon}</span>
                <span>{isEn ? cat.en : cat.hi}</span>
              </button>
            );
          })}
        </div>

        {/* 28 Nakshatra Quick Jump Strip (When nakshatra category selected or all) */}
        {(selectedCategory === 'all' || selectedCategory === 'nakshatra') && (
          <div className={`${selectedCategory === 'all' ? 'max-md:hidden ' : ''}flex items-center gap-1.5 flex-wrap py-1.5 border-y border-amber-200/50 dark:border-amber-800/40 my-0.5`}>
            <span className="text-[11px] font-bold text-amber-900 dark:text-amber-300 shrink-0 uppercase tracking-wider pl-1 flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px]" aria-hidden="true">flare</span>
              <span>{isEn ? '28 Nakshatras:' : '२८ नक्षत्र त्वरित चयन:'}</span>
            </span>
            {VEDIC_KATHA_ENTRIES.filter((k) => k.category === 'nakshatra').map((nak) => (
              <button
                key={nak.id}
                type="button"
                onClick={() => handleOpenStory(nak)}
                title={isEn ? nak.titleEn : nak.titleHi}
                className="shrink-0 min-h-[44px] sm:min-h-[30px] px-3 sm:px-2 py-1 rounded-lg text-[11px] font-semibold border border-amber-200/70 dark:border-amber-800/60 bg-amber-50/60 dark:bg-dark-surface-container hover:bg-amber-100/90 dark:hover:bg-amber-900/40 text-light-on-surface dark:text-dark-on-surface transition-colors whitespace-nowrap"
              >
                {nak.titleHi.split('—')[0].trim()}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Stories Card Grid */}
      {filteredStories.length > 0 ? (
        <>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredStories.map((story, storyAt) => {
            const isNakshatra = story.category === 'nakshatra';
            const pills = getStoryAstroPills(story);
            const nakshatraInfluence = isEn ? pills.nakshatraInfluenceEn : pills.nakshatraInfluenceHi;
            const hiddenMeaning = isEn ? pills.hiddenMeaningEn : pills.hiddenMeaningHi;
            const isCurrentPlaying = playingStoryId === story.id;

            return (
              <article
                key={story.id}
                role="button"
                tabIndex={0}
                onClick={() => handleOpenStory(story)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleOpenStory(story);
                  }
                }}
                className={`${storyAt >= shownOnPhone ? 'max-md:hidden ' : ''}cursor-pointer rounded-2xl border p-4 sm:p-5 flex flex-col justify-between gap-3.5 transition-all group relative overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500/70 ${
                  isCurrentPlaying
                    ? 'border-amber-500 bg-amber-500/10 dark:bg-amber-950/30 shadow-md ring-2 ring-amber-500/40'
                    : 'border-amber-200/90 dark:border-amber-800/80 bg-light-surface-container-lowest dark:bg-dark-surface-container-low hover:border-amber-400 dark:hover:border-amber-600 hover:shadow-md'
                } motion-reduce:transition-none`}
              >
                {/* Visual Content Block */}
                <div className="flex flex-col gap-2.5">
                  {/* Top Badges: Origin Tag & Planetary Ruler */}
                  <div className="flex items-center justify-between gap-2 flex-wrap max-md:hidden">
                    {isNakshatra ? (
                      <span className="px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-2xs inline-flex items-center gap-1">
                        <span className="material-symbols-outlined text-[13px]" aria-hidden="true">flare</span>
                        <span>
                          {isEn
                            ? `Nakshatra #${(story.nakshatraIndex ?? 0) + 1} Origin`
                            : `नक्षत्र उद्भव #${(story.nakshatraIndex ?? 0) + 1}`}
                        </span>
                      </span>
                    ) : (
                      <span className="px-2.5 py-1 rounded-lg text-[10px] font-extrabold uppercase tracking-wider bg-gradient-to-r from-orange-700 to-amber-800 text-white shadow-2xs inline-flex items-center gap-1">
                        <span className="material-symbols-outlined text-[13px]" aria-hidden="true">temple_hindu</span>
                        <span>{isEn ? 'Pauranik Cosmic Legend' : 'पौराणिक महा-आख्यान'}</span>
                      </span>
                    )}

                    <div className="flex items-center gap-1.5 ml-auto">
                      {story.rulingPlanetHi && (
                        <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-200 border border-amber-300/60 dark:border-amber-800/60">
                          🪐 {isEn ? story.rulingPlanetEn : story.rulingPlanetHi}
                        </span>
                      )}
                      <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant tabular-nums">
                        {isEn ? story.readTimeEn : story.readTimeHi}
                      </span>
                    </div>
                  </div>

                  {/* Title & Subtitle */}
                  <div>
                    <h3 className="font-headline text-base sm:text-lg font-bold text-light-on-surface dark:text-dark-on-surface group-hover:text-amber-700 dark:group-hover:text-amber-300 transition-colors leading-snug">
                      {isEn ? story.titleEn : story.titleHi}
                    </h3>
                    <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-1 line-clamp-2">
                      {isEn ? story.subtitleEn : story.subtitleHi}
                    </p>
                  </div>

                  {/* Small Pill Tags: Specific Nakshatra Influence & Hidden Astrological Meaning */}
                  <div className="flex flex-col gap-1.5 pt-0.5 max-md:hidden">
                    {/* Pill Tag 1: Nakshatra Influence */}
                    <div
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10.5px] font-medium bg-amber-500/10 dark:bg-amber-400/10 text-amber-950 dark:text-amber-200 border border-amber-300/80 dark:border-amber-700/80 shadow-2xs transition-colors hover:bg-amber-500/20"
                      title={isEn ? `Nakshatra Influence: ${nakshatraInfluence}` : `विशिष्ट नक्षत्र प्रभाव: ${nakshatraInfluence}`}
                    >
                      <span className="material-symbols-outlined text-[13px] text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true">
                        flare
                      </span>
                      <span className="font-extrabold text-amber-800 dark:text-amber-300 shrink-0">
                        {isEn ? 'Influence:' : 'नक्षत्र प्रभाव:'}
                      </span>
                      <span className="truncate">{nakshatraInfluence}</span>
                    </div>

                    {/* Pill Tag 2: Hidden Astrological Meaning */}
                    <div
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10.5px] font-medium bg-indigo-500/10 dark:bg-indigo-400/10 text-indigo-950 dark:text-indigo-200 border border-indigo-300/80 dark:border-indigo-700/80 shadow-2xs transition-colors hover:bg-indigo-500/20"
                      title={isEn ? `Hidden Astrological Meaning: ${hiddenMeaning}` : `गूढ़ ज्योतिषीय अर्थ: ${hiddenMeaning}`}
                    >
                      <span className="material-symbols-outlined text-[13px] text-indigo-600 dark:text-indigo-400 shrink-0" aria-hidden="true">
                        psychology
                      </span>
                      <span className="font-extrabold text-indigo-800 dark:text-indigo-300 shrink-0">
                        {isEn ? 'Hidden Meaning:' : 'गूढ़ ज्योतिष:'}
                      </span>
                      <span className="truncate">{hiddenMeaning}</span>
                    </div>
                  </div>

                  {/* Story Narrative Preview + Daily Life Sutra */}
                  <div className="space-y-1.5 mt-1 max-md:hidden">
                    <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant line-clamp-2 bg-white/60 dark:bg-dark-surface-container/40 p-2.5 rounded-lg border border-light-outline-variant/50 dark:border-dark-outline-variant/40">
                      {story.storyHi[0]}
                    </p>
                    <p className="text-[11px] text-teal-900 dark:text-teal-200 bg-teal-50/70 dark:bg-teal-950/25 px-2.5 py-1.5 rounded-lg border border-teal-200/70 dark:border-teal-800/50 line-clamp-2">
                      <span className="font-bold">{isEn ? 'Daily Sutra: ' : 'दैनिक सूत्र: '}</span>
                      {isEn ? story.practicalWisdomEn : story.practicalWisdomHi}
                    </p>
                  </div>
                </div>

                {/* Footer with Audio Narration Trigger, Symbol & Read Action */}
                <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-amber-200/50 dark:border-amber-800/40 text-xs mt-auto">
                  {/* Guided Audio Narration Button on Card */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleStartNarration(story);
                    }}
                    className={`min-h-[44px] sm:min-h-[34px] px-3 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all shadow-2xs shrink-0 ${
                      isCurrentPlaying && isAudioPlaying
                        ? 'bg-amber-600 text-white'
                        : 'border border-amber-300/90 dark:border-amber-700/80 bg-white dark:bg-dark-surface-container text-amber-900 dark:text-amber-200 hover:bg-amber-100/70'
                    } motion-reduce:transition-none`}
                    title={isEn ? 'Listen to guided audio narration' : 'कथा का गाइडेड ऑडियो वाचन सुनें'}
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      {isCurrentPlaying
                        ? isAudioLoading
                          ? 'sync'
                          : isAudioPlaying
                            ? 'pause_circle'
                            : 'play_circle'
                        : 'volume_up'}
                    </span>
                    <span>
                      {isCurrentPlaying
                        ? isAudioLoading
                          ? (isEn ? 'Loading...' : 'तैयार...')
                          : isAudioPlaying
                            ? (isEn ? 'Pause' : 'विराम')
                            : (isEn ? 'Resume' : 'सुनें')
                        : (isEn ? 'Listen Audio' : 'ऑडियो सुनें')}
                    </span>
                  </button>

                  <span className="font-bold text-amber-700 dark:text-amber-300 inline-flex items-center gap-1 ml-auto group-hover:translate-x-0.5 transition-transform shrink-0 motion-reduce:transition-none">
                    <span>{isEn ? 'Read Katha' : 'पूर्ण कथा पढ़ें'}</span>
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">arrow_forward</span>
                  </span>
                </div>
              </article>
            );
          })}
        </div>
        {filteredStories.length > shownOnPhone && (
          <button type="button" onClick={() => setShownOnPhone((n) => n + 8)} className="min-h-[52px] w-full rounded-xl border border-line bg-tint text-lg font-bold text-text focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sun md:hidden">
            {isEn ? `Show more (${filteredStories.length - shownOnPhone})` : `और कथाएँ (${filteredStories.length - shownOnPhone})`}
          </button>
        )}
        </>
      ) : (
        <div className="p-8 rounded-2xl border border-amber-200 dark:border-amber-800 bg-white/70 dark:bg-dark-surface-container text-center flex flex-col items-center gap-3">
          <span className="material-symbols-outlined text-3xl text-amber-600" aria-hidden="true">search_off</span>
          <p className="text-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn
              ? `No stories matched "${searchQuery}".`
              : `"${searchQuery}" के लिए कोई कथा नहीं मिली।`}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearchQuery('');
              setSelectedCategory('all');
            }}
            className="px-4 py-2 rounded-xl bg-amber-600 text-white font-semibold text-xs hover:bg-amber-700 transition-colors"
          >
            {isEn ? 'Clear Filter & Show All' : 'फ़िल्टर हटाएँ व सभी कथाएं देखें'}
          </button>
        </div>
      )}

      {/* Floating Bottom Audio Narration Player Bar (Active when audio is playing) */}
      {playingStoryId && currentPlayingStory && (
        <aside
          aria-label={isEn ? 'Guided Audio Narration Player' : 'गाइडेड ऑडियो वाचन प्लेयर'}
          className="fixed bottom-3 inset-x-2 sm:inset-x-auto sm:right-6 sm:left-auto sm:w-[480px] z-40 rounded-2xl border border-amber-400/90 dark:border-amber-600/90 bg-gradient-to-r from-amber-50 via-white to-amber-50 dark:from-dark-surface-container-high dark:via-dark-surface-container dark:to-dark-surface-container-high p-3 sm:p-3.5 shadow-2xl flex flex-col gap-2 backdrop-blur-md animate-fade-in print:hidden"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => handleStartNarration(currentPlayingStory)}
                className="w-10 h-10 rounded-xl bg-amber-600 hover:bg-amber-700 text-white flex items-center justify-center shrink-0 shadow-md transition-transform active:scale-95 motion-reduce:transition-none"
                title={isAudioPlaying ? (isEn ? 'Pause' : 'विराम') : (isEn ? 'Play' : 'चलाएँ')}
              >
                <span className="material-symbols-outlined text-[24px]" aria-hidden="true">
                  {isAudioLoading
                    ? 'sync'
                    : isAudioPlaying
                      ? 'pause'
                      : 'play_arrow'}
                </span>
              </button>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 dark:text-amber-300 bg-amber-100 dark:bg-amber-900/60 px-1.5 py-0.5 rounded">
                    {isEn ? 'Guided Audio' : 'गाइडेड वाचन'}
                  </span>
                  {isAudioPlaying && (
                    <span className="flex items-center gap-0.5 text-amber-600 dark:text-amber-400">
                      <span className="w-1 h-2.5 bg-amber-600 rounded-full animate-bounce motion-reduce:animate-none" />
                      <span className="w-1 h-3.5 bg-amber-600 rounded-full animate-bounce motion-reduce:animate-none [animation-delay:0.15s]" />
                      <span className="w-1 h-2 bg-amber-600 rounded-full animate-bounce motion-reduce:animate-none [animation-delay:0.3s]" />
                    </span>
                  )}
                </div>
                <div className="font-bold text-xs sm:text-sm text-light-on-surface dark:text-dark-on-surface truncate mt-0.5">
                  {isEn ? currentPlayingStory.titleEn : currentPlayingStory.titleHi}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {/* Tanpura Drone Toggle */}
              <button
                type="button"
                onClick={handleToggleTanpura}
                className={`min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center transition-colors text-xs font-bold ${
                  isTanpuraDroneOn
                    ? 'bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
                    : 'text-light-on-surface-variant hover:bg-amber-100/50'
                } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60`}
                title={isEn ? 'Toggle Tanpura Drone' : 'तानपुरा पृष्ठभूमि (ॐ नाद) ऑन/ऑफ'}
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">music_note</span>
              </button>

              {/* Open Story Modal */}
              <button
                type="button"
                onClick={() => handleOpenStory(currentPlayingStory)}
                className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-amber-800 dark:text-amber-300 hover:bg-amber-100/60 dark:hover:bg-amber-950/40 transition-colors"
                title={isEn ? 'Open Reading Modal' : 'कथा पठन खोलें'}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">open_in_new</span>
              </button>

              {/* Stop & Close Player */}
              <button
                type="button"
                onClick={stopAllAudio}
                className="min-w-[44px] min-h-[44px] sm:min-w-0 sm:min-h-0 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
                title={isEn ? 'Stop and close player' : 'ऑडियो बंद करें'}
              >
                <span className="material-symbols-outlined text-[18px]" aria-hidden="true">close</span>
              </button>
            </div>
          </div>

          {/* Scrubber & Timeline */}
          <div className="flex items-center gap-2 text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
            <span className="tabular-nums font-mono">{formatAudioTime(audioCurrentTime)}</span>
            <input aria-label="Adjust slider in Vedic Katha Stories View"
              type="range"
              min={0}
              max={audioDuration || 180}
              value={audioCurrentTime}
              onChange={handleSeek}
              className="w-full accent-amber-600 h-6 sm:h-1.5 bg-transparent sm:bg-amber-200 dark:sm:bg-amber-900/60 rounded-lg cursor-pointer"
            />
            <span className="tabular-nums font-mono">{formatAudioTime(audioDuration || 180)}</span>
          </div>

          {audioErrorMessage && (
            <div className="text-[11px] text-rose-600 dark:text-rose-400 font-medium">
              {audioErrorMessage}
            </div>
          )}
        </aside>
      )}

      {/* Full-Screen Reading Modal / Drawer with Integrated Guided Narration Hub */}
      {isReaderModalOpen && activeStory && activeAstroPills && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? activeStory.titleEn : activeStory.titleHi}
          onClick={(e) => {
            if (e.target === e.currentTarget) setIsReaderModalOpen(false);
          }}
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-fade-in print:hidden"
        >
          <div className="bg-light-surface-container-lowest dark:bg-dark-surface-container max-w-3xl w-full max-h-[92dvh] rounded-2xl border border-amber-300/80 dark:border-amber-700/80 shadow-2xl flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between gap-3 p-4 border-b border-amber-200/70 dark:border-amber-800/70 bg-gradient-to-r from-amber-50 to-orange-50 dark:from-dark-surface-container dark:to-amber-950/40">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-800 dark:text-amber-300 flex-wrap">
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">auto_stories</span>
                  <span>{activeStory.deityHi}</span>
                  {activeStory.rulingPlanetHi && (
                    <>
                      <span>·</span>
                      <span>{isEn ? `Lord: ${activeStory.rulingPlanetEn}` : `स्वामी: ${activeStory.rulingPlanetHi}`}</span>
                    </>
                  )}
                  {activeStory.symbolHi && (
                    <>
                      <span>·</span>
                      <span>{isEn ? `Symbol: ${activeStory.symbolEn}` : `प्रतीक: ${activeStory.symbolHi}`}</span>
                    </>
                  )}
                </div>
                <h2 className="font-headline text-lg sm:text-xl font-bold text-light-on-surface dark:text-dark-on-surface truncate mt-0.5">
                  {isEn ? activeStory.titleEn : activeStory.titleHi}
                </h2>

                {/* Modal Pill Tags */}
                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 dark:bg-amber-400/15 text-amber-950 dark:text-amber-200 border border-amber-300/80 dark:border-amber-700/80">
                    <span className="material-symbols-outlined text-[12px] text-amber-600 dark:text-amber-400" aria-hidden="true">flare</span>
                    <span className="font-extrabold text-amber-800 dark:text-amber-300">{isEn ? 'Influence:' : 'नक्षत्र प्रभाव:'}</span>
                    <span>{isEn ? activeAstroPills.nakshatraInfluenceEn : activeAstroPills.nakshatraInfluenceHi}</span>
                  </span>

                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-500/15 dark:bg-indigo-400/15 text-indigo-950 dark:text-indigo-200 border border-indigo-300/80 dark:border-indigo-700/80">
                    <span className="material-symbols-outlined text-[12px] text-indigo-600 dark:text-indigo-400" aria-hidden="true">psychology</span>
                    <span className="font-extrabold text-indigo-800 dark:text-indigo-300">{isEn ? 'Hidden Meaning:' : 'गूढ़ ज्योतिष:'}</span>
                    <span>{isEn ? activeAstroPills.hiddenMeaningEn : activeAstroPills.hiddenMeaningHi}</span>
                  </span>
                </div>
              </div>

              {/* Reader Controls */}
              <div className="flex items-center gap-1.5 shrink-0 self-start">
                <button
                  type="button"
                  onClick={() =>
                    setReaderFontSize((prev) =>
                      prev === 'sm' ? 'md' : prev === 'md' ? 'lg' : 'sm'
                    )
                  }
                  className="min-h-[44px] sm:min-h-[36px] px-2.5 py-1.5 rounded-lg border border-amber-200 dark:border-amber-800 text-xs font-bold text-amber-900 dark:text-amber-200 hover:bg-amber-100/60 dark:hover:bg-amber-950/40 transition-colors"
                  title="अक्षर आकार बदलें"
                >
                  {readerFontSize === 'sm' ? 'A (छोटा)' : readerFontSize === 'md' ? 'A (मध्यम)' : 'A (बड़ा)'}
                </button>
                <button
                  type="button"
                  onClick={() => setIsReaderModalOpen(false)}
                  aria-label={isEn ? 'Close story reader' : 'कथा बंद करें'}
                  className="w-11 h-11 sm:w-9 sm:h-9 rounded-xl flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface hover:bg-amber-100/60 dark:hover:bg-dark-surface-container-high transition-colors"
                >
                  <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
                </button>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-4 sm:p-6 overflow-y-auto space-y-5 overscroll-contain">
              {/* Guided Audio Narration Control Hub inside Reader */}
              <div className="rounded-xl border border-amber-300/90 dark:border-amber-700/90 bg-gradient-to-r from-amber-500/15 via-orange-500/10 to-amber-500/15 p-3 sm:p-4 shadow-2xs flex flex-col gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleStartNarration(activeStory)}
                      className={`w-11 h-11 rounded-xl flex items-center justify-center text-white shadow-md transition-all shrink-0 ${
                        playingStoryId === activeStory.id && isAudioPlaying
                          ? 'bg-amber-700'
                          : 'bg-amber-600 hover:bg-amber-700'
                      } motion-reduce:transition-none`}
                      title={
                        playingStoryId === activeStory.id && isAudioPlaying
                          ? (isEn ? 'Pause Narration' : 'ऑडियो विराम दें')
                          : (isEn ? 'Play Guided Narration' : 'गाइडेड वाचन सुनें')
                      }
                    >
                      <span className="material-symbols-outlined text-[26px]" aria-hidden="true">
                        {playingStoryId === activeStory.id && isAudioLoading
                          ? 'sync'
                          : playingStoryId === activeStory.id && isAudioPlaying
                            ? 'pause'
                            : 'play_arrow'}
                      </span>
                    </button>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs sm:text-sm font-bold text-amber-950 dark:text-amber-100">
                          {isEn ? 'Guided Audio Narration' : 'कथा का गाइडेड ऑडियो वाचन'}
                        </span>
                        {playingStoryId === activeStory.id && isAudioPlaying && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-600 text-white shadow-2xs">
                            {isEn ? 'Playing' : 'वाचन जारी'}
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {isEn
                          ? 'Listen to divine narration with gentle 136.1Hz Om Tanpura resonance.'
                          : 'शांत तानपुरा व ॐ ध्वनि के साथ संपूर्ण कथा का आध्यात्मिक श्रवण करें।'}
                      </p>
                    </div>
                  </div>

                  {/* Narration Voice & Speed Selector */}
                  <div className="flex items-center gap-2 flex-wrap self-end sm:self-auto">
                    {/* Voice Select */}
                    <select aria-label="Select option"
                      value={narrationVoice}
                      onChange={(e) => setNarrationVoice(e.target.value as GeminiTtsVoiceId)}
                      className="min-h-[44px] sm:min-h-[32px] px-2.5 py-1 rounded-lg border border-amber-300 dark:border-amber-700 bg-white/90 dark:bg-dark-surface-container text-xs font-semibold text-amber-900 dark:text-amber-200"
                    >
                      {DEVOTIONAL_VOICE_OPTIONS.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.labelHi} ({v.id})
                        </option>
                      ))}
                    </select>

                    {/* Speed Controls */}
                    <div className="flex items-center border border-amber-300 dark:border-amber-700 rounded-lg overflow-hidden text-[10.5px] font-bold">
                      {[0.85, 1.0, 1.15].map((spd) => (
                        <button
                          key={spd}
                          type="button"
                          onClick={() => handleChangeSpeed(spd)}
                          className={`min-h-[44px] sm:min-h-[32px] px-2.5 py-1 transition-colors ${
                            playbackSpeed === spd
                              ? 'bg-amber-600 text-white'
                              : 'bg-white dark:bg-dark-surface-container text-amber-900 dark:text-amber-200 hover:bg-amber-100/60'
                          }`}
                        >
                          {spd}x
                        </button>
                      ))}
                    </div>

                    {/* Tanpura Drone Toggle */}
                    <button
                      type="button"
                      onClick={handleToggleTanpura}
                      className={`min-h-[44px] sm:min-h-[32px] px-3 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition-all ${
                        isTanpuraDroneOn
                          ? 'bg-amber-600 text-white shadow-2xs'
                          : 'border border-amber-300 dark:border-amber-700 bg-white dark:bg-dark-surface-container text-light-on-surface-variant'
                      } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 motion-reduce:transition-none`}
                      title={isEn ? 'Toggle background Tanpura drone' : 'तानपुरा पृष्ठभूमि ऑन/ऑफ'}
                    >
                      <span className="material-symbols-outlined text-[14px]" aria-hidden="true">music_note</span>
                      <span>{isEn ? 'Tanpura' : 'तानपुरा'}</span>
                    </button>
                  </div>
                </div>

                {/* Progress bar when active */}
                {playingStoryId === activeStory.id && (
                  <div className="flex items-center gap-2 pt-1 text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span className="tabular-nums font-mono">{formatAudioTime(audioCurrentTime)}</span>
                    <input aria-label="Adjust slider in Vedic Katha Stories View"
                      type="range"
                      min={0}
                      max={audioDuration || 180}
                      value={audioCurrentTime}
                      onChange={handleSeek}
                      className="w-full accent-amber-600 h-6 sm:h-1.5 bg-transparent sm:bg-amber-200 dark:sm:bg-amber-900/60 rounded-lg cursor-pointer"
                    />
                    <span className="tabular-nums font-mono">{formatAudioTime(audioDuration || 180)}</span>
                  </div>
                )}
              </div>

              {/* Story Narrative Paragraphs */}
              <div className="space-y-4">
                <div className="text-xs font-bold uppercase tracking-wider text-amber-900 dark:text-amber-300 flex items-center gap-1">
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">menu_book</span>
                  <span>{isEn ? 'Mythological Narrative' : 'पौराणिक आख्यान व कथा'}</span>
                </div>
                {activeStory.storyHi.map((para, i) => (
                  <p
                    key={i}
                    className={`font-serif text-light-on-surface dark:text-dark-on-surface ${fontSizeClass}`}
                  >
                    {para}
                  </p>
                ))}
              </div>

              {/* Esoteric Astrological Hidden Meaning */}
              <div className="rounded-xl border border-amber-300/80 dark:border-amber-700/80 bg-amber-50/70 dark:bg-amber-950/30 p-4 sm:p-5 flex flex-col gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-900 dark:text-amber-200 uppercase tracking-wider">
                  <span className="material-symbols-outlined text-amber-600 dark:text-amber-400 text-[18px]" aria-hidden="true">
                    psychology
                  </span>
                  <span>{isEn ? 'Astrological & Esoteric Meaning' : 'ज्योतिषीय एवं आध्यात्मिक गूढ़ रहस्य व प्रभाव'}</span>
                </div>
                <p className="text-xs sm:text-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {isEn ? activeStory.astrologicalMeaningEn : activeStory.astrologicalMeaningHi}
                </p>
              </div>

              {/* Practical Wisdom & Sadhana Takeaway */}
              <div className="rounded-xl border border-teal-200 dark:border-teal-800/80 bg-teal-50/60 dark:bg-teal-950/20 p-4 flex flex-col gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-teal-900 dark:text-teal-200 uppercase tracking-wider">
                  <span className="material-symbols-outlined text-teal-600 dark:text-teal-400 text-[18px]" aria-hidden="true">
                    lightbulb
                  </span>
                  <span>{isEn ? 'Life Application & Sadhana' : 'साधना व जीवन दर्शन (प्रेरणा)'}</span>
                </div>
                <p className="text-xs sm:text-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {isEn ? activeStory.practicalWisdomEn : activeStory.practicalWisdomHi}
                </p>
              </div>

              {/* Sacred Key Mantra */}
              {activeStory.keyMantraHi && (
                <div className="rounded-xl border border-orange-200 dark:border-orange-800 bg-orange-50/50 dark:bg-orange-950/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <span className="text-[11px] font-bold text-orange-900 dark:text-orange-200 uppercase tracking-wider block">
                      {isEn ? 'Sacred Chanting Mantra:' : 'सिद्ध मंत्र / ध्यान श्लोक:'}
                    </span>
                    <span className="font-serif text-sm font-semibold text-light-on-surface dark:text-dark-on-surface mt-1 block">
                      {activeStory.keyMantraHi}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopyMantra(activeStory.keyMantraHi!)}
                    className="shrink-0 px-3 py-1.5 rounded-lg border border-orange-300 dark:border-orange-700 bg-white dark:bg-dark-surface-container text-xs font-semibold text-orange-900 dark:text-orange-200 hover:bg-orange-100/70 dark:hover:bg-orange-950/40 inline-flex items-center gap-1.5 self-start sm:self-auto min-h-[44px] sm:min-h-[34px] transition-colors"
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                      {copiedMantra ? 'check' : 'content_copy'}
                    </span>
                    <span>{copiedMantra ? (isEn ? 'Copied' : 'कॉपी हुआ') : (isEn ? 'Copy Mantra' : 'मंत्र कॉपी करें')}</span>
                  </button>
                </div>
              )}
            </div>

            {/* Modal Footer with Next / Previous Katha Navigation */}
            <div className="p-3 sm:p-4 border-t border-amber-200/70 dark:border-amber-800/70 bg-amber-50/40 dark:bg-dark-surface-container flex items-center justify-between text-xs gap-2">
              <div className="flex items-center gap-1.5">
                {prevStory && (
                  <button
                    type="button"
                    onClick={() => {
                      stopAllAudio();
                      setActiveStory(prevStory);
                    }}
                    className="min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-dark-surface-container text-xs font-semibold hover:bg-amber-100/60 dark:hover:bg-amber-950/40 inline-flex items-center gap-1 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">arrow_back</span>
                    <span>{isEn ? 'Previous' : 'पिछली कथा'}</span>
                  </button>
                )}
                {nextStory && (
                  <button
                    type="button"
                    onClick={() => {
                      stopAllAudio();
                      setActiveStory(nextStory);
                    }}
                    className="min-h-[44px] sm:min-h-[36px] px-3 py-1.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-dark-surface-container text-xs font-semibold hover:bg-amber-100/60 dark:hover:bg-amber-950/40 inline-flex items-center gap-1 transition-colors"
                  >
                    <span>{isEn ? 'Next' : 'अगली कथा'}</span>
                    <span className="material-symbols-outlined text-[15px]" aria-hidden="true">arrow_forward</span>
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => setIsReaderModalOpen(false)}
                className="px-4 py-1.5 rounded-xl bg-amber-600 text-white font-semibold hover:bg-amber-700 transition-colors min-h-[44px] sm:min-h-[36px]"
              >
                {isEn ? 'Close' : 'बंद करें'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
