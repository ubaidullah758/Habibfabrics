import React, { useState } from 'react';
import { MessageCircle, Phone, MapPin, Clock, Send, CheckCircle2, Mail } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface ContactPageProps {
  onLoginClick: () => void;
}

export const ContactPage: React.FC<ContactPageProps> = ({ onLoginClick }) => {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [shopName, setShopName] = useState('');
  const [city, setCity] = useState('');
  const [message, setMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const whatsappNumber = '03134875992';
  const whatsappDisplay = '0313 4875992';
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim() || submitting) return;
    setSubmitting(true);
    setError('');

    try {
      if (!supabase) throw new Error('Contact service is not configured.');

      const { error: insertError } = await supabase.from('contact_inquiries').insert({
        name: name.trim(),
        mobile: phone.trim(),
        shop_name: shopName.trim(),
        city: city.trim(),
        message: message.trim(),
      });

      if (insertError) throw insertError;

      setSubmitted(true);
      setName('');
      setPhone('');
      setShopName('');
      setCity('');
      setMessage('');
    } catch (err: any) {
      setError(err?.message || 'Unable to submit your request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="py-12 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-14">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#075B3A] text-xs sm:text-sm font-semibold mb-4">
            <span>Direct Tailor Support</span>
          </div>
          <h1 className="text-3xl sm:text-4xl xl:text-[38px] font-medium text-slate-900 tracking-tight">
            Connect with the DARZZY Team
          </h1>
          <p className="mt-4 text-sm sm:text-base text-slate-600 font-medium">
            Have questions about migrating from paper khata books or need help setting up your tailoring workshop? We are here to help.
          </p>
        </div>

        {/* 2-Column Contact Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          
          {/* Left: Contact Info Cards */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* WhatsApp Priority Card */}
            <div className="bg-white p-6 sm:p-8 rounded-3xl border border-emerald-200 shadow-md space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-[#075B3A] flex items-center justify-center">
                <MessageCircle className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-700">
                  Fastest Response
                </span>
                <h3 className="text-xl font-bold text-slate-900 mt-1">
                  Official WhatsApp Helpline
                </h3>
                <p className="text-sm text-slate-600 mt-1">
                  Chat directly with our onboarding specialists for instant assistance or sign-up inquiries.
                </p>
              </div>

              <a
                href={`https://wa.me/92${whatsappNumber.slice(1)}?text=${encodeURIComponent('Assalam-o-Alaikum DARZZY Team, I need assistance with tailoring workshop software.')}`}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-white hover:bg-emerald-50 border border-[#075B3A]/30 hover:border-[#075B3A]/50 text-[#075B3A] font-semibold text-sm shadow-sm transition-all active:scale-98"
              >
                <MessageCircle className="w-5 h-5" />
                <span>Chat on WhatsApp: {whatsappDisplay}</span>
              </a>
            </div>

            {/* Other Direct Channels */}
            <div className="bg-white p-6 sm:p-7 rounded-3xl border border-slate-200 shadow-xs space-y-4 text-sm text-slate-700">
              <div className="flex items-start gap-3.5">
                <Phone className="w-5 h-5 text-[#075B3A] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-slate-900">Phone Support</div>
                  <div className="text-slate-600">+92 313 4875992</div>
                </div>
              </div>

              <div className="flex items-start gap-3.5 pt-3 border-t border-slate-100">
                <Clock className="w-5 h-5 text-[#075B3A] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-slate-900">Workshop Hours</div>
                  <div className="text-slate-600">Monday — Saturday: 10:00 AM - 9:00 PM PKT</div>
                </div>
              </div>

              <div className="flex items-start gap-3.5 pt-3 border-t border-slate-100">
                <MapPin className="w-5 h-5 text-[#075B3A] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-slate-900">Headquarters</div>
                  <div className="text-slate-600">Blue Area, F-7 Markaz, Islamabad, Pakistan</div>
                </div>
              </div>

              <div className="flex items-start gap-3.5 pt-3 border-t border-slate-100">
                <Mail className="w-5 h-5 text-[#075B3A] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-slate-900">Email Support</div>
                  <a href="mailto:contact@darzzy.com" className="text-slate-600 hover:text-[#075B3A] transition-colors">contact@darzzy.com</a>
                </div>
              </div>
            </div>

          </div>

          {/* Right: Quick Inquiry Form */}
          <div className="lg:col-span-7 bg-white p-6 sm:p-10 rounded-3xl border border-slate-200 shadow-sm">
            <h3 className="text-2xl font-bold text-slate-900 mb-2">
              Send an Inquiry
            </h3>
            <p className="text-sm text-slate-500 mb-6">
              Fill out your shop details and submit your request. Our team will receive it in the DARZZY Admin Panel and contact you soon.
            </p>

            {submitted ? (
              <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-3">
                <CheckCircle2 className="w-10 h-10 text-[#075B3A] mx-auto" />
                <h4 className="text-lg font-bold text-slate-900">Request Submitted Successfully!</h4>
                <p className="text-sm text-slate-600">
                  Your request has been received. Our DARZZY team will review your inquiry and contact you soon.
                </p>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Your Name
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Master Aslam"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#075B3A] focus:ring-2 focus:ring-[#075B3A]/20 outline-none text-sm font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Mobile Number (03XX) *
                    </label>
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="0300 1234567"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#075B3A] focus:ring-2 focus:ring-[#075B3A]/20 outline-none text-sm font-medium"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      Shop / Atelier Name
                    </label>
                    <input
                      type="text"
                      value={shopName}
                      onChange={(e) => setShopName(e.target.value)}
                      placeholder="e.g. Royal Bespoke Tailors"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#075B3A] focus:ring-2 focus:ring-[#075B3A]/20 outline-none text-sm font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                      City
                    </label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="e.g. Islamabad, Rawalpindi, Karachi"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#075B3A] focus:ring-2 focus:ring-[#075B3A]/20 outline-none text-sm font-medium"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                    How can we help your workshop?
                  </label>
                  <textarea
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Tell us about your current tailoring setup or questions..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:border-[#075B3A] focus:ring-2 focus:ring-[#075B3A]/20 outline-none text-sm font-medium resize-none"
                  />
                </div>

                {error && (
                  <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">{error}</div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3.5 px-6 rounded-xl bg-[#075B3A] hover:bg-[#064E31] disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold text-sm shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98"
                >
                  <Send className="w-4 h-4" />
                  <span>{submitting ? 'Submitting…' : 'Submit Request'}</span>
                </button>
              </form>
            )}

          </div>

        </div>

      </div>
    </div>
  );
};
