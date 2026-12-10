import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { 
  Search, 
  Scissors, 
  CheckCircle2, 
  Clock3, 
  Circle, 
  PackageCheck, 
  CreditCard, 
  User, 
  Phone, 
  Shirt, 
  CalendarDays, 
  ArrowLeft, 
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import { PublicTailor } from '../types';
import { supabase } from '../lib/supabase';
import { fetchPublicTailors } from '../lib/darzzyDb';

interface PublicTrackOrderViewProps {
  initialTailor?: PublicTailor | null;
  onBack?: () => void;
}

type TrackedOrder = {
  order_number: number;
  customer_name: string;
  mobile: string;
  garment: string;
  fabric: string;
  status: string;
  order_date: string;
  due_date: string;
  total_amount: number;
  paid_amount: number;
  priority: string;
};

const statusSteps = ['Pending', 'Cutting', 'In Progress', 'Ready', 'Completed'];

const normalizeStatus = (status: string) => {
  const s = String(status || '').toLowerCase();
  if (s.includes('cancel')) return 'Cancelled';
  if (s.includes('complete') || s.includes('delivered')) return 'Completed';
  if (s.includes('ready')) return 'Ready';
  if (s.includes('cut')) return 'Cutting';
  if (s.includes('progress') || s.includes('stitch')) return 'In Progress';
  return 'Pending';
};

const money = (v: number) => `Rs. ${Number(v || 0).toLocaleString()}`;

export const getTailorShopSlug = (tailor: { id?: string; shopName?: string }): string => {
  if (!tailor) return '';
  const name = String(tailor.shopName || '').trim();
  const latin = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
  if (latin) return latin;
  const unicode = name.toLowerCase().replace(/[\s\-_.,/]+/g, '-').replace(/[^\p{L}\p{N}\-]+/gu, '').replace(/(^-|-$)/g, '');
  if (unicode) return encodeURIComponent(unicode);
  return tailor.id || 'shop';
};

export const isTailorMatch = (tailor: any, target: string): boolean => {
  if (!tailor || !target) return false;
  const clean = decodeURIComponent(target).toLowerCase().trim();
  if (!clean) return false;
  if (tailor.id && tailor.id.toLowerCase().trim() === clean) return true;
  const slug = getTailorShopSlug(tailor).toLowerCase();
  if (slug && (slug === clean || decodeURIComponent(slug) === clean)) return true;
  const name = String(tailor.shopName || '').toLowerCase().trim();
  if (name && (name === clean || name.replace(/[\s\-_]+/g, '-') === clean.replace(/[\s\-_]+/g, '-'))) return true;
  const digits = clean.replace(/\D/g, '');
  if (digits.length >= 7 && tailor.mobile) {
    const mDigits = tailor.mobile.replace(/\D/g, '');
    if (mDigits && mDigits.endsWith(digits)) return true;
  }
  return false;
};

const isUuidString = (str: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(str);

const resolveTailorCandidateIds = async (tailor: PublicTailor): Promise<string[]> => {
  const ids = new Set<string>();
  if (tailor.id && isUuidString(tailor.id)) ids.add(tailor.id);
  if ((tailor as any).businessId && isUuidString((tailor as any).businessId)) ids.add((tailor as any).businessId);
  if ((tailor as any).applicationId && isUuidString((tailor as any).applicationId)) ids.add((tailor as any).applicationId);

  const cleanPhone = (tailor.mobile || '').replace(/\D/g, '');
  const corePhone = cleanPhone.slice(-10);

  if (supabase) {
    try {
      const filters = [
        tailor.id && isUuidString(tailor.id) ? `id.eq.${tailor.id}` : null,
        tailor.id ? `admin_notes.ilike.%${tailor.id}%` : null,
        cleanPhone ? `phone.eq.${cleanPhone}` : null,
        corePhone ? `phone.eq.0${corePhone}` : null,
        corePhone ? `phone.eq.${corePhone}` : null,
        corePhone ? `phone.eq.92${corePhone}` : null,
        tailor.shopName ? `shop_name.ilike.%${tailor.shopName}%` : null,
      ].filter(Boolean).join(',');

      if (filters) {
        const { data: apps } = await supabase
          .from('business_applications')
          .select('id, admin_notes')
          .or(filters)
          .limit(10);

        if (Array.isArray(apps)) {
          for (const app of apps) {
            if (app.id && isUuidString(app.id)) ids.add(app.id);
            if (app.admin_notes) {
              try {
                const meta = typeof app.admin_notes === 'string' ? JSON.parse(app.admin_notes) : app.admin_notes;
                if (meta?.businessId && isUuidString(meta.businessId)) ids.add(meta.businessId);
                if (meta?.business_id && isUuidString(meta.business_id)) ids.add(meta.business_id);
                if (meta?.ownerId && isUuidString(meta.ownerId)) ids.add(meta.ownerId);
              } catch {}
            }
          }
        }

        const { data: bizs } = await supabase
          .from('businesses')
          .select('id')
          .or(filters)
          .limit(10);

        if (Array.isArray(bizs)) {
          for (const b of bizs) {
            if (b.id && isUuidString(b.id)) ids.add(b.id);
          }
        }
      }
    } catch {}
  }

  return Array.from(ids).filter(isUuidString);
};

export const PublicTrackOrderView: React.FC<PublicTrackOrderViewProps> = ({ initialTailor = null, onBack }) => {
  const [tailors, setTailors] = useState<PublicTailor[]>([]);
  const [selectedTailor, setSelectedTailor] = useState<PublicTailor | null>(initialTailor);
  const [tailorQuery, setTailorQuery] = useState('');
  const [orderNo, setOrderNo] = useState('');
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [loading, setLoading] = useState(false);
  const [tailorsLoading, setTailorsLoading] = useState(true);
  const [message, setMessage] = useState('');

  // Helper to query an order
  const executeTrackOrder = useCallback(async (tailor: PublicTailor, numOrRef: number | string, oidRef?: string) => {
    const rawStr = String(numOrRef || '').trim();
    const cleanedCode = rawStr.replace(/^(HF|DZ)-/i, '').trim();
    const num = /^\d+$/.test(cleanedCode) ? Number(cleanedCode) : 0;
    const stringRef = oidRef?.trim() || (!num && rawStr ? rawStr : '');
    if (!tailor || (!num && !stringRef)) return;

    setLoading(true);
    setMessage('');
    setOrder(null);

    const mapRowToTracked = (row: any, custObj?: any): TrackedOrder => ({
      order_number: Number(row.order_number || row.orderNumber || num || 0),
      customer_name: custObj?.name || row.customer_name || row.customerName || 'Customer',
      mobile: custObj?.mobile || row.mobile || '',
      garment: row.garment || 'Custom Stitching',
      fabric: row.fabric || '',
      status: row.status || 'Pending',
      order_date: row.order_date || row.date || new Date().toISOString(),
      due_date: row.due_date || row.dueDate || '',
      total_amount: Number(row.total_amount ?? row.totalAmount ?? 0),
      paid_amount: Number(row.paid_amount ?? row.paidAmount ?? 0),
      priority: row.priority || 'Normal'
    });

    try {
      const validUuidCandidateIds = supabase ? await resolveTailorCandidateIds(tailor) : [];

      if (supabase) {
        // 1. Try secure RPC with candidate UUIDs (numeric order_number)
        if (num > 0) {
          for (const cid of validUuidCandidateIds) {
            try {
              const { data, error } = await supabase.rpc('track_public_order_by_subscription', { 
                p_business_id: cid, 
                p_order_number: num 
              });
              
              if (!error && Array.isArray(data) && data.length > 0) {
                setOrder(data[0] as TrackedOrder);
                return;
              }
            } catch {}
          }
        }

        // 2. Direct database orders query across candidate UUIDs (and fallback global id/order_number match for Habib Fabrics)
        const queryScopes = validUuidCandidateIds.length > 0 ? [validUuidCandidateIds, null] : [null];
        for (const scopeIds of queryScopes) {
          // 2a. By exact id / oid if present
          if (stringRef) {
            try {
              let q = supabase
                .from('orders')
                .select('id, order_number, garment, fabric, status, order_date, due_date, total_amount, paid_amount, priority, customers(name, mobile)')
                .eq('id', stringRef)
                .limit(1);
              if (scopeIds) q = q.in('business_id', scopeIds);
              const { data: byIdRows, error: byIdErr } = await q;
              if (!byIdErr && Array.isArray(byIdRows) && byIdRows.length > 0) {
                const row = byIdRows[0];
                setOrder(mapRowToTracked(row, (row as any).customers));
                return;
              }
            } catch {}
          }

          // 2b. By numeric order_number
          if (num > 0) {
            try {
              let q = supabase
                .from('orders')
                .select('id, order_number, garment, fabric, status, order_date, due_date, total_amount, paid_amount, priority, customers(name, mobile)')
                .eq('order_number', num)
                .limit(1);
              if (scopeIds) q = q.in('business_id', scopeIds);
              const { data: ordersWithCust, error: orderErr } = await q;

              if (!orderErr && Array.isArray(ordersWithCust) && ordersWithCust.length > 0) {
                const row = ordersWithCust[0];
                setOrder(mapRowToTracked(row, (row as any).customers));
                return;
              }
            } catch {}

            // Fallback without customers join (in case of RLS on customers table)
            try {
              let q = supabase
                .from('orders')
                .select('id, order_number, garment, fabric, status, order_date, due_date, total_amount, paid_amount, priority, customer_id')
                .eq('order_number', num)
                .limit(1);
              if (scopeIds) q = q.in('business_id', scopeIds);
              const { data: unjoinedOrders, error: unjoinedErr } = await q;

              if (!unjoinedErr && Array.isArray(unjoinedOrders) && unjoinedOrders.length > 0) {
                setOrder(mapRowToTracked(unjoinedOrders[0]));
                return;
              }
            } catch {}
          }
        }

        // 3. Cloud backup recovery lookup in business_applications
        try {
          const cleanPhone = (tailor.mobile || '').replace(/\D/g, '');
          const corePhone = cleanPhone.slice(-10);
          const filters = [
            tailor.id && isUuidString(tailor.id) ? `id.eq.${tailor.id}` : null,
            tailor.id ? `admin_notes.ilike.%${tailor.id}%` : null,
            cleanPhone ? `phone.eq.${cleanPhone}` : null,
            corePhone ? `phone.eq.0${corePhone}` : null,
            corePhone ? `phone.eq.${corePhone}` : null,
          ].filter(Boolean).join(',');

          if (filters) {
            const { data: apps } = await supabase
              .from('business_applications')
              .select('admin_notes')
              .or(filters)
              .limit(5);

            if (Array.isArray(apps)) {
              for (const app of apps) {
                if (app.admin_notes) {
                  const meta = typeof app.admin_notes === 'string' ? JSON.parse(app.admin_notes) : app.admin_notes;
                  if (Array.isArray(meta?.orders)) {
                    const matched = meta.orders.find((o: any) => 
                      (stringRef && String(o.id || '') === stringRef) ||
                      (num > 0 && (
                        Number(o.orderNumber || o.order_number) === num || 
                        String(o.orderNumber || o.order_number || o.id || '').replace(/\D/g, '') === String(num)
                      ))
                    );
                    if (matched) {
                      setOrder(mapRowToTracked(matched));
                      return;
                    }
                  }
                }
              }
            }
          }
        } catch {}
      }

      // 4. Local storage backup (habib / darzzy cache keys)
      if (typeof localStorage !== 'undefined') {
        const keysToInspect: string[] = [];
        for (const cid of validUuidCandidateIds) {
          keysToInspect.push(`darzzy_orders_cache_${cid}`, `darzzy_orders_${cid}`);
        }
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (k && (k.startsWith('darzzy_orders_cache_') || k.startsWith('darzzy_orders_'))) {
            if (!keysToInspect.includes(k)) keysToInspect.push(k);
          }
        }
        for (const k of keysToInspect) {
          const localOrdersRaw = localStorage.getItem(k);
          if (localOrdersRaw) {
            try {
              const localOrders = JSON.parse(localOrdersRaw);
              if (Array.isArray(localOrders)) {
                const matched = localOrders.find((o: any) =>
                  (stringRef && String(o.id || '') === stringRef) ||
                  (num > 0 && (
                    Number(o.orderNumber || o.order_number) === num || 
                    String(o.orderNumber || o.order_number || o.id || '').replace(/\D/g, '') === String(num)
                  ))
                );
                if (matched) {
                  setOrder(mapRowToTracked(matched));
                  return;
                }
              }
            } catch {}
          }
        }
      }

      const displayCode = num > 0 ? `HF-${String(num).padStart(3, '0')}` : rawStr;
      setMessage(`No order ${displayCode} was found for ${tailor.shopName}.`);
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Unable to track this order right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch tailors & auto-resolve QR / URL params
  useEffect(() => {
    let mounted = true;

    const loadTailorsAndParams = async () => {
      setTailorsLoading(true);
      try {
        const publicRows = await fetchPublicTailors();
        const eligibleTailors = publicRows.filter(t => {
          const plan = String(t.subscriptionPlan || '').toLowerCase();
          return t.canTrackOrder || plan === 'professional' || plan === 'business';
        });
        const usableTailors = eligibleTailors.length > 0 ? eligibleTailors : publicRows;

        if (!mounted) return;
        setTailors(usableTailors.length > 0 ? usableTailors : (initialTailor ? [initialTailor] : []));

        // Parse URL params
        if (typeof window !== 'undefined') {
          const searchParams = new URLSearchParams(window.location.search);
          const targetSlug = searchParams.get('tailor') || searchParams.get('shop') || searchParams.get('shopName') || '';
          const rawOrder = searchParams.get('order') || searchParams.get('orderNo') || searchParams.get('o') || searchParams.get('track') || '';
          const oidParam = searchParams.get('oid') || '';
          const cleanedOrder = rawOrder.replace(/^(HF|DZ)-/i, '').trim();
          const orderDigits = /^\d+$/.test(cleanedOrder) ? Number(cleanedOrder) : 0;

          let matched = initialTailor;
          if (targetSlug && usableTailors.length > 0) {
            matched = usableTailors.find(t => isTailorMatch(t, targetSlug)) || matched;
          }
          if (!matched && usableTailors.length > 0) {
            matched = usableTailors[0];
          }

          if (matched) {
            setSelectedTailor(matched);
            if (rawOrder || oidParam) {
              const formattedNo = orderDigits > 0
                ? `HF-${String(orderDigits).padStart(3, '0')}`
                : rawOrder.toUpperCase();
              setOrderNo(formattedNo || oidParam);
              executeTrackOrder(matched, orderDigits > 0 ? orderDigits : rawOrder, oidParam);
            }
          }
        }
      } catch (err) {
        console.error('Error loading track order tailors:', err);
      } finally {
        if (mounted) setTailorsLoading(false);
      }
    };

    loadTailorsAndParams();

    return () => { mounted = false; };
  }, [initialTailor, executeTrackOrder]);

  const filteredTailors = useMemo(() => {
    if (!tailorQuery.trim()) return tailors;
    const q = tailorQuery.toLowerCase().trim();
    return tailors.filter(t => 
      t.shopName.toLowerCase().includes(q) ||
      (t.ownerName && t.ownerName.toLowerCase().includes(q)) ||
      t.city.toLowerCase().includes(q) ||
      t.area.toLowerCase().includes(q) ||
      (t.mobile && t.mobile.includes(q))
    );
  }, [tailors, tailorQuery]);

  const handleTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = orderNo.replace(/^(HF|DZ)-/i, '').trim();
    const n = /^\d+$/.test(cleaned) ? Number(cleaned) : 0;
    if (!selectedTailor) { 
      setMessage('Please choose your tailor shop first.'); 
      return; 
    }
    if (!n && !cleaned) { 
      setMessage('Please enter a valid order number (e.g. HF-001 or 1).'); 
      return; 
    }
    executeTrackOrder(selectedTailor, n || cleaned);
  };

  const current = order ? normalizeStatus(order.status) : '';
  const currentIndex = statusSteps.indexOf(current);
  const balance = Math.max(0, Number(order?.total_amount || 0) - Number(order?.paid_amount || 0));
  const paymentLabel = order && order.paid_amount >= order.total_amount && order.total_amount > 0 
    ? 'Paid in Full' 
    : order?.paid_amount > 0 ? 'Partially Paid' : 'Unpaid';

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#EFF9F3] via-[#F3FAF6] to-[#E5F2EB] px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
      <div className="max-w-4xl mx-auto">
        
        {/* Top Header */}
        <div className="text-center max-w-2xl mx-auto mb-7">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EAF5EF] border border-[#D5EADF] text-[#075B3A] text-xs font-black uppercase tracking-wider">
            <PackageCheck className="w-4 h-4" /> Customer Order Tracking
          </div>
          <h1 className="mt-3 text-3xl sm:text-4xl font-black tracking-tight text-[#172033]">
            Track Your Tailoring Order
          </h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600 leading-relaxed">
            Select your registered tailor shop and enter your order number to see real-time progress, delivery date and payment balance.
          </p>
        </div>

        {/* Main Tracking Card */}
        <div className="bg-white rounded-3xl border border-[#DCE7E0] shadow-xl overflow-hidden">
          
          {/* STEP 1: Choose Tailor */}
          <div className="bg-gradient-to-br from-[#073B28] via-[#075B3A] to-[#0B2B1E] text-white p-5 sm:p-6">
            {!selectedTailor ? (
              <>
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                    <Scissors className="w-5 h-5 text-emerald-200" />
                  </div>
                  <div>
                    <p className="text-xs uppercase tracking-widest text-emerald-200/80 font-bold">Step 1</p>
                    <h2 className="text-lg sm:text-xl font-black">Choose Registered Tailor Shop</h2>
                  </div>
                </div>

                <div className="mt-4 relative">
                  <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-emerald-100/60" />
                  <input 
                    value={tailorQuery} 
                    onChange={e => setTailorQuery(e.target.value)} 
                    placeholder="Search by tailor shop name, city or phone..." 
                    className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-white/10 border border-white/15 text-white placeholder:text-emerald-100/50 outline-none focus:bg-white/15 focus:border-emerald-300/50 text-sm" 
                  />
                </div>

                <div className="mt-3 grid sm:grid-cols-2 gap-2.5 max-h-56 overflow-y-auto pr-1 custom-scrollbar">
                  {filteredTailors.map(t => (
                    <button 
                      type="button" 
                      key={t.id} 
                      onClick={() => {
                        setSelectedTailor(t);
                        setTailorQuery('');
                        setMessage('');
                      }} 
                      className="text-left p-3 rounded-2xl bg-white/10 hover:bg-white/20 border border-white/15 transition-all cursor-pointer flex items-center gap-3 group"
                    >
                      <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center font-bold text-emerald-200 shrink-0 group-hover:scale-105 transition-transform">
                        {t.shopName.charAt(0)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <p className="font-bold truncate text-sm text-white group-hover:text-emerald-200 transition-colors">
                            {t.shopName}
                          </p>
                          {t.isVerified && <ShieldCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />}
                        </div>
                        <p className="text-xs text-emerald-100/70 truncate">
                          {t.city}{t.area ? ` • ${t.area}` : ''}
                        </p>
                      </div>
                    </button>
                  ))}

                  {!tailorsLoading && filteredTailors.length === 0 && (
                    <div className="col-span-2 text-center py-6 text-sm text-emerald-100/70">
                      No Professional or Business tailor shop found for this search.
                    </div>
                  )}
                  {tailorsLoading && (
                    <div className="col-span-2 text-center py-6 text-sm text-emerald-100/70">
                      Loading registered tailor shops…
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                    <Scissors className="w-5 h-5 text-emerald-200" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs uppercase tracking-widest text-emerald-200/80 font-bold">Selected Shop</p>
                    <h2 className="text-lg sm:text-xl font-black truncate">{selectedTailor.shopName}</h2>
                    <p className="text-xs text-emerald-100/70 truncate">{selectedTailor.city}{selectedTailor.area ? ` • ${selectedTailor.area}` : ''}</p>
                  </div>
                </div>
                <button 
                  type="button" 
                  onClick={() => {
                    setSelectedTailor(null);
                    setOrder(null);
                    setMessage('');
                  }} 
                  className="shrink-0 text-xs font-bold px-3.5 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 transition cursor-pointer"
                >
                  Change Tailor
                </button>
              </div>
            )}
          </div>

          {/* STEP 2: Enter Order Number */}
          <form onSubmit={handleTrackSubmit} className="p-5 sm:p-7 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-[#EAF5EF] text-[#075B3A] flex items-center justify-center shrink-0">
                <Search className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs uppercase tracking-widest text-[#075B3A] font-black">Step 2</p>
                <h2 className="text-lg sm:text-xl font-black text-slate-900">
                  {selectedTailor ? `Enter Order Number for ${selectedTailor.shopName}` : 'Enter Order Number'}
                </h2>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <input 
                value={orderNo} 
                onChange={e => setOrderNo(e.target.value.toUpperCase())} 
                placeholder="e.g. HF-001 or 1" 
                className="flex-1 px-4 py-3.5 rounded-xl border-2 border-slate-200 bg-slate-50 focus:bg-white focus:border-[#075B3A] outline-none text-base sm:text-lg font-black tracking-wide text-slate-900 placeholder:font-normal placeholder:text-slate-400" 
              />
              <button 
                type="submit" 
                disabled={loading} 
                className="sm:min-w-[180px] py-3.5 px-6 rounded-xl bg-[#075B3A] hover:bg-[#064E31] disabled:opacity-60 text-white font-black shadow-lg shadow-[#075B3A]/20 transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                {loading ? 'Checking…' : 'Track Order Status'}
              </button>
            </div>

            {message && (
              <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-900 animate-in fade-in flex items-start gap-2">
                <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>{message}</span>
              </div>
            )}
          </form>
        </div>

        {/* ORDER TRACKING RESULT */}
        {order && selectedTailor && (
          <div className="mt-6 space-y-5 animate-in fade-in duration-300">
            {/* Status Header & Timeline Card */}
            <div className="rounded-3xl overflow-hidden border border-[#DCE7E0] bg-white shadow-xl">
              <div className="bg-gradient-to-r from-[#073B28] to-[#075B3A] text-white p-5 sm:p-7">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <p className="text-xs uppercase tracking-widest text-emerald-200/80 font-bold">
                      {selectedTailor.shopName}
                    </p>
                    <h2 className="text-2xl sm:text-3xl font-black mt-1">
                      HF-{String(order.order_number || 0).padStart(3, '0')}
                    </h2>
                  </div>
                  <div className="inline-flex items-center gap-2 self-start sm:self-auto px-4 py-2 rounded-full bg-white/10 border border-white/15 text-sm font-black">
                    <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                    <span>{current}</span>
                  </div>
                </div>
              </div>

              {/* Steps Progress */}
              <div className="p-5 sm:p-7">
                <div className="grid grid-cols-5 gap-1 sm:gap-3">
                  {statusSteps.map((step, i) => {
                    const done = i <= currentIndex; 
                    const active = i === currentIndex; 
                    return (
                      <div key={step} className="text-center relative">
                        <div className={`mx-auto w-9 h-9 sm:w-11 sm:h-11 rounded-full flex items-center justify-center border-2 transition-all ${done ? 'bg-[#075B3A] border-[#075B3A] text-white' : 'bg-white border-slate-200 text-slate-300'} ${active ? 'ring-4 ring-[#075B3A]/20 scale-105' : ''}`}>
                          {done ? <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" /> : <Circle className="w-4 h-4 sm:w-5 sm:h-5" />}
                        </div>
                        <p className={`mt-2 text-[9px] sm:text-xs font-bold ${active ? 'text-[#075B3A]' : 'text-slate-500'}`}>
                          {step}
                        </p>
                        {i < statusSteps.length - 1 && (
                          <div className={`hidden sm:block h-1 rounded-full mt-[-24px] mb-[20px] ml-[55%] w-[90%] ${i < currentIndex ? 'bg-[#075B3A]' : 'bg-slate-100'}`} />
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Order Details Grid */}
            <div className="grid lg:grid-cols-3 gap-5">
              <div className="lg:col-span-2 grid sm:grid-cols-2 gap-4">
                {/* Customer */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                  <div className="flex items-center gap-2 text-[#075B3A]">
                    <User className="w-4 h-4"/>
                    <span className="text-xs uppercase tracking-wider font-black">Customer</span>
                  </div>
                  <p className="mt-2 text-lg font-black text-slate-900">{order.customer_name || 'Customer'}</p>
                  <p className="mt-1 text-sm font-semibold text-slate-500 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5"/>{order.mobile || '—'}
                  </p>
                </div>

                {/* Garment */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                  <div className="flex items-center gap-2 text-[#075B3A]">
                    <Shirt className="w-4 h-4"/>
                    <span className="text-xs uppercase tracking-wider font-black">Garment & Cloth</span>
                  </div>
                  <p className="mt-2 text-lg font-black text-slate-900">{order.garment || 'Custom Stitching'}</p>
                  <p className="mt-1 text-sm font-semibold text-slate-500">{order.fabric || 'Customer Fabric'}</p>
                </div>

                {/* Dates */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                  <div className="flex items-center gap-2 text-[#075B3A]">
                    <CalendarDays className="w-4 h-4"/>
                    <span className="text-xs uppercase tracking-wider font-black">Dates</span>
                  </div>
                  <p className="mt-2 text-sm font-bold text-slate-900">
                    Booked: {order.order_date ? new Date(order.order_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-500">
                    Delivery Due: {order.due_date ? new Date(order.due_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                  </p>
                </div>

                {/* Payment Summary */}
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
                  <div className="flex items-center gap-2 text-[#075B3A]">
                    <CreditCard className="w-4 h-4"/>
                    <span className="text-xs uppercase tracking-wider font-black">Payment Summary</span>
                  </div>
                  <div className="mt-3 grid grid-cols-3 gap-2 text-center">
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase">Total</p>
                      <p className="text-sm font-black text-slate-900">{money(order.total_amount)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase">Paid</p>
                      <p className="text-sm font-black text-[#075B3A]">{money(order.paid_amount)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-slate-400 font-bold uppercase">Due</p>
                      <p className="text-sm font-black text-amber-600">{money(balance)}</p>
                    </div>
                  </div>
                  <p className="mt-3 text-xs font-black text-slate-500">
                    Status: <span className="text-slate-900">{paymentLabel}</span>
                  </p>
                </div>
              </div>

              {/* Status Notice */}
              <div className="bg-gradient-to-br from-[#FFF8ED] to-white rounded-2xl border border-amber-200 p-5 shadow-sm flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-2 text-amber-700">
                    <Clock3 className="w-4 h-4"/>
                    <span className="text-xs uppercase tracking-wider font-black">Order Status</span>
                  </div>
                  <p className="mt-3 text-sm font-semibold text-slate-600">
                    Your tailoring order is currently <strong className="text-slate-900">{current}</strong>.
                  </p>
                  <p className="mt-2 text-sm font-semibold text-slate-600">
                    Expected Delivery: <strong className="text-slate-900">{order.due_date ? new Date(order.due_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : 'As discussed'}</strong>
                  </p>
                </div>
                <div className="mt-5 rounded-xl bg-white border border-amber-100 p-3 text-xs text-slate-500 font-semibold">
                  Customer measurements are kept private and secure.
                </div>
              </div>
            </div>
          </div>
        )}

        {onBack && (
          <button 
            type="button" 
            onClick={onBack} 
            className="mt-8 inline-flex items-center gap-2 text-sm font-bold text-[#075B3A] hover:underline cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4"/> Back
          </button>
        )}
      </div>
    </div>
  );
};
