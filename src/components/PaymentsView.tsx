import React, { useMemo, useState } from 'react';
import { CreditCard, Plus, Search, Trash2, X } from 'lucide-react';
import { Customer, PaymentRecord, TailoringOrder } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { translatePaymentMethod, translateGarmentList } from '../utils/i18nHelpers';
import { formatOrderCode } from '../utils/idGenerators';

interface PaymentsViewProps {
  customers: Customer[];
  payments: PaymentRecord[];
  orders?: TailoringOrder[];
  onOpenPaymentModal: (orderId?: string) => void;
  onDeletePayment?: (paymentId: string) => void;
}

function matchesSmartQuery(
  rawQuery: string,
  fields: {
    orderNumber?: number | string | null;
    orderId?: string;
    receiptNumber?: number | string | null;
    receiptId?: string;
    name?: string;
    mobile?: string;
    extra?: string;
  }
): boolean {
  const clean = rawQuery.trim().toLowerCase();
  if (!clean) return true;

  const digitsQuery = clean.replace(/[^0-9]/g, '');
  const strippedOrderQuery = clean.replace(/^(hf|dz|pay)-?/i, '').trim();

  const orderCode =
    fields.orderNumber !== undefined && fields.orderNumber !== null && fields.orderNumber !== ''
      ? `hf-${String(fields.orderNumber).padStart(3, '0')}`
      : '';
  const orderDigits =
    fields.orderNumber !== undefined && fields.orderNumber !== null && fields.orderNumber !== ''
      ? String(fields.orderNumber)
      : '';
  const orderPadded = orderDigits ? orderDigits.padStart(3, '0') : '';

  const receiptCode =
    fields.receiptNumber !== undefined && fields.receiptNumber !== null && fields.receiptNumber !== ''
      ? `pay-${String(fields.receiptNumber).padStart(3, '0')}`
      : '';
  const receiptDigits =
    fields.receiptNumber !== undefined && fields.receiptNumber !== null && fields.receiptNumber !== ''
      ? String(fields.receiptNumber)
      : '';
  const receiptPadded = receiptDigits ? receiptDigits.padStart(3, '0') : '';

  const mobileRaw = (fields.mobile || '').toLowerCase();
  const mobileDigits = mobileRaw.replace(/\D/g, '');
  const nameRaw = (fields.name || '').toLowerCase();
  const extraRaw = (fields.extra || '').toLowerCase();

  return (
    nameRaw.includes(clean) ||
    extraRaw.includes(clean) ||
    mobileRaw.includes(clean) ||
    (digitsQuery.length >= 3 && mobileDigits.includes(digitsQuery)) ||
    (orderCode && orderCode.includes(clean)) ||
    (orderPadded && orderPadded.includes(strippedOrderQuery)) ||
    (orderDigits && strippedOrderQuery !== '' && /^\d+$/.test(strippedOrderQuery) && Number(orderDigits) === Number(strippedOrderQuery)) ||
    (receiptCode && receiptCode.includes(clean)) ||
    (receiptPadded && receiptPadded.includes(strippedOrderQuery)) ||
    (fields.orderId && fields.orderId.toLowerCase().includes(clean)) ||
    (fields.receiptId && fields.receiptId.toLowerCase().includes(clean))
  );
}

