import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock3,
  CreditCard,
  FileText,
  PackageSearch,
  RotateCcw,
  Search,
} from 'lucide-react';
import { TailoringOrder } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { formatOrderCode } from '../utils/idGenerators';
import { translateOrderStatus, translateOrderPriority, translateGarmentList } from '../utils/i18nHelpers';

interface TrackOrderViewProps {
  orders: TailoringOrder[];
}

const normalizeOrderNumber = (value: string) => value.replace(/[^0-9]/g, '').replace(/^0+/, '') || '0';

const money = (value: number) => `Rs. ${Number(value || 0).toLocaleString()}`;

export const TrackOrderView: React.FC<TrackOrderViewProps> = ({ orders }) => {
  const { t, tr, isRTL } = useLanguage();
  const [query, setQuery] = useState(() => {
    try {
      if (typeof window !== 'undefined') {
        const params = new URLSearchParams(window.location.search);
        return params.get('order') || '';
      }
    } catch {}
    return '';
  });
  const [flippedId, setFlippedId] = useState<string | null>(null);

  const results = useMemo(() => {
    const raw = query.trim();
    if (!raw) return [];
    const digitsOnly = normalizeOrderNumber(raw);
    const lowerRaw = raw.toLowerCase();
    return orders.filter((order) => {
      const formattedCode = formatOrderCode(order.orderNumber || order.id).toLowerCase();
      const matchesNum = (
        (order.orderNumber !== undefined && normalizeOrderNumber(String(order.orderNumber)) === digitsOnly) ||
        (order.id && String(order.id).toLowerCase().includes(lowerRaw)) ||
        formattedCode.includes(lowerRaw)
      );
      const matchesPhone = Boolean(order.mobile && digitsOnly.length >= 4 && order.mobile.replace(/\D/g, '').includes(digitsOnly));
      const matchesName = Boolean(order.customerName && raw.length >= 3 && order.customerName.toLowerCase().includes(lowerRaw));
      return matchesNum || matchesPhone || matchesName;
    });
  }, [orders, query]);

  const paymentState = (order: TailoringOrder) => {
    const total = Math.max(0, Number(order.totalAmount || 0));
    const paid = Math.max(0, Math.min(total, Number(order.paidAmount || 0)));
    if (total > 0 && paid >= total) return { label: tr('Paid in Full', 'مکمل ادا شدہ', 'Mukammal Ada'), tone: 'emerald', balance: 0 };
    if (paid > 0) return { label: tr('Partially Paid', 'جزوی ادا شدہ', 'Kuch Ada Shuda'), tone: 'amber', balance: Math.max(0, total - paid) };
    return { label: tr('Unpaid', 'غیر ادا شدہ', 'Ada Nahi Hui'), tone: 'rose', balance: total };
  };

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-6 animate-in fade-in duration-200 font-sans">
      <div>
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-[#0B1F3A] text-[#E4B334] border border-[#C89214]/40 flex items-center justify-center shadow-xs">
            <PackageSearch className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-[#0B1F3A] tracking-tight">{t('track.title', 'Track Order')}</h1>
            <p className="text-sm text-slate-600 mt-0.5 font-medium">{t('track.subtitle', 'Enter an order number to view its complete status and payment details.')}</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/70 shadow-[0_2px_10px_rgba(11,31,58,0.03)] p-5 sm:p-6">
        <div className="max-w-2xl">
          <label className="block text-xs font-bold uppercase tracking-wider text-[#0B1F3A] mb-2">
            {tr('Order Number or Customer Mobile', 'آرڈر نمبر یا کسٹمر موبائل', 'Order Number ya Mobile Number')}
          </label>
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setFlippedId(null);
                }}
                inputMode="numeric"
                placeholder={tr('e.g. HF-001 / 0300...', 'مثلاً HF-001 یا 0300...', 'Maslan HF-001 / 0300...')}
                className="w-full pl-10 pr-4 py-3 rounded-xl border border-slate-200 bg-[#F7F6F2] focus:bg-white focus:border-[#0B1F3A] focus:outline-hidden focus:ring-2 focus:ring-[#0B1F3A]/15 text-sm font-semibold text-[#0B1F3A]"
              />
            </div>
            <button
              type="button"
              onClick={() => setQuery(query.trim())}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#0B1F3A] hover:bg-[#102B4F] text-white text-sm font-bold shadow-sm border border-[#C89214]/40 cursor-pointer"
            >
              <Search className="w-4 h-4 text-[#E4B334]" />
              {t('track.checkStatus', 'Track Order')}
            </button>
          </div>
          <p className="text-[11px] text-slate-500 mt-2">
            {tr('Use the number printed on the customer order slip.', 'کسٹمر کی پرچی پر لکھا ہوا نمبر یہاں درج کریں۔', 'Customer ki parchi par likha hua number yahan darj karein.')}
          </p>
        </div>
      </div>

      {query.trim() && results.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
            <FileText className="w-5 h-5" />
          </div>
          <h2 className="font-bold text-slate-900 mt-4">{tr('No order found', 'کوئی آرڈر نہیں ملا', 'Koi order nahi mila')}</h2>
          <p className="text-sm text-slate-500 mt-1">
            {tr(
              `No order matches order number “${query.trim()}”. Check the number and try again.`,
              `نمبر “${query.trim()}” سے ملتا جلتا کوئی آرڈر موجود نہیں ہے۔`,
              `Number “${query.trim()}” se milta julta koi order nahi mila.`
            )}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {results.map((order) => {
          const flipped = flippedId === order.id;
          const payment = paymentState(order);
          const isCompleted = order.status === 'Completed';
          return (
            <button
              key={order.id}
              type="button"
              onClick={() => setFlippedId(flipped ? null : order.id)}
              className="text-start w-full h-[390px] focus:outline-hidden"
              style={{ perspective: '1200px' }}
              aria-label={`View order ${order.orderNumber} details`}
            >
              <div
                className="relative w-full h-full transition-transform duration-500"
                style={{
                  transformStyle: 'preserve-3d',
                  transform: flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
                }}
              >
                {/* Front */}
                <div
                  className="absolute inset-0 bg-white rounded-2xl border-2 border-slate-200 shadow-sm p-5 sm:p-6"
                  style={{ backfaceVisibility: 'hidden' }}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider font-bold text-slate-500">{t('orders.orderNumber', 'Order Number')}</p>
                      <p dir="ltr" className="text-3xl font-black font-mono text-[#0B1F3A] mt-1">{formatOrderCode(order.orderNumber || order.id)}</p>
                    </div>
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold border ${isCompleted ? 'bg-emerald-50 text-emerald-900 border-emerald-300' : 'bg-amber-50 text-amber-900 border-amber-300'}`}>
                      {isCompleted ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock3 className="w-3.5 h-3.5" />}
                      {translateOrderStatus(order.status, tr)}
                    </span>
                  </div>

                  <div className="mt-7 p-4 rounded-2xl bg-[#F7F6F2] border border-slate-200/80">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-[#0B1F3A] text-[#E4B334] flex items-center justify-center font-bold">
                        {order.customerName.split(' ').map((x) => x[0]).join('').slice(0, 2).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="font-bold text-[#0B1F3A] truncate">{order.customerName}</p>
                        <p dir="ltr" className="text-xs text-slate-500 font-mono">{order.mobile || '—'}</p>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mt-4">
                    <div className="rounded-xl border border-slate-200 p-3">
                      <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">{t('orders.item', 'Garment')}</p>
                      <p className="text-sm font-bold text-[#0B1F3A] mt-1 truncate">{translateGarmentList(order.garment, tr) || '—'}</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 p-3">
                      <p className="text-[10px] uppercase tracking-wider text-slate-500 font-bold">{t('orders.deliveryDate', 'Delivery')}</p>
                      <p dir="ltr" className="text-sm font-bold text-[#0B1F3A] mt-1">{order.dueDate || '—'}</p>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-center gap-2 text-xs font-bold text-[#0B1F3A]">
                    <RotateCcw className="w-3.5 h-3.5 text-[#B8860B]" /> {tr('Click card to view full order details', 'مکمل تفصیل دیکھنے کے لیے کلک کریں', 'Mukammal tafseel dekhne ke liye click karein')}
                  </div>
                </div>

                {/* Back */}
                <div
                  className="absolute inset-0 bg-[#0B1F3A] text-white rounded-2xl border-2 border-[#C89214]/60 shadow-lg p-5 sm:p-6"
                  style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
                >
                  <div className="flex items-center justify-between gap-3 border-b border-white/15 pb-4">
                    <div>
                      <p className="text-[10px] uppercase tracking-wider text-[#E4B334] font-bold">{tr('Complete Order Details', 'آرڈر کی مکمل تفصیل', 'Order Ki Mukammal Tafseel')}</p>
                      <p dir="ltr" className="text-xl font-black font-mono mt-1">{formatOrderCode(order.orderNumber || order.id)}</p>
                    </div>
                    <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center">
                      <RotateCcw className="w-4 h-4 text-[#E4B334]" />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 mt-4">
                    <div className="rounded-xl bg-white/8 border border-white/10 p-3">
                      <p className="text-[10px] uppercase tracking-wider text-[#E4B334]/80 font-bold">{t('orders.customer', 'Customer')}</p>
                      <p className="text-sm font-bold mt-1 truncate">{order.customerName}</p>
                      <p dir="ltr" className="text-[11px] text-slate-300 mt-0.5 font-mono">{order.mobile || '—'}</p>
                    </div>
                    <div className="rounded-xl bg-white/8 border border-white/10 p-3">
                      <p className="text-[10px] uppercase tracking-wider text-[#E4B334]/80 font-bold">{t('orders.item', 'Garment / Fabric')}</p>
                      <p className="text-sm font-bold mt-1 truncate">{translateGarmentList(order.garment, tr) || '—'}</p>
                      <p className="text-[11px] text-slate-300 mt-0.5 truncate">{order.fabric || '—'}</p>
                    </div>
                    <div className="rounded-xl bg-white/8 border border-white/10 p-3">
                      <p className="text-[10px] uppercase tracking-wider text-[#E4B334]/80 font-bold">{tr('Order Date', 'آرڈر تاریخ', 'Order Date')}</p>
                      <p dir="ltr" className="text-sm font-bold mt-1">{order.date || '—'}</p>
                    </div>
                    <div className="rounded-xl bg-white/8 border border-white/10 p-3">
                      <p className="text-[10px] uppercase tracking-wider text-[#E4B334]/80 font-bold">{t('orders.deliveryDate', 'Delivery Due')}</p>
                      <p dir="ltr" className="text-sm font-bold mt-1">{order.dueDate || '—'}</p>
                    </div>
                  </div>

                  <div className="mt-3 rounded-xl bg-white/8 border border-white/10 p-3">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs text-slate-200 flex items-center gap-1.5"><CreditCard className="w-3.5 h-3.5 text-[#E4B334]" /> {tr('Payment Status', 'ادائیگی کی صورتحال', 'Payment Status')}</span>
                      <span className={`text-xs font-black ${payment.tone === 'emerald' ? 'text-emerald-300' : payment.tone === 'amber' ? 'text-amber-300' : 'text-rose-300'}`}>{payment.label}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3 mt-2 text-xs">
                      <span className="text-slate-300">{t('orders.paid', 'Paid')}: <strong dir="ltr" className="text-white">{money(order.paidAmount)}</strong></span>
                      <span className="text-slate-300">{t('orders.total', 'Total')}: <strong dir="ltr" className="text-white">{money(order.totalAmount)}</strong></span>
                      <span className="text-slate-300">{t('orders.balance', 'Balance')}: <strong dir="ltr" className="text-white">{money(payment.balance)}</strong></span>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                    <div className="rounded-xl bg-white/8 border border-white/10 p-3">
                      <span className="text-[#E4B334]/80">{tr('Priority', 'اہمیت', 'Tarjeeh')}</span>
                      <p className="font-bold mt-1">{translateOrderPriority(order.priority, tr)}</p>
                    </div>
                    <div className="rounded-xl bg-white/8 border border-white/10 p-3">
                      <span className="text-[#E4B334]/80">{t('cust.notes', 'Notes')}</span>
                      <p className="font-bold mt-1 truncate">{order.notes || '—'}</p>
                    </div>
                  </div>

                  <div className="mt-4 text-center text-[11px] text-[#E4B334]/80">{tr('Click again to return to order summary', 'واپس آنے کے لیے دوبارہ کلک کریں', 'Wapas aane ke liye dobara click karein')}</div>
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
