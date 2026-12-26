import React, { useMemo } from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { calculateElementAndGunaBalance } from '../../lib/kundaliDeepSuiteEngine';
import { formatDigits } from '../../lib/numeralUtils';
import type { KundaliData } from '../../lib/vedicKundali';

export const ElementGunaPanel: React.FC<{ kundali: KundaliData; isEn: boolean }> = ({ kundali, isEn }) => {
  const { numeralStyle } = useAppSettings();
  const d = (v: string | number) => formatDigits(v, numeralStyle);
  const elementGuna = useMemo(() => calculateElementAndGunaBalance(kundali), [kundali]);
  return (
    <>
            <div className="rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3 flex flex-col gap-2">
              <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Pancha Tattva (Element Balance)' : 'तत्व संतुलन (अग्नि/पृथ्वी/वायु/जल)'}
              </span>
              {elementGuna.elements.map((el) => (
                <div key={el.key} className="flex flex-col gap-0.5">
                  <div className="flex justify-between text-[11px]">
                    <span>{isEn ? el.labelEn : el.labelHi}</span>
                    <span className="font-mono tabular-nums">{d(el.pct)}%</span>
                  </div>
                  <div className="h-1.5 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                    <div
                      className="h-full bg-light-primary dark:bg-dark-primary"
                      style={{ width: `${el.pct}%` }}
                    />
                  </div>
                </div>
              ))}
              <p className="text-[11px] text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1">
                {isEn ? elementGuna.balanceTipEn : elementGuna.balanceTipHi}
              </p>
            </div>

            <div className="rounded border border-light-outline-variant/80 dark:border-dark-outline-variant/80 p-3 flex flex-col gap-2">
              <span className="font-semibold text-light-on-surface dark:text-dark-on-surface">
                {isEn ? 'Tri-Guna Temperament' : 'त्रिगुण स्वभाव (सत्त्व/रजस्/तमस्)'}
              </span>
              {elementGuna.gunas.map((g) => (
                <div key={g.key} className="flex flex-col gap-0.5">
                  <div className="flex justify-between text-[11px]">
                    <span>{isEn ? g.labelEn : g.labelHi}</span>
                    <span className="font-mono tabular-nums">{d(g.pct)}%</span>
                  </div>
                  <div className="h-1.5 rounded bg-light-surface-container-high dark:bg-dark-surface-container-high overflow-hidden">
                    <div
                      className="h-full bg-amber-600 dark:bg-amber-400"
                      style={{ width: `${g.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
    </>
  );
};
