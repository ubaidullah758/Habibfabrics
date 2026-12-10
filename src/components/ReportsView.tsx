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
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-5 animate-in fade-in duration-200">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-[#0B1F3A] font-sans">
            {t('reports.title', 'Business Reports & Analytics')}
          </h1>
          <p className="text-sm text-slate-500">
            {t('reports.subtitle', 'View your workshop performance by month, year, or all time.')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1 shadow-2xs">
            {(['monthly', 'annual', 'all'] as ReportRange[]).map((option) => (
              <button
                key={option}
                onClick={() => setRange(option)}
                className={`px-3 py-2 rounded-lg text-xs font-bold transition-all active:scale-95 cursor-pointer ${
                  range === option
                    ? 'bg-[#0B1F3A] text-white shadow-sm'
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
                className="appearance-none bg-white border border-slate-200 rounded-xl px-4 py-2.5 pr-8 text-xs font-bold text-slate-700 shadow-2xs hover:border-slate-300 transition-all cursor-pointer focus:outline-none"
              >
                {monthNames.map((month, idx) => (
                  <option key={month} value={idx}>
                    {month}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          )}

          {range !== 'all' && (
            <div className="relative">
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className="appearance-none bg-white border border-slate-200 rounded-xl px-4 py-2.5 pr-8 text-xs font-bold text-slate-700 shadow-2xs hover:border-slate-300 transition-all cursor-pointer focus:outline-none"
              >
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          )}
        </div>
      </div>

      {/* Main Financial Summary */}
      <div className="bg-white rounded-2xl border border-slate-200/70 p-5 shadow-[0_2px_10px_rgba(11,31,58,0.03)]">
        <div className="flex items-center gap-2 mb-4 text-[#0B1F3A]">
          <TrendingUp className="w-5 h-5 text-[#B8860B]" />
          <h2 className="text-sm sm:text-base font-bold text-[#0B1F3A] font-sans">{reportTitle}</h2>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200/70">
            <span className="text-xs text-slate-600 font-semibold">
              {t('reports.revenueReceived', 'Revenue Received')}
            </span>
            <div className="text-lg sm:text-2xl font-bold text-emerald-700 mt-1 font-mono">
              Rs. {totalRevenue.toLocaleString()}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
            <span className="text-xs text-slate-600 font-semibold">
              {t('reports.ordersValue', 'Booked Orders Value')}
            </span>
            <div className="text-lg sm:text-2xl font-bold text-[#0B1F3A] mt-1 font-mono">
              Rs. {totalOrderValue.toLocaleString()}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-rose-50/60 border border-rose-200/70">
            <span className="text-xs text-slate-600 font-semibold">
              {t('reports.pendingBalances', 'Pending Customer Balances')}
            </span>
            <div className="text-lg sm:text-2xl font-bold text-rose-600 mt-1 font-mono">
              Rs. {balancePending.toLocaleString()}
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
            <span className="text-xs text-slate-600 font-semibold">
              {t('reports.ordersBreakdown', 'Orders (Active / Done)')}
            </span>
            <div className="text-lg sm:text-2xl font-bold text-[#0B1F3A] mt-1 font-mono">
              {activeOrders} / {completedOrders}
            </div>
          </div>
        </div>
      </div>

      {/* Simple & Clean Pending Customer Balances List */}
      {ordersWithBalance.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200/70 shadow-2xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#0B1F3A] font-sans">
              {tr('Pending Balances (Hisab)', 'بقایا جات کی تفصیل (حساب)', 'Baqaya Jaat ki Tafseel')}
            </h2>
            <span className="text-xs font-bold text-rose-600 font-mono">
              Rs. {balancePending.toLocaleString()}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4 text-start">{tr('Order', 'آرڈر نمبر', 'Order')}</th>
                  <th className="py-2.5 px-4 text-start">{tr('Customer', 'کسٹمر', 'Customer')}</th>
                  <th className="py-2.5 px-4 text-end">{tr('Total', 'کل رقم', 'Kul')}</th>
                  <th className="py-2.5 px-4 text-end">{tr('Received', 'وصول', 'Wasool')}</th>
                  <th className="py-2.5 px-4 text-end">{tr('Balance', 'باقی', 'Baqi')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ordersWithBalance.map(({ order, total, paid, balance }) => (
                  <tr key={order.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-mono font-bold text-[#0B1F3A]">
                      {formatOrderCode(order.orderNumber || order.id)}
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-slate-800">{order.customerName}</td>
                    <td className="py-2.5 px-4 text-end font-mono text-slate-700">Rs. {total.toLocaleString()}</td>
                    <td className="py-2.5 px-4 text-end font-mono text-emerald-700">Rs. {paid.toLocaleString()}</td>
                    <td className="py-2.5 px-4 text-end font-mono font-bold text-rose-600">Rs. {balance.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {range === 'annual' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-200">
            <h2 className="text-sm sm:text-base font-bold text-[#0B1F3A] font-sans">
              {tr('Monthly Breakdown', 'ماہانہ تفصیل', 'Mahana Tafseel')} ({selectedYear})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider text-xs">
                <tr>
                  <th className="py-3 px-4">{t('reports.month', 'Month')}</th>
                  <th className="py-3 px-4 text-center">{t('reports.ordersCount', 'Orders')}</th>
                  <th className="py-3 px-4 text-end">{t('reports.ordersValue', 'Order Value')}</th>
                  <th className="py-3 px-4 text-end">{t('reports.collectedRevenue', 'Received')}</th>
                  <th className="py-3 px-4 text-end">{tr('Balance', 'باقی', 'Baqi')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {monthlyBreakdown.map((item) => (
                  <tr key={item.month} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-900">{item.month}</td>
                    <td className="py-3 px-4 text-center font-mono font-bold text-slate-700">{item.ordersCount}</td>
                    <td className="py-3 px-4 text-end font-mono font-bold text-slate-700">Rs. {item.ordersValue.toLocaleString()}</td>
                    <td className="py-3 px-4 text-end font-mono font-bold text-emerald-700">Rs. {item.revenue.toLocaleString()}</td>
                    <td className="py-3 px-4 text-end font-mono font-bold text-rose-600">Rs. {item.balance.toLocaleString()}</td>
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
