import React, { useMemo, useState } from 'react';
import type { CityLocation } from '../../data/indianCities';
import { useAppSettings } from '../../context/AppSettingsContext';
import { useUserProfile } from '../../context/UserProfileContext';
import { evaluateAllShastrasForTimeSpan, todaySpan } from '../../lib/allShastraTimeSpanEngine';
import { feedbackSummary, loadDayFeedback, saveDayFeedback, toneOf, type DayAnswer } from '../../lib/dayFeedback';
import { formatDigits } from '../../lib/numeralUtils';

const isoDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const SAID = {
  1: ['दिन अच्छा रहेगा', 'a good day'],
  0: ['दिन मिला-जुला रहेगा', 'a mixed day'],
  '-1': ['दिन थोड़ा धीमा रहेगा', 'a slow day'],
} as const;

/** "क्या यह सही निकला?" शाम 7 के बाद आज के लिए, उससे पहले बीते कल के लिए */
export const SimpleFeedbackCard: React.FC<{ city: CityLocation; today: Date; nowMinutes: number }> = ({ city, today, nowMinutes }) => {
  const { languageMode, numeralStyle } = useAppSettings();
  const { profile, kundali, ashtakavargaReport, birthCity, activeProfileId } = useUserProfile();
  const isEn = languageMode === 'en';
  const lang = isEn ? 1 : 0;
  const evening = nowMinutes >= 19 * 60;
  const [askMore, setAskMore] = useState(false);
  const [version, setVersion] = useState(0);

  const day = useMemo(() => new Date(today.getFullYear(), today.getMonth(), today.getDate() - (evening ? 0 : 1), 12), [today, evening]);
  const date = isoDay(day);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const list = useMemo(() => loadDayFeedback(activeProfileId), [activeProfileId, version]);
  const answered = list.find((f) => f.date === date);

  const said = useMemo(() => {
    const span = todaySpan(day);
    const r = evaluateAllShastrasForTimeSpan({
      startDateTime: span.start,
      endDateTime: span.end,
      kundali,
      ashtakavargaReport,
      profile,
      birthCity,
      currentCity: city,
      languageMode,
    });
    return { tone: toneOf(r.overallScore), scores: Object.fromEntries(r.shastras.map((s) => [s.id, s.score])) };
  }, [day, kundali, ashtakavargaReport, profile, birthCity, city, languageMode]);

  if (profile.isDefault) return null;

  const answer = (a: DayAnswer) => {
    saveDayFeedback({ profileId: activeProfileId, date, answer: a, told: said.tone, scores: said.scores });
    setAskMore(false);
    setVersion((v) => v + 1);
  };
  const sum = feedbackSummary(list);
  const btn = 'flex-1 min-h-[44px] px-3 rounded-lg border border-border bg-background text-sm font-bold text-foreground hover:bg-muted';
  const when = evening ? ['आज', 'Today'][lang] : ['कल', 'Yesterday'][lang];

  return (
    <section data-simple-feedback className="bg-card border border-border rounded-xl p-3 flex flex-col gap-2">
      <h2 className="text-base font-bold text-foreground">{isEn ? 'Did it turn out right?' : 'क्या यह सही निकला?'}</h2>
      {answered ? (
        <p className="text-sm text-foreground">{isEn ? `Thank you, your answer for ${when.toLowerCase()} is saved.` : `धन्यवाद, ${when} का जवाब सहेज लिया।`}</p>
      ) : (
        <>
          <p className="text-sm leading-snug text-foreground">
            {isEn ? `${when} we said: ${SAID[said.tone][1]}.` : `${when} के लिए ऐप ने कहा था: ${SAID[said.tone][0]}।`}
            {askMore && <span className="block font-bold">{isEn ? 'How was the day, then?' : 'तो दिन असल में कैसा रहा?'}</span>}
          </p>
          <div className="flex gap-2">
            {askMore ? (
              <>
                {said.tone !== 1 && (
                  <button type="button" className={btn} onClick={() => answer('better')}>{isEn ? 'Better than that' : 'उससे अच्छा'}</button>
                )}
                {said.tone !== -1 && (
                  <button type="button" className={btn} onClick={() => answer('worse')}>{isEn ? 'Worse than that' : 'उससे ख़राब'}</button>
                )}
                <button type="button" className={btn} onClick={() => setAskMore(false)}>{isEn ? 'Back' : 'वापस'}</button>
              </>
            ) : (
              <>
                <button type="button" className={btn} onClick={() => answer('yes')}>{isEn ? 'Yes, right' : 'हाँ, सही'}</button>
                <button type="button" className={btn} onClick={() => setAskMore(true)}>{isEn ? 'No' : 'नहीं'}</button>
              </>
            )}
          </div>
        </>
      )}
      <p className="text-xs leading-snug text-foreground/80">
        {formatDigits(
          sum.learning
            ? isEn
              ? `Right on ${sum.right} of ${sum.total} days so far. The shastras that were right for you now count more.`
              : `अब तक ${sum.total} में से ${sum.right} दिन सही। जो शास्त्र आपके लिए सही रहे, उनका वज़न अब ज़्यादा है।`
            : isEn
              ? `After ${sum.left} more answers the app starts learning which shastras are right for you.`
              : `${sum.left} जवाब और मिलते ही ऐप सीखने लगेगी कि आपके लिए कौन सा शास्त्र सही रहता है।`,
          numeralStyle,
        )}
      </p>
    </section>
  );
};
