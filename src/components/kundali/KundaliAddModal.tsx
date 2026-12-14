import React, { useEffect, useState } from 'react';
import { INDIAN_CITIES } from '../../data/indianCities';
import {
  useUserProfile,
  type FamilyRelationHi,
} from '../../context/UserProfileContext';
import type { AppLanguageMode } from '../../lib/i18n';

export type KundaliModalMode = 'single' | 'matchmaking' | 'edit';

interface KundaliAddModalProps {
  isOpen: boolean;
  initialMode: KundaliModalMode;
  languageMode: AppLanguageMode;
  onClose: () => void;
  onJumpToMatchmaking?: () => void;
}

const RELATION_OPTIONS: { value: FamilyRelationHi; labelEn: string; labelHi: string }[] = [
  { value: 'स्वयं', labelEn: 'Self (स्वयं)', labelHi: 'स्वयं' },
  { value: 'जीवनसाथी', labelEn: 'Spouse / Partner (जीवनसाथी)', labelHi: 'जीवनसाथी' },
  { value: 'संतान', labelEn: 'Child (संतान)', labelHi: 'संतान' },
  { value: 'माता', labelEn: 'Mother (माता)', labelHi: 'माता' },
  { value: 'पिता', labelEn: 'Father (पिता)', labelHi: 'पिता' },
  { value: 'परिवारजन', labelEn: 'Family / Other (परिवारजन)', labelHi: 'परिवारजन' },
];

