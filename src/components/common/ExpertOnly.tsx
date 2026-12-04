import React from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';

interface ExpertOnlyProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

export const ExpertOnly: React.FC<ExpertOnlyProps> = ({ children, fallback }) => {
  const { uiMode } = useAppSettings();

  if (uiMode !== 'expert') {
    return (
      <>{fallback ?? null}</>
    );
  }

  return <>{children}</>;
};
