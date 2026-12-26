import { isHidden } from '../../data/unverifiedFeatures';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import {
  analyzeMoonSignAshtakavarga,
  type AshtakavargaPlanetKey,
  type HouseStrengthTier,
} from '../../lib/ashtakavarga';
import { VedicDeepAnalysisPanel } from './VedicDeepAnalysisPanel';
import { getAshtakavargaHouseGuide } from '../../lib/plainLanguageGuidance';

export const STORAGE_ASHTAKAVARGA_CHECKINS_KEY =
  'surya_panchang_ashtakavarga_checkins_v1';

export interface AshtakavargaHouseCheckin {
  checked: boolean;
  note: string;
  updatedAt: string;
}

type CheckinStoreByProfile = Record<string, Record<number, AshtakavargaHouseCheckin>>;

function loadCheckinStore(): CheckinStoreByProfile {
  try {
    const raw = localStorage.getItem(STORAGE_ASHTAKAVARGA_CHECKINS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as CheckinStoreByProfile;
  } catch {
    return {};
  }
}

function saveCheckinStore(store: CheckinStoreByProfile): void {
  try {
    localStorage.setItem(STORAGE_ASHTAKAVARGA_CHECKINS_KEY, JSON.stringify(store));
    window.dispatchEvent(new CustomEvent('astropi-local-mutated'));
  } catch {
    // Ignore storage quota errors
  }
}

interface ChartBarDatum {
  houseNumber: number;
  shortLabel: string;
  rashiNameHi: string;
  domainHi: string;
  bindus: number;
  benchmark: number;
  delta: number;
  tier: HouseStrengthTier;
  tierLabelHi: string;
  isCheckedIn: boolean;
}

const BenchmarkTooltip: React.FC<{
  active?: boolean;
  payload?: Array<{ payload?: ChartBarDatum }>;
  isBav: boolean;
}> = ({ active, payload, isBav }) => {
  if (!active || !payload || payload.length === 0 || !payload[0]?.payload) {
    return null;
  }
  const d = payload[0].payload;
  const deltaPrefix = d.delta > 0 ? `+${d.delta}` : `${d.delta}`;

  return (
    <div className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-high px-gutter-md py-gutter-sm shadow-sm text-body-sm">
      <div className="font-title text-title-sm text-light-on-surface dark:text-dark-on-surface">
        भाव {d.houseNumber} · {d.rashiNameHi}
      </div>
      <div className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant mb-1">
        {d.domainHi}
      </div>
      <div className="flex items-center gap-2 font-mono text-mono-sm tabular-nums text-light-on-surface dark:text-dark-on-surface">
        <span className="font-semibold">
          {d.bindus} {isBav ? '/ ८ बिंदु' : 'बिंदु'}
        </span>
        <span aria-hidden="true">·</span>
        <span
          className={
            d.delta >= 0
              ? 'text-light-tertiary dark:text-dark-tertiary'
              : 'text-light-error dark:text-dark-error'
          }
        >
          मानक से {deltaPrefix}
        </span>
      </div>
      <div className="font-body text-label-sm text-light-secondary dark:text-dark-secondary mt-0.5">
        {d.tierLabelHi}
        {d.isCheckedIn ? ' · गोचर चेक-इन दर्ज' : ''}
      </div>
    </div>
  );
};

export const AshtakavargaBenchmarkReport: React.FC = () => {
  const { isDarkMode } = useAppSettings();
  const { activeProfileId, kundali, ashtakavargaReport } = useUserProfile();

  const [perspective, setPerspective] = useState<'lagna' | 'moon'>('lagna');
  const [selectedPlanet, setSelectedPlanet] = useState<'sav' | AshtakavargaPlanetKey>('sav');
  const [selectedHouseNum, setSelectedHouseNum] = useState<number>(1);
  const [checkinStore, setCheckinStore] = useState<CheckinStoreByProfile>(() =>
    loadCheckinStore()
  );
  const [noteDraft, setNoteDraft] = useState<string>('');
  const [savedNotice, setSavedNotice] = useState<boolean>(false);

  const profileCheckins = useMemo(
    () => checkinStore[activeProfileId] ?? {},
    [checkinStore, activeProfileId]
  );

  const moonAnalysis = useMemo(
    () => analyzeMoonSignAshtakavarga(kundali, ashtakavargaReport),
    [kundali, ashtakavargaReport]
  );

  // Sync note editor whenever selected house or profile changes
  useEffect(() => {
    setNoteDraft(profileCheckins[selectedHouseNum]?.note ?? '');
    setSavedNotice(false);
  }, [selectedHouseNum, activeProfileId, profileCheckins]);

  const activeBavRow =
    perspective === 'lagna' && selectedPlanet !== 'sav'
      ? ashtakavargaReport.planetRows.find((r) => r.key === selectedPlanet) ?? null
      : null;

  const isBavMode = Boolean(activeBavRow);
  const benchmarkValue = isBavMode ? 4 : 28;
  const maxY = isBavMode ? 8 : 44;

  const chartData: ChartBarDatum[] = useMemo(() => {
    if (perspective === 'moon') {
      return moonAnalysis.chandraHouses.map((ch) => ({
        houseNumber: ch.chandraHouseNumber,
        shortLabel: `भा.${ch.chandraHouseNumber}`,
        rashiNameHi: ch.rashiNameHi,
        domainHi: ch.domainTitleHi,
        bindus: ch.savBindus,
        benchmark: 28,
        delta: ch.deltaFromIdeal,
        tier: ch.tier,
        tierLabelHi: ch.tierLabelHi,
        isCheckedIn: Boolean(profileCheckins[ch.lagnaHouseNumber]?.checked),
      }));
    }

    return ashtakavargaReport.houses.map((house) => {
      const val = activeBavRow
        ? activeBavRow.bindusByHouse[house.houseNumber - 1]
        : house.savBindus;
      const tier: HouseStrengthTier = activeBavRow
        ? val >= 5
          ? 'strong'
          : val >= 4
            ? 'balanced'
            : 'effort'
        : house.tier;
      const tierLabelHi = activeBavRow
        ? val >= 5
          ? 'प्रबल शुभ'
          : val >= 4
            ? 'संतुलित'
            : 'न्यून बल'
        : house.tierLabelHi;

      return {
        houseNumber: house.houseNumber,
        shortLabel: `भा.${house.houseNumber}`,
        rashiNameHi: house.rashiNameHi,
        domainHi: house.domainHi,
        bindus: val,
        benchmark: benchmarkValue,
        delta: val - benchmarkValue,
        tier,
        tierLabelHi,
        isCheckedIn: Boolean(profileCheckins[house.houseNumber]?.checked),
      };
    });
  }, [
    perspective,
    moonAnalysis,
    ashtakavargaReport,
    activeBavRow,
    benchmarkValue,
    profileCheckins,
  ]);

  const checkedInCount = useMemo(
    () => Object.values(profileCheckins).filter((c) => c.checked).length,
    [profileCheckins]
  );

  // Selected house info for detail drawer
  const selectedLagnaHouse =
    ashtakavargaReport.houses.find((h) => h.houseNumber === selectedHouseNum) ??
    ashtakavargaReport.houses[0];

  const selectedChandraHouse =
    moonAnalysis.chandraHouses.find((h) => h.chandraHouseNumber === selectedHouseNum) ??
    moonAnalysis.chandraHouses[0];

  const activeCheckinHouseKey =
    perspective === 'moon' ? selectedChandraHouse.lagnaHouseNumber : selectedLagnaHouse.houseNumber;

  const activeCheckin = profileCheckins[activeCheckinHouseKey];

  const handleToggleCheckin = (houseKey: number) => {
    setCheckinStore((prev) => {
      const currentProfileMap = { ...(prev[activeProfileId] ?? {}) };
      const existing = currentProfileMap[houseKey];
      currentProfileMap[houseKey] = {
        checked: !existing?.checked,
        note: existing?.note ?? '',
        updatedAt: new Date().toISOString(),
      };
      const next = { ...prev, [activeProfileId]: currentProfileMap };
      saveCheckinStore(next);
      return next;
    });
  };

  const handleSaveCheckinNote = (e: React.FormEvent) => {
    e.preventDefault();
    setCheckinStore((prev) => {
      const currentProfileMap = { ...(prev[activeProfileId] ?? {}) };
      currentProfileMap[activeCheckinHouseKey] = {
        checked: true,
        note: noteDraft.trim(),
        updatedAt: new Date().toISOString(),
      };
      const next = { ...prev, [activeProfileId]: currentProfileMap };
      saveCheckinStore(next);
      return next;
    });
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2200);
  };

  // Theme-synced hex colors from Swarna Patra (Light) & Sandhya Deep (Dark)
  const palette = isDarkMode
    ? {
        strong: '#8ED4BF',
        balanced: '#FEB95F',
        effort: '#FFB3B4',
        grid: '#574142',
        axis: '#DEBFBF',
        refLine: '#FEB95F',
        selectedStroke: '#E7E2DA',
      }
    : {
        strong: '#003E32',
        balanced: '#855400',
        effort: '#6E091C',
        grid: '#DEBFBF',
        axis: '#574142',
        refLine: '#855400',
        selectedStroke: '#1D1C17',
      };

  const getBarColor = (tier: HouseStrengthTier) => {
    if (tier === 'strong') return palette.strong;
    if (tier === 'balanced') return palette.balanced;
    return palette.effort;
  };

  return (
    <section
      aria-label="अष्टकवर्ग १२-भाव मानक रिपोर्ट"
      className="rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low p-gutter-lg flex flex-col gap-gutter-lg"
    >
      {/* Header & Perspective Switch */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-md border-b border-light-outline-variant dark:border-dark-outline-variant pb-gutter-md">
        <div className="flex flex-col gap-1">
          <span className="font-body text-label-sm text-light-secondary dark:text-dark-secondary">
            पाराशरी अष्टकवर्ग मानक विश्लेषण · ३३७ कुल बिंदु
          </span>
          <h2 className="font-headline text-headline-md text-light-on-surface dark:text-dark-on-surface">
            अष्टकवर्ग १२-भाव मानक चार्ट एवं गोचर चेक-इन
          </h2>
          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
            {perspective === 'lagna'
              ? `लग्न (${kundali.lagnaRashiNameHi}) से केंद्र औसत ${ashtakavargaReport.kendraAvg.toFixed(1)} · त्रिकोण औसत ${ashtakavargaReport.trikonaAvg.toFixed(1)} · अति सबल भाव ${ashtakavargaReport.strongHouses.length}`
              : `चन्द्र राशि (${moonAnalysis.moonRashiNameHi}) से केंद्र औसत ${moonAnalysis.chandraKendraAvg.toFixed(1)} · त्रिकोण औसत ${moonAnalysis.chandraTrikonaAvg.toFixed(1)} · मानक रेखा २८ बिंदु`}
          </p>
        </div>

        {/* Perspective Segmented Control + Check-in Progress */}
        <div className="flex flex-wrap items-center gap-gutter-sm shrink-0">
          <span className="font-mono text-label-sm tabular-nums text-light-tertiary dark:text-dark-tertiary">
            गोचर चेक-इन: {checkedInCount}/12 भाव
          </span>
          <div
            role="group"
            aria-label="अष्टकवर्ग आधार चुनें"
            className="inline-flex rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-0.5"
          >
            <button
              type="button"
              onClick={() => setPerspective('lagna')}
              className={`px-gutter-md py-1.5 rounded text-label-sm transition-colors whitespace-nowrap shrink-0 ${
                perspective === 'lagna'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-medium'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              लग्न से (D1)
            </button>
            <button
              type="button"
              onClick={() => {
                setPerspective('moon');
                setSelectedPlanet('sav');
              }}
              className={`px-gutter-md py-1.5 rounded text-label-sm transition-colors whitespace-nowrap shrink-0 ${
                perspective === 'moon'
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-medium'
                  : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              चन्द्र राशि से
            </button>
          </div>
        </div>
      </header>

      {/* SAV / BAV Selector Bar (shown in Lagna perspective) */}
      {perspective === 'lagna' && (
        <div
          className="flex items-center gap-1.5 flex-wrap pb-1"
          role="group"
          aria-label="सर्वाष्टकवर्ग व भिन्नाष्टकवर्ग ग्रह चयन"
        >
          <button
            type="button"
            onClick={() => setSelectedPlanet('sav')}
            className={`px-gutter-md py-1.5 rounded text-label-sm transition-colors whitespace-nowrap shrink-0 ${
              selectedPlanet === 'sav'
                ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-medium'
                : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
            }`}
          >
            सर्वाष्टकवर्ग (३३७)
          </button>
          {ashtakavargaReport.planetRows.map((row) => (
            <button
              key={row.key}
              type="button"
              onClick={() => setSelectedPlanet(row.key)}
              className={`px-gutter-sm py-1.5 rounded text-label-sm transition-colors whitespace-nowrap shrink-0 ${
                selectedPlanet === row.key
                  ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary font-medium'
                  : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-light-on-surface-variant dark:text-dark-on-surface-variant hover:text-light-on-surface dark:hover:text-dark-on-surface'
              }`}
            >
              {row.symbol} {row.nameHi} ({row.totalBindus})
            </button>
          ))}
        </div>
      )}

      {/* Recharts 12-House Bar Chart vs Classical 28-Bindu Benchmark */}
      <div className="flex flex-col gap-gutter-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
          <span>
            {isBavMode && activeBavRow
              ? `${activeBavRow.symbol} ${activeBavRow.nameHi} भिन्नाष्टकवर्ग · मानक रेखा ४ बिंदु (अधिकतम ८)`
              : perspective === 'moon'
                ? `चन्द्र लग्न (${moonAnalysis.moonRashiNameHi}) सापेक्ष सर्वाष्टकवर्ग · मानक रेखा २८ बिंदु`
                : 'द्वादश भाव सर्वाष्टकवर्ग · शास्त्रीय २८-बिंदु मानक रेखा (किसी भी स्तंभ पर क्लिक करें)'}
          </span>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-body text-label-sm">
            <span className="text-light-tertiary dark:text-dark-tertiary">
              ■ अति सबल ({isBavMode ? '≥५' : '≥३०'})
            </span>
            <span className="text-light-secondary dark:text-dark-secondary">
              ■ संतुलित ({isBavMode ? '४' : '२५–२९'})
            </span>
            <span className="text-light-primary dark:text-dark-primary">
              ■ श्रमसाध्य ({isBavMode ? '≤३' : '≤२४'})
            </span>
          </div>
        </div>

        <div className="w-full h-[270px] rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low/60 dark:bg-dark-surface-container/60 p-gutter-sm">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={chartData}
              margin={{ top: 18, right: 16, left: -12, bottom: 4 }}
              onClick={(state) => {
                const payload = (state as { activePayload?: Array<{ payload?: ChartBarDatum }> })
                  ?.activePayload?.[0]?.payload;
                if (payload?.houseNumber) {
                  setSelectedHouseNum(payload.houseNumber);
                }
              }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke={palette.grid}
                strokeOpacity={0.55}
              />
              <XAxis
                dataKey="shortLabel"
                tick={{ fill: palette.axis, fontSize: 11 }}
                axisLine={{ stroke: palette.grid }}
                tickLine={false}
              />
              <YAxis
                domain={[0, maxY]}
                tick={{ fill: palette.axis, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{
                  fill: isDarkMode ? 'rgba(254, 185, 95, 0.08)' : 'rgba(133, 84, 0, 0.08)',
                }}
                content={<BenchmarkTooltip isBav={isBavMode} />}
              />
              <ReferenceLine
                y={benchmarkValue}
                stroke={palette.refLine}
                strokeDasharray="5 4"
                strokeWidth={1.6}
                label={{
                  value: isBavMode ? 'मानक ४' : 'मानक २८ बिंदु',
                  position: 'insideTopRight',
                  fill: palette.refLine,
                  fontSize: 11,
                }}
              />
              <Bar dataKey="bindus" radius={[3, 3, 0, 0]} maxBarSize={34} className="cursor-pointer">
                {chartData.map((entry) => {
                  const isSelected = entry.houseNumber === selectedHouseNum;
                  return (
                    <Cell
                      key={entry.houseNumber}
                      fill={getBarColor(entry.tier)}
                      fillOpacity={isSelected ? 1 : 0.82}
                      stroke={isSelected ? palette.selectedStroke : 'none'}
                      strokeWidth={isSelected ? 1.75 : 0}
                    />
                  );
                })}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 12-House Interactive Selector Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-gutter-sm">
        {chartData.map((item) => {
          const isSelected = selectedHouseNum === item.houseNumber;
          const deltaSign = item.delta > 0 ? `+${item.delta}` : `${item.delta}`;
          return (
            <button
              key={item.houseNumber}
              type="button"
              onClick={() => setSelectedHouseNum(item.houseNumber)}
              className={`text-left p-gutter-sm rounded border transition-colors flex flex-col gap-1 ${
                isSelected
                  ? 'border-light-primary dark:border-dark-primary bg-light-surface-container-low dark:bg-dark-surface-container'
                  : 'border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low hover:bg-light-surface-container-low dark:hover:bg-dark-surface-container'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                  भाव {item.houseNumber} · {item.rashiNameHi}
                </span>
                {item.isCheckedIn && (
                  <span
                    className="material-symbols-outlined text-[14px] text-light-tertiary dark:text-dark-tertiary shrink-0"
                    title="गोचर चेक-इन दर्ज"
                    aria-label="चेक-इन पूर्ण"
                  >
                    check_circle
                  </span>
                )}
              </div>

              <div className="flex items-baseline justify-between gap-1 font-mono tabular-nums">
                <span
                  className={`text-title-md font-semibold ${
                    item.tier === 'strong'
                      ? 'text-light-tertiary dark:text-dark-tertiary'
                      : item.tier === 'effort'
                        ? 'text-light-error dark:text-dark-error'
                        : 'text-light-secondary dark:text-dark-secondary'
                  }`}
                >
                  {item.bindus}
                </span>
                <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {deltaSign}
                </span>
              </div>

              <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                {item.domainHi}
              </span>
            </button>
          );
        })}
      </div>

      {/* Selected House Deep Breakdown + Local Check-in Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg pt-gutter-md border-t border-light-outline-variant dark:border-dark-outline-variant items-start">
        {/* Left 7 cols: House Reading + 7-Planet BAV or Moon Auspicious Activities */}
        <div className="lg:col-span-7 flex flex-col gap-gutter-md">
          {perspective === 'lagna' ? (
            <>
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    {selectedLagnaHouse.titleHi} ({selectedLagnaHouse.rashiNameHi})
                  </h3>
                  <span className="font-mono text-title-sm tabular-nums text-light-primary dark:text-dark-primary">
                    {selectedLagnaHouse.savBindus} बिंदु · {selectedLagnaHouse.tierLabelHi}
                  </span>
                </div>
                <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {selectedLagnaHouse.outcomeHi}
                </p>
              </div>

              {/* Per-Planet 7-Graha BAV Contribution Breakdown */}
              <div className="flex flex-col gap-1.5">
                <span className="font-body text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  इस भाव में सप्तग्रह भिन्नाष्टकवर्ग योगदान (अधिकतम ८ बिंदु प्रति ग्रह)
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-gutter-xs">
                  {selectedLagnaHouse.planetScores.map((ps) => (
                    <div
                      key={ps.key}
                      className="px-gutter-sm py-2 rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col items-center text-center gap-0.5"
                    >
                      <span className="font-body text-label-sm text-light-on-surface dark:text-dark-on-surface">
                        {ps.symbol} {ps.nameHi}
                      </span>
                      <span
                        className={`font-mono text-title-sm tabular-nums font-semibold ${
                          ps.bindus >= 5
                            ? 'text-light-tertiary dark:text-dark-tertiary'
                            : ps.bindus <= 2
                              ? 'text-light-error dark:text-dark-error'
                              : 'text-light-secondary dark:text-dark-secondary'
                        }`}
                      >
                        {ps.bindus}/8
                      </span>
                      <span className="font-body text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                        {ps.supportLabelHi}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-title text-title-lg text-light-on-surface dark:text-dark-on-surface">
                    चन्द्र से भाव {selectedChandraHouse.chandraHouseNumber} ·{' '}
                    {selectedChandraHouse.rashiNameHi}
                  </h3>
                  <span className="font-mono text-title-sm tabular-nums text-light-primary dark:text-dark-primary">
                    {selectedChandraHouse.savBindus} बिंदु · चन्द्र BAV {selectedChandraHouse.moonBavBindus}/8
                  </span>
                </div>
                <span className="font-body text-label-sm text-light-secondary dark:text-dark-secondary">
                  {selectedChandraHouse.domainTitleHi} · {selectedChandraHouse.tierLabelHi}
                </span>
                <p className="font-body text-body-sm text-light-on-surface dark:text-dark-on-surface leading-relaxed mt-1">
                  {selectedChandraHouse.interpretationHi}
                </p>
              </div>

              <div className="flex flex-col gap-1.5 pt-gutter-xs border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
                <span className="font-title text-title-sm text-light-tertiary dark:text-dark-tertiary">
                  इस भाव के शुभ कार्य एवं अनुशंसाएँ
                </span>
                <ul className="flex flex-col gap-1.5 text-body-sm text-light-on-surface dark:text-dark-on-surface">
                  {selectedChandraHouse.auspiciousActivitiesHi.map((act, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span
                        aria-hidden="true"
                        className="text-light-tertiary dark:text-dark-tertiary font-mono tabular-nums"
                      >
                        ✓
                      </span>
                      <span>{act}</span>
                    </li>
                  ))}
                </ul>
                <p className="font-body text-label-sm text-light-secondary dark:text-dark-secondary mt-1">
                  मुख्य संकेत: {selectedChandraHouse.cautionOrFocusHi}
                </p>
              </div>
            </>
          )}

          {/* Plain-Language Meaning & Daily-Life Implementation for Selected House */}
          {(() => {
            const activeHouseNumber =
              perspective === 'moon'
                ? selectedChandraHouse.chandraHouseNumber
                : selectedLagnaHouse.houseNumber;
            const activeSavVal =
              perspective === 'moon'
                ? selectedChandraHouse.savBindus
                : selectedLagnaHouse.savBindus;
            const activeBavVal = activeBavRow
              ? activeBavRow.bindusByHouse[selectedLagnaHouse.houseNumber - 1]
              : 4;
            const houseGuide = getAshtakavargaHouseGuide(
              activeHouseNumber,
              activeSavVal,
              isBavMode,
              activeBavVal
            );
            return (
              <div className="rounded border border-light-tertiary/30 dark:border-dark-tertiary/30 bg-light-tertiary/6 dark:bg-dark-tertiary/10 p-3 flex flex-col gap-1 text-body-sm">
                <span className="font-title text-title-sm text-light-tertiary dark:text-dark-tertiary">
                  दैनिक जीवन में उपयोग
                </span>
                <p className="text-light-on-surface dark:text-dark-on-surface leading-relaxed">
                  {houseGuide.plainMeaningHi}
                </p>
                <p className="text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
                  <strong>दैनिक कदम: </strong>
                  {houseGuide.dailyLifeStepHi}
                </p>
              </div>
            );
          })()}

          {/* Classical Wealth Balance (11th vs 12th) */}
          <p className="font-body text-body-sm text-light-tertiary dark:text-dark-tertiary pt-gutter-xs border-t border-light-outline-variant/60 dark:border-dark-outline-variant/60">
            {perspective === 'moon'
              ? moonAnalysis.overallMoonSummaryHi
              : ashtakavargaReport.incomeVsExpenseHi}
          </p>
        </div>

        {/* Right 5 cols: Local Ashtakavarga Gochar Check-in Card */}
        <aside className="lg:col-span-5 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container p-gutter-md flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-title text-title-md text-light-on-surface dark:text-dark-on-surface">
              भाव {activeCheckinHouseKey} गोचर चेक-इन
            </h3>
            <button
              type="button"
              onClick={() => handleToggleCheckin(activeCheckinHouseKey)}
              className={`inline-flex items-center gap-1 px-gutter-sm py-1 rounded text-label-sm transition-colors whitespace-nowrap shrink-0 ${
                activeCheckin?.checked
                  ? 'bg-light-tertiary dark:bg-dark-tertiary text-light-on-tertiary dark:text-dark-on-tertiary'
                  : 'border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                {activeCheckin?.checked ? 'check_circle' : 'radio_button_unchecked'}
              </span>
              <span>{activeCheckin?.checked ? 'चेक-इन पूर्ण' : 'चिह्नित करें'}</span>
            </button>
          </div>

          <p className="font-body text-body-sm text-light-on-surface-variant dark:text-dark-on-surface-variant leading-relaxed">
            जब कोई प्रमुख ग्रह (शनि, गुरु या सूर्य) इस राशि में गोचर करे, तो यहाँ अपना वास्तविक अनुभव सहेजें। यह स्थानीय रूप से तुरंत सहेजा जाता है।
          </p>

          <form onSubmit={handleSaveCheckinNote} className="flex flex-col gap-gutter-xs">
            <label htmlFor={`av-note-${activeCheckinHouseKey}`} className="sr-only">
              भाव {activeCheckinHouseKey} गोचर अनुभव नोट
            </label>
            <textarea
              id={`av-note-${activeCheckinHouseKey}`}
              rows={2}
              maxLength={240}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              placeholder="उदा. इस भाव में गुरु गोचर के दौरान कार्यक्षेत्र में नया अवसर मिला..."
              className="w-full px-gutter-sm py-2 rounded border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-body-sm text-light-on-surface dark:text-dark-on-surface placeholder:text-light-on-surface-variant/70 dark:placeholder:text-dark-on-surface-variant/70 resize-none"
            />
            <div className="flex items-center justify-between gap-2">
              <span className="font-body text-label-sm text-light-tertiary dark:text-dark-tertiary">
                {savedNotice
                  ? 'चेक-इन नोट सहेजा गया'
                  : activeCheckin?.updatedAt
                    ? `अंतिम अपडेट: ${new Date(activeCheckin.updatedAt).toLocaleDateString('hi-IN')}`
                    : 'अभी कोई नोट नहीं'}
              </span>
              <button
                type="submit"
                className="px-gutter-md py-1.5 rounded bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-sm hover:opacity-95 transition-opacity whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
              >
                नोट सहेजें
              </button>
            </div>
          </form>
        </aside>
      </div>

      {/* Embedded Reusable 5-Tab Deep Analysis Panel for Ashtakavarga */}
      {!isHidden('deep-analysis') && <VedicDeepAnalysisPanel sectionId="ashtakavarga" compact />}
    </section>
  );
};
