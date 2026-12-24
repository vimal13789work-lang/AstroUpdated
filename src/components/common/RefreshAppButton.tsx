import React, { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { refreshToLatest } from '../../lib/appUpdate';

/** सबसे ऊपर का रिफ्रेश बटन: एक बार दबाने पर साइट का सबसे नया वर्शन */
export const RefreshAppButton: React.FC<{ className?: string }> = ({ className = 'w-11 h-11' }) => {
  const { languageMode } = useAppSettings();
  const isEn = languageMode === 'en';
  const [state, setState] = useState<'idle' | 'busy' | 'offline'>('idle');

  const onClick = async () => {
    setState('busy');
    if ((await refreshToLatest()) === 'offline') {
      setState('offline');
      window.setTimeout(() => setState('idle'), 4000);
    }
  };

  const label = isEn ? 'Refresh to the latest version' : 'रिफ्रेश करें, नया वर्शन लाएँ';
  return (
    <>
      <button
        type="button"
        onClick={() => void onClick()}
        disabled={state === 'busy'}
        aria-label={label}
        title={label}
        className={`${className} shrink-0 rounded-full border border-border bg-card text-theme-700 dark:text-theme-300 hover:bg-muted inline-flex items-center justify-center transition-colors`}
      >
        <RefreshCw className={`w-[18px] h-[18px] ${state === 'busy' ? 'animate-spin' : ''}`} aria-hidden="true" />
      </button>
      {state === 'offline' && (
        <div
          role="status"
          className="fixed top-2 inset-x-2 z-[200] mx-auto max-w-md rounded-xl bg-stone-900 text-white shadow-lg px-3 py-3 text-sm"
        >
          {isEn
            ? 'Could not reach the site. Check your internet and try again.'
            : 'साइट तक पहुँच नहीं पाए। इंटरनेट देखकर दोबारा दबाएँ।'}
        </div>
      )}
    </>
  );
};
