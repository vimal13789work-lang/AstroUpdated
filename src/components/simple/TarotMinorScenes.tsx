import React from 'react';
import type { TarotSuit } from '../../lib/easyTarotDeck';
import { GOLD, INK, SKIN, SuitMark, star } from './TarotShapes';

/** 2 से 10 तक के पत्तों के पारंपरिक दृश्य: चित्र देखकर ही मतलब समझ आए। हर दृश्य में निशानों की गिनती पत्ते जितनी है। */

interface FigureProps {
  /** पैरों की जगह */
  x: number;
  y: number;
  s?: number;
  robe: string;
  hair?: string;
  /** हाथ कहाँ तक, सिर के पैमाने पर [x, y] */
  hands?: [number, number][];
  look?: 'front' | 'back' | 'sad' | 'blind';
  hat?: string;
}

const Figure: React.FC<FigureProps> = ({ x, y, s = 1, robe, hair = '#4B2E1A', hands = [], look = 'front', hat }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M-12,0 Q-11,-40 0,-44 Q11,-40 12,0 Z" fill={robe} stroke={INK} strokeWidth="1" />
    {hands.map(([hx, hy], i) => (
      <g key={i}>
        <path d={`M${hx < 0 ? -6 : 6},-36 L${hx},${hy}`} stroke={INK} strokeWidth="7.4" strokeLinecap="round" />
        <path d={`M${hx < 0 ? -6 : 6},-36 L${hx},${hy}`} stroke={robe} strokeWidth="5.6" strokeLinecap="round" />
        <circle cx={hx} cy={hy} r="3.1" fill={SKIN} />
      </g>
    ))}
    <path d="M-9.5,-48 Q-11,-64 0,-64 Q11,-64 9.5,-48 L8,-42 H-8 Z" fill={hair} />
    {look !== 'back' && (
      <>
        <circle cy="-51" r="7.6" fill={SKIN} />
        {look === 'blind' ? (
          <path d="M-8,-54 H8 V-50 H-8 Z" fill="#FFF" stroke={INK} strokeWidth="0.6" />
        ) : (
          <path d={look === 'sad' ? 'M-4.5,-51 l3,1 M4.5,-51 l-3,1' : 'M-4,-52 h2.4 M1.6,-52 h2.4'} stroke={INK} strokeWidth="1.2" />
        )}
        <path d={look === 'sad' || look === 'blind' ? 'M-2.6,-46 Q0,-48.5 2.6,-46' : 'M-3,-47.6 Q0,-45 3,-47.6'} stroke={INK} strokeWidth="1.1" fill="none" />
        <path d="M-7.6,-53 Q-6,-61 0,-60.5 Q6,-61 7.6,-53 Q0,-59 -7.6,-53 Z" fill={hair} />
      </>
    )}
    {hat && <path d="M-10,-56 Q0,-72 10,-56 Z" fill={hat} stroke={INK} strokeWidth="0.8" />}
  </g>
);

const marks = (suit: TarotSuit, list: [number, number, number, number?][]) =>
  list.map(([x, y, s, r = 0], i) => (
    <g key={i} transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      <SuitMark suit={suit} />
    </g>
  ));

/** लंबी छड़ी: छोटा निशान खींचने की जगह, हाथ में पकड़ने लायक */
const Staff: React.FC<{ from: [number, number]; to: [number, number] }> = ({ from: [x1, y1], to: [x2, y2] }) => {
  const a = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;
  return (
    <g>
      <path d={`M${x1},${y1} L${x2},${y2}`} stroke="#7A4A1E" strokeWidth="3.6" strokeLinecap="round" />
      <g transform={`translate(${x2} ${y2}) rotate(${a + 90})`}>
        <path d="M0,4 q7,-1 7,-7 q-7,0 -7,7 M0,10 q-7,-1 -7,-7 q7,0 7,7" fill="#2F8F3D" />
      </g>
    </g>
  );
};

const Cloud: React.FC<{ x: number; y: number; s?: number; fill?: string }> = ({ x, y, s = 1, fill = '#F8FAFC' }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M-16,6 q0,-9 8,-8 q4,-9 12,-2 q10,-1 10,10 Z" fill={fill} />
);
const Ground: React.FC<{ y: number; fill: string }> = ({ y, fill }) => <rect y={y} width="100" height={150 - y} fill={fill} />;
const Tree: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0,0 V-40" stroke="#6B4423" strokeWidth="7" />
    <circle cy="-54" r="22" fill="#2F7A3D" /><circle cx="-13" cy="-44" r="12" fill="#3F8F4F" /><circle cx="13" cy="-46" r="12" fill="#3F8F4F" />
  </g>
);
const House: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x="-12" y="-16" width="24" height="16" fill="#F5E6C8" stroke={INK} strokeWidth="1" /><path d="M-16,-16 L0,-30 L16,-16 Z" fill="#B91C1C" stroke={INK} strokeWidth="1" /><rect x="-3.5" y="-10" width="7" height="10" fill="#7C4A21" />
  </g>
);
const Moon: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M4,-12 A12,12 0 1 0 4,12 A15,15 0 0 1 4,-12 Z" fill="#FDE68A" />
);
const Ship: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-9,0 H9 L6,5 H-6 Z" fill="#7C2D12" /><path d="M0,-1 V-15 L9,-3 Z" fill="#FFF" stroke={INK} strokeWidth="0.6" /></g>
);

