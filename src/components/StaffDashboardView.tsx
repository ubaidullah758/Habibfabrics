import React, { useMemo, useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  ChevronDown,
  Clock3,
  LogOut,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import {
  Customer,
  StaffAssignment,
  StaffMember,
  StaffPayment,
  TailoringOrder,
  WorkshopProfile,
} from '../types';
import { useLanguage } from '../context/LanguageContext';

interface Props {
  staff: StaffMember[];
  assignments: StaffAssignment[];
  staffPayments?: StaffPayment[];
  orders: TailoringOrder[];
  customers?: Customer[];
  currentStaffId: string;
  workshop: WorkshopProfile;
  onUpdateAssignment: (id: string, changes: Partial<StaffAssignment>) => Promise<void>;
  onLogout: () => Promise<void>;
  onRefresh?: () => Promise<void>;
}

type PeriodMode = 'monthly' | 'annual' | 'all';

const money = (n: number) => Number(n || 0).toLocaleString('en-PK');
const currentYear = new Date().getFullYear();
const monthNames = Array.from({ length: 12 }, (_, i) =>
  new Intl.DateTimeFormat('en-PK', { month: 'long' }).format(new Date(2020, i, 1))
);

const parseAnyDate = (value?: string) => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
};

const inSelectedPeriod = (value: string | undefined, mode: PeriodMode, month: number, year: number) => {
  if (mode === 'all') return true;
  const d = parseAnyDate(value);
  if (!d) return false;
  if (mode === 'annual') return d.getFullYear() === year;
  return d.getFullYear() === year && d.getMonth() === month;
};

