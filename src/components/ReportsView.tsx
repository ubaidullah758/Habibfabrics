import React, { useMemo, useState } from 'react';
import { CalendarDays, ChevronDown, TrendingUp } from 'lucide-react';
import { Customer, PaymentRecord, TailoringOrder, ExpenseRecord, InventoryItem, POSSaleRecord } from '../types';
import { useLanguage } from '../context/LanguageContext';

interface ReportsViewProps {
  customers: Customer[];
  orders: TailoringOrder[];
  payments: PaymentRecord[];
  expenses?: ExpenseRecord[];
  inventory?: InventoryItem[];
  posSales?: POSSaleRecord[];
  onOpenPreviousRecords?: () => void;
  onOpenExpenses?: () => void;
}

type ReportRange = 'monthly' | 'annual' | 'all';

const currentYear = new Date().getFullYear();
const monthNames = Array.from({ length: 12 }, (_, i) =>
  new Intl.DateTimeFormat('en-PK', { month: 'long' }).format(new Date(2020, i, 1))
);

const parseDate = (value?: string) => {
  if (!value) return null;
  const raw = String(value).trim();
  if (!raw) return null;

  const direct = new Date(raw);
  if (!Number.isNaN(direct.getTime())) return direct;

  const match = raw.match(/^(\d{1,2})[\s/-]+([A-Za-z]{3,9})[\s/-]+(\d{4})$/);
  if (match) {
    const month = new Date(`${match[2]} 1, 2000`).getMonth();
    if (!Number.isNaN(month)) {
      const parsed = new Date(Number(match[3]), month, Number(match[1]));
      if (!Number.isNaN(parsed.getTime())) return parsed;
    }
  }

  const isoLike = new Date(`${raw}T00:00:00`);
  return Number.isNaN(isoLike.getTime()) ? null : isoLike;
};

const inPeriod = (value: string | undefined, range: ReportRange, month: number, year: number) => {
  if (range === 'all') return true;
  const d = parseDate(value);
  if (!d) return false;
  if (range === 'annual') return d.getFullYear() === year;
  return d.getFullYear() === year && d.getMonth() === month;
};

