import React, { useState } from 'react';
import { 
  ArrowLeft, 
  Phone, 
  Mail, 
  MapPin, 
  ShoppingBag, 
  Calendar, 
  Clock, 
  Scissors, 
  Edit3, 
  Plus, 
  Trash2, 
  StickyNote, 
  CheckCircle, 
  Copy, 
  Check, 
  User, 
  Ruler,
  CreditCard,
  History as HistoryIcon,
  Printer,
  MessageCircle,
  Eye,
  Users
} from 'lucide-react';
import { Customer, CustomerNote, CustomerMeasurementRecord, MeasurementUnit, WorkshopProfile, PaymentRecord, TailoringOrder } from '../types';
import { MeasurementsSection } from './MeasurementsSection';
import { FlipPrintSlipModal } from './FlipPrintSlipModal';
import { DEFAULT_WORKSHOP } from '../data/workshopProfile';
import { openWhatsAppLink, generateStatusWhatsAppMessage } from '../utils/whatsapp';
import { formatCustomerCode, formatOrderCode } from '../utils/idGenerators';
import { useLanguage } from '../context/LanguageContext';
import {
  translateOrderStatus,
  translateOrderPriority,
  translatePaymentMethod,
  translateRelation,
  translateGarmentList,
} from '../utils/i18nHelpers';

type ProfileTab = 'profile' | 'measurements' | 'notes' | 'orders' | 'payments' | 'history';

interface CustomerProfileViewProps {
  customer: Customer;
  workshop?: WorkshopProfile;
  onBack: () => void;
  onEdit: (customer: Customer) => void;
  onQuickOrder: (customer: Customer) => void;
  onAddNote: (customerId: string, noteText: string) => void;
  onDeleteNote: (customerId: string, noteId: string) => void;
  onSaveMeasurement: (
    customerId: string,
    garmentType: string,
    unit: MeasurementUnit,
    values: Record<string, string>,
    notes: string,
    updatedBy: string,
    profileName?: string,
    personRelation?: string,
    personName?: string
  ) => void;
  onDeleteMeasurement: (customerId: string, measurementId: string) => void;
  payments?: PaymentRecord[];
  orders?: TailoringOrder[];
  onDeletePayment?: (paymentId: string) => void;
  onOpenPaymentModal?: (orderId: string) => void;
  onUpdateOrderStatus?: (orderId: string, status: import('../types').OrderStatus) => void;
  initialTab?: ProfileTab;
  canPrintSlip?: boolean;
}

