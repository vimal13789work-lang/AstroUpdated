/** जहाँ फल पर प्रतिशत या अंक दिखता है: वह ऐप का हिसाब है, किसी ग्रंथ का नहीं */
export function AppScoreNote({ isEn }: { isEn: boolean }) {
  return (
    <p role="note" className="text-xs leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant">
      {isEn
        ? 'Percentages on results here are the app’s own calculation, not from any scripture. Treat them as a rough guide.'
        : 'यहाँ फल के साथ दिखने वाले प्रतिशत ऐप का अपना हिसाब हैं, किसी ग्रंथ के नहीं। इन्हें मोटा अंदाज़ा मानें।'}
    </p>
  );
}
