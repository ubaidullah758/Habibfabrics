import React, { useState, useEffect } from 'react';
import {
  X,
  User,
  Phone,
  Mail,
  MapPin,
  AlertTriangle,
  Check,
  UserPlus,
  Edit3,
  ExternalLink,
  StickyNote,
  Loader2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { Customer } from '../types';
import { normalizeMobile } from '../data/initialCustomers';
import { useLanguage } from '../context/LanguageContext';

interface CustomerFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (customerData: Partial<Customer>, initialNoteText?: string) => Promise<void> | void;
  existingCustomer?: Customer | null;
  allCustomers: Customer[];
  prefilledMobile?: string;
  onSelectCustomer: (customer: Customer) => void;
}

export const CustomerFormModal: React.FC<CustomerFormModalProps> = ({
  isOpen,
  onClose,
  onSave,
  existingCustomer,
  allCustomers,
  prefilledMobile = '',
  onSelectCustomer,
}) => {
  const { t, tr, isRTL } = useLanguage();
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [initialNote, setInitialNote] = useState('');
  const [showOptional, setShowOptional] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [errors, setErrors] = useState<{ name?: string; mobile?: string }>({});
  const [duplicateCustomer, setDuplicateCustomer] = useState<Customer | null>(null);

  useEffect(() => {
    if (existingCustomer) {
      setName(existingCustomer.name);
      setMobile(existingCustomer.mobile);
      setEmail(existingCustomer.email || '');
      setGender(existingCustomer.gender || 'Male');
      setAddress(existingCustomer.address || '');
      setCity(existingCustomer.city || '');
      setInitialNote('');
      setShowOptional(
        Boolean(existingCustomer.email || existingCustomer.address || existingCustomer.city)
      );
    } else {
      setName('');
      setMobile(prefilledMobile || '');
      setEmail('');
      setGender('Male');
      setAddress('');
      setCity('');
      setInitialNote('');
      setShowOptional(false);
    }
    setErrors({});
    setDuplicateCustomer(null);
  }, [existingCustomer, prefilledMobile, isOpen]);

  useEffect(() => {
    if (isSaving || !isOpen || !mobile.trim()) {
      setDuplicateCustomer(null);
      return;
    }

    const cleanInput = normalizeMobile(mobile);
    if (cleanInput.length < 5) {
      setDuplicateCustomer(null);
      return;
    }

    const found = allCustomers.find((c) => {
      if (existingCustomer && c.id === existingCustomer.id) {
        return false;
      }
      return normalizeMobile(c.mobile) === cleanInput;
    });

    setDuplicateCustomer(found || null);
  }, [mobile, allCustomers, existingCustomer, isSaving, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;
    const newErrors: { name?: string; mobile?: string } = {};

    if (!name.trim()) {
      newErrors.name = tr(
        'Customer full name is required',
        'کسٹمر کا پورا نام درج کرنا ضروری ہے',
        'Customer ka poora naam darj karna zaroori hai'
      );
    }

    if (!mobile.trim()) {
      newErrors.mobile = tr(
        'Mobile number is required',
        'موبائل نمبر درج کرنا ضروری ہے',
        'Mobile number darj karna zaroori hai'
      );
    } else if (duplicateCustomer) {
      newErrors.mobile = tr(
        `Already assigned to ${duplicateCustomer.name}`,
        `یہ موبائل نمبر پہلے سے ${duplicateCustomer.name} کے نام درج ہے`,
        `Yeh number pehle se ${duplicateCustomer.name} ke naam hai`
      );
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      setIsSaving(true);
      setDuplicateCustomer(null);
      await onSave(
        {
          name: name.trim(),
          mobile: mobile.trim(),
          email: email.trim() || undefined,
          gender,
          address: address.trim() || undefined,
          city: city.trim() || undefined,
        },
        initialNote.trim() || undefined
      );
      onClose();
    } finally {
      setIsSaving(false);
    }
  };

  const inputBase =
    'w-full px-3.5 py-2.5 bg-[#F6F7FA] focus:bg-white border border-slate-200 focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#0B1F3A]/10 rounded-xl text-sm font-medium text-[#0B1F3A] placeholder:text-slate-400 placeholder:font-normal focus:outline-hidden transition-all';

  return (
    <div
      dir={isRTL ? 'rtl' : 'ltr'}
      onClick={onClose}
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0B1F3A]/50 backdrop-blur-xs animate-in fade-in duration-150"
    >
      <div
        className="bg-white w-full max-w-lg rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200/80 overflow-hidden max-h-[92dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#0B1F3A] text-white flex items-center justify-center shrink-0 shadow-xs">
              {existingCustomer ? (
                <Edit3 className="w-4.5 h-4.5 text-[#E4B334]" />
              ) : (
                <UserPlus className="w-4.5 h-4.5 text-[#E4B334]" />
              )}
            </div>
            <div>
              <h2 className="text-lg font-extrabold text-[#0B1F3A] leading-tight">
                {existingCustomer
                  ? t('cust.editCustomer', 'Edit Customer')
                  : tr('New Customer', 'نیا کسٹمر', 'Naya Customer')}
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {existingCustomer
                  ? tr('Update customer details', 'کسٹمر کی معلومات اپ ڈیٹ کریں', 'Maloomat update karein')
                  : tr('Quick registration — takes 10 seconds', 'آسان اور فوری اندراج', 'Aasan aur fauri indraj')}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full text-slate-400 hover:text-[#0B1F3A] hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        {/* Duplicate Warning */}
        {!isSaving && duplicateCustomer && (
          <div className="mx-6 mt-4 p-3.5 rounded-2xl bg-amber-50 border border-amber-200/80 flex items-start gap-3 text-amber-900">
            <AlertTriangle className="w-4.5 h-4.5 text-amber-600 shrink-0 mt-0.5" />
            <div className="text-xs space-y-1">
              <p className="font-bold text-amber-950">
                {tr('Number already registered', 'یہ نمبر پہلے سے درج ہے', 'Yeh number pehle se darj hai')}
              </p>
              <p className="text-amber-800">
                <strong>{duplicateCustomer.name}</strong> ({duplicateCustomer.mobile})
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onSelectCustomer(duplicateCustomer);
                }}
                className="inline-flex items-center gap-1 font-bold text-[#0B1F3A] underline hover:opacity-80 cursor-pointer pt-0.5"
              >
                <span>{tr('Open Profile', 'پروفائل کھولیں', 'Profile kholein')}</span>
                <ExternalLink className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          {/* Essential Fields: Full Name & Mobile */}
          <div>
            <label className="block text-xs font-bold text-[#0B1F3A] mb-1.5 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-slate-400" />
              <span>{tr('Full Name', 'پورا نام', 'Poora Naam')} *</span>
            </label>
            <input
              id="customer-name-input"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (errors.name) setErrors((p) => ({ ...p, name: undefined }));
              }}
              placeholder={tr('e.g. Tariq Mehmood', 'مثلاً طارق محمود', 'Maslan Tariq Mehmood')}
              autoFocus={!existingCustomer}
              className={`${inputBase} ${errors.name ? 'border-red-400 ring-2 ring-red-400/15' : ''}`}
              required
            />
            {errors.name && <p className="text-xs text-red-600 mt-1 font-medium">{errors.name}</p>}
          </div>

          <div>
            <label className="block text-xs font-bold text-[#0B1F3A] mb-1.5 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-slate-400" />
              <span>{tr('Mobile Number', 'موبائل نمبر', 'Mobile Number')} *</span>
            </label>
            <input
              id="customer-mobile-input"
              type="tel"
              dir="ltr"
              value={mobile}
              onChange={(e) => {
                setMobile(e.target.value);
                if (errors.mobile) setErrors((p) => ({ ...p, mobile: undefined }));
              }}
              placeholder="0300 1234567"
              className={`${inputBase} font-sans tabular-nums tracking-wide text-start ${
                duplicateCustomer
                  ? 'border-amber-400 ring-2 ring-amber-400/15'
                  : errors.mobile
                    ? 'border-red-400 ring-2 ring-red-400/15'
                    : ''
              }`}
              required
            />
            {errors.mobile && (
              <p className="text-xs text-red-600 mt-1 font-medium">{errors.mobile}</p>
            )}
          </div>

          {/* Clean Segmented Gender Pills */}
          <div>
            <label className="block text-xs font-bold text-[#0B1F3A] mb-1.5">
              {tr('Category', 'قسم', 'Category')}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'Male', label: tr('Male', 'مرد', 'Male') },
                  { id: 'Female', label: tr('Female', 'خاتون', 'Female') },
                  { id: 'Other', label: tr('Other', 'دیگر', 'Other') },
                ] as const
              ).map((opt) => {
                const active = gender === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setGender(opt.id)}
                    className={`py-2 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                      active
                        ? 'bg-[#0B1F3A] text-white border-[#0B1F3A] shadow-xs'
                        : 'bg-[#F6F7FA] text-slate-600 border-slate-200/80 hover:border-slate-300 hover:text-[#0B1F3A]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Collapsible Optional Details */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowOptional((prev) => !prev)}
              className="w-full py-2 px-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 flex items-center justify-between text-xs font-semibold text-slate-600 transition-colors cursor-pointer"
            >
              <span>
                {tr(
                  'More details (city, address, note) — optional',
                  'مزید تفصیلات (شہر، پتہ، نوٹ) — اختیاری',
                  'Mazeed tafseelat (shehar, pata, note) — optional'
                )}
              </span>
              {showOptional ? (
                <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
              ) : (
                <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
              )}
            </button>

            {showOptional && (
              <div className="mt-3 space-y-3 pt-1 animate-in fade-in duration-150">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1 flex items-center gap-1">
                      <MapPin className="w-3 h-3 text-slate-400" />
                      <span>{t('cust.cityArea', 'City / Area')}</span>
                    </label>
                    <input
                      id="customer-city-input"
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder={tr('Rawalpindi', 'راولپنڈی', 'Rawalpindi')}
                      className={inputBase}
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1 flex items-center gap-1">
                      <Mail className="w-3 h-3 text-slate-400" />
                      <span>{tr('Email', 'ای میل', 'Email')}</span>
                    </label>
                    <input
                      id="customer-email-input"
                      type="email"
                      dir="ltr"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="name@example.com"
                      className={`${inputBase} text-start`}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1">
                    {tr('Address', 'پتہ', 'Address')}
                  </label>
                  <input
                    id="customer-address-input"
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder={tr('Street, plaza, area...', 'گلی، مکان یا محلہ...', 'Gali, makaan ya mohalla...')}
                    className={inputBase}
                  />
                </div>

                {!existingCustomer && (
                  <div>
                    <label className="block text-[11px] font-bold text-slate-600 mb-1 flex items-center gap-1">
                      <StickyNote className="w-3 h-3 text-amber-500" />
                      <span>{tr('Fitting Note', 'فٹنگ نوٹ', 'Fitting Note')}</span>
                    </label>
                    <textarea
                      id="customer-initial-note-input"
                      rows={2}
                      value={initialNote}
                      onChange={(e) => setInitialNote(e.target.value)}
                      placeholder={tr(
                        'e.g. Slim fit, soft collar...',
                        'مثلاً: سلم فٹ، نرم کالر...',
                        'Maslan: slim fit, naram collar...'
                      )}
                      className={`${inputBase} resize-none`}
                    />
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Clean White Footer with Compact Buttons */}
          <div className="bg-white flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              id="customer-modal-cancel-btn"
              type="button"
              onClick={onClose}
              className="py-2 px-4 rounded-xl bg-white border border-slate-200 text-slate-600 font-semibold text-xs sm:text-sm hover:bg-slate-50 transition-colors cursor-pointer"
            >
              {t('action.cancel', 'Cancel')}
            </button>
            <button
              id="customer-modal-save-btn"
              type="submit"
              disabled={Boolean(duplicateCustomer) || isSaving}
              className="inline-flex items-center justify-center gap-1.5 py-2 px-4 rounded-xl bg-[#0B1F3A] hover:bg-[#102B4F] disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-semibold text-xs sm:text-sm shadow-xs transition-all active:scale-[0.99] cursor-pointer"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 text-[#E4B334] animate-spin" />
                  <span>{tr('Saving...', 'محفوظ ہو رہا ہے...', 'Save ho raha hai...')}</span>
                </>
              ) : (
                <>
                  <Check className="w-3.5 h-3.5 text-[#E4B334] stroke-[2.5]" />
                  <span>
                    {existingCustomer
                      ? t('action.saveChanges', 'Save Changes')
                      : tr('Add Customer', 'کسٹمر شامل کریں', 'Add Customer')}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
