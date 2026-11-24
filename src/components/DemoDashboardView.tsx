import React, { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, PlayCircle, Video, Users, LayoutDashboard, FileText, Ruler, UserRound, CreditCard, Download } from 'lucide-react';
import { Navbar } from './Navbar';
import { TopHeader } from './TopHeader';
import { DashboardView } from './DashboardView';
import { TrackOrderView } from './TrackOrderView';
import { OrdersView } from './OrdersView';
import { MeasurementsMainView } from './MeasurementsMainView';
import { CustomerListView } from './CustomerListView';
import { CustomerProfileView } from './CustomerProfileView';
import { CustomerFormModal } from './CustomerFormModal';
import { QuickOrderModal } from './QuickOrderModal';
import { PaymentModal } from './PaymentModal';
import { InstallAppModal } from './InstallAppModal';
import { OfflinePwaBar } from './OfflinePwaBar';
import { INITIAL_CUSTOMERS } from '../data/initialCustomers';
import { INITIAL_ORDERS } from '../data/ordersData';
import { INITIAL_PAYMENTS } from '../data/paymentsData';
import { DEFAULT_WORKSHOP } from '../data/workshopProfile';
import { InventoryView } from './InventoryView';
import { INITIAL_INVENTORY_ITEMS, INITIAL_INVENTORY_LOGS } from '../data/initialInventory';
import { Customer, TailoringOrder, PaymentRecord, ActiveTab, MeasurementUnit, StaffMember, InventoryItem, InventoryLog, POSSaleRecord, InventoryLogType } from '../types';
import { supabase } from '../lib/supabase';

interface DemoDashboardViewProps { onExit: () => void; }

const DEMO_CUSTOMERS_KEY = 'darzzy_demo_customers';
const DEMO_ORDERS_KEY = 'darzzy_demo_orders';
const DEMO_PAYMENTS_KEY = 'darzzy_demo_payments';
const DEMO_INVENTORY_KEY = 'darzzy_demo_inventory';
const DEMO_CATEGORIES_KEY = 'darzzy_demo_categories';
const DEMO_UNITS_KEY = 'darzzy_demo_units';

