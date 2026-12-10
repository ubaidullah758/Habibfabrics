import React, { useMemo, useState } from 'react';
import {
  Banknote,
  CheckCircle2,
  ChevronDown,
  Clock3,
  LogOut,
  RefreshCw,
  Scissors,
  UserRound,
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

  const myPayments = useMemo(() => {
    return staffPayments.filter(
      (p) =>
        (effectiveStaffId && p.staffId === effectiveStaffId) ||
        (me?.id && p.staffId === me.id)
    );
  }, [staffPayments, effectiveStaffId, me]);

  const orderMap = useMemo(() => new Map(orders.map((o) => [o.id, o])), [orders]);
  const customerMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);

  const getSuitCountForOrder = (orderId: string) => {
    const ord = orderMap.get(orderId);
    if (ord?.items && ord.items.length > 0) {
      return ord.items.reduce((s, i) => s + (Number(i.qty) || 1), 0);
    }
    return 1;
  };

  // Period-filtered work & payment metrics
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

  const activePending = myAssignments.filter((a) => a.status === 'Pending' || a.status === 'In Progress');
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
      className="premium-app-shell min-h-screen bg-[#F8F7F2] text-[#172033]"
      style={{ fontFamily: "'Plus Jakarta Sans',system-ui,sans-serif" }}
    >
      <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-3">
        <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/habib-fabrics-icon.svg"
              alt="HABIB FABRICS"
              className="w-10 h-10 rounded-xl object-cover border border-[#C89214]"
            />
            <div className="min-w-0">
              <p className="font-bold truncate text-[#0B1F3A]">
                {workshop.shopName || 'HABIB FABRICS & TAILORING SHOP'}
              </p>
              <p className="text-[11px] text-slate-500 truncate">
                {tr('Worker Account Portal', 'ورکر اکاؤنٹ پورٹل', 'Worker Account Portal')}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {onRefresh && (
              <button
                onClick={onRefresh}
                className="p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer"
                title={tr('Refresh', 'ریفریش', 'Refresh')}
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold cursor-pointer"
            >
              <LogOut className="w-4 h-4" /> {tr('Logout', 'لاگ آؤٹ', 'Logout')}
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
        {/* Worker Identity Header */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-[#EAF7EE] text-[#075B3A] flex items-center justify-center shrink-0">
              <UserRound className="w-6 h-6" />
            </div>
            <div>
              <p className="text-xs text-slate-500">{tr('Worker Account', 'ورکر اکاؤنٹ', 'Worker Account')}</p>
              <h1 className="text-xl font-bold text-[#0B1F3A]">{myStaffName || 'Worker'}</h1>
              <p className="text-xs text-slate-500">
                {me?.role || 'Worker'}
                {me?.phone ? ` · ${me.phone}` : ''}
                {me?.payRate ? ` · Rs. ${money(me.payRate)} (${me.payType})` : ''}
              </p>
            </div>
          </div>

          {/* Period Filter (Monthly / Annual / All Time) */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl bg-slate-100 p-1">
              {(['monthly', 'annual', 'all'] as PeriodMode[]).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setPeriodMode(mode)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
                    periodMode === mode ? 'bg-[#0B1F3A] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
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
                  className="appearance-none bg-white border border-slate-200 rounded-xl px-3 py-2 pr-7 text-xs font-bold text-[#0B1F3A] cursor-pointer"
                >
                  {monthNames.map((m, idx) => (
                    <option key={m} value={idx}>
                      {m}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            )}

            {periodMode !== 'all' && (
              <div className="relative">
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="appearance-none bg-white border border-slate-200 rounded-xl px-3 py-2 pr-7 text-xs font-bold text-[#0B1F3A] cursor-pointer"
                >
                  {years.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            )}
          </div>
        </div>

        {notice && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 px-4 py-3 text-xs font-medium flex gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            {notice}
          </div>
        )}

        {/* Worker Work & Earnings Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          <div className="bg-white border border-slate-200 rounded-2xl p-4">
            <p className="text-xs text-slate-500 font-semibold">
              {tr('Suits Completed', 'مکمل سوٹ', 'Mukammal Suit')}
            </p>
            <p className="text-2xl font-bold text-[#0B1F3A] mt-1 font-mono">{periodStats.suitsCompleted}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {tr('Pending Suits:', 'جاری سوٹ:', 'Pending Suit:')} {periodStats.pendingSuits}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4">
            <p className="text-xs text-slate-500 font-semibold">
              {tr('Orders (Pending / Done)', 'آرڈرز (جاری / مکمل)', 'Orders (Pending / Done)')}
            </p>
            <p className="text-2xl font-bold text-[#0B1F3A] mt-1 font-mono">
              {periodStats.pendingCount} / {periodStats.doneCount}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {tr('Total:', 'کل:', 'Total:')} {periodStats.totalOrders}
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-4">
            <p className="text-xs text-slate-500 font-semibold">
              {tr('Payment Earned', 'بنی ہوئی رقم', 'Bani Hui Raqam')}
            </p>
            <p className="text-xl sm:text-2xl font-bold text-[#0B1F3A] mt-1 font-mono">
              Rs. {money(periodStats.earnedAmount)}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5 font-mono">
              {periodStats.payType === 'Monthly Salary'
                ? tr('Monthly Salary', 'ماہانہ تنخواہ', 'Mahana Tankhwah')
                : `${periodStats.suitsCompleted} × Rs. ${money(periodStats.rate)}`}
            </p>
          </div>

          <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4">
            <p className="text-xs text-emerald-800 font-semibold">
              {tr('Received Payment', 'وصول شدہ رقم', 'Wasool Raqam')}
            </p>
            <p className="text-xl sm:text-2xl font-bold text-emerald-700 mt-1 font-mono">
              Rs. {money(periodStats.receivedAmount)}
            </p>
          </div>

          <div className="bg-rose-50/70 border border-rose-200 rounded-2xl p-4 col-span-2 md:col-span-1">
            <p className="text-xs text-rose-800 font-semibold">
              {tr('Remaining Balance', 'باقی رقم', 'Baqi Raqam')}
            </p>
            <p className="text-xl sm:text-2xl font-bold text-rose-600 mt-1 font-mono">
              Rs. {money(periodStats.balanceAmount)}
            </p>
          </div>
        </div>

        {/* Active / Assigned Orders */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-bold text-[#0B1F3A] flex items-center gap-2">
                <Scissors className="w-4 h-4 text-[#C89214]" />
                <span>{tr('Assigned Orders', 'تفویض کردہ آرڈرز', 'Assigned Orders')} ({activePending.length} {tr('Pending', 'جاری', 'Pending')})</span>
              </h2>
              <p className="text-xs text-slate-500">
                {tr(
                  'Your assigned orders appear here. Click Complete when finished.',
                  'آپ کے نام لگائے گئے آرڈرز یہاں نظر آئیں گے۔ کام مکمل ہونے پر مکمل کریں پر کلک کریں۔',
                  'Aapke naam lagaye gaye orders yahan nazar aayenge. Kaam mukammal hone par Complete par click karein.'
                )}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {myAssignments.map((a) => {
              const o = orderMap.get(a.orderId);
              const cust = o?.customerId ? customerMap.get(o.customerId) : undefined;
              const isBusy = busyId === a.id;
              const isDone = a.status === 'Completed';
              const suits = getSuitCountForOrder(a.orderId);
              return (
                <div key={a.id} className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
                  <div className="flex flex-col lg:flex-row lg:items-center gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold font-mono text-[#0B1F3A]">
                          {o?.orderNumber ? `HF-${String(o.orderNumber).padStart(3, '0')}` : 'Order'}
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
                          {isDone ? tr('Completed', 'مکمل', 'Mukammal') : a.status === 'In Progress' ? tr('In Progress', 'جاری', 'Jari') : tr('Pending', 'زیر التواء', 'Pending')}
                        </span>
                        <span className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                          {suits} {tr('Suit(s)', 'سوٹ', 'Suit')}
                        </span>
                        {periodStats.payType !== 'Monthly Salary' && periodStats.rate > 0 && (
                          <span className={`text-[11px] font-bold px-2 py-0.5 rounded-md font-mono ${isDone ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>
                            {suits} × Rs. {money(periodStats.rate)} = Rs. {money(suits * periodStats.rate)}
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-slate-800 mt-1">
                        {o?.customerName || cust?.name || 'Customer'} · {o?.garment || ''}
                      </p>
                      {o?.notes && (
                        <p className="text-[11px] text-slate-600 mt-1 bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-200/70">
                          {o.notes}
                        </p>
                      )}
                      <div className="flex flex-wrap gap-3 text-[11px] text-slate-500 mt-2">
                        <span>{tr('Booking:', 'تاریخ بکنگ:', 'Booking:')} {o?.date || '—'}</span>
                        <span>{tr('Return:', 'تاریخ واپسی:', 'Wapsi:')} {o?.dueDate || '—'}</span>
                        <span>{tr('Fabric:', 'کپڑا:', 'Kapra:')} {o?.fabric || '—'}</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 shrink-0">
                      {!isDone && a.status === 'Pending' && (
                        <button
                          disabled={isBusy}
                          onClick={() => handle(a.id, { status: 'In Progress' }, tr('Work started.', 'کام شروع ہو گیا۔', 'Kaam shuru ho gaya.'))}
                          className="px-3 py-2.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold disabled:opacity-50 cursor-pointer"
                        >
                          <Clock3 className="w-3.5 h-3.5 inline mr-1" />
                          {tr('Start Work', 'شروع کریں', 'Start Work')}
                        </button>
                      )}
                      {!isDone && (
                        <button
                          disabled={isBusy}
                          onClick={() =>
                            handle(
                              a.id,
                              { status: 'Completed', completedAt: new Date().toISOString() },
                              tr(
                                'Order marked Complete! Main owner can now see this completion.',
                                'آرڈر مکمل ہو گیا! اب مین اونر کو شو ہو جائے گا۔',
                                'Order Complete ho gaya! Main owner ko ab show ho jayega.'
                              )
                            )
                          }
                          className="px-4 py-2.5 rounded-xl bg-[#075B3A] hover:bg-[#064E31] text-white text-xs font-bold disabled:opacity-50 cursor-pointer shadow-xs"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 inline mr-1" />
                          {isBusy ? '...' : tr('Complete', 'مکمل کریں', 'Complete')}
                        </button>
                      )}
                      {isDone && o?.status !== 'Completed' && (
                        <span className="px-3 py-2.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">
                          ✓ {tr('Completed — Sent to Owner', 'مکمل — اونر کو بھیج دیا گیا', 'Completed — Owner Ko Bhej Dia')}
                        </span>
                      )}
                      {isDone && o?.status === 'Completed' && (
                        <span className="px-3 py-2.5 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold">
                          ✓ {tr('Confirmed by Owner', 'اونر نے کنفرم کر دیا', 'Confirmed by Owner')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {!myAssignments.length && (
              <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-10 text-center">
                <AlertCircle className="w-7 h-7 mx-auto text-slate-400" />
                <p className="font-semibold mt-2">{tr('No orders assigned yet', 'ابھی کوئی آرڈر تفویض نہیں ہوا', 'Abhi koi order assign nahi hua')}</p>
              </div>
            )}
          </div>
        </section>

        {/* Payment Records & Completed History */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <section className="bg-white border border-slate-200 rounded-2xl p-5">
            <h2 className="font-bold text-[#0B1F3A] flex items-center gap-2">
              <Banknote className="w-4 h-4 text-emerald-700" />
              <span>{tr('Payments Received', 'وصول شدہ ادائیگیاں', 'Wasool Payments')}</span>
            </h2>
            <div className="mt-3 space-y-2">
              {periodStats.periodPayments.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 text-xs">
                  <div>
                    <p className="font-semibold text-[#0B1F3A]">{p.paymentType}</p>
                    <p className="text-[11px] text-slate-500">
                      {p.paymentDate ? new Date(p.paymentDate).toLocaleDateString('en-GB') : ''}
                      {p.note ? ` · ${p.note}` : ''}
                    </p>
                  </div>
                  <span className="font-mono font-bold text-emerald-700">Rs. {money(p.amount)}</span>
                </div>
              ))}
              {!periodStats.periodPayments.length && (
                <p className="text-xs text-slate-500 py-4">
                  {tr('No payments recorded in this period.', 'اس مدت میں کوئی ادائیگی درج نہیں ہوئی۔', 'Is muddat mein koi payment nahi hui.')}
                </p>
              )}
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-2xl p-5">
            <h2 className="font-bold text-[#0B1F3A] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>{tr('Work History', 'مکمل شدہ کام کی تفصیل', 'Work History')}</span>
            </h2>
            <div className="mt-3 space-y-2">
              {allDone.slice(0, 15).map((a) => {
                const o = orderMap.get(a.orderId);
                const qty = getSuitCountForOrder(a.orderId);
                return (
                  <div key={a.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50">
                    <div>
                      <p className="text-xs font-semibold">
                        {o?.orderNumber ? `HF-${String(o.orderNumber).padStart(3, '0')}` : 'Order'} · {qty} {tr('Suit(s)', 'سوٹ', 'Suit')}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {o?.customerName || ''} · {a.completedAt ? new Date(a.completedAt).toLocaleDateString('en-GB') : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {periodStats.payType !== 'Monthly Salary' && periodStats.rate > 0 && (
                        <span className="text-xs font-bold font-mono text-emerald-700">
                          Rs. {money(qty * periodStats.rate)}
                        </span>
                      )}
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    </div>
                  </div>
                );
              })}
              {!allDone.length && (
                <p className="text-xs text-slate-500 py-4">
                  {tr('Completed work will appear here.', 'مکمل شدہ آرڈرز یہاں نظر آئیں گے۔', 'Complete kiye gaye orders yahan nazar aayenge.')}
                </p>
              )}
            </div>
          </section>
        </div>
      </main>
    </div>
  );
};
