import React, { useState, useMemo } from 'react';
import { 
  Users, 
  FileText, 
  Ruler, 
  BarChart2, 
  ChevronRight, 
  UserPlus, 
  CreditCard, 
  MoreHorizontal,
  PackageSearch,
  Calendar,
  Plus,
  RefreshCw,
  ChevronDown,
  CheckCircle2
} from 'lucide-react';
import { Customer, ActiveTab, WorkshopProfile, TailoringOrder, PaymentRecord, StaffMember, StaffAssignment } from '../types';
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
  staff?: StaffMember[];
  assignments?: StaffAssignment[];
  onConfirmOrderComplete?: (orderId: string) => Promise<void> | void;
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
  staff = [],
  assignments = [],
  onConfirmOrderComplete,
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
  const pendingOrders = Math.max(0, totalOrdersCount - completedOrders);
  const repeatPatronsCount = useMemo(() => (periodFilter === 'all' ? customers : filteredCustomers).filter(c => (c.orderCount || 0) >= 2).length, [periodFilter, customers, filteredCustomers]);

  // Donut chart calculations (Pending & Completed only)
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const completedPct = totalOrdersCount ? (completedOrders / totalOrdersCount) * 100 : 0;
  const pendingPct = totalOrdersCount ? (pendingOrders / totalOrdersCount) * 100 : 0;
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

  const recentOrdersList = orders.slice(0, 5).map((order, idx) => {
    const activeAssign = assignments.find((a) => a.orderId === order.id && a.status !== 'Handed Over');
    const workerObj = activeAssign ? staff.find((s) => s.id === activeAssign.staffId) : undefined;
    const workerName = workerObj?.name || activeAssign?.staffName || '';
    return {
      uid: order.id || String(idx),
      id: order.orderNumber ? `HF-${String(order.orderNumber).padStart(3,'0')}` : '—',
      customerName: order.customerName,
      initials: order.customerName.split(' ').map(x => x[0]).join('').slice(0,2).toUpperCase(),
      avatarBg: 'bg-[#0B1F3A] text-white',
      item: translateGarmentList(order.garment, tr),
      status: translateOrderStatus(order.status, tr),
      rawStatus: order.status,
      statusClass: order.status === 'Completed' ? 'bg-emerald-100 text-emerald-900 border-emerald-300' : 'bg-amber-100 text-amber-900 border-amber-300',
      date: order.date,
      workerName,
      workerCompleted: Boolean(activeAssign && activeAssign.status === 'Completed'),
    };
  });

  const workerCompletedItems = orders
    .map((order) => {
      if (order.status === 'Completed') return null;
      const doneAssign = assignments.find((a) => a.orderId === order.id && a.status === 'Completed');
      if (!doneAssign) return null;
      const workerObj = staff.find((s) => s.id === doneAssign.staffId);
      const suits = order.items?.length ? order.items.reduce((s, i) => s + (Number(i.qty) || 1), 0) : 1;
      const payType = workerObj?.payType || 'Monthly Salary';
      const payRate = Number(workerObj?.payRate || 0);
      const payText =
        payType === 'Monthly Salary'
          ? `ماہانہ تنخواہ: Rs. ${payRate.toLocaleString()}`
          : `فی سوٹ: Rs. ${payRate.toLocaleString()} × ${suits} = Rs. ${(payRate * suits).toLocaleString()}`;
      return {
        order,
        workerName: workerObj?.name || doneAssign.staffName || 'Worker',
        payText,
      };
    })
    .filter(Boolean) as { order: TailoringOrder; workerName: string; payText: string }[];

  const todaysActivities = [
    ...orders.filter(o => o.status === 'Pending').slice(0, 3).map(o => ({ time: o.dueDate || tr('Upcoming', 'آنے والا', 'Aane Wala'), title: `${o.customerName} — ${translateGarmentList(o.garment, tr)}`, icon: FileText, iconBg: 'bg-amber-50 text-amber-700' })),
    ...payments.slice(0, 2).map(p => ({ time: p.date, title: `${tr('Payment received', 'وصول شدہ ادائیگی', 'Payment Wasool')} — ${p.customerName}`, sub: `Rs. ${p.amount.toLocaleString()} · ${p.orderNumber ? `HF-${String(p.orderNumber).padStart(3,'0')}` : tr('Order', 'آرڈر', 'Order')}`, icon: CreditCard, iconBg: 'bg-emerald-50 text-emerald-700' }))
  ].slice(0, 4);

  const formattedTodayDate = new Intl.DateTimeFormat(isUrdu ? 'ur-PK' : 'en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-4 sm:space-y-5 animate-in fade-in duration-200">
      {/* EXECUTIVE GREETING & PERIOD FILTER CARD */}
      <div className="bg-white px-4 py-3.5 sm:px-6 sm:py-4 rounded-2xl border border-slate-200/70 shadow-[0_2px_12px_rgba(11,31,58,0.04)] flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] sm:text-xs font-medium text-slate-400 truncate">
            {formattedTodayDate}
          </div>
          <h1 className="text-lg sm:text-xl font-extrabold text-[#0B1F3A] tracking-tight leading-snug mt-0.5 truncate">
            {tr('Welcome back', 'خوش آمدید', 'Khush Amdeed')}
          </h1>
        </div>

        {/* Sleek Warm-Ivory Period Dropdown Pill */}
        <div className="relative flex items-center gap-2 bg-[#F6F5F0] hover:bg-[#EFECE3] border border-slate-200/80 px-3 py-2 rounded-xl transition-colors shrink-0 cursor-pointer">
          <Calendar className="w-3.5 h-3.5 text-[#0B1F3A] shrink-0 pointer-events-none" />
          <span className="text-xs font-bold text-[#0B1F3A] pointer-events-none whitespace-nowrap">
            {periodFilter === 'today' ? t('dash.today', 'Today') : periodFilter === 'week' ? t('dash.week', 'This Week') : periodFilter === 'month' ? t('dash.month', 'This Month') : t('dash.allTime', 'All Time')}
          </span>
          <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0 pointer-events-none" />
          <select
            aria-label={t('dash.period', 'Period')}
            value={periodFilter}
            onChange={(e) => {
              const val = e.target.value as 'today' | 'week' | 'month' | 'all';
              setPeriodFilter(val);
              try { localStorage.setItem('darzzy_dashboard_period_filter', val); } catch {}
            }}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          >
            <option value="all">{t('dash.allTime', 'All Time')}</option>
            <option value="today">{t('dash.today', 'Today')}</option>
            <option value="week">{t('dash.week', 'This Week')}</option>
            <option value="month">{t('dash.month', 'This Month')}</option>
          </select>
        </div>
      </div>

      {/* 4 EXECUTIVE KPI CARDS (2x2 Mobile, 4-Column Desktop) */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        {/* Card 1: Customers */}
        <div
          onClick={() => onNavigateTab('customers')}
          className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/70 shadow-[0_2px_10px_rgba(11,31,58,0.03)] hover:shadow-md hover:border-[#0B1F3A]/20 transition-all cursor-pointer group"
        >
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-3.5">
            <Users className="w-4.5 h-4.5 stroke-[2]" />
          </div>
          <div className="text-2xl sm:text-[28px] font-extrabold text-[#0B1F3A] tracking-tight leading-none tabular-nums">
            {totalCustomersCount}
          </div>
          <div className="text-xs font-medium text-slate-500 mt-1.5 truncate">
            {periodFilter === 'all' ? tr('Customers', 'کسٹمرز', 'Customers') : `${periodLabel} ${tr('Customers', 'کسٹمرز', 'Customers')}`}
          </div>
        </div>

        {/* Card 2: Total Orders */}
        <div
          onClick={() => onNavigateTab('orders')}
          className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/70 shadow-[0_2px_10px_rgba(11,31,58,0.03)] hover:shadow-md hover:border-[#0B1F3A]/20 transition-all cursor-pointer group"
        >
          <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3.5">
            <FileText className="w-4.5 h-4.5 stroke-[2]" />
          </div>
          <div className="text-2xl sm:text-[28px] font-extrabold text-[#0B1F3A] tracking-tight leading-none tabular-nums">
            {totalOrdersCount}
          </div>
          <div className="text-xs font-medium text-slate-500 mt-1.5 truncate">
            {periodFilter === 'all' ? t('dash.activeOrders', 'Total Orders') : `${periodLabel} ${tr('Orders', 'آرڈرز', 'Orders')}`}
          </div>
        </div>

        {/* Card 3: Total Income */}
        <div
          onClick={() => onNavigateTab('payments')}
          className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/70 shadow-[0_2px_10px_rgba(11,31,58,0.03)] hover:shadow-md hover:border-[#0B1F3A]/20 transition-all cursor-pointer group"
        >
          <div className="w-9 h-9 rounded-xl bg-amber-50 text-[#B8860B] flex items-center justify-center mb-3.5">
            <CreditCard className="w-4.5 h-4.5 stroke-[2]" />
          </div>
          <div className="flex items-baseline gap-1 text-[#0B1F3A] leading-none truncate">
            <span className="text-xs sm:text-sm font-semibold text-slate-500">Rs.</span>
            <span className="text-2xl sm:text-[28px] font-extrabold tracking-tight tabular-nums truncate">
              {totalIncome.toLocaleString()}
            </span>
          </div>
          <div className="text-xs font-medium text-slate-500 mt-1.5 truncate">
            {periodFilter === 'all' ? t('dash.totalIncome', 'Total Income') : `${periodLabel} ${t('dash.totalIncome', 'Income')}`}
          </div>
        </div>

        {/* Card 4: Repeat Customers */}
        <div
          onClick={() => onNavigateTab('customers')}
          className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/70 shadow-[0_2px_10px_rgba(11,31,58,0.03)] hover:shadow-md hover:border-[#0B1F3A]/20 transition-all cursor-pointer group"
        >
          <div className="w-9 h-9 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center mb-3.5">
            <RefreshCw className="w-4.5 h-4.5 stroke-[2]" />
          </div>
          <div className="text-2xl sm:text-[28px] font-extrabold text-[#0B1F3A] tracking-tight leading-none tabular-nums">
            {repeatPatronsCount}
          </div>
          <div className="text-xs font-medium text-slate-500 mt-1.5 truncate">
            {t('dash.repeatPatrons', 'Repeat Customers')}
          </div>
        </div>
      </div>

      {/* WORKER COMPLETED ORDERS ALERT FOR MAIN OWNER */}
      {workerCompletedItems.length > 0 && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 space-y-2.5 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-emerald-900">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="text-xs sm:text-sm font-bold">
                {tr(
                  `${workerCompletedItems.length} Order(s) Completed by Worker`,
                  `ورکر نے ${workerCompletedItems.length} آرڈر مکمل کر دیے ہیں`,
                  `Worker ne ${workerCompletedItems.length} order complete kar diye hain`
                )}
              </span>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="text-xs font-bold text-[#075B3A] hover:underline cursor-pointer"
            >
              {tr('View Orders', 'آرڈرز دیکھیں', 'Orders Dekhein')}
            </button>
          </div>
          <div className="flex flex-wrap gap-2">
            {workerCompletedItems.map(({ order, workerName, payText }) => (
              <div
                key={order.id}
                className="inline-flex flex-wrap items-center gap-2 bg-white border border-emerald-200 rounded-xl px-3 py-1.5 text-xs shadow-2xs"
              >
                <span className="font-mono font-bold text-[#0B1F3A]">
                  {order.orderNumber ? `HF-${String(order.orderNumber).padStart(3, '0')}` : 'Order'}
                </span>
                <span className="font-semibold text-slate-700">{order.customerName}</span>
                <span className="text-emerald-700 font-bold">✓ {workerName}</span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-50 text-[#0B1F3A] border border-amber-200">
                  {payText}
                </span>
                {onConfirmOrderComplete && (
                  <button
                    type="button"
                    onClick={() => onConfirmOrderComplete(order.id)}
                    className="px-2.5 py-0.5 rounded-lg bg-[#075B3A] hover:bg-[#064E31] text-white font-bold text-[11px] cursor-pointer"
                  >
                    {tr('Confirm Complete', 'مکمل کنفرم', 'Confirm Complete')}
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PROMINENT 3-BUTTON ACTION BAR (+ New Order, Add Customer, Measurement) */}
      <div className="grid grid-cols-3 gap-2.5 sm:gap-3.5">
        <button
          type="button"
          onClick={() => {
            const firstCustomer = customers[0];
            if (firstCustomer) {
              onQuickOrder(firstCustomer);
            } else {
              onOpenAddCustomer();
            }
          }}
          className="bg-[#0B1F3A] hover:bg-[#102B4F] text-white rounded-2xl py-3.5 px-2.5 sm:px-4 shadow-[0_6px_18px_rgba(11,31,58,0.16)] transition-all active:scale-[0.98] flex flex-col items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-5 h-5 text-[#E4B334] stroke-[2.4]" />
          <span className="text-[11px] sm:text-xs font-bold tracking-tight truncate max-w-full">
            {t('dash.newOrder', 'New Order')}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenAddCustomer}
          className="bg-white hover:bg-slate-50/90 text-[#0B1F3A] rounded-2xl py-3.5 px-2.5 sm:px-4 border border-slate-200/80 shadow-[0_2px_8px_rgba(11,31,58,0.03)] transition-all active:scale-[0.98] flex flex-col items-center justify-center gap-1.5 cursor-pointer"
        >
          <UserPlus className="w-5 h-5 text-[#0B1F3A] stroke-[1.9]" />
          <span className="text-[11px] sm:text-xs font-bold tracking-tight truncate max-w-full">
            {t('dash.addCustomer', 'Add Customer')}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('measurements')}
          className="bg-white hover:bg-slate-50/90 text-[#0B1F3A] rounded-2xl py-3.5 px-2.5 sm:px-4 border border-slate-200/80 shadow-[0_2px_8px_rgba(11,31,58,0.03)] transition-all active:scale-[0.98] flex flex-col items-center justify-center gap-1.5 cursor-pointer"
        >
          <Ruler className="w-5 h-5 text-[#0B1F3A] stroke-[1.9]" />
          <span className="text-[11px] sm:text-xs font-bold tracking-tight truncate max-w-full">
            {tr('Measurement', 'ناپ', 'Naap')}
          </span>
        </button>
      </div>

      {/* MIDDLE ANALYTICS ROW: Orders Status (Mobile First) + Orders Overview + Quick Links */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5">
        {/* Orders Status Donut Card */}
        <div className="order-1 lg:order-2 lg:col-span-5 bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/70 shadow-[0_2px_10px_rgba(11,31,58,0.03)] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-sm sm:text-base text-[#0B1F3A] tracking-tight">
              {t('dash.orderStatus', 'Orders Status')}
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="text-xs font-bold text-[#1D4ED8] hover:text-[#0B1F3A] transition-colors cursor-pointer"
            >
              {t('dash.viewAll', 'View all')}
            </button>
          </div>

          <div className="flex items-center justify-between gap-5 sm:gap-6 py-2">
            {/* Clean 2-Segment SVG Donut (Pending & Completed) */}
            <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="transparent"
                  stroke="#ECE8DF"
                  strokeWidth="12"
                />
                {completedOrders > 0 && (
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="transparent"
                    stroke="#10B981"
                    strokeWidth="12"
                    strokeDasharray={`${strokeCompleted} ${circumference}`}
                    strokeDashoffset="0"
                  />
                )}
                {pendingOrders > 0 && (
                  <circle
                    cx="50"
                    cy="50"
                    r={radius}
                    fill="transparent"
                    stroke="#D4AF37"
                    strokeWidth="12"
                    strokeDasharray={`${strokePending} ${circumference}`}
                    strokeDashoffset={`-${strokeCompleted}`}
                  />
                )}
              </svg>

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="text-2xl font-extrabold text-[#0B1F3A] leading-none tabular-nums">
                  {totalOrdersCount}
                </span>
                <span className="text-[11px] text-slate-400 font-medium mt-0.5">
                  {tr('orders', 'آرڈرز', 'orders')}
                </span>
              </div>
            </div>

            {/* Clean Aligned Legend Rows */}
            <div className="flex-1 space-y-3.5">
              <div className="flex items-center justify-between text-xs sm:text-sm">
                <div className="flex items-center gap-2.5 text-slate-600 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#D4AF37] shrink-0" />
                  <span>{t('dash.pending', 'Pending')}</span>
                </div>
                <span className="font-bold text-[#0B1F3A] tabular-nums">{pendingOrders}</span>
              </div>

              <div className="flex items-center justify-between text-xs sm:text-sm">
                <div className="flex items-center gap-2.5 text-slate-600 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#10B981] shrink-0" />
                  <span>{t('dash.completed', 'Completed')}</span>
                </div>
                <span className="font-bold text-[#0B1F3A] tabular-nums">{completedOrders}</span>
              </div>
            </div>
          </div>

          {/* Secondary Quick Shortcuts Strip */}
          <div className="grid grid-cols-3 gap-2 pt-4 mt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onOpenPaymentModal}
              className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-[#F7F6F2] hover:bg-[#EFECE3] text-[#0B1F3A] text-[11px] font-semibold transition cursor-pointer"
            >
              <CreditCard className="w-3.5 h-3.5 text-[#B8860B] shrink-0" />
              <span className="truncate">{tr('Payment', 'ادائیگی', 'Payment')}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('track-order')}
              className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-[#F7F6F2] hover:bg-[#EFECE3] text-[#0B1F3A] text-[11px] font-semibold transition cursor-pointer"
            >
              <PackageSearch className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span className="truncate">{t('dash.trackOrder', 'Track')}</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('reports')}
              className="flex items-center justify-center gap-1.5 py-2 px-2 rounded-xl bg-[#F7F6F2] hover:bg-[#EFECE3] text-[#0B1F3A] text-[11px] font-semibold transition cursor-pointer"
            >
              <BarChart2 className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              <span className="truncate">{t('nav.reports', 'Reports')}</span>
            </button>
          </div>
        </div>

        {/* Orders Overview Bar Chart Card */}
        <div className="order-2 lg:order-1 lg:col-span-7 bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/70 shadow-[0_2px_10px_rgba(11,31,58,0.03)] flex flex-col justify-between">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-bold text-sm sm:text-base text-[#0B1F3A] tracking-tight">
              {t('dash.ordersOverview', 'Orders Overview')}
            </h2>
            <span className="text-[11px] font-bold text-[#0B1F3A] bg-[#F6F5F0] border border-slate-200/80 px-2.5 py-1 rounded-lg">
              {periodLabel}
            </span>
          </div>

          <div className="relative pt-2">
            <div className="flex flex-col justify-between h-[125px] absolute left-0 right-0 pointer-events-none text-[10px] text-slate-400">
              {[8, 6, 4, 2, 0].map((val) => (
                <div key={val} className="flex items-center w-full">
                  <span className="w-4 text-right mr-2 tabular-nums">{val}</span>
                  <div className="flex-1 border-b border-slate-100" />
                </div>
              ))}
            </div>

            <div className="flex items-end justify-between pl-6 pr-2 h-[125px] z-10 relative">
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
                    {isHovered && (
                      <div className="absolute -top-9 bg-[#0B1F3A] text-white text-[10px] px-2.5 py-1 rounded-lg shadow-lg z-30 font-medium whitespace-nowrap animate-in fade-in duration-150">
                        {item.day}: {item.completed} {t('dash.completed', 'Completed')}, {item.pending} {t('dash.pending', 'Pending')}
                      </div>
                    )}

                    <div className="w-5 sm:w-7 flex flex-col justify-end rounded-t-md overflow-hidden transition-transform group-hover:scale-y-105 origin-bottom">
                      {item.pending > 0 && (
                        <div style={{ height: `${pendingH}px` }} className="w-full bg-[#D4AF37]" />
                      )}
                      {item.completed > 0 && (
                        <div style={{ height: `${completedH}px` }} className="w-full bg-[#0B1F3A]" />
                      )}
                    </div>

                    <span className="text-[10px] font-medium text-slate-500 mt-2 truncate max-w-[54px] text-center">
                      {item.day}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-start gap-5 pt-3.5 mt-2 border-t border-slate-100 text-[11px] font-semibold text-slate-600">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#0B1F3A]" />
              <span>{t('dash.completed', 'Completed')}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-[#D4AF37]" />
              <span>{t('dash.pending', 'Pending')}</span>
            </div>
          </div>
        </div>
      </div>

      {/* BOTTOM ROW (3 COLUMNS) Clean and Mobile-Responsive */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-12 gap-4 sm:gap-5">
        {/* Column 1: Recent Customers (~42% on desktop) */}
        <div className="lg:col-span-1 xl:col-span-5 bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/80 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3.5">
              <h2 className="font-bold text-sm text-[#0B1F3A]">{t('dash.recentCustomers', 'Recent Customers')}</h2>
              <button
                onClick={() => onNavigateTab('customers')}
                className="text-xs font-bold text-[#0B1F3A] hover:text-[#B8860B] flex items-center gap-0.5 cursor-pointer"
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
                            <span className="font-bold text-slate-900 group-hover:text-[#0B1F3A] truncate">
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
              <h2 className="font-bold text-sm text-[#0B1F3A]">{t('dash.recentOrders', 'Recent Orders')}</h2>
              <button
                onClick={() => onNavigateTab('orders')}
                className="text-xs font-bold text-[#0B1F3A] hover:text-[#B8860B] flex items-center gap-0.5 cursor-pointer"
              >
                <span>{t('dash.viewAll', 'View All')}</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Mobile View: Compact Card List */}
            <div className="block sm:hidden divide-y divide-slate-100">
              {recentOrdersList.map((order) => (
                <div
                  key={order.uid}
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
                        {order.workerName && (
                          <span className={`ml-1.5 font-bold ${order.workerCompleted ? 'text-emerald-700' : 'text-[#0B1F3A]'}`}>
                            · {order.workerCompleted ? `✓ ${order.workerName}` : `👷 ${order.workerName}`}
                          </span>
                        )}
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
                    <tr key={order.uid} className="hover:bg-slate-50/70 transition-colors">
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
                      <td className="py-2.5 px-2.5 text-slate-700 font-medium text-[11px] truncate max-w-[105px]" title={order.item}>
                        <div className="truncate">{order.item}</div>
                        {order.workerName && (
                          <div className={`text-[10px] font-bold truncate ${order.workerCompleted ? 'text-emerald-700' : 'text-slate-500'}`}>
                            {order.workerCompleted ? `✓ ${order.workerName}` : `👷 ${order.workerName}`}
                          </div>
                        )}
                      </td>
                      <td className="py-2.5 px-2.5 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border whitespace-nowrap ${order.statusClass}`}>
                          {order.status}
                        </span>
                      </td>
                      <td className="py-2.5 px-2.5 text-right relative">
                        <button
                          onClick={() => setActiveOrderMenu(activeOrderMenu === order.uid ? null : order.uid)}
                          className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100"
                        >
                          <MoreHorizontal className="w-3.5 h-3.5" />
                        </button>

                        {activeOrderMenu === order.uid && (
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
