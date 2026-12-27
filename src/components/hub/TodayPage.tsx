import React from 'react';
import type { CityLocation } from '../../data/indianCities';
import { useAppSettings } from '../../context/AppSettingsContext';
import type { AppRouteState } from '../../lib/appRouter';
import type { PanchangData } from '../../lib/vedicPanchang';
import { GoldToday } from '../gold/GoldToday';
import { LookToday } from '../look/LookToday';
import { SimpleToday } from '../simple/SimpleToday';
import { TodayMore } from './TodayMore';

/** आज: ढाँचा थीम का, नतीजे एक ही; गहराई हर थीम में एक बटन के पीछे */
export const TodayPage: React.FC<{ now: Date; city: CityLocation; moonRashi: number | null; onCity: () => void; onBirth: () => void; onGo: (p: Partial<AppRouteState>) => void; onChat: () => void; onShare: () => void }> = ({ now, city, moonRashi, onCity, onBirth, onGo, onChat, onShare }) => {
  const { look, goldLook } = useAppSettings();
  const p = {
    now,
    city,
    moonRashi,
    onCity,
    onBirth,
    onSettings: () => onGo({ activeTab: 'settings' }),
    onTime: () => onGo({ activeTab: 'time' }),
    onAsk: () => onGo({ activeTab: 'ask' }),
    onOpenAdvanced: () => onGo({ activeTab: 'bhavishya' }),
    more: (panchang: PanchangData, date: Date) => <TodayMore panchang={panchang} date={date} city={city} moonRashi={moonRashi} onGo={onGo} onChat={onChat} onShare={onShare} />,
  };
  return look ? <LookToday look={look} onSky={() => onGo({ activeTab: 'universe' })} {...p} /> : goldLook ? <GoldToday {...p} /> : <SimpleToday {...p} />;
};
