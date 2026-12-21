import React, { useMemo, useState } from 'react';
import { ChevronDown, TrendingUp } from 'lucide-react';
import { Customer, PaymentRecord, TailoringOrder } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { formatOrderCode } from '../utils/idGenerators';

interface ReportsViewProps {
  customers: Customer[];
  orders: TailoringOrder[];
  payments: PaymentRecord[];
}

type ReportRange = 'monthly' | 'annual' | 'all';

const currentYear = new Date().getFullYear();
const monthNames = Array.from({ length: 12 }, (_, i) =>
  new Intl.DateTimeFormat('en-PK', { month: 'long' }).format(new Date(2020, i, 1))
);

const URDU_MONTHS: Record<string, number> = {
  جنوری: 0,
  فروری: 1,
  مارچ: 2,
  اپریل: 3,
  مئی: 4,
  جون: 5,
  جولائی: 6,
  اگست: 7,
  ستمبر: 8,
  اکتوبر: 9,
  نومبر: 10,
  دسمبر: 11,
};

const parseDate = (value?: string) => {
  if (!value) return null;
  const raw = String(value).trim();
  if (!raw) return null;

  // ISO YYYY-MM-DD
  const isoMatch = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (isoMatch) {
    const d = new Date(Number(isoMatch[1]), Number(isoMatch[2]) - 1, Number(isoMatch[3]));
    if (!Number.isNaN(d.getTime())) return d;
  }

  // DD/MM/YYYY or DD-MM-YYYY
  const dmyMatch = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmyMatch) {
    const d = new Date(Number(dmyMatch[3]), Number(dmyMatch[2]) - 1, Number(dmyMatch[1]));
    if (!Number.isNaN(d.getTime())) return d;
  }

  // DD Mon YYYY
  const engMatch = raw.match(/^(\d{1,2})[\s/-]+([A-Za-z]{3,9})[\s/-]+(\d{4})$/);
  if (engMatch) {
    const month = new Date(`${engMatch[2]} 1, 2000`).getMonth();
    if (!Number.isNaN(month)) {
      const parsed = new Date(Number(engMatch[3]), month, Number(engMatch[1]));
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
  }

  // Urdu month format e.g. "10 دسمبر 2026"
  for (const [urMonth, mIdx] of Object.entries(URDU_MONTHS)) {
    if (raw.includes(urMonth)) {
      const nums = raw.match(/\d+/g);
      if (nums && nums.length >= 2) {
        const day = Number(nums[0]);
        const year = Number(nums[nums.length - 1]);
        const parsed = new Date(year, mIdx, day);
        if (!Number.isNaN(parsed.getTime())) return parsed;
      }
    }
  }

  const direct = new Date(raw);
  return Number.isNaN(direct.getTime()) ? null : direct;
};

const inPeriod = (value: string | undefined, range: ReportRange, month: number, year: number) => {
  if (range === 'all') return true;
  const d = parseDate(value);
  if (!d) return true; // Keep entries with missing/custom dates visible instead of hiding revenue
  if (range === 'annual') return d.getFullYear() === year;
  return d.getFullYear() === year && d.getMonth() === month;
};

