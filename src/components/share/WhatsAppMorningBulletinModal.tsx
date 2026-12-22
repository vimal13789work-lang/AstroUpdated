import { plainPanchangDay, plainShareLines } from '../../lib/plainReading';
import React, { useEffect, useMemo, useState } from 'react';
import { PanchangData, formatTimeShortHi } from '../../lib/vedicPanchang';
import { AppLanguageMode } from '../../lib/i18n';

interface WhatsAppMorningBulletinModalProps {
  isOpen: boolean;
  onClose: () => void;
  panchang: PanchangData;
  languageMode: AppLanguageMode;
}

export interface BulletinBuildOptions {
  languageMode?: AppLanguageMode;
  format?: 'full' | 'compact';
}

const SUBHASHITAS: { shloka: string; meaningHi: string; meaningEn: string }[] = [
  {
    shloka: 'उद्यमेन हि सिध्यन्ति कार्याणि न मनोरथैः। न हि सुप्तस्य सिंहस्य प्रविशन्ति मुखे मृगाः॥',
    meaningHi: 'परिश्रम करने से ही कार्य सिद्ध होते हैं, केवल इच्छा करने से नहीं।',
    meaningEn: 'Actions bear fruit through diligent effort, not through mere wishes.',
  },
  {
    shloka: 'विद्या ददाति विनयं विनयाद् याति पात्रताम्। पात्रत्वाद्धनमाप्नोति धनाद्धर्मं ततः सुखम्॥',
    meaningHi: 'विद्या से विनम्रता आती है, विनम्रता से योग्यता और योग्यता से धर्म व सुख की प्राप्ति होती है।',
    meaningEn: 'Knowledge bestows humility, humility brings worthiness, and righteousness brings true peace.',
  },
  {
    shloka: 'आलस्यं हि मनुष्याणां शरीरस्थो महान् रिपुः। नास्त्युद्यमसमो बन्धुः कृत्वा यं नावसीदति॥',
    meaningHi: 'आलस्य मनुष्य के शरीर में स्थित सबसे बड़ा शत्रु है, और परिश्रम सबसे सच्चा मित्र।',
    meaningEn: 'Sloth is the greatest inner obstacle; honest labor is the steadfast companion.',
  },
  {
    shloka: 'सत्यं ब्रूयात् प्रियं ब्रूयात् न ब्रूयात् सत्यमप्रियम्। प्रियं च नानृतं ब्रूयात् एष धर्मः सनातनः॥',
    meaningHi: 'सत्य बोलें और प्रिय बोलें; अप्रिय सत्य व मीठा असत्य न बोलें — यही सनातन धर्म है।',
    meaningEn: 'Speak the truth, speak with grace; this is the enduring spiritual harmony.',
  },
  {
    shloka: 'सर्वे भवन्तु सुखिनः सर्वे सन्तु निरामयाः। सर्वे भद्राणि पश्यन्तु मा कश्चिद्दुःखभाग्भवेत्॥',
    meaningHi: 'सभी सुखी हों, सभी निरोगी हों, सभी का कल्याण हो और कोई भी दुःखी न हो।',
    meaningEn: 'May all beings be at peace, healthy, and free from suffering.',
  },
  {
    shloka: 'कर्मण्येवाधिकारस्ते मा फलेषु कदाचन। मा कर्मफलहेतुर्भूर्मा ते सङ्गोऽस्त्वकर्मणि॥',
    meaningHi: 'कर्म करने में ही तुम्हारा अधिकार है, फल में कभी नहीं। निष्काम भाव से श्रेष्ठ कर्म करें।',
    meaningEn: 'Your right is to righteous action alone, not to clinging to the outcomes.',
  },
  {
    shloka: 'शान्ताकारं भुजगशयनं पद्मनाभं सुरेशं विश्वाधारं गगनसदृशं मेघवर्णं शुभाङ्गम्॥',
    meaningHi: 'शांत स्वरूप, समस्त सृष्टि के आधार व मंगलकारी परमेश्वर को नमन।',
    meaningEn: 'Salutations to the supreme consciousness that sustains and harmonizes the cosmos.',
  },
];

