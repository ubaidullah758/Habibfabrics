import React, { useState } from 'react';
import { Download, X, Smartphone, Monitor, Apple, CheckCircle2, Globe, Sparkles } from 'lucide-react';
import { promptPwaInstall, isPwaInstallable, isAppRunningStandalone } from '../utils/pwaManager';

interface InstallAppModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const InstallAppModal: React.FC<InstallAppModalProps> = ({ isOpen, onClose }) => {
  const [activePlatform, setActivePlatform] = useState<'android' | 'desktop' | 'ios'>('android');
  const [installSuccess, setInstallSuccess] = useState(false);

  if (!isOpen) return null;

  const handleNativeInstall = async () => {
    const success = await promptPwaInstall();
    if (success) {
      setInstallSuccess(true);
      setTimeout(() => {
        onClose();
      }, 2000);
    }
  };

  const isStandalone = isAppRunningStandalone();
  const canPrompt = isPwaInstallable();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-white rounded-3xl shadow-2xl border border-slate-100 overflow-hidden text-slate-900">
        
        {/* Header */}
        <div className="bg-gradient-to-br from-[#071529] via-[#0B1F3A] to-[#132F54] text-white p-6 relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center border border-[#C89214]/40 shadow-inner">
              <Download className="w-6 h-6 text-[#E4B334]" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#C89214]/20 text-[#E4B334] text-[11px] font-extrabold tracking-wide uppercase border border-[#C89214]/40">
                <Sparkles className="w-3 h-3 text-[#E4B334]" /> PWA Desktop &amp; Mobile App
              </span>
              <h2 className="text-xl font-bold text-white mt-1">Install Habib Fabrics App</h2>
            </div>
          </div>

          <p className="text-slate-200 text-xs sm:text-sm mt-1">
            Install on your Mobile or PC. Works offline without internet &amp; launches like a native app.
          </p>
        </div>

