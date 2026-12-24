import React from 'react';
import type { MysticTarotCard } from '../../lib/ramalAndOraclesEngine';

type CardKey = MysticTarotCard['symbolKey'];

const SKIN = '#E8B98F';
const INK = '#3B2416';
const GOLD = '#F2B632';

const star = (cx: number, cy: number, r: number, n = 8, inner = 0.42) =>
  Array.from({ length: n * 2 }, (_, i) => {
    const a = (Math.PI * i) / n - Math.PI / 2;
    const d = i % 2 ? r * inner : r;
    return `${(cx + Math.cos(a) * d).toFixed(1)},${(cy + Math.sin(a) * d).toFixed(1)}`;
  }).join(' ');

const Crown: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M-9,0 L-10,-10 L-4,-5 L0,-12 L4,-5 L10,-10 L9,0 Z" fill={GOLD} stroke={INK} strokeWidth="0.8" />
);

/** हर पत्ते का पारंपरिक दृश्य (जैसे ऋषि के हाथ में लालटेन, शक्ति के साथ शेर), अपने अलग रंग में */
const SCENES: Record<CardKey, { bg: string; art: React.ReactNode }> = {
  // सूर्य: चेहरे वाला सूरज, सूरजमुखी, घोड़े पर बच्चा
  sun: {
    bg: '#8FD0EE',
    art: (
      <>
        <polygon points={star(50, 40, 36, 14, 0.66)} fill="#F59A1B" />
        <circle cx="50" cy="40" r="21" fill="#FFD84A" stroke="#D97706" strokeWidth="1.2" />
        <path d="M42,37 h4 M54,37 h4 M43,46 Q50,52 57,46" stroke={INK} strokeWidth="1.8" fill="none" strokeLinecap="round" />
        <rect y="112" width="100" height="38" fill="#5DA645" />
        {[14, 86].map((x) => (
          <g key={x}>
            <path d={`M${x},120 V96`} stroke="#2F6B25" strokeWidth="2.5" />
            <polygon points={star(x, 92, 10, 10, 0.6)} fill="#FBBF24" />
            <circle cx={x} cy="92" r="4" fill="#7A3E12" />
          </g>
        ))}
        <path d="M30,142 V120 Q30,110 42,110 H60 L68,96 L76,99 L73,110 Q72,122 66,124 V142 H61 V126 H37 V142 Z" fill="#FFFFFF" stroke={INK} strokeWidth="1" />
        <path d="M46,112 Q45,97 50,96 Q56,97 55,112 Z" fill="#DC2626" />
        <circle cx="50.5" cy="90" r="6" fill={SKIN} stroke={INK} strokeWidth="0.8" />
        <path d="M44,89 Q50,80 57,89" fill="#8A4B1C" />
      </>
    ),
  },
  // भाग्य चक्र: बड़ा पहिया, ऊपर मुकुट, चारों ओर बादल
  wheel: {
    bg: '#2B4C8C',
    art: (
      <>
        {[[14, 20], [86, 20], [14, 132], [86, 132]].map(([x, y]) => (
          <path key={`${x}${y}`} d={`M${x - 12},${y + 6} q0,-9 8,-8 q4,-8 11,-1 q8,0 6,9 Z`} fill="#D7E3F7" />
        ))}
        <circle cx="50" cy="78" r="36" fill="#E8792B" stroke={GOLD} strokeWidth="4" />
        <circle cx="50" cy="78" r="24" fill="#FBE3B5" stroke={INK} strokeWidth="1" />
        <path d="M50,42 V114 M14,78 H86 M24.5,52.5 L75.5,103.5 M75.5,52.5 L24.5,103.5" stroke={INK} strokeWidth="2" />
        <circle cx="50" cy="78" r="8" fill={GOLD} stroke={INK} strokeWidth="1.2" />
        <Crown x={50} y={39} s={1.25} />
        <path d="M88,62 l5,-10 l4,11 M12,94 l-5,10 l-4,-11" stroke="#FFF" strokeWidth="2.5" fill="none" />
      </>
    ),
  },
  // विजय रथ: तारों वाली छतरी, योद्धा, काला और सफ़ेद घोड़ा
  chariot: {
    bg: '#F3C65B',
    art: (
      <>
        <rect y="124" width="100" height="26" fill="#8A9A4B" />
        <path d="M18,36 Q50,14 82,36 L78,44 H22 Z" fill="#1E3A8A" />
        {[34, 50, 66].map((x) => <polygon key={x} points={star(x, 35, 4, 5)} fill="#FFF" />)}
        <path d="M24,44 V86 M76,44 V86" stroke={INK} strokeWidth="3" />
        <path d="M37,92 V70 Q38,62 50,62 Q62,62 63,70 V92 Z" fill="#B4C4D9" stroke={INK} strokeWidth="1" />
        <circle cx="50" cy="54" r="8" fill={SKIN} stroke={INK} strokeWidth="0.8" />
        <Crown x={50} y={48} s={0.85} />
        <path d="M66,90 V56" stroke="#7C2D12" strokeWidth="2.5" /><polygon points="66,48 62,58 70,58" fill="#DC2626" />
        <rect x="20" y="84" width="60" height="24" rx="4" fill="#B91C1C" stroke={INK} strokeWidth="1.2" />
        <polygon points={star(50, 96, 8, 6)} fill={GOLD} />
        {[[16, '#1F2937', '#FFF'], [58, '#FFFFFF', INK]].map(([x, fill, eye]) => (
          <g key={String(x)} transform={`translate(${x} 104)`}>
            <path d="M3,38 V18 Q3,10 12,10 L16,2 L24,8 L22,18 Q26,22 24,38 Z" fill={String(fill)} stroke={INK} strokeWidth="1" />
            <circle cx="17" cy="9" r="1.4" fill={String(eye)} />
          </g>
        ))}
      </>
    ),
  },
  // ऋषि: बर्फ़ीली चोटी, लाठी, जलती लालटेन
  hermit: {
    bg: '#28395E',
    art: (
      <>
        <polygon points="0,150 0,122 26,100 50,120 76,96 100,118 100,150" fill="#DCE6F2" />
        <circle cx="25" cy="58" r="20" fill="#FFE27A" opacity="0.28" />
        <path d="M36,138 Q34,84 46,58 Q56,44 66,60 Q76,88 74,138 Z" fill="#7B8794" stroke={INK} strokeWidth="1.2" />
        <circle cx="54" cy="58" r="9" fill={SKIN} />
        <path d="M43,60 Q44,42 56,43 Q68,46 66,64 Q62,52 54,51 Q46,52 43,60 Z" fill="#5B6673" />
        <path d="M47,62 Q50,88 57,86 Q63,76 62,61 Q54,69 47,62 Z" fill="#FFF" />
        <path d="M46,78 L27,68" stroke="#7B8794" strokeWidth="8" strokeLinecap="round" />
        <path d="M25,46 V51" stroke={GOLD} strokeWidth="2" />
        <path d="M18,52 H32 L30,68 H20 Z" fill="#3F2A14" /><polygon points={star(25, 60, 6, 6)} fill="#FFE27A" />
        <path d="M80,50 V140" stroke="#A66A2E" strokeWidth="3.5" strokeLinecap="round" />
      </>
    ),
  },
  // रानी: सिंहासन पर मुकुट वाली रानी, गेहूँ और पेड़
  empress: {
    bg: '#F7D98A',
    art: (
      <>
        <rect y="112" width="100" height="38" fill="#7FB04E" />
        {[10, 90].map((x) => <g key={x}><rect x={x - 2} y="70" width="4" height="44" fill="#6B4423" /><ellipse cx={x} cy="62" rx="12" ry="22" fill="#2F7A3D" /></g>)}
        <rect x="26" y="50" width="48" height="76" rx="14" fill="#B91C1C" stroke={INK} strokeWidth="1.2" />
        <path d="M28,138 Q32,84 50,78 Q68,84 72,138 Z" fill="#FFF4F1" stroke={INK} strokeWidth="1" />
        {[[42, 104], [57, 100], [50, 120], [38, 126], [62, 125]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="3" fill="#DB2777" />)}
        <path d="M38,66 Q36,44 50,43 Q64,44 62,66 L60,80 H40 Z" fill="#8A4B1C" />
        <circle cx="50" cy="62" r="9.5" fill={SKIN} />
        <path d="M46,61 h2 M52,61 h2 M47,66 Q50,69 53,66" stroke={INK} strokeWidth="1.2" fill="none" />
        <Crown x={50} y={52} s={1.1} />
        <path d="M68,100 L80,72" stroke={GOLD} strokeWidth="3" /><circle cx="81" cy="69" r="5" fill={GOLD} stroke={INK} strokeWidth="0.8" />
        {[8, 18, 82, 92].map((x) => <path key={x} d={`M${x},148 V126 m0,6 l-4,-5 m4,5 l4,-5 m-4,-1 l-3,-5 m3,5 l3,-5`} stroke="#C98A12" strokeWidth="2" fill="none" />)}
      </>
    ),
  },
  // ध्रुव तारा: आठ तारे, घड़ों से पानी उड़ेलती स्त्री
  star: {
    bg: '#1F5E8C',
    art: (
      <>
        <polygon points={star(50, 30, 22)} fill="#FFE27A" />
        {[[16, 20], [84, 20], [20, 48], [80, 48], [12, 72], [88, 74], [66, 58]].map(([x, y]) => <polygon key={`${x}${y}`} points={star(x, y, 6)} fill="#FFF" />)}
        <path d="M0,118 Q30,104 56,116 V150 H0 Z" fill="#6AA84F" />
        <path d="M50,150 Q48,122 64,118 Q84,112 100,118 V150 Z" fill="#7FD3EE" />
        <path d="M30,128 Q28,104 38,92 Q50,86 54,100 L56,116 L66,122 L64,130 H34 Z" fill="#F2A7B5" stroke={INK} strokeWidth="1" />
        <path d="M36,88 Q34,68 46,68 Q56,70 54,84 Q44,82 40,98 Z" fill="#C9821D" />
        <circle cx="47" cy="78" r="7.5" fill={SKIN} />
        <path d="M52,96 L70,98" stroke={SKIN} strokeWidth="5" strokeLinecap="round" />
        <path d="M68,90 L82,96 L78,106 L66,102 Z" fill="#C2410C" stroke={INK} strokeWidth="0.8" />
        <path d="M80,104 Q86,114 82,128" stroke="#E0F6FF" strokeWidth="4" fill="none" />
        <path d="M34,98 L20,106" stroke={SKIN} strokeWidth="5" strokeLinecap="round" />
        <path d="M22,98 L8,104 L12,114 L24,110 Z" fill="#C2410C" stroke={INK} strokeWidth="0.8" />
        <path d="M11,112 Q8,122 12,134" stroke="#BFEAFB" strokeWidth="4" fill="none" />
      </>
    ),
  },
  // शक्ति: शेर को प्यार से सँभालती स्त्री, सिर पर अनंत चिह्न
  strength: {
    bg: '#F6E27A',
    art: (
      <>
        <polygon points="54,96 78,60 100,92 100,120 54,120" fill="#7C9CC4" />
        <rect y="116" width="100" height="34" fill="#6AA84F" />
        <path d="M36,24 q-10,-9 -10,0 q0,9 10,0 q10,-9 10,0 q0,9 -10,0" stroke="#B45309" strokeWidth="3" fill="none" />
        <path d="M18,140 Q20,76 36,62 Q50,72 50,140 Z" fill="#FFFFFF" stroke={INK} strokeWidth="1" />
        <path d="M24,56 Q22,36 36,35 Q49,37 47,58 L46,72 H27 Z" fill="#D9A21B" />
        <circle cx="36" cy="50" r="9" fill={SKIN} />
        <path d="M32,49 h2 M38,49 h2 M33,54 Q36,57 39,54" stroke={INK} strokeWidth="1.2" fill="none" />
        <path d="M56,142 V118 Q60,106 78,108 Q94,110 94,126 V142 H87 V130 H64 V142 Z" fill="#D9772B" stroke={INK} strokeWidth="1" />
        <polygon points={star(62, 102, 20, 12, 0.76)} fill="#9A3412" />
        <circle cx="62" cy="103" r="12" fill="#EFA03A" stroke={INK} strokeWidth="0.8" />
        <path d="M57,100 h2.5 M65,100 h2.5 M59.5,106 h5 l-2.5,3 Z M58,111 Q62,114 66,111" stroke={INK} strokeWidth="1.3" fill={INK} />
        <path d="M42,74 L58,88" stroke={SKIN} strokeWidth="6" strokeLinecap="round" />
      </>
    ),
  },
  // न्याय: खंभों के बीच बैठा न्यायाधीश, तलवार और तराज़ू
  justice: {
    bg: '#7A4FA3',
    art: (
      <>
        <rect x="6" y="24" width="11" height="116" fill="#D5D9E2" stroke={INK} strokeWidth="1" /><rect x="83" y="24" width="11" height="116" fill="#D5D9E2" stroke={INK} strokeWidth="1" />
        <rect x="2" y="138" width="96" height="12" fill="#9AA3B5" />
        <path d="M26,138 Q28,78 50,70 Q72,78 74,138 Z" fill="#C81E1E" stroke={INK} strokeWidth="1.2" />
        <path d="M44,74 H56 L54,138 H46 Z" fill="#2F7A3D" />
        <path d="M39,58 Q38,42 50,42 Q62,42 61,58 L60,68 H40 Z" fill="#6B4423" />
        <circle cx="50" cy="56" r="9" fill={SKIN} />
        <path d="M46,55 h2 M52,55 h2 M47,61 h6" stroke={INK} strokeWidth="1.2" />
        <Crown x={50} y={47} />
        <path d="M31,100 V34" stroke="#EEF2F7" strokeWidth="4" /><polygon points="29,35 33,35 31,26" fill="#EEF2F7" /><path d="M24,88 H38" stroke={GOLD} strokeWidth="3.5" />
        <path d="M70,82 V72 M56,78 H84 M58,78 l-5,14 h10 Z M82,78 l-5,14 h10 Z" stroke={GOLD} strokeWidth="1.8" fill="none" />
        <path d="M52,92 Q58,99 64,92 Z M76,92 Q82,99 88,92 Z" fill={GOLD} />
      </>
    ),
  },
  // चंद्रमा: चेहरे वाला चाँद, दो मीनारें, कुत्ता और भेड़िया, बीच से रास्ता
  moon: {
    bg: '#33306B',
    art: (
      <>
        <polygon points={star(50, 36, 30, 16, 0.78)} fill="#F7D774" opacity="0.55" />
        <circle cx="50" cy="36" r="21" fill="#FCEBA6" />
        <path d="M56,16 A21,21 0 1 0 56,56 A25,25 0 0 1 56,16 Z" fill="#E9B93C" />
        <path d="M37,33 h4 M38,43 Q42,46 45,42" stroke={INK} strokeWidth="1.6" fill="none" />
        <path d="M0,150 V104 Q50,86 100,104 V150 Z" fill="#3F7D5C" />
        <path d="M42,150 Q60,128 48,114 Q42,106 50,95 L54,95 Q50,106 57,114 Q70,130 60,150 Z" fill="#F0D9A2" />
        {[4, 80].map((x) => <g key={x}><rect x={x} y="68" width="16" height="42" fill="#A8AEC4" stroke={INK} strokeWidth="1" /><path d={`M${x},68 v-6 h4 v4 h4 v-4 h4 v4 h4 v2 Z`} fill="#A8AEC4" /><rect x={x + 6} y="78" width="4" height="8" fill={INK} /></g>)}
        <path d="M16,138 L18,122 Q18,114 26,112 L29,98 L33,103 L38,101 L36,110 Q38,124 36,138 Z" fill="#E7B97A" stroke={INK} strokeWidth="1" />
        <path d="M84,138 L82,122 Q82,114 75,112 L72,98 L68,103 L63,101 L65,110 Q63,124 65,138 Z" fill="#6B7280" stroke={INK} strokeWidth="1" />
      </>
    ),
  },
  // जादूगर: एक हाथ ऊपर छड़ी के साथ, मेज़ पर प्याला, तलवार, सिक्का और डंडा
  magician: {
    bg: '#F2B632',
    art: (
      <>
        {[8, 26, 74, 92].map((x) => <g key={x}><circle cx={x} cy="8" r="6" fill="#DC2626" /><circle cx={x} cy="8" r="2" fill="#7F1D1D" /></g>)}
        <path d="M50,24 q-9,-8 -9,0 q0,8 9,0 q9,-8 9,0 q0,8 -9,0" stroke="#FFF" strokeWidth="2.6" fill="none" />
        <path d="M30,122 Q32,72 50,64 Q68,72 70,122 Z" fill="#C81E1E" stroke={INK} strokeWidth="1.2" />
        <path d="M44,68 H56 L58,112 H42 Z" fill="#FFF" />
        <path d="M62,76 L76,48" stroke="#C81E1E" strokeWidth="9" strokeLinecap="round" /><circle cx="77" cy="45" r="4" fill={SKIN} /><path d="M74,52 L82,28" stroke="#FFF" strokeWidth="3.4" strokeLinecap="round" />
        <path d="M37,76 L24,98" stroke="#C81E1E" strokeWidth="9" strokeLinecap="round" /><circle cx="23" cy="100" r="4" fill={SKIN} />
        <circle cx="50" cy="48" r="10" fill={SKIN} /><path d="M39,48 Q39,34 50,34 Q61,34 61,48 Q56,42 50,42 Q44,42 39,48 Z" fill="#3B2416" />
        <path d="M46,48 h2 M52,48 h2 M47,53 Q50,56 53,53" stroke={INK} strokeWidth="1.2" fill="none" />
        <rect x="8" y="112" width="84" height="8" fill="#8A4B1C" stroke={INK} strokeWidth="1" /><path d="M14,120 V148 M86,120 V148" stroke="#8A4B1C" strokeWidth="5" />
        <path d="M14,98 h12 q0,8 -5,9 v5 h-2 v-5 q-5,-1 -5,-9 Z" fill="#2563EB" stroke={INK} strokeWidth="0.8" />
        <circle cx="42" cy="105" r="6.5" fill="#FFE27A" stroke={INK} strokeWidth="1" /><polygon points={star(42, 105, 5, 5)} fill="#B45309" />
        <path d="M56,109 H78 M62,105 V113" stroke="#EEF2F7" strokeWidth="3" /><path d="M82,111 V92" stroke="#2F7A3D" strokeWidth="4" strokeLinecap="round" />
      </>
    ),
  },
  // पूर्ण विश्व: हरी माला के बीच नाचती स्त्री, चारों कोनों में प्रतीक
  world: {
    bg: '#5BB5B0',
    art: (
      <>
        <ellipse cx="50" cy="75" rx="33" ry="52" fill="#CFF0F5" stroke="#2F7A3D" strokeWidth="9" />
        <ellipse cx="50" cy="75" rx="33" ry="52" fill="none" stroke="#8CCB5E" strokeWidth="4" strokeDasharray="4 5" />
        <path d="M43,22 L57,28 M57,22 L43,28 M43,122 L57,128 M57,122 L43,128" stroke="#DC2626" strokeWidth="3.5" />
        <path d="M44,54 Q42,38 50,38 Q59,38 57,56 Z" fill="#6B4423" /><circle cx="50.5" cy="48" r="6.5" fill={SKIN} />
        <path d="M47,104 L45,118 M55,104 L58,117" stroke={SKIN} strokeWidth="4" strokeLinecap="round" />
        <path d="M45,56 H56 L56,74 Q66,90 66,106 Q50,112 36,104 Q38,88 46,74 Z" fill="#8B3FBF" stroke={INK} strokeWidth="0.8" />
        <path d="M44,76 H57" stroke={GOLD} strokeWidth="2.6" />
        <path d="M46,60 L34,70 M55,60 L67,66" stroke={SKIN} strokeWidth="4" strokeLinecap="round" />
        <path d="M34,62 V78 M67,58 V74" stroke="#FFF" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="11" cy="13" r="7" fill={SKIN} /><path d="M4,12 Q11,1 18,12" fill="#8A4B1C" />
        <path d="M80,14 Q84,4 92,8 L98,13 L91,15 Q88,22 80,18 Z" fill="#7A4A1E" />
        <path d="M4,132 Q2,126 7,128 H16 Q21,126 19,132 L15,144 H8 Z" fill="#8A5A34" />
        <polygon points={star(89, 137, 10, 10, 0.74)} fill="#B4531A" /><circle cx="89" cy="137" r="6" fill="#EFA03A" />
      </>
    ),
  },
};

export const TarotArt: React.FC<{ symbolKey: CardKey; className?: string }> = ({ symbolKey, className }) => (
  <svg viewBox="0 0 100 150" className={className} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
    <rect width="100" height="150" fill={SCENES[symbolKey].bg} />
    {SCENES[symbolKey].art}
  </svg>
);
