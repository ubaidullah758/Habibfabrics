import React, { useState, useEffect } from 'react';
import { WifiOff, Wifi, Download, CheckCircle2, RefreshCw, X } from 'lucide-react';
import { isPwaInstallable, promptPwaInstall, isAppRunningStandalone } from '../utils/pwaManager';
import { getOfflineQueue, processOfflineSync } from '../utils/offlineSync';
import { useLanguage } from '../context/LanguageContext';

export const OfflinePwaBar: React.FC = () => {
  const { tr, t, isRTL } = useLanguage();
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [canInstall, setCanInstall] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [offlineCount, setOfflineCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);
  const [showOnlineToast, setShowOnlineToast] = useState(false);
  const [dismissedInstall, setDismissedInstall] = useState(false);

  useEffect(() => {
    setIsInstalled(isAppRunningStandalone());
    setOfflineCount(getOfflineQueue().length);

    const handleOnline = async () => {
      setIsOnline(true);
      setShowOnlineToast(true);
      setTimeout(() => setShowOnlineToast(false), 5000);

      // Auto-sync offline actions
      setIsSyncing(true);
      try {
        const result = await processOfflineSync();
        setOfflineCount(getOfflineQueue().length);
      } finally {
        setIsSyncing(false);
      }
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    const handleInstallable = () => {
      setCanInstall(isPwaInstallable() && !isAppRunningStandalone());
    };

    const handleInstalled = () => {
      setIsInstalled(true);
      setCanInstall(false);
    };

    const handleQueueUpdated = (e: any) => {
      setOfflineCount(e.detail?.count ?? getOfflineQueue().length);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener('darzzy_pwa_installable', handleInstallable);
    window.addEventListener('darzzy_pwa_installed', handleInstalled);
    window.addEventListener('darzzy_offline_queue_updated', handleQueueUpdated);

    // Initial check
    if (isPwaInstallable() && !isAppRunningStandalone()) {
      setCanInstall(true);
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('darzzy_pwa_installable', handleInstallable);
      window.removeEventListener('darzzy_pwa_installed', handleInstalled);
      window.removeEventListener('darzzy_offline_queue_updated', handleQueueUpdated);
    };
  }, []);

  const handleInstallClick = async () => {
    const success = await promptPwaInstall();
    if (success) {
      setCanInstall(false);
    }
  };

  const handleManualSync = async () => {
    if (!isOnline || isSyncing) return;
    setIsSyncing(true);
    try {
      await processOfflineSync();
      setOfflineCount(getOfflineQueue().length);
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <>
      {/* 1. Offline Mode Banner */}
      {!isOnline && (
        <div dir={isRTL ? 'rtl' : 'ltr'} className="bg-amber-500 text-slate-950 px-4 py-2 text-xs font-bold flex items-center justify-between shadow-sm z-50 sticky top-0 animate-in slide-in-from-top">
          <div className="flex items-center gap-2 mx-auto sm:mx-0">
            <WifiOff className="w-4 h-4 text-slate-950 animate-pulse" />
            <span>
              {tr(
                'Offline Mode Active — Your data is saved locally and will sync automatically when back online.',
                'آف لائن موڈ ایکٹو ہے — آپ کا ڈیٹا محفوظ ہو رہا ہے اور انٹرنیٹ آنے پر خودکار سنک ہو جائے گا۔',
                'Offline Mode Active — Aapka data mehfooz ho raha hai aur internet aane par sync ho jayega.'
              )}
            </span>
          </div>
          {offlineCount > 0 && (
            <span className="hidden sm:inline-block px-2 py-0.5 rounded-full bg-slate-900 text-amber-300 text-[11px] font-mono">
              {offlineCount} {tr('pending actions', 'بقایا اندراجات', 'pending actions')}
            </span>
          )}
        </div>
      )}

      {/* 2. Reconnected & Syncing Toast */}
      {isOnline && (showOnlineToast || isSyncing) && (
        <div dir={isRTL ? 'rtl' : 'ltr'} className="bg-emerald-600 text-white px-4 py-2 text-xs font-bold flex items-center justify-between shadow-sm z-50 sticky top-0 animate-in slide-in-from-top duration-300">
          <div className="flex items-center gap-2 mx-auto sm:mx-0">
            {isSyncing ? (
              <RefreshCw className="w-4 h-4 animate-spin text-emerald-200" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-200" />
            )}
            <span>
              {isSyncing
                ? tr(`Syncing ${offlineCount} offline records with Cloud...`, `${offlineCount} آف لائن ریکارڈز کلاؤڈ پر سنک ہو رہے ہیں...`, `${offlineCount} offline records cloud par sync ho rahe hain...`)
                : tr('Back Online — All tailoring records are synchronized.', 'انٹرنیٹ بحال — تمام ریکارڈز سنک ہو چکے ہیں۔', 'Internet bahal — tamam records sync ho chuke hain.')}
            </span>
          </div>
          {offlineCount > 0 && !isSyncing && (
            <button
              type="button"
              onClick={handleManualSync}
              className="px-2.5 py-1 rounded-lg bg-white text-emerald-800 text-[11px] font-bold hover:bg-emerald-50 transition cursor-pointer"
            >
              {tr('Sync Now', 'ابھی سنک کریں', 'Abhi Sync Karein')} ({offlineCount})
            </button>
          )}
        </div>
      )}

      {/* 3. PWA Install Banner (Mobile & Desktop App) */}
      {canInstall && !isInstalled && !dismissedInstall && (
        <div dir={isRTL ? 'rtl' : 'ltr'} className="bg-gradient-to-r from-[#071529] to-[#0B1F3A] text-white px-4 py-2.5 flex items-center justify-between text-xs border-b border-[#C89214]/30 shadow-sm z-40 sticky top-0">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 rounded-lg bg-white/10 flex items-center justify-center font-bold">
              <Download className="w-4 h-4 text-[#E4B334]" />
            </div>
            <div>
              <p className="font-bold text-white">
                {tr('Install Habib Fabrics App', 'حبیب فیبرکس ایپ انسٹال کریں', 'Habib Fabrics App Install Karein')}
              </p>
              <p className="text-[11px] text-slate-300 hidden sm:block">
                {t('pwa.bannerText', 'Work offline without browser tabs, faster POS counter sales & 1-click launch.')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleInstallClick}
              className="px-3 py-1.5 rounded-lg bg-[#C89214] text-[#071529] hover:bg-[#E4B334] font-bold transition shadow-xs cursor-pointer text-xs flex items-center gap-1.5"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{t('pwa.install', 'Install App')}</span>
            </button>
            <button
              type="button"
              onClick={() => setDismissedInstall(true)}
              className="p-1 rounded-lg hover:bg-white/10 text-emerald-200/80 hover:text-white transition cursor-pointer"
              title="Dismiss"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
};