export function buildWhatsAppBulletinText(
  panchang: PanchangData,
  optionsOrOffset: number | BulletinBuildOptions = 0
): string {
  const opts: BulletinBuildOptions =
    typeof optionsOrOffset === 'number' ? {} : optionsOrOffset;
  const isEn = opts.languageMode === 'en';
  const format = opts.format ?? 'full';

  const tithiLimb = panchang.limbs.find((l) => l.key === 'tithi');
  const nakshatraLimb = panchang.limbs.find((l) => l.key === 'nakshatra');
  const yogaLimb = panchang.limbs.find((l) => l.key === 'yoga');
  const abhijit = panchang.shubhMuhurats.find((w) => w.id === 'abhijit');
  const rahuKaal = panchang.ashubhKaals.find((w) => w.id === 'rahu-kaal');

  const quoteIdx = (panchang.weekdayIndex + panchang.date.getDate()) % SUBHASHITAS.length;
  const quote = SUBHASHITAS[quoteIdx];

  const sunriseStr = formatTimeShortHi(panchang.sunriseMinutes);
  const sunsetStr = formatTimeShortHi(panchang.sunsetMinutes);
  const abhijitStr = abhijit
    ? `${formatTimeShortHi(abhijit.startMinutes)} - ${formatTimeShortHi(abhijit.endMinutes)}`
    : isEn
      ? 'Not today'
      : 'आज नहीं';
  const rahuStr = rahuKaal
    ? `${formatTimeShortHi(rahuKaal.startMinutes)} - ${formatTimeShortHi(rahuKaal.endMinutes)}`
    : '—';

  if (isEn) {
    const enDate = panchang.date.toLocaleDateString('en-IN', {
      weekday: 'long',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });

    const cityEn = panchang.city.nameEn || panchang.city.nameHi;

    if (format === 'compact') {
      return [
        `🌅 *Daily Panchang · ${enDate}*`,
        `📍 *Location:* ${cityEn}`,
        `✨ *Tithi / Nakshatra:* ${tithiLimb?.nameHi ?? ''} (${panchang.pakshaHi}) · ${nakshatraLimb?.nameHi ?? ''}`,
        `☀️ *Sun:* ${sunriseStr} – ${sunsetStr}`,
        `⏱️ *Abhijit:* ${abhijitStr} · *Rahu Kaal:* ${rahuStr}`,
        ...plainShareLines(plainPanchangDay(panchang), true),
        '',
        '🙏 _Have a blessed & mindful day — Surya Panchang_',
      ].join('\n');
    }

    return [
      '🌅 *Om Suryaya Namah · Daily Morning Panchang* 🌅',
      '━━━━━━━━━━━━━━━━━━━━',
      `🗓️ *Date:* ${enDate} (Vikram Samvat ${panchang.vikramSamvat})`,
      `📍 *Location:* ${cityEn} (${panchang.city.stateHi})`,
      `✨ *Tithi:* ${tithiLimb?.nameHi ?? ''} (${panchang.pakshaHi} Paksha)`,
      `🌟 *Nakshatra:* ${nakshatraLimb?.nameHi ?? ''}`,
      `🧘 *Yoga:* ${yogaLimb?.nameHi ?? ''}`,
      '',
      '☀️ *Solar Timings:*',
      `   • Sunrise: ${sunriseStr}`,
      `   • Sunset: ${sunsetStr}`,
      '',
      '⏱️ *Key Muhurat Windows:*',
      `   • Abhijit Muhurat: ${abhijitStr}${abhijit ? ' (Auspicious)' : ''}`,
      `   • Rahu Kaal: ${rahuStr} (Avoid new ventures)`,
      `   • Disha Shool: ${panchang.dishaShoolHi} (${panchang.dishaShoolRemedyHi})`,
      '',
      ...plainShareLines(plainPanchangDay(panchang), true),
      '',
      '📜 *Daily Subhashita:*',
      `"${quote.shloka}"`,
      `Meaning: ${quote.meaningEn}`,
      '',
      '🙏 *Wishing you clarity, peace, and steady progress!*',
      '✨ _Surya Panchang_',
      '━━━━━━━━━━━━━━━━━━━━',
    ].join('\n');
  }

  if (format === 'compact') {
    return [
      `🌅 *दैनिक पंचांग · ${panchang.dateStrHi} (${panchang.weekdayHi})*`,
      `📍 *स्थान:* ${panchang.city.nameHi}`,
      `✨ *तिथि / नक्षत्र:* ${tithiLimb?.nameHi ?? ''} (${panchang.pakshaHi}) · ${nakshatraLimb?.nameHi ?? ''}`,
      `☀️ *सूर्योदय / सूर्यास्त:* ${sunriseStr} – ${sunsetStr}`,
      `⏱️ *अभिजीत:* ${abhijitStr} · *राहुकाल:* ${rahuStr}`,
      ...plainShareLines(plainPanchangDay(panchang), false),
      '',
      '🙏 _आपका दिन मंगलमय रहे — सूर्य पंचांग_',
    ].join('\n');
  }

  return [
    '🌅 *ॐ सूर्याय नमः · दैनिक पंचांग सुप्रभात संदेश* 🌅',
    '━━━━━━━━━━━━━━━━━━━━',
    `🗓️ *दिनांक:* ${panchang.dateStrHi} (${panchang.weekdayHi})`,
    `📍 *स्थान:* ${panchang.city.nameHi} (${panchang.city.stateHi})`,
    `✨ *तिथि:* ${tithiLimb?.nameHi ?? ''} (${panchang.pakshaHi} पक्ष)`,
    `🌟 *नक्षत्र:* ${nakshatraLimb?.nameHi ?? ''}`,
    `🧘 *योग:* ${yogaLimb?.nameHi ?? ''}`,
    '',
    '☀️ *सूर्य-समय:*',
    `   • सूर्योदय: ${sunriseStr}`,
    `   • सूर्यास्त: ${sunsetStr}`,
    '',
    '⏱️ *महत्वपूर्ण मुहूर्त:*',
    `   • अभिजीत मुहूर्त: ${abhijitStr}${abhijit ? ' (अति-शुभ)' : ''}`,
    `   • राहुकाल: ${rahuStr}${rahuKaal ? ' (टालें)' : ''}`,
    `   • दिशा शूल: ${panchang.dishaShoolHi} दिशा (उपाय: ${panchang.dishaShoolRemedyHi})`,
    '',
    ...plainShareLines(plainPanchangDay(panchang), false),
    '',
    '📜 *आज का सुभाषित:*',
    `"${quote.shloka}"`,
    `अर्थ: ${quote.meaningHi}`,
    '',
    '🙏 *आपका दिन मंगलमय, सफल व ऊर्जावान रहे!*',
    '✨ _सूर्य पंचांग_',
    '━━━━━━━━━━━━━━━━━━━━',
  ].join('\n');
}

