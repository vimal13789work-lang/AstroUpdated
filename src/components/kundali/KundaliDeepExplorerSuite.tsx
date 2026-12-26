import { PlainMeaning } from '../common/PlainMeaning';
import React, { useEffect, useMemo, useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useToast } from '../../context/ToastContext';
import { useUserProfile } from '../../context/UserProfileContext';
import {
  analyzeLagnaFunctionalNature,
  calculateFullShadbala,
  RASHI_LORD_KEY,
} from '../../lib/advancedParashariEngine';
import { getPlanetNameEn } from '../../lib/dashaTransitionEngine';
import {
  buildJyotishPassportText,
  calculateElementAndGunaBalance,
  calculateJaiminiProfile,
  calculatePanchadhaMaitri,
  HOUSE_DOMAINS,
  isPushkaraNavamsha,
  RASHI_NAMES_EN,
  RASHI_NAMES_HI,
  type MaitriLevel,
} from '../../lib/kundaliDeepSuiteEngine';
import { formatDigits } from '../../lib/numeralUtils';
import {
  calculatePlanetaryAspects,
  calculateVedicKundali,
  type PlanetKey,
} from '../../lib/vedicKundali';
import { INDIAN_CITIES } from '../../data/indianCities';
import {
  buildLalKitabDeepSuite,
  buildPlanetLaymanVerdict,
} from '../../lib/lalKitabDeepEngine';
import { LaymanAnalysisVerdictStrip } from '../common/LaymanAnalysisVerdictStrip';

type ExplorerTabId = 'planets-d9' | 'houses' | 'jaimini' | 'maitri-elements' | 'notes-diff';
type PlanetFilterId = 'all' | 'strong' | 'weak' | 'retro' | 'vargottama' | 'pushkara';
type PlanetSortId = 'house' | 'shadbala' | 'degree';

const STORAGE_NOTES_KEY = 'astropi_kundali_notes_v1';

