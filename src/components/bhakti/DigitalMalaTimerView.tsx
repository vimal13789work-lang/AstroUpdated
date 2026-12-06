import React from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { InteractiveJapaCounterWidget } from './InteractiveJapaCounterWidget';
import { PoojaDhyanaTimerPanel } from './PoojaDhyanaTimerPanel';

export const DigitalMalaTimerView: React.FC = () => {
  const { languageMode } = useAppSettings();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start w-full">
      <div className="lg:col-span-7">
        <InteractiveJapaCounterWidget languageMode={languageMode} />
      </div>
      <div className="lg:col-span-5">
        <PoojaDhyanaTimerPanel languageMode={languageMode} />
      </div>
    </div>
  );
};
