import React, { useEffect, useState } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { APP_UPDATE_EVENT, isUpdateReady } from '../../lib/appUpdate';

/** नया वर्शन आ चुका है, पर व्यक्ति बीच में कुछ कर रहा है: खुद ताज़ा करने का बटन */
export const AppUpdateNotice: React.FC = () => {
  const { languageMode } = useAppSettings();
  const isEn = languageMode === 'en';
  const [show, setShow] = useState(isUpdateReady);

  useEffect(() => {
    const on = () => setShow(true);
    window.addEventListener(APP_UPDATE_EVENT, on);
    return () => window.removeEventListener(APP_UPDATE_EVENT, on);
  }, []);

  if (!show) return null;
  return (
    <div
      role="status"
      data-app-update
      className="fixed top-2 inset-x-2 z-[200] mx-auto max-w-md rounded-xl bg-stone-900 text-white shadow-lg px-3 py-2 flex items-center justify-between gap-3 text-sm"
    >
      <span>{isEn ? 'A new version of the app is ready.' : 'ऐप का नया वर्शन आ गया है।'}</span>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="shrink-0 min-h-[44px] px-3 rounded-lg bg-amber-500 text-stone-900 font-bold"
      >
        {isEn ? 'Refresh' : 'ताज़ा करें'}
      </button>
    </div>
  );
};
