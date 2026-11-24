import React, { useMemo, useState } from 'react';
import { CheckCircle2, Clock3, LogOut, RefreshCw, UserRound, ArrowRightLeft, AlertCircle } from 'lucide-react';
import { StaffMember, StaffAssignment, TailoringOrder, WorkshopProfile } from '../types';

interface Props {
  staff: StaffMember[];
  assignments: StaffAssignment[];
  orders: TailoringOrder[];
  currentStaffId: string;
  workshop: WorkshopProfile;
  onUpdateAssignment: (id: string, changes: Partial<StaffAssignment>) => Promise<void>;
  onLogout: () => Promise<void>;
  onRefresh?: () => Promise<void>;
}

const money = (n:number) => Number(n||0).toLocaleString('en-PK');

export const StaffDashboardView: React.FC<Props> = ({staff, assignments, orders, currentStaffId, workshop, onUpdateAssignment, onLogout, onRefresh}) => {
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
          <img src="/darzzy-new-icon.png" alt="DARZZY" className="w-10 h-10 rounded-xl object-cover" />
          <div className="min-w-0"><p className="font-bold truncate">DARZZY</p><p className="text-[11px] text-slate-500 truncate">{workshop.shopName || 'Workshop'} · Staff Portal</p></div>
        </div>
        <div className="flex items-center gap-2">
          {onRefresh && <button onClick={onRefresh} className="p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50" title="Refresh"><RefreshCw className="w-4 h-4"/></button>}
          <button onClick={onLogout} className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold"><LogOut className="w-4 h-4"/> Logout</button>
        </div>
      </div>
    </header>

    <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3"><div className="w-12 h-12 rounded-2xl bg-[#EAF7EE] text-[#075B3A] flex items-center justify-center"><UserRound className="w-6 h-6"/></div><div><p className="text-xs text-slate-500">Welcome</p><h1 className="text-xl font-bold">{me?.name || 'Staff Member'}</h1><p className="text-xs text-slate-500">{me?.role || 'Staff'}{me?.phone ? ` · ${me.phone}` : ''}</p></div></div>
        <div className="text-left sm:text-right"><p className="text-xs text-slate-500">Your work payment rate</p><p className="font-bold">Rs. {money(me?.payRate || 0)} <span className="font-normal text-xs text-slate-500">{me?.payType || ''}</span></p></div>
      </div>

      {notice && <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 px-4 py-3 text-xs font-medium flex gap-2"><CheckCircle2 className="w-4 h-4 shrink-0"/>{notice}</div>}

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mt-5">
        {[['Pending',pending.length],['Due Today',dueToday.length],['Completed',done.length],['Total Assigned',myAssignments.length]].map(([label,value])=><div key={String(label)} className="bg-white border border-slate-200 rounded-2xl p-4"><p className="text-xs text-slate-500">{label}</p><p className="text-2xl font-bold mt-1">{value}</p></div>)}
      </div>

      <section className="mt-6">
        <div className="flex items-center justify-between mb-3"><div><h2 className="font-bold">My Assigned Orders</h2><p className="text-xs text-slate-500">Only work assigned to you is shown here.</p></div></div>
        <div className="space-y-3">
          {myAssignments.map(a=>{ const o=orderMap.get(a.orderId); const isBusy=busyId===a.id; const isDone=a.status==='Completed'; return <div key={a.id} className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5">
            <div className="flex flex-col lg:flex-row lg:items-center gap-4">
              <div className="flex-1 min-w-0"><div className="flex flex-wrap items-center gap-2"><span className="text-sm font-bold">{o?.orderNumber ? `Order #${String(o.orderNumber).padStart(3,'0')}` : 'Order'}</span><span className={`text-[10px] font-bold px-2 py-1 rounded-full ${isDone?'bg-emerald-50 text-emerald-700':a.status==='In Progress'?'bg-blue-50 text-blue-700':'bg-amber-50 text-amber-700'}`}>{a.status}</span></div><p className="text-xs text-slate-600 mt-1">{o?.customerName || 'Customer'} · {o?.garment || ''} · {a.workType}</p><div className="flex flex-wrap gap-3 text-[11px] text-slate-500 mt-2"><span>Due: {o?.dueDate || '—'}</span><span>Total: Rs. {money(o?.totalAmount || 0)}</span><span>Order status: {o?.status || '—'}</span></div></div>
              <div className="flex flex-wrap gap-2 shrink-0">
                {!isDone && a.status==='Pending' && <button disabled={isBusy} onClick={()=>handle(a.id,{status:'In Progress'},'Work started.')} className="px-3 py-2.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-semibold disabled:opacity-50"><Clock3 className="w-3.5 h-3.5 inline mr-1"/>Start Work</button>}
                {!isDone && <button disabled={isBusy} onClick={()=>handle(a.id,{status:'Completed',completedAt:new Date().toISOString()},'Marked as done. Master Tailor can now confirm completion.')} className="px-3 py-2.5 rounded-xl bg-[#075B3A] text-white text-xs font-semibold disabled:opacity-50"><CheckCircle2 className="w-3.5 h-3.5 inline mr-1"/>{isBusy?'Saving…':'Mark Done'}</button>}
                {isDone && o?.status!=='Completed' && <span className="px-3 py-2.5 rounded-xl bg-amber-50 text-amber-700 text-xs font-semibold">✓ Done — Waiting for Master</span>}
                {isDone && o?.status==='Completed' && <span className="px-3 py-2.5 rounded-xl bg-emerald-50 text-emerald-700 text-xs font-semibold">✓ Order Completed</span>}
              </div>
            </div>
          </div> })}
          {!myAssignments.length && <div className="bg-white border border-dashed border-slate-300 rounded-2xl p-12 text-center"><AlertCircle className="w-7 h-7 mx-auto text-slate-400"/><p className="font-semibold mt-2">No work assigned yet</p><p className="text-xs text-slate-500 mt-1">Your Master Tailor will assign orders here.</p></div>}
        </div>
      </section>

      <section className="mt-6 bg-white border border-slate-200 rounded-2xl p-5"><h2 className="font-bold">Work History</h2><div className="mt-3 space-y-2">{done.slice(0,15).map(a=>{const o=orderMap.get(a.orderId);return <div key={a.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50"><div><p className="text-xs font-semibold">{o?.orderNumber?`Order #${String(o.orderNumber).padStart(3,'0')}`:'Order'} · {a.workType}</p><p className="text-[11px] text-slate-500">{o?.customerName || ''} · Completed {a.completedAt ? new Date(a.completedAt).toLocaleDateString('en-GB') : ''}</p></div><CheckCircle2 className="w-4 h-4 text-emerald-600"/></div>})}{!done.length&&<p className="text-xs text-slate-500 py-4">Completed work will appear here.</p>}</div></section>
    </main>
  </div>;
};
