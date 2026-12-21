import React, { useEffect, useMemo, useState } from 'react';
import { X, CreditCard, CheckCircle2, Loader2, Search } from 'lucide-react';
import { Customer, TailoringOrder } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { translatePaymentMethod, translateGarmentList } from '../utils/i18nHelpers';
import { formatOrderCode } from '../utils/idGenerators';

interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  customers: Customer[];
  orders: TailoringOrder[];
  initialOrderId?: string | null;
  onPaymentRecorded: (details: {
    customerId: string;
    orderId: string;
    amount: number;
    method: 'Cash' | 'EasyPaisa' | 'JazzCash' | 'Bank Transfer';
    note: string;
  }) => Promise<void> | void;
}

export const PaymentModal: React.FC<PaymentModalProps> = ({
  isOpen,
  onClose,
  customers,
  orders,
  initialOrderId,
  onPaymentRecorded,
}) => {
  const { t, tr, isRTL } = useLanguage();
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [orderId, setOrderId] = useState('');
  const [orderSearch, setOrderSearch] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<'Cash' | 'EasyPaisa' | 'JazzCash' | 'Bank Transfer'>('Cash');
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const openOrders = useMemo(
    () => orders.filter((o) => Number(o.totalAmount || 0) > Number(o.paidAmount || 0)),
    [orders]
  );

  const filteredOpenOrders = useMemo(() => {
    const clean = orderSearch.trim().toLowerCase();
    if (!clean) return openOrders;
    const stripped = clean.replace(/^(hf|dz)-?/i, '').trim();
    const digits = clean.replace(/\D/g, '');
    return openOrders.filter((o) => {
      const code = formatOrderCode(o.orderNumber || o.id).toLowerCase();
      const numStr = o.orderNumber !== undefined && o.orderNumber !== null ? String(o.orderNumber) : '';
      const padded = numStr ? numStr.padStart(3, '0') : '';
      const mobDigits = (o.mobile || '').replace(/\D/g, '');
      return (
        o.customerName.toLowerCase().includes(clean) ||
        (o.mobile || '').toLowerCase().includes(clean) ||
        (digits.length >= 3 && mobDigits.includes(digits)) ||
        code.includes(clean) ||
        (padded && padded.includes(stripped)) ||
        (numStr && stripped !== '' && /^\d+$/.test(stripped) && Number(numStr) === Number(stripped))
      );
    });
  }, [openOrders, orderSearch]);

  const selectedOrder = openOrders.find((o) => o.id === orderId);
  const remaining = selectedOrder
    ? Math.max(0, Number(selectedOrder.totalAmount || 0) - Number(selectedOrder.paidAmount || 0))
    : 0;

  const findCustomerForOrder = (ord?: TailoringOrder) => {
    if (!ord) return '';
    const match =
      customers.find((c) => ord.customerId && c.id === ord.customerId) ||
      customers.find((c) => c.name === ord.customerName && c.mobile === ord.mobile) ||
      customers.find((c) => c.name.toLowerCase().trim() === ord.customerName.toLowerCase().trim());
    return match?.id || '';
  };

  useEffect(() => {
    if (!isOpen) return;
    const first = (initialOrderId && openOrders.find((o) => o.id === initialOrderId)) || openOrders[0];
    setOrderId(first?.id || '');
    setSelectedCustomerId(findCustomerForOrder(first));
    setAmount(first ? String(Math.max(0, Number(first.totalAmount || 0) - Number(first.paidAmount || 0))) : '');
    setOrderSearch('');
    setMethod('Cash');
    setNote('');
    setIsSubmitting(false);
  }, [isOpen, openOrders, customers, initialOrderId]);

  useEffect(() => {
    if (!orderId) return;
    const order = openOrders.find((o) => o.id === orderId);
    if (!order) return;
    setSelectedCustomerId(findCustomerForOrder(order));
    setAmount(String(Math.max(0, Number(order.totalAmount || 0) - Number(order.paidAmount || 0))));
  }, [orderId, openOrders, customers]);

  useEffect(() => {
    if (!isOpen || initialOrderId || !orderSearch.trim()) return;
    if (filteredOpenOrders.length > 0 && !filteredOpenOrders.some((o) => o.id === orderId)) {
      setOrderId(filteredOpenOrders[0].id);
    }
  }, [isOpen, initialOrderId, orderSearch, filteredOpenOrders, orderId]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const numericAmount = Number(amount) || 0;
    if (!selectedOrder || !selectedCustomerId || numericAmount <= 0) return;
    if (numericAmount > remaining) return;
    try {
      setIsSubmitting(true);
      await onPaymentRecorded({
        customerId: selectedCustomerId,
        orderId: selectedOrder.id,
        amount: numericAmount,
        method,
        note,
      });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      dir={isRTL ? 'rtl' : 'ltr'}
      onClick={onClose}
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0B1F3A]/55 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-t-3xl sm:rounded-3xl max-w-md w-full shadow-2xl border border-slate-200/80 overflow-hidden max-h-[92dvh] overflow-y-auto animate-in fade-in zoom-in-95 duration-150"
      >
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0B1F3A] text-[#E4B334] flex items-center justify-center">
              <CreditCard className="w-4 h-4" />
            </div>
            <h2 className="font-extrabold text-base text-[#0B1F3A]">
              {tr('Record Payment', 'ادائیگی وصول کریں', 'Record Payment')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full text-slate-400 hover:text-[#0B1F3A] hover:bg-slate-100 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-3.5">
          {openOrders.length === 0 ? (
            <div className="rounded-2xl bg-[#F6F7FA] p-6 text-center">
              <CreditCard className="w-7 h-7 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-bold text-[#0B1F3A]">
                {tr('No pending orders', 'کوئی بقایا آرڈر موجود نہیں', 'Koi baqaya order nahi hai')}
              </p>
            </div>
          ) : (
            <>
              {/* Quick Order Search when not preselected */}
              {!initialOrderId && (
                <div className="space-y-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      placeholder={tr(
                        'Search order # (002), name, or mobile...',
                        'آرڈر نمبر (002)، نام یا موبائل...',
                        'Order # (002), naam, ya mobile...'
                      )}
                      className="w-full ps-9 pe-3 py-2 bg-[#F6F7FA] focus:bg-white border border-slate-200 focus:border-[#0B1F3A] rounded-xl text-xs font-medium text-[#0B1F3A] outline-hidden"
                    />
                  </div>
                  <select
                    value={orderId}
                    onChange={(e) => setOrderId(e.target.value)}
                    className="w-full px-3 py-2.5 bg-white border border-slate-200 focus:border-[#0B1F3A] rounded-xl text-xs sm:text-sm font-bold text-[#0B1F3A] outline-hidden"
                  >
                    {filteredOpenOrders.length > 0 ? (
                      filteredOpenOrders.map((o) => {
                        const bal = Math.max(0, Number(o.totalAmount || 0) - Number(o.paidAmount || 0));
                        return (
                          <option key={o.id} value={o.id}>
                            {formatOrderCode(o.orderNumber || o.id)} · {o.customerName} ({o.mobile}) · {tr('Due', 'بقایا', 'Due')}: {bal.toLocaleString()}
                          </option>
                        );
                      })
                    ) : (
                      <option value="">{tr('No matching unpaid order', 'کوئی بقایا آرڈر نہیں ملا', 'Koi matching order nahi mila')}</option>
                    )}
                  </select>
                </div>
              )}

              {/* Selected Order Summary */}
              {selectedOrder && (
                <div className="flex items-center justify-between rounded-xl bg-[#F6F7FA] px-3.5 py-2.5">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#0B1F3A] truncate">
                      {formatOrderCode(selectedOrder.orderNumber || selectedOrder.id)} · {selectedOrder.customerName}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {translateGarmentList(selectedOrder.garment, tr)}
                    </div>
                  </div>
                  <div className="text-end shrink-0 ms-2">
                    <div className="text-[10px] font-bold uppercase text-slate-400">
                      {tr('Balance', 'بقایا', 'Balance')}
                    </div>
                    <div dir="ltr" className="text-base font-extrabold text-rose-600 tabular-nums">
                      {remaining.toLocaleString()}
                    </div>
                  </div>
                </div>
              )}

              {/* Amount */}
              <div>
                <label className="block text-xs font-bold text-[#0B1F3A] mb-1">
                  {tr('Amount', 'ادائیگی رقم', 'Amount')}
                </label>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  min="1"
                  max={remaining}
                  step="1"
                  required
                  className="w-full px-3.5 py-2.5 bg-[#F6F7FA] focus:bg-white border border-slate-200 focus:border-[#0B1F3A] rounded-xl text-base font-extrabold text-[#0B1F3A] tabular-nums outline-hidden"
                />
              </div>

              {/* Payment Method */}
              <div>
                <label className="block text-xs font-bold text-[#0B1F3A] mb-1">
                  {t('payments.method', 'Payment Method')}
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['Cash', 'EasyPaisa', 'JazzCash', 'Bank Transfer'] as const).map((m) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setMethod(m)}
                      className={`py-2 px-2 text-xs font-bold rounded-xl border transition-all cursor-pointer ${
                        method === m
                          ? 'bg-[#0B1F3A] border-[#0B1F3A] text-white'
                          : 'bg-[#F6F7FA] border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {translatePaymentMethod(m, tr)}
                    </button>
                  ))}
                </div>
              </div>

              {/* Optional Note */}
              <input
                type="text"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={tr('Note (optional)', 'نوٹ (اختیاری)', 'Note (optional)')}
                className="w-full px-3.5 py-2 bg-[#F6F7FA] focus:bg-white border border-slate-200 focus:border-[#0B1F3A] rounded-xl text-xs text-[#0B1F3A] outline-hidden"
              />
            </>
          )}

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-bold text-slate-600 border border-slate-200 hover:bg-slate-50 rounded-xl cursor-pointer"
            >
              {t('action.cancel', 'Cancel')}
            </button>
            {openOrders.length > 0 && (
              <button
                type="submit"
                disabled={
                  !selectedOrder ||
                  !selectedCustomerId ||
                  Number(amount) <= 0 ||
                  Number(amount) > remaining ||
                  isSubmitting
                }
                className="px-4 py-2 bg-[#0B1F3A] hover:bg-[#102B4F] disabled:opacity-40 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E4B334]" />
                    <span>{tr('Saving...', 'محفوظ ہو رہا ہے...', 'Save ho raha hai...')}</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#E4B334]" />
                    <span>
                      {tr('Confirm', 'کنفرم', 'Confirm')} {Number(amount || 0).toLocaleString()}
                    </span>
                  </>
                )}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
