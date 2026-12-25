/**
 * जिस हिस्से का कोई छपा ग्रंथ अभी नहीं मिला, वहाँ यह साफ़ लिखा रहे।
 * किताब मिलते ही यह नोट हटे; न मिले तो हिस्सा ही हटे।
 */
export function NoBookNote({ isEn, hi, en }: { isEn: boolean; hi?: string; en?: string }) {
  return (
    <p
      role="note"
      className="rounded-md border border-amber-600/40 dark:border-amber-400/40 bg-amber-50 dark:bg-amber-950/30 px-3 py-2 text-xs leading-relaxed text-amber-900 dark:text-amber-200"
    >
      <strong>{isEn ? 'No printed source found yet. ' : 'इसका छपा ग्रंथ अभी नहीं मिला। '}</strong>
      {isEn
        ? en ?? 'The answers here are the app’s own wording. Treat them as reflection, not as scripture.'
        : hi ?? 'यहाँ के उत्तर ऐप के अपने शब्द हैं। इन्हें मनन के लिए पढ़ें, शास्त्र का वचन न मानें।'}
    </p>
  );
}
