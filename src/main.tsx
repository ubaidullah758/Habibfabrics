import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { AppErrorBoundary } from './components/AppErrorBoundary';
import { LanguageProvider } from './context/LanguageContext';
import { registerServiceWorker } from './utils/pwaManager';
import './index.css';

// Bridge window.print() to Android's native PrintManager inside Capacitor APK
if (typeof window !== 'undefined' && typeof (window as any).AndroidPrint?.print === 'function') {
  window.print = () => {
    (window as any).AndroidPrint.print();
  };
}

// Register Service Worker for web PWA & offline mode (skip inside native Capacitor APK)
const isCapacitorNative = typeof window !== 'undefined' && Boolean((window as any).Capacitor?.isNativePlatform?.());
if (!isCapacitorNative) {
  registerServiceWorker();
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <LanguageProvider>
        <App />
      </LanguageProvider>
    </AppErrorBoundary>
  </StrictMode>,
);