export const PaymentsView: React.FC<PaymentsViewProps> = ({
  payments,
  orders = [],
  onOpenPaymentModal,
  onDeletePayment,
}) => {
  const [search, setSearch] = useState('');
  const [selectedFilter, setSelectedFilter] = useState<'All' | 'Pending' | 'Paid'>('All');
  const { t, tr, isRTL } = useLanguage();

  const totalCollected = payments.reduce((acc, p) => acc + (Number(p.amount) || 0), 0);

  const unpaidOrders = useMemo(
    () =>
      orders.filter((o) => Number(o.totalAmount || 0) > Number(o.paidAmount || 0)),
    [orders]
  );

  const paidOrders = useMemo(
    () =>
      orders.filter(
        (o) => Number(o.totalAmount || 0) > 0 && Number(o.paidAmount || 0) >= Number(o.totalAmount || 0)
      ),
    [orders]
  );

  const totalPendingBalance = unpaidOrders.reduce(
    (sum, o) => sum + Math.max(0, Number(o.totalAmount || 0) - Number(o.paidAmount || 0)),
    0
  );

  const matchingUnpaidOrders = useMemo(() => {
    if (!search.trim()) return unpaidOrders;
    return unpaidOrders.filter((o) =>
      matchesSmartQuery(search, {
        orderNumber: o.orderNumber,
        orderId: o.id,
        name: o.customerName,
        mobile: o.mobile,
        extra: o.garment,
      })
    );
  }, [unpaidOrders, search]);

  const paidOrderIdSet = useMemo(() => new Set(paidOrders.map((o) => o.id)), [paidOrders]);
  const paidOrderNumSet = useMemo(
    () =>
      new Set(
        paidOrders
          .filter((o) => o.orderNumber !== undefined && o.orderNumber !== null)
          .map((o) => String(o.orderNumber))
      ),
    [paidOrders]
  );

  const filteredPayments = useMemo(
    () =>
      payments.filter((p) => {
        if (selectedFilter === 'Paid') {
          const isLinkedPaidOrder =
            (p.orderId && paidOrderIdSet.has(p.orderId)) ||
            (p.orderNumber !== undefined &&
              p.orderNumber !== null &&
              paidOrderNumSet.has(String(p.orderNumber)));
          if (!isLinkedPaidOrder) return false;
        }
        return matchesSmartQuery(search, {
          orderNumber: p.orderNumber,
          orderId: p.orderId,
          receiptNumber: p.paymentNumber,
          receiptId: p.id,
          name: p.customerName,
          mobile: p.mobile,
          extra: p.note,
        });
      }),
    [payments, search, selectedFilter, paidOrderIdSet, paidOrderNumSet]
  );

  const filterOptions: { id: 'All' | 'Pending' | 'Paid'; label: string; count?: number }[] = [
    { id: 'All', label: t('payments.all', 'All') },
    { id: 'Pending', label: tr('Pending', 'بقایا', 'Pending'), count: unpaidOrders.length },
    { id: 'Paid', label: tr('Paid', 'ادا شدہ', 'Paid'), count: paidOrders.length },
  ];

  const isPendingTab = selectedFilter === 'Pending';
  const hasSearch = search.trim().length > 0;
  const showPendingCard =
    isPendingTab || (hasSearch && selectedFilter === 'All' && matchingUnpaidOrders.length > 0);
  const showTransactionsCard = !isPendingTab;

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-4 max-w-6xl mx-auto animate-in fade-in duration-200">
      {/* Clean Header */}
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl sm:text-[26px] font-extrabold text-[#0B1F3A] tracking-tight">
          {tr('Payments', 'ادائیگیاں', 'Payments')}
        </h1>

        <button
          type="button"
          onClick={() => onOpenPaymentModal()}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#0B1F3A] hover:bg-[#102B4F] text-white text-xs sm:text-sm font-bold shadow-xs transition-all cursor-pointer shrink-0 whitespace-nowrap"
        >
          <Plus className="w-4 h-4 text-[#E4B334] stroke-[2.5]" />
          <span>{tr('Record Payment', 'نئی ادائیگی', 'Record Payment')}</span>
        </button>
      </div>

      {/* 3 Clean Metric Cards (No Rs., No Extra Subtitles) */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/70 shadow-[0_2px_10px_rgba(11,31,58,0.03)]">
          <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400">
            {tr('Collected', 'کل وصول', 'Collected')}
          </span>
          <div dir="ltr" className="text-xl sm:text-[26px] font-extrabold text-[#0B1F3A] tabular-nums mt-1 leading-none text-start">
            {totalCollected.toLocaleString()}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setSelectedFilter('Pending')}
          className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/70 hover:border-rose-200 shadow-[0_2px_10px_rgba(11,31,58,0.03)] text-start transition-colors cursor-pointer"
        >
          <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400">
            {tr('Balance Due', 'باقی رقم', 'Balance Due')}
          </span>
          <div
            dir="ltr"
            className={`text-xl sm:text-[26px] font-extrabold tabular-nums mt-1 leading-none text-start ${
              totalPendingBalance > 0 ? 'text-rose-600' : 'text-emerald-700'
            }`}
          >
            {totalPendingBalance.toLocaleString()}
          </div>
        </button>

        <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/70 shadow-[0_2px_10px_rgba(11,31,58,0.03)]">
          <span className="text-[10px] sm:text-xs font-bold uppercase tracking-wider text-slate-400">
            {tr('Receipts', 'رسیدیں', 'Receipts')}
          </span>
          <div dir="ltr" className="text-xl sm:text-[26px] font-extrabold text-[#B8860B] tabular-nums mt-1 leading-none text-start">
            {payments.length}
          </div>
        </div>
      </div>

      {/* Smart Search Bar + Method Filter Pills */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tr(
              'Search order # (e.g. 002), name, mobile, or receipt...',
              'آرڈر نمبر (مثلاً 002)، نام یا موبائل لکھیں...',
              'Order # (maslan 002), naam, ya mobile likhein...'
            )}
            className="w-full ps-10 pe-9 py-2.5 bg-white border border-slate-200/80 focus:border-[#0B1F3A]/40 rounded-full text-sm font-medium text-[#0B1F3A] placeholder:text-slate-400 shadow-[0_2px_8px_rgba(11,31,58,0.03)] focus:outline-hidden focus:ring-2 focus:ring-[#0B1F3A]/10"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute end-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0B1F3A] cursor-pointer"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {filterOptions.map((m) => {
            const isActive = selectedFilter === m.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedFilter(m.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors shrink-0 cursor-pointer inline-flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-[#0B1F3A] text-white'
                    : 'bg-white border border-slate-200/80 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span>{m.label}</span>
                {typeof m.count === 'number' && m.count > 0 && (
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] tabular-nums ${
                      isActive
                        ? 'bg-[#E4B334] text-[#0B1F3A] font-extrabold'
                        : m.id === 'Pending'
                          ? 'bg-rose-50 text-rose-600 font-bold'
                          : 'bg-emerald-50 text-emerald-700 font-bold'
                    }`}
                  >
                    {m.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Pending Orders (Shown when clicking Pending tab OR when searching matches unpaid orders) */}
      {showPendingCard && (
        <div className="bg-white rounded-2xl border border-slate-200/75 shadow-[0_2px_10px_rgba(11,31,58,0.03)] overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-extrabold text-sm text-[#0B1F3A]">
              {tr('Pending Payments', 'بقایا ادائیگیاں', 'Pending Payments')} ({matchingUnpaidOrders.length})
            </h2>
          </div>

          {matchingUnpaidOrders.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {matchingUnpaidOrders.map((ord) => {
                const total = Number(ord.totalAmount || 0);
                const paid = Number(ord.paidAmount || 0);
                const balance = Math.max(0, total - paid);
                const code = formatOrderCode(ord.orderNumber || ord.id);
                return (
                  <div
                    key={ord.id}
                    className="px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 hover:bg-[#FAFBFD] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        dir="ltr"
                        className="px-2.5 py-1 rounded-lg bg-[#0B1F3A] text-white text-xs font-bold tabular-nums shrink-0 whitespace-nowrap"
                      >
                        {code}
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-[#0B1F3A] truncate">
                          {ord.customerName}
                          <span className="text-xs font-medium text-slate-400 ms-2">
                            {translateGarmentList(ord.garment || 'Shalwar Kameez', tr)}
                          </span>
                        </div>
                        <div dir="ltr" className="text-[11px] text-slate-400 tabular-nums text-start">
                          {ord.mobile || '—'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <div className="flex items-center gap-2 text-xs tabular-nums whitespace-nowrap">
                        <span className="text-slate-500">
                          {tr('Total', 'کل', 'Total')}: <strong className="text-[#0B1F3A]">{total.toLocaleString()}</strong>
                        </span>
                        <span className="text-slate-300">·</span>
                        <span className="text-emerald-700">
                          {tr('Paid', 'ادا', 'Paid')}: <strong>{paid.toLocaleString()}</strong>
                        </span>
                        <span className="text-slate-300">·</span>
                        <span className="text-rose-600 font-bold">
                          {tr('Due', 'بقایا', 'Due')}: <strong>{balance.toLocaleString()}</strong>
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenPaymentModal(ord.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0B1F3A] hover:bg-[#102B4F] text-white text-xs font-bold cursor-pointer transition-colors whitespace-nowrap"
                      >
                        <CreditCard className="w-3.5 h-3.5 text-[#E4B334]" />
                        <span>{tr('Pay', 'ادائیگی', 'Pay')}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="py-10 text-center text-sm text-slate-400 font-medium">
              {tr('No pending payments.', 'کوئی بقایا ادائیگی نہیں ہے۔', 'Koi pending payment nahi hai.')}
            </div>
          )}
        </div>
      )}

      {/* Clean Payment Transactions (Shown on All & method tabs) */}
      {showTransactionsCard && <div className="bg-white rounded-2xl border border-slate-200/75 shadow-[0_2px_10px_rgba(11,31,58,0.03)] overflow-hidden">
        <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-extrabold text-sm text-[#0B1F3A]">
            {tr('Transactions', 'وصول شدہ ادائیگیاں', 'Transactions')} ({filteredPayments.length})
          </h2>
        </div>

        {filteredPayments.length > 0 ? (
          <div className="divide-y divide-slate-100">
            {filteredPayments.map((p) => {
              const receiptCode = p.paymentNumber
                ? `PAY-${String(p.paymentNumber).padStart(3, '0')}`
                : '—';
              const orderCode = p.orderNumber
                ? `HF-${String(p.orderNumber).padStart(3, '0')}`
                : '';
              return (
                <div
                  key={p.id}
                  className="px-4 sm:px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#FAFBFD] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      dir="ltr"
                      className="px-2 py-0.5 rounded-lg bg-[#F4F5F7] text-[#0B1F3A] text-xs font-bold tabular-nums shrink-0 whitespace-nowrap"
                    >
                      {receiptCode}
                    </span>
                    {orderCode && (
                      <span
                        dir="ltr"
                        className="px-2 py-0.5 rounded-lg bg-[#FDF3DC] text-[#0B1F3A] text-xs font-bold tabular-nums shrink-0 whitespace-nowrap"
                      >
                        {orderCode}
                      </span>
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-[#0B1F3A] truncate">
                        {p.customerName}
                      </div>
                      <div dir="ltr" className="text-[11px] text-slate-400 tabular-nums text-start truncate">
                        {p.mobile || '—'} · {p.date}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F4F5F7] text-[#0B1F3A] text-[11px] font-semibold whitespace-nowrap">
                      {translatePaymentMethod(p.method, tr)}
                    </span>
                    <span
                      dir="ltr"
                      className="text-base sm:text-lg font-extrabold text-[#0B1F3A] tabular-nums min-w-[60px] text-end"
                    >
                      {Number(p.amount || 0).toLocaleString()}
                    </span>
                    {onDeletePayment && (
                      <button
                        type="button"
                        onClick={() => {
                          const msg = tr(
                            `Delete payment of ${Number(p.amount || 0).toLocaleString()} (${p.customerName})?`,
                            `کیا آپ ${Number(p.amount || 0).toLocaleString()} (${p.customerName}) کی ادائیگی حذف کرنا چاہتے ہیں؟`,
                            `Kya aap ${Number(p.amount || 0).toLocaleString()} (${p.customerName}) ki payment delete karna chahte hain?`
                          );
                          if (window.confirm(msg)) onDeletePayment(p.id);
                        }}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        title={tr('Delete Payment', 'ادائیگی حذف کریں', 'Payment Delete Karein')}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-10 text-center text-sm text-slate-400 font-medium">
            {t('payments.noPayments', 'No payment records found.')}
          </div>
        )}
      </div>}
    </div>
  );
};
