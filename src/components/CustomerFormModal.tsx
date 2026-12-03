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
  Ruler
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
  const [isSaving, setIsSaving] = useState(false);

  const [errors, setErrors] = useState<{ name?: string; mobile?: string }>({});
  const [duplicateCustomer, setDuplicateCustomer] = useState<Customer | null>(null);

  // Initialize form fields
  useEffect(() => {
    if (existingCustomer) {
      setName(existingCustomer.name);
      setMobile(existingCustomer.mobile);
      setEmail(existingCustomer.email || '');
      setGender(existingCustomer.gender || 'Male');
      setAddress(existingCustomer.address || '');
      setCity(existingCustomer.city || '');
      setInitialNote('');
    } else {
      setName('');
      setMobile(prefilledMobile || '');
      setEmail('');
      setGender('Male');
      setAddress('');
      setCity('');
      setInitialNote('');
    }
    setErrors({});
    setDuplicateCustomer(null);
  }, [existingCustomer, prefilledMobile, isOpen]);

  // Check for duplicate mobile number in real time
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
      // If editing, ignore the current customer itself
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
      newErrors.name = tr('Customer full name is required', 'کسٹمر کا پورا نام درج کرنا ضروری ہے', 'Customer ka poora naam darj karna zaroori hai');
    }

    if (!mobile.trim()) {
      newErrors.mobile = tr('Mobile number is required (primary identifier)', 'موبائل نمبر درج کرنا ضروری ہے', 'Mobile number darj karna zaroori hai');
    } else if (duplicateCustomer) {
      newErrors.mobile = tr(
        `This mobile number is already assigned to ${duplicateCustomer.name}`,
        `یہ موبائل نمبر پہلے سے ${duplicateCustomer.name} کے نام درج ہے`,
        `Yeh mobile number pehle se ${duplicateCustomer.name} ke naam darj hai`
      );
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    try {
      setIsSaving(true);
      setDuplicateCustomer(null);
      const finalEmail = email.trim() || undefined;

      await onSave(
        {
          name: name.trim(),
          mobile: mobile.trim(),
          email: finalEmail,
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

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div 
        className="bg-white w-full max-w-xl lg:max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#0B1F3A] text-white flex items-center justify-center font-bold shadow-xs">
              {existingCustomer ? <Edit3 className="w-5 h-5 text-[#E4B334]" /> : <UserPlus className="w-5 h-5 text-[#E4B334]" />}
            </div>
            <div>
              <h2 className="text-xl font-bold text-[#0B1F3A] font-sans">
                {existingCustomer ? t('cust.editCustomer', 'Edit Customer Details') : t('cust.registerNew', 'Register New Customer')}
              </h2>
              <p className="text-xs text-slate-500">
                {existingCustomer
                  ? tr('Update tailoring patron profile and contact info', 'کسٹمر کا پروفائل اور رابطہ معلومات اپڈیٹ کریں', 'Customer ka profile aur rabta maloomat update karein')
                  : tr('Mobile number acts as the primary unique customer ID', 'موبائل نمبر کسٹمر کی بنیادی شناخت کے طور پر استعمال ہوگا', 'Mobile number customer ki bunyadi shanakht ke taur par istemal hoga')}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Duplicate Customer Warning Banner */}
        {!isSaving && duplicateCustomer && (
          <div className="mx-6 mt-5 p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-amber-900">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1 text-xs">
              <p className="font-bold text-sm text-amber-950">
                {tr('Duplicate Mobile Number Detected', 'یہ موبائل نمبر پہلے سے درج ہے', 'Yeh Mobile Number Pehle Se Darj Hai')}
              </p>
              <p>
                {tr('A customer is already registered with this mobile number:', 'اس نمبر پر پہلے سے کسٹمر موجود ہے:', 'Is number par pehle se customer maujood hai:')}{' '}
                <strong>{duplicateCustomer.name}</strong> ({duplicateCustomer.mobile}).
              </p>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onSelectCustomer(duplicateCustomer);
                  }}
                  className="inline-flex items-center gap-1 font-semibold text-amber-900 underline hover:text-amber-950"
                >
                  <span>
                    {tr(
                      `Open ${duplicateCustomer.name}'s Profile`,
                      `${duplicateCustomer.name} کا پروفائل کھولیں`,
                      `${duplicateCustomer.name} ka profile kholein`
                    )}
                  </span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 sm:p-7 lg:p-8 space-y-5">
          {/* Primary Mobile Identifier & Name */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Mobile Field (Primary Identifier) */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#0B1F3A]" />
                  <span>{t('cust.mobileNumber', 'Mobile Number')} *</span>
                </span>
                <span className="text-[11px] font-semibold text-[#0B1F3A] bg-[#EEF3F9] px-2 py-0.5 rounded border border-[#0B1F3A]/20">
                  {tr('Unique ID', 'بنیادی نمبر', 'Unique ID')}
                </span>
              </label>
              <input
                id="customer-mobile-input"
                type="tel"
                dir="ltr"
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                placeholder="0341 0004294"
                className={`w-full px-4 py-3 bg-slate-50 focus:bg-white border rounded-xl text-base font-mono font-medium text-[#172033] placeholder:text-slate-400 focus:outline-hidden transition-all ${
                  duplicateCustomer
                    ? 'border-amber-400 ring-2 ring-amber-400/20'
                    : errors.mobile
                    ? 'border-red-400 ring-2 ring-red-400/20'
                    : 'border-slate-200 focus:ring-2 focus:ring-[#0B1F3A]/20 focus:border-[#0B1F3A]'
                }`}
                required
              />
              {errors.mobile && (
                <p className="text-xs text-red-600 mt-1 font-medium">{errors.mobile}</p>
              )}
            </div>

            {/* Name Field */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-slate-500" />
                <span>{t('cust.fullName', 'Customer Full Name')} *</span>
              </label>
              <input
                id="customer-name-input"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={tr('e.g. Tariq Mehmood', 'مثلاً طارق محمود', 'Maslan Tariq Mehmood')}
                className={`w-full px-4 py-3 bg-slate-50 focus:bg-white border rounded-xl text-base text-[#172033] placeholder:text-slate-400 focus:outline-hidden transition-all ${
                  errors.name
                    ? 'border-red-400 ring-2 ring-red-400/20'
                    : 'border-slate-200 focus:ring-2 focus:ring-[#0B1F3A]/20 focus:border-[#0B1F3A]'
                }`}
                required
              />
              {errors.name && (
                <p className="text-xs text-red-600 mt-1 font-medium">{errors.name}</p>
              )}
            </div>
          </div>
          {/* Gender */}
          <div className="lg:max-w-[calc(50%-0.625rem)]">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">{t('cust.genderTitle', 'Gender / Title')}</label>
            <select id="customer-gender-select" value={gender} onChange={(e) => setGender(e.target.value as any)} className="w-full px-4 py-3 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-sm text-[#172033] focus:outline-hidden focus:ring-2 focus:ring-[#0B1F3A]/20 focus:border-[#0B1F3A] transition-all">
              <option value="Male">{t('cust.male', 'Gentleman / Male')}</option>
              <option value="Female">{t('cust.female', 'Lady / Female')}</option>
              <option value="Other">{t('cust.other', 'Other')}</option>
            </select>
          </div>

          {/* Email and City */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-slate-400" />
                  <span>{t('cust.emailOpt', 'Email Address (Optional)')}</span>
                </span>
              </label>
              <input
                id="customer-email-input"
                type="email"
                dir="ltr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="customer@example.com"
                className="w-full px-4 py-3 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-sm text-[#172033] placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#0B1F3A]/20 focus:border-[#0B1F3A] transition-all"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                <span>{t('cust.cityArea', 'City / Area')}</span>
              </label>
              <input
                id="customer-city-input"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder={tr('e.g. Naseerabad, Rawalpindi', 'مثلاً نصیر آباد، راولپنڈی', 'Maslan Naseerabad, Rawalpindi')}
                className="w-full px-4 py-3 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-sm text-[#172033] placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#0B1F3A]/20 focus:border-[#0B1F3A] transition-all"
              />
            </div>
          </div>

          {/* Full Address */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
              {t('cust.addressOpt', 'Address / Delivery Location (Optional)')}
            </label>
            <input
              id="customer-address-input"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder={tr('Street, plaza, area...', 'گلی، مکان یا محلہ...', 'Gali, makaan ya mohalla...')}
              className="w-full px-4 py-3 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-sm text-[#172033] placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#0B1F3A]/20 focus:border-[#0B1F3A] transition-all"
            />
          </div>

          {/* Initial Note (only when adding new customer) */}
          {!existingCustomer && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5 flex items-center gap-1.5">
                <StickyNote className="w-3.5 h-3.5 text-amber-600" />
                <span>{t('cust.initialNote', 'Initial Customer Note (Optional)')}</span>
              </label>
              <textarea
                id="customer-initial-note-input"
                rows={2}
                value={initialNote}
                onChange={(e) => setInitialNote(e.target.value)}
                placeholder={tr('e.g. Fitting preference, collar note...', 'مثلاً: فٹنگ یا کالر کے حوالے سے خاص نوٹ...', 'Maslan: fitting ya collar ke hawale se khas note...')}
                className="w-full px-4 py-2.5 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-sm text-[#172033] placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#0B1F3A]/20 focus:border-[#0B1F3A] transition-all resize-none"
              />
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
            <button
              id="customer-modal-cancel-btn"
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 rounded-xl border border-slate-200 text-slate-700 font-semibold text-sm hover:bg-slate-50 transition-colors cursor-pointer"
            >
              {t('action.cancel', 'Cancel')}
            </button>
            <button
              id="customer-modal-save-btn"
              type="submit"
              disabled={Boolean(duplicateCustomer) || isSaving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#0B1F3A] hover:bg-[#071529] disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-semibold text-sm shadow-xs transition-all active:scale-98 cursor-pointer"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-4 h-4 text-white animate-spin" />
                  <span>{tr('Saving...', 'محفوظ ہو رہا ہے...', 'Save ho raha hai...')}</span>
                </>
              ) : (
                <>
                  <Check className="w-4 h-4 text-[#E4B334]" />
                  <span>{existingCustomer ? t('action.saveChanges', 'Save Changes') : t('cust.registerBtn', 'Register Customer')}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
