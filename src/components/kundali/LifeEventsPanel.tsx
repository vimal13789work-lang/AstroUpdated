import React, { useMemo } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { generateLifeEventsPrediction } from '../../lib/lifeEventsPrediction';
import { PlainMeaning } from '../common/PlainMeaning';

export const LifeEventsPanel: React.FC<{ selectedDate: Date }> = ({ selectedDate }) => {
  const { languageMode } = useAppSettings();
  const { kundali, dasha } = useUserProfile();
  const isEn = languageMode === 'en';
  const lifeEvents = useMemo(() => generateLifeEventsPrediction(kundali, dasha, selectedDate), [kundali, dasha, selectedDate]);

  return (
        <div className="flex flex-col gap-gutter-xl">
          <section className="flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Major Life Turning Points (Dasha + Maturity Synthesis)' : 'जीवन के प्रमुख मोड़ एवं घटना चक्र'}
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {lifeEvents.currentDashaSummaryHi}
                </p>
              </div>
              <span className="font-mono text-mono-sm tabular-nums text-light-secondary dark:text-dark-secondary">
                {isEn ? `Age ${lifeEvents.currentAge}` : `वर्तमान आयु ${lifeEvents.currentAge} वर्ष`}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-md items-stretch">
              {lifeEvents.turningPoints.map((tp) => (
                <article
                  key={tp.id}
                  className={`rounded-md border p-gutter-md flex flex-col justify-between gap-gutter-sm ${
                    tp.status === 'active'
                      ? 'border-light-primary dark:border-dark-primary bg-light-surface-container-low dark:bg-dark-surface-container'
                      : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low'
                  }`}
                >
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-label-sm text-light-secondary dark:text-dark-secondary uppercase">
                        {tp.categoryLabelHi}
                      </span>
                      <span
                        className={`font-mono tabular-nums text-label-sm ${
                          tp.status === 'active'
                            ? 'text-light-primary dark:text-dark-primary font-semibold'
                            : 'text-light-on-surface-variant dark:text-dark-on-surface-variant'
                        }`}
                      >
                        {tp.status === 'active'
                          ? isEn ? 'Active Now' : 'सक्रिय'
                          : tp.status === 'upcoming'
                            ? isEn ? 'Upcoming' : 'आगामी'
                            : isEn ? 'Past' : 'व्यतीत'}
                      </span>
                    </div>
                    <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
                      {tp.titleHi}
                    </h3>
                    <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {tp.predictionHi}
                    </p>
                    <PlainMeaning reading={tp.plain} />
                  </div>
                  <div className="pt-gutter-xs border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60 flex items-center justify-between text-mono-sm font-mono tabular-nums text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <span>{tp.yearRangeHi}</span>
                    <span>{tp.ageRangeHi}</span>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* 7th House & Marriage Partner Profile */}
          <section className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-md">
            <header className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-sm">
              <div>
                <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? '7th House & Partner Profile (D1 + D9 + Darakaraka)' : 'सप्तम भाव एवं जीवनसाथी विश्लेषण (D1 + D9 + दारकारक)'}
                </h2>
                <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {lifeEvents.spouseProfile.seventhRashiHi} ({lifeEvents.spouseProfile.seventhLordHi} · H
                  {lifeEvents.spouseProfile.seventhLordHouse}) · {lifeEvents.spouseProfile.darakarakaHi}
                </p>
              </div>
              <span className="font-mono text-title-sm tabular-nums text-light-tertiary dark:text-dark-tertiary">
                {lifeEvents.spouseProfile.harmonyIndexPct}% {isEn ? 'Harmony' : 'सौहार्द'}
              </span>
            </header>
            <PlainMeaning reading={lifeEvents.spouseProfile.plain} />

            <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-md text-body-sm">
              <div>
                <span className="text-label-sm text-light-secondary dark:text-dark-secondary block mb-1">
                  {isEn ? 'Temperament & Aura' : 'स्वभाव व व्यक्तित्व'}
                </span>
                <p className="text-light-on-surface dark:text-dark-on-surface">
                  {lifeEvents.spouseProfile.appearanceAndAuraHi}
                </p>
              </div>
              <div>
                <span className="text-label-sm text-light-secondary dark:text-dark-secondary block mb-1">
                  {isEn ? 'Career & Meeting Context' : 'कार्यक्षेत्र व संयोग'}
                </span>
                <p className="text-light-on-surface dark:text-dark-on-surface">
                  {lifeEvents.spouseProfile.careerBackgroundHi} {lifeEvents.spouseProfile.meetingAndDynamicHi}
                </p>
              </div>
              <div>
                <span className="text-label-sm text-light-secondary dark:text-dark-secondary block mb-1">
                  {isEn ? 'Navamsha & Timing Windows' : 'नवांश बल एवं संभावित अवधि'}
                </span>
                <p className="text-light-on-surface dark:text-dark-on-surface">
                  {lifeEvents.spouseProfile.navamshaSupportHi}
                </p>
                {lifeEvents.spouseProfile.marriageTimingWindowsHi.length > 0 && (
                  <p className="font-mono tabular-nums text-mono-sm text-light-primary dark:text-dark-primary mt-1.5">
                    {lifeEvents.spouseProfile.marriageTimingWindowsHi.slice(0, 2).join(' · ')}
                  </p>
                )}
              </div>
            </div>
          </section>
        </div>
  );
};