export const CustomerProfileView: React.FC<CustomerProfileViewProps> = ({
  customer,
  workshop = DEFAULT_WORKSHOP,
  onBack,
  onEdit,
  onQuickOrder,
  onAddNote,
  onDeleteNote,
  onSaveMeasurement,
  onDeleteMeasurement,
  canPrintSlip = true,
  payments = [],
  orders = [],
  onDeletePayment,
  onOpenPaymentModal,
  onUpdateOrderStatus,
  initialTab = 'profile',
}) => {
  const { t, tr, isRTL } = useLanguage();
  const [activeTab, setActiveTab] = useState<ProfileTab>(initialTab);
  const [newNoteText, setNewNoteText] = useState('');
  const [copiedMobile, setCopiedMobile] = useState(false);
  const [isSlipModalOpen, setIsSlipModalOpen] = useState(false);
  const [selectedOrderForSlip, setSelectedOrderForSlip] = useState<TailoringOrder | null>(null);
  const [selectedOrderForDetail, setSelectedOrderForDetail] = useState<TailoringOrder | null>(null);
  const [detailFlipped, setDetailFlipped] = useState(false);
  const [detailAnimating, setDetailAnimating] = useState(false);

  const flipDetailCard = () => {
    if (detailAnimating) return;
    setDetailAnimating(true);
    setTimeout(() => {
      setDetailFlipped((prev) => !prev);
      setDetailAnimating(false);
    }, 140);
  };

  const handleCopyMobile = () => {
    navigator.clipboard.writeText(customer.mobile);
    setCopiedMobile(true);
    setTimeout(() => setCopiedMobile(false), 2000);
  };

  const handleNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNoteText.trim()) return;
    onAddNote(customer.id, newNoteText.trim());
    setNewNoteText('');
  };

  const noteSuggestions = [
    tr('Prefers slim fit cut', 'سلم فٹ سلائی پسند ہے', 'Slim fit silai pasand hai'),
    tr('Soft collar / ban preference', 'نرم کالر / بین پسند ہے', 'Naram collar / ban pasand hai'),
    tr('Trial fitting scheduled', 'ٹرائل فٹنگ طے ہے', 'Trial fitting tay hai'),
    tr('Standard 1.5-inch trouser cuffs', 'پینٹ پانچہ 1.5 انچ موڑیں', 'Pant paincha 1.5 inch morein'),
    tr('Double-vent coat preference', 'ڈبل چاک کوٹ پسند ہے', 'Double chaak coat pasand hai'),
    tr('Chamak tar silai on patti', 'پٹی پر چمک تار سلائی کریں', 'Patti par chamak tar silai karein'),
  ];

  const hasMeasurements = (customer.measurements?.length || 0) > 0;
  
  // Saved family members & relative profiles
  const savedFamilyProfiles = React.useMemo(() => {
    const list: Array<{ id: string; name: string; relation: string; measurementsCount: number }> = [];

    const formatCleanName = (relation?: string, name?: string) => {
      const rel = (relation || 'Family').trim();
      let nm = (name || '').trim();
      if (rel && nm.toLowerCase().startsWith(rel.toLowerCase())) {
        const stripped = nm.slice(rel.length).replace(/^[:\s\-()]+/, '').replace(/[)]+$/, '').trim();
        if (stripped) nm = stripped;
      }
      return nm || rel;
    };

    const normalizeStr = (s?: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

    const isSameProfile = (
      a: { relation?: string; name?: string },
      b: { relation?: string; name?: string }
    ) => {
      const relA = normalizeStr(a.relation);
      const relB = normalizeStr(b.relation);
      const nameA = normalizeStr(a.name);
      const nameB = normalizeStr(b.name);

      if (relA && relB && nameA && nameB) {
        if (relA === relB && (nameA === nameB || nameA.includes(nameB) || nameB.includes(nameA))) return true;
      }
      if (nameA && nameB && nameA === nameB) {
        if (!relA || !relB || relA === relB) return true;
      }
      return false;
    };

    if (customer.familyMembers && Array.isArray(customer.familyMembers)) {
      customer.familyMembers.forEach((fm) => {
        const cleanName = formatCleanName(fm.relation, fm.name);
        const item = {
          id: fm.id || `fam_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          name: cleanName,
          relation: fm.relation || 'Family',
          measurementsCount: 0,
        };

        if (!list.some((existing) => isSameProfile(existing, item))) {
          list.push(item);
        }
      });
    }

    (customer.measurements || []).forEach((m) => {
      const pName = (m.profileName || '').trim();
      if (pName && pName.toLowerCase() !== 'self' && !pName.toLowerCase().startsWith('self')) {
        const rel = m.personRelation || 'Family';
        const rawName = m.personName || pName;
        const cleanName = formatCleanName(rel, rawName);
        const item = {
          id: `m-profile-${pName}`,
          name: cleanName,
          relation: rel,
          measurementsCount: 0,
        };

        if (!list.some((existing) => isSameProfile(existing, item))) {
          list.push(item);
        }
      }
    });

    return list.map((p) => {
      const count = (customer.measurements || []).filter((m) => {
        const pName = (m.profileName || '').trim();
        if (!pName || pName.toLowerCase() === 'self') return false;
        return isSameProfile(
          { relation: p.relation, name: p.name },
          { relation: m.personRelation || 'Family', name: formatCleanName(m.personRelation, m.personName || pName) }
        );
      }).length;
      return { ...p, measurementsCount: count };
    });
  }, [customer.familyMembers, customer.measurements]);

  const cleanCustMob = (customer.mobile || '').replace(/\D/g, '').slice(-10);
  const cleanCustName = (customer.name || '').trim().toLowerCase();

  const customerPayments = payments.filter((p) => {
    if (customer.id && (p.customerId === customer.id || (p as any).customer_id === customer.id)) return true;
    const pMob = (p.mobile || '').replace(/\D/g, '').slice(-10);
    if (cleanCustMob && pMob && cleanCustMob === pMob) return true;
    if (cleanCustName && p.customerName && p.customerName.trim().toLowerCase() === cleanCustName) return true;
    return false;
  });
  const paidCustomerPayments = customerPayments.filter((p) => p.status === 'Settled' || p.status === 'Paid');

  const customerOrders = orders.filter((o) => {
    if (customer.id && (o.customerId === customer.id || (o as any).customer_id === customer.id)) return true;
    const oMob = (o.mobile || '').replace(/\D/g, '').slice(-10);
    if (cleanCustMob && oMob && cleanCustMob === oMob) return true;
    if (cleanCustName && o.customerName && o.customerName.trim().toLowerCase() === cleanCustName) return true;
    return false;
  });
  const totalBilled = customerOrders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
  const totalPaid = customerPayments.reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const outstanding = Math.max(0, totalBilled - totalPaid);

  const totalOrdersCount = customerOrders.length > 0 ? customerOrders.length : (customer.orderCount || 0);

  const profileTabs = [
    { id: 'profile' as ProfileTab, label: t('cust.profile', 'Profile'), icon: User },
    { 
      id: 'measurements' as ProfileTab, 
      label: t('cust.measurements', 'Measurements'), 
      icon: Ruler, 
      badge: hasMeasurements ? `${customer.measurements?.length}` : undefined 
    },
    { 
      id: 'notes' as ProfileTab, 
      label: t('cust.notes', 'Notes'), 
      icon: StickyNote, 
      badge: customer.notes.length > 0 ? `${customer.notes.length}` : undefined 
    },
    { 
      id: 'orders' as ProfileTab, 
      label: t('cust.orders', 'Orders'), 
      icon: ShoppingBag, 
      badge: totalOrdersCount > 0 ? `${totalOrdersCount}` : undefined 
    },
    { id: 'payments' as ProfileTab, label: t('cust.payments', 'Payments'), icon: CreditCard },
    { id: 'history' as ProfileTab, label: t('cust.history', 'History'), icon: HistoryIcon },
  ];

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-6 animate-in fade-in duration-200">
      {/* Navigation Breadcrumb & Actions Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <button
          id="profile-back-btn"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-slate-600 hover:text-slate-900 font-semibold text-sm transition-colors group cursor-pointer self-start"
        >
          <div className="w-8 h-8 rounded-lg bg-white border border-slate-200 flex items-center justify-center group-hover:border-slate-300 shadow-2xs">
            <ArrowLeft className="w-4 h-4 text-[#0B1F3A]" />
          </div>
          <span>{t('cust.backToDir', 'Back to Directory')}</span>
        </button>

        <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 sm:gap-3 w-full sm:w-auto">
          <button
            id="profile-edit-btn"
            onClick={() => onEdit(customer)}
            className="inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-semibold text-xs sm:text-sm shadow-2xs transition-colors cursor-pointer"
          >
            <Edit3 className="w-4 h-4 text-[#C89214] shrink-0" />
            <span>{t('cust.editProfile', 'Edit Profile')}</span>
          </button>

          {/* Action Button */}
          <button
            id="profile-quick-order-btn"
            onClick={() => onQuickOrder(customer)}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B1F3A] hover:bg-[#071529] text-white font-semibold text-xs sm:text-sm shadow-xs hover:shadow-md transition-all active:scale-98 cursor-pointer border border-[#C89214]/40"
          >
            <Scissors className="w-4 h-4 text-[#E4B334] shrink-0" />
            <span>{t('cust.quickOrder', 'Quick Order')}</span>
          </button>
        </div>
      </div>

      {/* Main Profile Header Card (Intact) */}
      <div className="bg-white rounded-2xl border-2 border-slate-300 p-4 sm:p-6 lg:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6 pb-5 sm:pb-6 border-b border-slate-100">
          <div className="flex items-start gap-3.5 sm:gap-5">
            <div className="w-14 h-14 sm:w-18 sm:h-18 lg:w-20 lg:h-20 rounded-2xl bg-[#0B1F3A] text-white font-sans font-bold text-xl sm:text-2xl lg:text-3xl flex items-center justify-center shrink-0 shadow-md">
              {(customer.name?.trim() || 'C').charAt(0).toUpperCase()}
            </div>

            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-base sm:text-xl font-bold text-[#172033] tracking-tight font-sans truncate">
                  {customer.name || tr('Client', 'کسٹمر', 'Customer')}
                </h1>
              </div>

              {/* Primary Mobile Identification with Copy button */}
              <div className="flex items-center gap-2 pt-0.5">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0B1F3A]/10 text-[#0B1F3A] border border-[#0B1F3A]/20 font-mono font-bold text-xs sm:text-sm">
                  <Phone className="w-3.5 h-3.5 text-[#0B1F3A] shrink-0" />
                  <span dir="ltr">{customer.mobile || tr('No Mobile', 'موبائل نہیں', 'Mobile Nahi')}</span>
                  <span className="text-[9px] bg-[#0B1F3A] text-white uppercase px-1 py-0.5 rounded font-sans font-semibold ml-1">
                    {tr('Primary', 'بنیادی', 'Primary')}
                  </span>
                </div>

                <button
                  id="copy-mobile-btn"
                  onClick={handleCopyMobile}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                  title={tr('Copy Mobile Number', 'موبائل نمبر کاپی کریں', 'Mobile Number Copy Karein')}
                >
                  {copiedMobile ? (
                    <Check className="w-3.5 h-3.5 text-[#0B1F3A]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              <p className="text-[11px] sm:text-xs text-slate-400 pt-0.5">
                {tr('Customer ID:', 'کسٹمر نمبر:', 'Customer ID:')}{' '}
                <span className="font-mono text-slate-700 font-bold">{formatCustomerCode(customer.customerNumber || customer.id)}</span>
              </p>
            </div>
          </div>
        </div>

        {/* Customer Sub-Tabs Navigation (Profile | Measurements | Notes | Orders | Payments | History) */}
        <div className="flex items-center gap-1.5 sm:gap-2 pt-4 overflow-x-auto pb-1 scrollbar-none">
          {profileTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`customer-profile-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[#0B1F3A] text-white shadow-sm'
                    : 'text-black bg-slate-100 hover:bg-slate-200 border border-slate-300'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isActive ? 'text-amber-300' : 'text-slate-600'}`} />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`ml-1 text-[10px] sm:text-xs px-1.5 py-0.2 rounded-full font-bold ${
                      isActive
                        ? 'bg-amber-400 text-black'
                        : 'bg-slate-300 text-black'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* SUB-TAB 1: PROFILE DETAILS */}
      {activeTab === 'profile' && (
        <div className="bg-white rounded-2xl border-2 border-slate-300 p-6 sm:p-8 shadow-sm space-y-6">
          <h2 className="text-lg font-bold text-[#0B1F3A] font-sans">
            {tr('Demographics & Workshop Contact', 'ذاتی تفصیلات اور رابطہ معلومات', 'Zati Tafseelat aur Rabta Maloomat')}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-1 bg-slate-50/70 p-4 rounded-xl border border-slate-100">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                {tr('Email Address', 'ای میل ایڈریس', 'Email Address')}
              </span>
              <div className="flex items-center gap-2 text-sm font-medium text-slate-800 pt-1">
                <Mail className="w-4 h-4 text-slate-400" />
                <span dir="ltr">{customer.email || tr('Not provided', 'درج نہیں', 'Darj nahi')}</span>
              </div>
            </div>

            <div className="space-y-1 bg-slate-50/70 p-4 rounded-xl border border-slate-100">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                {t('cust.genderTitle', 'Gender / Title')}
              </span>
              <div className="flex items-center gap-2 text-sm font-medium text-slate-800 pt-1">
                <User className="w-4 h-4 text-slate-400" />
                <span>
                  {customer.gender === 'Male'
                    ? t('cust.male', 'Gentleman / Male')
                    : customer.gender === 'Female'
                      ? t('cust.female', 'Lady / Female')
                      : customer.gender === 'Other'
                        ? t('cust.other', 'Other')
                        : tr('Not specified', 'درج نہیں', 'Darj nahi')}
                </span>
              </div>
            </div>

            <div className="space-y-1 bg-slate-50/70 p-4 rounded-xl border border-slate-100">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                {t('cust.cityArea', 'Location & Address')}
              </span>
              <div className="flex items-start gap-2 text-sm font-medium text-slate-800 pt-1">
                <MapPin className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                <span>
                  {customer.address ? `${customer.address}${customer.city ? `, ${customer.city}` : ''}` : (customer.city || tr('No address on file', 'پتہ درج نہیں', 'Pata darj nahi'))}
                </span>
              </div>
            </div>

            <div className="space-y-1 bg-slate-50/70 p-4 rounded-xl border border-slate-100">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                {tr('Registered Date', 'رجسٹریشن کی تاریخ', 'Registration Tareekh')}
              </span>
              <div className="flex items-center gap-2 text-sm font-medium text-slate-800 pt-1">
                <Calendar className="w-4 h-4 text-slate-400" />
                <span dir="ltr">{new Date(customer.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
              </div>
            </div>

            <div className="space-y-1 bg-slate-50/70 p-4 rounded-xl border border-slate-100">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                {t('cust.lastVisit', 'Last Visit')}
              </span>
              <div className="flex items-center gap-2 text-sm font-medium text-slate-800 pt-1">
                <Clock className="w-4 h-4 text-slate-400" />
                <span dir="ltr">{customer.lastVisitDate || tr('Not recorded', 'درج نہیں', 'Darj nahi')}</span>
              </div>
            </div>
          </div>

          {/* Quick Summary Banner */}
          <div className="p-5 rounded-xl bg-[#EEF3F9] border border-[#0B1F3A]/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-bold text-sm text-[#0B1F3A]">
                <Ruler className="w-4 h-4 text-[#C89214]" />
                <span>{tr('Tailoring Measurements Status', 'ناپ و پیمائش کی صورتحال', 'Naap o Paimaish Ki Soorat-e-Haal')}</span>
              </div>
              <p className="text-xs text-slate-600">
                {hasMeasurements
                  ? tr(
                      `Saved measurements on file for ${customer.measurements?.map((m) => m.garmentType).join(', ')}`,
                      `محفوظ شدہ ناپ: ${translateGarmentList(customer.measurements?.map((m) => m.garmentType).join(', '), tr)}`,
                      `Mehfooz naap: ${translateGarmentList(customer.measurements?.map((m) => m.garmentType).join(', '), tr)}`
                    )
                  : tr('No measurements saved yet for this client.', 'اس کسٹمر کا ناپ ابھی محفوظ نہیں کیا گیا۔', 'Is customer ka naap abhi mehfooz nahi kiya gaya.')}
              </p>
            </div>
            <button
              onClick={() => setActiveTab('measurements')}
              className="px-4 py-2 rounded-xl bg-[#0B1F3A] text-white text-xs font-semibold hover:bg-[#071529] transition-colors self-start sm:self-auto shrink-0 cursor-pointer"
            >
              {hasMeasurements
                ? tr('View Measurements', 'ناپ دیکھیں', 'Naap Dekhein')
                : tr('Add Measurements', 'ناپ درج کریں', 'Naap Darj Karein')}
            </button>
          </div>

          {/* Family & Household Profiles Card */}
          <div className="p-5 rounded-xl bg-slate-50/90 border border-slate-200/80 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2 font-bold text-sm text-[#172033]">
                <Users className="w-4 h-4 text-[#0B1F3A]" />
                <span>{tr('Family & Household Profiles', 'فیملی اور گھرانے کے ناپ', 'Family aur Gharane Ke Profiles')}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-[#0B1F3A]/10 text-[#0B1F3A] font-semibold">
                  {tr(
                    `${savedFamilyProfiles.length + 1} Profiles (Self + ${savedFamilyProfiles.length} Relatives)`,
                    `${savedFamilyProfiles.length + 1} پروفائلز (خود + ${savedFamilyProfiles.length} فیملی ممبران)`,
                    `${savedFamilyProfiles.length + 1} Profiles (Khud + ${savedFamilyProfiles.length} Family Members)`
                  )}
                </span>
              </div>
              <button
                onClick={() => setActiveTab('measurements')}
                className="text-xs font-semibold text-[#0B1F3A] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                {tr('+ Add / Manage Family Measurements', '+ فیملی ناپ شامل یا تبدیل کریں', '+ Family Naap Shamil / Edit Karein')}
              </button>
            </div>

            <p className="text-xs text-slate-500">
              {tr(
                'Save separate tailoring measurements for sons, brothers, fathers, and family members under one customer account.',
                'ایک ہی کسٹمر کھاتے میں بیٹے، بھائی، والد اور دیگر فیملی ممبران کے الگ ناپ محفوظ کریں۔',
                'Ek hi customer khate mein bete, bhai, walid aur family members ke alag naap save karein.'
              )}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 pt-1">
              {/* Primary / Self Chip */}
              <div className="p-3 rounded-xl bg-white border border-emerald-200/70 shadow-2xs flex items-center justify-between">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-[#0B1F3A] text-white flex items-center justify-center text-xs font-bold shrink-0">
                    ★
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-900 truncate">
                      {tr(`Self (${customer.name})`, `خود (${customer.name})`, `Khud (${customer.name})`)}
                    </p>
                    <p className="text-[11px] text-emerald-700 font-medium">
                      {tr('Primary Account', 'بنیادی اکاؤنٹ', 'Primary Account')}
                    </p>
                  </div>
                </div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-[#0B1F3A] border border-emerald-200">
                  {(customer.measurements || []).filter(m => !m.profileName || m.profileName.toLowerCase() === 'self').length}{' '}
                  {tr('Saved', 'محفوظ', 'Mehfooz')}
                </span>
              </div>

              {/* Saved Family Member Chips */}
              {savedFamilyProfiles.map((fam) => (
                <div 
                  key={fam.id} 
                  className="p-3 rounded-xl bg-white border border-slate-200 hover:border-slate-300 shadow-2xs flex items-center justify-between group transition-all"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center text-xs font-bold shrink-0">
                      {fam.relation.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {translateRelation(fam.relation, tr)}: {fam.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {fam.measurementsCount > 0
                          ? tr(`${fam.measurementsCount} saved measurements`, `${fam.measurementsCount} محفوظ ناپ`, `${fam.measurementsCount} mehfooz naap`)
                          : tr('No measurements yet', 'ابھی ناپ درج نہیں', 'Abhi naap nahi')}
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={() => onQuickOrder(customer)}
                    title={tr(`Book Order for ${fam.name}`, `${fam.name} کے لیے آرڈر بنائیں`, `${fam.name} ke liye order banayein`)}
                    className="text-[11px] font-semibold text-[#F97316] hover:text-[#EA580C] px-2 py-1 rounded-lg hover:bg-orange-50 transition-colors cursor-pointer shrink-0"
                  >
                    {tr('Order', 'آرڈر', 'Order')}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: COMPLETE MEASUREMENTS MODULE */}
      {activeTab === 'measurements' && (
        <MeasurementsSection
          customer={customer}
          workshop={workshop}
          onSaveMeasurement={onSaveMeasurement}
          onDeleteMeasurement={onDeleteMeasurement}
          onQuickOrder={onQuickOrder}
          canPrintSlip={canPrintSlip}
        />
      )}

      {/* SUB-TAB 3: BASIC CUSTOMER NOTES */}
      {activeTab === 'notes' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
                <StickyNote className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#172033] font-sans">
                  {tr('Tailoring & Client Notes', 'سلائی اور کسٹمر نوٹس', 'Silai aur Customer Notes')}
                </h2>
                <p className="text-xs text-slate-500">
                  {tr(
                    'Fitting preferences, garment instructions, fabric requests, and styling notes',
                    'فٹنگ کی پسند، سلائی کی ہدایات، کپڑے کی فرمائش اور ڈیزائن نوٹس',
                    'Fitting ki pasand, silai ki hidayat, kapre aur design notes'
                  )}
                </p>
              </div>
            </div>
            <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 font-semibold">
              {customer.notes.length} {customer.notes.length === 1 ? tr('Note', 'نوٹ', 'Note') : tr('Notes', 'نوٹس', 'Notes')}
            </span>
          </div>

          {/* Add New Note Input Form */}
          <form onSubmit={handleNoteSubmit} className="space-y-3">
            <div className="relative">
              <textarea
                id="new-note-textarea"
                rows={3}
                value={newNoteText}
                onChange={(e) => setNewNoteText(e.target.value)}
                placeholder={tr(
                  'Add fitting note, style preference, or tailoring reminder...',
                  'فٹنگ نوٹ، سٹائل یا سلائی کی ہدایت لکھیں...',
                  'Fitting note, style ya silai ki hidayat likhein...'
                )}
                className="w-full px-4 py-3 bg-slate-50 hover:bg-slate-100/50 focus:bg-white border border-slate-200 rounded-xl text-sm text-[#172033] placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#0B1F3A]/20 focus:border-[#0B1F3A] transition-all resize-none"
              />
            </div>

            {/* Quick suggestions chips */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-400 font-medium">{tr('Quick add:', 'فوری منتخب کریں:', 'Fauri shamil karein:')}</span>
              {noteSuggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => setNewNoteText(suggestion)}
                  className="text-xs px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
                >
                  + {suggestion}
                </button>
              ))}
            </div>

            <div className="flex justify-end pt-1">
              <button
                id="save-note-btn"
                type="submit"
                disabled={!newNoteText.trim()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-semibold transition-all active:scale-98"
              >
                <Plus className="w-4 h-4" />
                <span>{tr('Save Customer Note', 'نوٹ محفوظ کریں', 'Note Save Karein')}</span>
              </button>
            </div>
          </form>

          {/* Existing Notes List */}
          <div className="space-y-3 pt-2">
            {customer.notes.length > 0 ? (
              customer.notes.map((note) => (
                <div
                  key={note.id}
                  className="p-4 rounded-xl bg-slate-50 border border-slate-200/70 hover:border-slate-300 transition-colors flex items-start justify-between gap-4 group"
                >
                  <div className="space-y-1.5">
                    <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                      {note.text}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <Clock className="w-3.5 h-3.5" />
                      <span dir="ltr">
                        {new Date(note.createdAt).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => onDeleteNote(customer.id, note.id)}
                    className="opacity-0 group-hover:opacity-100 p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                    title={tr('Delete note', 'نوٹ حذف کریں', 'Note delete karein')}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            ) : (
              <div className="p-8 text-center bg-slate-50/60 rounded-xl border border-dashed border-slate-200">
                <StickyNote className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm text-slate-500 font-medium">{tr('No notes recorded yet', 'ابھی کوئی نوٹ درج نہیں ہوا', 'Abhi koi note darj nahi hua')}</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  {tr(
                    'Record custom sizing preferences, fabric favorites, or fitting instructions above.',
                    'اوپر خانے میں کسٹمر کی فٹنگ یا سلائی کی ہدایات درج کریں۔',
                    'Oopar khane mein customer ki fitting ya silai ki hidayat likhein.'
                  )}
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB 4: ORDERS */}
      {activeTab === 'orders' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-6 lg:p-8 shadow-xs space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#172033] font-sans">{t('cust.orderHistory', 'Order History')}</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {tr(
                  `Complete order details, dates, status and payment records for ${customer.name}.`,
                  `${customer.name} کے تمام آرڈرز، تاریخیں، صورتحال اور ادائیگیوں کا مکمل ریکارڈ۔`,
                  `${customer.name} ke tamam orders, tareekhein, status aur payments ka mukammal record.`
                )}
              </p>
            </div>
            <button
              onClick={() => onQuickOrder(customer)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#F97316] hover:bg-[#EA580C] text-white text-xs sm:text-sm font-semibold shadow-xs hover:shadow-md transition-all active:scale-98 cursor-pointer self-start sm:self-auto"
            >
              <Scissors className="w-4 h-4" />
              <span>{t('orders.newOrder', 'New Order')}</span>
            </button>
          </div>

          {customerOrders.length === 0 ? (
            <div className="p-10 text-center rounded-xl bg-slate-50 border border-dashed border-slate-200">
              <ShoppingBag className="w-8 h-8 mx-auto text-slate-300 mb-2" />
              <p className="text-sm font-semibold text-slate-600">{t('dash.noOrders', 'No orders recorded yet.')}</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5">
              {customerOrders.map((order) => {
                const paid = Number(order.paidAmount || 0);
                const balance = Math.max(0, Number(order.totalAmount || 0) - paid);
                const orderNoDisplay = formatOrderCode(order.orderNumber || order.id);

                return (
                  <div 
                    key={order.id} 
                    className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-xs hover:border-[#0B1F3A]/40 hover:shadow-sm transition-all space-y-3"
                  >
                    {/* Top Row: Order ID & Dates on Left, Status on Right */}
                    <div className="flex items-center justify-between gap-2 flex-wrap sm:flex-nowrap">
                      <div 
                        className="flex items-center gap-2 cursor-pointer group"
                        onClick={() => {
                          setSelectedOrderForDetail(order);
                          setDetailFlipped(false);
                        }}
                      >
                        <span className="font-mono font-bold text-xs sm:text-sm text-[#0B1F3A] bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 group-hover:bg-emerald-100 transition-colors">
                          {orderNoDisplay}
                        </span>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium">
                          <Calendar className="w-3.5 h-3.5 text-slate-400" />
                          <span dir="ltr">{order.date || '—'}</span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        {order.dueDate && (
                          <span className="text-[11px] text-slate-600 font-semibold bg-slate-100 px-2.5 py-1 rounded-lg hidden sm:inline-block">
                            {t('orders.due', 'Due')}: <span dir="ltr">{order.dueDate}</span>
                          </span>
                        )}
                        {onUpdateOrderStatus ? (
                          <select
                            value={order.status === 'In Progress' ? 'Pending' : order.status}
                            onChange={(e) => onUpdateOrderStatus(order.id, e.target.value as import('../types').OrderStatus)}
                            className="px-2.5 py-1 rounded-lg text-xs font-bold border border-slate-300 bg-white text-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/15 cursor-pointer shadow-2xs"
                            aria-label={`Order status for ${orderNoDisplay}`}
                          >
                            {(['Pending', 'Cutting', 'Ready', 'Completed'] as import('../types').OrderStatus[]).map(status => (
                              <option key={status} value={status}>{translateOrderStatus(status, tr)}</option>
                            ))}
                          </select>
                        ) : (
                          <span className="inline-flex px-2.5 py-1 rounded-lg text-xs font-bold bg-slate-100 text-slate-800">{translateOrderStatus(order.status, tr)}</span>
                        )}
                      </div>
                    </div>

                    {/* Middle Details (Clickable to open 3D Flip Card) */}
                    <div 
                      className="cursor-pointer space-y-2 group"
                      onClick={() => {
                        setSelectedOrderForDetail(order);
                        setDetailFlipped(false);
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          {(order.garment || 'Shalwar Kameez').split(',').map((g, i) => {
                            const trimmed = g.trim();
                            if (!trimmed) return null;
                            return (
                              <span key={i} className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-emerald-50 text-emerald-900 border border-emerald-200/70">
                                {translateGarmentList(trimmed, tr)}
                              </span>
                            );
                          })}
                          {order.fabric && (
                            <span className="text-[11px] text-slate-500 font-medium flex items-center gap-1">
                              <span>🧵</span>
                              <span>{order.fabric}</span>
                            </span>
                          )}
                          {order.dueDate && (
                            <span className="text-[11px] text-slate-600 font-semibold sm:hidden bg-slate-100 px-2 py-0.5 rounded-md">
                              {t('orders.due', 'Due')}: <span dir="ltr">{order.dueDate}</span>
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] font-bold text-[#0B1F3A] group-hover:underline flex items-center gap-1 shrink-0">
                          <Eye className="w-3.5 h-3.5" /> {tr('Details', 'تفصیل', 'Tafseel')}
                        </span>
                      </div>

                      {/* Financial Amount Bar */}
                      <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                        <div>
                          <span className="text-slate-400 text-[10px] uppercase font-bold block">{t('orders.totalBill', 'Total Bill')}</span>
                          <span dir="ltr" className="font-mono font-bold text-slate-900 text-sm">Rs. {Number(order.totalAmount || 0).toLocaleString()}</span>
                        </div>
                        <div className="text-right">
                          {balance === 0 ? (
                            <span className="inline-block px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-bold text-xs">
                              {t('orders.paidInFull', 'Paid in Full')}
                            </span>
                          ) : (
                            <div className="leading-tight">
                              <span className="text-slate-600 text-xs">
                                {t('orders.paid', 'Paid')}: <strong dir="ltr" className="text-emerald-700 font-bold">Rs. {paid.toLocaleString()}</strong>
                              </span>
                              <span className="text-rose-700 font-bold block text-xs">
                                {tr('Bal:', 'بقایا:', 'Baqaya:')} <span dir="ltr">Rs. {balance.toLocaleString()}</span>
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Responsive Action Buttons Row */}
                    <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2 pt-2.5 border-t border-slate-100" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedOrderForDetail(order);
                          setDetailFlipped(false);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold bg-[#0B1F3A] text-white hover:bg-[#102B4F] active:scale-98 transition-all shadow-2xs cursor-pointer whitespace-nowrap"
                        title={tr('View Details', 'تفصیل دیکھیں', 'Tafseel Dekhein')}
                      >
                        <Eye className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        <span>{tr('Details', 'تفصیل', 'Tafseel')}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedOrderForSlip(order);
                          setIsSlipModalOpen(true);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold bg-slate-800 text-white hover:bg-slate-700 active:scale-98 transition-all shadow-2xs cursor-pointer whitespace-nowrap"
                        title={t('action.print', 'Print Slip')}
                      >
                        <Printer className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        <span>{t('action.print', 'Print Slip')}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => openWhatsAppLink(customer.mobile, generateStatusWhatsAppMessage(order, customer.name, workshop))}
                        className={`inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold bg-emerald-600 text-white hover:bg-emerald-500 active:scale-98 transition-all shadow-2xs cursor-pointer whitespace-nowrap ${balance > 0 && onOpenPaymentModal ? '' : 'col-span-2 sm:col-span-1'}`}
                        title={tr(`Send ${order.status} update via WhatsApp`, 'واٹس ایپ پر اطلاع بھیجیں', 'WhatsApp par update bhejein')}
                      >
                        <MessageCircle className="w-3.5 h-3.5 text-emerald-100 shrink-0" />
                        <span>{t('orders.whatsapp', 'WhatsApp')}</span>
                      </button>

                      {balance > 0 && onOpenPaymentModal && (
                        <button
                          type="button"
                          onClick={() => onOpenPaymentModal(order.id)}
                          className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold bg-[#FDF9EE] text-[#0B1F3A] hover:bg-[#FAF0D2] border border-[#0B1F3A]/30 active:scale-98 transition-colors cursor-pointer whitespace-nowrap shadow-2xs"
                          title={t('dash.recordPayment', 'Record Payment')}
                        >
                          <CreditCard className="w-3.5 h-3.5 text-[#0B1F3A] shrink-0" />
                          <span>{t('orders.payBtn', '+ Pay')}</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 5: PAYMENTS */}
      {activeTab === 'payments' && (
        <div className="space-y-5">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 shadow-xs">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="text-lg font-bold text-[#172033] font-sans flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-[#0B1F3A]" />
                  <span>{tr('Payment History', 'ادائیگیوں کا ریکارڈ', 'Payments Ki History')}</span>
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  {tr(
                    `All payments received from ${customer.name}, with date, order and payment method.`,
                    `${customer.name} سے موصول ہونے والی تمام ادائیگیاں، تاریخ، آرڈر اور ادائیگی کے طریقے سمیت۔`,
                    `${customer.name} se wasool shuda tamam payments, tareekh, order aur payment method ke sath.`
                  )}
                </p>
              </div>
              <div className="px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
                <div className="text-[10px] uppercase font-bold text-emerald-700">{tr('Total Paid', 'کل ادا شدہ', 'Kul Ada Shuda')}</div>
                <div dir="ltr" className="text-lg font-bold text-[#0B1F3A]">Rs. {totalPaid.toLocaleString()}</div>
              </div>
            </div>
          </div>

          {paidCustomerPayments.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
              <CreditCard className="w-8 h-8 mx-auto text-slate-300 mb-2" />
              <p className="font-semibold">{tr('No payments recorded yet.', 'ابھی کوئی ادائیگی درج نہیں ہوئی۔', 'Abhi koi payment darj nahi hui.')}</p>
            </div>
          ) : (
            <div className="space-y-4">
              {paidCustomerPayments.map((p) => {
                const linkedOrder = customerOrders.find((o) => o.id === p.orderId);
                return (
                  <div key={p.id} className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-xs">
                    <div className="p-5 bg-slate-50 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-3 flex-wrap">
                          <span className="font-mono font-bold text-[#0B1F3A]">{p.paymentNumber ? `PAY-${String(p.paymentNumber).padStart(3, '0')}` : tr('Payment', 'ادائیگی', 'Payment')}</span>
                          <span className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-bold">{p.status === 'Settled' || p.status === 'Paid' ? t('orders.paid', 'Paid') : p.status}</span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1">
                          {tr('Payment received on', 'ادائیگی موصول ہوئی:', 'Payment wasool hui:')}{' '}
                          <span dir="ltr" className="font-semibold text-slate-700">{p.date || '—'}</span>
                        </p>
                      </div>
                      <div className="text-left sm:text-right">
                        <div className="text-xs text-slate-500">{tr('Amount Received', 'وصول شدہ رقم', 'Wasool Shuda Raqam')}</div>
                        <div dir="ltr" className="text-xl font-bold font-mono text-[#0B1F3A]">Rs. {Number(p.amount || 0).toLocaleString()}</div>
                      </div>
                    </div>
                    <div className="p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                      <div className="p-3 rounded-xl border border-slate-100 bg-white"><span className="text-xs text-slate-500 block">{t('orders.orderNumber', 'Order No.')}</span><span dir="ltr" className="font-mono font-bold text-slate-900">{linkedOrder?.id || p.orderNumber || linkedOrder?.orderNumber ? formatOrderCode(linkedOrder?.orderNumber || p.orderNumber || linkedOrder?.id) : '—'}</span></div>
                      <div className="p-3 rounded-xl border border-slate-100 bg-white"><span className="text-xs text-slate-500 block">{t('payments.method', 'Payment Method')}</span><span className="font-semibold text-slate-900">{translatePaymentMethod(p.method, tr)}</span></div>
                      <div className="p-3 rounded-xl border border-slate-100 bg-white"><span className="text-xs text-slate-500 block">{t('payments.dateTime', 'Payment Date')}</span><span dir="ltr" className="font-semibold text-slate-900">{p.date || '—'}</span></div>
                      {p.note && <div className="sm:col-span-3 p-3 rounded-xl border border-slate-100 bg-white"><span className="text-xs text-slate-500 block">{t('payments.remarks', 'Note')}</span><span className="text-slate-700">{p.note}</span></div>}
                    </div>
                    {onDeletePayment && <div className="px-5 pb-4 flex justify-end"><button onClick={() => onDeletePayment(p.id)} className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:text-red-700"><Trash2 className="w-3.5 h-3.5" />{tr('Delete Payment', 'ادائیگی حذف کریں', 'Payment Delete Karein')}</button></div>}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 6: HISTORY */}
      {activeTab === 'history' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 sm:p-8 shadow-xs space-y-5">
          <div>
            <h2 className="text-lg font-bold text-[#172033] font-sans flex items-center gap-2">
              <HistoryIcon className="w-5 h-5 text-[#0B1F3A]" />
              <span>{tr('Customer History', 'کسٹمر ہسٹری', 'Customer History')}</span>
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {tr(
                'A simple timeline of the customer account, orders, payments, measurements and notes.',
                'کسٹمر کے اکاؤنٹ، آرڈرز، ادائیگیوں، ناپ اور نوٹس کی مکمل تاریخ۔',
                'Customer account, orders, payments, naap aur notes ki mukammal timeline.'
              )}
            </p>
          </div>
          <div className="space-y-3">
            {[
              {
                type: tr('Account Created', 'اکاؤنٹ بنایا گیا', 'Account Banaya Gaya'),
                date: customer.createdAt,
                detail: tr(`Customer account created for ${customer.name}.`, `${customer.name} کا کسٹمر کھاتہ بنایا گیا۔`, `${customer.name} ka customer account banaya gaya.`),
                icon: User,
              },
              ...customerOrders.map((o) => ({
                type: `${tr('Order', 'آرڈر', 'Order')} ${formatOrderCode(o.orderNumber || o.id)}`,
                date: o.date,
                detail: tr(
                  `${o.garment || 'Garment'} order created · ${o.status} · Total Rs. ${Number(o.totalAmount || 0).toLocaleString()}.`,
                  `${translateGarmentList(o.garment || 'Shalwar Kameez', tr)} آرڈر · ${translateOrderStatus(o.status, tr)} · کل رقم Rs. ${Number(o.totalAmount || 0).toLocaleString()}۔`,
                  `${translateGarmentList(o.garment || 'Shalwar Kameez', tr)} order · ${translateOrderStatus(o.status, tr)} · Kul Rs. ${Number(o.totalAmount || 0).toLocaleString()}.`
                ),
                icon: ShoppingBag,
              })),
              ...customerPayments.map((p) => ({
                type: p.paymentNumber ? `${tr('Payment', 'ادائیگی', 'Payment')} PAY-${String(p.paymentNumber).padStart(3, '0')}` : tr('Payment Received', 'ادائیگی موصول', 'Payment Wasool'),
                date: p.date,
                detail: tr(
                  `Rs. ${Number(p.amount || 0).toLocaleString()} received via ${p.method}${p.orderNumber ? ` for Order ${formatOrderCode(p.orderNumber)}` : ''}.`,
                  `Rs. ${Number(p.amount || 0).toLocaleString()} (${translatePaymentMethod(p.method, tr)}) موصول ہوئے${p.orderNumber ? ` آرڈر ${formatOrderCode(p.orderNumber)} کے لیے` : ''}۔`,
                  `Rs. ${Number(p.amount || 0).toLocaleString()} (${translatePaymentMethod(p.method, tr)}) wasool hue${p.orderNumber ? ` Order ${formatOrderCode(p.orderNumber)} ke liye` : ''}.`
                ),
                icon: CreditCard,
              })),
              ...(customer.measurementHistory || customer.measurements || []).map((m) => ({
                type: tr('Measurement Updated', 'ناپ اپڈیٹ ہوا', 'Naap Update Hua'),
                date: m.updatedAt,
                detail: tr(
                  `${m.garmentType} measurements saved/updated in ${m.unit}.`,
                  `${translateGarmentList(m.garmentType, tr)} کا ناپ (${m.unit === 'CM' ? 'سینٹی میٹر' : 'انچ'}) میں محفوظ/اپڈیٹ ہوا۔`,
                  `${translateGarmentList(m.garmentType, tr)} ka naap (${m.unit}) save/update hua.`
                ),
                icon: Ruler,
              })),
              ...customer.notes.map((n) => ({
                type: tr('Customer Note Added', 'کسٹمر نوٹ شامل', 'Customer Note Shamil'),
                date: n.createdAt,
                detail: n.text,
                icon: StickyNote,
              })),
              ...(customer.lastVisitDate ? [{
                type: tr('Last Visit', 'آخری آمد', 'Aakhri Aamad'),
                date: customer.lastVisitDate,
                detail: tr('Latest customer visit recorded.', 'کسٹمر کی آخری آمد درج ہوئی۔', 'Customer ki aakhri aamad darj hui.'),
                icon: Calendar,
              }] : []),
            ].sort((a, b) => new Date(b.date || '').getTime() - new Date(a.date || '').getTime()).map((event, index) => {
              const Icon = event.icon;
              return (
                <div key={`${event.type}-${event.date}-${index}`} className="p-4 bg-slate-50 rounded-xl border border-slate-100 flex items-start gap-3">
                  <div className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0"><Icon className="w-4 h-4 text-[#0B1F3A]" /></div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                      <strong className="text-sm text-slate-900">{event.type}</strong>
                      <span dir="ltr" className="font-mono text-xs text-slate-500">{event.date ? new Date(event.date).toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—'}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-1 leading-relaxed">{event.detail}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 3D Flip Card Order Details Modal */}
      {selectedOrderForDetail && (
        <div 
          className="fixed inset-0 z-[110] bg-slate-950/60 backdrop-blur-sm p-4 sm:p-6 overflow-y-auto"
          onClick={() => setSelectedOrderForDetail(null)}
        >
          <div className="min-h-full flex items-center justify-center">
            <div className="w-full max-w-2xl" onClick={(e) => e.stopPropagation()}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                <div className="flex items-center justify-between sm:justify-start gap-3">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-white/80 font-bold">{tr('Order Details', 'آرڈر کی تفصیل', 'Order Ki Tafseel')}</p>
                    <h2 className="text-lg font-bold text-white">{tr('Order', 'آرڈر', 'Order')} {formatOrderCode(selectedOrderForDetail.orderNumber || selectedOrderForDetail.id)}</h2>
                  </div>
                  <button 
                    type="button" 
                    onClick={() => setSelectedOrderForDetail(null)} 
                    className="sm:hidden px-3 py-1.5 rounded-lg bg-white/20 text-white text-xs font-bold shadow-sm cursor-pointer hover:bg-white/30 active:scale-95"
                  >
                    {t('action.close', 'Close')}
                  </button>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button 
                    type="button" 
                    onClick={() => {
                      setSelectedOrderForSlip(selectedOrderForDetail);
                      setIsSlipModalOpen(true);
                    }}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 text-white text-xs font-bold shadow-sm hover:bg-slate-700 active:scale-95 cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 text-amber-300" />
                    <span>{t('action.print', 'Print Slip')}</span>
                  </button>
                  <button 
                    type="button" 
                    onClick={() => openWhatsAppLink(customer.mobile, generateStatusWhatsAppMessage(selectedOrderForDetail, customer.name, workshop))}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#0B1F3A] text-white text-xs font-bold shadow-sm hover:bg-[#102B4F] active:scale-95 cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-amber-300" />
                    <span>{t('orders.whatsapp', 'WhatsApp')}</span>
                  </button>
                  <button 
                    type="button" 
                    onClick={() => setSelectedOrderForDetail(null)} 
                    className="hidden sm:inline-block px-3 py-2 rounded-xl bg-white text-slate-800 text-xs font-bold shadow-sm cursor-pointer hover:bg-slate-100 active:scale-95"
                  >
                    {t('action.close', 'Close')}
                  </button>
                </div>
              </div>

              {/* Stable click-only 3D flip card */}
              <div className="min-h-[460px] h-[520px]">
                <div
                  role="button"
                  tabIndex={0}
                  aria-label={detailFlipped ? 'Show full order details' : 'Show payment and status summary'}
                  onClick={flipDetailCard}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flipDetailCard(); } }}
                  className="relative w-full h-full text-start focus:outline-none cursor-pointer select-none overflow-hidden"
                  style={{
                    transform: detailAnimating ? 'rotateY(90deg)' : 'rotateY(0deg)',
                    WebkitTransform: detailAnimating ? 'rotateY(90deg)' : 'rotateY(0deg)',
                    transition: 'transform 250ms ease-in-out',
                    WebkitTransition: '-webkit-transform 250ms ease-in-out',
                    transformOrigin: 'center center',
                  }}
                >
                  {detailFlipped ? (
                    <div className="w-full h-full bg-[#0B1F3A] text-white rounded-2xl border-2 border-[#0B1F3A] shadow-2xl p-5 sm:p-7 overflow-auto">
                      <p className="text-[10px] uppercase tracking-wider text-emerald-200/70 font-bold">{tr('Complete Order Summary', 'آرڈر کا مکمل خلاصہ', 'Order Ka Mukammal Khulasa')}</p>
                      <div className="mt-2 flex items-center justify-between gap-3 border-b border-white/15 pb-4">
                        <p dir="ltr" className="text-2xl font-black font-mono">{formatOrderCode(selectedOrderForDetail.orderNumber || selectedOrderForDetail.id)}</p>
                        <span className="px-3 py-1.5 rounded-lg bg-white/10 text-xs font-bold">{translateOrderStatus(selectedOrderForDetail.status, tr)}</span>
                      </div>
                      <div className="grid sm:grid-cols-3 gap-3 mt-5">
                        <div className="rounded-xl bg-white/10 border border-white/10 p-4">
                          <p className="text-[10px] uppercase font-bold text-emerald-200/70">{t('orders.total', 'Total')}</p>
                          <p dir="ltr" className="font-black text-lg mt-1">Rs. {Number(selectedOrderForDetail.totalAmount || 0).toLocaleString()}</p>
                        </div>
                        <div className="rounded-xl bg-white/10 border border-white/10 p-4">
                          <p className="text-[10px] uppercase font-bold text-emerald-200/70">{t('orders.paid', 'Paid')}</p>
                          <p dir="ltr" className="font-black text-lg mt-1">Rs. {Number(selectedOrderForDetail.paidAmount || 0).toLocaleString()}</p>
                        </div>
                        <div className="rounded-xl bg-white/10 border border-white/10 p-4">
                          <p className="text-[10px] uppercase font-bold text-emerald-200/70">{t('orders.balance', 'Balance')}</p>
                          <p dir="ltr" className="font-black text-lg mt-1">Rs. {Math.max(0, Number(selectedOrderForDetail.totalAmount || 0) - Number(selectedOrderForDetail.paidAmount || 0)).toLocaleString()}</p>
                        </div>
                      </div>
                      <div className="mt-4 rounded-xl bg-white/10 border border-white/10 p-4">
                        <p className="text-[10px] uppercase font-bold text-emerald-200/70">{t('orders.customer', 'Customer')}</p>
                        <p className="font-bold mt-1">{selectedOrderForDetail.customerName || customer.name}</p>
                        <p dir="ltr" className="text-xs text-emerald-100/70 font-mono mt-1">{selectedOrderForDetail.mobile || customer.mobile || '—'}</p>
                      </div>
                      <div className="mt-4 rounded-xl bg-white/10 border border-white/10 p-4">
                        <p className="text-[10px] uppercase font-bold text-emerald-200/70">{tr('Work', 'کام کی تفصیل', 'Kaam')}</p>
                        <p className="font-bold mt-1">{translateGarmentList(selectedOrderForDetail.garment, tr) || '—'} · {selectedOrderForDetail.fabric || '—'}</p>
                        <p className="text-xs text-emerald-100/70 mt-1">
                          {t('orders.due', 'Due')} <span dir="ltr">{selectedOrderForDetail.dueDate || '—'}</span> · {tr('Priority', 'ترجیح', 'Tarjeeh')}: {translateOrderPriority(selectedOrderForDetail.priority, tr)}
                        </p>
                      </div>
                      <p className="text-center text-xs font-bold text-emerald-100/80 mt-6 pointer-events-none">
                        {tr('Click card to return to full order details', 'مکمل تفصیل پر واپس جانے کے لیے کلک کریں', 'Mukammal tafseel par wapas jane ke liye click karein')}
                      </p>
                    </div>
                  ) : (
                    <div className="w-full h-full bg-white rounded-2xl border-2 border-slate-200 shadow-2xl p-5 sm:p-7 overflow-auto">
                      <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{t('orders.orderNumber', 'Order Number')}</p>
                          <p dir="ltr" className="text-3xl font-black font-mono text-[#0B1F3A] mt-1">{formatOrderCode(selectedOrderForDetail.orderNumber || selectedOrderForDetail.id)}</p>
                        </div>
                        <span className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-800 text-xs font-bold">{translateOrderStatus(selectedOrderForDetail.status, tr)}</span>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-3 mt-5">
                        <div className="rounded-xl border border-slate-200 p-4">
                          <p className="text-[10px] uppercase font-bold text-slate-500">{t('orders.customer', 'Customer')}</p>
                          <p className="font-bold text-slate-900 mt-1">{selectedOrderForDetail.customerName || customer.name}</p>
                          <p dir="ltr" className="text-xs text-slate-500 font-mono mt-1">{selectedOrderForDetail.mobile || customer.mobile || '—'}</p>
                        </div>
                        <div className="rounded-xl border border-slate-200 p-4">
                          <p className="text-[10px] uppercase font-bold text-slate-500">{t('orders.item', 'Garment / Fabric')}</p>
                          <p className="font-bold text-slate-900 mt-1">{translateGarmentList(selectedOrderForDetail.garment, tr) || '—'}</p>
                          <p className="text-xs text-slate-500 mt-1">{selectedOrderForDetail.fabric || '—'}</p>
                        </div>
                        <div className="rounded-xl border border-slate-200 p-4">
                          <p className="text-[10px] uppercase font-bold text-slate-500">{tr('Order Date', 'آرڈر کی تاریخ', 'Order Date')}</p>
                          <p dir="ltr" className="font-bold text-slate-900 mt-1">{selectedOrderForDetail.date || '—'}</p>
                        </div>
                        <div className="rounded-xl border border-slate-200 p-4">
                          <p className="text-[10px] uppercase font-bold text-slate-500">{t('orders.deliveryDate', 'Delivery Due')}</p>
                          <p dir="ltr" className="font-bold text-slate-900 mt-1">{selectedOrderForDetail.dueDate || '—'}</p>
                        </div>
                        <div className="rounded-xl border border-slate-200 p-4">
                          <p className="text-[10px] uppercase font-bold text-slate-500">{t('orders.totalBill', 'Total Bill')}</p>
                          <p dir="ltr" className="font-bold text-slate-900 mt-1">Rs. {Number(selectedOrderForDetail.totalAmount || 0).toLocaleString()}</p>
                        </div>
                        <div className="rounded-xl border border-slate-200 p-4">
                          <p className="text-[10px] uppercase font-bold text-slate-500">{tr('Paid / Balance', 'ادا شدہ / بقایا', 'Ada / Baqaya')}</p>
                          <p dir="ltr" className="font-bold text-slate-900 mt-1">Rs. {Number(selectedOrderForDetail.paidAmount || 0).toLocaleString()} / Rs. {Math.max(0, Number(selectedOrderForDetail.totalAmount || 0) - Number(selectedOrderForDetail.paidAmount || 0)).toLocaleString()}</p>
                        </div>
                      </div>
                      <div className="mt-4 rounded-xl bg-slate-50 border border-slate-200 p-4">
                        <p className="text-[10px] uppercase font-bold text-slate-500">{tr('Priority', 'ترجیح', 'Tarjeeh')}</p>
                        <p className="font-bold text-slate-900 mt-1">{translateOrderPriority(selectedOrderForDetail.priority, tr)}</p>
                        <p className="text-[10px] uppercase font-bold text-slate-500 mt-3">{t('cust.notes', 'Notes')}</p>
                        <p className="text-sm text-slate-700 mt-1 whitespace-pre-wrap">{selectedOrderForDetail.notes || tr('No notes added.', 'کوئی نوٹ درج نہیں۔', 'Koi note darj nahi.')}</p>
                      </div>
                      <p className="text-center text-xs font-bold text-[#0B1F3A] mt-5 pointer-events-none">
                        {tr('Click card to flip for payment & status summary', 'ادائیگی اور سٹیٹس کا خلاصہ دیکھنے کے لیے کلک کریں', 'Payment aur status ka khulasa dekhne ke liye click karein')}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen 3D Flip Card Print / WhatsApp Slip Modal */}
      <FlipPrintSlipModal
        isOpen={isSlipModalOpen}
        onClose={() => {
          setIsSlipModalOpen(false);
          setSelectedOrderForSlip(null);
        }}
        customer={customer}
        measurement={customer.measurements?.[0] || null}
        order={selectedOrderForSlip || customerOrders[0] || null}
        workshop={workshop}
      />
    </div>
  );
};


