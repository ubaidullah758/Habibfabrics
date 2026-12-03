import React, { useState, useMemo } from 'react';
import { 
  Users, 
  FileText, 
  Ruler, 
  BarChart2, 
  TrendingUp, 
  ChevronRight, 
  UserPlus, 
  CreditCard, 
  Car, 
  Check, 
  MoreHorizontal,
  ArrowRight,
  PackageSearch,
  Calendar
} from 'lucide-react';
import { Customer, ActiveTab, WorkshopProfile, TailoringOrder, PaymentRecord } from '../types';
import { DEFAULT_WORKSHOP } from '../data/workshopProfile';
import { useLanguage } from '../context/LanguageContext';
import { translateOrderStatus, translateGarmentList } from '../utils/i18nHelpers';

interface DashboardViewProps {
  customers: Customer[];
  workshop?: WorkshopProfile;
  onSelectCustomer: (customer: Customer) => void;
  onOpenAddCustomer: () => void;
  onNavigateTab: (tab: ActiveTab) => void;
  onQuickOrder: (customer: Customer) => void;
  onOpenPaymentModal: () => void;
  orders: TailoringOrder[];
  payments: PaymentRecord[];
  subscription?: { plan_id: string; customer_limit: number|null; monthly_order_limit: number|null };
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  customers,
  workshop = DEFAULT_WORKSHOP,
  onSelectCustomer,
  onOpenAddCustomer,
  onNavigateTab,
  onQuickOrder,
  onOpenPaymentModal,
  orders,
  payments,
  subscription,
}) => {
  const { t, tr, isUrdu, isRTL } = useLanguage();
  const [periodFilter, setPeriodFilter] = useState<'today' | 'week' | 'month' | 'all'>(() => {
    try {
      const saved = localStorage.getItem('darzzy_dashboard_period_filter');
      if (saved && ['today', 'week', 'month', 'all'].includes(saved)) {
        return saved as 'today' | 'week' | 'month' | 'all';
      }
    } catch {}
    return 'all';
  });
  const [hoveredBarIndex, setHoveredBarIndex] = useState<number | null>(null);
  const [activeCustomerMenu, setActiveCustomerMenu] = useState<string | null>(null);
  const [activeOrderMenu, setActiveOrderMenu] = useState<string | null>(null);

  // Flexible date parser for all date string formats (ISO, DD-MM-YYYY, DD Mon YYYY)
  const parseFlexibleDate = (dateStr: string | Date | undefined | null): Date | null => {
    if (!dateStr) return null;
    if (dateStr instanceof Date) return isNaN(dateStr.getTime()) ? null : dateStr;
    const raw = String(dateStr).trim();
    if (!raw) return null;

    const parsed = new Date(raw);
    if (!isNaN(parsed.getTime())) return parsed;

    const dmyMatch = raw.match(/^(\d{1,2})[/\-.](\d{1,2})[/\-.](\d{4})/);
    if (dmyMatch) {
      const d = parseInt(dmyMatch[1], 10);
      const m = parseInt(dmyMatch[2], 10) - 1;
      const y = parseInt(dmyMatch[3], 10);
      const dt = new Date(y, m, d);
      if (!isNaN(dt.getTime())) return dt;
    }

    const dMonYMatch = raw.match(/^(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})/);
    if (dMonYMatch) {
      const dt = new Date(`${dMonYMatch[2]} ${dMonYMatch[1]}, ${dMonYMatch[3]}`);
      if (!isNaN(dt.getTime())) return dt;
    }

    return null;
  };

  const isDateInPeriod = (dateVal: string | Date | undefined | null, period: 'today' | 'week' | 'month' | 'all'): boolean => {
    if (period === 'all') return true;
    const d = parseFlexibleDate(dateVal);
    if (!d) return false;

    const now = new Date();
    if (period === 'today') {
      return d.getFullYear() === now.getFullYear() &&
             d.getMonth() === now.getMonth() &&
             d.getDate() === now.getDate();
    }
    if (period === 'week') {
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - 7);
      startOfWeek.setHours(0, 0, 0, 0);
      return d >= startOfWeek && d <= now;
    }
    if (period === 'month') {
      const startOfMonth = new Date(now);
      startOfMonth.setDate(now.getDate() - 30);
      startOfMonth.setHours(0, 0, 0, 0);
      return d >= startOfMonth && d <= now;
    }
    return true;
  };

  // Filtered data based on periodFilter (memoized)
  const filteredCustomers = useMemo(() => {
    return customers.filter(c => {
      if (periodFilter === 'all') return true;
      return isDateInPeriod(c.createdAt || c.lastVisitDate, periodFilter);
    });
  }, [customers, periodFilter]);

  const filteredOrders = useMemo(() => {
    return orders.filter(o => isDateInPeriod(o.date, periodFilter));
  }, [orders, periodFilter]);

  const filteredPayments = useMemo(() => {
    return payments.filter(p => isDateInPeriod(p.date, periodFilter));
  }, [payments, periodFilter]);

  const totalCustomersCount = periodFilter === 'all' ? customers.length : filteredCustomers.length;
  const totalOrdersCount = filteredOrders.length;
  const totalIncome = useMemo(() => filteredPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0), [filteredPayments]);
  const completedOrders = useMemo(() => filteredOrders.filter(o => o.status === 'Completed').length, [filteredOrders]);
  const pendingOrders = useMemo(() => filteredOrders.filter(o => o.status === 'Pending').length, [filteredOrders]);
  const repeatPatronsCount = useMemo(() => (periodFilter === 'all' ? customers : filteredCustomers).filter(c => (c.orderCount || 0) >= 2).length, [periodFilter, customers, filteredCustomers]);

  // Donut chart calculations
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const completedPct = totalOrdersCount ? Math.round((completedOrders / totalOrdersCount) * 100) : 0;
  const pendingPct = totalOrdersCount ? 100 - completedPct : 0;
  const strokeCompleted = (completedPct / 100) * circumference;
  const strokePending = (pendingPct / 100) * circumference;

  // Dynamic bar chart data adapting to period (memoized)
  const barChartData = useMemo(() => {
    if (periodFilter === 'today') {
      const todayOrders = orders.filter(o => isDateInPeriod(o.date, 'today'));
      const slots = [
        { label: tr('Morning', 'صبح', 'Subah'), start: 6, end: 12 },
        { label: tr('Afternoon', 'دوپہر', 'Dopahar'), start: 12, end: 16 },
        { label: tr('Evening', 'شام', 'Shaam'), start: 16, end: 20 },
        { label: tr('Night', 'رات', 'Raat'), start: 20, end: 24 },
      ];
      return slots.map(s => {
        const slotOrders = todayOrders.filter(o => {
          const d = parseFlexibleDate(o.date);
          if (!d) return false;
          const h = d.getHours();
          return h >= s.start && h < s.end;
        });
        return {
          day: s.label,
          completed: slotOrders.filter(o => o.status === 'Completed').length,
          pending: slotOrders.filter(o => o.status === 'Pending').length,
        };
      });
    }

    if (periodFilter === 'month') {
      const weeks = [
        { label: tr('Wk 1', 'ہفتہ 1', 'Hafta 1'), startDays: 28, endDays: 21 },
        { label: tr('Wk 2', 'ہفتہ 2', 'Hafta 2'), startDays: 21, endDays: 14 },
        { label: tr('Wk 3', 'ہفتہ 3', 'Hafta 3'), startDays: 14, endDays: 7 },
        { label: tr('Wk 4', 'ہفتہ 4', 'Hafta 4'), startDays: 7, endDays: 0 },
      ];
      const now = new Date();
      return weeks.map(w => {
        const wOrders = orders.filter(o => {
          const d = parseFlexibleDate(o.date);
          if (!d) return false;
          const diffDays = (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
          return diffDays >= w.endDays && diffDays <= w.startDays;
        });
        return {
          day: w.label,
          completed: wOrders.filter(o => o.status === 'Completed').length,
          pending: wOrders.filter(o => o.status === 'Pending').length,
        };
      });
    }

    if (periodFilter === 'all') {
      const months = Array.from({ length: 6 }, (_, i) => {
        const d = new Date();
        d.setMonth(d.getMonth() - (5 - i));
        return d;
      });
      return months.map(m => {
        const mYear = m.getFullYear();
        const mMonth = m.getMonth();
        const mOrders = orders.filter(o => {
          const d = parseFlexibleDate(o.date);
          if (!d) return false;
          return d.getFullYear() === mYear && d.getMonth() === mMonth;
        });
        return {
          day: m.toLocaleDateString('en-PK', { month: 'short' }),
          completed: mOrders.filter(o => o.status === 'Completed').length,
          pending: mOrders.filter(o => o.status === 'Pending').length,
        };
      });
    }

    // Default 'week' (This Week)
    const days = Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setHours(0, 0, 0, 0);
      d.setDate(d.getDate() - (6 - i));
      return d;
    });
    return days.map((day) => {
      const key = day.toDateString();
      const dayOrders = orders.filter((o) => {
        const parsed = parseFlexibleDate(o.date);
        return parsed && parsed.toDateString() === key;
      });
      return {
        day: day.toLocaleDateString('en-PK', { month: 'short', day: 'numeric' }),
        completed: dayOrders.filter(o => o.status === 'Completed').length,
        pending: dayOrders.filter(o => o.status === 'Pending').length,
      };
    });
  }, [periodFilter, orders]);

  const maxBarValue = Math.max(4, ...barChartData.map(item => item.completed + item.pending));
  const chartHeightPx = 80;

  const periodLabel = periodFilter === 'today' ? t('dash.today', 'Today') : periodFilter === 'week' ? t('dash.week', 'Weekly') : periodFilter === 'month' ? t('dash.month', 'Monthly') : t('dash.allTime', 'All Time');

  // Recent data is derived from the authenticated business only.
  const recentCustomersList = customers.slice(0, 5).map((c, index) => ({ index: index + 1, id: c.id, name: c.name, initials: c.name.split(' ').map(x => x[0]).join('').slice(0,2).toUpperCase(), mobile: c.mobile, lastVisit: c.lastVisitDate, orders: c.orderCount, status: tr('Active', 'فعال', 'Active'), avatarBg: 'bg-[#0B1F3A] text-white' }));

  const recentOrdersList = orders.slice(0, 5).map(order => ({ id: order.orderNumber ? `HF-${String(order.orderNumber).padStart(3,'0')}` : '—', customerName: order.customerName, initials: order.customerName.split(' ').map(x => x[0]).join('').slice(0,2).toUpperCase(), avatarBg: 'bg-[#0B1F3A] text-white', item: translateGarmentList(order.garment, tr), status: translateOrderStatus(order.status, tr), rawStatus: order.status, statusClass: order.status === 'Completed' ? 'bg-emerald-100 text-emerald-900 border-emerald-300' : 'bg-amber-100 text-amber-900 border-amber-300', date: order.date }));

  const todaysActivities = [
    ...orders.filter(o => o.status === 'Pending').slice(0, 3).map(o => ({ time: o.dueDate || tr('Upcoming', 'آنے والا', 'Aane Wala'), title: `${o.customerName} — ${translateGarmentList(o.garment, tr)}`, icon: FileText, iconBg: 'bg-amber-50 text-amber-700' })),
    ...payments.slice(0, 2).map(p => ({ time: p.date, title: `${tr('Payment received', 'وصول شدہ ادائیگی', 'Payment Wasool')} — ${p.customerName}`, sub: `Rs. ${p.amount.toLocaleString()} · ${p.orderNumber ? `HF-${String(p.orderNumber).padStart(3,'0')}` : tr('Order', 'آرڈر', 'Order')}`, icon: CreditCard, iconBg: 'bg-emerald-50 text-emerald-700' }))
  ].slice(0, 4);

  const trimmedShopName = workshop.shopName?.trim();
  const trimmedUserName = workshop.ownerName?.trim();
  const welcomeDisplayName = trimmedShopName || trimmedUserName || 'HABIB FABRICS';

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-4 animate-in fade-in duration-200">
      {/* COMPACT GREETING & WORKSHOP PROFILE SECTION WITH TOP PERIOD FILTER */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white px-4 py-3 sm:px-5 sm:py-3.5 rounded-xl border border-slate-200/80 shadow-2xs">
        <div className="flex items-center gap-3">
          {workshop.logoUrl ? (
            <img
              src={workshop.logoUrl}
              alt={welcomeDisplayName}
              className="w-10 h-10 rounded-xl object-cover border border-emerald-700 shadow-xs shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-xl bg-[#073B28] text-white flex items-center justify-center font-bold text-sm shadow-xs shrink-0 uppercase tracking-wider">
              {welcomeDisplayName.slice(0, 2)}
            </div>
          )}
          <div>
            <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight flex items-center gap-1.5 font-sans leading-tight">
              <span>{t('dash.welcome', 'Welcome')} {welcomeDisplayName}</span>
              <span className="text-lg">👋</span>
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">{t('dash.subtitle', 'Manage your tailoring business simply and efficiently.')}</p>
          </div>
        </div>

        {/* Top Controls: Mobile layout has Left Column (Branch on top, Period below) & Right Column (Date Badge) */}
        <div className="w-full sm:w-auto flex items-center justify-between sm:justify-end gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-slate-100">
          <div className="flex items-center gap-1.5 flex-1 sm:flex-initial min-w-0">
            {/* Period Dropdown */}
            <div className="flex items-center gap-1.5 bg-slate-50 hover:bg-slate-100/80 border border-slate-200/90 px-2.5 py-1 rounded-xl shadow-2xs transition-colors h-[32px] sm:h-[34px] w-full sm:w-auto min-w-0">
              <Calendar className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span className="text-[11px] font-semibold text-slate-500 shrink-0">{t('dash.period', 'Period')}:</span>
              <select
                value={periodFilter}
                onChange={(e) => {
                  const val = e.target.value as 'today' | 'week' | 'month' | 'all';
                  setPeriodFilter(val);
                  try { localStorage.setItem('darzzy_dashboard_period_filter', val); } catch {}
                }}
                className="flex-1 w-full min-w-0 text-[11px] font-bold text-[#075B3A] bg-transparent focus:outline-hidden cursor-pointer truncate"
              >
                <option value="today">{t('dash.today', 'Today')}</option>
                <option value="week">{t('dash.week', 'This Week')}</option>
                <option value="month">{t('dash.month', 'This Month')}</option>
                <option value="all">{t('dash.allTime', 'All Time')}</option>
              </select>
            </div>
          </div>

          {/* Right Column on Mobile / Alongside on Desktop: Date Badge */}
          <div className="flex flex-col items-center justify-center px-2.5 sm:px-3 py-1 self-stretch sm:self-auto sm:h-[34px] rounded-xl bg-[#EAF5EF] border border-[#A7E2BE] text-[#075B3A] text-[10px] sm:text-[11px] font-bold shrink-0 text-center leading-tight">
            <span className="sm:hidden text-[9px] font-semibold text-emerald-700">{new Intl.DateTimeFormat('en-PK', { weekday: 'short' }).format(new Date())}</span>
            <span className="sm:hidden text-[10px] font-extrabold">{new Intl.DateTimeFormat('en-PK', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date()).replace(/,/g, '')}</span>
            <span className="hidden sm:inline">{new Intl.DateTimeFormat('en-PK', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date()).replace(/,/g, '')}</span>
          </div>
        </div>
      </div>

      {/* COMPACT TOP 4 STAT CARDS (Dynamically calculated based on period) */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-2.5 sm:gap-3">
        {/* Card 1: Total Customers */}
        <div 
          onClick={() => onNavigateTab('customers')}
          className="bg-white rounded-xl p-3 sm:p-3.5 border border-slate-200/80 shadow-2xs hover:shadow-md transition-all cursor-pointer group overflow-hidden"
        >
          <div className="flex items-center justify-between mb-1.5 gap-1 min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#E8F8EE] text-[#10B981] flex items-center justify-center shrink-0">
                <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
              <span className="text-[11px] sm:text-xs font-bold text-slate-800 truncate">
                {periodFilter === 'all' ? t('dash.totalCustomers', 'Total Customers') : `${periodLabel} ${tr('Customers', 'کسٹمرز', 'Customers')}`}
              </span>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700 transition-colors shrink-0 ml-0.5" />
          </div>
          <div className="flex items-baseline justify-between gap-1">
            <div className="text-xl sm:text-2xl font-bold text-slate-900 font-sans tracking-tight">
              {totalCustomersCount}
            </div>
            {periodFilter !== 'all' && (
              <span className="text-[10px] text-slate-400 font-medium truncate">
                {customers.length} {tr('total', 'کل', 'kul')}
              </span>
            )}
          </div>
        </div>

        {/* Card 2: Total Orders */}
        <div 
          onClick={() => onNavigateTab('orders')}
          className="bg-white rounded-xl p-3 sm:p-3.5 border border-slate-200/80 shadow-2xs hover:shadow-md transition-all cursor-pointer group overflow-hidden"
        >
          <div className="flex items-center justify-between mb-1.5 gap-1 min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#EBF5FF] text-[#2563EB] flex items-center justify-center shrink-0">
                <FileText className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
              <span className="text-[11px] sm:text-xs font-bold text-slate-800 truncate">
                {periodFilter === 'all' ? t('dash.activeOrders', 'Total Orders') : `${periodLabel} ${tr('Orders', 'آرڈرز', 'Orders')}`}
              </span>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700 transition-colors shrink-0 ml-0.5" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-slate-900 font-sans tracking-tight">
            {totalOrdersCount}
          </div>
        </div>

        {/* Card 3: Total Income / Payments */}
        <div 
          onClick={() => onNavigateTab('payments')}
          className="bg-white rounded-xl p-3 sm:p-3.5 border border-slate-200/80 shadow-2xs hover:shadow-md transition-all cursor-pointer group overflow-hidden"
        >
          <div className="flex items-center justify-between mb-1.5 gap-1 min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#EAF5EF] text-[#075B3A] flex items-center justify-center shrink-0">
                <CreditCard className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
              <span className="text-[11px] sm:text-xs font-bold text-slate-800 truncate">
                {periodFilter === 'all' ? t('dash.totalIncome', 'Total Income') : `${periodLabel} ${t('dash.totalIncome', 'Income')}`}
              </span>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700 transition-colors shrink-0 ml-0.5" />
          </div>
          <div className="text-lg sm:text-2xl font-bold text-[#075B3A] font-sans tracking-tight truncate">
            Rs. {totalIncome.toLocaleString()}
          </div>
        </div>

        {/* Card 4: Repeat Patrons */}
        <div 
          onClick={() => onNavigateTab('customers')}
          className="bg-white rounded-xl p-3 sm:p-3.5 border border-slate-200/80 shadow-2xs hover:shadow-md transition-all cursor-pointer group overflow-hidden"
        >
          <div className="flex items-center justify-between mb-1.5 gap-1 min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1">
              <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#F3E8FF] text-[#8B5CF6] flex items-center justify-center shrink-0">
                <BarChart2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </div>
              <span className="text-[11px] sm:text-xs font-bold text-slate-800 truncate">{t('dash.repeatPatrons', 'Repeat Customers')}</span>
            </div>
            <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700 transition-colors shrink-0 ml-0.5" />
          </div>
          <div className="text-xl sm:text-2xl font-bold text-slate-900 font-sans tracking-tight">
            {repeatPatronsCount}
          </div>
        </div>
      </div>

      {/* MIDDLE ROW (3 COLUMNS) - Laptop: Overview left (col 1), Status middle (col 2), Quick Actions right (col 3). Mobile: Status top (order-1), Overview (order-2), Quick Actions (order-3) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* Card 1 on Laptop (Card 2 on Mobile): Orders Overview (Chart) - 5 cols on desktop */}
        <div className="order-2 lg:order-1 lg:col-span-5 bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-sm text-slate-900">{t('dash.ordersOverview', 'Orders Overview')}</h2>
            <span className="text-xs font-bold text-[#075B3A] bg-[#EAF5EF] px-2 py-0.5 rounded-md">
              {periodLabel}
            </span>
          </div>

          {/* Interactive Stacked Bar Chart */}
          <div className="relative pt-2">
            {/* Y-axis guide lines */}
            <div className="flex flex-col justify-between h-[115px] absolute left-0 right-0 pointer-events-none text-[10px] text-slate-400">
              {[8, 6, 4, 2, 0].map((val) => (
                <div key={val} className="flex items-center w-full">
                  <span className="w-4 text-right mr-2">{val}</span>
                  <div className="flex-1 border-b border-slate-100" />
                </div>
              ))}
            </div>

            {/* Bars container */}
            <div className="flex items-end justify-between pl-6 pr-2 h-[115px] z-10 relative">
              {barChartData.map((item, idx) => {
                const completedH = (item.completed / maxBarValue) * chartHeightPx;
                const pendingH = (item.pending / maxBarValue) * chartHeightPx;
                const isHovered = hoveredBarIndex === idx;

                return (
                  <div
                    key={item.day}
                    className="flex flex-col items-center flex-1 cursor-pointer group"
                    onMouseEnter={() => setHoveredBarIndex(idx)}
                    onMouseLeave={() => setHoveredBarIndex(null)}
                  >
                    {/* Tooltip on hover */}
                    {isHovered && (
                      <div className="absolute -top-9 bg-slate-900 text-white text-[10px] px-2 py-1 rounded shadow-lg z-30 font-medium whitespace-nowrap animate-in fade-in duration-150">
                        {item.day}: {item.completed} {t('dash.completed', 'Completed')}, {item.pending} {t('dash.pending', 'Pending')}
                      </div>
                    )}

                    {/* Stacked Bar */}
                    <div className="w-5 sm:w-6 flex flex-col justify-end rounded-t-sm overflow-hidden transition-transform group-hover:scale-y-105 origin-bottom">
                      {/* Top: Pending (amber) */}
                      {item.pending > 0 && (
                        <div 
                          style={{ height: `${pendingH}px` }} 
                          className="w-full bg-[#F59E0B]" 
                        />
                      )}
                      {/* Bottom: Completed (dark forest green) */}
                      {item.completed > 0 && (
                        <div 
                          style={{ height: `${completedH}px` }} 
                          className="w-full bg-[#075B3A]" 
                        />
                      )}
                    </div>

                    <span className="text-[10px] font-medium text-slate-500 mt-2 truncate max-w-[50px] text-center">
                      {item.day}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Chart Legend */}
          <div className="flex items-center justify-start gap-4 pt-3 mt-1.5 border-t border-slate-100 text-[11px] font-semibold text-slate-600">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#075B3A]" />
              <span>{t('dash.completed', 'Completed')}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]" />
              <span>{t('dash.pending', 'Pending')}</span>
            </div>
          </div>
        </div>

        {/* Card 2 on Laptop (Card 1 on Mobile): Orders Status (Donut Chart) - 4 cols on desktop */}
        <div className="order-1 lg:order-2 lg:col-span-4 bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-bold text-sm text-slate-900">{t('dash.orderStatus', 'Orders Status')}</h2>
            <ChevronRight 
              onClick={() => onNavigateTab('orders')}
              className="w-4 h-4 text-slate-400 hover:text-slate-700 cursor-pointer" 
            />
          </div>

          {/* Donut graphic & Legend - Big circle and cleanly stacked status cards */}
          <div className="flex items-center justify-between gap-3 sm:gap-4 py-1 min-w-0">
            {/* SVG Donut */}
            <div className="relative w-28 h-28 sm:w-30 sm:h-30 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                {/* Background Ring */}
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="transparent"
                  stroke="#F1F5F9"
                  strokeWidth="13"
                />
                {/* Completed Segment */}
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="transparent"
                  stroke="#075B3A"
                  strokeWidth="13"
                  strokeDasharray={`${strokeCompleted} ${circumference}`}
                  strokeDashoffset="0"
                />
                {/* Pending Segment */}
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="transparent"
                  stroke="#F59E0B"
                  strokeWidth="13"
                  strokeDasharray={`${strokePending} ${circumference}`}
                  strokeDashoffset={`-${strokeCompleted}`}
                />
              </svg>

              {/* Centered Total Text */}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-xl font-bold text-slate-900 leading-none font-sans">
                  {totalOrdersCount}
                </span>
                <span className="text-[10px] text-slate-500 font-semibold mt-0.5">
                  {t('dash.activeOrders', 'Total Orders')}
                </span>
              </div>
            </div>

            {/* Donut Legend - Stacked top/bottom */}
            <div className="flex-1 min-w-0 space-y-2">
              <div className="p-2 sm:p-2.5 rounded-xl bg-emerald-50/90 border border-emerald-200/80 flex flex-col justify-center min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-[#075B3A] shrink-0" />
                  <span className="text-[#075B3A] font-bold text-[11px] sm:text-xs">{t('dash.completed', 'Completed')}</span>
                </div>
                <div className="mt-0.5 flex items-baseline gap-1 font-sans">
                  <span className="text-sm font-extrabold text-slate-900 leading-none">
                    {completedOrders}
                  </span>
                  <span className="text-[11px] font-bold text-[#075B3A]">
                    ({completedPct}%)
                  </span>
                </div>
              </div>

              <div className="p-2 sm:p-2.5 rounded-xl bg-amber-50/90 border border-amber-200/80 flex flex-col justify-center min-w-0">
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="w-2 h-2 rounded-full bg-[#F59E0B] shrink-0" />
                  <span className="text-amber-800 font-bold text-[11px] sm:text-xs">{t('dash.pending', 'Pending')}</span>
                </div>
                <div className="mt-0.5 flex items-baseline gap-1 font-sans">
                  <span className="text-sm font-extrabold text-slate-900 leading-none">
                    {pendingOrders}
                  </span>
                  <span className="text-[11px] font-bold text-amber-700">
                    ({pendingPct}%)
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-0.5" />
        </div>

        {/* Card 3 on Laptop (Card 3 on Mobile): Quick Actions - 3 cols on desktop (Right side) */}
        <div className="order-3 lg:order-3 lg:col-span-3 bg-white rounded-xl p-3.5 sm:p-4 border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <h2 className="font-bold text-xs sm:text-sm text-slate-900 mb-2">{t('dash.quickActions', 'Quick Actions')}</h2>

          <div className="space-y-1.5">
            {/* 1. Add Customer */}
            <button
              onClick={onOpenAddCustomer}
              className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg bg-[#0B1F3A] hover:bg-[#071529] text-white text-[11px] font-bold shadow-2xs transition-all active:scale-98 cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <UserPlus className="w-3.5 h-3.5" />
                <span>{t('dash.addCustomer', 'Add Customer')}</span>
              </div>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            {/* 2. New Order */}
            <button
              onClick={() => {
                const firstCustomer = customers[0];
                if (firstCustomer) {
                  onQuickOrder(firstCustomer);
                } else {
                  onOpenAddCustomer();
                }
              }}
              className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-[11px] font-semibold transition-all group"
            >
              <div className="flex items-center gap-2">
                <FileText className="w-3.5 h-3.5 text-slate-500 group-hover:text-[#075B3A]" />
                <span>{t('dash.newOrder', 'New Order')}</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700" />
            </button>

            {/* 3. Measurements */}
            <button
              onClick={() => onNavigateTab('measurements')}
              className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-[11px] font-semibold transition-all group"
            >
              <div className="flex items-center gap-2">
                <Ruler className="w-3.5 h-3.5 text-slate-500 group-hover:text-[#075B3A]" />
                <span>{t('dash.measurements', 'Measurements')}</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700" />
            </button>

            {/* 4. Record Payment */}
            <button
              onClick={onOpenPaymentModal}
              className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-[11px] font-semibold transition-all group"
            >
              <div className="flex items-center gap-2">
                <CreditCard className="w-3.5 h-3.5 text-slate-500 group-hover:text-[#075B3A]" />
                <span>{t('dash.recordPayment', 'Record Payment')}</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700" />
            </button>

            {/* 5. Track Order */}
            <button
              onClick={() => onNavigateTab('track-order')}
              className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-[11px] font-semibold transition-all group"
            >
              <div className="flex items-center gap-2">
                <PackageSearch className="w-3.5 h-3.5 text-slate-500 group-hover:text-[#075B3A]" />
                <span>{t('dash.trackOrder', 'Track Order')}</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700" />
            </button>

            {/* 6. View Reports */}
            <button
              onClick={() => onNavigateTab('reports')}
              className="w-full flex items-center justify-between px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-[11px] font-semibold transition-all group"
            >
              <div className="flex items-center gap-2">
                <BarChart2 className="w-3.5 h-3.5 text-slate-500 group-hover:text-[#075B3A]" />
                <span>{t('dash.viewReports', 'View Reports')}</span>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700" />
            </button>
          </div>
        </div>
      </div>

      {/* BOTTOM ROW (3 COLUMNS) Clean and Mobile-Responsive */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-12 gap-4 sm:gap-5">
        {/* Column 1: Recent Customers (~42% on desktop) */}
        <div className="lg:col-span-1 xl:col-span-5 bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="font-bold text-sm text-slate-900">{t('dash.recentCustomers', 'Recent Customers')}</h2>
              <button
                onClick={() => onNavigateTab('customers')}
                className="text-xs font-bold text-[#075B3A] hover:text-[#064E31] flex items-center gap-0.5"
              >
                <span>{t('dash.viewAll', 'View All')}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Mobile View: Compact Card List */}
            <div className="block sm:hidden divide-y divide-slate-100">
              {recentCustomersList.map((c) => {
                const customerObj = customers.find((item) => item.id === c.id) || customers[0];
                return (
                  <div
                    key={c.id}
                    onClick={() => customerObj && onSelectCustomer(customerObj)}
                    className="py-2.5 flex items-center justify-between gap-2.5 cursor-pointer hover:bg-slate-50/80 transition rounded-xl px-1"
                  >
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${c.avatarBg}`}>
                        {c.initials}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="font-bold text-xs text-slate-900 truncate">
                          {c.name}
                        </div>
                        <div className="text-[11px] font-mono text-slate-500 truncate">
                          {c.mobile || '—'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">
                        {c.orders} {tr('ord', 'آرڈر', 'ord')}
                      </span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {c.status}
                      </span>
                    </div>
                  </div>
                );
              })}
              {recentCustomersList.length === 0 && (
                <div className="py-6 text-center text-slate-400 text-xs font-medium">{tr('No customers yet', 'ابھی تک کوئی کسٹمر درج نہیں', 'Abhi tak koi customer nahi')}</div>
              )}
            </div>

            {/* Tablet & Desktop View: Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-start text-xs">
                <thead>
                  <tr className="text-slate-400 font-semibold border-b border-slate-100">
                    <th className="pb-2.5 px-2.5 font-normal w-6">#</th>
                    <th className="pb-2.5 px-2.5 font-normal">{tr('Name', 'نام', 'Naam')}</th>
                    <th className="pb-2.5 px-2.5 font-normal">{tr('Mobile', 'موبائل', 'Mobile')}</th>
                    <th className="pb-2.5 px-2.5 font-normal text-center">{t('cust.orders', 'Orders')}</th>
                    <th className="pb-2.5 px-2.5 font-normal text-center">{tr('Status', 'سٹیٹس', 'Status')}</th>
                    <th className="pb-2.5 px-2.5 font-normal w-6"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentCustomersList.map((c) => {
                    const customerObj = customers.find((item) => item.id === c.id) || customers[0];
                    return (
                      <tr 
                        key={c.id} 
                        onClick={() => customerObj && onSelectCustomer(customerObj)}
                        className="hover:bg-slate-50/70 transition-colors cursor-pointer group"
                      >
                        <td className="py-2.5 px-2.5 text-slate-400 font-medium">{c.index}</td>
                        <td className="py-2.5 px-2.5">
                          <div className="flex items-center gap-2 max-w-[130px]">
                            <div className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-[11px] shrink-0 ${c.avatarBg}`}>
                              {c.initials}
                            </div>
                            <span className="font-bold text-slate-900 group-hover:text-[#075B3A] truncate">
                              {c.name}
                            </span>
                          </div>
                        </td>
                        <td dir="ltr" className="py-2.5 px-2.5 font-mono text-slate-600 whitespace-nowrap text-[11px]">
                          {c.mobile || '—'}
                        </td>
                        <td className="py-2.5 px-2.5 text-center font-bold text-slate-800">
                          {c.orders}
                        </td>
                        <td className="py-2.5 px-2.5 text-center">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold whitespace-nowrap bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {c.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-2.5 text-right relative" onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => setActiveCustomerMenu(activeCustomerMenu === c.id ? null : c.id)}
                            className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                          >
                            <MoreHorizontal className="w-3.5 h-3.5" />
                          </button>

                          {activeCustomerMenu === c.id && (
                            <div className="absolute right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg py-1 z-30 w-36 text-start">
                              <button
                                onClick={() => {
                                  if (customerObj) onSelectCustomer(customerObj);
                                  setActiveCustomerMenu(null);
                                }}
                                className="w-full px-3 py-1.5 text-start text-xs hover:bg-slate-50 text-slate-700 font-medium"
                              >
                                {tr('View Profile', 'پروفائل دیکھیں', 'Profile Dekhein')}
                              </button>
                              <button
                                onClick={() => {
                                  if (customerObj) onQuickOrder(customerObj);
                                  setActiveCustomerMenu(null);
                                }}
                                className="w-full px-3 py-1.5 text-start text-xs hover:bg-slate-50 text-orange-600 font-semibold"
                              >
                                {t('dash.newOrder', 'New Order')}
                              </button>
                              <button
                                onClick={() => {
                                  onNavigateTab('measurements');
                                  setActiveCustomerMenu(null);
                                }}
                                className="w-full px-3 py-1.5 text-start text-xs hover:bg-slate-50 text-emerald-700 font-semibold"
                              >
                                {t('dash.measurements', 'Measurements')}
                              </button>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {recentCustomersList.length === 0 && <tr><td colSpan={6} className="py-8 text-center text-slate-400">{tr('No customers yet', 'ابھی تک کوئی کسٹمر درج نہیں', 'Abhi tak koi customer nahi')}</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Column 2: Recent Orders (~33% on desktop) */}
        <div className="lg:col-span-1 xl:col-span-4 bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="font-bold text-sm text-slate-900">{t('dash.recentOrders', 'Recent Orders')}</h2>
              <button
                onClick={() => onNavigateTab('orders')}
                className="text-xs font-bold text-[#075B3A] hover:text-[#064E31] flex items-center gap-0.5"
              >
                <span>{t('dash.viewAll', 'View All')}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Mobile View: Compact Card List */}
            <div className="block sm:hidden divide-y divide-slate-100">
              {recentOrdersList.map((order) => (
                <div
                  key={order.id}
                  onClick={() => onNavigateTab('orders')}
                  className="py-2.5 flex items-center justify-between gap-2 cursor-pointer hover:bg-slate-50/80 transition rounded-xl px-1"
                >
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span dir="ltr" className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-700 shrink-0">
                      {order.id}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-xs text-slate-900 truncate">
                        {order.customerName}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {order.item}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${order.statusClass}`}>
                      {order.status}
                    </span>
                  </div>
                </div>
              ))}
              {recentOrdersList.length === 0 && (
                <div className="py-6 text-center text-slate-400 text-xs font-medium">{tr('No orders yet', 'ابھی تک کوئی آرڈر نہیں', 'Abhi tak koi order nahi')}</div>
              )}
            </div>

            {/* Tablet & Desktop View: Table */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-start text-xs">
                <thead>
                  <tr className="text-slate-400 font-semibold border-b border-slate-100">
                    <th className="pb-2.5 px-2.5 font-normal w-12">#</th>
                    <th className="pb-2.5 px-2.5 font-normal">{t('orders.customer', 'Customer')}</th>
                    <th className="pb-2.5 px-2.5 font-normal">{t('orders.item', 'Item')}</th>
                    <th className="pb-2.5 px-2.5 font-normal text-center">{tr('Status', 'سٹیٹس', 'Status')}</th>
                    <th className="pb-2.5 px-2.5 font-normal w-6"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {recentOrdersList.map((order) => (
                    <tr key={order.id} className="hover:bg-slate-50/70 transition-colors">
                      <td dir="ltr" className="py-2.5 px-2.5 font-mono text-slate-500 font-bold text-[11px] whitespace-nowrap">
                        {order.id}
                      </td>
                      <td className="py-2.5 px-2.5">
                        <div className="flex items-center gap-1.5 max-w-[110px]">
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[10px] shrink-0 ${order.avatarBg}`}>
                            {order.initials}
                          </div>
                          <span className="font-bold text-slate-900 truncate">
                            {order.customerName}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-2.5 text-slate-700 font-medium text-[11px] truncate max-w-[85px]" title={order.item}>
                        {order.item}
                      </td>
                      <td className="py-2.5 px-2.5 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap ${order.statusClass}`}>
                          {order.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-2.5 text-right relative">
                        <button
                          onClick={() => setActiveOrderMenu(activeOrderMenu === order.id ? null : order.id)}
                          className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                        >
                          <MoreHorizontal className="w-3.5 h-3.5" />
                        </button>

                        {activeOrderMenu === order.id && (
                          <div className="absolute right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-lg py-1 z-30 w-36 text-start">
                            <button
                              onClick={() => {
                                onNavigateTab('orders');
                                setActiveOrderMenu(null);
                              }}
                              className="w-full px-3 py-1.5 text-start text-xs hover:bg-slate-50 text-slate-700 font-medium"
                            >
                              {tr('Order Details', 'آرڈر کی تفصیل', 'Order Details')}
                            </button>
                            <button
                              onClick={() => {
                                onOpenPaymentModal();
                                setActiveOrderMenu(null);
                              }}
                              className="w-full px-3 py-1.5 text-start text-xs hover:bg-slate-50 text-emerald-700 font-semibold"
                            >
                              {t('dash.recordPayment', 'Receive Payment')}
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                  {recentOrdersList.length === 0 && <tr><td colSpan={5} className="py-8 text-center text-slate-400">{tr('No orders yet', 'ابھی تک کوئی آرڈر نہیں', 'Abhi tak koi order nahi')}</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Column 3: Today's Activity (~25% on desktop) */}
        <div className="lg:col-span-2 xl:col-span-3 bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="font-bold text-sm text-slate-900">{tr("Today's Activity", 'آج کی سرگرمی', 'Aaj Ki Sargarmi')}</h2>
              <button
                onClick={() => onNavigateTab('orders')}
                className="text-xs font-bold text-[#0B1F3A] hover:text-[#071529] flex items-center gap-0.5 cursor-pointer"
              >
                <span>{t('dash.viewAll', 'View All')}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="space-y-2.5">
              {todaysActivities.length === 0 && (
                <div className="py-8 text-center text-slate-400 text-xs font-medium">{tr('No activity yet', 'آج کوئی سرگرمی نہیں', 'Aaj koi sargarmi nahi')}</div>
              )}
              {todaysActivities.map((act, index) => {
                const Icon = act.icon;
                return (
                  <div key={index} className="flex items-start gap-2.5 p-2.5 rounded-xl bg-slate-50/80 hover:bg-slate-100/80 transition border border-slate-100/80 min-w-0">
                    <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 shadow-2xs ${act.iconBg}`}>
                      <Icon className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[10px] font-mono font-bold text-slate-400 truncate">
                        {act.time}
                      </div>
                      <div className="text-xs font-bold text-slate-900 leading-snug mt-0.5 truncate" title={act.title}>
                        {act.title}
                      </div>
                      {act.sub && (
                        <div className="text-[11px] font-medium text-slate-500 mt-0.5 truncate" title={act.sub}>
                          {act.sub}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-2" />
        </div>
      </div>
    </div>
  );
};
