import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

// Register PWA service worker for automatic offline asset updates
try {
  registerSW({
    immediate: true,
    onOfflineReady() {
      // Offline cache is ready for seamless local-first use
    },
  });
} catch {
  // Ignore registration errors in restricted preview sandboxes
}

createRoot(document.getElementById('root')!).render(<App />);
