/** स्वर्ण रात थीम के अपने चित्र: सब यहीं SVG में बने हैं */
import React, { useId } from 'react';
import { cn } from '../../lib/utils';
import { useAppSettings } from '../../context/AppSettingsContext';

const Gold: React.FC<{ id: string }> = ({ id }) => (
  <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stopColor="#FFF3CC" />
    <stop offset="0.45" stopColor="#D9B96C" />
    <stop offset="1" stopColor="#8C6B2E" />
  </linearGradient>
);

/** शीर्षक के दोनों ओर की नक़्क़ाशी */
const Rule: React.FC<{ flip?: boolean }> = ({ flip }) => (
  <svg viewBox="0 0 120 14" className={cn('h-3.5 min-w-0 max-w-[120px] flex-1', flip && '-scale-x-100')} preserveAspectRatio="xMaxYMid slice" fill="none" stroke="#C9A55A" aria-hidden="true">
    <path d="M4 7H88M4 7l5-2.500v5z" strokeWidth="1" fill="#C9A55A" />
    <path d="M90 7l6-5 6 5-6 5zM98 7l6-5 6 5-6 5zM106 7l6-5 6 5-6 5z" strokeWidth="1" />
  </svg>
);
export const GoldHeading: React.FC<{ children: React.ReactNode; hint?: string; as?: 'h1' | 'h2' }> = ({ children, hint, as: Tag = 'h2' }) => { const { look, goldLook } = useAppSettings(); return look || !goldLook ? (
  <div className="flex items-baseline justify-between gap-3 pt-1.5"><Tag className="text-xl font-semibold leading-snug text-text">{children}</Tag>{hint && <span className="text-right text-[0.9375rem] leading-snug text-dim">{hint}</span>}</div>
) : (
  <div className="pt-3 text-center">
    <div className="flex items-center justify-center gap-3">
      <Rule />
      <Tag className="max-w-[70%] text-[1.5rem] font-semibold leading-snug text-text">{children}</Tag>
      <Rule flip />
    </div>
    {hint && <p className="mt-0.5 text-base leading-snug text-dim">{hint}</p>}
  </div>
); };
export const GoldLine: React.FC<{ className?: string }> = ({ className }) => <div aria-hidden="true" className={cn('h-px w-full bg-[linear-gradient(90deg,transparent,#8A7038_20%,#F3DFA6_50%,#8A7038_80%,transparent)]', className)} />;

/** बारह राशियों के चिह्न, 100 के खाने में */
export const SIGN = [
  'M50 84V44C50 24 40 16 30 18C19 20 18 34 28 38M50 44C50 24 60 16 70 18C81 20 82 34 72 38',
  'M50 42a21 21 0 1 0 .1 0M24 16C28 34 38 42 50 42C62 42 72 34 76 16',
  'M24 20C41 28 59 28 76 20M24 80C41 72 59 72 76 80M40 26V74M60 26V74',
  'M34 34a10 10 0 1 0 .1 0M66 46a10 10 0 1 0 .1 0M24 42C28 22 60 16 82 32M76 58C72 78 40 84 18 68',
  'M32 48a11 11 0 1 0 .1 0M41 52C32 36 34 18 52 18C70 18 72 36 63 50C56 62 53 82 67 82C75 82 78 76 78 70',
  'M18 26C25 26 27 30 27 36V74M27 36C29 25 43 25 43 36V74M43 36C45 25 59 25 59 36V70C59 81 68 87 78 86M59 46C66 35 81 40 78 54C75 67 63 76 50 83',
  'M18 80H82M18 62H39C27 53 28 28 50 28C72 28 73 53 61 62H82',
  'M16 26C23 26 25 30 25 36V74M25 36C27 25 41 25 41 36V74M41 36C43 25 57 25 57 36V68C57 79 66 83 80 77M80 77L68 72M80 77L76 89',
  'M22 78L78 22M52 22H78V48M32 46L54 68',
  'M18 26C27 26 31 34 31 44V66M31 44C33 26 51 25 51 42V68C51 81 45 87 36 87M51 62C53 47 77 47 77 62C77 77 55 77 51 62',
  'M16 46L30 34L42 46L56 34L68 46L84 34M16 68L30 56L42 68L56 56L68 68L84 56',
  'M28 16C44 36 44 64 28 84M72 16C56 36 56 64 72 84M22 50H78',
];
/** सोने का राशि चिह्न, चमकते घेरे में */
export const RashiEmblem: React.FC<{ rashi: number; className?: string }> = ({ rashi, className }) => {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 220 220" className={className} aria-hidden="true">
      <defs>
        <Gold id={`${id}g`} />
        <radialGradient id={`${id}h`}><stop offset="0" stopColor="#D08A2E" stopOpacity="0.75" /><stop offset="0.6" stopColor="#8A5316" stopOpacity="0.28" /><stop offset="1" stopColor="#8A5316" stopOpacity="0" /></radialGradient>
      </defs>
      <circle cx="110" cy="110" r="110" fill={`url(#${id}h)`} />
      <g fill="none" stroke={`url(#${id}g)`}>
        <circle cx="110" cy="110" r="84" strokeWidth="2.5" />
        <circle cx="110" cy="110" r="74" strokeWidth="1" strokeDasharray="1.500 6" strokeLinecap="round" />
        {Array.from({ length: 12 }, (_, i) => <path key={i} d="M110 26C104 19 104 12 110 5C116 12 116 19 110 26Z" fill={i === 0 ? '#FFF3CC' : '#2A2010'} strokeWidth="1.4" transform={`rotate(${i * 30} 110 110)`} />)}
      </g>
      <g transform="translate(57 57) scale(1.06)" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d={SIGN[rashi]} stroke="#1A0F02" strokeOpacity="0.65" strokeWidth="11" transform="translate(1.6 2.6)" />
        <path d={SIGN[rashi]} stroke="#6E5120" strokeWidth="9.500" />
        <path d={SIGN[rashi]} stroke={`url(#${id}g)`} strokeWidth="7.500" />
        <path d={SIGN[rashi]} stroke="#FFFBEA" strokeOpacity="0.75" strokeWidth="1.500" transform="translate(-1.4 -1.6)" />
      </g>
    </svg>
  );
};