export const ReportsView: React.FC<ReportsViewProps> = ({
  orders,
  payments,
}) => {
  const { t, tr, isRTL } = useLanguage();
  const [range, setRange] = useState<ReportRange>('monthly');
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(currentYear);

  // Sync each order's paid & balance amounts accurately with the payments ledger
  const paymentTotalByOrder = useMemo(() => {
    const map = new Map<string, number>();
    payments.forEach((p) => {
      const amt = Number(p.amount) || 0;
      if (p.orderId) {
        map.set(p.orderId, (map.get(p.orderId) || 0) + amt);
      }
      if (p.orderNumber !== undefined && p.orderNumber !== null) {
        const numKey = `num:${p.orderNumber}`;
        map.set(numKey, (map.get(numKey) || 0) + amt);
      }
    });
    return map;
  }, [payments]);

  const getOrderMetrics = (o: TailoringOrder) => {
    const total = Number(o.totalAmount) || 0;
    const paidFromOrder = Number(o.paidAmount) || 0;
    const paidFromLedger =
      paymentTotalByOrder.get(o.id) ??
      (o.orderNumber !== undefined && o.orderNumber !== null ? paymentTotalByOrder.get(`num:${o.orderNumber}`) : undefined) ??
      0;
    const paid = Math.min(total > 0 ? total : Math.max(paidFromOrder, paidFromLedger), Math.max(paidFromOrder, paidFromLedger));
    const balance = Math.max(0, total - Math.max(paidFromOrder, paidFromLedger));
    return { total, paid, balance };
  };

  const years = useMemo(() => {
    const values = new Set<number>([currentYear]);
    orders.forEach((o) => {
      const d = parseDate(o.date);
      if (d) values.add(d.getFullYear());
    });
    payments.forEach((p) => {
      const d = parseDate(p.date);
      if (d) values.add(d.getFullYear());
    });
    return [...values].sort((a, b) => b - a);
  }, [orders, payments]);

  const filteredOrders = useMemo(
    () => orders.filter((o) => inPeriod(o.date, range, selectedMonth, selectedYear)),
    [orders, range, selectedMonth, selectedYear]
  );

  const filteredPayments = useMemo(
    () => payments.filter((p) => inPeriod(p.date, range, selectedMonth, selectedYear)),
    [payments, range, selectedMonth, selectedYear]
  );

  const totalRevenue = useMemo(() => {
    const ledgerSum = filteredPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
    // Include any order advance paid directly if no payment ledger entry exists for that order
    const unloggedPaid = filteredOrders.reduce((sum, o) => {
      const hasLedger =
        paymentTotalByOrder.has(o.id) ||
        (o.orderNumber !== undefined && o.orderNumber !== null && paymentTotalByOrder.has(`num:${o.orderNumber}`));
      return hasLedger ? sum : sum + (Number(o.paidAmount) || 0);
    }, 0);
    return ledgerSum + unloggedPaid;
  }, [filteredPayments, filteredOrders, paymentTotalByOrder]);

  const totalOrderValue = useMemo(
    () => filteredOrders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0),
    [filteredOrders]
  );

  const balancePending = useMemo(
    () => filteredOrders.reduce((sum, o) => sum + getOrderMetrics(o).balance, 0),
    [filteredOrders, paymentTotalByOrder]
  );

  const completedOrders = useMemo(
    () => filteredOrders.filter((o) => o.status === 'Completed' || (o.status as string) === 'Delivered').length,
    [filteredOrders]
  );

  const activeOrders = filteredOrders.length - completedOrders;

  const ordersWithBalance = useMemo(() => {
    return filteredOrders
      .map((o) => ({ order: o, ...getOrderMetrics(o) }))
      .filter((x) => x.balance > 0)
      .slice(0, 15);
  }, [filteredOrders, paymentTotalByOrder]);

  const monthlyBreakdown = useMemo(() => {
    return Array.from({ length: 12 }, (_, month) => {
      const monthOrders = orders.filter((o) => {
        const d = parseDate(o.date);
        return d && d.getFullYear() === selectedYear && d.getMonth() === month;
      });
      const monthPayments = payments.filter((p) => {
        const d = parseDate(p.date);
        return d && d.getFullYear() === selectedYear && d.getMonth() === month;
      });
      const revenue = monthPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
      const ordersValue = monthOrders.reduce((sum, o) => sum + (Number(o.totalAmount) || 0), 0);
      const balance = monthOrders.reduce((sum, o) => sum + getOrderMetrics(o).balance, 0);
      return {
        month: monthNames[month],
        ordersCount: monthOrders.length,
        ordersValue,
        revenue,
        balance,
      };
    });
  }, [orders, payments, selectedYear, paymentTotalByOrder]);

  const reportTitle =
    range === 'monthly'
      ? `${monthNames[selectedMonth]} ${selectedYear}`
      : range === 'annual'
        ? `${selectedYear} ${tr('Annual Report', 'سالانہ رپورٹ', 'Salana Report')}`
        : tr('All Time Report', 'مجموعی رپورٹ', 'Mukammal Report');

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-4 max-w-6xl mx-auto animate-in fade-in duration-200">
      {/* Clean Header & Period Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <h1 className="text-2xl sm:text-[26px] font-extrabold text-[#0B1F3A] tracking-tight">
          {tr('Reports', 'رپورٹس', 'Reports')}
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-full bg-white border border-slate-200/80 p-1 shadow-[0_2px_8px_rgba(11,31,58,0.03)]">
            {(['monthly', 'annual', 'all'] as ReportRange[]).map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setRange(option)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  range === option
                    ? 'bg-[#0B1F3A] text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {option === 'monthly'
                  ? tr('Monthly', 'ماہانہ', 'Mahana')
                  : option === 'annual'
                    ? tr('Annual', 'سالانہ', 'Salana')
                    : tr('All Time', 'تمام', 'Tamam')}
              </button>
            ))}
          </div>

          {range === 'monthly' && (
            <div className="relative">
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className="appearance-none bg-white border border-slate-200/80 rounded-full px-3.5 pe-8 py-2 text-xs font-bold text-[#0B1F3A] shadow-[0_2px_8px_rgba(11,31,58,0.03)] cursor-pointer focus:outline-none"
              >
                {monthNames.map((month, idx) => (
                  <option key={month} value={idx}>
                    {month}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute end-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          )}

          {range !== 'all' && (
            <div className="relative">
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="appearance-none bg-white border border-slate-200/80 rounded-full px-3.5 pe-8 py-2 text-xs font-bold text-[#0B1F3A] shadow-[0_2px_8px_rgba(11,31,58,0.03)] cursor-pointer focus:outline-none"
              >
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute end-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          )}
        </div>
      </div>

      {/* Main Clean Summary Cards (No Rs., Active & Done Separate — No Slash) */}
      <div className="bg-white rounded-2xl border border-slate-200/75 p-4 sm:p-5 shadow-[0_2px_10px_rgba(11,31,58,0.03)] space-y-4">
        <div className="flex items-center gap-2 text-[#0B1F3A]">
          <TrendingUp className="w-4 h-4 text-[#B8860B]" />
          <h2 className="text-sm sm:text-base font-extrabold text-[#0B1F3A]">{reportTitle}</h2>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <div className="p-3.5 rounded-xl bg-emerald-50/60 border border-emerald-200/60">
            <span className="text-[11px] text-emerald-800/80 font-bold uppercase tracking-wider">
              {tr('Received', 'وصول شدہ', 'Received')}
            </span>
            <div dir="ltr" className="text-xl sm:text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums text-start">
              {totalRevenue.toLocaleString()}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F6F7FA] border border-slate-200/70">
            <span className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">
              {tr('Booked Value', 'کل آرڈرز', 'Booked Value')}
            </span>
            <div dir="ltr" className="text-xl sm:text-2xl font-extrabold text-[#0B1F3A] mt-1 tabular-nums text-start">
              {totalOrderValue.toLocaleString()}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-rose-50/60 border border-rose-200/60">
            <span className="text-[11px] text-rose-700/80 font-bold uppercase tracking-wider">
              {tr('Balance Due', 'باقی رقم', 'Balance Due')}
            </span>
            <div dir="ltr" className="text-xl sm:text-2xl font-extrabold text-rose-600 mt-1 tabular-nums text-start">
              {balancePending.toLocaleString()}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-amber-50/60 border border-amber-200/60">
            <span className="text-[11px] text-amber-800/80 font-bold uppercase tracking-wider">
              {tr('Active Orders', 'زیر التواء', 'Active Orders')}
            </span>
            <div dir="ltr" className="text-xl sm:text-2xl font-extrabold text-amber-700 mt-1 tabular-nums text-start">
              {activeOrders}
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-[#F6F7FA] border border-slate-200/70 col-span-2 sm:col-span-1">
            <span className="text-[11px] text-slate-500 font-bold uppercase tracking-wider">
              {tr('Completed', 'مکمل شدہ', 'Completed')}
            </span>
            <div dir="ltr" className="text-xl sm:text-2xl font-extrabold text-[#0B1F3A] mt-1 tabular-nums text-start">
              {completedOrders}
            </div>
          </div>
        </div>
      </div>

      {/* Clean Pending Balances List (No Rs.) */}
      {ordersWithBalance.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/75 shadow-[0_2px_10px_rgba(11,31,58,0.03)] overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-[#0B1F3A]">
              {tr('Pending Balances', 'بقایا جات', 'Pending Balances')}
            </h2>
            <span dir="ltr" className="text-sm font-extrabold text-rose-600 tabular-nums">
              {balancePending.toLocaleString()}
            </span>
          </div>
          <div className="divide-y divide-slate-100">
            {ordersWithBalance.map(({ order, total, paid, balance }) => (
              <div
                key={order.id}
                className="px-4 sm:px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-[#FAFBFD] transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    dir="ltr"
                    className="px-2.5 py-0.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-bold tabular-nums shrink-0"
                  >
                    {formatOrderCode(order.orderNumber || order.id)}
                  </span>
                  <span className="text-sm font-bold text-[#0B1F3A] truncate">
                    {order.customerName}
                  </span>
                </div>

                <div className="flex items-center gap-3 text-xs tabular-nums shrink-0">
                  <span className="text-slate-500">
                    {tr('Total', 'کل', 'Total')}: <strong className="text-[#0B1F3A]">{total.toLocaleString()}</strong>
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="text-emerald-700">
                    {tr('Paid', 'ادا', 'Paid')}: <strong>{paid.toLocaleString()}</strong>
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="text-rose-600 font-bold">
                    {tr('Due', 'باقی', 'Due')}: <strong>{balance.toLocaleString()}</strong>
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {range === 'annual' && (
        <div className="bg-white rounded-2xl border border-slate-200/75 shadow-[0_2px_10px_rgba(11,31,58,0.03)] overflow-hidden">
          <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100">
            <h2 className="text-sm font-extrabold text-[#0B1F3A]">
              {tr('Monthly Breakdown', 'ماہانہ تفصیل', 'Mahana Tafseel')} ({selectedYear})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs sm:text-sm">
              <thead className="bg-[#FAFBFD] text-slate-500 font-bold border-b border-slate-100 text-[11px] uppercase tracking-wider">
                <tr>
                  <th className="py-2.5 px-4">{t('reports.month', 'Month')}</th>
                  <th className="py-2.5 px-4 text-center">{t('reports.ordersCount', 'Orders')}</th>
                  <th className="py-2.5 px-4 text-end">{tr('Value', 'کل رقم', 'Value')}</th>
                  <th className="py-2.5 px-4 text-end">{tr('Received', 'وصول', 'Received')}</th>
                  <th className="py-2.5 px-4 text-end">{tr('Balance', 'باقی', 'Balance')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {monthlyBreakdown.map((item) => (
                  <tr key={item.month} className="hover:bg-[#FAFBFD] transition-colors">
                    <td className="py-2.5 px-4 font-bold text-[#0B1F3A]">{item.month}</td>
                    <td className="py-2.5 px-4 text-center font-bold text-slate-700 tabular-nums">{item.ordersCount}</td>
                    <td dir="ltr" className="py-2.5 px-4 text-end font-bold text-[#0B1F3A] tabular-nums">{item.ordersValue.toLocaleString()}</td>
                    <td dir="ltr" className="py-2.5 px-4 text-end font-bold text-emerald-700 tabular-nums">{item.revenue.toLocaleString()}</td>
                    <td dir="ltr" className="py-2.5 px-4 text-end font-bold text-rose-600 tabular-nums">{item.balance.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
