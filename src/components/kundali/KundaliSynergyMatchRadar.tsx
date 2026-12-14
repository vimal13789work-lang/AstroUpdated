import React, { useMemo } from 'react';
import { AppLanguageMode, pickLang } from '../../lib/i18n';
import { AshtakootaMilanReport, calculateAshtakootaMilan } from '../../lib/ashtakootaMilan';
import { useUserProfile } from '../../context/UserProfileContext';
import { INDIAN_CITIES } from '../../data/indianCities';

interface KundaliSynergyMatchRadarProps {
  languageMode: AppLanguageMode;
  milanReport?: AshtakootaMilanReport;
}

export const KundaliSynergyMatchRadar: React.FC<KundaliSynergyMatchRadarProps> = ({
  languageMode,
  milanReport: passedReport,
}) => {
  const isEn = languageMode === 'en';
  const { profile, birthCity, savedProfiles } = useUserProfile();

  const report = useMemo(() => {
    if (passedReport) return passedReport;
    const partner = savedProfiles[1];
    const partnerCity = partner
      ? INDIAN_CITIES.find((c) => c.id === partner.cityId) ?? birthCity
      : birthCity;

    return calculateAshtakootaMilan(
      {
        name: profile.name,
        birthDateStr: profile.birthDateStr,
        birthTimeStr: profile.birthTimeStr,
        city: birthCity,
      },
      {
        name: partner ? partner.name : isEn ? 'Partner' : 'साथी',
        birthDateStr: partner ? partner.birthDateStr : '1996-07-20',
        birthTimeStr: partner ? partner.birthTimeStr : '09:15',
        city: partnerCity,
      }
    );
  }, [passedReport, profile, birthCity, savedProfiles, isEn]);

  const checkpoints = report.kootas.map((item) => ({
    id: item.id,
    nameHi: item.nameHi,
    max: item.maxPoints,
    score: item.obtained,
    descHi: item.domainHi,
    statusLabelHi: item.statusLabelHi,
  }));

  const totalScore = report.totalObtained;
  const maxScore = 36;
  const matchPercentage = Math.round((totalScore / maxScore) * 100);

  const moon1 = report.person1.planets.find((p) => p.key === 'moon');
  const moon2 = report.person2.planets.find((p) => p.key === 'moon');
  const rashi1 = moon1?.rashiNameHi ?? report.person1.lagnaRashiNameHi;
  const nakshatra1 = moon1?.nakshatraNameHi ?? report.person1.lagnaNakshatraHi;
  const rashi2 = moon2?.rashiNameHi ?? report.person2.lagnaRashiNameHi;
  const nakshatra2 = moon2?.nakshatraNameHi ?? report.person2.lagnaNakshatraHi;

  return (
    <section className="rounded-2xl border border-light-outline-variant/70 dark:border-dark-outline-variant/70 bg-light-surface-container-low dark:bg-dark-surface-container-low p-5 sm:p-6 shadow-sm space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <span className="text-xs font-semibold text-light-secondary dark:text-dark-secondary uppercase tracking-wider">
            {pickLang(languageMode, 'अष्टकूट गुण मिलान रडार (सटीक गणना)', 'Ashtakoota Synergy Match Radar (Calculated)')}
          </span>
          <h2 className="font-headline text-xl font-bold text-light-on-surface dark:text-dark-on-surface">
            {isEn ? `${report.person1.name} & ${report.person2.name} — Compatibility` : `${report.person1.name} व ${report.person2.name} — ३६ गुण समन्वय`}
          </h2>
        </div>
        <div className="font-mono tabular-nums text-base font-extrabold px-4 py-2 rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 text-white shadow-md">
          {totalScore} / {maxScore} ({matchPercentage}%)
        </div>
      </header>

      {/* Partner Profiles summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-white/80 dark:bg-dark-surface-container text-xs">
        <div className="space-y-0.5">
          <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant font-medium">{isEn ? 'Native:' : 'प्रथम जातक:'}</span>
          <div className="font-bold text-light-on-surface dark:text-dark-on-surface text-sm">
            {report.person1.name} ({rashi1} राशि · {nakshatra1} नक्षत्र)
          </div>
        </div>
        <div className="space-y-0.5">
          <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant font-medium">{isEn ? 'Partner:' : 'द्वितीय जातक:'}</span>
          <div className="font-bold text-light-on-surface dark:text-dark-on-surface text-sm">
            {report.person2.name} ({rashi2} राशि · {nakshatra2} नक्षत्र)
          </div>
        </div>
      </div>

      {/* 8 Ashtakoota Checkpoints Grid with real calculated scores */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        {checkpoints.map((item) => {
          const pct = Math.round((item.score / item.max) * 100);
          return (
            <article
              key={item.id}
              className="p-4 rounded-xl border border-light-outline-variant/60 dark:border-dark-outline-variant/60 bg-light-surface-container-lowest dark:bg-dark-surface-container flex flex-col justify-between gap-3 shadow-xs"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-headline text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
                  {item.nameHi}
                </h3>
                <span className="font-mono tabular-nums text-xs font-bold text-pink-600 dark:text-pink-400">
                  {item.score} / {item.max}
                </span>
              </div>
              <p className="text-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {item.descHi}
              </p>
              <div className="space-y-1">
                <div className="w-full h-1.5 rounded-full bg-light-outline-variant/60 dark:bg-dark-outline-variant/60 overflow-hidden">
                  <div className="h-full bg-gradient-to-r from-pink-500 to-purple-600" style={{ width: `${pct}%` }} />
                </div>
                <div className="text-[10px] font-semibold text-right text-light-secondary dark:text-dark-secondary">
                  {item.statusLabelHi} ({pct}%)
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
