import React, { useEffect, useMemo, useRef, useState } from 'react';
import { PanchangData } from '../../lib/vedicPanchang';
import { AppLanguageMode } from '../../lib/i18n';
import { useUserProfile } from '../../context/UserProfileContext';
import {
  DEVOTIONAL_VOICE_OPTIONS,
  GeminiTtsVoiceId,
  fetchGeminiTtsAudioUrl,
  playDeviceSpeechFallback,
} from '../../lib/bhaktiAudioEngine';

const STORAGE_SANKALP_GOTRA_KEY = 'surya_panchang_sankalp_gotra_v1';

interface SankalpGeneratorPanelProps {
  panchang: PanchangData;
  languageMode: AppLanguageMode;
}

const SANKALP_PURPOSES = [
  {
    id: 'kalyan',
    labelHi: 'सामान्य कल्याण व शांति',
    labelEn: 'Daily Wellbeing & Peace',
    sanskritHi: 'मम सकल कुटुम्बस्य क्षेमस्थैर्य आयुःआरोग्य ऐश्वर्याभिवृद्ध्यर्थं',
  },
  {
    id: 'graha-shanti',
    labelHi: 'नवग्रह शांति व बाधा निवारण',
    labelEn: 'Planetary Peace & Harmony',
    sanskritHi: 'मम जन्मपत्रिकागत समस्त ग्रहदोष निवारणपूर्वक शुभफल प्राप्त्यर्थं',
  },
  {
    id: 'vidya-karya',
    labelHi: 'विद्या, विवेक व कार्यसिद्धि',
    labelEn: 'Clarity, Study & Career',
    sanskritHi: 'मम सद्बुद्धि, विद्या, एकाग्रता एवं सत्कार्ये निर्विघ्न सिद्ध्यर्थं',
  },
  {
    id: 'arogya',
    labelHi: 'उत्तम स्वास्थ्य व दीर्घायु',
    labelEn: 'Health & Vitality',
    sanskritHi: 'मम सपरिवारस्य शारीरिक-मानसिक आरोग्य, बल एवं दीर्घायुष्य प्राप्त्यर्थं',
  },
] as const;

const SANKALP_DEITIES = [
  { id: 'ganesh-ishta', labelHi: 'श्री गणेश एवं इष्टदेव', sanskritHi: 'श्री महागणपति सहित स्व-इष्टदेवता' },
  { id: 'shiva', labelHi: 'भगवान शिव', sanskritHi: 'श्री साम्बसदाशिव' },
  { id: 'vishnu', labelHi: 'भगवान श्रीहरि विष्णु', sanskritHi: 'श्री लक्ष्मीनारायण' },
  { id: 'devi', labelHi: 'माँ दुर्गा / जगदम्बा', sanskritHi: 'श्री भगवती जगदम्बा' },
  { id: 'hanuman', labelHi: 'श्री हनुमान जी', sanskritHi: 'श्री संकटमोचन हनुमत्' },
  { id: 'surya', labelHi: 'भगवान सूर्यदेव', sanskritHi: 'श्री सूर्यनारायण' },
] as const;

function loadStoredGotra(profileGotra?: string): string {
  if (profileGotra && profileGotra.trim()) return profileGotra.trim();
  try {
    return localStorage.getItem(STORAGE_SANKALP_GOTRA_KEY) || 'कश्यप';
  } catch {
    return 'कश्यप';
  }
}

