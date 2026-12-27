import React from 'react';

/** थीम का छोटा नक्शा: क्या कहाँ है। रंग आसपास से आता है। */
export const ThemeSketch: React.FC<{ id: string; className?: string }> = ({ id, className }) => {
  const [a, b, t] = ['var(--app-sun)', 'var(--app-card)', 'currentColor'];
  const rows = (y: number, n: number) => Array.from({ length: n }, (_, i) => <path key={i} d={`M8 ${y + i * 7}h36`} stroke={t} strokeOpacity="0.35" strokeWidth="3" />);
  const art: Record<string, React.ReactNode> = {
    copper: <><circle cx="26" cy="31" r="16" fill={b} stroke={a} strokeWidth="1.5" /><circle cx="26" cy="31" r="10" stroke={a} strokeWidth="3" strokeDasharray="12 6" />{rows(56, 3)}<path d="M1 78h50" stroke={t} strokeOpacity="0.3" /><rect x="6" y="81" width="10" height="7" rx="2" fill={a} /></>,
    violet: <><path d="M9 12l9-5 9 7 14-6" stroke={a} />{[[9, 12], [18, 7], [27, 14], [41, 8]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.6" fill={a} />)}<rect x="7" y="25" width="38" height="24" rx="5" fill={b} stroke={t} strokeOpacity="0.3" /><rect x="11" y="40" width="30" height="5" rx="2" fill={a} />{rows(56, 3)}<rect x="7" y="78" width="38" height="9" rx="4.500" fill={b} stroke={t} strokeOpacity="0.4" /><circle cx="15" cy="82.500" r="2" fill={a} /></>,
    gold: <><circle cx="26" cy="24" r="13" stroke="currentColor" strokeWidth="1.500" /><path d="M26 14v20M16 24h20" stroke="currentColor" />{rows(48, 4)}<path d="M1 80h50" stroke={t} strokeOpacity="0.4" /><circle cx="26" cy="79" r="6" fill="currentColor" /></>,
    classic: <><path d="M10 30a16 16 0 0 1 32 0" stroke={t} strokeWidth="3" /><circle cx="33" cy="16" r="3.500" fill="var(--app-sun)" />{[40, 50, 60].map((y) => <React.Fragment key={y}><rect x="7" y={y} width="16" height="8" fill={t} fillOpacity="0.55" /><rect x="23" y={y} width="22" height="8" fill={t} fillOpacity="0.15" /></React.Fragment>)}<path d="M1 78h50M7 84h7M22 84h7M37 84h7" stroke={t} strokeOpacity="0.4" strokeWidth="2" /></>,
  };
  return <svg viewBox="0 0 52 92" className={className} fill="none" aria-hidden="true"><rect x="0.75" y="0.75" width="50.500" height="90.500" rx="6" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.500" />{art[id]}</svg>;
};
