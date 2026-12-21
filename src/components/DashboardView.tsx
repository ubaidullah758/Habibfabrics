import React, { useState, useMemo } from 'react';
import {
  Users,
  FileText,
  Ruler,
  BarChart2,
  UserPlus,
  CreditCard,
  PackageSearch,
  Calendar,
  Plus,
  RefreshCw,
  ChevronDown,
  ChevronRight,
  CheckCircle2,
} from 'lucide-react';
import {
  Customer,
  ActiveTab,
  WorkshopProfile,
  TailoringOrder,
  PaymentRecord,
  StaffMember,
  StaffAssignment,
} from '../types';
import { useLanguage } from '../context/LanguageContext';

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
  subscription?: { plan_id: string; customer_limit: number | null; monthly_order_limit: number | null };
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  customers,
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

  const isDateInPeriod = (
    dateVal: string | Date | undefined | null,
    period: 'today' | 'week' | 'month' | 'all'
  ): boolean => {
    if (period === 'all') return true;
    const d = parseFlexibleDate(dateVal);
    if (!d) return false;

    const now = new Date();
    if (period === 'today') {
      return (
        d.getFullYear() === now.getFullYear() &&
        d.getMonth() === now.getMonth() &&
        d.getDate() === now.getDate()
      );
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

  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      if (periodFilter === 'all') return true;
      return isDateInPeriod(c.createdAt || c.lastVisitDate, periodFilter);
    });
  }, [customers, periodFilter]);

  const filteredOrders = useMemo(
    () => orders.filter((o) => isDateInPeriod(o.date, periodFilter)),
    [orders, periodFilter]
  );

  const filteredPayments = useMemo(
    () => payments.filter((p) => isDateInPeriod(p.date, periodFilter)),
    [payments, periodFilter]
  );

  const totalCustomersCount = periodFilter === 'all' ? customers.length : filteredCustomers.length;
  const totalOrdersCount = filteredOrders.length;
  const totalIncome = useMemo(
    () => filteredPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0),
    [filteredPayments]
  );
  const completedOrders = useMemo(
    () => filteredOrders.filter((o) => o.status === 'Completed').length,
    [filteredOrders]
  );
  const pendingOrders = Math.max(0, totalOrdersCount - completedOrders);
  const repeatPatronsCount = useMemo(
    () => (periodFilter === 'all' ? customers : filteredCustomers).filter((c) => (c.orderCount || 0) >= 2).length,
    [periodFilter, customers, filteredCustomers]
  );

  // Donut chart calculations (Pending & Completed)
  const radius = 36;
  const circumference = 2 * Math.PI * radius;
  const completedPct = totalOrdersCount ? (completedOrders / totalOrdersCount) * 100 : 0;
  const pendingPct = totalOrdersCount ? (pendingOrders / totalOrdersCount) * 100 : 0;
  const strokeCompleted = (completedPct / 100) * circumference;
  const strokePending = (pendingPct / 100) * circumference;

  // Dynamic bar chart data adapting to period
  const barChartData = useMemo(() => {
    if (periodFilter === 'today') {
      const todayOrders = orders.filter((o) => isDateInPeriod(o.date, 'today'));
      const slots = [
        { label: tr('Morning', 'صبح', 'Subah'), start: 6, end: 12 },
        { label: tr('Afternoon', 'دوپہر', 'Dopahar'), start: 12, end: 16 },
        { label: tr('Evening', 'شام', 'Shaam'), start: 16, end: 20 },
        { label: tr('Night', 'رات', 'Raat'), start: 20, end: 24 },
      ];
      return slots.map((s) => {
        const slotOrders = todayOrders.filter((o) => {
          const d = parseFlexibleDate(o.date);
          if (!d) return false;
          const h = d.getHours();
          return h >= s.start && h < s.end;
        });
        return {
          day: s.label,
          completed: slotOrders.filter((o) => o.status === 'Completed').length,
          pending: slotOrders.filter((o) => o.status !== 'Completed').length,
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
      return weeks.map((w) => {
        const wOrders = orders.filter((o) => {
          const d = parseFlexibleDate(o.date);
          if (!d) return false;
          const diffDays = (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
          return diffDays >= w.endDays && diffDays <= w.startDays;
        });
        return {
          day: w.label,
          completed: wOrders.filter((o) => o.status === 'Completed').length,
          pending: wOrders.filter((o) => o.status !== 'Completed').length,
        };
      });
    }

    if (periodFilter === 'all') {
      const months = Array.from({ length: 6 }, (_, i) => {
        const d = new Date();
        d.setMonth(d.getMonth() - (5 - i));
        return d;
      });
      return months.map((m) => {
        const mYear = m.getFullYear();
        const mMonth = m.getMonth();
        const mOrders = orders.filter((o) => {
          const d = parseFlexibleDate(o.date);
          if (!d) return false;
          return d.getFullYear() === mYear && d.getMonth() === mMonth;
        });
        return {
          day: m.toLocaleDateString('en-PK', { month: 'short' }),
          completed: mOrders.filter((o) => o.status === 'Completed').length,
          pending: mOrders.filter((o) => o.status !== 'Completed').length,
        };
      });
    }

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
        completed: dayOrders.filter((o) => o.status === 'Completed').length,
        pending: dayOrders.filter((o) => o.status !== 'Completed').length,
      };
    });
  }, [periodFilter, orders, tr]);

  const peakOrderCount = Math.max(0, ...barChartData.map((item) => item.completed + item.pending));
  const yMax = Math.max(8, Math.ceil(peakOrderCount / 4) * 4);
  const yStep = yMax / 4;
  const yTicks = [yMax, yStep * 3, yStep * 2, yStep, 0];

  const periodLabel =
    periodFilter === 'today'
      ? t('dash.today', 'Today')
      : periodFilter === 'week'
        ? t('dash.week', 'This Week')
        : periodFilter === 'month'
          ? t('dash.month', 'This Month')
          : t('dash.allTime', 'All Time');

  const workerCompletedItems = useMemo(
    () =>
      orders
        .map((order) => {
          if (order.status === 'Completed') return null;
          const doneAssign = assignments.find((a) => a.orderId === order.id && a.status === 'Completed');
          if (!doneAssign) return null;
          const workerObj = staff.find((s) => s.id === doneAssign.staffId);
          const suits = order.items?.length
            ? order.items.reduce((s, i) => s + (Number(i.qty) || 1), 0)
            : 1;
          const payType = workerObj?.payType || 'Monthly Salary';
          const payRate = Number(workerObj?.payRate || 0);
          const payText =
            payType === 'Monthly Salary'
              ? `${payRate.toLocaleString()}/mo`
              : `${(payRate * suits).toLocaleString()}`;
          return {
            order,
            workerName: workerObj?.name || doneAssign.staffName || 'Worker',
            payText,
          };
        })
        .filter(Boolean) as { order: TailoringOrder; workerName: string; payText: string }[],
    [orders, assignments, staff]
  );

  const formattedTodayDate = new Intl.DateTimeFormat(isUrdu ? 'ur-PK' : 'en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  const recentCustomersList = useMemo(
    () =>
      customers.slice(0, 4).map((c) => {
        const clean = (c.name || '').trim();
        const parts = clean.split(/\s+/).filter(Boolean);
        const initials =
          parts.length >= 2
            ? (parts[0][0] + parts[1][0]).toUpperCase()
            : (clean[0] || 'C').toUpperCase();
        return {
          customer: c,
          id: c.id,
          name: c.name,
          initials,
          mobile: c.mobile,
          orders: Number(c.orderCount || 0),
        };
      }),
    [customers]
  );

  const recentOrdersList = useMemo(
    () =>
      orders.slice(0, 4).map((order, idx) => {
        const activeAssign = assignments.find(
          (a) => a.orderId === order.id && a.status !== 'Handed Over'
        );
        const workerObj = activeAssign ? staff.find((s) => s.id === activeAssign.staffId) : undefined;
        const workerName = workerObj?.name || activeAssign?.staffName || '';
        const isCompleted = order.status === 'Completed';
        return {
          uid: order.id || String(idx),
          code: order.orderNumber ? `HF-${String(order.orderNumber).padStart(3, '0')}` : '—',
          customerName: order.customerName,
          item: order.garment || tr('Tailoring Order', 'سلائی آرڈر', 'Silai Order'),
          status: isCompleted ? t('dash.completed', 'Completed') : t('dash.pending', 'Pending'),
          statusClass: isCompleted
            ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
            : 'bg-amber-50 text-amber-800 border-amber-200/80',
          workerName,
          workerCompleted: Boolean(activeAssign && activeAssign.status === 'Completed'),
        };
      }),
    [orders, assignments, staff, t, tr]
  );

  const todaysActivities = useMemo(
    () =>
      [
        ...orders
          .filter((o) => o.status !== 'Completed')
          .slice(0, 2)
          .map((o) => ({
            time: o.dueDate || o.date || tr('Pending', 'زیر التواء', 'Pending'),
            title: `${o.customerName} — ${o.garment || tr('Order', 'آرڈر', 'Order')}`,
            sub: o.orderNumber ? `HF-${String(o.orderNumber).padStart(3, '0')}` : undefined,
            icon: FileText,
            iconBg: 'bg-amber-50 text-amber-700',
          })),
        ...payments.slice(0, 4).map((p) => ({
          time: p.date,
          title: `${tr('Payment received', 'ادائیگی وصول', 'Payment wasool')} — ${p.customerName}`,
          sub: `${Number(p.amount || 0).toLocaleString()}${p.orderNumber ? ` · HF-${String(p.orderNumber).padStart(3, '0')}` : ''}`,
          icon: CreditCard,
          iconBg: 'bg-emerald-50 text-emerald-700',
        })),
      ].slice(0, 4),
    [orders, payments, tr]
  );

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-4 sm:space-y-5 animate-in fade-in duration-200">
      {/* Greeting & Period Filter Card */}
      <div className="bg-white px-4 py-3.5 sm:px-6 sm:py-4 rounded-2xl border border-slate-200/70 shadow-[0_2px_12px_rgba(11,31,58,0.04)] flex items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[11px] sm:text-xs font-medium text-slate-400 truncate">
            {formattedTodayDate}
          </div>
          <h1 className="text-lg sm:text-xl font-extrabold text-[#0B1F3A] tracking-tight leading-snug mt-0.5 truncate">
            {tr('Welcome back', 'خوش آمدید', 'Khush Amdeed')}
          </h1>
        </div>

        <div className="relative flex items-center gap-2 bg-[#F6F5F0] hover:bg-[#EFECE3] border border-slate-200/80 px-3 py-2 rounded-xl transition-colors shrink-0 cursor-pointer">
          <Calendar className="w-3.5 h-3.5 text-[#0B1F3A] shrink-0 pointer-events-none" />
          <span className="text-xs font-bold text-[#0B1F3A] pointer-events-none whitespace-nowrap">
            {periodLabel}
          </span>
          <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0 pointer-events-none" />
          <select
            aria-label={t('dash.period', 'Period')}
            value={periodFilter}
            onChange={(e) => {
              const val = e.target.value as 'today' | 'week' | 'month' | 'all';
              setPeriodFilter(val);
              try {
                localStorage.setItem('darzzy_dashboard_period_filter', val);
              } catch {}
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

      {/* 4 KPI Cards (Exact Icons & Stacked Layout, NO Rs. on Total Income) */}
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <div
          onClick={() => onNavigateTab('customers')}
          className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/70 shadow-[0_2px_10px_rgba(11,31,58,0.03)] hover:shadow-md hover:border-[#0B1F3A]/20 transition-all cursor-pointer"
        >
          <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center mb-3.5">
            <Users className="w-4.5 h-4.5 stroke-[2]" />
          </div>
          <div className="text-2xl sm:text-[28px] font-extrabold text-[#0B1F3A] tracking-tight leading-none tabular-nums">
            {totalCustomersCount}
          </div>
          <div className="text-xs font-medium text-slate-500 mt-1.5 truncate">
            {periodFilter === 'all'
              ? tr('Customers', 'کسٹمرز', 'Customers')
              : `${periodLabel} ${tr('Customers', 'کسٹمرز', 'Customers')}`}
          </div>
        </div>

        <div
          onClick={() => onNavigateTab('orders')}
          className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/70 shadow-[0_2px_10px_rgba(11,31,58,0.03)] hover:shadow-md hover:border-[#0B1F3A]/20 transition-all cursor-pointer"
        >
          <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-3.5">
            <FileText className="w-4.5 h-4.5 stroke-[2]" />
          </div>
          <div className="text-2xl sm:text-[28px] font-extrabold text-[#0B1F3A] tracking-tight leading-none tabular-nums">
            {totalOrdersCount}
          </div>
          <div className="text-xs font-medium text-slate-500 mt-1.5 truncate">
            {periodFilter === 'all'
              ? t('dash.activeOrders', 'Total Orders')
              : `${periodLabel} ${tr('Orders', 'آرڈرز', 'Orders')}`}
          </div>
        </div>

        <div
          onClick={() => onNavigateTab('payments')}
          className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/70 shadow-[0_2px_10px_rgba(11,31,58,0.03)] hover:shadow-md hover:border-[#0B1F3A]/20 transition-all cursor-pointer"
        >
          <div className="w-9 h-9 rounded-xl bg-amber-50 text-[#B8860B] flex items-center justify-center mb-3.5">
            <CreditCard className="w-4.5 h-4.5 stroke-[2]" />
          </div>
          <div className="text-2xl sm:text-[28px] font-extrabold text-[#0B1F3A] tracking-tight leading-none tabular-nums truncate">
            {totalIncome.toLocaleString()}
          </div>
          <div className="text-xs font-medium text-slate-500 mt-1.5 truncate">
            {periodFilter === 'all'
              ? t('dash.totalIncome', 'Total Income')
              : `${periodLabel} ${t('dash.totalIncome', 'Income')}`}
          </div>
        </div>

        <div
          onClick={() => onNavigateTab('customers')}
          className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/70 shadow-[0_2px_10px_rgba(11,31,58,0.03)] hover:shadow-md hover:border-[#0B1F3A]/20 transition-all cursor-pointer"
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

      {/* Slim Worker Completed Alert (only visible when worker marks an order complete) */}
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

      {/* 3-Button Action Bar (Clean Compact White Cards) */}
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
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
          className="bg-white hover:bg-slate-50/90 text-[#0B1F3A] rounded-xl py-2.5 px-2 sm:px-3 border border-slate-200/80 shadow-[0_2px_8px_rgba(11,31,58,0.03)] transition-all active:scale-[0.98] flex flex-col items-center justify-center gap-1 cursor-pointer"
        >
          <Plus className="w-4 h-4 text-[#C89214] stroke-[2.4]" />
          <span className="text-[11px] sm:text-xs font-bold tracking-tight truncate max-w-full">
            {t('dash.newOrder', 'New Order')}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenAddCustomer}
          className="bg-white hover:bg-slate-50/90 text-[#0B1F3A] rounded-xl py-2.5 px-2 sm:px-3 border border-slate-200/80 shadow-[0_2px_8px_rgba(11,31,58,0.03)] transition-all active:scale-[0.98] flex flex-col items-center justify-center gap-1 cursor-pointer"
        >
          <UserPlus className="w-4 h-4 text-[#0B1F3A] stroke-[1.9]" />
          <span className="text-[11px] sm:text-xs font-bold tracking-tight truncate max-w-full">
            {t('dash.addCustomer', 'Add Customer')}
          </span>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('measurements')}
          className="bg-white hover:bg-slate-50/90 text-[#0B1F3A] rounded-xl py-2.5 px-2 sm:px-3 border border-slate-200/80 shadow-[0_2px_8px_rgba(11,31,58,0.03)] transition-all active:scale-[0.98] flex flex-col items-center justify-center gap-1 cursor-pointer"
        >
          <Ruler className="w-4 h-4 text-[#0B1F3A] stroke-[1.9]" />
          <span className="text-[11px] sm:text-xs font-bold tracking-tight truncate max-w-full">
            {tr('Measurement', 'ناپ', 'Naap')}
          </span>
        </button>
      </div>

      {/* Orders Overview (Left Bar Chart) + Orders Status (Right Donut + Quick Pills) */}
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
              {t('dash.viewAll', 'View All')}
            </button>
          </div>

          <div className="flex items-center justify-between gap-5 sm:gap-6 py-2">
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
              <span className="truncate">{t('dash.trackOrder', 'Track Order')}</span>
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

          <div className="relative pt-2 pb-5">
            {/* Gridlines & Y-Axis Ticks (aligned accurately from 0 to yMax) */}
            <div className="relative h-[124px]">
              <div className="flex flex-col justify-between h-full absolute inset-0 pointer-events-none text-[10px] text-slate-400">
                {yTicks.map((val) => (
                  <div key={val} className="flex items-center w-full leading-none">
                    <span className="w-5 text-end pe-2 tabular-nums">{val}</span>
                    <div className="flex-1 border-b border-slate-100" />
                  </div>
                ))}
              </div>

              {/* Bars */}
              <div className="flex items-end justify-between ps-6 pe-2 h-full relative z-10 pb-[5px] pt-[5px]">
                {barChartData.map((item, idx) => {
                  const total = item.completed + item.pending;
                  const completedPctH = (item.completed / yMax) * 100;
                  const pendingPctH = (item.pending / yMax) * 100;
                  const isHovered = hoveredBarIndex === idx;

                  return (
                    <div
                      key={item.day}
                      className="flex flex-col items-center justify-end flex-1 h-full cursor-pointer group relative"
                      onMouseEnter={() => setHoveredBarIndex(idx)}
                      onMouseLeave={() => setHoveredBarIndex(null)}
                    >
                      {isHovered && (
                        <div className="absolute -top-8 bg-[#0B1F3A] text-white text-[10px] px-2.5 py-1 rounded-lg shadow-lg z-30 font-medium whitespace-nowrap">
                          {item.day}: {item.completed} {t('dash.completed', 'Completed')}, {item.pending}{' '}
                          {t('dash.pending', 'Pending')}
                        </div>
                      )}

                      {total > 0 && (
                        <div
                          style={{ height: `${Math.min(100, completedPctH + pendingPctH)}%` }}
                          className="w-5 sm:w-7 flex flex-col justify-end rounded-t-md overflow-hidden transition-transform group-hover:scale-y-105 origin-bottom"
                        >
                          {item.pending > 0 && (
                            <div
                              style={{ height: `${(item.pending / total) * 100}%` }}
                              className="w-full bg-[#D4AF37]"
                            />
                          )}
                          {item.completed > 0 && (
                            <div
                              style={{ height: `${(item.completed / total) * 100}%` }}
                              className="w-full bg-[#0B1F3A]"
                            />
                          )}
                        </div>
                      )}

                      <span className="text-[10px] font-medium text-slate-500 absolute -bottom-5 truncate max-w-[54px] text-center">
                        {item.day}
                      </span>
                    </div>
                  );
                })}
              </div>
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

      {/* Neat & Spacious Bottom Section: 2-Column Recent Lists (No Horizontal Scrollbars) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
        {/* Recent Customers */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/70 shadow-[0_2px_10px_rgba(11,31,58,0.03)]">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="font-bold text-sm sm:text-base text-[#0B1F3A] tracking-tight">
              {t('dash.recentCustomers', 'Recent Customers')}
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('customers')}
              className="inline-flex items-center gap-0.5 text-xs font-bold text-[#1D4ED8] hover:text-[#0B1F3A] transition-colors cursor-pointer"
            >
              <span>{t('dash.viewAll', 'View All')}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentCustomersList.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {recentCustomersList.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectCustomer(c.customer)}
                  className="w-full py-2.5 px-1.5 -mx-1.5 rounded-xl hover:bg-slate-50/90 transition-colors flex items-center justify-between gap-3 text-start cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <div className="w-9 h-9 rounded-full bg-[#0B1F3A] text-white font-bold text-xs flex items-center justify-center shrink-0">
                      {c.initials}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs sm:text-sm font-bold text-[#0B1F3A] truncate">
                        {c.name}
                      </div>
                      <div dir="ltr" className="text-[11px] font-medium text-slate-400 tabular-nums truncate text-start mt-0.5">
                        {c.mobile || '—'}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-2 py-0.5 rounded-full bg-[#F1F3F6] text-[#0B1F3A] text-[11px] font-semibold whitespace-nowrap">
                      {c.orders} {c.orders === 1 ? tr('Order', 'آرڈر', 'Order') : tr('Orders', 'آرڈرز', 'Orders')}
                    </span>
                    <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold whitespace-nowrap">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                      {tr('Active', 'فعال', 'Active')}
                    </span>
                    <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center text-xs font-medium text-slate-400">
              {tr('No customers yet', 'ابھی تک کوئی کسٹمر درج نہیں', 'Abhi tak koi customer nahi')}
            </div>
          )}
        </div>

        {/* Recent Orders */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/70 shadow-[0_2px_10px_rgba(11,31,58,0.03)]">
          <div className="flex items-center justify-between mb-3.5">
            <h2 className="font-bold text-sm sm:text-base text-[#0B1F3A] tracking-tight">
              {t('dash.recentOrders', 'Recent Orders')}
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="inline-flex items-center gap-0.5 text-xs font-bold text-[#1D4ED8] hover:text-[#0B1F3A] transition-colors cursor-pointer"
            >
              <span>{t('dash.viewAll', 'View All')}</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {recentOrdersList.length > 0 ? (
            <div className="divide-y divide-slate-100">
              {recentOrdersList.map((order) => (
                <button
                  key={order.uid}
                  type="button"
                  onClick={() => onNavigateTab('orders')}
                  className="w-full py-2.5 px-1.5 -mx-1.5 rounded-xl hover:bg-slate-50/90 transition-colors flex items-center justify-between gap-3 text-start cursor-pointer"
                >
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span
                      dir="ltr"
                      className="px-2 py-1 rounded-lg bg-[#F1F3F6] text-[#0B1F3A] font-mono font-bold text-[11px] shrink-0"
                    >
                      {order.code}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs sm:text-sm font-bold text-[#0B1F3A] truncate">
                        {order.customerName}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">
                        {order.item}
                        {order.workerName && (
                          <span
                            className={`ms-1.5 font-semibold ${
                              order.workerCompleted ? 'text-emerald-700' : 'text-slate-500'
                            }`}
                          >
                            · {order.workerCompleted ? `✓ ${order.workerName}` : order.workerName}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border whitespace-nowrap shrink-0 ${order.statusClass}`}
                  >
                    {order.status}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="py-8 text-center text-xs font-medium text-slate-400">
              {tr('No orders yet', 'ابھی تک کوئی آرڈر نہیں', 'Abhi tak koi order nahi')}
            </div>
          )}
        </div>
      </div>

      {/* Full-Width Clean Today's Activity Card */}
      <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/70 shadow-[0_2px_10px_rgba(11,31,58,0.03)]">
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="font-bold text-sm sm:text-base text-[#0B1F3A] tracking-tight">
            {tr("Today's Activity", 'آج کی سرگرمی', 'Aaj Ki Sargarmi')}
          </h2>
          <button
            type="button"
            onClick={() => onNavigateTab('orders')}
            className="inline-flex items-center gap-0.5 text-xs font-bold text-[#1D4ED8] hover:text-[#0B1F3A] transition-colors cursor-pointer"
          >
            <span>{t('dash.viewAll', 'View All')}</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {todaysActivities.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {todaysActivities.map((act, index) => {
              const Icon = act.icon;
              return (
                <div
                  key={index}
                  className="flex items-center gap-3 p-3 rounded-xl bg-[#FAFBFD] border border-slate-200/60 min-w-0"
                >
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${act.iconBg}`}
                  >
                    <Icon className="w-4 h-4 stroke-[2]" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-medium text-slate-400">{act.time}</div>
                    <div className="text-xs sm:text-sm font-bold text-[#0B1F3A] leading-snug truncate">
                      {act.title}
                    </div>
                  </div>
                  {act.sub && (
                    <span className="text-xs font-bold text-[#0B1F3A] tabular-nums shrink-0 bg-white border border-slate-200/70 px-2.5 py-1 rounded-lg">
                      {act.sub}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="py-6 text-center text-xs font-medium text-slate-400">
            {tr('No activity yet', 'آج کوئی سرگرمی نہیں', 'Aaj koi sargarmi nahi')}
          </div>
        )}
      </div>
    </div>
  );
};