const RED = '#C81E1E', BLUE = '#1D4ED8', GREEN = '#2F7A3D', PURPLE = '#7E3AAF', GREY = '#7B8794', PINK = '#EC6A9C', TEAL = '#0F8A8A', ORANGE = '#EA7A1E';

export const MINOR_SCENES: Record<TarotSuit, Record<number, React.ReactNode>> = {
  wands: {
    // किले से दुनिया को देखता, हाथ में ग्लोब
    2: <><Ground y={92} fill="#5BA7CF" /><path d="M58,92 L78,70 L100,92 Z" fill="#7FA65A" /><path d="M0,150 V112 H12 V118 H24 V112 H38 V118 H50 V112 H64 V118 H76 V112 H88 V118 H100 V150 Z" fill="#A8AEBB" stroke={INK} strokeWidth="1" /><Staff from={[16, 128]} to={[16, 30]} /><Staff from={[84, 128]} to={[84, 30]} /><Figure x={48} y={128} s={1.35} robe={RED} hat="#7F1D1D" hands={[[17, -40], [-15, -28]]} /><circle cx="73" cy="70" r="9" fill="#38BDF8" stroke={INK} strokeWidth="1" /><path d="M67,66 q6,-3 6,3 q5,2 3,7" stroke={GREEN} strokeWidth="3.4" fill="none" /></>,
    // समुद्र की ओर देखता, जहाज़ लौटते हुए
    3: <><rect width="100" height="64" fill="#FCD98A" /><Ground y={62} fill="#4FA3CF" /><Ship x={22} y={74} s={1.1} /><Ship x={78} y={84} s={1.3} /><Ship x={60} y={69} s={0.7} /><path d="M0,150 V122 Q50,104 100,122 V150 Z" fill="#8A6B3F" /><Staff from={[14, 136]} to={[14, 36]} /><Staff from={[86, 136]} to={[86, 36]} /><Figure x={48} y={134} s={1.4} robe={GREEN} look="back" hands={[[16, -30]]} /><Staff from={[71, 138]} to={[71, 50]} /></>,
    // फूलों की माला के नीचे जश्न
    4: <><rect width="100" height="150" fill="#FDE68A" /><House x={50} y={92} s={1.25} /><Ground y={92} fill="#7FB04E" />{[10, 31, 69, 90].map((x) => <Staff key={x} from={[x, 140]} to={[x, 26]} />)}<path d="M10,36 Q21,52 31,38 Q50,60 69,38 Q79,52 90,36" stroke={GREEN} strokeWidth="5" fill="none" />{[16, 25, 40, 50, 60, 75, 84].map((x, i) => <circle key={x} cx={x} cy={[43, 45, 46, 49, 46, 45, 43][i]} r="3.2" fill={i % 2 ? '#DC2626' : '#F472B6'} />)}<Figure x={39} y={140} s={0.95} robe={BLUE} hands={[[-12, -60]]} /><Figure x={61} y={140} s={0.95} robe={RED} hair="#8A4B1C" hands={[[12, -60]]} /></>,
    // आपस में भिड़ती छड़ियाँ
    5: <><Ground y={118} fill="#A3854F" /><Figure x={20} y={138} s={1.1} robe={GREEN} hands={[[14, -46]]} look="sad" /><Figure x={50} y={128} s={1.05} robe={RED} hands={[[-13, -52], [13, -52]]} look="sad" /><Figure x={80} y={138} s={1.1} robe={BLUE} hands={[[-14, -46]]} look="sad" /><Staff from={[24, 104]} to={[52, 34]} /><Staff from={[76, 104]} to={[46, 30]} /><Staff from={[22, 60]} to={[82, 46]} /><Staff from={[78, 66]} to={[16, 40]} /><Staff from={[36, 88]} to={[72, 28]} /></>,
    // जीत का जुलूस: घोड़े पर माला पहने विजेता
    6: <><Ground y={122} fill="#8AAE57" />{[8, 24, 76, 92].map((x) => <Staff key={x} from={[x, 128]} to={[x, 44]} />)}<Staff from={[40, 128]} to={[33, 36]} /><path d="M18,144 V116 Q18,102 34,102 H60 L70,80 L84,86 L78,102 Q78,116 70,118 V144 H62 V120 H28 V144 Z" fill="#FFF" stroke={INK} strokeWidth="1.2" /><circle cx="74" cy="89" r="1.6" fill={INK} /><Figure x={48} y={112} s={1.1} robe={RED} hands={[[14, -42]]} /><Staff from={[63, 90]} to={[63, 16]} /><circle cx="63" cy="22" r="8" fill="none" stroke={GREEN} strokeWidth="4" /><path d="M38,50 Q48,42 58,50" stroke="#3FA34D" strokeWidth="4" fill="none" /></>,
    // टीले पर अकेला डटा हुआ
    7: <><path d="M0,150 V130 Q24,96 50,94 Q78,96 100,130 V150 Z" fill="#6E8F45" /><Figure x={50} y={106} s={1.25} robe={GREEN} hands={[[-14, -30], [14, -44]]} /><Staff from={[24, 78]} to={[80, 40]} />{[8, 22, 37, 63, 78, 92].map((x, i) => <Staff key={x} from={[x, 150]} to={[x + [6, 5, 3, -3, -5, -6][i], 102]} />)}</>,
    // हवा में तेज़ी से जाती आठ छड़ियाँ
    8: <><rect width="100" height="150" fill="#A9DBF2" /><path d="M0,150 V116 Q30,102 60,116 Q82,124 100,112 V150 Z" fill="#7FB04E" /><path d="M0,140 Q40,122 100,136 V146 Q40,134 0,150 Z" fill="#4FA3CF" /><House x={82} y={114} s={0.6} />{Array.from({ length: 8 }, (_, i) => <Staff key={i} from={[4 + (i % 2) * 8, 8 + i * 11]} to={[80 + (i % 2) * 10, 30 + i * 11]} />)}</>,
    // पट्टी बँधा, थका पर खड़ा पहरेदार
    9: <><Ground y={120} fill="#94A35A" />{[6, 18, 30, 42, 58, 70, 82, 94].map((x) => <Staff key={x} from={[x, 126]} to={[x, 30]} />)}<Figure x={48} y={142} s={1.5} robe={ORANGE} hands={[[16, -28]]} look="sad" /><path d="M36,58 L60,52 V58 L36,64 Z" fill="#FFF" stroke={INK} strokeWidth="0.6" /><Staff from={[74, 146]} to={[74, 60]} /></>,
    // भारी गट्ठर उठाए झुका आदमी
    10: <><rect width="100" height="150" fill="#F6C56B" /><Ground y={122} fill="#A8894B" /><House x={84} y={122} s={0.85} /><g transform="rotate(16 40 140)"><Figure x={40} y={142} s={1.3} robe={RED} look="back" hands={[[14, -48], [18, -36]]} /></g><g transform="rotate(14 56 60)">{Array.from({ length: 10 }, (_, i) => <Staff key={i} from={[36 + i * 4.4, 98]} to={[30 + i * 5.6, 22 + (i % 2) * 5]} />)}<path d="M36,72 H78" stroke="#F5E6C8" strokeWidth="5" /></g></>,
  },
  cups: {
    // दो लोग प्याले मिलाते, बीच में दिल
    2: <><rect width="100" height="150" fill="#FBD5DF" /><Ground y={118} fill="#7FB04E" /><path d="M50,46 C36,26 18,42 50,66 C82,42 64,26 50,46 Z" fill="#DC2626" /><Figure x={26} y={140} s={1.35} robe={BLUE} hands={[[12, -34]]} /><Figure x={74} y={140} s={1.35} robe={PINK} hair="#8A4B1C" hands={[[-12, -34]]} />{marks('cups', [[43, 86, 0.8], [57, 86, 0.8]])}</>,
    // तीन सहेलियाँ प्याले उठाकर नाचतीं
    3: <><Ground y={122} fill="#8CBF5A" />{[[10, 132], [34, 142], [66, 142], [90, 132]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5" fill={ORANGE} />)}<Figure x={22} y={138} s={1.2} robe={RED} hair="#C9821D" hands={[[12, -62]]} /><Figure x={78} y={138} s={1.2} robe={PURPLE} hands={[[-12, -62]]} /><Figure x={50} y={132} s={1.2} robe="#FFF" hair="#8A4B1C" hands={[[1, -74]]} />{marks('cups', [[37, 54, 0.95], [63, 54, 0.95], [51, 32, 0.95]])}</>,
    // पेड़ के नीचे उदास बैठा, बादल से मिलता चौथा प्याला
    4: <><Ground y={112} fill="#7FB04E" /><Tree x={78} y={122} s={1.35} /><g><path d="M46,136 Q46,98 62,96 Q76,98 76,136 Z" fill={GREEN} stroke={INK} strokeWidth="1" /><path d="M48,126 H34 L30,138 M70,130 H44 L42,140" stroke="#B91C1C" strokeWidth="7" fill="none" strokeLinejoin="round" /><path d="M50,112 H74 M52,108 L72,116" stroke="#1F5A2C" strokeWidth="6" strokeLinecap="round" /><circle cx="61" cy="88" r="9.5" fill={SKIN} stroke={INK} strokeWidth="0.8" /><path d="M51,88 Q52,76 61,76 Q71,77 71,88 Q61,81 51,88 Z" fill="#4B2E1A" /><path d="M55,89 h4 M63,89 h4 M58,94.5 Q61,92 64,94.5" stroke={INK} strokeWidth="1.2" fill="none" /></g>{marks('cups', [[10, 132, 0.75], [22, 138, 0.75], [12, 112, 0.75]])}<Cloud x={12} y={56} s={1.15} /><path d="M20,56 L34,60" stroke={SKIN} strokeWidth="5" strokeLinecap="round" />{marks('cups', [[38, 54, 0.95]])}</>,
    // काले चोगे में दुखी, तीन गिरे, दो खड़े प्याले, पीछे पुल
    5: <><rect width="100" height="150" fill="#A9B7C9" /><path d="M0,96 H100 V116 H0 Z" fill="#5B8FB5" /><path d="M54,98 Q74,80 94,98 V104 Q74,90 54,104 Z" fill="#8A8F9C" stroke={INK} strokeWidth="0.8" /><House x={84} y={86} s={0.7} /><Ground y={114} fill="#8F9A6B" /><Figure x={46} y={138} s={1.6} robe="#1F2937" hair="#1F2937" look="sad" />{marks('cups', [[12, 138, 0.8, 100], [26, 122, 0.7, -80], [14, 118, 0.7, 70], [76, 130, 0.85], [91, 134, 0.85]])}<path d="M18,146 q8,4 14,0" stroke="#B91C1C" strokeWidth="3" fill="none" /></>,
    // दो बच्चे, फूलों भरे प्याले
    6: <><rect width="100" height="150" fill="#CDEBF8" /><House x={24} y={98} s={1.5} /><Ground y={98} fill="#86BE5C" /><Figure x={38} y={134} s={1.15} robe={RED} hat={BLUE} hands={[[14, -28]]} /><Figure x={73} y={138} s={0.9} robe={ORANGE} hair="#C9821D" hands={[[-13, -30]]} />{[[56, 100, 0.8], [12, 134, 0.75], [27, 143, 0.65], [54, 143, 0.65], [90, 138, 0.75], [88, 106, 0.7]].map(([x, y, s]) => <g key={`${x}`}>{marks('cups', [[x, y, s]])}<path d={`M${x},${y - 10 * s} v-8`} stroke={GREEN} strokeWidth="1.8" /><polygon points={star(x, y - 12 * s - 8, 5.5, 5, 0.5)} fill="#FFF" stroke="#94A3B8" strokeWidth="0.5" /></g>)}</>,
    // बादलों पर सात सपने
    7: <><rect width="100" height="150" fill="#6E7FC4" /><Cloud x={50} y={92} s={3.1} fill="#E7ECFA" /><Cloud x={26} y={62} s={2} fill="#F8FAFC" /><Cloud x={76} y={60} s={2} fill="#F8FAFC" />{marks('cups', [[20, 46, 0.85], [50, 38, 0.85], [80, 46, 0.85], [16, 86, 0.85], [39, 82, 0.85], [62, 82, 0.85], [85, 86, 0.85]])}<polygon points={star(50, 21, 7, 5)} fill="#FDE047" /><circle cx="20" cy="29" r="5" fill={SKIN} /><path d="M75,34 V26 L80,20 L85,26 V34 Z" fill="#C9CDD8" stroke={INK} strokeWidth="0.7" /><circle cx="14" cy="72" r="3" fill="#F43F5E" /><circle cx="19" cy="71" r="3" fill="#22C55E" /><path d="M33,70 q3,-7 6,-1 q3,5 7,-2" stroke="#16A34A" strokeWidth="3" fill="none" /><path d="M55,72 q7,-12 14,0 Z" fill={GOLD} /><path d="M85,72 c-7,-9 -12,1 0,7 c12,-6 7,-16 0,-7 Z" fill="#DC2626" /><Figure x={50} y={156} s={1.05} robe="#1E2A52" hair="#1E2A52" look="back" hands={[[-16, -46], [16, -46]]} /></>,
    // रात में सब छोड़कर पहाड़ों की ओर जाता
    8: <><rect width="100" height="150" fill="#2E4374" /><Moon x={78} y={24} s={1.2} /><path d="M0,104 L24,62 L44,88 L68,54 L100,98 V112 H0 Z" fill="#5E7299" /><Ground y={102} fill="#4C6B57" /><path d="M66,112 Q50,96 58,84" stroke="#D9C79A" strokeWidth="6" fill="none" /><Figure x={66} y={116} s={0.95} robe={RED} look="back" hands={[[12, -20]]} /><path d="M79,98 V122" stroke="#A66A2E" strokeWidth="2.4" />{marks('cups', [[12, 138, 0.8], [30, 138, 0.8], [48, 138, 0.8], [66, 138, 0.8], [84, 138, 0.8], [18, 116, 0.8], [36, 116, 0.8], [27, 95, 0.8]])}</>,
    // मुस्कुराता, हाथ बाँधे बैठा, पीछे नौ प्याले सजे
    9: <><rect width="100" height="150" fill="#F9DC8B" />{marks('cups', [[8, 40, 0.68], [19, 32, 0.68], [30, 26, 0.68], [41, 22, 0.68], [52, 21, 0.68], [63, 23, 0.68], [73, 28, 0.68], [83, 34, 0.68], [93, 42, 0.68]])}<path d="M2,58 Q50,26 98,58 V108 H2 Z" fill="#2563EB" stroke={INK} strokeWidth="1" /><Ground y={108} fill="#B98B4B" /><rect x="28" y="116" width="44" height="22" fill="#7C4A21" stroke={INK} strokeWidth="1" /><path d="M26,130 Q28,86 50,84 Q72,86 74,130 Z" fill={RED} stroke={INK} strokeWidth="1.2" /><path d="M34,104 L62,112 M66,104 L38,112" stroke="#FFF" strokeWidth="7" strokeLinecap="round" /><circle cx="50" cy="72" r="12" fill={SKIN} stroke={INK} strokeWidth="0.8" /><path d="M44,70 h4 M52,70 h4 M44,76 Q50,83 56,76" stroke={INK} strokeWidth="1.5" fill="none" /><path d="M36,66 Q50,46 64,66 Q50,58 36,66 Z" fill="#DC2626" /></>,
    // इंद्रधनुष के नीचे खुश परिवार
    10: <><rect width="100" height="150" fill="#BFE6F7" />{['#DC2626', '#F59E0B', '#FDE047', '#22C55E', '#3B82F6'].map((c, i) => <path key={c} d={`M${2 + i * 4},84 A${48 - i * 4},${54 - i * 4} 0 0 1 ${98 - i * 4},84`} stroke={c} strokeWidth="4.4" fill="none" />)}{marks('cups', Array.from({ length: 10 }, (_, i): [number, number, number] => { const a = Math.PI * (1 - (i + 0.5) / 10); return [50 + Math.cos(a) * 41, 80 - Math.sin(a) * 47, 0.55]; }))}<Ground y={94} fill="#7FB04E" /><House x={78} y={102} s={0.9} /><Figure x={28} y={132} s={1.05} robe={BLUE} hands={[[-14, -58]]} /><Figure x={50} y={132} s={1.05} robe={PINK} hair="#8A4B1C" hands={[[14, -58]]} /><Figure x={71} y={142} s={0.66} robe={ORANGE} hands={[[13, -30]]} /><Figure x={89} y={142} s={0.66} robe={GREEN} hair="#C9821D" hands={[[-13, -30]]} /></>,
  },
  swords: {
    // आँखों पर पट्टी, दो तलवारें आर-पार
    2: <><rect width="100" height="150" fill="#5B74A8" /><Moon x={80} y={24} /><path d="M0,92 H100 V122 H0 Z" fill="#3F7FAE" /><path d="M70,92 l6,-7 l7,7 M12,94 l5,-6 l6,6" fill="#64748B" /><Ground y={120} fill="#9AA3B5" /><rect x="28" y="116" width="44" height="26" fill="#C9CDD8" stroke={INK} strokeWidth="1" />{marks('swords', [[24, 58, 2.6, -32], [76, 58, 2.6, 32]])}<Figure x={50} y={140} s={1.55} robe="#F8FAFC" look="blind" /><path d="M42,84 L62,92 M58,84 L38,92" stroke="#D8DEE8" strokeWidth="8" strokeLinecap="round" /><circle cx="37" cy="91" r="4" fill={SKIN} /><circle cx="63" cy="91" r="4" fill={SKIN} /></>,
    // दिल में लगी चोट
    3: <><Cloud x={24} y={22} s={1.3} fill="#7C86A2" /><Cloud x={76} y={24} s={1.3} fill="#7C86A2" />{[14, 28, 72, 86].map((x) => <path key={x} d={`M${x},40 l-4,14 M${x + 4},116 l-4,14`} stroke="#6B8FC2" strokeWidth="2" />)}<path d="M50,62 C28,32 -2,58 50,114 C102,58 72,32 50,62 Z" fill="#DC2626" stroke={INK} strokeWidth="1.4" />{marks('swords', [[50, 78, 2.1, 180], [36, 78, 1.9, 138], [64, 78, 1.9, 222]])}</>,
    // आराम करता इंसान, दीवार पर टँगी तलवारें
    4: <><rect width="100" height="150" fill="#C9C3E2" /><path d="M58,62 V28 Q74,8 90,28 V62 Z" fill="#FDE68A" stroke={INK} strokeWidth="1.2" /><path d="M74,16 V62 M58,40 H90" stroke={INK} strokeWidth="1.2" /><path d="M59,40 H73 V61 H59 Z" fill="#F87171" /><path d="M75,40 H89 V61 H75 Z" fill="#60A5FA" />{marks('swords', [[14, 42, 1.7, 180], [30, 42, 1.7, 180], [46, 42, 1.7, 180]])}<rect x="6" y="104" width="88" height="30" rx="3" fill="#8A5A34" stroke={INK} strokeWidth="1.2" /><g transform="translate(50 119) rotate(90)">{marks('swords', [[0, 0, 1.7]])}</g><rect x="8" y="88" width="24" height="16" rx="6" fill="#FFF" stroke={INK} strokeWidth="0.8" /><path d="M28,104 V94 Q34,82 60,84 Q88,84 92,96 V104 Z" fill={BLUE} stroke={INK} strokeWidth="1" /><circle cx="22" cy="85" r="9" fill={SKIN} stroke={INK} strokeWidth="0.8" /><path d="M13,84 Q14,74 24,76 Q18,79 17,88 Z" fill="#4B2E1A" /><path d="M20,83 q2,2 4,0 M26,83 q2,2 4,0 M23,89 Q25,90.5 27,89" stroke={INK} strokeWidth="1.1" fill="none" /><path d="M36,74 h7 l-7,7 h7 M48,62 h9 l-9,9 h9" stroke={INK} strokeWidth="1.8" fill="none" /></>,
    // जीतने वाला अकेला, बाकी दो मुँह मोड़कर जाते
    5: <><rect width="100" height="150" fill="#B8C4D6" /><path d="M0,40 q20,-14 36,0 q20,-14 34,2 q18,-8 30,4 V20 H0 Z" fill="#8794AD" /><path d="M0,92 H100 V108 H0 Z" fill="#5B8FB5" /><Ground y={106} fill="#A9A06B" /><Figure x={62} y={112} s={0.75} robe={GREY} look="back" /><Figure x={82} y={108} s={0.62} robe="#5B6673" look="back" />{marks('swords', [[72, 126, 1.5, 96], [70, 141, 1.5, 82], [9, 82, 1.9, -8], [17, 78, 1.9, 8]])}<Figure x={30} y={142} s={1.5} robe={GREEN} hair="#B45309" hands={[[-13, -28], [15, -26]]} />{marks('swords', [[53, 82, 1.9, 6]])}</>,
    // नाव में मुश्किल से दूर जाते
    6: <><rect width="100" height="150" fill="#C5D9E8" /><path d="M0,72 L20,54 L36,68 L54,56 L74,72 Z" fill="#7FA08A" /><Ground y={72} fill="#5FA6CC" /><path d="M0,130 q12,-6 25,0 t25,0 t25,0 t25,0 M0,142 q12,-6 25,0 t25,0 t25,0 t25,0" stroke="#BFE6F7" strokeWidth="2.4" fill="none" />{marks('swords', [[14, 88, 1.5, 180], [24, 88, 1.5, 180], [34, 88, 1.5, 180], [44, 88, 1.5, 180], [54, 88, 1.5, 180], [64, 88, 1.5, 180]])}<Figure x={32} y={118} s={0.95} robe={ORANGE} look="back" /><Figure x={52} y={118} s={0.62} robe={PINK} look="back" /><Figure x={78} y={112} s={1.1} robe={BLUE} look="back" hands={[[10, -30]]} /><path d="M91,40 V136" stroke="#7A4A1E" strokeWidth="3" /><path d="M4,104 H92 L82,124 H16 Z" fill="#8A5A34" stroke={INK} strokeWidth="1.2" /></>,
    // चुपके से तलवारें ले जाता, पीछे तंबू
    7: <><rect width="100" height="150" fill="#FBD36B" />{[[72, RED], [92, BLUE]].map(([x, c]) => <path key={String(x)} d={`M${Number(x) - 16},104 V78 L${x},50 L${Number(x) + 16},78 V104 Z`} fill={String(c)} stroke={INK} strokeWidth="1" />)}<path d="M72,50 V42 l8,3 l-8,3" stroke={INK} strokeWidth="1.2" fill={GOLD} /><Ground y={104} fill="#C7A24A" />{marks('swords', [[76, 122, 1.6, 180], [90, 122, 1.6, 180]])}<g transform="rotate(-10 36 140)"><Figure x={36} y={142} s={1.4} robe={PURPLE} hat="#DC2626" hands={[[-15, -34], [15, -34]]} /></g>{marks('swords', [[6, 78, 1.35, -14], [13, 72, 1.35, -4], [51, 74, 1.35, 4], [58, 77, 1.35, 12], [65, 82, 1.35, 20]])}</>,
    // खुद को घिरा समझती, आँखों पर पट्टी
    8: <><rect width="100" height="150" fill="#A5AFC4" /><path d="M58,54 L66,30 H76 L80,18 L84,30 H94 L100,54 Z" fill="#7C86A2" /><path d="M46,64 Q74,44 100,54 V70 H46 Z" fill="#6B7A63" /><Ground y={116} fill="#A98F62" /><path d="M0,140 q24,-8 50,0 t50,0 V150 H0 Z" fill="#6FA9C9" />{marks('swords', [[8, 98, 2.1, 180], [20, 92, 2.1, 180], [32, 98, 2.1, 180], [68, 98, 2.1, 180], [80, 92, 2.1, 180], [92, 98, 2.1, 180]])}<Figure x={50} y={140} s={1.5} robe={RED} hair="#8A4B1C" look="blind" /><path d="M36,98 Q50,104 64,98 M35,110 Q50,116 65,110" stroke="#F8FAFC" strokeWidth="4" fill="none" />{marks('swords', [[18, 128, 1.5, 180], [84, 128, 1.5, 180]])}</>,
    // रात में चिंता से जागा हुआ
    9: <><rect width="100" height="150" fill="#1F2745" /><Moon x={86} y={16} s={0.7} />{marks('swords', Array.from({ length: 9 }, (_, i): [number, number, number, number] => [42, 12 + i * 7.6, 1.55, 90]))}<rect x="6" y="116" width="88" height="22" fill="#7A4A1E" stroke={INK} strokeWidth="1.2" /><path d="M10,138 V146 M90,138 V146" stroke="#7A4A1E" strokeWidth="6" /><rect x="8" y="104" width="24" height="13" rx="5" fill="#FFF" /><path d="M20,118 Q20,86 34,84 Q48,86 48,118 Z" fill="#F8FAFC" stroke={INK} strokeWidth="1" /><path d="M34,118 Q44,98 66,100 Q92,102 94,118 V126 H34 Z" fill="#8B5CF6" stroke={INK} strokeWidth="1" />{[[52, 112], [66, 110], [80, 113]].map(([x, y]) => <polygon key={x} points={star(x, y, 4, 5)} fill="#FDE047" />)}<circle cx="36" cy="80" r="10" fill={SKIN} stroke={INK} strokeWidth="0.8" /><path d="M25,82 Q24,68 36,68 Q48,68 47,82 Q36,72 25,82 Z" fill="#4B2E1A" /><path d="M26,100 L32,84 M46,100 L40,84" stroke="#F8FAFC" strokeWidth="6" strokeLinecap="round" /><circle cx="32" cy="82" r="4" fill="#DDA87B" /><circle cx="40" cy="82" r="4" fill="#DDA87B" /></>,
    // मुश्किल दौर पीछे, सामने नई सुबह
    10: <><rect width="100" height="150" fill="#3B3A66" /><rect y="40" width="100" height="42" fill="#F59E6B" /><rect y="58" width="100" height="26" fill="#FBD36B" /><polygon points={star(50, 80, 32, 18, 0.72)} fill="#FFE27A" /><circle cx="50" cy="80" r="18" fill="#FFF3C4" /><path d="M0,82 Q50,72 100,82 V150 H0 Z" fill="#5B6B52" /><path d="M36,150 Q42,110 48,80 H54 Q60,110 70,150 Z" fill="#E6D3A0" /><Figure x={51} y={112} s={0.95} robe={RED} look="back" hands={[[-14, -56], [14, -56]]} />{marks('swords', [[10, 98, 1.35, 180], [24, 96, 1.35, 180], [78, 96, 1.35, 180], [91, 98, 1.35, 180], [8, 126, 1.6, 180], [20, 130, 1.6, 180], [32, 124, 1.5, 180], [71, 124, 1.5, 180], [82, 130, 1.6, 180], [94, 126, 1.6, 180]])}</>,
  },
  coins: {
    // दो सिक्के उछालता बाज़ीगर, पीछे डोलते जहाज़
    2: <><rect width="100" height="150" fill="#BFE3F2" /><path d="M0,92 q13,-14 26,0 t26,0 t26,0 t26,0 V122 H0 Z" fill="#3F8FBF" /><Ship x={18} y={82} s={1.1} /><Ship x={84} y={80} s={1.1} /><Ground y={118} fill="#B9A06B" /><path d="M50,84 C30,56 6,72 18,90 C28,102 42,92 50,84 C60,74 74,58 84,74 C92,92 70,104 50,84 Z" fill="none" stroke={GREEN} strokeWidth="4" /><Figure x={50} y={142} s={1.4} robe={ORANGE} hat={RED} hands={[[-19, -36], [19, -40]]} />{marks('coins', [[20, 80, 1.15], [80, 76, 1.15]])}</>,
    // मेहराब पर काम करता कारीगर, दो लोग देखते
    3: <><rect width="100" height="150" fill="#A7ACBA" /><path d="M10,150 V56 Q50,-4 90,56 V150 H76 V62 Q50,22 24,62 V150 Z" fill="#D7DCE6" stroke={INK} strokeWidth="1.2" />{marks('coins', [[50, 24, 0.95], [27, 42, 0.95], [73, 42, 0.95]])}<Ground y={134} fill="#8A6B3F" /><rect x="22" y="112" width="26" height="24" fill="#9C6B3A" stroke={INK} strokeWidth="1" /><Figure x={36} y={114} s={0.95} robe={ORANGE} hands={[[-14, -42]]} /><path d="M20,76 L14,66" stroke="#64748B" strokeWidth="4.5" /><Figure x={62} y={142} s={1.05} robe={GREY} hands={[[-12, -28]]} /><Figure x={82} y={142} s={1.05} robe={PURPLE} hair="#8A4B1C" /><path d="M46,104 h12 v12 h-12 Z" fill="#FFF" stroke={INK} strokeWidth="0.8" /></>,
    // सिक्का सीने से चिपकाए बैठा
    4: <><rect width="100" height="150" fill="#CBD5E1" />{[[4, 58, 14], [20, 48, 12], [68, 50, 13], [83, 60, 14]].map(([x, y, w]) => <rect key={x} x={x} y={y} width={w} height={70} fill="#94A3B8" stroke={INK} strokeWidth="0.8" />)}<Ground y={118} fill="#8F9A6B" /><rect x="26" y="104" width="48" height="32" fill="#7B8794" stroke={INK} strokeWidth="1" /><path d="M24,134 Q26,78 50,74 Q74,78 76,134 Z" fill={RED} stroke={INK} strokeWidth="1.2" /><circle cx="50" cy="60" r="11.5" fill={SKIN} stroke={INK} strokeWidth="0.8" /><path d="M44,59 h4 M52,59 h4 M46,66 h8" stroke={INK} strokeWidth="1.4" /><path d="M38,53 L37,43 L44,48 L50,41 L56,48 L63,43 L62,53 Z" fill={GOLD} stroke={INK} strokeWidth="0.9" />{marks('coins', [[50, 30, 1.05], [50, 98, 1.5], [32, 138, 1.05], [68, 138, 1.05]])}<path d="M28,92 Q32,108 44,106 M72,92 Q68,108 56,106" stroke="#8F1414" strokeWidth="7" fill="none" strokeLinecap="round" /><circle cx="45" cy="106" r="4" fill={SKIN} /><circle cx="55" cy="106" r="4" fill={SKIN} /></>,
    // बर्फ़ में चलते दो लोग, पास में रोशन खिड़की
    5: <><rect width="100" height="150" fill="#34405E" /><path d="M22,86 V36 Q50,-4 78,36 V86 Z" fill="#FDE68A" stroke={INK} strokeWidth="2" /><path d="M50,14 V86 M22,50 H78" stroke="#7C4A21" strokeWidth="2" />{marks('coins', [[50, 26, 0.85], [35, 42, 0.85], [65, 42, 0.85], [35, 68, 0.85], [65, 68, 0.85]])}<Ground y={118} fill="#F1F5F9" /><Figure x={34} y={140} s={1.05} robe="#8A5A34" look="sad" hair="#6B4423" hands={[[-14, -26]]} /><path d="M19,96 V142" stroke="#A66A2E" strokeWidth="2.8" /><Figure x={64} y={140} s={1} robe="#4B6B7A" look="sad" hands={[[13, -22]]} />{[[8, 20], [14, 60], [90, 26], [86, 62], [8, 96], [92, 100], [48, 104], [82, 118], [20, 112], [6, 126]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="2.2" fill="#FFF" />)}</>,
    // तराज़ू लेकर ज़रूरतमंदों को बाँटता
    6: <><rect width="100" height="150" fill="#D7E6B8" />{marks('coins', [[50, 14, 0.75], [22, 20, 0.75], [78, 20, 0.75], [10, 44, 0.75], [90, 44, 0.75], [16, 72, 0.75]])}<Ground y={120} fill="#B9A06B" /><Figure x={50} y={136} s={1.5} robe={RED} hat={PURPLE} hands={[[-15, -30], [16, -40]]} /><path d="M74,74 V84 M62,84 H86 M64,84 l-4,11 h8 Z M84,84 l-4,11 h8 Z" stroke="#92610A" strokeWidth="1.8" fill="none" /><Figure x={18} y={144} s={0.85} robe="#8A8F6B" hands={[[12, -40]]} /><Figure x={84} y={146} s={0.8} robe="#6B7F9A" hands={[[-12, -42]]} /></>,
    // पौधे पर पकते सिक्के देखता किसान
    7: <><rect width="100" height="150" fill="#CFE8F3" /><path d="M0,96 Q30,78 60,94 Q82,82 100,92 V120 H0 Z" fill="#A7C97B" /><Ground y={114} fill="#9A7443" /><path d="M66,140 V70" stroke="#6B4423" strokeWidth="5" /><ellipse cx="66" cy="84" rx="31" ry="44" fill={GREEN} /><ellipse cx="66" cy="78" rx="23" ry="32" fill="#43924F" />{marks('coins', [[66, 50, 0.82], [50, 66, 0.82], [82, 66, 0.82], [66, 80, 0.82], [48, 94, 0.82], [84, 94, 0.82], [66, 110, 0.82]])}<Figure x={19} y={140} s={1.2} robe={ORANGE} hat="#D9B45B" hands={[[13, -30]]} /><path d="M36,146 V94 M36,95 L27,99" stroke="#6B4423" strokeWidth="3" fill="none" /></>,
    // ध्यान से एक-एक सिक्का बनाता कारीगर
    8: <><rect width="100" height="150" fill="#F3E3B3" /><rect x="76" y="8" width="8" height="134" fill="#7A4A1E" />{marks('coins', [[80, 20, 0.95], [80, 42, 0.95], [80, 64, 0.95], [80, 86, 0.95], [80, 108, 0.95], [62, 137, 0.9], [90, 137, 0.9]])}<Ground y={146} fill="#A8894B" /><path d="M8,124 H60 M14,124 V146 M54,124 V146" stroke="#7A4A1E" strokeWidth="6" /><Figure x={26} y={126} s={1.25} robe={BLUE} hands={[[16, -28], [14, -50]]} /><path d="M20,82 H33 L36,122 H16 Z" fill="#8A5A34" />{marks('coins', [[52, 106, 1.15]])}<path d="M43,64 L56,82" stroke="#7A4A1E" strokeWidth="3" /><path d="M50,84 L62,76" stroke="#64748B" strokeWidth="7" /></>,
    // अपने बगीचे में खुश स्त्री, हाथ पर चिड़िया
    9: <><rect width="100" height="150" fill="#FBE08A" /><path d="M0,84 H100 V150 H0 Z" fill="#5E9B45" />{[[14, 104], [32, 118], [14, 130], [68, 118], [86, 104], [86, 130]].map(([x, y]) => <circle key={`${x}${y}`} cx={x} cy={y} r="15" fill="#3F8238" />)}{marks('coins', [[12, 98, 0.75], [27, 108, 0.75], [11, 118, 0.75], [27, 129, 0.75], [73, 108, 0.75], [88, 98, 0.75], [73, 129, 0.75], [88, 118, 0.75], [88, 138, 0.75]])}{[[20, 140], [80, 142], [8, 138]].map(([x, y]) => <g key={x}>{[[0, 0], [5, 0], [2.5, 4.5]].map(([dx, dy]) => <circle key={`${dx}${dy}`} cx={x + dx} cy={y + dy} r="2.8" fill={PURPLE} />)}</g>)}<Figure x={50} y={144} s={1.6} robe="#F59E0B" hair="#8A4B1C" hands={[[15, -44], [-13, -24]]} /><path d="M70,70 Q66,58 76,56 Q82,52 84,58 L89,60 L84,63 Q82,72 70,70 Z" fill="#DC2626" stroke={INK} strokeWidth="0.8" /><circle cx="80" cy="58" r="1.3" fill="#FFF" /></>,
    // तीन पीढ़ियाँ, घर और कुत्ता
    10: <><rect width="100" height="150" fill="#CFE3F5" /><House x={52} y={92} s={1.9} /><path d="M0,150 V22 Q12,10 24,22 V150 Z M76,150 V22 Q88,10 100,22 V150 Z" fill="#B8BECB" stroke={INK} strokeWidth="1" /><Ground y={124} fill="#A9A06B" />{marks('coins', [[12, 30, 0.78], [12, 50, 0.78], [12, 70, 0.78], [12, 90, 0.78], [88, 30, 0.78], [88, 50, 0.78], [88, 70, 0.78], [88, 90, 0.78], [36, 16, 0.78], [64, 16, 0.78]])}<Figure x={20} y={144} s={1.05} robe={PURPLE} hair="#F1F5F9" hands={[[14, -24]]} /><Figure x={48} y={138} s={1.05} robe={BLUE} hands={[[12, -30]]} /><Figure x={70} y={138} s={1.05} robe={RED} hair="#8A4B1C" /><Figure x={87} y={144} s={0.62} robe={ORANGE} /><path d="M34,146 V138 H46 L48,132 L53,135 L50,140 V146 M34,138 L30,132" stroke="#F8FAFC" strokeWidth="4" fill="none" strokeLinejoin="round" /></>,
  },
};
