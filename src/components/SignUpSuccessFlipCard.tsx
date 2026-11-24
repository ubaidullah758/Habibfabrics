import React, { useState } from 'react';
import { 
  CheckCircle2, 
  RotateCw, 
  Phone, 
  MessageSquare, 
  Store, 
  User, 
  MapPin, 
  Sparkles,
  ShieldCheck
} from 'lucide-react';

interface SignUpSuccessFlipCardProps {
  workshopData: {
    shopName: string;
    ownerName: string;
    mobile: string;
    city: string;
    email?: string;
  };
  onBackToLogin: () => void;
}

export const SignUpSuccessFlipCard: React.FC<SignUpSuccessFlipCardProps> = ({
  workshopData,
  onBackToLogin,
}) => {
  const [isFlipped, setIsFlipped] = useState(false);

  const prefilledWhatsappMsg = encodeURIComponent(
    `Assalam-o-Alaikum DARZZY Team!\n\nI have submitted my tailoring workshop registration:\n• Shop: ${workshopData.shopName}\n• Master Tailor: ${workshopData.ownerName}\n• Mobile: ${workshopData.mobile}\n• City: ${workshopData.city}\n\nPlease verify and activate my complete tailoring solution account.`
  );

  const whatsappUrl = `https://wa.me/923134875992?text=${prefilledWhatsappMsg}`;

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[#0A1A12] relative overflow-hidden font-sans">
      {/* Background Ambience */}
      <div 
        className="absolute inset-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage: `
            radial-gradient(circle at 20% 20%, rgba(7, 91, 58, 0.4) 0%, transparent 50%),
            radial-gradient(circle at 80% 80%, rgba(234, 88, 12, 0.25) 0%, transparent 50%)
          `,
        }}
      />

      <div className="relative z-10 w-full max-w-lg">
        {/* Flip Instruction Pill */}
        <div className="flex justify-center mb-4">
          <button
            type="button"
            onClick={() => setIsFlipped(!isFlipped)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-white text-xs font-bold border border-white/20 backdrop-blur-md transition-all shadow-lg cursor-pointer"
          >
            <RotateCw className={`w-3.5 h-3.5 text-[#EA580C] transition-transform duration-500 ${isFlipped ? 'rotate-180' : ''}`} />
            <span>{isFlipped ? 'Flip to Registration Overview ↻' : 'Flip to WhatsApp Contact Details ↻'}</span>
          </button>
        </div>

        {/* 3D Flip Container */}
        <div 
          className="w-full transition-all duration-700 select-none"
          style={{
            perspective: '1200px',
          }}
        >
          <div
            className="relative w-full rounded-3xl transition-transform duration-700"
            style={{
              transformStyle: 'preserve-3d',
              transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
              minHeight: '480px',
            }}
          >
            {/* FRONT FACE: SUCCESSFUL REQUEST SUBMITTED */}
            <div
              className="w-full bg-white rounded-3xl p-6 sm:p-8 shadow-2xl border-2 border-emerald-500/30 flex flex-col justify-between"
              style={{
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
              }}
            >
              <div>
                {/* Header Icon */}
                <div className="flex items-center justify-between mb-4">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#075B3A] text-xs font-bold">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Request Submitted Successfully</span>
                  </div>
                  <span className="text-[11px] font-bold text-slate-400 font-mono">
                    DARZZY OS
                  </span>
                </div>

                <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 font-sans tracking-tight leading-tight">
                  Aapki Darkhwast Musool Ho Gayi Hai
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-2 font-medium">
                  Your workshop registration request has been submitted to <strong>DARZZY Complete Tailoring Solution</strong>.
                </p>

                {/* Info Card */}
                <div className="mt-5 p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-medium flex items-center gap-1.5">
                      <Store className="w-3.5 h-3.5 text-[#075B3A]" />
                      <span>Shop Name:</span>
                    </span>
                    <strong className="text-slate-900 font-bold">{workshopData.shopName}</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-medium flex items-center gap-1.5">
                      <User className="w-3.5 h-3.5 text-[#075B3A]" />
                      <span>Master Tailor:</span>
                    </span>
                    <strong className="text-slate-900 font-bold">{workshopData.ownerName}</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-medium flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-[#075B3A]" />
                      <span>Mobile:</span>
                    </span>
                    <strong className="text-slate-900 font-mono font-bold">{workshopData.mobile}</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-medium flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#075B3A]" />
                      <span>City:</span>
                    </span>
                    <strong className="text-slate-900 font-bold">{workshopData.city}, Pakistan</strong>
                  </div>
                </div>

                {/* Team Contact Notice */}
                <div className="mt-4 p-3.5 rounded-xl bg-amber-50/80 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
                  <Sparkles className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
                  <div>
                    <strong className="font-bold">Our Team Will Contact You Shortly</strong>
                    <p className="text-[11px] text-amber-800 mt-0.5">
                      Hamari team aapki request review karegi aur activation ke liye aap se call ya WhatsApp par rabta karegi. Agar aap jaldi activation chahte hain to WhatsApp par rabta karein.
                    </p>
                  </div>
                </div>
              </div>

              {/* Bottom Buttons */}
              <div className="mt-6 pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsFlipped(true)}
                  className="w-full sm:flex-1 py-3 px-4 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#075B3A] font-bold text-xs border border-emerald-300 flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4 text-emerald-600" />
                  <span>Faster Activation on WhatsApp ↻</span>
                </button>
                <button
                  type="button"
                  onClick={onBackToLogin}
                  className="w-full sm:flex-1 py-3 px-4 rounded-xl bg-[#075B3A] hover:bg-[#064E31] text-white font-bold text-xs shadow-md flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  <span>Back to Login</span>
                </button>
              </div>
            </div>

            {/* BACK FACE: WHATSAPP DIRECT CONTACT */}
            <div
              className="absolute inset-0 w-full h-full bg-gradient-to-br from-[#064E31] to-[#0A1A12] text-white rounded-3xl p-6 sm:p-8 shadow-2xl border-2 border-emerald-400/40 flex flex-col justify-between"
              style={{
                backfaceVisibility: 'hidden',
                WebkitBackfaceVisibility: 'hidden',
                transform: 'rotateY(180deg)',
              }}
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-emerald-300 text-xs font-bold">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    <span>Instant WhatsApp Activation</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsFlipped(false)}
                    className="text-xs text-white/70 hover:text-white flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCw className="w-3 h-3" />
                    <span>Front</span>
                  </button>
                </div>

                <h3 className="text-2xl font-bold font-sans text-white tracking-tight">
                  Further Details K Liye WhatsApp Par Rabta Karein
                </h3>
                <p className="text-xs text-emerald-100/80 mt-2 font-medium leading-relaxed">
                  Agar aap foran apna atelier live karwana chahte hain ya special features setup karwana chahte hain, toh direct WhatsApp par message bhejein.
                </p>

                {/* WhatsApp Contact Box */}
                <div className="mt-5 p-5 rounded-2xl bg-white/10 border border-white/15 backdrop-blur-md space-y-3 text-center">
                  <div className="text-xs text-emerald-200 font-semibold uppercase tracking-wider">
                    Official DARZZY WhatsApp
                  </div>
                  <div className="text-2xl sm:text-3xl font-bold font-mono tracking-wider text-emerald-300">
                    0313 4875992
                  </div>
                  <p className="text-[11px] text-emerald-100/70">
                    24/7 Dedicated Urdu & English Tailor Helpline
                  </p>
                </div>

                {/* Direct Action Link */}
                <div className="mt-5">
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3.5 px-5 rounded-xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold text-sm shadow-xl flex items-center justify-center gap-2.5 transition-all hover:scale-[1.02] active:scale-[0.98]"
                  >
                    <MessageSquare className="w-5 h-5 fill-white" />
                    <span>Connect On WhatsApp Now</span>
                  </a>
                </div>
              </div>

              {/* Bottom Nav */}
              <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setIsFlipped(false)}
                  className="text-xs text-emerald-200 hover:text-white font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <span>← Review Request Details</span>
                </button>
                <button
                  type="button"
                  onClick={onBackToLogin}
                  className="text-xs bg-white text-[#075B3A] px-3.5 py-2 rounded-lg font-bold hover:bg-emerald-50 transition-colors cursor-pointer"
                >
                  Back to Login →
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
