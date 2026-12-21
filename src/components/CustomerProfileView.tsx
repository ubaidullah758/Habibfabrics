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
  Users,
  X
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
  onDeleteCustomer?: (customer: Customer) => void;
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
  onDeleteOrder?: (orderId: string) => void;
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
  onDeleteCustomer,
  onQuickOrder,
  onAddNote,
  onDeleteNote,
  onSaveMeasurement,
  onDeleteMeasurement,
  canPrintSlip = true,
  payments = [],
  orders = [],
  onDeletePayment,
  onDeleteOrder,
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

  const isAutoSystemNote = (text?: string) => {
    const val = (text || '').trim();
    return (
      /^Order\s+(HF|DZ)-?\d*:/i.test(val) ||
      /^Payment\s+(of|PAY-)/i.test(val) ||
      /\[Attached Measurements/i.test(val)
    );
  };
  const manualNotes = (customer.notes || []).filter((n) => !isAutoSystemNote(n.text));
  const autoSystemNotes = (customer.notes || []).filter((n) => isAutoSystemNote(n.text));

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
      badge: manualNotes.length > 0 ? `${manualNotes.length}` : undefined 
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

        <div className="flex items-center gap-2 sm:gap-2.5 w-full sm:w-auto">
          <button
            id="profile-edit-btn"
            onClick={() => onEdit(customer)}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-semibold text-xs sm:text-sm shadow-2xs transition-colors cursor-pointer"
          >
            <Edit3 className="w-4 h-4 text-[#C89214] shrink-0" />
            <span>{t('cust.editProfile', 'Edit Profile')}</span>
          </button>

          <button
            id="profile-quick-order-btn"
            onClick={() => onQuickOrder(customer)}
            className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B1F3A] hover:bg-[#071529] text-white font-semibold text-xs sm:text-sm shadow-xs hover:shadow-md transition-all active:scale-98 cursor-pointer border border-[#C89214]/40"
          >
            <Scissors className="w-4 h-4 text-[#E4B334] shrink-0" />
            <span>{t('cust.quickOrder', 'Quick Order')}</span>
          </button>

          {onDeleteCustomer && (
            <button
              id="profile-delete-btn"
              type="button"
              onClick={() => onDeleteCustomer(customer)}
              className="p-2.5 rounded-xl bg-white hover:bg-rose-50 border border-slate-200 hover:border-rose-200 text-slate-400 hover:text-rose-600 shadow-2xs transition-colors cursor-pointer shrink-0"
              title={tr('Delete Customer', 'کسٹمر حذف کریں', 'Customer Delete Karein')}
              aria-label="Delete Customer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main Profile Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200/70 p-4 sm:p-6 shadow-[0_2px_10px_rgba(11,31,58,0.03)]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
          <div className="flex items-center gap-3.5 sm:gap-4">
            <div className="w-13 h-13 sm:w-16 sm:h-16 rounded-full bg-[#0B1F3A] text-white font-sans font-bold text-lg sm:text-xl flex items-center justify-center shrink-0">
              {(customer.name?.trim() || 'C').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase()}
            </div>

            <div className="space-y-0.5 min-w-0">
              <h1 className="text-base sm:text-xl font-extrabold text-[#0B1F3A] tracking-tight font-sans truncate">
                {customer.name || tr('Client', 'کسٹمر', 'Customer')}
              </h1>

              {/* Primary Mobile Identification with Copy button */}
              <div className="flex items-center gap-1.5">
                <span dir="ltr" className="font-sans font-semibold tabular-nums tracking-wide text-[14px] sm:text-[15px] text-[#0B1F3A]">
                  {customer.mobile || tr('No Mobile', 'موبائل نہیں', 'Mobile Nahi')}
                </span>

                <button
                  id="copy-mobile-btn"
                  onClick={handleCopyMobile}
                  className="p-1 rounded-lg text-slate-400 hover:text-[#0B1F3A] hover:bg-slate-100 transition-colors cursor-pointer"
                  title={tr('Copy Mobile Number', 'موبائل نمبر کاپی کریں', 'Mobile Number Copy Karein')}
                >
                  {copiedMobile ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
                <span className="text-xs font-sans font-semibold tabular-nums text-slate-400">
                  · {formatCustomerCode(customer.customerNumber || customer.id)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Customer Sub-Tabs Navigation */}
        <div className="flex items-center gap-1.5 pt-3.5 overflow-x-auto pb-0.5 no-scrollbar">
          {profileTabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`customer-profile-tab-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={`relative flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[#0B1F3A] text-white'
                    : 'text-slate-600 bg-[#F4F5F7] hover:bg-slate-200/80'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-[#E4B334]' : 'text-slate-500'}`} />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`ms-0.5 text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                      isActive
                        ? 'bg-[#E4B334] text-[#0B1F3A]'
                        : 'bg-white text-slate-700'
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

      {/* SUB-TAB 1: PROFILE DETAILS (Clean & Compact) */}
      {activeTab === 'profile' && (
        <div className="bg-white rounded-2xl border border-slate-200/70 p-4 sm:p-5 shadow-[0_2px_10px_rgba(11,31,58,0.03)]">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-[#F4F5F7] text-[#0B1F3A] flex items-center justify-center shrink-0">
                <User className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {tr('Gender', 'جنس', 'Gender')}
                </div>
                <div className="text-sm font-bold text-[#0B1F3A] truncate">
                  {customer.gender === 'Male'
                    ? tr('Male', 'مرد', 'Male')
                    : customer.gender === 'Female'
                      ? tr('Female', 'خاتون', 'Female')
                      : customer.gender === 'Other'
                        ? tr('Other', 'دیگر', 'Other')
                        : '—'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-[#F4F5F7] text-[#0B1F3A] flex items-center justify-center shrink-0">
                <Calendar className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {tr('Registered', 'اندراج', 'Registered')}
                </div>
                <div dir="ltr" className="text-sm font-bold text-[#0B1F3A] truncate text-start">
                  {new Date(customer.createdAt).toLocaleDateString('en-GB', {
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric',
                  })}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-[#F4F5F7] text-[#0B1F3A] flex items-center justify-center shrink-0">
                <Clock className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {t('cust.lastVisit', 'Last Visit')}
                </div>
                <div dir="ltr" className="text-sm font-bold text-[#0B1F3A] truncate text-start">
                  {customer.lastVisitDate || '—'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-[#F4F5F7] text-[#0B1F3A] flex items-center justify-center shrink-0">
                <MapPin className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {t('cust.cityArea', 'City / Area')}
                </div>
                <div className="text-sm font-bold text-[#0B1F3A] truncate">
                  {customer.address
                    ? `${customer.address}${customer.city ? `, ${customer.city}` : ''}`
                    : customer.city || '—'}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-[#F4F5F7] text-[#0B1F3A] flex items-center justify-center shrink-0">
                <Mail className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {tr('Email', 'ای میل', 'Email')}
                </div>
                <div dir="ltr" className="text-sm font-bold text-[#0B1F3A] truncate text-start">
                  {customer.email || '—'}
                </div>
              </div>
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

      {/* SUB-TAB 3: CLEAN CUSTOMER NOTES */}
      {activeTab === 'notes' && (
        <div className="bg-white rounded-2xl border border-slate-200/70 p-4 sm:p-5 shadow-[0_2px_10px_rgba(11,31,58,0.03)] space-y-4">
          <h2 className="text-base font-extrabold text-[#0B1F3A] font-sans">
            {tr('Notes', 'نوٹس', 'Notes')}
          </h2>

          {/* Add Note Input */}
          <form onSubmit={handleNoteSubmit} className="space-y-2.5">
            <textarea
              id="new-note-textarea"
              rows={3}
              value={newNoteText}
              onChange={(e) => setNewNoteText(e.target.value)}
              placeholder={tr('Write a note...', 'نوٹ لکھیں...', 'Note likhein...')}
              className="w-full px-3.5 py-2.5 bg-[#F6F7FA] focus:bg-white border border-slate-200 focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#0B1F3A]/10 rounded-xl text-sm text-[#0B1F3A] placeholder:text-slate-400 focus:outline-hidden transition-all resize-none"
            />
            <div className="flex justify-end">
              <button
                id="save-note-btn"
                type="submit"
                disabled={!newNoteText.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B1F3A] hover:bg-[#102B4F] disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-semibold transition-all cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#E4B334]" />
                <span>{tr('Save Note', 'محفوظ کریں', 'Save Note')}</span>
              </button>
            </div>
          </form>

          {/* Saved Manual Notes List */}
          {manualNotes.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-slate-100">
              {manualNotes.map((note) => (
                <div
                  key={note.id}
                  className="p-3.5 rounded-xl bg-[#FAFBFD] border border-slate-200/70 flex items-start justify-between gap-3"
                >
                  <div className="space-y-1 min-w-0 flex-1">
                    <p className="text-sm text-[#0B1F3A] whitespace-pre-wrap leading-relaxed break-words">
                      {note.text}
                    </p>
                    <div dir="ltr" className="text-[11px] text-slate-400 font-medium tabular-nums text-start">
                      {new Date(note.createdAt).toLocaleDateString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const msg = tr('Delete this note?', 'کیا یہ نوٹ حذف کرنا ہے؟', 'Kya yeh note delete karna hai?');
                      if (window.confirm(msg)) onDeleteNote(customer.id, note.id);
                    }}
                    className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors shrink-0 cursor-pointer"
                    title={tr('Delete note', 'نوٹ حذف کریں', 'Note delete karein')}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 4: CLEAN ORDERS */}
      {activeTab === 'orders' && (
        <div className="bg-white rounded-2xl border border-slate-200/70 p-4 sm:p-5 shadow-[0_2px_10px_rgba(11,31,58,0.03)] space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-extrabold text-[#0B1F3A] font-sans">
              {tr('Orders', 'آرڈرز', 'Orders')}
            </h2>
            <button
              type="button"
              onClick={() => onQuickOrder(customer)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B1F3A] hover:bg-[#102B4F] text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 text-[#E4B334] stroke-[2.5]" />
              <span>{t('orders.newOrder', 'New Order')}</span>
            </button>
          </div>

          {customerOrders.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400 font-medium">
              {t('dash.noOrders', 'No orders yet.')}
            </div>
          ) : (
            <div className="space-y-3">
              {customerOrders.map((order) => {
                const total = Number(order.totalAmount || 0);
                const paid = Number(order.paidAmount || 0);
                const balance = Math.max(0, total - paid);
                const orderNoDisplay = formatOrderCode(order.orderNumber || order.id);

                return (
                  <div
                    key={order.id}
                    className="rounded-2xl border border-slate-200/80 bg-[#FAFBFD] p-4 space-y-3 hover:border-[#0B1F3A]/25 transition-colors"
                  >
                    {/* Top Row: Code + Garment + Dates | Status Select */}
                    <div className="flex items-start sm:items-center justify-between gap-3">
                      <div
                        className="flex flex-wrap items-center gap-2 min-w-0 cursor-pointer"
                        onClick={() => {
                          setSelectedOrderForDetail(order);
                          setDetailFlipped(false);
                        }}
                      >
                        <span className="px-2.5 py-0.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-bold tabular-nums shrink-0">
                          {orderNoDisplay}
                        </span>
                        <span className="text-sm font-bold text-[#0B1F3A] truncate">
                          {translateGarmentList(order.garment || 'Shalwar Kameez', tr)}
                        </span>
                        <span dir="ltr" className="text-xs text-slate-400 font-medium tabular-nums">
                          {order.date || '—'}
                          {order.dueDate ? ` → ${order.dueDate}` : ''}
                        </span>
                      </div>

                      <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                        {onUpdateOrderStatus ? (
                          <select
                            value={order.status === 'In Progress' ? 'Pending' : order.status}
                            onChange={(e) =>
                              onUpdateOrderStatus(
                                order.id,
                                e.target.value as import('../types').OrderStatus
                              )
                            }
                            className="px-2.5 py-1 rounded-xl text-xs font-bold border border-slate-200 bg-white text-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/10 cursor-pointer"
                            aria-label={`Order status for ${orderNoDisplay}`}
                          >
                            {(['Pending', 'Cutting', 'Ready', 'Completed'] as import('../types').OrderStatus[]).map(
                              (status) => (
                                <option key={status} value={status}>
                                  {translateOrderStatus(status, tr)}
                                </option>
                              )
                            )}
                          </select>
                        ) : (
                          <span className="inline-flex px-2.5 py-1 rounded-xl text-xs font-bold bg-white border border-slate-200 text-[#0B1F3A]">
                            {translateOrderStatus(order.status, tr)}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Bottom Row: Clear Dashboard-Style Amount | Single Clean Action Bar */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2.5 border-t border-slate-200/70">
                      <div className="flex items-center gap-3 flex-wrap">
                        <span
                          dir="ltr"
                          className="text-xl font-extrabold text-[#0B1F3A] tabular-nums tracking-tight leading-none"
                        >
                          {total.toLocaleString()}
                        </span>

                        {balance === 0 ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            {tr('Paid', 'ادا شدہ', 'Paid')}
                          </span>
                        ) : (
                          <div className="flex items-center gap-2 text-xs font-semibold tabular-nums">
                            <span className="text-emerald-700">
                              {tr('Paid', 'ادا', 'Paid')}: <strong className="font-extrabold">{paid.toLocaleString()}</strong>
                            </span>
                            <span className="text-slate-300">·</span>
                            <span className="text-rose-600">
                              {tr('Due', 'بقایا', 'Baqaya')}: <strong className="font-extrabold">{balance.toLocaleString()}</strong>
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 flex-wrap" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedOrderForDetail(order);
                            setDetailFlipped(false);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-[#0B1F3A] text-xs font-bold transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5 text-slate-500" />
                          <span>{tr('Details', 'تفصیل', 'Details')}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setSelectedOrderForSlip(order);
                            setIsSlipModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 border border-slate-200 text-[#0B1F3A] text-xs font-bold transition-colors cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5 text-slate-500" />
                          <span>{tr('Print', 'پرنٹ', 'Print')}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            openWhatsAppLink(
                              customer.mobile,
                              generateStatusWhatsAppMessage(order, customer.name, workshop)
                            )
                          }
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          <span>{tr('WhatsApp', 'واٹس ایپ', 'WhatsApp')}</span>
                        </button>

                        {balance > 0 && onOpenPaymentModal && (
                          <button
                            type="button"
                            onClick={() => onOpenPaymentModal(order.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0B1F3A] hover:bg-[#102B4F] text-white text-xs font-bold transition-colors cursor-pointer"
                          >
                            <CreditCard className="w-3.5 h-3.5 text-[#E4B334]" />
                            <span>{tr('Pay', 'ادائیگی', 'Pay')}</span>
                          </button>
                        )}

                        {onDeleteOrder && (
                          <button
                            type="button"
                            onClick={() => {
                              const msg = tr(
                                `Delete order ${orderNoDisplay}?`,
                                `کیا آپ آرڈر ${orderNoDisplay} حذف کرنا چاہتے ہیں؟`,
                                `Kya aap order ${orderNoDisplay} delete karna chahte hain?`
                              );
                              if (window.confirm(msg)) onDeleteOrder(order.id);
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                            title={tr('Delete Order', 'آرڈر حذف کریں', 'Order Delete Karein')}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* SUB-TAB 5: CLEAN PAYMENTS */}
      {activeTab === 'payments' && (
        <div className="bg-white rounded-2xl border border-slate-200/70 p-4 sm:p-5 shadow-[0_2px_10px_rgba(11,31,58,0.03)] space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-base font-extrabold text-[#0B1F3A] font-sans">
              {tr('Payments', 'ادائیگیاں', 'Payments')}
            </h2>
            <div className="px-3.5 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200/70 flex items-center gap-2">
              <span className="text-[11px] font-bold text-emerald-700">
                {tr('Total Paid', 'کل ادا شدہ', 'Total Paid')}
              </span>
              <span dir="ltr" className="text-base font-extrabold text-[#0B1F3A] tabular-nums">
                {totalPaid.toLocaleString()}
              </span>
            </div>
          </div>

          {paidCustomerPayments.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400 font-medium">
              {tr('No payments recorded yet.', 'ابھی کوئی ادائیگی درج نہیں ہوئی۔', 'Abhi koi payment darj nahi hui.')}
            </div>
          ) : (
            <div className="space-y-2.5">
              {paidCustomerPayments.map((p) => {
                const linkedOrder = customerOrders.find((o) => o.id === p.orderId);
                const orderCode =
                  linkedOrder?.id || p.orderNumber || linkedOrder?.orderNumber
                    ? formatOrderCode(linkedOrder?.orderNumber || p.orderNumber || linkedOrder?.id)
                    : '';
                return (
                  <div
                    key={p.id}
                    className="p-3.5 rounded-2xl bg-[#FAFBFD] border border-slate-200/70 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold text-[#0B1F3A] tabular-nums">
                          {p.paymentNumber ? `PAY-${String(p.paymentNumber).padStart(3, '0')}` : tr('Payment', 'ادائیگی', 'Payment')}
                        </span>
                        {orderCode && (
                          <span className="text-[11px] font-bold text-slate-500 bg-white border border-slate-200 px-1.5 py-0.5 rounded-md tabular-nums">
                            {orderCode}
                          </span>
                        )}
                        <span className="text-xs text-slate-500">
                          {translatePaymentMethod(p.method, tr)}
                        </span>
                      </div>
                      <div dir="ltr" className="text-[11px] text-slate-400 tabular-nums text-start">
                        {p.date || '—'}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span dir="ltr" className="text-lg font-extrabold text-[#0B1F3A] tabular-nums">
                        {Number(p.amount || 0).toLocaleString()}
                      </span>
                      {onDeletePayment && (
                        <button
                          type="button"
                          onClick={() => {
                            const msg = tr(
                              `Delete payment of ${Number(p.amount || 0).toLocaleString()}?`,
                              `کیا آپ ${Number(p.amount || 0).toLocaleString()} کی ادائیگی حذف کرنا چاہتے ہیں؟`,
                              `Kya aap ${Number(p.amount || 0).toLocaleString()} ki payment delete karna chahte hain?`
                            );
                            if (window.confirm(msg)) onDeletePayment(p.id);
                          }}
                          className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                          title={tr('Delete', 'حذف کریں', 'Delete')}
                        >
                          <Trash2 className="w-4 h-4" />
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

      {/* SUB-TAB 6: HISTORY */}
      {activeTab === 'history' && (
        <div className="bg-white rounded-2xl border border-slate-200/70 p-4 sm:p-5 shadow-[0_2px_10px_rgba(11,31,58,0.03)] space-y-4">
          <h2 className="text-base font-extrabold text-[#0B1F3A] font-sans">
            {tr('History', 'ہسٹری', 'History')}
          </h2>
          <div className="space-y-2.5">
            {[
              {
                type: tr('Account Created', 'اکاؤنٹ بنایا گیا', 'Account Banaya Gaya'),
                date: customer.createdAt,
                detail: tr(
                  `Customer account created for ${customer.name}.`,
                  `${customer.name} کا کسٹمر کھاتہ بنایا گیا۔`,
                  `${customer.name} ka customer account banaya gaya.`
                ),
                icon: User,
              },
              ...customerOrders.map((o) => ({
                type: `${tr('Order', 'آرڈر', 'Order')} ${formatOrderCode(o.orderNumber || o.id)}`,
                date: o.date,
                detail: tr(
                  `${o.garment || 'Garment'} · ${o.status} · ${Number(o.totalAmount || 0).toLocaleString()}`,
                  `${translateGarmentList(o.garment || 'Shalwar Kameez', tr)} · ${translateOrderStatus(o.status, tr)} · ${Number(o.totalAmount || 0).toLocaleString()}`,
                  `${translateGarmentList(o.garment || 'Shalwar Kameez', tr)} · ${translateOrderStatus(o.status, tr)} · ${Number(o.totalAmount || 0).toLocaleString()}`
                ),
                icon: ShoppingBag,
              })),
              ...customerPayments.map((p) => ({
                type: p.paymentNumber
                  ? `${tr('Payment', 'ادائیگی', 'Payment')} PAY-${String(p.paymentNumber).padStart(3, '0')}`
                  : tr('Payment Received', 'ادائیگی موصول', 'Payment Wasool'),
                date: p.date,
                detail: tr(
                  `${Number(p.amount || 0).toLocaleString()} via ${p.method}${p.orderNumber ? ` · ${formatOrderCode(p.orderNumber)}` : ''}`,
                  `${Number(p.amount || 0).toLocaleString()} (${translatePaymentMethod(p.method, tr)})${p.orderNumber ? ` · ${formatOrderCode(p.orderNumber)}` : ''}`,
                  `${Number(p.amount || 0).toLocaleString()} (${translatePaymentMethod(p.method, tr)})${p.orderNumber ? ` · ${formatOrderCode(p.orderNumber)}` : ''}`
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
              ...manualNotes.map((n) => ({
                type: tr('Note Added', 'نوٹ شامل کیا گیا', 'Note Add Kiya Gaya'),
                date: n.createdAt,
                detail: n.text,
                icon: StickyNote,
              })),
              ...autoSystemNotes.map((n) => ({
                type: tr('Order Log', 'آرڈر تفصیل', 'Order Detail'),
                date: n.createdAt,
                detail: n.text.replace(/Rs\.\s*/gi, ''),
                icon: ShoppingBag,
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

      {/* Clean Single-Card Order Details Modal (No Flip, No Scroll) */}
      {selectedOrderForDetail && (() => {
        const ordTotal = Number(selectedOrderForDetail.totalAmount || 0);
        const ordPaid = Number(selectedOrderForDetail.paidAmount || 0);
        const ordBalance = Math.max(0, ordTotal - ordPaid);
        const cleanOrderNote = (selectedOrderForDetail.notes || '')
          .replace(/\[Order For:[^\]]*\]/gi, '')
          .replace(/\[Attached Measurements[^\]]*\][^\n]*/gi, '')
          .trim();

        return (
          <div
            className="fixed inset-0 z-[110] bg-[#0B1F3A]/55 backdrop-blur-xs p-4 flex items-center justify-center animate-in fade-in duration-150"
            onClick={() => setSelectedOrderForDetail(null)}
          >
            <div
              className="w-full max-w-md bg-white rounded-3xl border border-slate-200/80 shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    dir="ltr"
                    className="text-xl font-extrabold text-[#0B1F3A] tabular-nums tracking-tight"
                  >
                    {formatOrderCode(selectedOrderForDetail.orderNumber || selectedOrderForDetail.id)}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      selectedOrderForDetail.status === 'Completed'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-800'
                    }`}
                  >
                    {translateOrderStatus(selectedOrderForDetail.status, tr)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOrderForDetail(null)}
                  className="w-8 h-8 rounded-full text-slate-400 hover:text-[#0B1F3A] hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  aria-label="Close"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>

              {/* Body (Compact — Fits Screen Without Scroll) */}
              <div className="px-5 py-4 space-y-3">
                {/* Customer & Garment */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl bg-[#F6F7FA] p-3 min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {t('orders.customer', 'Customer')}
                    </p>
                    <p className="text-sm font-bold text-[#0B1F3A] truncate mt-0.5">
                      {selectedOrderForDetail.customerName || customer.name}
                    </p>
                    <p dir="ltr" className="text-xs font-medium text-slate-500 tabular-nums truncate text-start">
                      {selectedOrderForDetail.mobile || customer.mobile || '—'}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#F6F7FA] p-3 min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {tr('Item', 'آئٹم', 'Item')}
                    </p>
                    <p className="text-sm font-bold text-[#0B1F3A] truncate mt-0.5">
                      {translateGarmentList(selectedOrderForDetail.garment, tr) || '—'}
                    </p>
                    {selectedOrderForDetail.fabric && (
                      <p className="text-xs text-slate-500 truncate">
                        {selectedOrderForDetail.fabric}
                      </p>
                    )}
                  </div>
                </div>

                {/* Dates */}
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl bg-[#F6F7FA] p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {tr('Order Date', 'آرڈر تاریخ', 'Order Date')}
                    </p>
                    <p dir="ltr" className="text-sm font-bold text-[#0B1F3A] tabular-nums mt-0.5 text-start">
                      {selectedOrderForDetail.date || '—'}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#F6F7FA] p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {tr('Delivery Date', 'واپسی تاریخ', 'Delivery Date')}
                    </p>
                    <p dir="ltr" className="text-sm font-bold text-[#0B1F3A] tabular-nums mt-0.5 text-start">
                      {selectedOrderForDetail.dueDate || '—'}
                    </p>
                  </div>
                </div>

                {/* 3 Separate Amount Boxes (Total Bill | Paid | Balance — No Slash, No Rs.) */}
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-xl bg-[#F6F7FA] border border-slate-200/70 p-3 text-center">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {tr('Total Bill', 'کل بل', 'Total Bill')}
                    </p>
                    <p dir="ltr" className="text-lg font-extrabold text-[#0B1F3A] tabular-nums mt-0.5 leading-tight">
                      {ordTotal.toLocaleString()}
                    </p>
                  </div>

                  <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/60 p-3 text-center">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                      {tr('Paid', 'ادا شدہ', 'Paid')}
                    </p>
                    <p dir="ltr" className="text-lg font-extrabold text-emerald-700 tabular-nums mt-0.5 leading-tight">
                      {ordPaid.toLocaleString()}
                    </p>
                  </div>

                  <div
                    className={`rounded-xl border p-3 text-center ${
                      ordBalance > 0
                        ? 'bg-rose-50/70 border-rose-200/60'
                        : 'bg-[#F6F7FA] border-slate-200/70'
                    }`}
                  >
                    <p
                      className={`text-[10px] font-bold uppercase tracking-wider ${
                        ordBalance > 0 ? 'text-rose-600' : 'text-slate-400'
                      }`}
                    >
                      {tr('Balance', 'بقایا', 'Balance')}
                    </p>
                    <p
                      dir="ltr"
                      className={`text-lg font-extrabold tabular-nums mt-0.5 leading-tight ${
                        ordBalance > 0 ? 'text-rose-600' : 'text-[#0B1F3A]'
                      }`}
                    >
                      {ordBalance.toLocaleString()}
                    </p>
                  </div>
                </div>

                {/* Notes (only shown if present) */}
                {cleanOrderNote && (
                  <div className="rounded-xl bg-[#FAFBFD] border border-slate-200/70 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {t('cust.notes', 'Notes')}
                    </p>
                    <p className="text-xs text-[#0B1F3A] mt-1 leading-relaxed line-clamp-3">
                      {cleanOrderNote}
                    </p>
                  </div>
                )}
              </div>

              {/* Clean Footer Buttons Inside Card */}
              <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                <div>
                  {onDeleteOrder && (
                    <button
                      type="button"
                      onClick={() => {
                        const code = formatOrderCode(selectedOrderForDetail.orderNumber || selectedOrderForDetail.id);
                        const msg = tr(
                          `Delete order ${code}?`,
                          `کیا آپ آرڈر ${code} حذف کرنا چاہتے ہیں؟`,
                          `Kya aap order ${code} delete karna chahte hain?`
                        );
                        if (window.confirm(msg)) {
                          const id = selectedOrderForDetail.id;
                          setSelectedOrderForDetail(null);
                          onDeleteOrder(id);
                        }
                      }}
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
                      title={tr('Delete Order', 'آرڈر حذف کریں', 'Order Delete Karein')}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedOrderForSlip(selectedOrderForDetail);
                      setIsSlipModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-[#0B1F3A] text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 text-[#0B1F3A]" />
                    <span>{tr('Print Slip', 'پرنٹ', 'Print Slip')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openWhatsAppLink(
                        customer.mobile,
                        generateStatusWhatsAppMessage(selectedOrderForDetail, customer.name, workshop)
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>{t('orders.whatsapp', 'WhatsApp')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedOrderForDetail(null)}
                    className="px-3.5 py-2 rounded-xl bg-[#0B1F3A] hover:bg-[#102B4F] text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    {t('action.close', 'Close')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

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


