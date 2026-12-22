import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { onNewVersionActive, trackTouch, watchForUpdates } from './lib/appUpdate';
import './index.css';

trackTouch();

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
