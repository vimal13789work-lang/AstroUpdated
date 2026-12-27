import React, { useId, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { triggerHaptic } from '../../lib/uxEnhancements';
import { cn } from '../../lib/utils';
import { BigButton, useSay } from '../app/kit';

/** पहले आसान नतीजा, गहराई इस बटन के पीछे। एक बार खोला तो अगली बार भी खुला मिलता है। */
export const SeeAll: React.FC<{ id: string; label: string; children: () => React.ReactNode }> = ({ id, label, children }) => {
  const { say } = useSay();
  const key = `ui.seeAll.${id}`;
  const box = useId();
  const [open, setOpen] = useState(() => {
    try {
      return localStorage.getItem(key) === '1';
    } catch {
      return false;
    }
  });
  const toggle = () => {
    triggerHaptic('light');
    setOpen(!open);
    try {
      localStorage.setItem(key, open ? '0' : '1');
    } catch {
      // ignore
    }
  };
  return (
    <>
      <BigButton look="soft" data-see-all={id} aria-expanded={open} aria-controls={box} onClick={toggle}>
        {open ? say('कम दिखाएँ', 'Show less') : label}
        <ChevronDown className={cn('h-5 w-5 transition-transform motion-reduce:transition-none', open && 'rotate-180')} aria-hidden="true" />
      </BigButton>
      <div id={box} hidden={!open} data-stack className={open ? 'flex flex-col gap-3' : undefined}>{open && children()}</div>
    </>
  );
};
