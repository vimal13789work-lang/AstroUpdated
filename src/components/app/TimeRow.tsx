/** समय की तालिका की एक पंक्ति: बाएँ रंगीन नाम और दीया, दाएँ घड़ी और समय। दीया जला = अच्छा, बुझा = टालें। */
import React from 'react';
import { AlarmClock } from 'lucide-react';
import { cn } from '../../lib/utils';
import { useAppSettings } from '../../context/AppSettingsContext';

export type RowLook = 'good' | 'avoid' | 'neutral';
/** रंग हर थीम में एक ही मतलब: हरा अच्छा, लाल टालें, धूसर सामान्य */
export const ROW_COLOR: Record<RowLook, string> = { good: 'bg-go', avoid: 'bg-stop', neutral: 'bg-[#50545E]' };

export const Diya: React.FC<{ look: RowLook; className?: string }> = ({ look, className }) => (
  <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
    {look === 'avoid' ? (
      <path d="M24 29c-1-4 3-6 1-10" fill="none" stroke="#3A0B10" strokeWidth="3" strokeLinecap="round" />
    ) : (
      <g transform={look === 'neutral' ? 'translate(24 29) scale(.62) translate(-24 -29)' : undefined}>
        <path d="M24 2c1 8 9 12 9 20a9 9 0 0 1-18 0c0-6 7-10 9-20z" fill="#FFF3D6" />
        <path d="M24 6.500c1 6 7 10 7 16a7 7 0 0 1-14 0c0-5 5.500-8.500 7-16z" fill="#FF8A1F" />
        <path d="M24 15c.6 3.500 3.600 5 3.600 8.500a3.600 3.600 0 0 1-7.200 0c0-3 2.800-5 3.600-8.500z" fill="#FFE27A" />
      </g>
    )}
    <path d="M3 28c4 3 38 3 42 0 0 8-6 14-14 14.500V45H17v-2.500C9 42 3 36 3 28z" fill="#FFB52E" stroke="#FFF3D6" strokeWidth="1.800" strokeLinejoin="round" />
    <ellipse cx="24" cy="28.500" rx="19" ry="3.400" fill="#7A2412" />
    <path d="M9 34c4 3 26 3 30 0" fill="none" stroke="#C9541B" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

/** राहुकाल का मुख; बाकी टालने वाले समय पर निषेध का निशान */
export const AvoidMark: React.FC<{ rahu?: boolean; className?: string }> = ({ rahu, className }) =>
  rahu ? (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path d="M12 20C4 17 3 9 6 3c1 6 5 9 11 10zM36 20c8-3 9-11 6-17-1 6-5 9-11 10z" fill="#2C1A3A" stroke="#F3D9A0" strokeWidth="1.500" strokeLinejoin="round" />
      <path d="M24 8c10 0 14 7 14 16S31 45 24 45 10 33 10 24 14 8 24 8z" fill="#5E7FD6" stroke="#1B1530" strokeWidth="2" />
      <path d="M10 22c1-9 6-14 14-14s13 5 14 14c-3-5-8-7-14-7s-11 2-14 7z" fill="#1B1530" />
      <path d="M24 10c2.500 3 2.500 6 0 9-2.500-3-2.500-6 0-9z" fill="#FF8A1F" />
      <path d="M14.500 23.500l7 2.500M33.500 23.500l-7 2.500" stroke="#1B1530" strokeWidth="2.200" strokeLinecap="round" />
      <circle cx="18.500" cy="28" r="2.300" fill="#FFF" /><circle cx="29.500" cy="28" r="2.300" fill="#FFF" /><circle cx="18.800" cy="28.200" r="1.100" fill="#B90F41" /><circle cx="29.200" cy="28.200" r="1.100" fill="#B90F41" />
      <path d="M16 35.500c3-2.500 5-1.500 8-1.500s5-1 8 1.500c-2 1.500-4.500 1-8 1s-6 .5-8-1z" fill="#1B1530" /><path d="M20.500 39.500h7" stroke="#B90F41" strokeWidth="2" strokeLinecap="round" />
    </svg>
  ) : (
    <svg viewBox="0 0 48 48" className={className} aria-hidden="true">
      <path d="M24 3l18 10.500v21L24 45 6 34.500v-21z" fill="#D21F2B" stroke="#FFD9C9" strokeWidth="3" strokeLinejoin="round" />
      <path d="M16.500 16.500l15 15M31.500 16.500l-15 15" stroke="#FFF" strokeWidth="5.500" strokeLinecap="round" />
    </svg>
  );

interface RowProps { look: RowLook; name: string; word: string; time: string; note?: string; mark?: React.ReactNode; now?: boolean; past?: boolean }
const BlockRow: React.FC<RowProps> = ({ look, name, word, time, note, mark, now, past }) => (
  <span className="grid min-h-[68px] w-full grid-cols-[45%_1fr] items-stretch text-left">
    <span className={cn('flex min-w-0 items-center gap-1.5 border-r border-line py-2 pl-3.5 pr-2 text-white', ROW_COLOR[look])}>
      <span className="min-w-0 flex-1"><span className="block text-[1.0625rem] font-bold leading-snug">{name}</span><span className="block text-[0.9375rem] font-medium leading-snug">{word}</span></span>
      <Diya look={look} className="h-9 w-9 shrink-0" />
    </span>
    <span className={cn('flex min-w-0 items-center gap-1.5 py-2 pl-2 pr-1.5', now && 'bg-tint shadow-[inset_0_0_0_3px_var(--app-sun)]')}>
      <AlarmClock className="h-5 w-5 shrink-0 text-dim max-[359px]:hidden" aria-hidden="true" />
      <span className="min-w-0 flex-1"><strong className={cn('block whitespace-nowrap text-[min(1.1875rem,4.900vw)] font-bold leading-snug tabular-nums', past && 'text-dim')}>{time}</strong>{note && <span className="block text-[0.875rem] leading-snug text-dim">{note}</span>}</span>
      {mark}
    </span>
  </span>
);

const LINE: Record<RowLook, readonly [string, string]> = { good: ['bg-go-lit', 'text-go-lit'], avoid: ['bg-stop-lit', 'text-stop-lit'], neutral: ['bg-dim/50', 'text-dim'] };
/** src/themes की थीमों में: पतली पंक्ति, बाएँ रंग की रेखा, कोई चित्र नहीं */
const SlimRow: React.FC<RowProps> = ({ look, name, word, time, note, now, past }) => (
  <span className={cn('flex min-h-[54px] w-full items-stretch gap-2.5 py-2 pl-3 pr-3 text-left', now && 'bg-tint', past && 'opacity-60')}>
    <span aria-hidden="true" className={cn('w-[3px] shrink-0 rounded-sm', LINE[look][0])} />
    <span className="min-w-0 flex-1"><strong className="block text-base font-semibold leading-snug">{name}</strong>{note && <span className="block text-[0.875rem] leading-snug text-dim">{note}</span>}</span>
    <span className="shrink-0 text-right"><strong className="block whitespace-nowrap text-base font-semibold leading-snug tabular-nums">{time}</strong><span className={cn('block text-[0.875rem] font-medium leading-snug', LINE[look][1])}>{word}</span></span>
  </span>
);

export const TimeRow: React.FC<RowProps> = (props) => (useAppSettings().look ? <SlimRow {...props} /> : <BlockRow {...props} />);
