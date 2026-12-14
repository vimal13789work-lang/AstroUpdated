import React, { useEffect, useState } from 'react';

interface ReadingProgressBarProps {
  hidden?: boolean;
}

export const ReadingProgressBar: React.FC<ReadingProgressBarProps> = ({ hidden = false }) => {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (hidden) return;
    let rafId = 0;
    const update = () => {
      rafId = 0;
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop || 0;
      const maxScroll = Math.max(0, doc.scrollHeight - window.innerHeight);
      if (maxScroll <= 120) {
        setProgress(0);
        return;
      }
      setProgress(Math.min(100, Math.max(0, (scrollTop / maxScroll) * 100)));
    };
    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(update);
      }
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [hidden]);

  if (hidden || progress <= 1) return null;

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 inset-x-0 z-50 h-[3px] pointer-events-none print:hidden"
    >
      <div
        className="h-full bg-gradient-to-r from-[#C81E3A] via-[#EA580C] to-[#F59E0B] dark:from-[#FFB703] dark:via-[#FB7185] dark:to-[#818CF8] origin-left will-change-transform transition-transform duration-100 shadow-[0_0_8px_rgba(234,88,12,0.45)] dark:shadow-[0_0_8px_rgba(255,183,3,0.45)] motion-reduce:transition-none"
        style={{ transform: `scaleX(${progress / 100})` }}
      />
    </div>
  );
};