export const KundaliAddModal: React.FC<KundaliAddModalProps> = ({
  isOpen,
  initialMode,
  languageMode,
  onClose,
  onJumpToMatchmaking,
}) => {
  const {
    savedProfiles,
    activeProfileId,
    selectFamilyProfile,
    addFamilyProfile,
    updateFamilyProfile,
    deleteFamilyProfile,
    birthCity,
  } = useUserProfile();

  const isEn = languageMode === 'en';
  const [mode, setMode] = useState<KundaliModalMode>(initialMode);

  // Single user add form state
  const [singleName, setSingleName] = useState('');
  const [singleRelation, setSingleRelation] = useState<FamilyRelationHi>('परिवारजन');
  const [singleDate, setSingleDate] = useState('1996-05-14');
  const [singleTime, setSingleTime] = useState('09:15');
  const [singleCityId, setSingleCityId] = useState(birthCity.id);
  const [singleGotra, setSingleGotra] = useState('');
  const [singleTarget, setSingleTarget] = useState<'primary' | 'partner'>('primary');

  // Matchmaking partner add form state
  const [partnerName, setPartnerName] = useState('');
  const [partnerDate, setPartnerDate] = useState('1997-04-22');
  const [partnerTime, setPartnerTime] = useState('10:15');
  const [partnerCityId, setPartnerCityId] = useState(birthCity.id);

  // Edit existing profile state
  const [editProfileId, setEditProfileId] = useState(activeProfileId);
  const [editName, setEditName] = useState('');
  const [editRelation, setEditRelation] = useState<FamilyRelationHi>('स्वयं');
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editCityId, setEditCityId] = useState(birthCity.id);
  const [editGotra, setEditGotra] = useState('');

  // Sync mode and form defaults when modal opens
  useEffect(() => {
    if (!isOpen) return;
    setMode(initialMode);
    setSingleName('');
    setSingleRelation('परिवारजन');
    setSingleCityId(birthCity.id);
    setSingleGotra('');
    setSingleTarget('primary');
    setPartnerName('');
    setPartnerCityId(birthCity.id);
    setEditProfileId(activeProfileId);
  }, [isOpen, initialMode, activeProfileId, birthCity.id]);

  // Populate edit form whenever editProfileId changes
  useEffect(() => {
    if (!isOpen) return;
    const target =
      savedProfiles.find((p) => p.id === editProfileId) ?? savedProfiles[0];
    if (!target) return;
    setEditName(target.name === 'मेरी कुंडली' && target.isDefault ? '' : target.name);
    setEditRelation(target.relationHi || 'स्वयं');
    setEditDate(target.birthDateStr);
    setEditTime(target.birthTimeStr);
    setEditCityId(target.cityId);
    setEditGotra(target.gotra || '');
  }, [isOpen, editProfileId, savedProfiles]);

  // Close on Escape
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmitSingle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!singleName.trim()) return;
    addFamilyProfile(
      {
        name: singleName.trim(),
        relationHi: singleTarget === 'partner' ? 'जीवनसाथी' : singleRelation,
        birthDateStr: singleDate,
        birthTimeStr: singleTime,
        cityId: singleCityId,
        gotra: singleGotra.trim(),
      },
      {
        makeActive: singleTarget === 'primary',
        setAsPartner: singleTarget === 'partner',
      }
    );
    onClose();
  };

  const handleSubmitMatchmaking = (e: React.FormEvent) => {
    e.preventDefault();
    if (!partnerName.trim()) return;
    addFamilyProfile(
      {
        name: partnerName.trim(),
        relationHi: 'जीवनसाथी',
        birthDateStr: partnerDate,
        birthTimeStr: partnerTime,
        cityId: partnerCityId,
      },
      {
        makeActive: false,
        setAsPartner: true,
      }
    );
    onClose();
    onJumpToMatchmaking?.();
  };

  const handleSubmitEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editProfileId) return;
    updateFamilyProfile(editProfileId, {
      name: editName.trim() || (isEn ? 'My Kundali' : 'मेरी कुंडली'),
      relationHi: editRelation,
      birthDateStr: editDate,
      birthTimeStr: editTime,
      cityId: editCityId,
      gotra: editGotra.trim(),
    });
    onClose();
  };

  const activePrimary =
    savedProfiles.find((p) => p.id === activeProfileId) ?? savedProfiles[0];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/50 backdrop-blur-xs print:hidden"
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'Janmkundali Add & Matchmaking' : 'जन्मकुंडली जोड़ें एवं मिलान'}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low shadow-2xl overflow-hidden flex flex-col max-h-[90dvh]">
        {/* Modal Header */}
        <header className="flex items-center justify-between gap-3 px-4 sm:px-5 py-3.5 sm:py-4 border-b border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-lg bg-light-primary/15 dark:bg-dark-primary/20 text-light-primary dark:text-dark-primary flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[18px]" aria-hidden="true">
                person_add
              </span>
            </span>
            <div className="min-w-0">
              <h2 className="font-headline text-title-md text-light-on-surface dark:text-dark-on-surface leading-tight truncate">
                {isEn ? 'Janmkundali & Matchmaking' : 'जन्मकुंडली जोड़ें एवं मिलान'}
              </h2>
              <p className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant truncate">
                {isEn
                  ? 'Add single horoscope, matchmaking partner, or edit birth details'
                  : 'नई कुंडली जोड़ें, मिलान साथी जोड़ें या जन्म विवरण संपादित करें'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close' : 'बंद करें'}
            className="w-9 h-9 rounded-lg flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
          >
            <span className="material-symbols-outlined text-[20px]" aria-hidden="true">
              close
            </span>
          </button>
        </header>

        {/* Unified 3-Mode Tab Bar */}
        <div
          className="grid grid-cols-3 gap-1 p-2 bg-light-surface-container-low/60 dark:bg-dark-surface-container/60 border-b border-light-outline-variant dark:border-dark-outline-variant"
          role="tablist"
        >
          {(
            [
              {
                id: 'single' as const,
                icon: 'person_add',
                labelEn: 'Add Kundali',
                labelHi: 'नई कुंडली',
              },
              {
                id: 'matchmaking' as const,
                icon: 'favorite',
                labelEn: 'Matchmaking',
                labelHi: 'कुंडली मिलान',
              },
              {
                id: 'edit' as const,
                icon: 'edit_calendar',
                labelEn: 'Edit Saved',
                labelHi: 'संपादित करें',
              },
            ]
          ).map((tab) => {
            const active = mode === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setMode(tab.id)}
                className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors ${
                  active
                    ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary shadow-xs font-semibold'
                    : 'text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high'
                }`}
              >
                <span className="material-symbols-outlined text-[15px]" aria-hidden="true">
                  {tab.icon}
                </span>
                <span className="truncate">{isEn ? tab.labelEn : tab.labelHi}</span>
              </button>
            );
          })}
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-5 overflow-y-auto overscroll-contain">
          {/* MODE 1: Single User Horoscope Add */}
          {mode === 'single' && (
            <form onSubmit={handleSubmitSingle} className="flex flex-col gap-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? 'Full Name *' : 'पूरा नाम *'}
                  </span>
                  <input aria-label="Enter name"
                    type="text"
                    value={singleName}
                    onChange={(e) => setSingleName(e.target.value)}
                    placeholder={isEn ? 'e.g. Aarav Sharma' : 'जैसे: आरव शर्मा'}
                    required
                    autoFocus
                    className="px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-body-sm text-light-on-surface dark:text-dark-on-surface"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? 'Relation' : 'संबंध'}
                  </span>
                  <select aria-label="Select option"
                    value={singleRelation}
                    onChange={(e) => setSingleRelation(e.target.value as FamilyRelationHi)}
                    className="px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-body-sm text-light-on-surface dark:text-dark-on-surface"
                  >
                    {RELATION_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {isEn ? opt.labelEn : opt.labelHi}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? 'Birth Date *' : 'जन्म तिथि *'}
                  </span>
                  <input aria-label="Select date"
                    type="date"
                    value={singleDate}
                    onChange={(e) => setSingleDate(e.target.value)}
                    required
                    className="px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container font-mono tabular-nums text-body-sm text-light-on-surface dark:text-dark-on-surface"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? 'Birth Time *' : 'जन्म समय *'}
                  </span>
                  <input aria-label="Select time"
                    type="time"
                    value={singleTime}
                    onChange={(e) => setSingleTime(e.target.value)}
                    required
                    className="px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container font-mono tabular-nums text-body-sm text-light-on-surface dark:text-dark-on-surface"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? 'Birth City *' : 'जन्म स्थान *'}
                  </span>
                  <select aria-label="Select city"
                    value={singleCityId}
                    onChange={(e) => setSingleCityId(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-body-sm text-light-on-surface dark:text-dark-on-surface"
                  >
                    {INDIAN_CITIES.map((city) => (
                      <option key={city.id} value={city.id}>
                        {isEn ? (city.nameEn ?? city.nameHi) : `${city.nameHi} (${city.stateHi})`}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? 'Gotra (Optional)' : 'गोत्र (वैकल्पिक)'}
                  </span>
                  <input aria-label="Input in Kundali Add Modal"
                    type="text"
                    value={singleGotra}
                    onChange={(e) => setSingleGotra(e.target.value)}
                    placeholder={isEn ? 'e.g. Kashyap' : 'जैसे: कश्यप'}
                    className="px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-body-sm text-light-on-surface dark:text-dark-on-surface"
                  />
                </label>
              </div>

              {/* Select where to assign this new horoscope */}
              <div className="flex flex-col gap-1.5 pt-1">
                <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                  {isEn ? 'After saving, set as:' : 'सहेजने के बाद चुनें:'}
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setSingleTarget('primary')}
                    className={`px-3 py-2 rounded-lg border text-xs font-medium text-left transition-colors ${
                      singleTarget === 'primary'
                        ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary font-semibold'
                        : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    {isEn ? 'Primary User (Dropdown 1)' : 'प्राथमिक कुंडली (ड्रॉपडाउन १)'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSingleTarget('partner')}
                    className={`px-3 py-2 rounded-lg border text-xs font-medium text-left transition-colors ${
                      singleTarget === 'partner'
                        ? 'border-light-primary dark:border-dark-primary bg-light-primary/10 dark:bg-dark-primary/15 text-light-primary dark:text-dark-primary font-semibold'
                        : 'border-light-outline-variant dark:border-dark-outline-variant text-light-on-surface dark:text-dark-on-surface'
                    }`}
                  >
                    {isEn ? 'Partner (Dropdown 2)' : 'मिलान साथी (ड्रॉपडाउन २)'}
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
                >
                  {isEn ? 'Cancel' : 'रद्द करें'}
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md font-medium hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    add
                  </span>
                  <span>{isEn ? 'Add Janmkundali' : 'जन्मकुंडली जोड़ें'}</span>
                </button>
              </div>
            </form>
          )}

          {/* MODE 2: Matchmaking Partner Add */}
          {mode === 'matchmaking' && (
            <form onSubmit={handleSubmitMatchmaking} className="flex flex-col gap-4">
              {/* Person 1 (Primary User) Selection Summary */}
              <div className="p-3 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-label-sm text-light-primary dark:text-dark-primary font-semibold uppercase">
                    {isEn ? '1. Primary Account (Var)' : '१. प्राथमिक कुंडली (वर)'}
                  </span>
                  <span className="font-mono tabular-nums text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {activePrimary?.birthDateStr} · {activePrimary?.birthTimeStr}
                  </span>
                </div>
                <select aria-label="Select profile"
                  value={activeProfileId}
                  onChange={(e) => selectFamilyProfile(e.target.value)}
                  className="px-2.5 py-1.5 rounded-md border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container-low text-body-sm text-light-on-surface dark:text-dark-on-surface"
                >
                  {savedProfiles.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name} {m.relationHi ? `· ${m.relationHi}` : ''} ({m.birthDateStr})
                    </option>
                  ))}
                </select>
              </div>

              {/* Person 2 (Partner) Horoscope Form */}
              <div className="flex flex-col gap-2.5">
                <span className="text-label-sm text-light-secondary dark:text-dark-secondary font-semibold uppercase">
                  {isEn ? '2. Add Partner Horoscope (Vadhu)' : '२. साथी की जन्मकुंडली जोड़ें (वधू)'}
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="sm:col-span-2 flex flex-col gap-1">
                    <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isEn ? 'Partner Name *' : 'साथी का नाम *'}
                    </span>
                    <input aria-label="Enter name"
                      type="text"
                      value={partnerName}
                      onChange={(e) => setPartnerName(e.target.value)}
                      placeholder={isEn ? 'e.g. Ananya Verma' : 'जैसे: अनन्या वर्मा'}
                      required
                      autoFocus
                      className="px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-body-sm text-light-on-surface dark:text-dark-on-surface"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isEn ? 'Birth Date *' : 'जन्म तिथि *'}
                    </span>
                    <input aria-label="Select date"
                      type="date"
                      value={partnerDate}
                      onChange={(e) => setPartnerDate(e.target.value)}
                      required
                      className="px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container font-mono tabular-nums text-body-sm text-light-on-surface dark:text-dark-on-surface"
                    />
                  </label>

                  <label className="flex flex-col gap-1">
                    <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isEn ? 'Birth Time *' : 'जन्म समय *'}
                    </span>
                    <input aria-label="Select time"
                      type="time"
                      value={partnerTime}
                      onChange={(e) => setPartnerTime(e.target.value)}
                      required
                      className="px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container font-mono tabular-nums text-body-sm text-light-on-surface dark:text-dark-on-surface"
                    />
                  </label>

                  <label className="sm:col-span-2 flex flex-col gap-1">
                    <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                      {isEn ? 'Birth City *' : 'जन्म स्थान *'}
                    </span>
                    <select aria-label="Select city"
                      value={partnerCityId}
                      onChange={(e) => setPartnerCityId(e.target.value)}
                      className="px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-body-sm text-light-on-surface dark:text-dark-on-surface"
                    >
                      {INDIAN_CITIES.map((city) => (
                        <option key={city.id} value={city.id}>
                          {isEn ? (city.nameEn ?? city.nameHi) : `${city.nameHi} (${city.stateHi})`}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-end gap-2 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
                >
                  {isEn ? 'Cancel' : 'रद्द करें'}
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md font-medium hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
                >
                  <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                    favorite
                  </span>
                  <span>{isEn ? 'Save & Match Kundali' : 'जोड़ें और मिलान देखें'}</span>
                </button>
              </div>
            </form>
          )}

          {/* MODE 3: Edit Saved Horoscope */}
          {mode === 'edit' && (
            <form onSubmit={handleSubmitEdit} className="flex flex-col gap-4">
              {savedProfiles.length > 1 && (
                <label className="flex flex-col gap-1">
                  <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? 'Select Horoscope to Edit' : 'संपादित करने के लिए कुंडली चुनें'}
                  </span>
                  <select aria-label="Select profile"
                    value={editProfileId}
                    onChange={(e) => setEditProfileId(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-body-sm text-light-on-surface dark:text-dark-on-surface"
                  >
                    {savedProfiles.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.name} {m.relationHi ? `· ${m.relationHi}` : ''} ({m.birthDateStr})
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex flex-col gap-1">
                  <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? 'Full Name *' : 'पूरा नाम *'}
                  </span>
                  <input aria-label="Enter name"
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder={isEn ? 'Enter name' : 'नाम लिखें'}
                    required
                    className="px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-body-sm text-light-on-surface dark:text-dark-on-surface"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? 'Relation' : 'संबंध'}
                  </span>
                  <select aria-label="Select option"
                    value={editRelation}
                    onChange={(e) => setEditRelation(e.target.value as FamilyRelationHi)}
                    className="px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-body-sm text-light-on-surface dark:text-dark-on-surface"
                  >
                    {RELATION_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {isEn ? opt.labelEn : opt.labelHi}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? 'Birth Date *' : 'जन्म तिथि *'}
                  </span>
                  <input aria-label="Select date"
                    type="date"
                    value={editDate}
                    onChange={(e) => setEditDate(e.target.value)}
                    required
                    className="px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container font-mono tabular-nums text-body-sm text-light-on-surface dark:text-dark-on-surface"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? 'Birth Time *' : 'जन्म समय *'}
                  </span>
                  <input aria-label="Select time"
                    type="time"
                    value={editTime}
                    onChange={(e) => setEditTime(e.target.value)}
                    required
                    className="px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container font-mono tabular-nums text-body-sm text-light-on-surface dark:text-dark-on-surface"
                  />
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? 'Birth City *' : 'जन्म स्थान *'}
                  </span>
                  <select aria-label="Select city"
                    value={editCityId}
                    onChange={(e) => setEditCityId(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-body-sm text-light-on-surface dark:text-dark-on-surface"
                  >
                    {INDIAN_CITIES.map((city) => (
                      <option key={city.id} value={city.id}>
                        {isEn ? (city.nameEn ?? city.nameHi) : `${city.nameHi} (${city.stateHi})`}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="flex flex-col gap-1">
                  <span className="text-label-sm text-light-on-surface-variant dark:text-dark-on-surface-variant">
                    {isEn ? 'Gotra (Optional)' : 'गोत्र (वैकल्पिक)'}
                  </span>
                  <input aria-label="Input in Kundali Add Modal"
                    type="text"
                    value={editGotra}
                    onChange={(e) => setEditGotra(e.target.value)}
                    placeholder={isEn ? 'e.g. Kashyap' : 'जैसे: कश्यप'}
                    className="px-3 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container text-body-sm text-light-on-surface dark:text-dark-on-surface"
                  />
                </label>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-light-outline-variant dark:border-dark-outline-variant">
                {savedProfiles.length > 1 ? (
                  <button
                    type="button"
                    onClick={() => {
                      deleteFamilyProfile(editProfileId);
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-lg text-label-sm text-light-error dark:text-dark-error hover:bg-light-error/10 dark:hover:bg-dark-error/10 transition-colors"
                  >
                    <span className="material-symbols-outlined text-[16px]" aria-hidden="true">
                      delete
                    </span>
                    <span>{isEn ? 'Delete' : 'हटाएँ'}</span>
                  </button>
                ) : (
                  <span />
                )}

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2 rounded-lg border border-light-outline-variant dark:border-dark-outline-variant text-label-md text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container-high dark:hover:bg-dark-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60 transition-colors"
                  >
                    {isEn ? 'Cancel' : 'रद्द करें'}
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-lg bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary text-label-md font-medium hover:opacity-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary/60 dark:focus-visible:ring-dark-primary/60"
                  >
                    {isEn ? 'Save Changes' : 'परिवर्तन सहेजें'}
                  </button>
                </div>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