        {/* Body Content */}
        <div className="p-6 space-y-5">
          {isStandalone ? (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-[#0B1F3A] mx-auto" />
              <h3 className="font-bold text-[#0B1F3A]">App Already Installed!</h3>
              <p className="text-xs text-slate-600">
                You are currently running Habib Fabrics in standalone application mode.
              </p>
            </div>
          ) : installSuccess ? (
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-[#0B1F3A] mx-auto animate-bounce" />
              <h3 className="font-bold text-[#0B1F3A]">App Installed Successfully!</h3>
              <p className="text-xs text-slate-600">Habib Fabrics has been added to your device.</p>
            </div>
          ) : (
            <>
              {/* Direct 1-Click Install Button if supported */}
              {canPrompt && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="text-center sm:text-left">
                    <p className="text-sm font-bold text-emerald-950">Quick 1-Click Install</p>
                    <p className="text-xs text-emerald-700">Browser is ready for direct installation.</p>
                  </div>
                  <button
                    onClick={handleNativeInstall}
                    className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#075B3A] hover:bg-[#064E31] text-white font-bold text-sm shadow-md hover:shadow-lg transition cursor-pointer flex items-center justify-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    <span>Install Now</span>
                  </button>
                </div>
              )}

              {/* Platform Selector Tabs */}
              <div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
                  Select Your Device / Browser
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    onClick={() => setActivePlatform('android')}
                    className={`flex flex-col items-center justify-center p-3 rounded-2xl border text-xs font-bold transition cursor-pointer ${
                      activePlatform === 'android'
                        ? 'border-[#075B3A] bg-[#EAF6EE] text-[#075B3A] shadow-xs'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    <Smartphone className="w-5 h-5 mb-1 text-emerald-600" />
                    <span>Android (Chrome)</span>
                  </button>

                  <button
                    onClick={() => setActivePlatform('desktop')}
                    className={`flex flex-col items-center justify-center p-3 rounded-2xl border text-xs font-bold transition cursor-pointer ${
                      activePlatform === 'desktop'
                        ? 'border-[#075B3A] bg-[#EAF6EE] text-[#075B3A] shadow-xs'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    <Monitor className="w-5 h-5 mb-1 text-blue-600" />
                    <span>PC / Laptop</span>
                  </button>

                  <button
                    onClick={() => setActivePlatform('ios')}
                    className={`flex flex-col items-center justify-center p-3 rounded-2xl border text-xs font-bold transition cursor-pointer ${
                      activePlatform === 'ios'
                        ? 'border-[#075B3A] bg-[#EAF6EE] text-[#075B3A] shadow-xs'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600'
                    }`}
                  >
                    <Apple className="w-5 h-5 mb-1 text-slate-800" />
                    <span>iPhone / iPad</span>
                  </button>
                </div>
              </div>

              {/* Step-by-Step Instructions */}
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs space-y-3">
                {activePlatform === 'android' && (
                  <>
                    <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                      <Smartphone className="w-4 h-4 text-emerald-600" />
                      How to install on Android (Chrome / Samsung Internet):
                    </h4>
                    <ol className="space-y-2 text-slate-700 list-decimal list-inside leading-relaxed font-medium">
                      <li>Chrome browser me DARZZY website open karein.</li>
                      <li>Screen k top par <strong>"Install DARZZY App"</strong> banner par click karein.</li>
                      <li>Ya phir top-right par <strong>3 dots (⋮)</strong> menu par click karein.</li>
                      <li>Menu me se <strong>"Install app"</strong> ya <strong>"Add to Home screen"</strong> select karein.</li>
                      <li>App icon apke mobile k home screen aur app drawer me aa jaye gi.</li>
                    </ol>
                  </>
                )}

                {activePlatform === 'desktop' && (
                  <>
                    <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                      <Monitor className="w-4 h-4 text-blue-600" />
                      How to install on Windows PC / Laptop / Mac (Chrome or Edge):
                    </h4>
                    <ol className="space-y-2 text-slate-700 list-decimal list-inside leading-relaxed font-medium">
                      <li>Chrome ya Microsoft Edge browser me DARZZY open karein.</li>
                      <li>Browser k address bar (URL) k right side par <strong>Install Icon (⊕ / 💻)</strong> par click karein.</li>
                      <li>Ya phir top-right <strong>3 dots (⋮)</strong> &gt; <strong>Save and share</strong> &gt; <strong>Install DARZZY</strong> par click karein.</li>
                      <li>App desktop shortcut k sath standalone window me open ho jaye gi.</li>
                    </ol>
                  </>
                )}

                {activePlatform === 'ios' && (
                  <>
                    <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                      <Apple className="w-4 h-4 text-slate-800" />
                      How to install on iPhone / iPad (Safari):
                    </h4>
                    <ol className="space-y-2 text-slate-700 list-decimal list-inside leading-relaxed font-medium">
                      <li>iPhone / iPad par <strong>Safari browser</strong> me DARZZY open karein.</li>
                      <li>Neeche screen k center me <strong>Share Button (⎋ / square with arrow)</strong> par click karein.</li>
                      <li>Neeche scroll karein aur <strong>"Add to Home Screen" (+)</strong> par tap karein.</li>
                      <li>Top-right par <strong>"Add"</strong> dabayein. App apke iPhone par install ho jaye gi.</li>
                    </ol>
                  </>
                )}
              </div>

              {/* Benefits */}
              <div className="grid grid-cols-2 gap-2 text-[11px] font-semibold text-slate-600">
                <div className="flex items-center gap-1.5 p-2 rounded-xl bg-slate-100">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Works without Internet (Offline)</span>
                </div>
                <div className="flex items-center gap-1.5 p-2 rounded-xl bg-slate-100">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span>Fast 1-Click Launch</span>
                </div>
              </div>
            </>
          )}

          {/* Footer close */}
          <div className="flex justify-end pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs cursor-pointer transition"
            >
              Close
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
