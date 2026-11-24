/**
 * DARZZY PWA & Offline Manager
 * Supports offline usage without internet and installable mobile/desktop app.
 */

let deferredInstallPrompt: any = null;

export const registerServiceWorker = () => {
  if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
    // In local development or localhost, unregister any active service worker and clear cache
    const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' || window.location.hostname.startsWith('192.168.');
    if (isLocal || import.meta.env.DEV) {
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        for (const registration of registrations) {
          registration.unregister();
        }
      });
      if ('caches' in window) {
        caches.keys().then((names) => {
          for (const name of names) {
            caches.delete(name);
          }
        });
      }
      return;
    }

    window.addEventListener('load', () => {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => {
          // Check for updates automatically on page reload
          reg.onupdatefound = () => {
            const installingWorker = reg.installing;
            if (installingWorker) {
              installingWorker.onstatechange = () => {
                if (installingWorker.state === 'installed') {
                  if (navigator.serviceWorker.controller) {
                    // New update available, auto activate
                    window.location.reload();
                  }
                }
              };
            }
          };
        })
        .catch((err) => {
          console.warn('DARZZY PWA Service Worker registration failed:', err);
        });
    });

    // Capture install prompt for PWA
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      window.dispatchEvent(new CustomEvent('darzzy_pwa_installable'));
    });

    window.addEventListener('appinstalled', () => {
      deferredInstallPrompt = null;
      console.log('DARZZY PWA app successfully installed.');
      window.dispatchEvent(new CustomEvent('darzzy_pwa_installed'));
    });
  }
};

export const isPwaInstallable = () => {
  return deferredInstallPrompt !== null;
};

export const promptPwaInstall = async (): Promise<boolean> => {
  if (!deferredInstallPrompt) {
    return false;
  }
  try {
    deferredInstallPrompt.prompt();
    const { outcome } = await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    return outcome === 'accepted';
  } catch (err) {
    console.warn('PWA install prompt error:', err);
    return false;
  }
};

export const isAppRunningStandalone = (): boolean => {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as any).standalone === true ||
    document.referrer.includes('android-app://')
  );
};
