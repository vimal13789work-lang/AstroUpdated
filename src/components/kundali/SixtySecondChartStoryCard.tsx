import React, { useMemo, useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import {
  buildLifeTopicExplorer,
  buildMasterAstrologerConsultation,
  buildSixtySecondStorySlides,
  type ChartStorySlide,
} from '../../lib/engagementInsightsEngine';
import { AcharyaAudioButton } from '../common/AcharyaAudioButton';

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
): number {
  const words = text.split(/\s+/);
  let line = '';
  let lineCount = 0;
  let curY = y;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, curY);
      curY += lineHeight;
      lineCount += 1;
      line = words[i];
      if (lineCount >= maxLines - 1) {
        // Fit remaining truncated cleanly
        let tail = words.slice(i).join(' ');
        while (ctx.measureText(`${tail}…`).width > maxWidth && tail.length > 8) {
          tail = tail.slice(0, -1);
        }
        ctx.fillText(tail.length < words.slice(i).join(' ').length ? `${tail}…` : tail, x, curY);
        return curY + lineHeight;
      }
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, curY);
    curY += lineHeight;
  }
  return curY;
}

function downloadStorySlidePng(params: {
  slide: ChartStorySlide;
  userName: string;
  lagnaLabel: string;
  isEn: boolean;
}) {
  const { slide, userName, lagnaLabel, isEn } = params;
  const width = 1080;
  const height = 720;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Editorial warm ivory parchment background (Swarna Patra)
  ctx.fillStyle = '#FBF8F1';
  ctx.fillRect(0, 0, width, height);

  // Subtle hairline outer frame
  ctx.strokeStyle = '#D7CBB5';
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, width - 72, height - 72);

  // Accent top bar hairline
  ctx.fillStyle = slide.tone === 'malefic' ? '#9B2C2C' : slide.tone === 'benefic' ? '#1F6B50' : '#9C4221';
  ctx.fillRect(36, 36, width - 72, 6);

  // Header metadata
  ctx.fillStyle = '#736552';
  ctx.font = '600 22px sans-serif';
  ctx.fillText(
    `${userName || (isEn ? 'Personal Chart' : 'व्यक्तिगत कुंडली')}  ·  ${lagnaLabel}`,
    76,
    102
  );

  ctx.fillStyle = '#9C4221';
  ctx.font = '600 20px monospace';
  ctx.fillText(isEn ? slide.kickerEn : slide.kickerHi, 76, 152);

  // Main Headline
  ctx.fillStyle = '#1E1A15';
  ctx.font = '700 40px Georgia, serif';
  const afterTitleY = wrapCanvasText(
    ctx,
    isEn ? slide.titleEn : slide.titleHi,
    76,
    210,
    width - 152,
    50,
    2
  );

  // Divider line
  ctx.strokeStyle = '#E4D9C5';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(76, afterTitleY + 12);
  ctx.lineTo(width - 76, afterTitleY + 12);
  ctx.stroke();

  // Body prose
  ctx.fillStyle = '#332C24';
  ctx.font = '400 26px sans-serif';
  const afterBodyY = wrapCanvasText(
    ctx,
    isEn ? slide.bodyEn : slide.bodyHi,
    76,
    afterTitleY + 58,
    width - 152,
    38,
    5
  );

  // Bottom Takeaway surface
  const boxY = Math.max(afterBodyY + 26, 490);
  ctx.fillStyle = '#F3ECDD';
  ctx.fillRect(76, boxY, width - 152, 128);
  ctx.strokeStyle = '#DDD1BA';
  ctx.lineWidth = 1;
  ctx.strokeRect(76, boxY, width - 152, 128);

  ctx.fillStyle = '#1F6B50';
  ctx.font = '600 18px sans-serif';
  ctx.fillText(
    isEn ? 'KEY TAKEAWAY' : 'मुख्य जीवन-सूत्र',
    100,
    boxY + 34
  );

  ctx.fillStyle = '#1E1A15';
  ctx.font = '500 23px sans-serif';
  wrapCanvasText(
    ctx,
    isEn ? slide.takeawayEn : slide.takeawayHi,
    100,
    boxY + 68,
    width - 200,
    32,
    2
  );

  // Footer step indicator
  ctx.fillStyle = '#736552';
  ctx.font = '500 18px monospace';
  ctx.fillText(
    `${isEn ? 'My Chart in 60 Seconds' : '६० सेकंड में मेरी कुंडली'}  ·  ${slide.stepNumber} / 5`,
    76,
    height - 54
  );

  const link = document.createElement('a');
  link.download = `kundali-insight-${slide.stepNumber}-${slide.id}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
}

export const SixtySecondChartStoryCard: React.FC = () => {
  const { languageMode } = useAppSettings();
  const {
    kundali,
    transitKundali,
    doshReport,
    yogasReport,
    ashtakavargaReport,
    dasha,
  } = useUserProfile();
  const isEn = languageMode === 'en';

  const [stepIdx, setStepIdx] = useState<number>(0);
  const [copied, setCopied] = useState(false);

  const slides = useMemo(() => {
    const consultation = buildMasterAstrologerConsultation({
      kundali,
      transitKundali,
      doshReport,
      yogasReport,
      ashtakavargaReport,
      dasha,
    });
    const topics = buildLifeTopicExplorer({
      kundali,
      doshReport,
      yogasReport,
      ashtakavargaReport,
      dasha,
    });
    return buildSixtySecondStorySlides({ kundali, consultation, topics, dasha });
  }, [kundali, transitKundali, doshReport, yogasReport, ashtakavargaReport, dasha]);

  const current = slides[stepIdx] ?? slides[0];

  const audioNarrationText = isEn
    ? `${current.kickerEn}. ${current.titleEn}. ${current.bodyEn}. Key takeaway: ${current.takeawayEn}`
    : `${current.kickerHi}। ${current.titleHi}। ${current.bodyHi}। मुख्य जीवन सूत्र: ${current.takeawayHi}`;

  const handleCopySlide = async () => {
    const shareText = isEn
      ? `${current.kickerEn} — ${current.titleEn}\n${current.bodyEn}\nTakeaway: ${current.takeawayEn}`
      : `${current.kickerHi} — ${current.titleHi}\n${current.bodyHi}\nमुख्य सूत्र: ${current.takeawayHi}`;
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleExportPng = () => {
    downloadStorySlidePng({
      slide: current,
      userName: kundali.name,
      lagnaLabel: isEn
        ? `${kundali.avakahada.lagnaRashiHi} Lagna · ${kundali.avakahada.janmaNakshatraHi}`
        : `${kundali.avakahada.lagnaRashiHi} लग्न · ${kundali.avakahada.janmaNakshatraHi}`,
      isEn,
    });
  };

  return (
    <section
      aria-label={isEn ? 'My Chart in 60 Seconds' : '६० सेकंड में मेरी कुंडली'}
      className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md"
    >
      {/* Top Bar: Kicker + Progress + Audio & Export */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
        <div className="flex flex-col gap-0.5">
          <div className="flex items-center gap-2 text-label-sm">
            <span className="font-body uppercase tracking-wider text-light-secondary dark:text-dark-secondary">
              {isEn ? 'My Chart in 60 Seconds' : '६० सेकंड में अपनी कुंडली समझें'}
            </span>
            <span className="text-light-outline-variant dark:text-dark-outline-variant" aria-hidden="true">
              ·
            </span>
            <span className="font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {current.stepNumber} / {slides.length}
            </span>
          </div>
          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface text-balance">
            {isEn ? current.titleEn : current.titleHi}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-xs shrink-0">
          <AcharyaAudioButton
            text={audioNarrationText}
            lang={isEn ? 'en' : 'hi'}
            labelEn="Listen"
            labelHi="सुनें"
            compact
          />
          <button
            type="button"
            onClick={handleCopySlide}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-label-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
          >
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              {copied ? 'check' : 'content_copy'}
            </span>
            <span>{copied ? (isEn ? 'Copied' : 'कॉपी') : isEn ? 'Copy' : 'कॉपी'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportPng}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-light-primary/40 dark:border-dark-primary/40 text-label-sm text-light-primary dark:text-dark-primary hover:bg-light-primary/10 dark:hover:bg-dark-primary/15 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
          >
            <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
              download
            </span>
            <span>{isEn ? 'Save Card PNG' : 'कार्ड सेव (PNG)'}</span>
          </button>
        </div>
      </header>

      {/* 5-Step Story Navigation Strip */}
      <div className="grid grid-cols-5 gap-1.5" role="tablist" aria-label="60 second chart steps">
        {slides.map((s, idx) => {
          const isCurrent = idx === stepIdx;
          const isPast = idx < stepIdx;
          return (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={isCurrent}
              onClick={() => setStepIdx(idx)}
              className="group flex flex-col gap-1 text-left focus-visible:outline-2 focus-visible:outline-light-primary dark:focus-visible:outline-dark-primary rounded"
            >
              <span
                className={`h-1.5 w-full rounded-full transition-colors ${
                  isCurrent
                    ? 'bg-light-primary dark:bg-dark-primary'
                    : isPast
                      ? 'bg-light-primary/45 dark:bg-dark-primary/45'
                      : 'bg-light-surface-container-high dark:bg-dark-surface-container-high group-hover:bg-light-outline-variant dark:group-hover:bg-dark-outline-variant'
                }`}
              />
              <span
                className={`hidden sm:block text-[11px] truncate ${
                  isCurrent
                    ? 'font-medium text-light-primary dark:text-dark-primary'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                }`}
              >
                {isEn ? s.kickerEn : s.kickerHi}
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Story Body + Takeaway */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-md items-stretch">
        <div className="lg:col-span-8 flex flex-col justify-between gap-gutter-sm">
          <p className="font-body text-body-md text-light-on-surface dark:text-dark-on-surface leading-relaxed">
            {isEn ? current.bodyEn : current.bodyHi}
          </p>
        </div>

        <div className="lg:col-span-4 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-md flex flex-col justify-between gap-2">
          <span
            className={`font-body text-label-sm uppercase tracking-wider ${
              current.tone === 'malefic'
                ? 'text-light-error dark:text-dark-error'
                : current.tone === 'benefic'
                  ? 'text-light-tertiary dark:text-dark-tertiary'
                  : 'text-light-primary dark:text-dark-primary'
            }`}
          >
            {current.tone === 'malefic' ? '▲ ' : '● '}
            {isEn ? 'Key Takeaway' : 'मुख्य जीवन-सूत्र'}
          </span>
          <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
            {isEn ? current.takeawayEn : current.takeawayHi}
          </p>
        </div>
      </div>

      {/* Prev / Next Controls */}
      <footer className="flex items-center justify-between pt-gutter-sm border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
        <button
          type="button"
          onClick={() => setStepIdx((i) => (i > 0 ? i - 1 : slides.length - 1))}
          className="inline-flex items-center gap-1 px-gutter-md py-1.5 rounded border border-light-outline-variant dark:border-dark-outline-variant text-label-md text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container whitespace-nowrap shrink-0 transition-colors"
        >
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            arrow_back
          </span>
          <span>{isEn ? 'Previous' : 'पिछला'}</span>
        </button>

        <span className="font-mono text-label-sm tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
          {isEn ? current.kickerEn : current.kickerHi}
        </span>

        <button
          type="button"
          onClick={() => setStepIdx((i) => (i < slides.length - 1 ? i + 1 : 0))}
          className="inline-flex items-center gap-1 px-gutter-md py-1.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md hover:opacity-95 whitespace-nowrap shrink-0 transition-opacity"
        >
          <span>{stepIdx === slides.length - 1 ? (isEn ? 'Start Over' : 'फिर से देखें') : isEn ? 'Next Card' : 'अगला कार्ड'}</span>
          <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
            arrow_forward
          </span>
        </button>
      </footer>
    </section>
  );
};
