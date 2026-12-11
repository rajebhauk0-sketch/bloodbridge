import {createRoot} from 'react-dom/client';
import {registerSW} from 'virtual:pwa-register';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);

if (typeof window !== 'undefined') {
  if (import.meta.env.PROD) {
    window.addEventListener(
      'load',
      () => {
        window.setTimeout(() => {
          registerSW({immediate: false});
        }, 1200);
      },
      {once: true}
    );
  } else if ('serviceWorker' in navigator) {
    navigator.serviceWorker
      .getRegistrations()
      .then((regs) => Promise.all(regs.map((r) => r.unregister())))
      .catch(() => {});
  }
}