export const ReportsView: React.FC<ReportsViewProps> = ({ 
  customers, 
  orders, 
  payments,
}) => {
  const { t, tr, isRTL } = useLanguage();
  const [range, setRange] = useState<ReportRange>('monthly');
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(currentYear);

  const years = useMemo(() => {
    const values = new Set<number>([currentYear]);
    orders.forEach(o => { const d = parseDate(o.date); if (d) values.add(d.getFullYear()); });
    payments.forEach(p => { const d = parseDate(p.date); if (d) values.add(d.getFullYear()); });
    return [...values].sort((a, b) => b - a);
  }, [orders, payments]);

  const filteredOrders = useMemo(
    () => orders.filter(o => inPeriod(o.date, range, selectedMonth, selectedYear)),
    [orders, range, selectedMonth, selectedYear]
  );

  const filteredPayments = useMemo(
    () => payments.filter(p => inPeriod(p.date, range, selectedMonth, selectedYear)),
    [payments, range, selectedMonth, selectedYear]
  );

  const totalRevenue = useMemo(
    () => filteredPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0),
    [filteredPayments]
  );

  const totalOrderValue = useMemo(
    () => filteredOrders.reduce((sum, o) => sum + (Number(o.totalPrice) || 0), 0),
    [filteredOrders]
  );

  const balancePending = useMemo(
    () => filteredOrders.reduce((sum, o) => sum + (Number(o.balance) || 0), 0),
    [filteredOrders]
  );

  const completedOrders = useMemo(
    () => filteredOrders.filter(o => o.status === 'Completed').length,
    [filteredOrders]
  );

  const activeOrders = filteredOrders.length - completedOrders;

  const monthlyBreakdown = useMemo(() => {
    return Array.from({ length: 12 }, (_, month) => {
      const monthOrders = orders.filter(o => inPeriod(o.date, 'monthly', month, selectedYear));
      const monthPayments = payments.filter(p => inPeriod(p.date, 'monthly', month, selectedYear));
      const revenue = monthPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);
      const ordersValue = monthOrders.reduce((sum, o) => sum + (Number(o.totalPrice) || 0), 0);
      return {
        month: monthNames[month],
        ordersCount: monthOrders.length,
        ordersValue,
        revenue,
      };
    });
  }, [orders, payments, selectedYear]);

  const reportTitle = range === 'monthly'
    ? `${monthNames[selectedMonth]} ${selectedYear}`
    : range === 'annual'
      ? `${selectedYear} ${tr('Annual Report', 'سالانہ رپورٹ', 'Salana Report')}`
      : tr('All Time Report', 'مجموعی رپورٹ', 'Mukammal Report');

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-6 animate-in fade-in duration-200">
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="text-lg sm:text-xl font-bold text-slate-900 font-sans">{t('reports.title', 'Business Reports & Analytics')}</h1>
          <p className="text-sm text-slate-500">{t('reports.subtitle', 'View your workshop performance by month, year, or all time.')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1 shadow-2xs">
            {(['monthly', 'annual', 'all'] as ReportRange[]).map(option => (
              <button
                key={option}
                onClick={() => setRange(option)}
                className={`px-3 py-2 rounded-lg text-xs font-bold transition-all active:scale-95 capitalize cursor-pointer ${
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
                onChange={e => setSelectedMonth(Number(e.target.value))}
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
                onChange={e => setSelectedYear(Number(e.target.value))}
                className="appearance-none bg-white border border-slate-200 rounded-xl px-4 py-2.5 pr-8 text-xs font-bold text-slate-700 shadow-2xs hover:border-slate-300 transition-all cursor-pointer focus:outline-none"
              >
                {years.map(year => (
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

      <div className="bg-white rounded-2xl border border-slate-200/70 p-5 shadow-[0_2px_10px_rgba(11,31,58,0.03)]">
        <div className="flex items-center gap-2 mb-4 text-[#0B1F3A]">
          <TrendingUp className="w-5 h-5 text-[#B8860B]" />
          <h2 className="text-sm sm:text-base font-bold text-[#0B1F3A] font-sans">{reportTitle}</h2>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-xs text-slate-500 font-medium">{t('reports.revenueReceived', 'Revenue Received')}</span>
            <div className="text-lg sm:text-2xl font-bold text-slate-900 mt-1 font-sans">
              Rs. {totalRevenue.toLocaleString()}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-xs text-slate-500 font-medium">{t('reports.ordersValue', 'Booked Orders Value')}</span>
            <div className="text-lg sm:text-2xl font-bold text-slate-900 mt-1 font-sans">
              Rs. {totalOrderValue.toLocaleString()}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-xs text-slate-500 font-medium">{t('reports.pendingBalances', 'Pending Customer Balances')}</span>
            <div className="text-lg sm:text-2xl font-bold text-rose-600 mt-1 font-sans">
              Rs. {balancePending.toLocaleString()}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-100">
            <span className="text-xs text-slate-500 font-medium">{t('reports.ordersBreakdown', 'Orders (Active / Done)')}</span>
            <div className="text-lg sm:text-2xl font-bold text-slate-900 mt-1 font-sans">
              {activeOrders} / {completedOrders}
            </div>
          </div>
        </div>
      </div>

      {range === 'annual' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="p-4 border-b border-slate-200">
            <h2 className="text-sm sm:text-base font-bold text-slate-900 font-sans">{tr('Monthly Breakdown', 'ماہانہ تفصیل', 'Mahana Tafseel')} ({selectedYear})</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider text-xs">
                <tr>
                  <th className="py-3 px-4">{t('reports.month', 'Month')}</th>
                  <th className="py-3 px-4 text-center">{t('reports.ordersCount', 'Orders Count')}</th>
                  <th className="py-3 px-4 text-right">{t('reports.ordersValue', 'Orders Value')}</th>
                  <th className="py-3 px-4 text-right">{t('reports.collectedRevenue', 'Collected Revenue')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {monthlyBreakdown.map(item => (
                  <tr key={item.month} className="hover:bg-slate-50 transition-colors">
                    <td className="py-3 px-4 font-bold text-slate-900">{item.month}</td>
                    <td className="py-3 px-4 text-center font-bold text-slate-700">{item.ordersCount}</td>
                    <td className="py-3 px-4 text-right font-bold text-slate-700">Rs. {item.ordersValue.toLocaleString()}</td>
                    <td className="py-3 px-4 text-right font-bold text-[#0B1F3A]">Rs. {item.revenue.toLocaleString()}</td>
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