/** पूछने का निशान: आठ पंखुड़ी का सूर्य-कमल */
export const LotusMark: React.FC<{ className?: string }> = ({ className }) => {
  const id = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden="true">
      <defs><Gold id={`${id}g`} /><radialGradient id={`${id}b`}><stop offset="0" stopColor="#4A2A56" /><stop offset="1" stopColor="#150E22" /></radialGradient></defs>
      <circle cx="40" cy="40" r="38" fill={`url(#${id}b)`} stroke={`url(#${id}g)`} strokeWidth="3" />
      <circle cx="40" cy="40" r="32.500" fill="none" stroke="#C9A55A" strokeWidth="1" strokeDasharray="1 4" strokeLinecap="round" />
      {Array.from({ length: 8 }, (_, i) => <path key={i} d="M40 40C33 32 33 21 40 14C47 21 47 32 40 40Z" fill={`url(#${id}g)`} fillOpacity={i % 2 ? 0.45 : 1} stroke="#3A2A0C" strokeWidth="0.700" transform={`rotate(${i * 45} 40 40)`} />)}
      <circle cx="40" cy="40" r="5.500" fill="#1A1430" stroke={`url(#${id}g)`} strokeWidth="1.600" />
    </svg>
  );
};

/** पूजा की थाली */
export const ThaliArt: React.FC<{ className?: string }> = ({ className }) => {
  const id = useId().replace(/:/g, '');
  const flower = (x: number, y: number, r: number, a: string, b: string) => (
    <g key={x}>
      {Array.from({ length: 10 }, (_, i) => <circle key={i} cx={x + r * 0.72 * Math.cos((i * Math.PI) / 5)} cy={y + r * 0.6 * Math.sin((i * Math.PI) / 5)} r={r * 0.36} fill={a} />)}
      <ellipse cx={x} cy={y} rx={r * 0.7} ry={r * 0.58} fill={b} />
    </g>
  );
  return (
    <svg viewBox="0 0 160 130" className={className} aria-hidden="true">
      <defs><Gold id={`${id}g`} /><radialGradient id={`${id}f`}><stop offset="0" stopColor="#FFD983" stopOpacity="0.8" /><stop offset="1" stopColor="#FFB02E" stopOpacity="0" /></radialGradient></defs>
      <path d="M92 74L88 22M100 74L102 20" stroke="#B4763A" strokeWidth="2" strokeLinecap="round" />
      <path d="M88 20C82 12 94 9 88 2M102 18C108 10 98 8 103 1" fill="none" stroke="#B9B2A4" strokeOpacity="0.6" strokeWidth="1.600" strokeLinecap="round" />
      <ellipse cx="80" cy="96" rx="76" ry="26" fill="#6E5120" />
      <ellipse cx="80" cy="90" rx="76" ry="26" fill={`url(#${id}g)`} />
      <ellipse cx="80" cy="87" rx="64" ry="19" fill="#3A2A0C" />
      <ellipse cx="80" cy="89" rx="62" ry="17" fill="#B48C42" />
      <circle cx="46" cy="66" r="24" fill={`url(#${id}f)`} />
      <path d="M26 84C28 97 62 97 66 82C54 88 38 88 26 84Z" fill={`url(#${id}g)`} stroke="#5A4216" strokeWidth="0.800" />
      <path d="M46 84C38 76 44 68 46 60C48 68 54 76 46 84Z" fill="#FFC54A" /><path d="M46 83C42 78 45 73 46 69C47 73 50 78 46 83Z" fill="#FFF6D8" />
      {flower(112, 84, 12, '#E8751A', '#F59A2E')}{flower(131, 88, 10, '#F2B21C', '#FFD35A')}
      <ellipse cx="86" cy="98" rx="10" ry="4" fill="#B5281E" />
    </svg>
  );
};
