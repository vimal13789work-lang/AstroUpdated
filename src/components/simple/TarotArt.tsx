import React from 'react';
import type { TarotArtRef, TarotMajor, TarotSuit } from '../../lib/easyTarotDeck';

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
const SCENES: Record<TarotMajor, { bg: string; art: React.ReactNode }> = {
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
  // नया मुसाफ़िर: चट्टान के किनारे पोटली लिए युवक, साथ में सफ़ेद कुत्ता
  fool: {
    bg: '#FBD34D',
    art: (
      <>
        <circle cx="82" cy="20" r="12" fill="#FFF7D6" />
        <polygon points="50,150 62,112 80,122 100,100 100,150" fill="#B9D3EA" />
        <path d="M0,150 V122 H60 L66,134 L58,150 Z" fill="#7A5A3A" />
        <path d="M36,122 L40,96 H52 L56,122" stroke="#D97706" strokeWidth="7" fill="none" />
        <path d="M34,100 Q34,64 46,62 Q58,64 58,100 Z" fill="#16A34A" stroke={INK} strokeWidth="1" />
        {[[42, 78], [50, 88], [43, 95]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.5" fill="#FDE047" />)}
        <circle cx="46" cy="52" r="9" fill={SKIN} /><path d="M36,49 Q46,34 57,48 Z" fill="#DC2626" /><path d="M54,44 L66,32" stroke="#FFF" strokeWidth="2.5" />
        <path d="M22,82 L66,56" stroke="#7C2D12" strokeWidth="2.8" /><circle cx="20" cy="84" r="8" fill="#DC2626" stroke={INK} strokeWidth="0.8" />
        <path d="M56,74 L70,82" stroke={SKIN} strokeWidth="4.5" strokeLinecap="round" /><polygon points={star(73, 80, 5, 6)} fill="#FFF" />
        <path d="M8,122 V112 H20 L22,104 L28,108 L25,113 V122 M8,112 L4,105" stroke="#FFF" strokeWidth="4" fill="none" />
      </>
    ),
  },
  // रहस्य की देवी: काले-सफ़ेद खंभे, चाँद वाला मुकुट, गोद में ग्रंथ
  priestess: {
    bg: '#3B6EA8',
    art: (
      <>
        <rect x="22" y="20" width="56" height="112" fill="#7C2D5B" />
        {[[34, 36], [66, 36], [30, 60], [70, 60]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="5" fill="#E05A47" />)}
        <rect x="6" y="14" width="15" height="122" fill="#1F2937" stroke="#FFF" strokeWidth="1" /><rect x="79" y="14" width="15" height="122" fill="#F8FAFC" stroke={INK} strokeWidth="1" />
        <path d="M22,140 Q26,82 50,72 Q74,82 78,140 Z" fill="#2563EB" stroke={INK} strokeWidth="1.2" />
        <path d="M37,66 Q36,46 50,45 Q64,46 63,66 L66,92 H34 Z" fill="#F8FAFC" />
        <circle cx="50" cy="60" r="9" fill={SKIN} /><path d="M46,59 h2 M52,59 h2 M47,65 h6" stroke={INK} strokeWidth="1.2" />
        <path d="M38,44 Q38,34 44,32 Q42,42 50,43 Q58,42 56,32 Q62,34 62,44 Z" fill={GOLD} /><circle cx="50" cy="36" r="6" fill="#FFF7D6" stroke={GOLD} strokeWidth="1.5" />
        <rect x="38" y="98" width="24" height="15" rx="2" fill="#FDF3D3" stroke={INK} strokeWidth="1" /><path d="M42,103 h16 M42,108 h12" stroke="#A16207" strokeWidth="1.4" />
        <path d="M26,142 Q46,152 62,138 Q46,144 34,132 Z" fill="#FDE68A" />
      </>
    ),
  },
  // महाराजा: पत्थर का सिंहासन, लंबी दाढ़ी, राजदंड, पीछे पहाड़
  emperor: {
    bg: '#F08A3C',
    art: (
      <>
        <polygon points="0,96 20,58 40,92 62,54 82,90 100,64 100,150 0,150" fill="#B5502A" />
        <path d="M18,140 V46 H30 V36 H70 V46 H82 V140 Z" fill="#B8BECB" stroke={INK} strokeWidth="1.2" />
        <path d="M26,140 Q28,84 50,76 Q72,84 74,140 Z" fill="#B91C1C" stroke={INK} strokeWidth="1.2" />
        <path d="M40,96 H60 V126 H40 Z" fill="#94A3B8" />
        <circle cx="50" cy="60" r="10.5" fill={SKIN} /><path d="M39,60 Q42,94 50,94 Q58,94 61,60 Q50,74 39,60 Z" fill="#FFF" /><path d="M46,58 h2 M52,58 h2" stroke={INK} strokeWidth="1.4" />
        <Crown x={50} y={51} s={1.3} />
        <path d="M76,120 V74" stroke={GOLD} strokeWidth="3.5" /><circle cx="76" cy="69" r="5.5" fill="none" stroke={GOLD} strokeWidth="3" />
        <circle cx="28" cy="108" r="7" fill={GOLD} stroke={INK} strokeWidth="1" />
      </>
    ),
  },
  // गुरु: तीन मुकुट वाले गुरु, आशीर्वाद का हाथ, सामने दो शिष्य, चाबियाँ
  teacher: {
    bg: '#8C95A8',
    art: (
      <>
        <rect x="4" y="10" width="13" height="118" fill="#D7DCE6" /><rect x="83" y="10" width="13" height="118" fill="#D7DCE6" />
        <path d="M26,132 Q28,74 50,64 Q72,74 74,132 Z" fill="#C81E1E" stroke={INK} strokeWidth="1.2" /><path d="M45,68 H55 V132 H45 Z" fill="#FFF" /><path d="M50,78 V96 M44,84 H56" stroke={GOLD} strokeWidth="2.5" />
        <circle cx="50" cy="52" r="10" fill={SKIN} /><path d="M41,55 Q50,74 59,55 Q50,62 41,55 Z" fill="#FFF" /><path d="M46,50 h2 M52,50 h2" stroke={INK} strokeWidth="1.3" />
        <path d="M39,45 Q50,38 61,45 L58,34 Q50,29 42,34 Z M43,33 Q50,28 57,33 L55,24 Q50,20 45,24 Z M46,23 L50,12 L54,23 Z" fill={GOLD} stroke={INK} strokeWidth="0.8" />
        <path d="M34,84 L24,62" stroke="#C81E1E" strokeWidth="8" strokeLinecap="round" /><path d="M23,60 V48 M26,60 V48" stroke={SKIN} strokeWidth="3" strokeLinecap="round" />
        <path d="M76,120 V42 M70,50 H82 M72,58 H80" stroke={GOLD} strokeWidth="3" />
        {[24, 76].map((x) => <g key={x}><path d={`M${x - 14},150 Q${x},108 ${x + 14},150 Z`} fill={x < 50 ? '#F472B6' : '#60A5FA'} stroke={INK} strokeWidth="1" /><circle cx={x} cy="120" r="8" fill="#5B3A1E" /></g>)}
        <path d="M44,142 L56,132 M56,142 L44,132" stroke={GOLD} strokeWidth="3" />
      </>
    ),
  },
  // प्रेमी जोड़ा: ऊपर सूरज, दो पेड़ों के बीच हाथ थामे जोड़ा
  lovers: {
    bg: '#F9B8C6',
    art: (
      <>
        <polygon points={star(50, 26, 24, 14, 0.7)} fill="#FBBF24" /><circle cx="50" cy="26" r="13" fill="#FFE27A" />
        <path d="M50,60 C38,46 26,58 50,76 C74,58 62,46 50,60 Z" fill="#DC2626" />
        <rect y="122" width="100" height="28" fill="#6AA84F" />
        {[10, 90].map((x) => <g key={x}><rect x={x - 2.5} y="76" width="5" height="50" fill="#6B4423" /><circle cx={x} cy="68" r="15" fill="#2F7A3D" />{[[-6, -4], [5, 2], [-2, 7]].map(([dx, dy]) => <circle key={dx} cx={x + dx} cy={68 + dy} r="2.6" fill={x < 50 ? '#DC2626' : '#F59E0B'} />)}</g>)}
        <path d="M24,140 Q24,102 34,96 Q46,102 45,140 Z" fill="#9333EA" stroke={INK} strokeWidth="1" /><path d="M55,140 V102 Q58,96 66,96 Q76,98 76,140 Z" fill="#1D4ED8" stroke={INK} strokeWidth="1" />
        <path d="M26,96 Q24,78 35,77 Q45,79 43,96 Z" fill="#3B2416" /><circle cx="35" cy="87" r="7.5" fill={SKIN} /><circle cx="65" cy="87" r="7.5" fill={SKIN} /><path d="M57,85 Q65,72 73,85 Z" fill="#3B2416" />
        <path d="M43,110 L57,110" stroke={SKIN} strokeWidth="4.5" strokeLinecap="round" />
      </>
    ),
  },
  // ठहराव: पेड़ की डाल से एक पैर के सहारे उल्टा, शांत चेहरा, सिर पर प्रकाश
  hanged: {
    bg: '#A7D8C9',
    art: (
      <>
        <path d="M14,150 V14 M86,150 V14 M6,20 H94" stroke="#7A5230" strokeWidth="8" strokeLinecap="round" />
        {[[24, 14], [44, 12], [66, 13], [80, 30], [20, 34]].map(([x, y]) => <ellipse key={`${x}${y}`} cx={x} cy={y} rx="7" ry="4" fill="#3F8F4F" />)}
        <path d="M52,24 V70" stroke="#2563EB" strokeWidth="8" /><path d="M50,68 L34,56 L50,46" stroke="#2563EB" strokeWidth="7" fill="none" strokeLinejoin="round" />
        <path d="M38,66 H62 L60,100 H40 Z" fill="#DC2626" stroke={INK} strokeWidth="1" />
        <path d="M40,96 L28,82 L42,74 M60,96 L72,82 L58,74" stroke="#DC2626" strokeWidth="6" fill="none" strokeLinejoin="round" />
        <circle cx="50" cy="112" r="20" fill="#FDE68A" opacity="0.8" /><circle cx="50" cy="112" r="10" fill={SKIN} /><path d="M41,116 Q50,130 59,116 Z" fill={GOLD} />
        <path d="M45,112 h3 M52,112 h3 M47,106 Q50,104 53,106" stroke={INK} strokeWidth="1.3" fill="none" />
      </>
    ),
  },
  // बदलाव: सफ़ेद घोड़े पर कवच वाला सवार, सफ़ेद फूल वाला झंडा, उगता सूरज
  change: {
    bg: '#C9B8DC',
    art: (
      <>
        <polygon points={star(82, 98, 20, 12, 0.7)} fill="#FBBF24" /><path d="M66,72 V104 M96,72 V104" stroke="#64748B" strokeWidth="6" />
        <rect y="102" width="100" height="48" fill="#7B9A5B" />
        <path d="M14,142 V112 Q14,98 30,98 H56 L64,80 L76,84 L72,98 Q72,112 64,114 V142 H57 V116 H24 V142 Z" fill="#FFF" stroke={INK} strokeWidth="1.2" />
        <circle cx="67" cy="86" r="1.6" fill={INK} />
        <path d="M30,102 Q30,66 42,64 Q54,66 52,102 Z" fill="#1F2937" /><circle cx="41" cy="56" r="9.5" fill="#F1F5F9" stroke={INK} strokeWidth="1" /><path d="M37,55 h3 M43,55 h3 M39,61 h5" stroke={INK} strokeWidth="2" /><path d="M31,52 Q41,36 51,52 Z" fill="#1F2937" />
        <path d="M22,106 V22" stroke="#6B4423" strokeWidth="2.8" /><path d="M22,22 H58 L52,34 L58,46 H22 Z" fill="#111827" />
        {[0, 72, 144, 216, 288].map((a) => <circle key={a} cx={38 + Math.sin((a * Math.PI) / 180) * 5} cy={34 - Math.cos((a * Math.PI) / 180) * 5} r="4" fill="#FFF" />)}<circle cx="38" cy="34" r="2.5" fill={GOLD} />
      </>
    ),
  },
  // संतुलन: पंखों वाली देवदूत, दो प्यालों के बीच बहता पानी
  temperance: {
    bg: '#BFE3F5',
    art: (
      <>
        <polygon points={star(86, 20, 12, 10, 0.6)} fill="#FBBF24" />
        <path d="M0,150 V122 Q40,112 60,126 Q80,136 100,130 V150 Z" fill="#5BB5D9" /><path d="M0,150 V126 Q22,118 40,150 Z" fill="#7FB04E" />
        <path d="M44,70 Q10,40 6,86 Q22,88 40,96 Z M56,70 Q90,40 94,86 Q78,88 60,96 Z" fill="#F97316" stroke={INK} strokeWidth="1" />
        <path d="M32,140 Q34,78 50,68 Q66,78 68,140 Z" fill="#FFF" stroke={INK} strokeWidth="1.2" /><polygon points="50,84 57,96 43,96" fill={GOLD} />
        <path d="M39,54 Q38,38 50,38 Q62,38 61,56 L58,64 H42 Z" fill={GOLD} /><circle cx="50" cy="53" r="9" fill={SKIN} /><path d="M46,52 h2 M52,52 h2 M47,57 Q50,60 53,57" stroke={INK} strokeWidth="1.2" fill="none" />
        <path d="M36,84 L30,98 M64,84 L70,108" stroke={SKIN} strokeWidth="5" strokeLinecap="round" />
        <path d="M34,104 L66,118" stroke="#38BDF8" strokeWidth="5" />
        <path d="M22,96 H38 L34,108 H26 Z M62,112 H78 L74,124 H66 Z" fill={GOLD} stroke={INK} strokeWidth="1" />
      </>
    ),
  },
  // बंधन: सींग और चमगादड़ जैसे पंख, ज़ंजीर, मशाल
  devil: {
    bg: '#3A1D2E',
    art: (
      <>
        <path d="M36,66 L4,38 L12,60 L2,72 L18,78 L16,92 L38,88 Z M64,66 L96,38 L88,60 L98,72 L82,78 L84,92 L62,88 Z" fill="#7F1D1D" stroke={INK} strokeWidth="1" />
        <path d="M30,112 Q30,68 50,64 Q70,68 70,112 Z" fill="#B45309" stroke={INK} strokeWidth="1.2" />
        <path d="M40,40 Q28,34 30,18 Q38,28 46,32 M60,40 Q72,34 70,18 Q62,28 54,32" fill="#F5E6C8" stroke={INK} strokeWidth="0.8" />
        <circle cx="50" cy="46" r="13" fill="#D97706" stroke={INK} strokeWidth="1" /><path d="M42,42 l6,3 M58,42 l-6,3 M43,53 Q50,58 57,53" stroke={INK} strokeWidth="1.8" fill="none" /><path d="M46,58 L50,68 L54,58 Z" fill={INK} />
        <polygon points={star(50, 24, 7, 5)} fill="#F8FAFC" />
        <rect x="28" y="110" width="44" height="24" fill="#57534E" stroke={INK} strokeWidth="1.2" /><circle cx="50" cy="122" r="6" fill="none" stroke="#CBD5E1" strokeWidth="3" />
        {[[40, 128], [31, 134], [22, 138], [60, 128], [69, 134], [78, 138]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="5.5" ry="3.6" fill="none" stroke="#CBD5E1" strokeWidth="2.4" />)}
        <path d="M74,100 L82,112" stroke="#8A5A34" strokeWidth="4" /><path d="M78,112 Q88,112 86,128 Q74,126 78,112 Z" fill="#F97316" />
      </>
    ),
  },
  // अचानक बदलाव: बिजली गिरती मीनार, उड़ता मुकुट, लपटें
  tower: {
    bg: '#1F2A44',
    art: (
      <>
        <path d="M4,30 q0,-10 9,-9 q5,-9 13,-1 q9,0 7,10 Z M66,24 q0,-10 9,-9 q5,-9 13,-1 q9,0 7,10 Z" fill="#64748B" />
        <polygon points="0,150 22,122 78,122 100,150" fill="#57534E" />
        <path d="M32,132 L36,48 H64 L68,132 Z" fill="#C9CDD8" stroke={INK} strokeWidth="1.4" /><path d="M32,48 V38 H40 V44 H46 V38 H54 V44 H60 V38 H68 V48 Z" fill="#C9CDD8" stroke={INK} strokeWidth="1" />
        {[[46, 62], [46, 90]].map(([x, y]) => <path key={y} d={`M${x},${y + 14} V${y + 4} Q${x + 4},${y - 3} ${x + 8},${y + 4} V${y + 14} Z`} fill="#F97316" />)}
        <path d="M38,38 Q34,22 44,14 Q44,26 50,20 Q52,10 60,8 Q56,20 64,26 Q66,34 62,38 Z" fill="#F97316" /><path d="M46,38 Q44,30 52,24 Q58,32 55,38 Z" fill="#FDE047" />
        <g transform="rotate(28 26 32)"><Crown x={26} y={40} s={1.1} /></g>
        <polygon points="96,34 72,54 82,58 62,80 92,60 82,56" fill="#FDE047" stroke="#CA8A04" strokeWidth="0.8" />
        {[[20, 70], [80, 96], [18, 100], [84, 116], [24, 116]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.4" fill="#F97316" />)}
      </>
    ),
  },
  // जागने का बुलावा: बादल में तुरही बजाता देवदूत, नीचे उठे हाथ वाले लोग
  judgement: {
    bg: '#7DB9E8',
    art: (
      <>
        <path d="M46,40 Q14,18 10,52 Q28,50 44,56 Z M58,40 Q88,18 92,52 Q74,50 58,56 Z" fill="#F59E0B" stroke={INK} strokeWidth="1" />
        <circle cx="52" cy="32" r="10" fill={SKIN} /><path d="M41,30 Q44,18 54,20 Q64,22 62,32 Q54,25 41,30 Z" fill={GOLD} /><path d="M38,62 Q40,44 52,43 Q64,44 66,62 Z" fill="#FFF" stroke={INK} strokeWidth="1" />
        <path d="M46,38 L22,66" stroke={GOLD} strokeWidth="4" /><polygon points="26,58 14,66 24,78 30,66" fill={GOLD} stroke={INK} strokeWidth="1" />
        <rect x="34" y="50" width="16" height="16" fill="#FFF" stroke={INK} strokeWidth="0.8" /><path d="M42,51 V65 M35,58 H49" stroke="#DC2626" strokeWidth="3.4" />
        <path d="M8,78 q2,-13 14,-10 q8,-10 18,-2 q10,-9 20,0 q12,-8 18,3 q14,-2 14,9 Z" fill="#F8FAFC" />
        <path d="M0,150 V122 L24,108 L48,120 L74,106 L100,122 V150 Z" fill="#5E8FB0" />
        {[[24, '#A855F7'], [50, '#16A34A'], [76, '#DC2626']].map(([x, c]) => <g key={String(x)} transform={`translate(${x} 0)`}><path d="M-6,120 L-12,102 M6,120 L12,102" stroke={SKIN} strokeWidth="4" strokeLinecap="round" /><path d="M-9,150 Q-8,118 0,116 Q8,118 9,150 Z" fill={String(c)} stroke={INK} strokeWidth="0.8" /><circle cy="110" r="7" fill={SKIN} /><path d="M-7,108 Q0,98 7,108 Z" fill="#5B3A1E" /></g>)}
      </>
    ),
  },
};

/* ---------------- 56 छोटे पत्ते: चार रंग, हर रंग का अपना निशान ---------------- */

const SUIT_BG: Record<TarotSuit, [string, string]> = {
  wands: ['#F9A95B', '#E8743B'],
  cups: ['#9BD3F0', '#5AA4D8'],
  swords: ['#D5D3EC', '#A7A3D6'],
  coins: ['#BFE3A0', '#7FBF6A'],
};

/** निशान, 20x30 के डिब्बे में, बीच 0,0 पर */
const SuitMark: React.FC<{ suit: TarotSuit }> = ({ suit }) => {
  if (suit === 'wands')
    return (
      <>
        <path d="M0,14 V-13" stroke="#7A4A1E" strokeWidth="4.5" strokeLinecap="round" />
        <path d="M0,-6 q8,-1 8,-8 q-8,0 -8,8 M0,3 q-8,-1 -8,-8 q8,0 8,8" fill="#2F8F3D" />
      </>
    );
  if (suit === 'cups')
    return (
      <>
        <path d="M-9,-11 H9 Q9,3 1.5,4 V10 H7 V13 H-7 V10 H-1.5 V4 Q-9,3 -9,-11 Z" fill={GOLD} stroke={INK} strokeWidth="1" />
        <ellipse cy="-11" rx="9" ry="2.6" fill="#2563EB" stroke={INK} strokeWidth="0.8" />
      </>
    );
  if (suit === 'swords')
    return (
      <>
        <path d="M-2.4,6 V-10 L0,-15 L2.4,-10 V6 Z" fill="#F8FAFC" stroke={INK} strokeWidth="0.9" />
        <path d="M-7,6 H7" stroke={GOLD} strokeWidth="3" strokeLinecap="round" /><path d="M0,7 V13" stroke="#7C2D12" strokeWidth="3.2" strokeLinecap="round" />
      </>
    );
  return (
    <>
      <circle r="10" fill={GOLD} stroke={INK} strokeWidth="1.1" /><circle r="7.6" fill="none" stroke="#B45309" strokeWidth="0.9" /><polygon points={star(0, 0, 6.6, 5)} fill="#B45309" />
    </>
  );
};

/** 2 से 10: ताश की तरह गिनती भर निशान [x, y] */
const PIPS: Record<number, [number, number][]> = {
  2: [[50, 42], [50, 108]],
  3: [[50, 34], [28, 100], [72, 100]],
  4: [[28, 42], [72, 42], [28, 108], [72, 108]],
  5: [[27, 36], [73, 36], [50, 75], [27, 114], [73, 114]],
  6: [[29, 32], [71, 32], [29, 75], [71, 75], [29, 118], [71, 118]],
  7: [[29, 30], [71, 30], [50, 53], [29, 78], [71, 78], [29, 120], [71, 120]],
  8: [[29, 27], [71, 27], [50, 49], [29, 72], [71, 72], [50, 96], [29, 121], [71, 121]],
  9: [[20, 32], [50, 32], [80, 32], [20, 75], [50, 75], [80, 75], [20, 118], [50, 118], [80, 118]],
  10: [[29, 24], [71, 24], [50, 42], [29, 58], [71, 58], [29, 92], [71, 92], [50, 108], [29, 126], [71, 126]],
};

const COURT_ROBE: Record<TarotSuit, string> = { wands: '#B91C1C', cups: '#1D4ED8', swords: '#5B4B9A', coins: '#2F7A3D' };

const Court: React.FC<{ suit: TarotSuit; rank: number }> = ({ suit, rank }) => {
  const robe = COURT_ROBE[suit];
  const mark = (x: number, y: number, s: number) => <g transform={`translate(${x} ${y}) scale(${s})`}><SuitMark suit={suit} /></g>;
  // सवार: घोड़े पर
  if (rank === 12)
    return (
      <>
        <rect y="124" width="100" height="26" fill="#8A7A4B" />
        <path d="M12,144 L18,116 Q16,98 34,98 H58 L66,74 L82,82 L76,96 Q76,110 70,114 L82,138 M62,116 L66,144 M26,114 L30,144" fill={suit === 'swords' ? '#F8FAFC' : '#8A4B1C'} stroke={suit === 'swords' ? '#94A3B8' : '#5B2F10'} strokeWidth="6" strokeLinejoin="round" />
        <circle cx="71" cy="84" r="1.8" fill={suit === 'swords' ? INK : '#FFF'} />
        <path d="M32,104 Q32,64 43,62 Q55,64 54,104 Z" fill="#B4C4D9" stroke={INK} strokeWidth="1" /><path d="M32,72 Q14,84 18,108 L34,100 Z" fill={robe} />
        <circle cx="43" cy="52" r="9" fill={SKIN} /><path d="M33,51 Q34,38 43,38 Q53,38 53,51 Z" fill="#94A3B8" stroke={INK} strokeWidth="0.8" /><path d="M43,38 Q50,22 62,30 Q52,32 48,40 Z" fill="#DC2626" />
        <path d="M52,74 L68,58" stroke={SKIN} strokeWidth="5" strokeLinecap="round" />{mark(74, 42, 1.25)}
      </>
    );
  const page = rank === 11;
  const queen = rank === 13;
  return (
    <>
      <rect y="126" width="100" height="24" fill="#8A7A4B" />
      {!page && <path d={queen ? 'M20,138 V58 Q50,26 80,58 V138 Z' : 'M18,138 V44 L30,34 H70 L82,44 V138 Z'} fill={queen ? '#F5E6C8' : '#9AA3B5'} stroke={INK} strokeWidth="1.2" />}
      <path d={page ? 'M36,126 Q34,82 48,76 Q62,82 60,126 Z' : 'M26,142 Q28,86 50,78 Q72,86 74,142 Z'} fill={robe} stroke={INK} strokeWidth="1.2" />
      {page && <path d="M42,124 V142 M54,124 V142" stroke="#4B3621" strokeWidth="6" />}
      {!page && <path d="M45,82 H55 V142 H45 Z" fill={queen ? '#FFF' : GOLD} />}
      {queen && <path d="M36,64 Q34,46 50,45 Q66,46 64,64 L66,86 H34 Z" fill="#6B4423" />}
      <circle cx={page ? 48 : 50} cy="62" r="10" fill={SKIN} />
      {rank === 14 && <path d="M40,64 Q42,86 50,86 Q58,86 60,64 Q50,74 40,64 Z" fill="#5B3A1E" />}
      <path d={page ? 'M44,61 h2 M50,61 h2 M45,66 Q48,69 51,66' : 'M46,61 h2 M52,61 h2 M47,67 Q50,69 53,67'} stroke={INK} strokeWidth="1.3" fill="none" />
      {page ? <path d="M36,58 Q38,46 50,46 Q62,48 60,58 Q48,52 36,58 Z M58,50 Q68,40 72,46" fill="#DC2626" stroke="#DC2626" strokeWidth="1.5" /> : <Crown x={50} y={53} s={1.25} />}
      <path d={page ? 'M58,88 L70,84' : 'M66,98 L76,94'} stroke={SKIN} strokeWidth="5.5" strokeLinecap="round" />
      {mark(page ? 77 : 82, page ? 68 : 78, 1.35)}
    </>
  );
};

const Minor: React.FC<{ suit: TarotSuit; rank: number }> = ({ suit, rank }) => {
  const [light, deep] = SUIT_BG[suit];
  const mark = (x: number, y: number, s: number, r = 0) => (
    <g key={`${x}-${y}-${r}`} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}><SuitMark suit={suit} /></g>
  );
  let art: React.ReactNode;
  if (rank >= 11) art = <Court suit={suit} rank={rank} />;
  else if (rank === 1)
    // इक्का: बादल से निकला हाथ, चमकता बड़ा निशान
    art = (
      <>
        <polygon points={star(50, 58, 46, 16, 0.72)} fill="#FFF7D6" />
        {mark(50, 58, 2.7)}
        <path d="M54,104 Q46,92 38,96 Q34,104 44,112 L62,122 H78 V106 Z" fill={SKIN} stroke={INK} strokeWidth="1" />
        <path d="M66,136 q-10,-12 2,-18 q2,-16 16,-12 q14,-4 16,10 V140 H70 Z" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1" />
      </>
    );
  else if (suit === 'swords' && rank === 3)
    // तलवार की तिग्गी: दिल और तीन तलवारें
    art = (
      <>
        <path d="M10,24 q0,-10 9,-9 q5,-9 13,-1 q9,0 7,10 Z M62,24 q0,-10 9,-9 q5,-9 13,-1 q9,0 7,10 Z" fill="#7C86A2" />
        <path d="M50,68 C30,40 4,62 50,112 C96,62 70,40 50,68 Z" fill="#DC2626" stroke={INK} strokeWidth="1.2" />
        {mark(50, 80, 1.9, 180)}{mark(38, 80, 1.8, 140)}{mark(62, 80, 1.8, 220)}
      </>
    );
  else art = PIPS[rank].map(([x, y]) => mark(x, y, rank <= 3 ? 1.75 : rank <= 6 ? 1.35 : 1.05));
  return (
    <>
      <rect width="100" height="150" fill={rank % 2 ? light : deep} />
      {rank > 1 && rank < 11 && <rect x="5" y="5" width="90" height="140" rx="6" fill={rank % 2 ? deep : light} opacity="0.55" />}
      {art}
    </>
  );
};

export const TarotArt: React.FC<{ art: TarotArtRef; className?: string }> = ({ art, className }) => (
  <svg viewBox="0 0 100 150" className={className} aria-hidden="true" preserveAspectRatio="xMidYMid slice">
    {'major' in art ? (
      <>
        <rect width="100" height="150" fill={SCENES[art.major].bg} />
        {SCENES[art.major].art}
      </>
    ) : (
      <Minor suit={art.suit} rank={art.rank} />
    )}
  </svg>
);