export const SankalpGeneratorPanel: React.FC<SankalpGeneratorPanelProps> = ({
  panchang,
  languageMode,
}) => {
  const isEn = languageMode === 'en';
  const { profile } = useUserProfile();

  const [yajamanaName, setYajamanaName] = useState<string>(
    () => profile.name.trim() || 'साधक'
  );
  const [gotra, setGotra] = useState<string>(() => loadStoredGotra(profile.gotra));
  const [purposeId, setPurposeId] = useState<(typeof SANKALP_PURPOSES)[number]['id']>('kalyan');
  const [deityId, setDeityId] = useState<(typeof SANKALP_DEITIES)[number]['id']>('ganesh-ishta');
  const [voice, setVoice] = useState<GeminiTtsVoiceId>('Charon');
  const [copied, setCopied] = useState(false);

  // Audio playback state
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioError, setAudioError] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const cancelSpeechRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (profile.name.trim()) {
      setYajamanaName(profile.name.trim());
    }
  }, [profile.name]);

  useEffect(() => {
    if (profile.gotra?.trim()) setGotra(profile.gotra.trim());
  }, [profile.gotra]);

  useEffect(() => {
    try {
      if (gotra.trim()) {
        localStorage.setItem(STORAGE_SANKALP_GOTRA_KEY, gotra.trim());
      }
    } catch {
      // ignore
    }
  }, [gotra]);

  useEffect(() => {
    return () => {
      cancelSpeechRef.current?.();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  const tithiLimb = panchang.limbs.find((l) => l.key === 'tithi');
  const nakshatraLimb = panchang.limbs.find((l) => l.key === 'nakshatra');
  const yogaLimb = panchang.limbs.find((l) => l.key === 'yoga');
  const karanaLimb = panchang.limbs.find((l) => l.key === 'karana');

  const activePurpose =
    SANKALP_PURPOSES.find((p) => p.id === purposeId) ?? SANKALP_PURPOSES[0];
  const activeDeity =
    SANKALP_DEITIES.find((d) => d.id === deityId) ?? SANKALP_DEITIES[0];

  const sankalpText = useMemo(() => {
    const cleanName = yajamanaName.trim() || 'साधक';
    const cleanGotra = gotra.trim() || 'कश्यप';
    const tithiStr = tithiLimb?.nameHi || 'शुभ तिथि';
    const nakshatraStr = nakshatraLimb?.nameHi || 'शुभ नक्षत्र';
    const yogaStr = yogaLimb?.nameHi || 'शुभ योग';
    const karanaStr = karanaLimb?.nameHi || 'शुभ करण';

    return `ॐ विष्णुर्विष्णुर्विष्णुः श्रीमद्भगवतो महापुरुषस्य विष्णोराज्ञया प्रवर्तमानस्य अद्य ब्रह्मणोऽह्नि द्वितीयपरार्धे श्रीश्वेतवाराहकल्पे वैवस्वतमन्वन्तरे अष्टाविंशतितमे कलियुगे कलिप्रथमचरणे जम्बूद्वीपे भारतवर्षे आर्यावर्तैकदेशान्तर्गते ${panchang.city.nameHi} नगरे, विक्रम संवत् ${panchang.vikramSamvat}, ${panchang.ayanaHi}, ${panchang.rituHi}, ${panchang.purnimantaMonthHi} मासे, ${panchang.pakshaHi}, ${tithiStr} तिथौ, ${panchang.weekdayHi} वासरे, ${nakshatraStr} नक्षत्रे, ${yogaStr} योगे, ${karanaStr} करणे, ${panchang.chandraRashiHi} राशिस्थिते चन्द्रे, ${cleanGotra} गोत्रोत्पन्नः ${cleanName} अहं ${activePurpose.sanskritHi} ${activeDeity.sanskritHi} प्रीत्यर्थं यथामति यथोपलब्धोपचारैः पूजनं / जप-पाठं करिष्ये ॥`;
  }, [
    yajamanaName,
    gotra,
    panchang,
    tithiLimb,
    nakshatraLimb,
    yogaLimb,
    karanaLimb,
    activePurpose,
    activeDeity,
  ]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(sankalpText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleToggleRecite = async () => {
    if (audioPlaying) {
      cancelSpeechRef.current?.();
      cancelSpeechRef.current = null;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (audioRef.current) {
        audioRef.current.pause();
      }
      setAudioPlaying(false);
      return;
    }

    setAudioError(null);
    setAudioLoading(true);
    try {
      const { objectUrl } = await fetchGeminiTtsAudioUrl({
        scriptHi: sankalpText,
        voiceName: voice,
        mode: 'sankalp',
      });
      if (audioRef.current) {
        audioRef.current.pause();
      }
      const el = new Audio(objectUrl);
      el.onended = () => setAudioPlaying(false);
      el.onerror = () => {
        setAudioPlaying(false);
        setAudioError(
          isEn
            ? 'Unable to play Sankalp audio.'
            : 'संकल्प ऑडियो चलाने में त्रुटि आई।'
        );
      };
      audioRef.current = el;
      await el.play();
      setAudioPlaying(true);
    } catch {
      // Fallback seamlessly to device speech synthesis
      const cancel = playDeviceSpeechFallback({
        text: sankalpText,
        lang: 'hi-IN',
        onStart: () => {
          setAudioPlaying(true);
          setAudioError(null);
        },
        onEnd: () => {
          setAudioPlaying(false);
          cancelSpeechRef.current = null;
        },
        onError: () => {
          setAudioPlaying(false);
          setAudioError(
            isEn
              ? 'Audio recitation unavailable offline.'
              : 'ऑडियो पाठ अभी उपलब्ध नहीं है।'
          );
        },
      });

      if (cancel) {
        cancelSpeechRef.current = cancel;
        setAudioPlaying(true);
      } else {
        setAudioError(
          isEn
            ? 'Audio recitation unavailable offline.'
            : 'ऑडियो पाठ अभी उपलब्ध नहीं है।'
        );
      }
    } finally {
      setAudioLoading(false);
    }
  };

  return (
    <article className="rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-5 flex flex-col gap-4">
      <header className="flex items-start justify-between gap-2">
        <div>
          <h2 className="font-title text-base font-semibold text-light-on-surface dark:text-dark-on-surface">
            {isEn ? 'Live-Panchang Sankalp Generator' : 'लाइव पंचांग संकल्प जनरेटर'}
          </h2>
          <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant mt-0.5">
            {panchang.city.nameHi} · {panchang.purnimantaMonthHi} {panchang.pakshaHi} · {tithiLimb?.nameHi}
          </p>
        </div>
        <span className="material-symbols-outlined text-light-secondary dark:text-dark-secondary" aria-hidden="true">
          auto_fix_high
        </span>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn ? 'Yajamana Name' : 'यजमान / साधक नाम'}
          </span>
          <input aria-label="Enter name"
            type="text"
            value={yajamanaName}
            onChange={(e) => setYajamanaName(e.target.value)}
            className="min-h-[38px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-3 text-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn ? 'Gotra (Lineage)' : 'गोत्र (Gotra)'}
          </span>
          <input aria-label="कश्यप / भारद्वाज"
            type="text"
            value={gotra}
            onChange={(e) => setGotra(e.target.value)}
            placeholder="कश्यप / भारद्वाज"
            className="min-h-[38px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-3 text-sm text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary dark:focus:border-dark-primary"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn ? 'Presiding Deity' : 'आराध्य देव'}
          </span>
          <select aria-label="Select option"
            value={deityId}
            onChange={(e) =>
              setDeityId(e.target.value as (typeof SANKALP_DEITIES)[number]['id'])
            }
            className="min-h-[38px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-2.5 text-xs text-light-on-surface dark:text-dark-on-surface"
          >
            {SANKALP_DEITIES.map((d) => (
              <option key={d.id} value={d.id}>
                {d.labelHi}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-medium text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn ? 'Sankalp Intention' : 'संकल्प उद्देश्य'}
          </span>
          <select aria-label="Select option"
            value={purposeId}
            onChange={(e) =>
              setPurposeId(e.target.value as (typeof SANKALP_PURPOSES)[number]['id'])
            }
            className="min-h-[38px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-2.5 text-xs text-light-on-surface dark:text-dark-on-surface"
          >
            {SANKALP_PURPOSES.map((p) => (
              <option key={p.id} value={p.id}>
                {isEn ? p.labelEn : p.labelHi}
              </option>
            ))}
          </select>
        </label>
      </div>

      {/* Live Sanskrit Sankalp Text */}
      <div className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container p-4">
        <p className="text-sm leading-relaxed text-light-on-surface dark:text-dark-on-surface">
          {sankalpText}
        </p>
      </div>

      {audioError && (
        <p className="text-xs text-light-error dark:text-dark-error">{audioError}</p>
      )}

      <footer className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleToggleRecite}
            disabled={audioLoading}
            className="inline-flex items-center gap-1.5 px-3.5 min-h-[38px] rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary hover:bg-light-primary-container dark:hover:bg-dark-primary-container disabled:opacity-50 text-xs font-semibold whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              {audioLoading ? 'hourglass_top' : audioPlaying ? 'pause' : 'volume_up'}
            </span>
            <span>
              {audioLoading
                ? isEn
                  ? 'Preparing...'
                  : 'स्वर तैयार...'
                : audioPlaying
                  ? isEn
                    ? 'Pause'
                    : 'रोकें'
                  : isEn
                    ? 'Recite Sankalp'
                    : 'संकल्प सुनें'}
            </span>
          </button>

          <select
            aria-label={isEn ? 'Recitation Voice' : 'पाठ स्वर'}
            value={voice}
            onChange={(e) => setVoice(e.target.value as GeminiTtsVoiceId)}
            className="min-h-[38px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container px-2 text-xs text-light-on-surface dark:text-dark-on-surface"
          >
            {DEVOTIONAL_VOICE_OPTIONS.map((v) => (
              <option key={v.id} value={v.id}>
                {v.labelHi}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 px-3 min-h-[38px] rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container text-xs font-medium text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container dark:hover:bg-dark-surface-container transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            {copied ? 'check' : 'content_copy'}
          </span>
          <span>{copied ? (isEn ? 'Copied' : 'कॉपी हुआ') : isEn ? 'Copy' : 'कॉपी करें'}</span>
        </button>
      </footer>
    </article>
  );
};
