import React, { useMemo, useState } from 'react';
import {
  RAMAL_ANSWER_TEXT, RAMAL_HOUSES, RAMAL_KIND_TEXT, RAMAL_QUALITY_TEXT,
  ramalReading, shaklOf, throwRamalDice, type RamalDie, type RamalFigure, type RamalRow, type RamalTopic,
} from '../../lib/ramal';

const TOPICS: readonly (readonly [RamalTopic, string, string])[] = [
  ['general', 'कोई इच्छा', 'A wish'], ['career', 'नौकरी', 'Job'], ['wealth', 'धन', 'Money'], ['marriage', 'विवाह', 'Marriage'],
  ['property', 'घर, ज़मीन', 'Home, land'], ['health', 'रोग जाएगा?', 'Will illness go?'], ['travel', 'यात्रा', 'Travel'],
];
const START: RamalDie[] = Array.from({ length: 8 }, () => [1, 1] as const);
const flip = (r: RamalRow): RamalRow => (r === 1 ? 2 : 1);

const Dots: React.FC<{ rows: readonly RamalRow[] }> = ({ rows }) => (
  <span aria-hidden="true" className="flex flex-col items-center gap-1">
    {rows.map((r, i) => (
      <span key={i} className="flex gap-1.5">
        {Array.from({ length: r }, (_, j) => <span key={j} className="w-1.5 h-1.5 rounded-full bg-current" />)}
      </span>
    ))}
  </span>
);

