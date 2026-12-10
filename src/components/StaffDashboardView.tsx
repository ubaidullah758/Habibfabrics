import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock3, LogOut, RefreshCw, UserRound, AlertCircle } from 'lucide-react';
import { Customer, StaffMember, StaffAssignment, TailoringOrder, WorkshopProfile } from '../types';
import { useLanguage } from '../context/LanguageContext';

interface Props {
  staff: StaffMember[];
  assignments: StaffAssignment[];
  orders: TailoringOrder[];
  customers?: Customer[];
  currentStaffId: string;
  workshop: WorkshopProfile;
  onUpdateAssignment: (id: string, changes: Partial<StaffAssignment>) => Promise<void>;
  onLogout: () => Promise<void>;
  onRefresh?: () => Promise<void>;
}

const money = (n:number) => Number(n||0).toLocaleString('en-PK');

export const StaffDashboardView: React.FC<Props> = ({staff, assignments, orders, customers = [], currentStaffId, workshop, onUpdateAssignment, onLogout, onRefresh}) => {
  const { tr } = useLanguage();
  const [busyId, setBusyId] = useState<string|null>(null);
  const [notice, setNotice] = useState('');

  const me = staff.find(s => 
    (currentStaffId && s.id === currentStaffId) ||
    (workshop.staffId && s.id === workshop.staffId) ||
    (currentStaffId && s.phone && (s.phone.replace(/\D/g, '') === currentStaffId.replace(/\D/g, ''))) ||
    (workshop.phone && s.phone && (s.phone.replace(/\D/g, '') === workshop.phone.replace(/\D/g, ''))) ||
    (workshop.mobile && s.phone && (s.phone.replace(/\D/g, '') === workshop.mobile.replace(/\D/g, ''))) ||
    (workshop.ownerName && s.name && s.name.toLowerCase().trim() === workshop.ownerName.toLowerCase().trim()) ||
    (workshop.staffName && s.name && s.name.toLowerCase().trim() === workshop.staffName.toLowerCase().trim())
  );

  const effectiveStaffId = currentStaffId || me?.id || workshop.staffId || workshop.currentStaffId || '';
  const myStaffName = me?.name || workshop.staffName || workshop.ownerName || '';

  const myAssignments = useMemo(() => {
    const list: StaffAssignment[] = [];
    const seenIds = new Set<string>();

    // 1. Direct assignments from assignments array
    assignments.forEach(a => {
      if (a.status === 'Handed Over') return;
      const isMatch = (effectiveStaffId && a.staffId === effectiveStaffId) ||
                      (me?.id && a.staffId === me.id) ||
                      (myStaffName && a.staffName && a.staffName.toLowerCase().trim() === myStaffName.toLowerCase().trim());
      if (isMatch && !seenIds.has(a.id)) {
        list.push(a);
        seenIds.add(a.id);
      }
    });

    // 2. Synthesize assignments from orders that have assignedStaffId or assignedStaffName
    const assignedOrderIds = new Set(list.map(a => a.orderId));
    orders.forEach(o => {
      const oAssignedId = (o as any).assignedStaffId;
      const oAssignedName = (o as any).assignedStaffName;
      const isOrderAssigned = (effectiveStaffId && oAssignedId === effectiveStaffId) ||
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
          assignedAt: (o as any).date || new Date().toISOString(),
          completedAt: o.status === 'Completed' ? new Date().toISOString() : undefined,
        });
        assignedOrderIds.add(o.id);
      }
    });

    return list;
  }, [assignments, orders, effectiveStaffId, me, myStaffName]);

  const orderMap = useMemo(() => new Map(orders.map(o => [o.id, o])), [orders]);
  const customerMap = useMemo(() => new Map(customers.map(c => [c.id, c])), [customers]);
  const pending = myAssignments.filter(a => a.status === 'Pending' || a.status === 'In Progress');
  const done = myAssignments.filter(a => a.status === 'Completed');
  const dueToday = pending.filter(a => {
    const o = orderMap.get(a.orderId); if (!o?.dueDate) return false;
    const d = new Date(o.dueDate); const t = new Date();
    return d.toDateString() === t.toDateString();
  });
  const handle = async (id:string, changes:Partial<StaffAssignment>, message:string) => {
    setBusyId(id); setNotice('');
    try { await onUpdateAssignment(id, changes); setNotice(message); }
    catch(e:any) { setNotice(e?.message || 'Action could not be completed.'); }
    finally { setBusyId(null); }
  };

  return <div className="premium-app-shell min-h-screen bg-[#F8F7F2] text-[#172033]" style={{fontFamily:"'Plus Jakarta Sans',system-ui,sans-serif"}}>
    <header className="sticky top-0 z-20 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-3">
      <div className="max-w-6xl mx-auto flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <img src="/habib-fabrics-icon.svg" alt="HABIB FABRICS" className="w-10 h-10 rounded-xl object-cover border border-[#C89214]" />
          <div className="min-w-0"><p className="font-bold truncate text-[#0B1F3A]">{workshop.shopName || 'HABIB FABRICS & TAILORING SHOP'}</p><p className="text-[11px] text-slate-500 truncate">{tr('Worker Account Portal', 'ورکر اکاؤنٹ پورٹل', 'Worker Account Portal')}</p></div>
        </div>
        <div className="flex items-center gap-2">
          {onRefresh && <button onClick={onRefresh} className="p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer" title="Refresh"><RefreshCw className="w-4 h-4"/></button>}
          <button onClick={onLogout} className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold cursor-pointer"><LogOut className="w-4 h-4"/> {tr('Logout', 'لاگ آؤٹ', 'Logout')}</button>
        </div>
      </div>
    </header>

    <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3"><div className="w-12 h-12 rounded-2xl bg-[#EAF7EE] text-[#075B3A] flex items-center justify-center"><UserRound className="w-6 h-6"/></div><div><p className="text-xs text-slate-500">{tr('Worker Account', 'ورکر اکاؤنٹ', 'Worker Account')}</p><h1 className="text-xl font-bold">{myStaffName || 'Worker'}</h1><p className="text-xs text-slate-500">{me?.role || 'Worker'}{(me?.phone || workshop.mobile) ? ` · ${me?.phone || workshop.mobile}` : ''}</p></div></div>
        <div className="text-left sm:text-right"><p className="text-xs text-slate-500">{tr('Pending Orders', 'بقایا آرڈرز', 'Pending Orders')}</p><p className="font-bold text-lg text-[#0B1F3A]">{pending.length} {tr('Active', 'جاری', 'Active')}</p></div>
      </div>

      {notice && <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 px-4 py-3 text-xs font-medium flex gap-2"><CheckCircle2 className="w-4 h-4 shrink-0"/>{notice}</div>}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
        {[[tr('Pending', 'زیر التواء', 'Pending'),pending.length],[tr('Due Today', 'آج کی تاریخ', 'Aaj Due'),dueToday.length],[tr('Completed', 'مکمل شدہ', 'Completed'),done.length],[tr('Total Assigned', 'کل آرڈرز', 'Total Orders'),myAssignments.length]].map(([label,value])=><div key={String(label)} className="bg-white border border-slate-200 rounded-2xl p-4"><p className="text-xs text-slate-500">{label}</p><p className="text-2xl font-bold mt-1">{value}</p></div>)}
      </div>

      <section className="mt-6">
        <div className="flex items-center justify-between mb-3"><div><h2 className="font-bold">{tr('My Assigned Orders', 'میرے تفویض کردہ آرڈرز', 'Mere Assigned Orders')}</h2><p className="text-xs text-slate-500">{tr('Only orders assigned to your Worker account are shown here. Click Complete when finished.', 'یہاں صرف آپ کے اکاؤنٹ والے آرڈرز نظر آئیں گے۔ کام مکمل ہونے پر Complete پر کلک کریں۔', 'Yahan sirf aapke account ke orders show honge. Kaam mukammal hone par Complete par click karein.')}</p></div></div>
        <div className="space-y-3">
          {myAssignments.map(a=>{ const o=orderMap.get(a.orderId); const cust=o?.customerId?customerMap.get(o.customerId):undefined; const isBusy=busyId===a.id; const isDone=a.status==='Completed'; return <div key={a.id} className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
            <div className="flex flex-col lg:flex-row lg:items-center gap-4">
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold font-mono text-[#0B1F3A]">{o?.orderNumber ? `HF-${String(o.orderNumber).padStart(3,'0')}` : 'Order'}</span>
                  <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${isDone?'bg-emerald-50 text-emerald-700':a.status==='In Progress'?'bg-blue-50 text-blue-700':'bg-amber-50 text-amber-700'}`}>{a.status}</span>
                </div>
                <p className="text-xs font-semibold text-slate-800 mt-1">{o?.customerName || cust?.name || 'Customer'} · {o?.garment || ''} · {a.workType}</p>
                {o?.notes && <p className="text-[11px] text-slate-600 mt-1 bg-slate-50 rounded-lg px-2.5 py-1.5 border border-slate-200/70">{o.notes}</p>}
                <div className="flex flex-wrap gap-3 text-[11px] text-slate-500 mt-2"><span>{tr('Due:', 'ڈلیوری:', 'Due:')} {o?.dueDate || '—'}</span><span>{tr('Fabric:', 'کپڑا:', 'Fabric:')} {o?.fabric || '—'}</span>{o?.totalAmount ? <span>Rs. {money(o.totalAmount)}</span> : null}</div>
              </div>
              <div className="flex flex-wrap gap-2 shrink-0">
                {!isDone && a.status==='Pending' && <button disabled={isBusy} onClick={()=>handle(a.id,{status:'In Progress'},tr('Work started.', 'کام شروع ہو گیا۔', 'Kaam shuru ho gaya.'))} className="px-3 py-2.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold disabled:opacity-50 cursor-pointer"><Clock3 className="w-3.5 h-3.5 inline mr-1"/>{tr('Start Work', 'شروع کریں', 'Start Work')}</button>}
                {!isDone && <button disabled={isBusy} onClick={()=>handle(a.id,{status:'Completed',completedAt:new Date().toISOString()},tr('Order marked Complete! Main owner can now see this completion.', 'آرڈر مکمل ہو گیا! اب مین اونر کو شو ہو جائے گا۔', 'Order Complete ho gaya! Main owner ko ab show ho jayega.'))} className="px-4 py-2.5 rounded-xl bg-[#075B3A] hover:bg-[#064E31] text-white text-xs font-bold disabled:opacity-50 cursor-pointer shadow-xs"><CheckCircle2 className="w-3.5 h-3.5 inline mr-1"/>{isBusy ? 'Saving…' : tr('Complete', 'مکمل کریں', 'Complete')}</button>}
                {isDone && o?.status!=='Completed' && <span className="px-3 py-2.5 rounded-xl bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-bold">✓ {tr('Completed — Sent to Owner', 'مکمل — اونر کو بھیج دیا گیا', 'Completed — Owner Ko Bhej Dia')}</span>}
                {isDone && o?.status==='Completed' && <span className="px-3 py-2.5 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold">✓ {tr('Confirmed by Owner', 'اونر نے کنفرم کر دیا', 'Confirmed by Owner')}</span>}
              </div>
            </div>
          </div> })}
          {!myAssignments.length && <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-12 text-center"><AlertCircle className="w-7 h-7 mx-auto text-slate-400"/><p className="font-semibold mt-2">{tr('No orders assigned yet', 'ابھی کوئی آرڈر تفویض نہیں ہوا', 'Abhi koi order assign nahi hua')}</p><p className="text-xs text-slate-500 mt-1">{tr('Orders assigned to your name by the Shop Owner will appear here.', 'دکان کا مالک جب آپ کے نام پر آرڈر لگائے گا تو وہ یہاں نظر آئے گا۔', 'Shop Owner jab aapke naam order lagaye ga to yahan nazar aayega.')}</p></div>}
        </div>
      </section>

      <section className="mt-6 bg-white border border-slate-200 rounded-2xl p-5"><h2 className="font-bold">{tr('Work History', 'کام کی ہسٹری', 'Work History')}</h2><div className="mt-3 space-y-2">{done.slice(0,15).map(a=>{const o=orderMap.get(a.orderId);return <div key={a.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50"><div><p className="text-xs font-semibold">{o?.orderNumber?`HF-${String(o.orderNumber).padStart(3,'0')}`:'Order'} · {a.workType}</p><p className="text-[11px] text-slate-500">{o?.customerName || ''} · Completed {a.completedAt ? new Date(a.completedAt).toLocaleDateString('en-GB') : ''}</p></div><CheckCircle2 className="w-4 h-4 text-emerald-600"/></div>})}{!done.length&&<p className="text-xs text-slate-500 py-4">{tr('Completed work will appear here.', 'مکمل شدہ آرڈرز یہاں نظر آئیں گے۔', 'Complete kiye gaye orders yahan nazar aayenge.')}</p>}</div></section>
    </main>
  </div>;
};
