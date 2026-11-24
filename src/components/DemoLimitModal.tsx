import React from 'react';
import { X, Users, MessageSquare, ShieldCheck, ArrowRight, CheckCircle2 } from 'lucide-react';

interface DemoLimitModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentCount: number;
}

export const DemoLimitModal: React.FC<DemoLimitModalProps> = ({
  isOpen,
  onClose,
  currentCount,
}) => {
  if (!isOpen) return null;

  const whatsappUrl = 'https://wa.me/923134875992?text=Assalam-o-Alaikum%20DARZZY%2C%20I%20have%20tested%20the%205-customer%20demo%20and%20want%20to%20upgrade%20my%20workshop%20account.';

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden font-sans">
        
        {/* Top Decorative Banner */}
        <div className="bg-[#075B3A] p-6 text-white text-center relative overflow-hidden">
          <div className="absolute -right-8 -top-8 w-28 h-28 rounded-full bg-white/10" />
          <button
            type="button"
            onClick={onClose}
            className="absolute top-4 right-4 w-8 h-8 rounded-full bg-white/15 hover:bg-white/30 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="w-12 h-12 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center mx-auto mb-3 font-bold shadow-md">
            <Users className="w-6 h-6" />
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-emerald-100 text-xs font-bold mb-2">
            <span>Demo Mode (5/5 Slots Used)</span>
          </div>

          <h3 className="text-xl font-bold font-sans tracking-tight">
            Customer Limit Reached
          </h3>
          <p className="text-xs text-emerald-100/90 mt-1">
            Free demo allows saving up to 5 customer profiles with measurement cards.
          </p>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-4">
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs space-y-2 text-amber-900">
            <p className="font-bold text-sm text-amber-950">
              آپ کے ڈیمو اکاؤنٹ میں 5 کسٹمرز محفوظ ہو چکے ہیں۔
            </p>
            <p className="text-amber-800 leading-relaxed font-medium">
              To add unlimited customers, record continuous workshop orders, print customer receipts, and enable cloud backup, please activate your <strong>DARZZY Atelier Pro</strong> license.
            </p>
          </div>

          {/* Pro Benefits */}
          <div className="space-y-2">
            <span className="text-[11px] font-bold uppercase text-slate-500 tracking-wider block">
              Pro Account Features:
            </span>
            <div className="grid grid-cols-1 gap-2 text-xs font-semibold text-slate-700">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#075B3A] shrink-0" />
                <span>Unlimited Customers & Measurement Books</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#075B3A] shrink-0" />
                <span>WhatsApp Automated Fitting & Ready Alerts</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#075B3A] shrink-0" />
                <span>Custom Workshop Logo & Invoice Branding</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#075B3A] shrink-0" />
                <span>Cloud Sync across Mobile & Laptop</span>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-2 pt-2">
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold text-sm shadow-md transition-all active:scale-98"
            >
              <MessageSquare className="w-4 h-4 fill-white" />
              <span>Contact on WhatsApp to Upgrade</span>
            </a>

            <button
              type="button"
              onClick={onClose}
              className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs transition-colors cursor-pointer"
            >
              Continue Exploring Demo Data
            </button>
          </div>

          <div className="text-center pt-1 border-t border-slate-100">
            <span className="text-[11px] text-slate-400 font-mono">
              Helpline: <strong className="text-slate-700">0313 4875992</strong> (Islamabad, PK)
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
