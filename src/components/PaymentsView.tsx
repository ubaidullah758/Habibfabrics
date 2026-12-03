import React, { useState } from 'react';
import { CreditCard, Plus, Search, CheckCircle2, Clock, FileText, ArrowUpRight, DollarSign, Trash2 } from 'lucide-react';
import { Customer, PaymentRecord } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { translatePaymentMethod } from '../utils/i18nHelpers';

interface PaymentsViewProps {
  customers: Customer[];
  payments: PaymentRecord[];
  onOpenPaymentModal: () => void;
  onDeletePayment?: (paymentId: string) => void;
}

export const PaymentsView: React.FC<PaymentsViewProps> = ({
  customers,
  payments,
  onOpenPaymentModal,
  onDeletePayment,
}) => {
  const [search, setSearch] = useState('');
  const [selectedMethod, setSelectedMethod] = useState<string>('All');
  const { t, tr, isRTL } = useLanguage();

  const totalCollected = payments.reduce((acc, p) => acc + (p.amount || 0), 0);

  const filteredPayments = payments.filter((p) => {
    const matchesMethod = selectedMethod === 'All' || p.method.toLowerCase().includes(selectedMethod.toLowerCase());
    const matchesSearch = 
      p.customerName.toLowerCase().includes(search.toLowerCase()) ||
      p.orderId.toLowerCase().includes(search.toLowerCase()) ||
      p.id.toLowerCase().includes(search.toLowerCase()) ||
      (p.mobile && p.mobile.includes(search)) ||
      (p.note && p.note.toLowerCase().includes(search.toLowerCase()));
    return matchesMethod && matchesSearch;
  });

  const methodOptions = [
    { id: 'All', label: t('payments.all', 'All') },
    { id: 'Cash', label: t('payments.cash', 'Cash') },
    { id: 'EasyPaisa', label: t('payments.easyPaisa', 'EasyPaisa') },
    { id: 'JazzCash', label: t('payments.jazzCash', 'JazzCash') },
    { id: 'Bank Transfer', label: t('payments.bank', 'Bank Transfer') },
  ];

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-6 animate-in fade-in duration-200">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#0B1F3A] tracking-tight font-sans">{t('payments.title', 'Payments & Billing')}</h1>
          <p className="text-sm text-slate-500 font-medium mt-0.5">
            {t('payments.subtitle', 'Track customer advance deposits, invoice balances, and cash-in-hand.')}
          </p>
        </div>

        <button
          onClick={onOpenPaymentModal}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B1F3A] hover:bg-[#102B4F] text-white text-xs font-bold shadow-sm border border-[#C89214]/40 transition-all cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4 text-[#E4B334]" />
          <span>{t('payments.recordNew', 'Record New Payment')}</span>
        </button>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/70 shadow-[0_2px_10px_rgba(11,31,58,0.03)]">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">{t('payments.totalCollected', 'Total Collected')}</span>
          <div className="text-2xl font-extrabold text-[#0B1F3A] tabular-nums mt-1.5">
            Rs. {totalCollected.toLocaleString()}
          </div>
          <p className="text-xs text-[#B8860B] font-semibold mt-1">{payments.length} {t('payments.transactionsLogged', 'transactions logged')}</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/70 shadow-[0_2px_10px_rgba(11,31,58,0.03)]">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">{t('payments.avgTransaction', 'Average Transaction')}</span>
          <div className="text-2xl font-extrabold text-[#0B1F3A] tabular-nums mt-1.5">
            Rs. {payments.length > 0 ? Math.round(totalCollected / payments.length).toLocaleString() : '0'}
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1">{t('payments.perRecordedDeposit', 'Per recorded deposit')}</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/70 shadow-[0_2px_10px_rgba(11,31,58,0.03)]">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-500">{t('payments.verifiedReceipts', 'Verified Receipts')}</span>
          <div className="text-2xl font-extrabold text-[#B8860B] tabular-nums mt-1.5">
            {payments.length}
          </div>
          <p className="text-xs text-slate-500 font-medium mt-1">{t('payments.digitalAudit', '100% digital audit trail')}</p>
        </div>
      </div>

      {/* Filters and Search */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/70 shadow-[0_2px_10px_rgba(11,31,58,0.03)] flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="relative flex-1 w-full">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('payments.searchPlaceholder', 'Search payments by receipt #, customer, mobile, or order ref...')}
            className="w-full pl-10 pr-4 py-2.5 bg-[#F7F6F2] focus:bg-white border border-slate-200 focus:border-[#0B1F3A] rounded-xl text-sm font-semibold text-[#0B1F3A] placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#0B1F3A]/15"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
          {methodOptions.map((m) => (
            <button
              key={m.id}
              onClick={() => setSelectedMethod(m.id)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                selectedMethod === m.id
                  ? 'bg-[#0B1F3A] text-white shadow-2xs'
                  : 'bg-[#F6F5F0] text-slate-700 hover:bg-[#EFECE3]'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Transactions Table */}
      <div className="bg-white rounded-2xl border border-slate-200/70 shadow-[0_2px_10px_rgba(11,31,58,0.03)] overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="font-bold text-sm text-[#0B1F3A]">{tr('Payment Transactions', 'ادائیگیوں کی فہرست', 'Payments Ki Fehrist')} ({filteredPayments.length})</h2>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs">
            <thead className="bg-[#F7F6F2] border-b border-slate-200/80 text-slate-600 font-bold uppercase tracking-wider">
              <tr>
                <th className="py-3 px-4">{t('payments.receiptNo', 'Receipt #')}</th>
                <th className="py-3 px-4">{t('payments.orderRef', 'Order Ref')}</th>
                <th className="py-3 px-4">{t('payments.customer', 'Customer')}</th>
                <th className="py-3 px-4">{t('payments.dateTime', 'Date & Time')}</th>
                <th className="py-3 px-4">{t('payments.method', 'Method')}</th>
                <th className="py-3 px-4 text-right">{t('payments.amountPaid', 'Amount Paid')}</th>
                <th className="py-3 px-4">{t('payments.remarks', 'Remarks')}</th>
                {onDeletePayment && <th className="py-3 px-4 text-right">{t('payments.action', 'Action')}</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredPayments.length > 0 ? (
                filteredPayments.map((p) => (
                  <tr key={p.id} className="hover:bg-[#FAF9F5] transition-colors">
                    <td dir="ltr" className="py-3.5 px-4 font-mono font-bold text-[#0B1F3A]">{p.paymentNumber ? `PAY-${String(p.paymentNumber).padStart(3, '0')}` : '—'}</td>
                    <td dir="ltr" className="py-3.5 px-4 font-mono text-[#B8860B] font-bold">{p.orderNumber ? `HF-${String(p.orderNumber).padStart(3, '0')}` : '—'}</td>
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-[#0B1F3A]">{p.customerName}</div>
                      <div dir="ltr" className="text-[11px] font-mono text-slate-500">{p.mobile}</div>
                    </td>
                    <td dir="ltr" className="py-3.5 px-4 text-slate-600 font-medium">{p.date}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-md bg-[#F6F5F0] text-[#0B1F3A] font-bold text-[11px] border border-slate-200/80">
                        {translatePaymentMethod(p.method, tr)}
                      </span>
                    </td>
                    <td dir="ltr" className="py-3.5 px-4 text-right font-mono font-bold text-[#0B1F3A] text-sm">
                      Rs. {p.amount.toLocaleString()}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate">{p.note || '-'}</td>
                    {onDeletePayment && (
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => onDeletePayment(p.id)}
                          className="p-1 rounded-md text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          title={tr('Void / Delete Payment', 'ادائیگی حذف کریں', 'Payment Delete Karein')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500 font-medium">
                    {t('payments.noPayments', 'No payment records found.')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
