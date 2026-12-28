import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { onNewVersionActive, reloadOnMissingFile, trackTouch, watchForUpdates } from './lib/appUpdate';
import iconFont from './assets/fonts/app-icons.woff2?url';
import './index.css';

// सिर्फ़ ऐप के अपने आइकन (scripts/subset-icons.py), ताकि धीमे या बंद इंटरनेट पर भी चित्र ही दिखें
document.fonts.add(new FontFace('Material Symbols Outlined', `url(${iconFont})`, { weight: '100 700', display: 'block' }));

trackTouch();
reloadOnMissingFile();

// Register PWA service worker for automatic offline asset updates
try {
  registerSW({
    immediate: true,
    onRegisteredSW(_url, registration) {
      watchForUpdates(registration);
    },
    onNeedReload: onNewVersionActive,
    onOfflineReady() {
      // Offline cache is ready for seamless local-first use
    },
  });
} catch {
  // Ignore registration errors in restricted preview sandboxes
}

createRoot(document.getElementById('root')!).render(<App />);
