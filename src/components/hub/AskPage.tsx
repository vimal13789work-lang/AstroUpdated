import React from 'react';
import { MessageCircleQuestion } from 'lucide-react';
import type { CityLocation } from '../../data/indianCities';
import { useAppSettings } from '../../context/AppSettingsContext';
import type { AppRouteState } from '../../lib/appRouter';
import { BigButton, TileGrid, useSay } from '../app/kit';
import { GoldAsk } from '../gold/GoldAsk';
import { GoldHeading } from '../gold/art';
import { goTo, useTiles } from '../pro/ProPanchang';
import { SimpleAsk } from '../simple/SimpleAsk';

/** पूछें: सवाल, टैरो, और पूछने के बाकी तरीके */
export const AskPage: React.FC<{ city: CityLocation; onGo: (p: Partial<AppRouteState>) => void; onChat: () => void }> = ({ city, onGo, onChat }) => {
  const { say } = useSay();
  const { look, goldLook } = useAppSettings();
  const tiles = useTiles('ask');
  return (
    <div data-ask-page>
      {look || goldLook ? <GoldAsk city={city} /> : <SimpleAsk city={city} />}
      <div data-stack className={`flex flex-col gap-3 pb-4 ${look ? 'px-3' : 'px-4'}`}>
        <GoldHeading>{say('पूछने के और तरीके', 'Other ways to ask')}</GoldHeading>
        <TileGrid items={tiles} onPick={goTo(onGo)} />
        <BigButton look="solid" onClick={onChat}><MessageCircleQuestion className="h-5 w-5" aria-hidden="true" />{say('ज्योतिषी से पूछें', 'Ask the astrologer')}</BigButton>
      </div>
    </div>
  );
};