function loadProfileNotesMap(): Record<string, string> {
  try {
    const raw = localStorage.getItem(STORAGE_NOTES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

function saveProfileNote(profileId: string, note: string): void {
  try {
    const map = loadProfileNotesMap();
    map[profileId] = note;
    localStorage.setItem(STORAGE_NOTES_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

const MAITRI_LABELS: Record<MaitriLevel, { shortEn: string; shortHi: string; cls: string }> = {
  'adhi-mitra': { shortEn: 'BF', shortHi: 'अ.मि', cls: 'text-emerald-800 dark:text-emerald-300 font-semibold bg-emerald-700/10' },
  mitra: { shortEn: 'F', shortHi: 'मि', cls: 'text-emerald-700 dark:text-emerald-400' },
  sama: { shortEn: 'N', shortHi: 'सम', cls: 'text-light-on-surface-variant dark:text-dark-on-surface-variant' },
  shatru: { shortEn: 'E', shortHi: 'शत्रु', cls: 'text-amber-700 dark:text-amber-300' },
  'adhi-shatru': { shortEn: 'BE', shortHi: 'अ.श', cls: 'text-rose-700 dark:text-rose-300 font-semibold bg-rose-700/10' },
};

export const KundaliDeepExplorerSuite: React.FC = () => {
  const { languageMode, numeralStyle } = useAppSettings();
  const { showToast } = useToast();
  const {
    activeProfileId,
    savedProfiles,
    kundali,
    dasha,
    yogasReport,
    ashtakavargaReport,
    birthCity,
    selectedDate,
  } = useUserProfile();

  const isEn = languageMode === 'en';
  const d = (val: string | number) => formatDigits(val, numeralStyle);

  const [activeTab, setActiveTab] = useState<ExplorerTabId>('planets-d9');
  const [planetFilter, setPlanetFilter] = useState<PlanetFilterId>('all');
  const [planetSort, setPlanetSort] = useState<PlanetSortId>('house');
  const [selectedHouse, setSelectedHouse] = useState<number>(1);
  const [selectedPlanetKey, setSelectedPlanetKey] = useState<PlanetKey | null>('sun');
  const [compareProfileId, setCompareProfileId] = useState<string>('');
  const [noteDraft, setNoteDraft] = useState<string>(
    () => loadProfileNotesMap()[activeProfileId] ?? ''
  );

  useEffect(() => {
    setNoteDraft(loadProfileNotesMap()[activeProfileId] ?? '');
  }, [activeProfileId]);

  useEffect(() => {
    const other = savedProfiles.find((p) => p.id !== activeProfileId);
    if (other && !compareProfileId) {
      setCompareProfileId(other.id);
    }
  }, [savedProfiles, activeProfileId, compareProfileId]);

  const shadbala = useMemo(() => calculateFullShadbala(kundali), [kundali]);
  const functional = useMemo(() => analyzeLagnaFunctionalNature(kundali), [kundali]);
  const aspects = useMemo(() => calculatePlanetaryAspects(kundali), [kundali]);
  const jaimini = useMemo(() => calculateJaiminiProfile(kundali), [kundali]);
  const maitriRows = useMemo(() => calculatePanchadhaMaitri(kundali), [kundali]);
  const elementGuna = useMemo(() => calculateElementAndGunaBalance(kundali), [kundali]);
  const lalKitabDeep = useMemo(
    () => buildLalKitabDeepSuite(kundali, ashtakavargaReport, selectedDate),
    [kundali, ashtakavargaReport, selectedDate]
  );
  const selectedPlanetVerdict = useMemo(() => {
    if (!selectedPlanetKey) return null;
    const ev = lalKitabDeep.baseReport.planets.find((item) => item.planet.key === selectedPlanetKey);
    return ev ? buildPlanetLaymanVerdict(ev) : null;
  }, [lalKitabDeep.baseReport.planets, selectedPlanetKey]);

  const shadbalaMap = useMemo(() => {
    const m = new Map<PlanetKey, number>();
    for (const row of Object.values(shadbala.planets)) {
      m.set(row.key, Math.round(row.strengthRatio * 100));
    }
    return m;
  }, [shadbala]);

  const filteredPlanets = useMemo(() => {
    const ykSet = new Set<PlanetKey>(functional.yogakarakaKeys);
    const enriched = kundali.planets.map((p) => {
      const sbPct = shadbalaMap.get(p.key) ?? 100;
      const isVargottama = p.rashiIndex === p.navamshaRashiIndex;
      const isPushkara = isPushkaraNavamsha(p.siderealLon);
      const isYk = ykSet.has(p.key);
      return { p, sbPct, isVargottama, isPushkara, isYk };
    });

    const filtered = enriched.filter((item) => {
      if (planetFilter === 'strong') {
        return item.sbPct >= 105 || item.p.dignity === 'exalted' || item.p.dignity === 'own';
      }
      if (planetFilter === 'weak') {
        return item.sbPct < 95 || item.p.dignity === 'debilitated' || item.p.isCombust;
      }
      if (planetFilter === 'retro') return item.p.isRetrograde;
      if (planetFilter === 'vargottama') return item.isVargottama;
      if (planetFilter === 'pushkara') return item.isPushkara;
      return true;
    });

    return filtered.sort((a, b) => {
      if (planetSort === 'shadbala') return b.sbPct - a.sbPct;
      if (planetSort === 'degree') return b.p.degreeInRashi - a.p.degreeInRashi;
      return a.p.house - b.p.house;
    });
  }, [kundali.planets, shadbalaMap, functional.yogakarakaKeys, planetFilter, planetSort]);

  const comparedKundali = useMemo(() => {
    if (!compareProfileId) return null;
    const target = savedProfiles.find((p) => p.id === compareProfileId);
    if (!target) return null;
    const city = INDIAN_CITIES.find((c) => c.id === target.cityId) ?? birthCity;
    return calculateVedicKundali({
      name: target.name,
      birthDateStr: target.birthDateStr,
      birthTimeStr: target.birthTimeStr,
      city,
    });
  }, [compareProfileId, savedProfiles, birthCity]);

  const comparedElements = useMemo(
    () => (comparedKundali ? calculateElementAndGunaBalance(comparedKundali) : null),
    [comparedKundali]
  );

  const handleCopyPassport = async () => {
    const text = buildJyotishPassportText({
      kundali,
      dasha,
      yogasReport,
      ashtakavargaReport,
    });
    try {
      await navigator.clipboard.writeText(text);
      showToast(
        isEn ? 'Jyotish Kundali Passport copied to clipboard' : 'कुंडली सारांश पासपोर्ट कॉपी हुआ',
        { tone: 'success' }
      );
    } catch {
      showToast(isEn ? 'Clipboard unavailable' : 'क्लिपबोर्ड उपलब्ध नहीं है', { tone: 'warning' });
    }
  };

  const handleSaveNote = () => {
    saveProfileNote(activeProfileId, noteDraft);
    showToast(isEn ? 'Personal Kundali notes saved' : 'कुंडली नोट्स सुरक्षित हुए', {
      tone: 'success',
    });
  };

  const handleExportNote = () => {
    const locale = isEn ? 'en-IN' : 'hi-IN';
    const content = `KUNDALI CONSULTATION NOTES — ${kundali.name || 'Native'}\nSaved: ${new Date().toLocaleString(locale)}\n\n${noteDraft}`;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kundali-notes-${(kundali.name || 'chart').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  };

  // Selected House Inspector Details
  const inspectedHouseObj = kundali.houses[selectedHouse - 1];
  const inspectedHouseDomain = HOUSE_DOMAINS[selectedHouse - 1];
  const inspectedLordKey = (RASHI_LORD_KEY[inspectedHouseObj.rashiIndex] ?? 'sun') as PlanetKey;
  const inspectedLordPlanet = kundali.planets.find((p) => p.key === inspectedLordKey);
  const inspectedOccupants = kundali.planets.filter((p) => p.house === selectedHouse);
  const inspectedSav = ashtakavargaReport.houses[selectedHouse - 1]?.savBindus ?? 28;
  const incomingAspects = aspects.aspects.filter((a) => a.to.house === selectedHouse);

  const tabs: { id: ExplorerTabId; en: string; hi: string; icon: string }[] = [
    { id: 'planets-d9', en: 'Planets & D1/D9', hi: 'ग्रह व D1/D9 तुलना', icon: 'public' },
    { id: 'houses', en: '12-House Inspector', hi: '१२ भाव निरीक्षक', icon: 'grid_view' },
    { id: 'jaimini', en: 'Jaimini & Ishta Devata', hi: 'जैमिनी व इष्ट देव', icon: 'self_improvement' },
    { id: 'maitri-elements', en: 'Maitri & Elements', hi: 'पंचधा मैत्री व तत्व', icon: 'hub' },
    { id: 'notes-diff', en: 'Notes & Compare', hi: 'नोट्स व तुलना', icon: 'edit_note' },
  ];

  return (
    <section className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-4 sm:p-5 flex flex-col gap-4">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-light-outline-variant/70 dark:border-dark-outline-variant/70 pb-3">
        <div>
          <h3 className="font-headline text-title-lg font-bold text-light-on-surface dark:text-dark-on-surface">
            {isEn
              ? 'Deep Parashari & Jaimini Workbench'
              : 'गहन पराशरी व जैमिनी कुंडली कार्यशाला'}
          </h3>
          <p className="text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {isEn
              ? 'Filter planets, inspect all 12 houses, discover your Atmakaraka & Ishta Devata, check 5-fold friendship, and keep personal consultation notes.'
              : 'ग्रह छांटें, १२ भावों का परीक्षण करें, आत्मकारक व इष्ट देव जानें, पंचधा मैत्री देखें और व्यक्तिगत टिप्पणियाँ सुरक्षित रखें।'}
          </p>
        </div>

        <button
          type="button"
          onClick={handleCopyPassport}
          className="px-3 py-1.5 rounded border border-light-primary dark:border-dark-primary text-light-primary dark:text-dark-primary hover:bg-light-primary/10 dark:hover:bg-dark-primary/10 text-label-sm font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
        >
          <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
            content_copy
          </span>
          <span>{isEn ? 'Copy Chart Passport' : 'कुंडली पासपोर्ट कॉपी'}</span>
        </button>
      </div>

      {/* Sub-Tabs */}
      <div className="flex items-center gap-1.5 flex-wrap pb-0.5" role="tablist">
        {tabs.map((t) => {
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(t.id)}
              className={`px-3 py-1.5 rounded border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'border-light-primary dark:border-dark-primary bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                  : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container/60 text-light-on-surface dark:text-dark-on-surface hover:border-light-primary'
              }`}
            >
              <span>{isEn ? t.en : t.hi}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Planetary Filter/Sort Explorer + D1/D9 Vargottama & Pushkara Detector */}
      {activeTab === 'planets-d9' && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1 text-xs">
              {(
                [
                  { id: 'all', en: 'All (9)', hi: 'सभी (९)' },
                  { id: 'strong', en: 'Strong', hi: 'बलवान' },
                  { id: 'weak', en: 'Needs Care', hi: 'कमजोर' },
                  { id: 'retro', en: 'Retrograde', hi: 'वक्री' },
                  { id: 'vargottama', en: 'Vargottama', hi: 'वर्गोत्तम' },
                  { id: 'pushkara', en: 'Pushkara D9', hi: 'पुष्कर नवांश' },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setPlanetFilter(f.id)}
                  className={`px-2.5 py-1 rounded border text-[11px] font-medium whitespace-nowrap shrink-0 transition-colors ${
                    planetFilter === f.id
                      ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 text-light-primary dark:text-dark-primary'
                      : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface'
                  }`}
                >
                  {isEn ? f.en : f.hi}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-1.5 text-xs">
              <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {isEn ? 'Sort:' : 'क्रम:'}
              </span>
              <select aria-label="Select planet"
                value={planetSort}
                onChange={(e) => setPlanetSort(e.target.value as PlanetSortId)}
                className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-2 py-1 text-xs text-light-on-surface dark:text-dark-on-surface"
              >
                <option value="house">{isEn ? 'House (1–12)' : 'भाव (१–१२)'}</option>
                <option value="shadbala">{isEn ? 'Shadbala %' : 'षड्बल %'}</option>
                <option value="degree">{isEn ? 'Degree in Sign' : 'अंश (0–30°)'}</option>
              </select>
            </div>
          </div>

          {filteredPlanets.length === 0 ? (
            <p className="py-6 text-center text-body-xs text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn
                ? 'No planets match this filter in your chart.'
                : 'आपकी कुंडली में इस फ़िल्टर से कोई ग्रह मेल नहीं खाता।'}
            </p>
          ) : (
            <div className="overflow-x-auto overscroll-x-contain">
              <table aria-label="Janam Kundali planetary positions table" className="w-full text-left border-collapse text-body-xs">
                <thead>
                  <tr className="border-b border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    <th scope="col" className="py-2 pr-3 font-semibold">{isEn ? 'Planet' : 'ग्रह'}</th>
                    <th scope="col" className="py-2 px-2 font-semibold">{isEn ? 'D1 Placement' : 'D1 स्थिति'}</th>
                    <th scope="col" className="py-2 px-2 font-semibold">{isEn ? 'D9 Navamsha' : 'D9 नवांश'}</th>
                    <th scope="col" className="py-2 px-2 font-semibold text-right">{isEn ? 'Shadbala' : 'षड्बल'}</th>
                    <th scope="col" className="py-2 pl-2 font-semibold">{isEn ? 'Special Signals' : 'विशेष स्थिति'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant/50 dark:divide-dark-outline-variant/50">
                  {filteredPlanets.map(({ p, sbPct, isVargottama, isPushkara, isYk }) => {
                    const signals = [
                      isVargottama ? (isEn ? '● Vargottama' : '● वर्गोत्तम') : '',
                      isPushkara ? (isEn ? '✦ Pushkara D9' : '✦ पुष्कर नवांश') : '',
                      isYk ? (isEn ? '★ Yogakaraka' : '★ योगकारक') : '',
                      p.isRetrograde ? (isEn ? '↺ Retrograde' : '↺ वक्री') : '',
                      p.isCombust ? (isEn ? '▲ Combust' : '▲ अस्त') : '',
                      p.hasNeechaBhanga ? (isEn ? '● Neecha Bhanga' : '● नीचभंग') : '',
                    ].filter(Boolean);

                    const isSelectedRow = selectedPlanetKey === p.key;
                    return (
                      <tr
                        key={p.key}
                        onClick={() => setSelectedPlanetKey(isSelectedRow ? null : p.key)}
                        className={`cursor-pointer transition-colors ${
                          isSelectedRow
                            ? 'bg-light-primary/10 dark:bg-dark-primary/15'
                            : 'hover:bg-light-surface-container-low/60 dark:hover:bg-dark-surface-container/60'
                        }`}
                      >
                        <td className="py-2 pr-3 font-semibold text-light-on-surface dark:text-dark-on-surface whitespace-nowrap">
                          {isEn ? getPlanetNameEn(p.key) : p.nameHi}
                          <span className="ml-1.5 text-[10px] font-normal text-light-primary dark:text-dark-primary">
                            {isSelectedRow ? (isEn ? '▾ Story' : '▾ खुला') : isEn ? '▸ Read' : '▸ फल'}
                          </span>
                        </td>
                        <td className="py-2 px-2 font-mono tabular-nums whitespace-nowrap text-light-on-surface dark:text-dark-on-surface">
                          H{d(p.house)} · {isEn ? RASHI_NAMES_EN[p.rashiIndex] : RASHI_NAMES_HI[p.rashiIndex]} {p.degreeFormatted}
                        </td>
                        <td className="py-2 px-2 font-mono tabular-nums whitespace-nowrap text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          H{d(p.navamshaHouse)} · {isEn ? RASHI_NAMES_EN[p.navamshaRashiIndex] : RASHI_NAMES_HI[p.navamshaRashiIndex]}
                        </td>
                        <td className="py-2 px-2 font-mono tabular-nums text-right font-semibold">
                          <span
                            className={
                              sbPct >= 105
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : sbPct < 95
                                  ? 'text-amber-700 dark:text-amber-300'
                                  : 'text-light-on-surface dark:text-dark-on-surface'
                            }
                          >
                            {d(sbPct)}%
                          </span>
                        </td>
                        <td className="py-2 pl-2 text-light-on-surface-variant dark:text-dark-on-surface-variant">
                          {signals.length > 0 ? signals.join(' · ') : p.dignity}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {selectedPlanetVerdict && (
            <div className="pt-1">
              <LaymanAnalysisVerdictStrip bundle={selectedPlanetVerdict} compact />
            </div>
          )}
        </div>
      )}

      {/* TAB 2: 12-House Quick Inspector */}
      {activeTab === 'houses' && (
        <div className="flex flex-col gap-3">
          <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-1.5">
            {kundali.houses.map((h) => {
              const sav = ashtakavargaReport.houses[h.houseNumber - 1]?.savBindus ?? 28;
              const active = selectedHouse === h.houseNumber;
              return (
                <button
                  key={h.houseNumber}
                  type="button"
                  onClick={() => setSelectedHouse(h.houseNumber)}
                  className={`p-2 rounded border text-center transition-colors flex flex-col items-center gap-0.5 ${
                    active
                      ? 'border-light-primary dark:border-dark-primary bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary'
                      : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container/60 text-light-on-surface dark:text-dark-on-surface hover:border-light-primary'
                  }`}
                >
                  <span className="font-mono tabular-nums text-xs font-bold">
                    H{d(h.houseNumber)}
                  </span>
                  <span className="font-mono tabular-nums text-[10px] opacity-85">
                    {d(sav)}b
                  </span>
                </button>
              );
            })}
          </div>

          <div className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container/60 p-4 flex flex-col gap-3 text-body-xs">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60 pb-2">
              <h4 className="font-headline text-title-md font-bold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? inspectedHouseDomain.en : inspectedHouseDomain.hi}
              </h4>
              <span className="font-mono tabular-nums text-xs font-semibold text-light-primary dark:text-dark-primary">
                SAV {d(inspectedSav)} {isEn ? 'Bindus' : 'बिंदु'} ·{' '}
                {inspectedSav >= 30
                  ? isEn
                    ? '● Strong'
                    : '● प्रबल'
                  : inspectedSav <= 25
                    ? isEn
                      ? '▲ Needs Effort'
                      : '▲ धैर्य अपेक्षित'
                    : isEn
                      ? '◆ Balanced'
                      : '◆ संतुलित'}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                  {isEn ? 'Sign & Bhavesh Lord' : 'राशि व भावेश स्थिति'}
                </span>
                <p className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn
                    ? `${RASHI_NAMES_EN[inspectedHouseObj.rashiIndex]} · Lord ${getPlanetNameEn(inspectedLordKey)} in H${inspectedLordPlanet?.house ?? '?'}`
                    : `${RASHI_NAMES_HI[inspectedHouseObj.rashiIndex]} · स्वामी ${inspectedLordPlanet?.nameHi ?? ''} (भाव ${d(inspectedLordPlanet?.house ?? 1)} में)`}
                </p>
              </div>
              <div>
                <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                  {isEn ? 'Resident Planets' : 'भाव में स्थित ग्रह'}
                </span>
                <p className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {inspectedOccupants.length > 0
                    ? inspectedOccupants
                        .map((p) => (isEn ? getPlanetNameEn(p.key) : p.nameHi))
                        .join(', ')
                    : isEn
                      ? 'Empty (Guided by Bhavesh & Drishti)'
                      : 'रिक्त (भावेश व दृष्टि से फलित)'}
                </p>
              </div>
              <div>
                <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant block">
                  {isEn ? 'Incoming Parashari Drishti' : 'इस भाव पर ग्रह दृष्टियाँ'}
                </span>
                <p className="text-light-on-surface dark:text-dark-on-surface">
                  {incomingAspects.length > 0
                    ? incomingAspects
                        .slice(0, 3)
                        .map(
                          (a) =>
                            `${isEn ? getPlanetNameEn(a.from.key) : a.from.nameHi} (${a.aspectTypeHi})`
                        )
                        .join(' · ')
                    : isEn
                      ? 'Direct unobstructed flow'
                      : 'स्पष्ट व निर्बाध प्रवाह'}
                </p>
              </div>
            </div>

            <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed pt-1 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50">
              {isEn
                ? `Astrologer Verdict: Because House ${selectedHouse} carries ${inspectedSav} Sarvashtakavarga bindus and its lord ${getPlanetNameEn(inspectedLordKey)} sits in House ${inspectedLordPlanet?.house ?? 1}, results in this life domain unfold through House ${inspectedLordPlanet?.house ?? 1} themes. ${inspectedSav >= 30 ? 'Naturally supportive — lean into opportunities here.' : inspectedSav <= 25 ? 'Steady patience, preparation, and consistent routines turn this house into a quiet strength.' : 'Balanced results that reward disciplined timing.'}`
                : `आचार्य निष्कर्ष: भाव ${d(selectedHouse)} में ${d(inspectedSav)} सर्वाष्टकवर्ग बिंदु हैं और इसके स्वामी ${inspectedLordPlanet?.nameHi ?? ''} भाव ${d(inspectedLordPlanet?.house ?? 1)} में बैठे हैं। अतः इस क्षेत्र के परिणाम भाव ${d(inspectedLordPlanet?.house ?? 1)} के कर्मों से जुड़कर मिलते हैं। ${inspectedSav >= 30 ? 'यह भाव स्वाभाविक रूप से सहयोगी है।' : inspectedSav <= 25 ? 'नियमित अभ्यास व धैर्य से इस क्षेत्र में स्थायी सफलता मिलेगी।' : 'संतुलित प्रयास से उत्तम परिणाम प्राप्त होंगे।'}`}
            </p>
          </div>
        </div>
      )}

      {/* TAB 3: Jaimini Chara Karakas, Ishta Devata & Janma Nakshatra Pada */}
      {activeTab === 'jaimini' && (
        <div className="flex flex-col gap-4 text-body-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container/60 p-3.5 flex flex-col gap-1.5">
              <span className="font-title text-[11px] font-semibold text-light-primary dark:text-dark-primary">
                ✦ {isEn ? 'Atmakaraka (Soul Planet) & Karakamsa' : 'आत्मकारक (आत्मा का ग्रह) व कारकांश'}
              </span>
              <div className="font-headline text-title-md font-bold text-light-on-surface dark:text-dark-on-surface">
                {isEn
                  ? `${getPlanetNameEn(jaimini.atmakaraka.planetKey)} (${jaimini.atmakaraka.degreeInSign.toFixed(2)}°) · Karakamsa ${RASHI_NAMES_EN[jaimini.karakamsaRashiIndex]}`
                  : `${jaimini.atmakaraka.planetNameHi} (${d(jaimini.atmakaraka.degreeInSign.toFixed(2))}°) · कारकांश ${RASHI_NAMES_HI[jaimini.karakamsaRashiIndex]}`}
              </div>
              <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                {isEn ? jaimini.soulLessonEn : jaimini.soulLessonHi}
              </p>
              <PlainMeaning reading={jaimini.plain} />
            </div>

            <div className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/60 dark:bg-dark-surface-container/60 p-3.5 flex flex-col gap-1.5">
              <span className="font-title text-[11px] font-semibold text-light-primary dark:text-dark-primary">
                ॐ {isEn ? 'Personal Ishta Devata (12th from Karakamsa)' : 'व्यक्तिगत इष्ट देव (कारकांश से १२वाँ भाव)'}
              </span>
              <div className="font-headline text-title-md font-bold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? jaimini.ishtaDevataEn : jaimini.ishtaDevataHi}
              </div>
              <p className="font-headline text-body-sm text-light-primary dark:text-dark-primary">
                {isEn ? jaimini.ishtaMantraEn : jaimini.ishtaMantraHi}
              </p>
              {jaimini.ishtaFromEmptyHouse && (
                <p className="leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn
                    ? 'No planet is in this 12th sign, so the deity comes from its lord. This is modern practice, not a sutra; some astrologers first look at a planet aspecting the sign.'
                    : 'इस बारहवीं राशि में कोई ग्रह नहीं है, इसलिए देवता राशि के स्वामी से लिया है। यह आज की रीति है, सूत्र नहीं; कुछ ज्योतिषी पहले राशि को देखने वाला ग्रह लेते हैं।'}
                </p>
              )}
              <p className="leading-relaxed text-light-on-surface dark:text-dark-on-surface">
                {isEn ? jaimini.devotion.en : jaimini.devotion.hi}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {jaimini.karakas.map((k) => (
              <div
                key={k.code}
                className="rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-2.5 flex flex-col gap-0.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono tabular-nums text-[11px] font-bold text-light-primary dark:text-dark-primary">
                    {k.code} · {isEn ? k.titleEn : k.titleHi}
                  </span>
                  <span className="font-mono tabular-nums text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {d(k.degreeInSign.toFixed(1))}°
                  </span>
                </div>
                <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? getPlanetNameEn(k.planetKey) : k.planetNameHi}
                </span>
                <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? k.domainEn : k.domainHi}
                </span>
              </div>
            ))}

            {/* Janma Nakshatra Pada Card */}
            <div className="rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-2.5 flex flex-col gap-0.5 bg-light-surface-container-low/50 dark:bg-dark-surface-container/50">
              <span className="font-mono tabular-nums text-[11px] font-bold text-light-primary dark:text-dark-primary">
                {isEn ? 'JANMA NAKSHATRA PADA' : 'जन्म नक्षत्र व चरण'}
              </span>
              <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                {kundali.avakahada.janmaNakshatraHi} · {isEn ? 'Pada' : 'चरण'}{' '}
                {d(kundali.avakahada.janmaPada)}
              </span>
              <span className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                {kundali.avakahada.ganaHi} · {kundali.avakahada.nadiHi} · {kundali.avakahada.yoniHi}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Panchadha Maitri (5-Fold Matrix), Sade Sati Phase & Element/Guna Balance */}
      {activeTab === 'maitri-elements' && (
        <div className="flex flex-col gap-4 text-body-xs">
          {/* Element & Guna Balance + Sade Sati */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
            <div className="rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3 flex flex-col gap-2">
              <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Pancha Tattva (Element Balance)' : 'तत्व संतुलन (अग्नि/पृथ्वी/वायु/जल)'}
              </span>
              {elementGuna.elements.map((el) => (
                <div key={el.key} className="flex flex-col gap-0.5">
                  <div className="flex justify-between text-[11px]">
                    <span>{isEn ? el.labelEn : el.labelHi}</span>
                    <span className="font-mono tabular-nums">{d(el.pct)}%</span>
                  </div>
                  <div className="h-1.5 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                    <div
                      className="h-full bg-light-primary dark:bg-dark-primary"
                      style={{ width: `${el.pct}%` }}
                    />
                  </div>
                </div>
              ))}
              <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1">
                {isEn ? elementGuna.balanceTipEn : elementGuna.balanceTipHi}
              </p>
            </div>

            <div className="rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3 flex flex-col gap-2">
              <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Tri-Guna Temperament' : 'त्रिगुण स्वभाव (सत्त्व/रजस्/तमस्)'}
              </span>
              {elementGuna.gunas.map((g) => (
                <div key={g.key} className="flex flex-col gap-0.5">
                  <div className="flex justify-between text-[11px]">
                    <span>{isEn ? g.labelEn : g.labelHi}</span>
                    <span className="font-mono tabular-nums">{d(g.pct)}%</span>
                  </div>
                  <div className="h-1.5 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                    <div
                      className="h-full bg-amber-600 dark:bg-amber-400"
                      style={{ width: `${g.pct}%` }}
                    />
                  </div>
                </div>
              ))}
              <div className="pt-2 border-t border-light-outline-variant/50 dark:border-dark-outline-variant/50">
                <span className="font-semibold text-light-on-surface dark:text-dark-on-surface block">
                  {isEn ? 'Sade Sati & Dhaiya Status' : 'शनि साढ़ेसाती व ढैय्या स्थिति'}
                </span>
                <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {kundali.sadeSati.present
                    ? `▲ ${kundali.sadeSati.statusLabelHi} — ${kundali.sadeSati.explanationHi}`
                    : isEn
                      ? '● No Sade Sati currently active — Saturn flows steadily without lunar pressure.'
                      : '● वर्तमान में शनि की साढ़ेसाती सक्रिय नहीं है — शांत और स्थिर समय।'}
                </p>
              </div>
            </div>

            {/* Compact 9x9 Panchadha Maitri Matrix */}
            <div className="rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3 overflow-x-auto overscroll-x-contain">
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                  {isEn ? 'Panchadha Maitri (5-Fold)' : 'पंचधा मैत्री चक्र'}
                </span>
                <span className="text-[10px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'BF·F·N·E·BE' : 'अ.मि·मि·सम·शत्रु'}
                </span>
              </div>
              <table aria-label="Janam Kundali planetary positions table" className="w-full text-center border-collapse text-[10px] font-mono tabular-nums">
                <thead>
                  <tr className="border-b border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                    <th scope="col" className="py-1 text-left">↓/→</th>
                    {maitriRows.map((r) => (
                      <th scope="col" key={r.planetKey} className="py-1 px-0.5">
                        {getPlanetNameEn(r.planetKey).slice(0, 2)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant/40 dark:divide-dark-outline-variant/40">
                  {maitriRows.map((row) => (
                    <tr key={row.planetKey}>
                      <td className="py-1 pr-1 text-left font-semibold">
                        {getPlanetNameEn(row.planetKey).slice(0, 2)}
                      </td>
                      {maitriRows.map((col) => {
                        const rel = row.relations[col.planetKey];
                        if (rel === 'self') {
                          return (
                            <td key={col.planetKey} className="py-1 text-light-outline">
                              —
                            </td>
                          );
                        }
                        const meta = MAITRI_LABELS[rel];
                        return (
                          <td key={col.planetKey} className={`py-1 px-0.5 rounded ${meta.cls}`}>
                            {isEn ? meta.shortEn : meta.shortHi}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: Personal Kundali Notes Scratchpad + Family Chart Quick-Diff */}
      {activeTab === 'notes-diff' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-body-xs">
          {/* Personal Scratchpad */}
          <div className="rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3.5 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn
                  ? `Consultation Scratchpad (${kundali.name || 'Profile'})`
                  : `व्यक्तिगत कुंडली नोट्स (${kundali.name || 'प्रोफ़ाइल'})`}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleExportNote}
                  disabled={!noteDraft.trim()}
                  className="px-2 py-1 rounded border border-light-outline-variant dark:border-dark-outline-variant text-[11px] hover:border-light-primary disabled:opacity-40 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
                >
                  {isEn ? 'Export .txt' : 'डाउनलोड'}
                </button>
                <button
                  type="button"
                  onClick={handleSaveNote}
                  className="px-2.5 py-1 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-[11px] font-medium whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
                >
                  {isEn ? 'Save Notes' : 'सुरक्षित करें'}
                </button>
              </div>
            </div>
            <textarea aria-label="Text entry in Kundali Deep Explorer Suite"
              rows={5}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder={
                isEn
                  ? 'Record key life events, past Dasha observations, astrologer advice, or questions for your next session…'
                  : 'जीवन की प्रमुख घटनाएँ, दशा अनुभव, ज्योतिषीय सुझाव या अगले प्रश्न यहाँ लिखें…'
              }
              className="w-full rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low/50 dark:bg-dark-surface-container/50 p-2.5 text-body-xs text-light-on-surface dark:text-dark-on-surface focus:outline-none focus:border-light-primary"
            />
          </div>

          {/* Family Chart Quick-Diff Strip */}
          <div className="rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3.5 flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Family Chart Quick-Diff' : 'पारिवारिक कुंडली त्वरित तुलना'}
              </span>
              {savedProfiles.length > 1 && (
                <select aria-label="Select profile"
                  value={compareProfileId}
                  onChange={(e) => setCompareProfileId(e.target.value)}
                  className="rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container px-2 py-1 text-xs"
                >
                  {savedProfiles
                    .filter((p) => p.id !== activeProfileId)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.relationHi})
                      </option>
                    ))}
                </select>
              )}
            </div>

            {comparedKundali && comparedElements ? (
              <div className="divide-y divide-light-outline-variant/50 dark:divide-dark-outline-variant/50">
                <div className="py-1.5 grid grid-cols-3 gap-2 font-semibold">
                  <span>{isEn ? 'Attribute' : 'तत्व'}</span>
                  <span className="truncate">{kundali.name}</span>
                  <span className="truncate">{comparedKundali.name}</span>
                </div>
                <div className="py-1.5 grid grid-cols-3 gap-2">
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? 'Lagna' : 'लग्न'}
                  </span>
                  <span>
                    {isEn ? RASHI_NAMES_EN[kundali.lagnaRashiIndex] : kundali.lagnaRashiNameHi}
                  </span>
                  <span>
                    {isEn
                      ? RASHI_NAMES_EN[comparedKundali.lagnaRashiIndex]
                      : comparedKundali.lagnaRashiNameHi}
                  </span>
                </div>
                <div className="py-1.5 grid grid-cols-3 gap-2">
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? 'Nakshatra' : 'नक्षत्र'}
                  </span>
                  <span>{kundali.avakahada.janmaNakshatraHi}</span>
                  <span>{comparedKundali.avakahada.janmaNakshatraHi}</span>
                </div>
                <div className="py-1.5 grid grid-cols-3 gap-2">
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? 'Element' : 'प्रमुख तत्व'}
                  </span>
                  <span>
                    {isEn ? elementGuna.dominantElementEn : elementGuna.dominantElementHi}
                  </span>
                  <span>
                    {isEn
                      ? comparedElements.dominantElementEn
                      : comparedElements.dominantElementHi}
                  </span>
                </div>
                <div className="py-1.5 grid grid-cols-3 gap-2">
                  <span className="text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? 'Manglik' : 'मांगलिक'}
                  </span>
                  <span>{kundali.manglik.statusLabelHi}</span>
                  <span>{comparedKundali.manglik.statusLabelHi}</span>
                </div>
              </div>
            ) : (
              <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant py-4">
                {isEn
                  ? 'Add a second family profile in the header above to compare Lagna, Nakshatra, Element balance, and Manglik status side-by-side.'
                  : 'तुलना के लिए ऊपर परिवार का एक अन्य सदस्य जोड़ें — लग्न, नक्षत्र, तत्व और मांगलिक स्थिति तुरंत दिखाई देगी।'}
              </p>
            )}
          </div>
        </div>
      )}
    </section>
  );
};
