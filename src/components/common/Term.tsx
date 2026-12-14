import React, { useEffect, useState } from 'react';
import { GLOBAL_VEDIC_GLOSSARY, VedicGlossaryTerm } from '../VedicGlossaryModal';

interface TermProps {
  termId: string;
  children?: React.ReactNode;
  display?: string;
}

export const Term: React.FC<TermProps> = ({ termId, children, display }) => {
  const [isOpen, setIsOpen] = useState(false);
  const glossaryItem: VedicGlossaryTerm | undefined = GLOBAL_VEDIC_GLOSSARY.find(
    (item) => item.id === termId
  );

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen]);

  if (!glossaryItem) {
    return <span>{children || display || termId}</span>;
  }

  const label = children || display || glossaryItem.termHi;

  return (
    <span className="relative inline-block">
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        className="underline decoration-dotted decoration-light-primary/60 dark:decoration-dark-primary/60 hover:decoration-solid text-light-on-surface dark:text-dark-on-surface font-medium cursor-help"
        title="क्लिक करके सरल अर्थ समझें"
      >
        {label}
      </button>

      {isOpen && (
        <>
          <div aria-hidden="true" className="fixed inset-0 z-40 print:hidden" onClick={() => setIsOpen(false)} />
          <div
            role="dialog"
            aria-label={glossaryItem.termHi}
            className="absolute left-0 bottom-full mb-2 w-72 max-w-[calc(100vw-2rem)] rounded-xl border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-lowest dark:bg-dark-surface-container shadow-xl z-50 p-3.5 flex flex-col gap-2 text-left print:hidden"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="text-[11px] font-medium text-light-secondary dark:text-dark-secondary">
                  {glossaryItem.categoryLabelHi} · {glossaryItem.sanskritRootHi}
                </div>
                <h4 className="font-headline text-sm font-semibold text-light-on-surface dark:text-dark-on-surface mt-0.5">
                  {glossaryItem.termHi}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close glossary definition"
                className="w-8 h-8 rounded-full flex items-center justify-center text-light-on-surface-variant dark:text-dark-on-surface-variant hover:bg-light-surface-container dark:hover:bg-dark-surface-container shrink-0 transition-colors"
              >
                <span className="material-symbols-outlined text-[14px]" aria-hidden="true">close</span>
              </button>
            </div>
            <p className="text-xs leading-relaxed text-light-on-surface dark:text-dark-on-surface">
              {glossaryItem.definitionHi}
            </p>
            <p className="text-[11px] leading-relaxed text-light-on-surface-variant dark:text-dark-on-surface-variant pt-1 border-t border-light-outline-variant dark:border-dark-outline-variant">
              <strong>उपयोग:</strong> {glossaryItem.practicalUseHi}
            </p>
          </div>
        </>
      )}
    </span>
  );
};
