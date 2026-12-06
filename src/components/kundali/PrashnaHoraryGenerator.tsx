import React from 'react';
import { PanchangData } from '../../lib/vedicPanchang';
import { AppLanguageMode } from '../../lib/i18n';
import { PrashnaHoraryWheelWidget } from './PrashnaHoraryWheelWidget';

interface PrashnaHoraryGeneratorProps {
  panchang: PanchangData;
  languageMode: AppLanguageMode;
}

export const PrashnaHoraryGenerator: React.FC<PrashnaHoraryGeneratorProps> = ({
  languageMode,
}) => {
  return (
    <div className="flex flex-col gap-6 max-w-4xl mx-auto w-full">
      <PrashnaHoraryWheelWidget languageMode={languageMode} />
    </div>
  );
};
