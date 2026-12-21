import React, { useEffect, useMemo, useState } from 'react';
import {
  Search,
  Package,
  Printer,
  X,
  ArrowLeft,
  CreditCard,
  Trash2,
} from 'lucide-react';
import { TailoringOrder } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { formatOrderCode } from '../utils/idGenerators';
import { translateOrderStatus, translateGarmentList } from '../utils/i18nHelpers';

interface TrackOrderViewProps {
  orders: TailoringOrder[];
  onOpenSlip?: (order: TailoringOrder) => void;
  onOpenPaymentModal?: (orderId: string) => void;
  onDeleteOrder?: (orderId: string) => void;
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

export const TrackOrderView: React.FC<TrackOrderViewProps> = ({
  orders,
  onOpenSlip,
  onOpenPaymentModal,
  onDeleteOrder,
}) => {
  const { tr, isRTL } = useLanguage();

  const [searchInput, setSearchInput] = useState(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      return params.get('order') || params.get('oid') || '';
    }
    return '';
  });
  const [appliedQuery, setAppliedQuery] = useState(() => {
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
  const [statusFilter, setStatusFilter] = useState<string>('All');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const syncFromUrl = () => {
      const params = new URLSearchParams(window.location.search);
      const qOrder = params.get('order') || '';
      const qOid = params.get('oid') || '';
      if (qOrder || qOid) {
        const val = qOrder || qOid;
        setSearchInput(val);
        setAppliedQuery(val);
        setUrlOid(qOid);
      }
    };
    syncFromUrl();
    window.addEventListener('popstate', syncFromUrl);
    return () => window.removeEventListener('popstate', syncFromUrl);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setUrlOid('');
    setSelectedOrderId(null);
    setAppliedQuery(searchInput.trim());
  };

  const handleClearSearch = () => {
    setSearchInput('');
    setAppliedQuery('');
    setUrlOid('');
    setSelectedOrderId(null);
  };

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
    const q = appliedQuery.trim();
    return orders.filter((o) => {
      const matchesSearch = !q || matchesOrderQuery(o, q, urlOid);
      const matchesStatus = statusFilter === 'All' || o.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [orders, appliedQuery, urlOid, statusFilter]);

  const focusedOrder = useMemo(() => {
    if (selectedOrderId) {
      const byClick = orders.find((o) => o.id === selectedOrderId);
      if (byClick) return byClick;
    }
    if (urlOid) {
      const byOid = orders.find((o) => o.id === urlOid);
      if (byOid) return byOid;
    }
    const q = appliedQuery.trim();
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
  }, [orders, filtered, appliedQuery, urlOid, selectedOrderId]);

  const getStatusBadgeStyle = (status: string) => {
    if (status === 'Completed' || status === 'Delivered') {
      return 'bg-emerald-50 text-emerald-700';
    }
    if (status === 'Ready') {
      return 'bg-amber-50 text-amber-800';
    }
    if (status === 'In Progress' || status === 'Cutting') {
      return 'bg-blue-50 text-blue-700';
    }
    return 'bg-[#F4F5F7] text-[#0B1F3A]';
  };

  const closeFocusedOrder = () => {
    setSelectedOrderId(null);
    setUrlOid('');
    if (appliedQuery.trim()) {
      setAppliedQuery('');
      setSearchInput('');
    }
  };

  const renderFocusedOrderPanel = (o: TailoringOrder) => {
    const orderCode = formatOrderCode(o.orderNumber || o.id);
    const normStatus = normalizeOrderStatus(o.status);
    const activeStepIndex = STATUS_STEPS.indexOf(normStatus as (typeof STATUS_STEPS)[number]);
    const total = Number(o.totalAmount || 0);
    const paid = Number(o.paidAmount || 0);
    const balance = Math.max(0, total - paid);
    const cleanNote = (o.notes || '')
      .replace(/\[Order For:[^\]]*\]/gi, '')
      .replace(/\[Attached Measurements[^\]]*\][^\n]*/gi, '')
      .trim();

    return (
      <div
        dir={isRTL ? 'rtl' : 'ltr'}
        className="space-y-4 animate-in fade-in duration-150"
      >
        {/* Clean Back Link */}
        <button
          type="button"
          onClick={closeFocusedOrder}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#0B1F3A] hover:text-[#102B4F] transition-colors cursor-pointer group"
        >
          <span className="w-8 h-8 rounded-full bg-white border border-slate-200/80 shadow-[0_2px_6px_rgba(11,31,58,0.04)] flex items-center justify-center group-hover:border-slate-300 transition-colors">
            <ArrowLeft className="w-4 h-4 text-[#0B1F3A]" />
          </span>
          <span>{tr('Back to Track Order', 'واپس ٹریک آرڈر', 'Wapas Track Order')}</span>
        </button>

        {/* Single Clean White Order Tracking Card */}
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-[0_4px_20px_rgba(11,31,58,0.04)] overflow-hidden">
          {/* Clean Header */}
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2.5">
              <span
                dir="ltr"
                className="text-xl sm:text-2xl font-extrabold text-[#0B1F3A] tabular-nums tracking-tight"
              >
                {orderCode}
              </span>
              <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${getStatusBadgeStyle(o.status)}`}>
                {translateOrderStatus(o.status, tr)}
              </span>
            </div>

            <div className="flex items-center gap-2">
              {balance > 0 && onOpenPaymentModal && (
                <button
                  type="button"
                  onClick={() => onOpenPaymentModal(o.id)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>{tr('Pay', 'ادائیگی', 'Pay')} {balance.toLocaleString()}</span>
                </button>
              )}
              {onOpenSlip && (
                <button
                  type="button"
                  onClick={() => onOpenSlip(o)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B1F3A] hover:bg-[#102B4F] text-white text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
                >
                  <Printer className="w-3.5 h-3.5 text-[#E4B334]" />
                  <span>{tr('Print Slip', 'پرنٹ سلپ', 'Print Slip')}</span>
                </button>
              )}
              {onDeleteOrder && (
                <button
                  type="button"
                  onClick={() => {
                    const msg = tr(
                      `Delete order ${orderCode}?`,
                      `کیا آپ آرڈر ${orderCode} حذف کرنا چاہتے ہیں؟`,
                      `Kya aap order ${orderCode} delete karna chahte hain?`
                    );
                    if (window.confirm(msg)) {
                      closeFocusedOrder();
                      onDeleteOrder(o.id);
                    }
                  }}
                  className="w-8 h-8 rounded-full text-slate-400 hover:text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors cursor-pointer"
                  title={tr('Delete Order', 'آرڈر حذف کریں', 'Order Delete Karein')}
                  aria-label="Delete Order"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={closeFocusedOrder}
                className="w-8 h-8 rounded-full text-slate-400 hover:text-[#0B1F3A] hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>
          </div>

          <div className="p-5 space-y-4">
            {/* Slim 5-Step Progress Bar */}
            <div className="grid grid-cols-5 gap-1.5">
              {STATUS_STEPS.map((step, i) => {
                const done = i <= activeStepIndex;
                const isCurrent = i === activeStepIndex;
                return (
                  <div key={step} className="space-y-1.5 text-center">
                    <div
                      className={`h-1.5 rounded-full transition-colors ${
                        done ? 'bg-[#0B1F3A]' : 'bg-slate-200'
                      }`}
                    />
                    <span
                      className={`block text-[10px] sm:text-[11px] leading-tight truncate ${
                        isCurrent
                          ? 'font-extrabold text-[#0B1F3A]'
                          : done
                            ? 'font-semibold text-slate-600'
                            : 'font-medium text-slate-400'
                      }`}
                    >
                      {translateOrderStatus(step, tr)}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Clean Info Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div className="p-3 rounded-xl bg-[#F6F7FA] min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {tr('Customer', 'کسٹمر', 'Customer')}
                </p>
                <p className="text-sm font-bold text-[#0B1F3A] truncate mt-0.5">{o.customerName}</p>
                <p dir="ltr" className="text-xs font-medium text-slate-500 tabular-nums truncate text-start">
                  {o.mobile || '—'}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-[#F6F7FA] min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {tr('Item', 'آئٹم', 'Item')}
                </p>
                <p className="text-sm font-bold text-[#0B1F3A] truncate mt-0.5">
                  {translateGarmentList(o.garment, tr) || '—'}
                </p>
                {o.fabric && (
                  <p className="text-xs text-slate-500 truncate">{o.fabric}</p>
                )}
              </div>

              <div className="p-3 rounded-xl bg-[#F6F7FA]">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {tr('Order Date', 'آرڈر تاریخ', 'Order Date')}
                </p>
                <p dir="ltr" className="text-sm font-bold text-[#0B1F3A] tabular-nums mt-0.5 text-start">
                  {o.date || '—'}
                </p>
              </div>

              <div className="p-3 rounded-xl bg-[#F6F7FA]">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {tr('Delivery Date', 'واپسی تاریخ', 'Delivery Date')}
                </p>
                <p dir="ltr" className="text-sm font-bold text-[#0B1F3A] tabular-nums mt-0.5 text-start">
                  {o.dueDate || '—'}
                </p>
              </div>
            </div>

            {/* 3 Separate Clear Amount Boxes (No Slash, No Rs.) */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-xl bg-[#F6F7FA] border border-slate-200/70 p-3 text-center">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {tr('Total Bill', 'کل بل', 'Total Bill')}
                </p>
                <p dir="ltr" className="text-lg sm:text-xl font-extrabold text-[#0B1F3A] tabular-nums mt-0.5 leading-tight">
                  {total.toLocaleString()}
                </p>
              </div>

              <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/60 p-3 text-center">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                  {tr('Paid', 'ادا شدہ', 'Paid')}
                </p>
                <p dir="ltr" className="text-lg sm:text-xl font-extrabold text-emerald-700 tabular-nums mt-0.5 leading-tight">
                  {paid.toLocaleString()}
                </p>
              </div>

              <div
                className={`rounded-xl border p-3 text-center ${
                  balance > 0
                    ? 'bg-rose-50/70 border-rose-200/60'
                    : 'bg-[#F6F7FA] border-slate-200/70'
                }`}
              >
                <p
                  className={`text-[10px] font-bold uppercase tracking-wider ${
                    balance > 0 ? 'text-rose-600' : 'text-slate-400'
                  }`}
                >
                  {tr('Balance', 'بقایا', 'Balance')}
                </p>
                <p
                  dir="ltr"
                  className={`text-lg sm:text-xl font-extrabold tabular-nums mt-0.5 leading-tight ${
                    balance > 0 ? 'text-rose-600' : 'text-[#0B1F3A]'
                  }`}
                >
                  {balance.toLocaleString()}
                </p>
              </div>
            </div>

            {/* Notes (only shown if present) */}
            {cleanNote && (
              <div className="rounded-xl bg-[#FAFBFD] border border-slate-200/70 p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {tr('Notes', 'نوٹس', 'Notes')}
                </p>
                <p className="text-xs sm:text-sm text-[#0B1F3A] mt-1 leading-relaxed whitespace-pre-wrap">
                  {cleanNote}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="max-w-5xl mx-auto space-y-4 animate-in fade-in duration-200">
      {focusedOrder ? (
        renderFocusedOrderPanel(focusedOrder)
      ) : (
        <>
          {/* Clean Header */}
          <div className="flex items-center justify-between gap-3">
            <h1 className="text-2xl sm:text-[26px] font-extrabold text-[#0B1F3A] tracking-tight">
              {tr('Track Order', 'آرڈر ٹریک', 'Track Order')}
            </h1>
          </div>

          {/* Search Form (Click Search or press Enter to show result) + Status Filter Pills */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 flex-1 max-w-lg">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSearchInput(val);
                    if (!val.trim() && appliedQuery) {
                      setAppliedQuery('');
                      setUrlOid('');
                      setSelectedOrderId(null);
                    }
                  }}
                  placeholder={tr(
                    'Enter order #, phone, or name...',
                    'آرڈر نمبر، فون یا نام لکھیں...',
                    'Order #, phone, ya naam likhein...'
                  )}
                  className="w-full ps-10 pe-9 py-2.5 bg-white border border-slate-200/80 focus:border-[#0B1F3A]/40 rounded-full text-sm font-medium text-[#0B1F3A] placeholder:text-slate-400 shadow-[0_2px_8px_rgba(11,31,58,0.03)] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/10"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    className="absolute end-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0B1F3A] cursor-pointer"
                    aria-label="Clear"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#0B1F3A] hover:bg-[#102B4F] text-white text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer shrink-0 whitespace-nowrap"
              >
                <Search className="w-3.5 h-3.5 text-[#E4B334]" />
                <span>{tr('Search', 'تلاش', 'Search')}</span>
              </button>
            </form>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
              {['All', 'Pending', 'Cutting', 'Ready', 'Completed'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
                    statusFilter === st
                      ? 'bg-[#0B1F3A] text-white'
                      : 'bg-white text-slate-600 border border-slate-200/80 hover:bg-slate-100'
                  }`}
                >
                  {st === 'All' ? tr('All', 'سب', 'Sab') : translateOrderStatus(st, tr)}
                </button>
              ))}
            </div>
          </div>

          {/* Clean Orders Grid (No Quick Flip, No Extra Footer) */}
          {filtered.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200/70 p-10 text-center space-y-2 shadow-[0_2px_10px_rgba(11,31,58,0.03)]">
              <Package className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-bold text-[#0B1F3A]">
                {tr('No matching orders found', 'کوئی آرڈر نہیں ملا', 'Koi order nahi mila')}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filtered.map((o) => {
                const orderCode = formatOrderCode(o.orderNumber || o.id);
                const balance = Math.max(0, Number(o.totalAmount || 0) - Number(o.paidAmount || 0));
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => setSelectedOrderId(o.id)}
                    className="bg-white rounded-2xl border border-slate-200/75 shadow-[0_2px_10px_rgba(11,31,58,0.03)] hover:border-[#0B1F3A]/30 hover:shadow-md transition-all p-4 text-start w-full cursor-pointer space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        dir="ltr"
                        className="px-2.5 py-0.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-bold tabular-nums"
                      >
                        {orderCode}
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${getStatusBadgeStyle(o.status)}`}
                      >
                        {translateOrderStatus(o.status, tr)}
                      </span>
                    </div>

                    <div className="min-w-0">
                      <p className="text-sm sm:text-[15px] font-bold text-[#0B1F3A] truncate">
                        {o.customerName}
                      </p>
                      <p className="text-xs text-slate-500 truncate mt-0.5">
                        {translateGarmentList(o.garment, tr)}
                        {o.fabric ? ` · ${o.fabric}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-xs pt-2.5 border-t border-slate-100">
                      <span dir="ltr" className="text-slate-400 font-medium tabular-nums">
                        {tr('Due', 'واپسی', 'Due')}: {o.dueDate || '—'}
                      </span>
                      {balance > 0 ? (
                        <span dir="ltr" className="font-extrabold text-rose-600 tabular-nums">
                          {tr('Due', 'بقایا', 'Due')}: {balance.toLocaleString()}
                        </span>
                      ) : (
                        <span className="font-bold text-emerald-700">
                          {tr('Paid', 'ادا شدہ', 'Paid')}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
};
