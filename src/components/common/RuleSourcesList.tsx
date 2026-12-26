import React from 'react';
import { useAppSettings } from '../../context/AppSettingsContext';
import { isHidden } from '../../data/unverifiedFeatures';
import { RULE_SOURCES, SOURCE_LEVEL_LABEL } from '../../lib/shastraSources';

/** कौन सा नियम किस ग्रंथ से */
export const RuleSourcesList: React.FC = () => {
  const isEn = useAppSettings().languageMode === 'en';
  return (
    <details data-rule-sources className="rounded-lg border border-light-outline-variant dark:border-dark-outline-variant px-3">
      <summary className="min-h-[44px] flex items-center cursor-pointer text-sm font-bold text-light-on-surface dark:text-dark-on-surface">
        {isEn ? 'Which rule comes from which text' : 'कौन सा नियम किस ग्रंथ से है'}
      </summary>
      <ul className="pb-3 flex flex-col gap-2 text-xs leading-snug text-light-on-surface dark:text-dark-on-surface">
        {RULE_SOURCES.filter((r) => !r.feature || !isHidden(r.feature)).map((r) => (
          <li key={r.ruleEn}>
            {isEn ? r.ruleEn : r.ruleHi}
            <span className="block text-light-on-surface-variant dark:text-dark-on-surface-variant">
              {isEn ? r.source.en : r.source.hi} · {SOURCE_LEVEL_LABEL[r.source.level][isEn ? 1 : 0]}
            </span>
          </li>
        ))}
      </ul>
    </details>
  );
};