export const DemoDashboardView: React.FC<DemoDashboardViewProps> = ({ onExit }) => {
  const demoWorkshop = { ...DEFAULT_WORKSHOP, shopName: 'Demo Tailors', ownerName: 'Ahmed Tailor', email: 'contact@darzzy.com', mobile: '0300 1234567', city: 'Islamabad', isDemoAccount: true };
  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [showInstallModal, setShowInstallModal] = useState(false);
  const [categories, setCategories] = useState<string[]>(() => ['Fabric', 'Accessories', 'ReadyMade', 'Cotton & Lawn', 'Silk & Boski', 'Buttons & Bukram', 'Threads & Laces', 'Other']);
  const [units, setUnits] = useState<string[]>(() => ['Meters', 'Yards', 'Pieces', 'Rolls', 'Boxes', 'Packets', 'Dozens', 'Sets']);
  const [customers, setCustomers] = useState<Customer[]>(() => {
    try { const saved = localStorage.getItem(DEMO_CUSTOMERS_KEY); if (saved) { const parsed = JSON.parse(saved); if (Array.isArray(parsed)) return parsed.slice(0,10); } } catch {}
    return INITIAL_CUSTOMERS.slice(0,5);
  });
  const [orders, setOrders] = useState<TailoringOrder[]>(() => {
    try { const saved = localStorage.getItem(DEMO_ORDERS_KEY); if (saved) { const parsed = JSON.parse(saved); if (Array.isArray(parsed)) return parsed; } } catch {}
    return INITIAL_ORDERS.map(o => ({...o}));
  });
  const [payments, setPayments] = useState<PaymentRecord[]>(() => {
    try { const saved = localStorage.getItem(DEMO_PAYMENTS_KEY); if (saved) { const parsed = JSON.parse(saved); if (Array.isArray(parsed)) return parsed; } } catch {}
    return INITIAL_PAYMENTS.map(p => ({...p}));
  });
  const [inventory, setInventory] = useState<InventoryItem[]>(() => {
    try { const saved = localStorage.getItem(DEMO_INVENTORY_KEY); if (saved) { const parsed = JSON.parse(saved); if (Array.isArray(parsed)) return parsed; } } catch {}
    return INITIAL_INVENTORY_ITEMS.map(i => ({...i}));
  });
  const [logs, setLogs] = useState<InventoryLog[]>(INITIAL_INVENTORY_LOGS);
  const [posSales, setPosSales] = useState<POSSaleRecord[]>([]);

  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [orderCustomer, setOrderCustomer] = useState<Customer | null>(null);
  const [showPayment, setShowPayment] = useState(false);
  const [paymentOrderId, setPaymentOrderId] = useState<string | null>(null);
  const [showVideo, setShowVideo] = useState(false);
  const [tutorialUrl, setTutorialUrl] = useState('');

  const demoStaff: StaffMember[] = [];

  const selectCustomer = (customer: Customer) => { setSelectedCustomer(customer); };
  const updateCustomer = (customerId: string, updater: (c: Customer) => Customer) => setCustomers(prev => prev.map(c => c.id === customerId ? updater(c) : c));

  const handleSaveDemoCustomer = (data: Partial<Customer>) => {
    if (customers.length >= 10) return;
    const now = new Date().toISOString();
    const customer: Customer = {
      id: `demo-${Date.now()}`, customerNumber: customers.length + 1, name: data.name || 'Demo Customer', mobile: data.mobile || '',
      email: data.email, gender: data.gender || 'Male', address: data.address, city: data.city || 'Islamabad', tag: 'Regular', orderCount: 0,
      lastVisitDate: now, createdAt: now, notes: [], measurements: [], measurementHistory: [],
    };
    setCustomers(prev => [...prev, customer].slice(0,10));
    setSelectedCustomer(customer);
    setShowAddCustomer(false);
  };

  const deleteCustomer = (customer: Customer) => {
    setCustomers(prev => prev.filter(c => c.id !== customer.id));
    if (selectedCustomer?.id === customer.id) setSelectedCustomer(null);
  };

  const saveMeasurement = (customerId: string, garmentType: string, unit: MeasurementUnit, values: Record<string,string>, notes: string, updatedBy: string) => {
    const now = new Date().toISOString();
    updateCustomer(customerId, c => {
      const record = { id: `demo-meas-${Date.now()}`, garmentType, unit, values, notes, updatedAt: now, updatedBy };
      return { ...c, measurements: [...(c.measurements || []).filter(m => m.garmentType !== garmentType), record], measurementHistory: [...(c.measurementHistory || []), record] };
    });
  };

  const deleteMeasurement = (customerId: string, measurementId: string) => updateCustomer(customerId, c => ({ ...c, measurements: (c.measurements || []).filter(m => m.id !== measurementId) }));

  const openOrder = (customer?: Customer) => {
    const target = customer || selectedCustomer || customers[0] || null;
    if (target) { setOrderCustomer(target); setActiveTab('orders'); }
  };

  const confirmOrder = (customerId: string, details: any) => {
    const customer = customers.find(c => c.id === customerId); if (!customer) return;
    const orderNumber = Math.max(0, ...orders.map(o => Number(o.orderNumber || 0))) + 1;
    const newOrder: TailoringOrder = {
      id: `demo-order-${Date.now()}`, orderNumber, customerName: customer.name, mobile: customer.mobile, garment: details.item, fabric: details.fabric,
      status: 'Pending', date: new Date().toLocaleDateString('en-PK',{day:'2-digit',month:'short',year:'numeric'}), dueDate: details.dueDate,
      totalAmount: details.totalAmount || 0, paidAmount: details.advancePaid || 0, notes: details.notes, priority: details.priority === 'Rush / Urgent' ? 'Urgent' : 'Normal', badgeColor: 'bg-amber-50 text-amber-900 border-amber-300'
    };
    setOrders(prev => [newOrder, ...prev]);
    updateCustomer(customerId, c => ({ ...c, orderCount: c.orderCount + 1, lastVisitDate: new Date().toISOString() }));
    if ((details.advancePaid || 0) > 0) {
      const payment: PaymentRecord = { id:`demo-payment-${Date.now()}`, orderId:newOrder.id, orderNumber, customerId, customerName:customer.name, mobile:customer.mobile, date:new Date().toISOString(), amount:details.advancePaid, method:details.paymentMethod || 'Cash', status:'Partial Advance' };
      setPayments(prev => [payment, ...prev]);
    }
    setOrderCustomer(null);
  };

  const updateOrderStatus = (orderId: string, status: 'Pending'|'Completed') => setOrders(prev => prev.map(o => o.id === orderId ? {...o,status,badgeColor:status==='Completed'?'bg-emerald-50 text-emerald-900 border-emerald-300':'bg-amber-50 text-amber-900 border-amber-300'} : o));
  const deleteOrder = (orderId: string) => setOrders(prev => prev.filter(o => o.id !== orderId));

  const recordPayment = (details: {customerId:string;orderId:string;amount:number;method:'Cash'|'EasyPaisa'|'JazzCash'|'Bank Transfer';note:string}) => {
    const order = orders.find(o => o.id === details.orderId); const customer = customers.find(c => c.id === details.customerId); if (!order || !customer) return;
    const amount = Math.min(details.amount, Math.max(0, order.totalAmount - order.paidAmount));
    setOrders(prev => prev.map(o => o.id === order.id ? {...o, paidAmount:o.paidAmount+amount, status:o.paidAmount+amount >= o.totalAmount ? 'Completed' : o.status} : o));
    setPayments(prev => [{id:`demo-payment-${Date.now()}`,orderId:order.id,orderNumber:order.orderNumber,customerId:customer.id,customerName:customer.name,mobile:customer.mobile,date:new Date().toISOString(),amount,method:details.method,status:'Settled',note:details.note},...prev]);
    setShowPayment(false);
  };

  const handleSaveDemoItem = (itemData: Partial<InventoryItem>) => {
    if (itemData.id) {
      setInventory(prev => prev.map(i => i.id === itemData.id ? { ...i, ...itemData, updatedAt: new Date().toISOString() } as InventoryItem : i));
    } else {
      const newItem: InventoryItem = {
        id: `demo-inv-${Date.now()}`,
        name: itemData.name || 'New Item',
        code: itemData.code || `ITM-${Math.floor(100 + Math.random() * 900)}`,
        category: itemData.category || 'Fabric',
        unit: itemData.unit || 'Meters',
        quantity: Number(itemData.quantity) || 0,
        minStockAlert: Number(itemData.minStockAlert) || 5,
        costPrice: Number(itemData.costPrice) || 0,
        sellingPrice: Number(itemData.sellingPrice) || 0,
        color: itemData.color,
        brand: itemData.brand,
        supplierName: itemData.supplierName,
        supplierPhone: itemData.supplierPhone,
        rackLocation: itemData.rackLocation,
        notes: itemData.notes,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setInventory(prev => [newItem, ...prev]);
    }
  };

  const handleDeleteDemoItem = (itemId: string) => {
    setInventory(prev => prev.filter(i => i.id !== itemId));
  };

  const handleAdjustDemoStock = (
    itemId: string,
    type: InventoryLogType,
    quantityChange: number,
    unitPrice?: number,
    reason?: string
  ) => {
    const targetItem = inventory.find(i => i.id === itemId);
    if (!targetItem) return;
    const newQty = Math.max(0, targetItem.quantity + quantityChange);
    setInventory(prev => prev.map(i => i.id === itemId ? { ...i, quantity: newQty, updatedAt: new Date().toISOString() } : i));
    const newLog: InventoryLog = {
      id: `demo-log-${Date.now()}`,
      itemId,
      itemName: targetItem.name,
      type,
      quantityChange,
      previousQuantity: targetItem.quantity,
      newQuantity: newQty,
      unitPrice: unitPrice ?? targetItem.costPrice,
      totalPrice: unitPrice ? Math.abs(quantityChange) * unitPrice : undefined,
      reason,
      date: new Date().toISOString(),
    };
    setLogs(prev => [newLog, ...prev]);
  };

  const handleCompleteDemoPOSSale = (sale: POSSaleRecord) => {
    setPosSales(prev => [sale, ...prev]);
    setInventory(prev => {
      let updated = [...prev];
      sale.items.forEach(cartItem => {
        updated = updated.map(invItem => {
          if (invItem.id === cartItem.item.id) {
            return { ...invItem, quantity: Math.max(0, invItem.quantity - cartItem.quantity), updatedAt: new Date().toISOString() };
          }
          return invItem;
        });
      });
      return updated;
    });
  };

  const measurementCount = useMemo(() => customers.filter(c => (c.measurements?.length || 0) > 0).length, [customers]);

  return (
    <div className="premium-app-shell min-h-screen bg-[#F8F7F2] text-[#172033] flex flex-col lg:flex-row font-sans">
      <Navbar activeTab={activeTab} workshop={demoWorkshop} onSelectTab={setActiveTab} onOpenAddCustomer={() => setShowAddCustomer(true)} customerCount={customers.length} measurementCount={measurementCount} isSuperAdmin={false} />
      <div className="flex-1 flex flex-col min-w-0 overflow-x-hidden">
        {/* Offline and PWA Install Notification Bar */}
        <OfflinePwaBar />

        <TopHeader customers={customers} workshop={demoWorkshop} onSelectCustomer={c=>{selectCustomer(c);setActiveTab('customers')}} onOpenAddCustomer={() => setShowAddCustomer(true)} onQuickOrder={openOrder} orders={orders} payments={payments} onLogout={onExit} onViewLandingPage={onExit} activeTab={activeTab} />
        <div className="px-4 sm:px-6 lg:px-8 pt-4">
          <div className="max-w-7xl mx-auto rounded-2xl border border-emerald-200 bg-[#EAF5EF] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-white text-[#075B3A] flex items-center justify-center shadow-sm">
                <PlayCircle className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-[#075B3A]">DARZZY Live Demo</p>
                <p className="text-xs text-slate-600">Fully interactive sample workspace · demo data stays in this browser · maximum 10 customers.</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowInstallModal(true)}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-emerald-50 text-[#075B3A] border border-emerald-300 text-xs font-bold shadow-xs transition active:scale-98 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download App</span>
              </button>
              <button
                type="button"
                onClick={onExit}
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#075B3A] hover:bg-[#064E31] text-white text-xs font-bold cursor-pointer transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Exit Demo</span>
              </button>
            </div>
          </div>
        </div>
        {tutorialUrl && <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-4"><div className="rounded-2xl border border-emerald-200 bg-white p-4 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-3"><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-xl bg-[#EAF5EF] text-[#075B3A] flex items-center justify-center"><Video className="w-5 h-5"/></div><div><p className="font-bold text-sm text-slate-900">How to Use DARZZY</p><p className="text-xs text-slate-500">Official tutorial from the DARZZY team.</p></div></div><button onClick={()=>setShowVideo(v=>!v)} className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#075B3A] text-white text-xs font-bold cursor-pointer"><PlayCircle className="w-4 h-4"/>{showVideo?'Hide Tutorial':'Watch Tutorial'}</button></div>{showVideo&&<div className="mt-3 rounded-2xl overflow-hidden border border-slate-200 bg-black aspect-video"><iframe className="w-full h-full" src={tutorialUrl} title="DARZZY Tutorial" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen/></div>}</div>}
        <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-4"><div className="rounded-2xl border border-emerald-200 bg-[#EAF5EF] px-4 py-3 flex items-center gap-3"><Users className="w-5 h-5 text-[#075B3A]"/><p className="text-xs font-semibold text-[#075B3A]">Demo customer storage: {customers.length}/10 profiles · Customers, measurements, orders, inventory and POS are interactive.</p></div></div>

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {activeTab==='dashboard' && <DashboardView customers={customers} workshop={demoWorkshop} onSelectCustomer={c=>{selectCustomer(c);setActiveTab('customers')}} onOpenAddCustomer={()=>setShowAddCustomer(true)} onNavigateTab={setActiveTab} onQuickOrder={openOrder} onOpenPaymentModal={()=>setShowPayment(true)} orders={orders} payments={payments}/>} 
          {activeTab==='customers' && (
            selectedCustomer ? (
              <CustomerProfileView
                customer={selectedCustomer}
                workshop={demoWorkshop}
                onBack={() => setSelectedCustomer(null)}
                onEdit={(c) => setSelectedCustomer(c)}
                onQuickOrder={openOrder}
                onAddNote={(id, note) => {
                  updateCustomer(id, c => ({ ...c, notes: [...c.notes, { id: `note-${Date.now()}`, text: note, createdAt: new Date().toISOString() }] }));
                }}
                onDeleteNote={(id, noteId) => {
                  updateCustomer(id, c => ({ ...c, notes: c.notes.filter(n => n.id !== noteId) }));
                }}
                onSaveMeasurement={saveMeasurement}
                onDeleteMeasurement={deleteMeasurement}
                payments={payments}
                orders={orders}
                canPrintSlip={true}
              />
            ) : (
              <CustomerListView
                customers={customers}
                onSelectCustomer={(c) => setSelectedCustomer(c)}
                onEditCustomer={() => {}}
                onOpenAddCustomer={() => setShowAddCustomer(true)}
                onQuickOrder={openOrder}
                onDeleteCustomer={deleteCustomer}
              />
            )
          )} 
          {activeTab==='orders' && <OrdersView customers={customers} orders={orders} workshop={demoWorkshop} onUpdateOrderStatus={updateOrderStatus} onDeleteOrder={deleteOrder} onOpenNewOrder={c=>openOrder(c)} onOpenPaymentModal={orderId=>{setPaymentOrderId(orderId || null);setShowPayment(true)}}/>}
          {activeTab==='inventory' && (
            <InventoryView
              inventory={inventory}
              logs={logs}
              posSales={posSales}
              customers={customers}
              workshop={demoWorkshop}
              categories={categories}
              units={units}
              onSaveCategories={setCategories}
              onSaveUnits={setUnits}
              onSaveItem={handleSaveDemoItem}
              onDeleteItem={handleDeleteDemoItem}
              onAdjustStock={handleAdjustDemoStock}
              onCompletePOSSale={handleCompleteDemoPOSSale}
            />
          )}
          {activeTab==='track-order' && <TrackOrderView orders={orders}/>}
          {activeTab==='measurements' && <MeasurementsMainView customers={customers} selectedCustomer={selectedCustomer} workshop={demoWorkshop} onSelectCustomer={c=>setSelectedCustomer(c)} onSaveMeasurement={saveMeasurement} onDeleteMeasurement={deleteMeasurement} onQuickOrder={openOrder} onOpenAddCustomer={()=>setShowAddCustomer(true)} onViewProfile={c=>{setSelectedCustomer(c);setActiveTab('customers')}}/>}
          {activeTab==='payments' && <div className="space-y-5"><div><h1 className="text-xl font-bold">Demo Payments</h1><p className="text-sm text-slate-500 mt-1">Record and review sample customer payments.</p></div><div className="bg-white rounded-2xl border border-slate-200 overflow-hidden"><div className="overflow-x-auto"><table className="w-full min-w-[720px] text-sm"><thead className="bg-slate-50 text-xs text-slate-500"><tr><th className="text-left p-4">Customer</th><th className="text-left p-4">Order</th><th className="text-left p-4">Amount</th><th className="text-left p-4">Method</th><th className="text-left p-4">Date</th></tr></thead><tbody>{payments.map(p=><tr key={p.id} className="border-t border-slate-100"><td className="p-4 font-semibold">{p.customerName}</td><td className="p-4">#{String(p.orderNumber||'—')}</td><td className="p-4 font-semibold">Rs. {p.amount.toLocaleString()}</td><td className="p-4">{p.method}</td><td className="p-4 text-slate-500">{p.date}</td></tr>)}</tbody></table></div></div></div>}
          {activeTab==='reports' && <div className="bg-white rounded-2xl border border-slate-200 p-6"><h1 className="text-xl font-bold">Demo Reports</h1><div className="grid sm:grid-cols-3 gap-4 mt-5"><div className="p-4 rounded-xl bg-emerald-50"><p className="text-xs text-slate-500">Customers</p><strong className="text-2xl text-[#075B3A]">{customers.length}</strong></div><div className="p-4 rounded-xl bg-amber-50"><p className="text-xs text-slate-500">Pending Orders</p><strong className="text-2xl">{orders.filter(o=>o.status==='Pending').length}</strong></div><div className="p-4 rounded-xl bg-blue-50"><p className="text-xs text-slate-500">Measurements</p><strong className="text-2xl">{measurementCount}</strong></div></div></div>}
          {activeTab==='find-tailors' && <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center"><div className="w-12 h-12 rounded-2xl bg-emerald-50 text-[#075B3A] flex items-center justify-center mx-auto"><UserRound className="w-6 h-6"/></div><h2 className="text-xl font-bold mt-4">Find Tailors</h2><p className="text-sm text-slate-500 mt-2">The public Find Tailors directory is available from the main website.</p><button onClick={onExit} className="mt-5 px-5 py-2.5 rounded-xl bg-[#075B3A] text-white text-sm font-bold cursor-pointer">Open Public Directory</button></div>}
        </main>
      </div>
      <CustomerFormModal isOpen={showAddCustomer} onClose={()=>setShowAddCustomer(false)} onSave={handleSaveDemoCustomer} allCustomers={customers} onSelectCustomer={selectCustomer}/>
      <QuickOrderModal isOpen={Boolean(orderCustomer)} onClose={()=>setOrderCustomer(null)} customer={orderCustomer} staff={demoStaff} inventory={inventory} onConfirmOrder={confirmOrder}/>
      <PaymentModal isOpen={showPayment} onClose={()=>setShowPayment(false)} customers={customers} orders={orders} initialOrderId={paymentOrderId} onPaymentRecorded={recordPayment}/>
      <InstallAppModal isOpen={showInstallModal} onClose={() => setShowInstallModal(false)} />
    </div>
  );
};
