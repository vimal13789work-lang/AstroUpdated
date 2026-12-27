import React, { useEffect, useMemo, useState } from 'react';
import { BellRing } from 'lucide-react';
import type { CityLocation } from '../../data/indianCities';
import { useAppSettings } from '../../context/AppSettingsContext';
import { buildAlerts, loadAlerts, pushProblem, testAlert, turnOffAlerts, turnOnAlerts, type AlertPrefs, type PushProblem } from '../../lib/pushAlerts';
import { PLANET_NAMES_EN, PLANET_NAMES_HI } from '../../lib/jyotishCore';
import { clockWord } from '../../lib/simpleDay';
import { Switch } from '../ui';
import { BigButton, Panel, useSay } from '../app/kit';
import { dayLabel } from '../simple/SimpleToday';
import { PlusPage } from './parts';

export const AlertsPage: React.FC<{ now: Date; city: CityLocation; onClose: () => void }> = ({ now, city, onClose }) => {
  const { isEn, say, num } = useSay();
  const { goldLook } = useAppSettings();
  const [saved, setSaved] = useState(loadAlerts);
  const [prefs, setPrefs] = useState<AlertPrefs>(saved.prefs);
  const [problem, setProblem] = useState<PushProblem | null>(pushProblem);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const day = now.toDateString();
  const next = useMemo(() => buildAlerts(now, city, prefs, 12, isEn).filter((e) => e.tag !== 'renew').slice(0, 4), [day, city, prefs, isEn]); // eslint-disable-line react-hooks/exhaustive-deps
  const none = !prefs.rahu && !prefs.abhijit && !prefs.festival && !prefs.planets?.length;

  const apply = async (p: AlertPrefs) => {
    setBusy(true);
    setNote('');
    // बटन दबा हुआ दिखे, फिर 45 दिन की गिनती
    const bad = await turnOnAlerts(city, p, isEn);
    setProblem(bad);
    setSaved(loadAlerts());
    setBusy(false);
    if (!bad) setNote(say('सूचना चालू है।', 'Alerts are on.'));
  };
  const save = (p: AlertPrefs) => {
    setPrefs(p);
    if (saved.on && (p.rahu || p.abhijit || p.festival || p.planets?.length)) void apply(p);
  };
  const change = (key: 'rahu' | 'abhijit' | 'festival', on: boolean) => save({ ...prefs, [key]: on });
  useEffect(() => setProblem(pushProblem()), []);

  const help: Record<PushProblem, string> = {
    'install-first': say('iPhone पर पहले ऐप को होम स्क्रीन पर लगाएँ: नीचे Share दबाएँ, फिर "Add to Home Screen"। वहाँ से खोलकर यही पन्ना दोबारा खोलें।', 'On iPhone, first add the app to your Home Screen: tap Share, then "Add to Home Screen". Open it from there and come back to this page.'),
    unsupported: say('इस ब्राउज़र में सूचना नहीं चलती। Chrome में खोलें।', 'This browser does not support alerts. Open the app in Chrome.'),
    denied: say('फ़ोन ने सूचना रोकी हुई है। ब्राउज़र की साइट सेटिंग में Notifications को Allow करें, फिर लौटें।', 'Notifications are blocked. Allow them in your browser’s site settings, then come back.'),
    offline: say('सूचना चालू नहीं हुई। इंटरनेट देखें और दोबारा दबाएँ।', 'Alerts could not be turned on. Check your internet and try again.'),
  };
  const rows: ['rahu' | 'abhijit' | 'festival', string, string][] = [
    ['rahu', say('राहुकाल', 'Rahu Kaal'), num(say('शुरू होने से 10 मिनट पहले', '10 minutes before it starts'))],
    ['festival', say('व्रत और त्योहार', 'Fasts and festivals'), num(say('एक दिन पहले, शाम 7 बजे', 'The day before, at 7 PM'))],
    ['abhijit', say('अभिजित मुहूर्त', 'Abhijit Muhurat'), say('शुरू होते ही', 'As it starts')],
  ];
  return (
    <PlusPage gold={goldLook} title={say('समय की सूचना', 'Time alerts')} hint={say('ऐप बंद हो तब भी फ़ोन पर आएगी।', 'They arrive even when the app is closed.')} onClose={onClose}>
      <Panel className="py-1.5">
        {rows.map(([key, name, when]) => (
          <label key={key} className="flex min-h-[64px] items-center justify-between gap-3 border-b border-line last:border-0">
            <span><span className="block text-lg font-semibold leading-snug">{name}</span><span className="block text-base leading-snug text-dim">{when}</span></span>
            <Switch checked={prefs[key]} disabled={busy} onCheckedChange={(on) => change(key, on)} aria-label={name} />
          </label>
        ))}
        {!!prefs.planets?.length && (
          <label className="flex min-h-[64px] items-center justify-between gap-3">
            <span><span className="block text-lg font-semibold leading-snug">{say('आसमान के ग्रह', 'Planets in the sky')}</span><span className="block text-base leading-snug text-dim">{prefs.planets.map((k) => (isEn ? PLANET_NAMES_EN[k] : PLANET_NAMES_HI[k])).join(', ')}</span></span>
            <Switch checked disabled={busy} onCheckedChange={() => save({ ...prefs, planets: [] })} aria-label={say('आसमान के ग्रह', 'Planets in the sky')} />
          </label>
        )}
      </Panel>
      {problem && <p role="alert" className="rounded-2xl border border-line bg-tint p-4 text-lg leading-snug">{help[problem]}</p>}
      {!saved.on && problem !== 'install-first' && problem !== 'unsupported' && (
        <BigButton look="sun" disabled={busy || none} onClick={() => void apply(prefs)}><BellRing className="h-5 w-5" aria-hidden="true" />{busy ? say('चालू हो रही है…', 'Turning on…') : say('सूचना चालू करें', 'Turn on alerts')}</BigButton>
      )}
      {saved.on && (
        <div className="grid grid-cols-2 gap-2.5">
          <BigButton look="solid" className="px-2 text-base" disabled={busy} onClick={async () => { setBusy(true); setNote((await testAlert(isEn)) ? say('अभी एक सूचना भेजी है।', 'A test alert was just sent.') : say('जाँच वाली सूचना नहीं गई। थोड़ी देर बाद देखें।', 'The test alert was not sent. Try again later.')); setBusy(false); }}>{say('भेजकर देखें', 'Send a test')}</BigButton>
          <BigButton look="soft" className="px-2 text-base" disabled={busy} onClick={async () => { setBusy(true); await turnOffAlerts(); setSaved(loadAlerts()); setNote(say('सूचना बंद कर दी।', 'Alerts are off.')); setBusy(false); }}>{say('बंद करें', 'Turn off')}</BigButton>
        </div>
      )}
      {note && <p role="status" className="text-center text-lg">{note}</p>}
      {next.length > 0 && (
        <Panel title={say('आगे क्या आएगा', 'Coming up')}>
          <ul className="divide-y divide-line">
            {next.map((e) => {
              const d = new Date(e.at);
              return <li key={`${e.tag}${e.at}`} className="py-2.5"><strong className="block text-lg font-semibold leading-snug">{num(e.title)}</strong><span className="block text-base text-dim">{num(`${dayLabel(d, isEn)}, ${clockWord(d.getHours() * 60 + d.getMinutes(), isEn)}`)}</span></li>;
            })}
          </ul>
        </Panel>
      )}
      <p className="text-base leading-snug text-dim">{say('सर्वर पर सिर्फ़ समय और यही शब्द जाते हैं। आपका नाम या जन्म विवरण नहीं जाता।', 'Only the times and these words go to our server. Your name and birth details do not.')}</p>
    </PlusPage>
  );
};
