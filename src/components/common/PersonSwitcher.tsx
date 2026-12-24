import React, { lazy, Suspense, useState } from 'react';
import { createPortal } from 'react-dom';
import { Pencil } from 'lucide-react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { cn } from '../../lib/utils';

const KundaliAddModal = lazy(() => import('../kundali/KundaliAddModal').then((m) => ({ default: m.KundaliAddModal })));

/** हेडर में: किसकी कुंडली चल रही है (सिर्फ़ नाम) और उसके आगे बदलने या नया जोड़ने की पेंसिल */
export const PersonSwitcher: React.FC<{ className?: string; onEdit?: () => void }> = ({ className, onEdit }) => {
  const { languageMode } = useAppSettings();
  const { savedProfiles, activeProfileId, selectFamilyProfile, profile } = useUserProfile();
  const [open, setOpen] = useState(false);
  const isEn = languageMode === 'en';
  const editLabel = isEn ? 'Change birth details or add a person' : 'जन्म विवरण बदलें या नया व्यक्ति जोड़ें';
  return (
    <div data-person-switcher className={cn('flex items-center gap-1 min-w-0', className)}>
      <select
        aria-label={isEn ? 'Choose person' : 'व्यक्ति चुनें'}
        value={activeProfileId}
        onChange={(e) => selectFamilyProfile(e.target.value)}
        className="min-w-0 flex-1 max-w-[220px] h-11 pl-1.5 pr-0 sm:px-3 rounded-xl border border-border bg-card text-sm font-bold text-foreground truncate cursor-pointer"
      >
        {savedProfiles.map((p) => (
          <option key={p.id} value={p.id}>
            {p.name || p.relationHi}
          </option>
        ))}
      </select>
      <button
        type="button"
        onClick={onEdit ?? (() => setOpen(true))}
        aria-label={editLabel}
        title={editLabel}
        className="w-9 sm:w-11 h-11 shrink-0 rounded-xl bg-theme-700 hover:bg-theme-800 text-white inline-flex items-center justify-center transition-colors"
      >
        <Pencil className="w-4 h-4" aria-hidden="true" />
      </button>
      {/* हेडर की धुंधली परत के अंदर पॉपअप कट जाता है, इसलिए पेज पर सबसे ऊपर */}
      {open && createPortal(
        <Suspense fallback={null}>
          <KundaliAddModal isOpen initialMode={profile.isDefault ? 'single' : 'edit'} languageMode={languageMode} onClose={() => setOpen(false)} hideMatchmaking />
        </Suspense>,
        document.body
      )}
    </div>
  );
};
