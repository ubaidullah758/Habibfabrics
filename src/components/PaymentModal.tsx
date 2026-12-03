import React, { useEffect, useMemo, useState } from 'react';
import { X, CreditCard, CheckCircle2, Loader2 } from 'lucide-react';
import { Customer, TailoringOrder } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { translatePaymentMethod, translateGarmentList } from '../utils/i18nHelpers';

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
  isOpen, onClose, customers, orders, initialOrderId, onPaymentRecorded,
}) => {
  const { t, tr, isRTL } = useLanguage();
  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [orderId, setOrderId] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<'Cash' | 'EasyPaisa' | 'JazzCash' | 'Bank Transfer'>('Cash');
  const [note, setNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const openOrders = useMemo(() => orders.filter(o => o.totalAmount > o.paidAmount), [orders]);
  const customerOrders = useMemo(() => openOrders.filter(o => {
    if (!selectedCustomerId) return true;
    const customer = customers.find(c => c.id === selectedCustomerId);
    return customer && o.customerName === customer.name && o.mobile === customer.mobile;
  }), [openOrders, customers, selectedCustomerId]);
  const selectedOrder = openOrders.find(o => o.id === orderId);
  const remaining = selectedOrder ? Math.max(0, selectedOrder.totalAmount - selectedOrder.paidAmount) : 0;

  useEffect(() => {
    if (!isOpen) return;
    const first = (initialOrderId && openOrders.find(o => o.id === initialOrderId)) || openOrders[0];
    setOrderId(first?.id || '');
    setSelectedCustomerId(first ? (customers.find(c => c.name === first.customerName && c.mobile === first.mobile)?.id || '') : '');
    setAmount(first ? String(Math.max(0, first.totalAmount - first.paidAmount)) : '');
    setMethod('Cash');
    setNote('');
    setIsSubmitting(false);
  }, [isOpen, openOrders, customers, initialOrderId]);

  useEffect(() => {
    if (!orderId) return;
    const order = openOrders.find(o => o.id === orderId);
    if (!order) return;
    const customer = customers.find(c => c.name === order.customerName && c.mobile === order.mobile);
    setSelectedCustomerId(customer?.id || '');
    setAmount(String(Math.max(0, order.totalAmount - order.paidAmount)));
  }, [orderId, openOrders, customers]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    const numericAmount = Number(amount) || 0;
    if (!selectedOrder || !selectedCustomerId || numericAmount <= 0) return;
    if (numericAmount > remaining) return;
    try {
      setIsSubmitting(true);
      await onPaymentRecorded({ customerId: selectedCustomerId, orderId: selectedOrder.id, amount: numericAmount, method, note });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden my-auto animate-in fade-in zoom-in-95 duration-150">
        <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-[#F7F6F2]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#0B1F3A] text-[#E4B334] border border-[#C89214]/40 flex items-center justify-center font-bold">
              <CreditCard className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-bold text-base text-[#0B1F3A]">{t('dash.recordPayment', 'Record Payment')}</h2>
              <p className="text-[11px] sm:text-xs text-slate-500">
                {tr('Add an advance or receive the remaining balance', 'ایڈوانس یا بقایا رقم وصول کریں', 'Advance ya baqaya raqam wasool karein')}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/50 transition cursor-pointer">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-5 space-y-3.5">
          {openOrders.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-center">
              <CreditCard className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-bold text-slate-800">{tr('No outstanding orders', 'کوئی بقایا آرڈر موجود نہیں', 'Koi baqaya order nahi hai')}</p>
              <p className="text-xs text-slate-500 mt-1">{tr('Create an order with a balance first.', 'پہلے بقایا رقم والا آرڈر بنائیں۔', 'Pehle baqaya raqam wala order banayein.')}</p>
            </div>
          ) : <>
            {!initialOrderId && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">{t('orders.customer', 'Customer')}</label>
              <select value={selectedCustomerId} onChange={e => { setSelectedCustomerId(e.target.value); const first = openOrders.find(o => { const c = customers.find(x => x.id === e.target.value); return c && o.customerName === c.name && o.mobile === c.mobile; }); if (first) setOrderId(first.id); }} className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-[#0B1F3A]/20">
                {customers.filter(c => openOrders.some(o => o.customerName === c.name && o.mobile === c.mobile)).map(c => <option key={c.id} value={c.id}>{c.name} ({c.mobile})</option>)}
              </select>
            </div>
            )}

            {!initialOrderId && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">{tr('Order', 'آرڈر', 'Order')}</label>
              <select value={orderId} onChange={e => setOrderId(e.target.value)} className="w-full px-3.5 py-2.5 bg-white border border-slate-300 rounded-xl text-sm font-semibold text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-[#0B1F3A]/20">
                {customerOrders.map(o => <option key={o.id} value={o.id}>#{String(o.orderNumber ?? '').padStart(3, '0')} · {translateGarmentList(o.garment, tr)} · {t('orders.balance', 'Balance')} Rs. {Math.max(0, o.totalAmount - o.paidAmount).toLocaleString()}</option>)}
              </select>
            </div>
            )}

            {selectedOrder && initialOrderId && (
              <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
                <div><div className="text-[10px] uppercase font-bold text-slate-500">{tr('Order', 'آرڈر', 'Order')}</div><div className="text-xs font-bold text-slate-900">#{String(selectedOrder.orderNumber ?? '').padStart(3, '0')} · {translateGarmentList(selectedOrder.garment, tr)}</div></div>
                <div className="text-right"><div className="text-[10px] uppercase font-bold text-slate-500">{t('orders.balance', 'Remaining')}</div><div dir="ltr" className="text-sm font-bold text-orange-700">Rs. {remaining.toLocaleString()}</div></div>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div><label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">{tr('Payment Amount (PKR)', 'ادائیگی رقم (روپے)', 'Payment Raqam (PKR)')}</label><input type="number" value={amount} onChange={e => setAmount(e.target.value)} min="1" max={remaining} step="1" required className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-sm font-bold text-slate-900 focus:outline-hidden focus:ring-2 focus:ring-[#0B1F3A]/20" /></div>
              <div><label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">{t('orders.balance', 'Remaining')}</label><div dir="ltr" className="px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold text-slate-800">Rs. {remaining.toLocaleString()}</div></div>
            </div>

            <div><label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">{t('payments.method', 'Payment Method')}</label><div className="grid grid-cols-2 gap-2">{(['Cash','EasyPaisa','JazzCash','Bank Transfer'] as const).map(m => <button key={m} type="button" onClick={() => setMethod(m)} className={`py-2 px-2 text-xs font-bold rounded-xl border transition-all cursor-pointer ${method === m ? 'bg-[#FDF9EE] border-[#C89214] text-[#0B1F3A]' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}>{translatePaymentMethod(m, tr)}</button>)}</div></div>

            <div><label className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">{t('payments.remarks', 'Payment Remarks')}</label><input type="text" value={note} onChange={e => setNote(e.target.value)} placeholder={tr('e.g. Advance deposit or final balance', 'مثلاً: ایڈوانس یا بقایا ادائیگی', 'Maslan: advance ya baqaya payment')} className="w-full px-3.5 py-2.5 border border-slate-300 rounded-xl text-xs text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-[#0B1F3A]/20" /></div>
          </>}

          <div className="pt-2 flex items-center justify-end gap-3">
            <button type="button" onClick={onClose} className="px-4 py-2.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer">{t('action.cancel', 'Cancel')}</button>
            {openOrders.length > 0 && (
              <button 
                type="submit" 
                disabled={!selectedOrder || !selectedCustomerId || Number(amount) <= 0 || Number(amount) > remaining || isSubmitting} 
                className="px-5 py-2.5 bg-[#0B1F3A] hover:bg-[#102B4F] disabled:opacity-50 text-white text-xs font-bold rounded-xl border border-[#C89214]/40 shadow-xs flex items-center gap-1.5 cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                    <span>{tr('Recording...', 'محفوظ ہو رہا ہے...', 'Save ho raha hai...')}</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>{t('action.confirm', 'Confirm')} Rs. {Number(amount || 0).toLocaleString()}</span>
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