export const WhatsAppMorningBulletinModal: React.FC<WhatsAppMorningBulletinModalProps> = ({
  isOpen,
  onClose,
  panchang,
  languageMode,
}) => {
  const isEn = languageMode === 'en';
  const [copied, setCopied] = useState(false);
  const [messageLang, setMessageLang] = useState<'hi' | 'en'>(isEn ? 'en' : 'hi');
  const [format, setFormat] = useState<'full' | 'compact'>('full');

  useEffect(() => {
    setMessageLang(isEn ? 'en' : 'hi');
  }, [isEn, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const bulletinText = useMemo(() => {
    return buildWhatsAppBulletinText(panchang, {
      languageMode: messageLang,
      format,
    });
  }, [panchang, messageLang, format]);

  if (!isOpen) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(bulletinText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleSystemShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title:
            messageLang === 'en'
              ? `Daily Panchang Bulletin · ${panchang.city.nameEn}`
              : `दैनिक पंचांग सुप्रभात · ${panchang.dateStrHi}`,
          text: bulletinText,
        });
      } catch {
        // User cancelled
      }
    }
  };

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const whatsappHref = `https://api.whatsapp.com/send?text=${encodeURIComponent(bulletinText)}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Daily Morning Bulletin' : 'दैनिक पंचांग सुप्रभात संदेश'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-sm animate-fade-in print:hidden"
    >
      <div className="relative w-full max-w-lg rounded-2xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low shadow-2xl p-4 sm:p-5 md:p-6 flex flex-col gap-3.5 max-h-[90dvh]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-3 gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[22px]" aria-hidden="true">send_and_archive</span>
            </span>
            <div className="min-w-0">
              <h3 className="font-headline font-bold text-base md:text-lg text-light-on-surface dark:text-dark-on-surface truncate">
                {isEn ? 'Daily Morning Bulletin' : 'दैनिक पंचांग सुप्रभात संदेश'}
              </h3>
              <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                {isEn
                  ? 'Ready-to-share formatted message for family & group chats'
                  : 'परिवार व मित्रों के WhatsApp समूहों में भेजने हेतु सुंदर प्रारूप'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close bulletin' : 'बंद करें'}
            className="w-9 h-9 rounded-full hover:bg-light-surface-container dark:hover:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant flex items-center justify-center shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary transition-colors"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">close</span>
          </button>
        </div>

        {/* Format & Message Language Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="group"
            aria-label={isEn ? 'Bulletin Length' : 'संदेश प्रारूप'}
            className="inline-flex items-center p-0.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/70 dark:border-dark-outline-variant/70"
          >
            <button
              type="button"
              aria-pressed={format === 'full'}
              onClick={() => setFormat('full')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                format === 'full'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              {isEn ? 'Full + Subhashita' : 'संपूर्ण + सुभाषित'}
            </button>
            <button
              type="button"
              aria-pressed={format === 'compact'}
              onClick={() => setFormat('compact')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                format === 'compact'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              {isEn ? 'Quick Brief' : 'संक्षिप्त सार'}
            </button>
          </div>

          <div
            role="group"
            aria-label={isEn ? 'Message Language' : 'संदेश भाषा'}
            className="inline-flex items-center p-0.5 rounded-lg bg-light-surface-container-low dark:bg-dark-surface-container border border-light-outline-variant/70 dark:border-dark-outline-variant/70"
          >
            <button
              type="button"
              aria-pressed={messageLang === 'hi'}
              onClick={() => setMessageLang('hi')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                messageLang === 'hi'
                  ? 'bg-emerald-600 text-white'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              हिन्दी
            </button>
            <button
              type="button"
              aria-pressed={messageLang === 'en'}
              onClick={() => setMessageLang('en')}
              className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                messageLang === 'en'
                  ? 'bg-emerald-600 text-white'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
              }`}
            >
              English
            </button>
          </div>
        </div>

        {/* Text Preview Box */}
        <div className="relative flex-1 overflow-y-auto overscroll-contain rounded-xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low dark:bg-dark-surface-container p-3.5 sm:p-4 font-mono tabular-nums text-xs leading-relaxed whitespace-pre-wrap select-all text-light-on-surface dark:text-dark-on-surface">
          {bulletinText}
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
          <button
            type="button"
            onClick={handleCopy}
            className={`px-4 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
              copied
                ? 'bg-emerald-600 text-white'
                : 'bg-light-surface-container dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
            } focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60`}
          >
            <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
              {copied ? 'check' : 'content_copy'}
            </span>
            <span>
              {copied
                ? isEn
                  ? 'Copied!'
                  : 'कॉपी हो गया!'
                : isEn
                  ? 'Copy Text'
                  : 'टेक्स्ट कॉपी करें'}
            </span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {canNativeShare && (
              <button
                type="button"
                onClick={handleSystemShare}
                className="px-3.5 py-2.5 rounded-xl text-xs font-semibold border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface dark:text-dark-on-surface hover:border-light-primary flex items-center gap-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
              >
                <span className="material-symbols-outlined text-[16px]" aria-hidden="true">share</span>
                <span>{isEn ? 'Share' : 'शेयर'}</span>
              </button>
            )}

            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#25D366] hover:bg-[#20ba59] text-white flex items-center gap-2 shadow-md transition-all active:scale-95 whitespace-nowrap motion-reduce:transition-none"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
                <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2m.01 1.67c2.2 0 4.26.86 5.82 2.42a8.23 8.23 0 0 1 2.41 5.82c0 4.54-3.7 8.24-8.24 8.24-1.48 0-2.93-.4-4.2-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24m4.52 11.64c-.25-.13-1.47-.72-1.7-.81-.23-.08-.39-.13-.56.13-.17.25-.64.81-.79.97-.14.17-.29.19-.54.06-.25-.13-1.05-.39-2-1.23-.74-.66-1.24-1.47-1.39-1.72-.14-.25-.02-.39.11-.51.11-.11.25-.29.37-.43.13-.15.17-.25.25-.42.08-.17.04-.32-.02-.45-.06-.13-.56-1.35-.77-1.85-.2-.49-.41-.42-.56-.43h-.48c-.17 0-.44.06-.67.31-.23.25-.88.86-.88 2.1s.9 2.43 1.02 2.6c.13.17 1.77 2.7 4.29 3.78.6.26 1.07.41 1.43.53.6.19 1.15.16 1.58.1.48-.07 1.47-.6 1.68-1.18.2-.59.2-1.09.14-1.19-.05-.1-.21-.17-.46-.3" />
              </svg>
              <span>{isEn ? 'Send on WhatsApp' : 'WhatsApp पर भेजें'}</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
