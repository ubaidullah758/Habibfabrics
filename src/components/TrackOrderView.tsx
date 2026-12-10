import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  User,
  Calendar,
  Clock,
  CheckCircle2,
  Package,
  Scissors,
  Phone,
  Sparkles,
  FileText,
  Printer,
  X,
} from 'lucide-react';
import { TailoringOrder } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { formatOrderCode } from '../utils/idGenerators';
import { translateOrderStatus, translateOrderPriority, translateGarmentList } from '../utils/i18nHelpers';

interface TrackOrderViewProps {
  orders: TailoringOrder[];
  onOpenSlip?: (order: TailoringOrder) => void;
}

const STATUS_STEPS = ['Pending', 'Cutting', 'In Progress', 'Ready', 'Completed'] as const;

const normalizeOrderStatus = (status?: string) => {
  const s = (status || '').toLowerCase().trim();
  if (s === 'delivered' || s === 'completed') return 'Completed';
  if (s === 'ready') return 'Ready';
  if (s === 'in progress' || s === 'stitching') return 'In Progress';
  if (s === 'cutting') return 'Cutting';
  return 'Pending';
};

export const TrackOrderView: React.FC<TrackOrderViewProps> = ({ orders, onOpenSlip }) => {
  const { language } = useLanguage();
  const isUrdu = language === 'ur';
  const tr = (en: string, ur: string, ro?: string) =>
    language === 'ur' ? ur : language === 'ro' && ro ? ro : en;

  const [query, setQuery] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('order') || params.get('oid') || '';
    }
    return '';
  });
  const [urlOid, setUrlOid] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('oid') || '';
    }
    return '';
  });
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [flippedIds, setFlippedIds] = useState<Record<string, boolean>>({});
  const [statusFilter, setStatusFilter] = useState<string>('All');

  // Sync URL ?order= / ?oid= on mount or popstate
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const qOrder = params.get('order') || '';
      const qOid = params.get('oid') || '';
      if (qOrder || qOid) {
        setQuery(qOrder || qOid);
        setUrlOid(qOid);
      }
    };
    syncFromUrl();
    window.addEventListener('popstate', syncFromUrl);
    return () => window.removeEventListener('popstate', syncFromUrl);
  }, []);

  const matchesOrderQuery = (o: TailoringOrder, rawInput: string, oidTarget?: string) => {
    const clean = rawInput.trim().toLowerCase();
    const digitsOnly = clean.replace(/^(hf|dz)-/i, '').trim();
    const code = formatOrderCode(o.orderNumber || o.id).toLowerCase();
    const numStr = o.orderNumber !== undefined && o.orderNumber !== null ? String(o.orderNumber) : '';
    const paddedNumStr = numStr ? numStr.padStart(3, '0') : '';

    if (oidTarget && o.id === oidTarget) return true;
    if (!clean) return true;

    return (
      code === clean ||
      code.includes(clean) ||
      (numStr !== '' && (numStr === digitsOnly || paddedNumStr === digitsOnly)) ||
      o.id.toLowerCase() === clean ||
      o.id.toLowerCase().includes(clean) ||
      o.customerName.toLowerCase().includes(clean) ||
      o.mobile.toLowerCase().includes(clean)
    );
  };

  const filtered = useMemo(() => {
    const q = query.trim();
    return orders.filter((o) => {
      const matchesSearch = !q || matchesOrderQuery(o, q, urlOid);
      const matchesStatus = statusFilter === 'All' || o.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [orders, query, urlOid, statusFilter]);

  // Auto-resolve exact searched / QR-scanned order into Full Details Card
  const focusedOrder = useMemo(() => {
    if (selectedOrderId) {
      const byClick = orders.find((o) => o.id === selectedOrderId);
      if (byClick) return byClick;
    }
    const q = query.trim();
    if (urlOid) {
      const byOid = orders.find((o) => o.id === urlOid);
      if (byOid) return byOid;
    }
    if (q) {
      const clean = q.toLowerCase();
      const digitsOnly = clean.replace(/^(hf|dz)-/i, '').trim();
      const exact = orders.find((o) => {
        const code = formatOrderCode(o.orderNumber || o.id).toLowerCase();
        const numStr = o.orderNumber !== undefined && o.orderNumber !== null ? String(o.orderNumber) : '';
        return (
          code === clean ||
          o.id.toLowerCase() === clean ||
          (digitsOnly !== '' && /^\d+$/.test(digitsOnly) && numStr !== '' && Number(numStr) === Number(digitsOnly))
        );
      });
      if (exact) return exact;
      if (filtered.length === 1) return filtered[0];
    }
    return null;
  }, [orders, filtered, query, urlOid, selectedOrderId]);

  const toggleFlip = (id: string) => {
    setFlippedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const getStatusBadgeStyle = (status: string) => {
    if (status === 'Completed' || status === 'Delivered') return 'bg-emerald-500/15 text-emerald-700 border-emerald-200';
    if (status === 'Ready') return 'bg-[#FDF8EB] text-[#B8860B] border-[#E4B334]/50';
    if (status === 'In Progress' || status === 'Cutting') return 'bg-blue-500/15 text-blue-700 border-blue-200';
    return 'bg-amber-500/15 text-amber-700 border-amber-200';
  };

  const renderFocusedOrderPanel = (o: TailoringOrder) => {
    const orderCode = formatOrderCode(o.orderNumber || o.id);
    const normStatus = normalizeOrderStatus(o.status);
    const activeStepIndex = STATUS_STEPS.indexOf(normStatus as typeof STATUS_STEPS[number]);
    const total = Number(o.totalAmount || 0);
    const paid = Number(o.paidAmount || 0);
    const balance = Math.max(0, total - paid);
    const payStatus =
      paid >= total && total > 0
        ? tr('Paid in Full', 'مکمل ادائیگی', 'Mukammal Adaigi')
        : paid > 0
        ? tr('Partially Paid', 'جزوی ادائیگی', 'Juzwi Adaigi')
        : tr('Unpaid / Due', 'ادائیگی باقی', 'Baqi Hai');

    return (
      <div
        dir={isUrdu ? 'rtl' : 'ltr'}
        className="bg-white rounded-2xl border-2 border-[#C89214]/45 shadow-lg overflow-hidden animate-in fade-in duration-200"
      >
        {/* Top Navy Header */}
        <div className="bg-gradient-to-r from-[#0B1F3A] via-[#102B52] to-[#0B1F3A] text-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono font-black text-lg sm:text-xl text-[#E4B334] tracking-wider">
                {orderCode}
              </span>
              {o.priority === 'Urgent' && (
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-500 text-white">
                  {translateOrderPriority(o.priority, tr)}
                </span>
              )}
              <span className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-xs font-bold bg-white/10 border border-white/20 text-white">
                <CheckCircle2 className="w-3.5 h-3.5 text-[#E4B334]" />
                {translateOrderStatus(o.status, tr)}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-200 font-medium">
              {translateGarmentList(o.garment, tr)} {o.fabric ? `• ${o.fabric}` : ''}
            </p>
          </div>

          <div className="flex items-center gap-2">
            {onOpenSlip && (
              <button
                type="button"
                onClick={() => onOpenSlip(o)}
                className="px-3.5 py-2 rounded-xl bg-[#E4B334] hover:bg-[#d1a129] text-[#0B1F3A] font-bold text-xs flex items-center gap-1.5 shadow-sm cursor-pointer transition"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{tr('View / Print Slip', 'سلپ دیکھیں / پرنٹ', 'Slip Dekhein / Print')}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setSelectedOrderId(null);
                setUrlOid('');
                if (filtered.length === 1 && query.trim()) setQuery('');
              }}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white cursor-pointer transition"
              title={tr('Close Details', 'بند کریں', 'Band Karein')}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-4 sm:p-6 space-y-5">
          {/* Status Progress Stepper */}
          <div className="bg-[#F8F9FC] rounded-2xl border border-slate-200 p-4">
            <div className="flex items-center justify-between text-xs font-bold text-slate-600 mb-3">
              <span>{tr('Tailoring Progress', 'سلائی کی موجودہ صورتحال', 'Silai Progress')}</span>
              <span className="text-[#0B1F3A]">
                {activeStepIndex + 1} / {STATUS_STEPS.length}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5 sm:gap-2">
              {STATUS_STEPS.map((step, i) => {
                const done = i <= activeStepIndex;
                const isCurrent = i === activeStepIndex;
                return (
                  <div key={step} className="flex flex-col items-center text-center gap-1.5">
                    <div
                      className={`w-full h-2 rounded-full transition-colors ${
                        done ? 'bg-[#0B1F3A]' : 'bg-slate-200'
                      } ${isCurrent ? 'ring-2 ring-[#E4B334]/60' : ''}`}
                    />
                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold border ${
                        done
                          ? 'bg-[#0B1F3A] border-[#0B1F3A] text-[#E4B334]'
                          : 'bg-white border-slate-300 text-slate-400'
                      }`}
                    >
                      {done ? <CheckCircle2 className="w-3.5 h-3.5" /> : i + 1}
                    </div>
                    <span
                      className={`text-[10.5px] sm:text-xs font-bold leading-tight ${
                        isCurrent ? 'text-[#0B1F3A]' : done ? 'text-slate-700' : 'text-slate-400'
                      }`}
                    >
                      {translateOrderStatus(step, tr)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Customer & Dates Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] font-bold uppercase text-slate-500 flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-[#0B1F3A]" />
                <span>{tr('Customer', 'کسٹمر', 'Customer')}</span>
              </div>
              <p className="text-sm font-bold text-[#0B1F3A] mt-1">{o.customerName}</p>
              <p dir="ltr" className="text-xs font-mono text-slate-600 flex items-center gap-1 mt-0.5">
                <Phone className="w-3 h-3" /> {o.mobile || '—'}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] font-bold uppercase text-slate-500 flex items-center gap-1.5">
                <Scissors className="w-3.5 h-3.5 text-[#C89214]" />
                <span>{tr('Garment & Fabric', 'لباس اور کپڑا', 'Suit aur Kapra')}</span>
              </div>
              <p className="text-sm font-bold text-[#0B1F3A] mt-1">
                {translateGarmentList(o.garment, tr)}
              </p>
              <p className="text-xs text-slate-600 mt-0.5">
                {o.fabric || tr('Customer Fabric', 'کسٹمر کا کپڑا', 'Customer Kapra')}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div className="text-[11px] font-bold uppercase text-slate-500 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#0B1F3A]" />
                <span>{tr('Booking Date', 'تاریخ بکنگ', 'Tareekh Booking')}</span>
              </div>
              <p className="text-sm font-bold text-[#0B1F3A] mt-1 font-mono">{o.date || '—'}</p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#FDF8EB] border border-[#E4B334]/40">
              <div className="text-[11px] font-bold uppercase text-[#92690A] flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#B8860B]" />
                <span>{tr('Return Date', 'تاریخ واپسی', 'Tareekh Wapsi')}</span>
              </div>
              <p className="text-sm font-bold text-[#0B1F3A] mt-1 font-mono">{o.dueDate || '—'}</p>
            </div>
          </div>

          {/* Items Breakdown (if multi-item) */}
          {Array.isArray(o.items) && o.items.length > 0 && (
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <div className="bg-slate-50 px-4 py-2 border-b border-slate-200 text-xs font-bold text-[#0B1F3A] flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5 text-[#C89214]" />
                <span>{tr('Order Items', 'آرڈر کے آئٹمز', 'Order Items')}</span>
              </div>
              <div className="divide-y divide-slate-100">
                {o.items.map((item, idx) => (
                  <div key={item.id || idx} className="px-4 py-2.5 flex items-center justify-between text-xs sm:text-sm">
                    <div className="font-semibold text-[#0B1F3A]">
                      {idx + 1}. {translateGarmentList(item.garment, tr)}
                      <span className="text-slate-500 font-mono mx-2">× {item.qty || 1}</span>
                    </div>
                    <div className="font-mono font-bold text-[#0B1F3A]">
                      Rs. {((item.qty || 1) * (item.unitPrice || 0)).toLocaleString()}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Payment Summary & Notes */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase text-slate-600">
                  {tr('Payment Breakdown', 'ادائیگی کی تفصیل', 'Payment Tafseel')}
                </span>
                <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white border border-slate-300 text-[#0B1F3A]">
                  {payStatus}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center pt-1">
                <div className="p-2 rounded-lg bg-white border border-slate-200">
                  <p className="text-[10px] text-slate-500 font-bold">{tr('Total', 'کل رقم', 'Kul')}</p>
                  <p className="text-xs sm:text-sm font-mono font-bold text-[#0B1F3A]">Rs. {total.toLocaleString()}</p>
                </div>
                <div className="p-2 rounded-lg bg-white border border-slate-200">
                  <p className="text-[10px] text-slate-500 font-bold">{tr('Paid', 'ادا شدہ', 'Ada')}</p>
                  <p className="text-xs sm:text-sm font-mono font-bold text-emerald-700">Rs. {paid.toLocaleString()}</p>
                </div>
                <div className="p-2 rounded-lg bg-[#FDF8EB] border border-[#E4B334]/40">
                  <p className="text-[10px] text-[#92690A] font-bold">{tr('Balance', 'باقی', 'Baqi')}</p>
                  <p className="text-xs sm:text-sm font-mono font-bold text-[#0B1F3A]">Rs. {balance.toLocaleString()}</p>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col justify-between">
              <div className="text-xs font-bold uppercase text-slate-600 flex items-center gap-1.5 mb-1.5">
                <FileText className="w-3.5 h-3.5 text-[#0B1F3A]" />
                <span>{tr('Notes & Instructions', 'دیگر تفصیل / ہدایات', 'Notes aur Hidayat')}</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                {o.notes?.trim() ? o.notes : tr('No extra notes added.', 'کوئی اضافی نوٹ درج نہیں۔', 'Koi izafi note nahi likha gaya.')}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-[#0B1F3A] text-[#E4B334] flex items-center justify-center shrink-0 shadow-inner">
            <Scissors className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0B1F3A] tracking-tight">
              {tr('Track Your Order', 'آرڈر ٹریکنگ', 'Order Track Karein')}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              {tr(
                'Enter Order No (e.g. HF-002 or 2), Phone, or Customer Name to view full order details',
                'مکمل تفصیل دیکھنے کے لیے آرڈر نمبر (مثلاً HF-002 یا 2)، فون نمبر یا کسٹمر کا نام لکھیں',
                'Puri details dekhne ke liye Order No (HF-002 ya 2), phone ya customer ka naam likhein'
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          <Sparkles className="w-4 h-4 text-[#C89214]" />
          <span>{filtered.length} {tr('Orders Found', 'آرڈرز ملے', 'Orders Mile')}</span>
        </div>
      </div>

      {/* Search & Status Filter */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setUrlOid('');
              setSelectedOrderId(null);
            }}
            placeholder={tr(
              'Enter Order No (e.g. HF-002 or 2), Phone, or Name...',
              'آرڈر نمبر (HF-002 یا 2)، فون یا کسٹمر کا نام لکھیں...',
              'Order No (HF-002 ya 2), Phone, ya Customer Name likhein...'
            )}
            className="w-full pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-[#0B1F3A] placeholder:font-normal focus:outline-none focus:ring-2 focus:ring-[#C89214]/40 focus:border-[#C89214]"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setUrlOid('');
                setSelectedOrderId(null);
              }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
          {['All', 'Pending', 'Cutting', 'In Progress', 'Ready', 'Completed'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-2 rounded-xl text-xs font-bold whitespace-nowrap cursor-pointer transition border ${
                statusFilter === st
                  ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {st === 'All' ? tr('All', 'سب', 'Sab') : translateOrderStatus(st, tr)}
            </button>
          ))}
        </div>
      </div>

      {/* Focused Full Order Details Panel (shown when searched by Order No, QR scanned, or clicked) */}
      {focusedOrder && renderFocusedOrderPanel(focusedOrder)}

      {/* Orders Grid / Quick Selector */}
      {filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center space-y-2">
          <Package className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-[#0B1F3A]">
            {tr('No matching orders found', 'کوئی مماثل آرڈر نہیں ملا', 'Koi matching order nahi mila')}
          </p>
          <p className="text-xs text-slate-500">
            {tr('Check the Order No and try again.', 'آرڈر نمبر چیک کر کے دوبارہ کوشش کریں۔', 'Order No check kar ke dobara koshish karein.')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((o) => {
            const isFlipped = Boolean(flippedIds[o.id]);
            const orderCode = formatOrderCode(o.orderNumber || o.id);
            const balance = Math.max(0, Number(o.totalAmount || 0) - Number(o.paidAmount || 0));
            return (
              <div
                key={o.id}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md transition-all overflow-hidden flex flex-col justify-between"
              >
                <button
                  type="button"
                  onClick={() => setSelectedOrderId(o.id)}
                  className="p-4 text-start w-full cursor-pointer hover:bg-slate-50/70 transition"
                >
                  {!isFlipped ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono font-bold text-sm text-[#0B1F3A] bg-slate-100 px-2.5 py-1 rounded-lg">
                          {orderCode}
                        </span>
                        <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${getStatusBadgeStyle(o.status)}`}>
                          {translateOrderStatus(o.status, tr)}
                        </span>
                      </div>
                      <div>
                        <p className="text-sm font-bold text-[#0B1F3A] truncate">{o.customerName}</p>
                        <p className="text-xs text-slate-600 truncate">
                          {translateGarmentList(o.garment, tr)} {o.fabric ? `• ${o.fabric}` : ''}
                        </p>
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-500 pt-1 border-t border-slate-100">
                        <span>{tr('Return:', 'واپسی:', 'Wapsi:')} {o.dueDate || '—'}</span>
                        <span className="font-mono font-bold text-[#0B1F3A]">
                          {balance > 0 ? `Due: ${balance.toLocaleString()}` : tr('Paid', 'مکمل', 'Paid')}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="space-y-2 text-xs">
                      <div className="flex justify-between font-bold text-[#0B1F3A]">
                        <span>{orderCode}</span>
                        <span>{o.mobile}</span>
                      </div>
                      <p className="text-slate-600">{tr('Booking:', 'بکنگ:', 'Booking:')} {o.date || '—'}</p>
                      <p className="text-slate-600">{tr('Return:', 'واپسی:', 'Wapsi:')} {o.dueDate || '—'}</p>
                      <p className="text-slate-700 font-semibold">
                        Rs. {Number(o.paidAmount || 0).toLocaleString()} / {Number(o.totalAmount || 0).toLocaleString()}
                      </p>
                      {o.notes && <p className="text-slate-500 line-clamp-2">{o.notes}</p>}
                    </div>
                  )}
                </button>
                <div className="px-4 py-2 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px]">
                  <button
                    type="button"
                    onClick={() => setSelectedOrderId(o.id)}
                    className="font-bold text-[#0B1F3A] hover:text-[#B8860B] cursor-pointer"
                  >
                    {tr('Full Details →', 'مکمل تفصیل →', 'Puri Details →')}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFlip(o.id)}
                    className="font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                  >
                    {isFlipped ? tr('Summary', 'خلاصہ', 'Summary') : tr('Quick Flip', 'پلٹیں', 'Flip')}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