/** रमल का प्रस्तार: पाँसे यहाँ फेंकें या अपने असली पाँसों के बिंदु भरें। topic मिले तो विषय बाहर से चलता है */
export const RamalCast: React.FC<{ isEn: boolean; topic?: RamalTopic }> = ({ isEn, topic: given }) => {
  const l = isEn ? 1 : 0;
  const [picked, setPicked] = useState<RamalTopic>('general');
  const topic = given ?? picked;
  const [dice, setDice] = useState<{ topic: RamalTopic; d: RamalDie[] } | null>(null);
  const [own, setOwn] = useState<RamalDie[] | null>(null);
  // हर सवाल की अपनी फेंक: विषय बदला तो पुरानी फेंक नहीं चलती
  const cast = dice?.topic === topic ? dice.d : null;
  const r = useMemo(() => (cast ? ramalReading(cast, topic) : null), [cast, topic]);
  const soft = 'text-light-on-surface-variant dark:text-dark-on-surface-variant';
  const btn = 'min-h-11 px-4 rounded-md font-semibold text-body-sm cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary';
  const line = 'border border-light-outline-variant dark:border-dark-outline-variant';

  return (
    <div data-ramal className="flex flex-col gap-3 text-body-sm text-light-on-surface dark:text-dark-on-surface">
      {!given && (
        <div className="flex flex-wrap gap-2" role="group" aria-label={isEn ? 'Question about' : 'सवाल किस बारे में'}>
          {TOPICS.map(([id, hi, en]) => (
            <button key={id} type="button" aria-pressed={topic === id} onClick={() => setPicked(id)}
              className={`${btn} ${topic === id ? 'bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary' : line}`}>
              {isEn ? en : hi}
            </button>
          ))}
        </div>
      )}
      <p className={soft}>{isEn ? 'Hold one question in mind and throw once.' : 'एक सवाल मन में रखें और एक ही बार फेंकें।'}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => { setOwn(null); setDice({ topic, d: throwRamalDice() }); }}
          className={`${btn} bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary`}>
          {isEn ? 'Throw the eight dice' : 'आठ पाँसे फेंकें'}
        </button>
        <button type="button" aria-expanded={own !== null} onClick={() => setOwn(own ? null : START)} className={`${btn} ${line}`}>
          {isEn ? 'I have my own dice' : 'मेरे पास अपने पाँसे हैं'}
        </button>
      </div>

      {own && (
        <div className={`rounded-md p-3 flex flex-col gap-3 ${line}`}>
          <p className={soft}>
            {isEn
              ? 'Place both rods one below the other and count from the right. Tap a row to switch between one and two dots. No dice? Toss a coin for each row: heads one dot, tails two.'
              : 'दोनों छड़ें ऊपर-नीचे रखें और दाईं ओर से गिनें। पंक्ति छूकर एक या दो बिंदु करें। पाँसे न हों तो हर पंक्ति के लिए सिक्का उछालें: चित एक बिंदु, पट दो।'}
          </p>
          {[0, 4].map((from) => (
            <div key={from} className="grid grid-cols-4 gap-2" dir="rtl">
              {own.slice(from, from + 4).map((die, i) => (
                <div key={i} className={`rounded-md overflow-hidden ${line}`}>
                  {[0, 1].map((row) => (
                    <button key={row} type="button"
                      aria-label={isEn ? `Rod ${from ? 2 : 1}, die ${i + 1}, row ${row + 1}: ${die[row]} dots` : `छड़ ${from ? 2 : 1}, पाँसा ${i + 1}, पंक्ति ${row + 1}: ${die[row]} बिंदु`}
                      onClick={() => setOwn(own.map((d, k) => (k !== from + i ? d : row === 0 ? [flip(d[0]), d[1]] : [d[0], flip(d[1])])))}
                      className="w-full min-h-11 flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-light-primary dark:focus-visible:ring-dark-primary">
                      <Dots rows={[die[row]]} />
                    </button>
                  ))}
                </div>
              ))}
            </div>
          ))}
          <button type="button" onClick={() => setDice({ topic, d: own })} className={`${btn} self-start bg-light-primary dark:bg-dark-primary text-light-on-primary dark:text-dark-on-primary`}>
            {isEn ? 'Read this throw' : 'इस फेंक का फल देखें'}
          </button>
        </div>
      )}

      {r && (
        <div aria-live="polite" className="flex flex-col gap-3">
          <div>
            <p className="font-headline text-headline-md">{RAMAL_ANSWER_TEXT[r.answer][l]}</p>
            <p>
              {isEn
                ? `Your question belongs to house ${r.house} (${RAMAL_HOUSES[r.house - 1][1]}). The deciding figure is ${r.decider.en}: ${RAMAL_KIND_TEXT[r.decider.kind][1]}, ${RAMAL_QUALITY_TEXT[r.decider.quality][1]}.`
                : `आपका सवाल घर ${r.house} का है (${RAMAL_HOUSES[r.house - 1][0]})। फैसला करने वाली शकल ${r.decider.hi} है: ${RAMAL_KIND_TEXT[r.decider.kind][0]}, ${RAMAL_QUALITY_TEXT[r.decider.quality][0]}।`}
            </p>
            {!r.agree && topic !== 'health' && <p className={soft}>{isEn ? `Houses ${r.house}, 14 and 15 did not agree, so houses ${r.house} and 14 were joined into one figure.` : `घर ${r.house}, 14 और 15 एक जैसे नहीं थे, इसलिए घर ${r.house} और 14 को जोड़कर यह शकल बनी।`}</p>}
            {r.answer === 'unclear' && <p>{isEn ? 'The verse and its commentary differ on this figure, so no answer is given.' : 'इस शकल पर मूल श्लोक और टीका अलग कहते हैं, इसलिए उत्तर नहीं दिया।'}</p>}
            <p className={`text-label-sm ${soft}`}>{isEn ? `Source: Ramal Navaratna ${topic === 'health' ? '5.74-75' : '5.7-17'}` : `स्रोत: रमलनवरत्न ${topic === 'health' ? '5.74-75' : '5.7-17'}`}</p>
          </div>
          <details open={!given}>
            <summary className="min-h-11 flex items-center cursor-pointer font-semibold">{isEn ? 'The full chart of 16 houses' : '16 घरों का पूरा प्रस्तार'}</summary>
            <ol className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              {r.chart.map((f: RamalFigure, i) => {
                const s = shaklOf(f);
                const used = i + 1 === r.house || (topic !== 'health' && (i === 13 || i === 14));
                return (
                  <li key={i} className={`rounded-md p-2 flex items-center gap-3 border ${used ? 'border-light-primary dark:border-dark-primary' : 'border-light-outline-variant dark:border-dark-outline-variant'}`}>
                    <Dots rows={f} />
                    <span className="min-w-0">
                      <strong className="block">{`${i + 1}. ${isEn ? s.en : s.hi}`}</strong>
                      <span className={`block text-label-sm ${soft}`}>{RAMAL_HOUSES[i][l]}</span>
                    </span>
                  </li>
                );
              })}
            </ol>
          </details>
        </div>
      )}
    </div>
  );
};