export const StaffDashboardView: React.FC<Props> = ({
  staff,
  assignments,
  staffPayments = [],
  orders,
  customers = [],
  currentStaffId,
  workshop,
  onUpdateAssignment,
  onLogout,
  onRefresh,
}) => {
  const { tr, isRTL } = useLanguage();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [periodMode, setPeriodMode] = useState<PeriodMode>('monthly');
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth());
  const [selectedYear, setSelectedYear] = useState(currentYear);

  const me = staff.find(
    (s) =>
      (currentStaffId && s.id === currentStaffId) ||
      (workshop.staffId && s.id === workshop.staffId) ||
      (currentStaffId && s.phone && s.phone.replace(/\D/g, '') === currentStaffId.replace(/\D/g, '')) ||
      (workshop.phone && s.phone && s.phone.replace(/\D/g, '') === workshop.phone.replace(/\D/g, '')) ||
      (workshop.mobile && s.phone && s.phone.replace(/\D/g, '') === workshop.mobile.replace(/\D/g, '')) ||
      (workshop.ownerName && s.name && s.name.toLowerCase().trim() === workshop.ownerName.toLowerCase().trim()) ||
      (workshop.staffName && s.name && s.name.toLowerCase().trim() === workshop.staffName.toLowerCase().trim())
  );

  const effectiveStaffId = currentStaffId || me?.id || workshop.staffId || workshop.currentStaffId || '';
  const myStaffName = me?.name || workshop.staffName || workshop.ownerName || '';

  const myAssignments = useMemo(() => {
    const list: StaffAssignment[] = [];
    const seenIds = new Set<string>();

    assignments.forEach((a) => {
      if (a.status === 'Handed Over') return;
      const isMatch =
        (effectiveStaffId && a.staffId === effectiveStaffId) ||
        (me?.id && a.staffId === me.id) ||
        (myStaffName && a.staffName && a.staffName.toLowerCase().trim() === myStaffName.toLowerCase().trim());
      if (isMatch && !seenIds.has(a.id)) {
        list.push(a);
        seenIds.add(a.id);
      }
    });

    const assignedOrderIds = new Set(list.map((a) => a.orderId));
    orders.forEach((o) => {
      const oAssignedId = (o as any).assignedStaffId;
      const oAssignedName = (o as any).assignedStaffName;
      const isOrderAssigned =
        (effectiveStaffId && oAssignedId === effectiveStaffId) ||
        (me?.id && oAssignedId === me.id) ||
        (myStaffName && oAssignedName && oAssignedName.toLowerCase().trim() === myStaffName.toLowerCase().trim());
      if (isOrderAssigned && !assignedOrderIds.has(o.id)) {
        list.push({
          id: `syn_${o.id}`,
          orderId: o.id,
          staffId: effectiveStaffId || me?.id || '',
          staffName: myStaffName || me?.name || '',
          workType: (o as any).workType || 'Full Order',
          status: o.status === 'Completed' ? 'Completed' : 'Pending',
          assignedAt: o.date || new Date().toISOString(),
          completedAt: o.status === 'Completed' ? o.date || new Date().toISOString() : undefined,
        });
        assignedOrderIds.add(o.id);
      }
    });

    return list;
  }, [assignments, orders, effectiveStaffId, me, myStaffName]);

  const myPayments = useMemo(
    () =>
      staffPayments.filter(
        (p) =>
          (effectiveStaffId && p.staffId === effectiveStaffId) ||
          (me?.id && p.staffId === me.id)
      ),
    [staffPayments, effectiveStaffId, me]
  );

  const orderMap = useMemo(() => new Map(orders.map((o) => [o.id, o])), [orders]);
  const customerMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);

  const getSuitCountForOrder = (orderId: string) => {
    const ord = orderMap.get(orderId);
    if (ord?.items && ord.items.length > 0) {
      return ord.items.reduce((s, i) => s + (Number(i.qty) || 1), 0);
    }
    return 1;
  };

  const periodStats = useMemo(() => {
    const periodAssignments = myAssignments.filter((a) =>
      inSelectedPeriod(a.completedAt || a.assignedAt, periodMode, selectedMonth, selectedYear)
    );
    const isAssignDone = (a: StaffAssignment) => {
      if (a.status === 'Completed') return true;
      const ord = orderMap.get(a.orderId);
      return ord?.status === 'Completed';
    };
    const periodPending = periodAssignments.filter((a) => !isAssignDone(a));
    const periodDone = periodAssignments.filter(isAssignDone);
    const suitsCompleted = periodDone.reduce((sum, a) => sum + getSuitCountForOrder(a.orderId), 0);
    const pendingSuits = periodPending.reduce((sum, a) => sum + getSuitCountForOrder(a.orderId), 0);

    const periodPayments = myPayments.filter((p) =>
      inSelectedPeriod(p.paymentDate, periodMode, selectedMonth, selectedYear)
    );
    const receivedAmount = periodPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0);

    const rate = Number(me?.payRate || 0);
    const payType = me?.payType || 'Monthly Salary';

    let earnedAmount = 0;
    if (payType === 'Monthly Salary') {
      if (periodMode === 'monthly') {
        earnedAmount = rate;
      } else {
        const activeMonths = new Set<string>();
        periodDone.forEach((a) => {
          const d = parseAnyDate(a.completedAt || a.assignedAt);
          if (d) activeMonths.add(`${d.getFullYear()}-${d.getMonth()}`);
        });
        periodPayments.forEach((p) => {
          const d = parseAnyDate(p.paymentDate);
          if (d) activeMonths.add(`${d.getFullYear()}-${d.getMonth()}`);
        });
        earnedAmount = activeMonths.size * rate;
      }
    } else {
      earnedAmount = suitsCompleted * rate;
    }

    const balanceAmount = Math.max(0, earnedAmount - receivedAmount);

    return {
      totalOrders: periodAssignments.length,
      pendingCount: periodPending.length,
      doneCount: periodDone.length,
      suitsCompleted,
      pendingSuits,
      earnedAmount,
      receivedAmount,
      balanceAmount,
      rate,
      payType,
      periodPayments,
    };
  }, [myAssignments, myPayments, periodMode, selectedMonth, selectedYear, me, orderMap]);

  const allDone = myAssignments.filter((a) => a.status === 'Completed');

  const years = useMemo(() => {
    const ys = new Set<number>([currentYear]);
    myAssignments.forEach((a) => {
      const d = parseAnyDate(a.completedAt || a.assignedAt);
      if (d) ys.add(d.getFullYear());
    });
    myPayments.forEach((p) => {
      const d = parseAnyDate(p.paymentDate);
      if (d) ys.add(d.getFullYear());
    });
    return Array.from(ys).sort((a, b) => b - a);
  }, [myAssignments, myPayments]);

  const handle = async (id: string, changes: Partial<StaffAssignment>, message: string) => {
    setBusyId(id);
    setNotice('');
    try {
      await onUpdateAssignment(id, changes);
      setNotice(message);
    } catch (e: any) {
      setNotice(e?.message || 'Action could not be completed.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      dir={isRTL ? 'rtl' : 'ltr'}
      className="premium-app-shell min-h-screen bg-[#F6F7FA] text-[#0B1F3A]"
      style={{ fontFamily: "'Plus Jakarta Sans',system-ui,sans-serif" }}
    >
      {/* Clean Minimal Header */}
      <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200/75 px-4 sm:px-6 lg:px-8 py-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/habib-fabrics-icon.svg"
              alt="HABIB FABRICS"
              className="w-10 h-10 rounded-xl object-cover border border-[#C89214]/60 shrink-0"
            />
            <div className="min-w-0">
              <p className="font-extrabold text-sm sm:text-base truncate text-[#0B1F3A] leading-tight">
                {workshop.shopName || 'Habib Fabrics'}
              </p>
              <p className="text-[11px] font-semibold text-[#C89214] truncate">
                {tr('Worker Account', 'ورکر اکاؤنٹ', 'Worker Account')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                className="w-9 h-9 rounded-full border border-slate-200 bg-white hover:bg-slate-50 flex items-center justify-center cursor-pointer text-[#0B1F3A]"
                title={tr('Refresh', 'ریفریش', 'Refresh')}
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F4F5F7] hover:bg-slate-200 text-[#0B1F3A] text-xs font-bold cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{tr('Logout', 'لاگ آؤٹ', 'Logout')}</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-5">
        {/* Clean Worker Identity & Period Bar */}
        <div className="bg-white rounded-2xl border border-slate-200/75 shadow-[0_2px_10px_rgba(11,31,58,0.03)] px-5 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-12 h-12 rounded-full bg-[#0B1F3A] text-white font-bold text-lg flex items-center justify-center shrink-0">
              {(myStaffName || 'W').charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-extrabold text-[#0B1F3A] truncate leading-tight">
                {myStaffName || 'Worker'}
              </h1>
              <p dir="ltr" className="text-xs font-medium text-slate-400 tabular-nums text-start mt-0.5 truncate">
                {me?.phone || me?.role || 'Worker'}
                {me?.payRate ? ` · ${money(me.payRate)} (${me.payType})` : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-full bg-[#F4F5F7] p-1">
              {(['monthly', 'annual', 'all'] as PeriodMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setPeriodMode(mode)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                    periodMode === mode ? 'bg-[#0B1F3A] text-white' : 'text-slate-600 hover:text-[#0B1F3A]'
                  }`}
                >
                  {mode === 'monthly'
                    ? tr('Monthly', 'ماہانہ', 'Mahana')
                    : mode === 'annual'
                      ? tr('Annual', 'سالانہ', 'Salana')
                      : tr('All Time', 'مکمل', 'All Time')}
                </button>
              ))}
            </div>

            {periodMode === 'monthly' && (
              <div className="relative">
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(Number(e.target.value))}
                  className="appearance-none bg-white border border-slate-200 rounded-full px-3.5 pe-8 py-1.5 text-xs font-bold text-[#0B1F3A] cursor-pointer"
                >
                  {monthNames.map((m, idx) => (
                    <option key={m} value={idx}>{m}</option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute end-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            )}

            {periodMode !== 'all' && (
              <div className="relative">
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="appearance-none bg-white border border-slate-200 rounded-full px-3.5 pe-8 py-1.5 text-xs font-bold text-[#0B1F3A] cursor-pointer"
                >
                  {years.map((y) => (
                    <option key={y} value={y}>{y}</option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute end-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            )}
          </div>
        </div>

        {notice && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 text-emerald-800 px-4 py-3 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        {/* Clean 6 KPI Cards (Separate Pending & Done Orders — No Slash, No Rs.) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="bg-white border border-slate-200/75 rounded-2xl p-4 shadow-[0_2px_8px_rgba(11,31,58,0.03)]">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {tr('Suits Done', 'مکمل سوٹ', 'Suits Done')}
            </p>
            <p dir="ltr" className="text-2xl font-extrabold text-[#0B1F3A] mt-1 tabular-nums text-start">
              {periodStats.suitsCompleted}
            </p>
          </div>

          <div className="bg-amber-50/60 border border-amber-200/60 rounded-2xl p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800/80">
              {tr('Pending Orders', 'جاری آرڈر', 'Pending Orders')}
            </p>
            <p dir="ltr" className="text-2xl font-extrabold text-amber-700 mt-1 tabular-nums text-start">
              {periodStats.pendingCount}
            </p>
          </div>

          <div className="bg-emerald-50/60 border border-emerald-200/60 rounded-2xl p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800/80">
              {tr('Completed', 'مکمل آرڈر', 'Completed')}
            </p>
            <p dir="ltr" className="text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums text-start">
              {periodStats.doneCount}
            </p>
          </div>

          <div className="bg-white border border-slate-200/75 rounded-2xl p-4 shadow-[0_2px_8px_rgba(11,31,58,0.03)]">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              {tr('Earned', 'بنی رقم', 'Earned')}
            </p>
            <p dir="ltr" className="text-2xl font-extrabold text-[#0B1F3A] mt-1 tabular-nums text-start">
              {money(periodStats.earnedAmount)}
            </p>
          </div>

          <div className="bg-emerald-50/60 border border-emerald-200/60 rounded-2xl p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-800/80">
              {tr('Received', 'وصول شدہ', 'Received')}
            </p>
            <p dir="ltr" className="text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums text-start">
              {money(periodStats.receivedAmount)}
            </p>
          </div>

          <div className="bg-rose-50/60 border border-rose-200/60 rounded-2xl p-4">
            <p className="text-[10px] font-bold uppercase tracking-wider text-rose-700/80">
              {tr('Balance', 'باقی رقم', 'Balance')}
            </p>
            <p dir="ltr" className="text-2xl font-extrabold text-rose-600 mt-1 tabular-nums text-start">
              {money(periodStats.balanceAmount)}
            </p>
          </div>
        </div>

        {/* Clean Assigned Orders */}
        <section className="space-y-3">
          <h2 className="text-base font-extrabold text-[#0B1F3A]">
            {tr('Assigned Orders', 'آپ کے آرڈرز', 'Assigned Orders')}
          </h2>

          <div className="space-y-2.5">
            {myAssignments.map((a) => {
              const o = orderMap.get(a.orderId);
              const cust = o?.customerId ? customerMap.get(o.customerId) : undefined;
              const isBusy = busyId === a.id;
              const isDone = a.status === 'Completed';
              const suits = getSuitCountForOrder(a.orderId);
              return (
                <div
                  key={a.id}
                  className="bg-white border border-slate-200/75 shadow-[0_2px_10px_rgba(11,31,58,0.03)] rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        dir="ltr"
                        className="px-2.5 py-0.5 rounded-lg bg-[#0B1F3A] text-white text-xs font-bold tabular-nums"
                      >
                        {o?.orderNumber ? `HF-${String(o.orderNumber).padStart(3, '0')}` : tr('Order', 'آرڈر', 'Order')}
                      </span>
                      <span
                        className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                          isDone
                            ? 'bg-emerald-50 text-emerald-700'
                            : a.status === 'In Progress'
                              ? 'bg-blue-50 text-blue-700'
                              : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {isDone
                          ? tr('Completed', 'مکمل', 'Completed')
                          : a.status === 'In Progress'
                            ? tr('In Progress', 'جاری', 'In Progress')
                            : tr('Pending', 'زیر التواء', 'Pending')}
                      </span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[#F4F5F7] text-[#0B1F3A]">
                        {suits} {tr('Suit', 'سوٹ', 'Suit')}
                      </span>
                      {periodStats.payType !== 'Monthly Salary' && periodStats.rate > 0 && (
                        <span
                          dir="ltr"
                          className={`text-xs font-extrabold tabular-nums ${isDone ? 'text-emerald-700' : 'text-amber-700'}`}
                        >
                          {money(suits * periodStats.rate)}
                        </span>
                      )}
                    </div>

                    <p className="text-sm font-bold text-[#0B1F3A] truncate">
                      {o?.customerName || cust?.name || tr('Customer', 'کسٹمر', 'Customer')}
                      {o?.garment && (
                        <span className="font-medium text-slate-500"> · {o.garment}</span>
                      )}
                    </p>

                    <div className="flex flex-wrap gap-3 text-[11px] text-slate-400 font-medium tabular-nums">
                      <span>{tr('Booking', 'بکنگ', 'Booking')}: {o?.date || '—'}</span>
                      <span>{tr('Return', 'واپسی', 'Return')}: {o?.dueDate || '—'}</span>
                      {o?.fabric && <span>{o.fabric}</span>}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 flex-wrap">
                    {!isDone && a.status === 'Pending' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handle(a.id, { status: 'In Progress' }, tr('Work started.', 'کام شروع ہو گیا۔', 'Kaam shuru ho gaya.'))
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold disabled:opacity-50 cursor-pointer"
                      >
                        <Clock3 className="w-3.5 h-3.5" />
                        <span>{tr('Start', 'شروع کریں', 'Start')}</span>
                      </button>
                    )}
                    {!isDone && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handle(
                            a.id,
                            { status: 'Completed', completedAt: new Date().toISOString() },
                            tr('Order marked complete.', 'آرڈر مکمل ہو گیا۔', 'Order mukammal ho gaya.')
                          )
                        }
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B1F3A] hover:bg-[#102B4F] text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#E4B334]" />
                        <span>{isBusy ? '...' : tr('Complete', 'مکمل کریں', 'Complete')}</span>
                      </button>
                    )}
                    {isDone && o?.status !== 'Completed' && (
                      <span className="px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold">
                        ✓ {tr('Sent to Owner', 'اونر کو بھیج دیا', 'Sent to Owner')}
                      </span>
                    )}
                    {isDone && o?.status === 'Completed' && (
                      <span className="px-3 py-1.5 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold">
                        ✓ {tr('Confirmed', 'کنفرم', 'Confirmed')}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}

            {!myAssignments.length && (
              <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-10 text-center">
                <AlertCircle className="w-7 h-7 mx-auto text-slate-300" />
                <p className="text-sm font-semibold text-slate-400 mt-2">
                  {tr('No orders assigned yet', 'ابھی کوئی آرڈر نہیں دیا گیا', 'Abhi koi order nahi hai')}
                </p>
              </div>
            )}
          </div>
        </section>

        {/* Clean Payments & History */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="bg-white border border-slate-200/75 shadow-[0_2px_10px_rgba(11,31,58,0.03)] rounded-2xl p-5">
            <h2 className="font-extrabold text-sm text-[#0B1F3A] flex items-center gap-2 mb-3">
              <Banknote className="w-4 h-4 text-emerald-600" />
              <span>{tr('Payments Received', 'وصول شدہ ادائیگیاں', 'Payments Received')}</span>
            </h2>
            <div className="space-y-2">
              {periodStats.periodPayments.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#F6F7FA] text-xs">
                  <div>
                    <p className="font-bold text-[#0B1F3A]">{p.paymentType}</p>
                    <p dir="ltr" className="text-[11px] text-slate-400 tabular-nums text-start">
                      {p.paymentDate ? new Date(p.paymentDate).toLocaleDateString('en-GB') : ''}
                      {p.note ? ` · ${p.note}` : ''}
                    </p>
                  </div>
                  <span dir="ltr" className="text-sm font-extrabold text-emerald-700 tabular-nums">
                    {money(p.amount)}
                  </span>
                </div>
              ))}
              {!periodStats.periodPayments.length && (
                <p className="text-xs text-slate-400 py-4 text-center">
                  {tr('No payments in this period.', 'اس مدت میں کوئی ادائیگی نہیں۔', 'No payments in this period.')}
                </p>
              )}
            </div>
          </section>

          <section className="bg-white border border-slate-200/75 shadow-[0_2px_10px_rgba(11,31,58,0.03)] rounded-2xl p-5">
            <h2 className="font-extrabold text-sm text-[#0B1F3A] flex items-center gap-2 mb-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{tr('Work History', 'مکمل شدہ کام', 'Work History')}</span>
            </h2>
            <div className="space-y-2">
              {allDone.slice(0, 15).map((a) => {
                const o = orderMap.get(a.orderId);
                const qty = getSuitCountForOrder(a.orderId);
                return (
                  <div key={a.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#F6F7FA]">
                    <div>
                      <p className="text-xs font-bold text-[#0B1F3A]">
                        {o?.orderNumber ? `HF-${String(o.orderNumber).padStart(3, '0')}` : tr('Order', 'آرڈر', 'Order')} · {qty} {tr('Suit', 'سوٹ', 'Suit')}
                      </p>
                      <p dir="ltr" className="text-[11px] text-slate-400 tabular-nums text-start">
                        {o?.customerName || ''} · {a.completedAt ? new Date(a.completedAt).toLocaleDateString('en-GB') : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {periodStats.payType !== 'Monthly Salary' && periodStats.rate > 0 && (
                        <span dir="ltr" className="text-sm font-extrabold text-emerald-700 tabular-nums">
                          {money(qty * periodStats.rate)}
                        </span>
                      )}
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    </div>
                  </div>
                );
              })}
              {!allDone.length && (
                <p className="text-xs text-slate-400 py-4 text-center">
                  {tr('Completed work will appear here.', 'مکمل شدہ کام یہاں نظر آئے گا۔', 'Completed work will appear here.')}
                </p>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
