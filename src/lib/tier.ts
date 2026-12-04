import { StatusBadgeVariant } from '../components/common/StatusBadge';

export interface ScoreTierResult {
  score: number;
  label: 'उत्तम' | 'शुभ' | 'सामान्य' | 'सावधानी';
  variant: StatusBadgeVariant;
  reason: string;
}

export function getScoreTier(score: number, contextLabel: string = 'योग'): ScoreTierResult {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  if (clamped >= 85) {
    return {
      score: clamped,
      label: 'उत्तम',
      variant: 'good',
      reason: `अत्यंत अनुकूल ${contextLabel} · सकारात्मक फल`,
    };
  } else if (clamped >= 70) {
    return {
      score: clamped,
      label: 'शुभ',
      variant: 'good',
      reason: `अनुकूल ${contextLabel} · सफलता दायक`,
    };
  } else if (clamped >= 50) {
    return {
      score: clamped,
      label: 'सामान्य',
      variant: 'caution',
      reason: `मध्यम ${contextLabel} · सावधानी अपेक्षित`,
    };
  } else {
    return {
      score: clamped,
      label: 'सावधानी',
      variant: 'bad',
      reason: `प्रतिकूल ${contextLabel} · नया कार्य टालें`,
    };
  }
}
