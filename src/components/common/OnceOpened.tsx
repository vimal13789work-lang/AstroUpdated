import React, { Suspense, useState } from 'react';

/** अंदर की चीज़ पहली बार खुलने पर ही लोड हो; फिर बनी रहे, ताकि बंद होने का एनिमेशन भी चले */
export const OnceOpened: React.FC<{ open: boolean; children: React.ReactNode }> = ({ open, children }) => {
  const [seen, setSeen] = useState(open);
  if (open && !seen) setSeen(true);
  return seen || open ? <Suspense fallback={null}>{children}</Suspense> : null;
};
