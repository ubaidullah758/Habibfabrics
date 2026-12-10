import React, { useState } from 'react';
import { 
  FileText, 
  Search, 
  Plus, 
  ChevronRight,
  User,
  Scissors, 
  CreditCard,
  Trash2,
  Phone,
  MessageCircle,
  Printer,
  CheckCircle2,
  UserRound
} from 'lucide-react';
import { Customer, OrderStatus, StaffAssignment, StaffMember, TailoringOrder, WorkshopProfile } from '../types';
import { matchCustomer } from '../utils/pakistanPhone';
import { openWhatsAppLink, generateStatusWhatsAppMessage } from '../utils/whatsapp';
import { useLanguage } from '../context/LanguageContext';
import { FlipPrintSlipModal } from './FlipPrintSlipModal';
import { DEFAULT_WORKSHOP } from '../data/workshopProfile';
import { formatOrderCode } from '../utils/idGenerators';
import { translateOrderStatus, translateOrderPriority, translateGarmentList } from '../utils/i18nHelpers';

interface OrdersViewProps {
  customers: Customer[];
  orders: TailoringOrder[];
  workshop?: WorkshopProfile;
  staff?: StaffMember[];
  assignments?: StaffAssignment[];
  onConfirmOrderComplete?: (orderId: string) => Promise<void> | void;
  onAssignWorker?: (orderId: string, staffId: string) => Promise<void> | void;
  onUpdateOrderStatus: (orderId: string, status: OrderStatus) => void;
  onDeleteOrder?: (orderId: string) => void;
  onOpenNewOrder: (customer?: Customer) => void;
  onOpenPaymentModal: (orderId?: string, customerName?: string, remaining?: number) => void;
}

export const OrdersView: React.FC<OrdersViewProps> = ({
  customers,
  orders,
  workshop = DEFAULT_WORKSHOP,
  staff = [],
  assignments = [],
  onConfirmOrderComplete,
  onAssignWorker,
  onUpdateOrderStatus,
  onDeleteOrder,
  onOpenNewOrder,
  onOpenPaymentModal,
}) => {
  const [filterStatus, setFilterStatus] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<TailoringOrder | null>(null);
  const [detailFlipped, setDetailFlipped] = useState(false);
  const [detailAnimating, setDetailAnimating] = useState(false);
  
  // Printing slip state
  const [slipOrder, setSlipOrder] = useState<TailoringOrder | null>(null);
  const [isSlipModalOpen, setIsSlipModalOpen] = useState(false);

  const { t, tr, isRTL } = useLanguage();

  const activeWorkers = staff.filter(
    (s) => s.active && s.roleType !== 'cashier' && s.roleType !== 'inventory_staff' && !['POS Cashier', 'Inventory Staff'].includes(s.role)
  );

  const getWorkerInfoForOrder = (orderId: string) => {
    const orderAssigns = assignments.filter((a) => a.orderId === orderId && a.status !== 'Handed Over');
    if (orderAssigns.length === 0) return null;
    const latest = orderAssigns[0];
    const workerObj = staff.find((s) => s.id === latest.staffId);
    const workerName = workerObj?.name || latest.staffName || 'Worker';
    return {
      assignment: latest,
      workerName,
      isWorkerCompleted: latest.status === 'Completed',
    };
  };

  const workerCompletedOrders = orders.filter((order) => {
    if (order.status === 'Completed') return false;
    const info = getWorkerInfoForOrder(order.id);
    return Boolean(info?.isWorkerCompleted);
  });

  const flipDetailCard = () => {
    if (detailAnimating) return;
    setDetailAnimating(true);
    window.setTimeout(() => {
      setDetailFlipped(v => !v);
      window.setTimeout(() => setDetailAnimating(false), 20);
    }, 250);
  };

  const statusCounts = {
    Pending: orders.filter((o) => o.status === 'Pending').length,
    Cutting: orders.filter((o) => o.status === 'Cutting').length,
    Ready: orders.filter((o) => o.status === 'Ready').length,
    Completed: orders.filter((o) => o.status === 'Completed').length,
  };

  const orderStatusOptions: OrderStatus[] = ['Pending', 'Cutting', 'Ready', 'Completed'];

  const getStatusLabel = (status: string): string => {
    if (status === 'All') return t('orders.all', 'All');
    return translateOrderStatus(status, tr);
  };

  const filteredOrders = orders.filter((order) => {
    const matchesStatus = filterStatus === 'All' || order.status === filterStatus;
    const q = searchQuery.toLowerCase();
    const orderNumStr = order.orderNumber ? String(order.orderNumber) : '';
    const formattedNumStr = order.orderNumber ? `hf-${String(order.orderNumber).padStart(3, '0')}` : '';
    const matchesSearch =
      order.customerName.toLowerCase().includes(q) ||
      (order.mobile && order.mobile.includes(searchQuery)) ||
      (order.garment && order.garment.toLowerCase().includes(q)) ||
      (order.id && order.id.toLowerCase().includes(q)) ||
      orderNumStr.includes(q) ||
      formattedNumStr.includes(q);
    return matchesStatus && matchesSearch;
  });

  const getStatusBadgeClass = (status: OrderStatus) => {
    switch (status) {
      case 'Pending':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'Cutting':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'In Progress':
        return 'bg-purple-100 text-purple-800 border-purple-200';
      case 'Ready':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'Completed':
        return 'bg-slate-100 text-slate-800 border-slate-200';
      default:
        return 'bg-slate-100 text-slate-800 border-slate-200';
    }
  };

  const sendWhatsAppUpdate = (order: TailoringOrder) => {
    const message = generateStatusWhatsAppMessage(order, order.customerName, workshop);
    openWhatsAppLink(order.mobile || '', message);
  };

  const handlePrintOrder = (order: TailoringOrder) => {
    setSlipOrder(order);
    setIsSlipModalOpen(true);
  };

  // Find customer object for the slip modal
  const printingCustomer: Customer = slipOrder
    ? (customers.find((c) => 
        (c.mobile && slipOrder.mobile && c.mobile.replace(/\D/g, '') === slipOrder.mobile.replace(/\D/g, '')) ||
        (c.name.toLowerCase().trim() === slipOrder.customerName.toLowerCase().trim())
      ) || {
        id: slipOrder.id || 'cust-auto',
        name: slipOrder.customerName,
        mobile: slipOrder.mobile,
        orderCount: 1,
        lastVisitDate: slipOrder.date || new Date().toISOString(),
        createdAt: slipOrder.date || new Date().toISOString(),
        notes: [],
        measurements: []
      })
    : {
        id: 'cust-temp',
        name: 'Valued Customer',
        mobile: '',
        orderCount: 1,
        lastVisitDate: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        notes: [],
      };

  return (
    <>
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-6">
      {/* Header & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0B1F3A] font-sans tracking-tight">
            {t('orders.title', 'Order Management')}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {t('orders.subtitle', 'Track bespoke tailoring orders from cutting to final delivery.')}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            id="orders-new-order-btn"
            onClick={() => onOpenNewOrder()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B1F3A] text-white font-bold text-sm shadow-sm hover:bg-[#071529] transition-colors cursor-pointer border border-[#C89214]/40"
          >
            <Plus className="w-4 h-4 text-[#E4B334]" />
            <span>{t('orders.newOrder', 'New Order')}</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {['All', 'Pending', 'Cutting', 'Ready', 'Completed'].map((status) => {
          const count = status === 'All' ? orders.length : statusCounts[status as OrderStatus] || 0;
          const isActive = filterStatus === status;
          return (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-2 ${
                isActive
                  ? 'bg-[#0B1F3A] text-white shadow-sm'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <span>{getStatusLabel(status)}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] ${
                  isActive ? 'bg-[#C89214] text-[#071529] font-extrabold' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Worker Completed Notifications Banner */}
      {workerCompletedOrders.length > 0 && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 sm:p-4 space-y-2.5 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-emerald-900">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span className="text-xs sm:text-sm font-bold">
                {tr(
                  `${workerCompletedOrders.length} Order(s) Completed by Worker — Ready for Owner Confirmation`,
                  `ورکر نے ${workerCompletedOrders.length} آرڈر مکمل کر دیے ہیں`,
                  `Worker ne ${workerCompletedOrders.length} order complete kar diye hain`
                )}
              </span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {workerCompletedOrders.map((ord) => {
              const wInfo = getWorkerInfoForOrder(ord.id);
              const assign = assignments.find(a => a.orderId === ord.id && a.status === 'Completed');
              const wObj = staff.find(s => s.id === assign?.staffId);
              const suits = ord.items?.length ? ord.items.reduce((s, i) => s + (Number(i.qty) || 1), 0) : 1;
              const rate = Number(wObj?.payRate || 0);
              const paySummary = wObj
                ? wObj.payType === 'Monthly Salary'
                  ? `ماہانہ: Rs. ${rate.toLocaleString()}`
                  : `فی سوٹ: Rs. ${rate.toLocaleString()} × ${suits} = Rs. ${(rate * suits).toLocaleString()}`
                : '';
              return (
                <div
                  key={ord.id}
                  className="inline-flex flex-wrap items-center gap-2 bg-white border border-emerald-200 rounded-xl px-3 py-1.5 text-xs shadow-2xs"
                >
                  <span className="font-mono font-bold text-[#0B1F3A]">{formatOrderCode(ord.orderNumber || ord.id)}</span>
                  <span className="font-semibold text-slate-700">{ord.customerName}</span>
                  <span className="text-emerald-700 font-bold">✓ {wInfo?.workerName}</span>
                  {paySummary && (
                    <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-amber-50 text-[#0B1F3A] border border-amber-200">
                      {paySummary}
                    </span>
                  )}
                  {onConfirmOrderComplete && (
                    <button
                      type="button"
                      onClick={() => onConfirmOrderComplete(ord.id)}
                      className="px-2 py-0.5 rounded-lg bg-[#075B3A] hover:bg-[#064E31] text-white font-bold text-[11px] cursor-pointer"
                    >
                      {tr('Confirm Complete', 'مکمل کنفرم', 'Confirm Complete')}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Orders Table Container */}
      <div className="bg-white rounded-2xl border border-slate-200/70 shadow-[0_2px_10px_rgba(11,31,58,0.03)] overflow-hidden">
        {/* Search Bar */}
        <div className="p-4 border-b border-slate-100">
          <div className="relative max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder={t('orders.searchPlaceholder', 'Search by order #, customer name, mobile or garment...')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-[#F7F6F2] border border-slate-200 rounded-xl text-sm font-medium text-[#0B1F3A] placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#0B1F3A]/10"
            />
          </div>
        </div>

        {/* Mobile Cards View (< md) */}
        <div className="md:hidden divide-y divide-slate-100">
          {filteredOrders.length > 0 ? (
            filteredOrders.map((order) => {
              const remaining = Math.max(0, order.totalAmount - (order.paidAmount || 0));
              const wInfo = getWorkerInfoForOrder(order.id);
              return (
                <div
                  key={order.id}
                  className="p-4 space-y-3 bg-white hover:bg-[#FAF9F5] transition-colors"
                >
                  {/* Top row: HF-# & Date on left, Status selector on right */}
                  <div className="flex items-center justify-between gap-2">
                    <div 
                      className="flex items-center gap-2 cursor-pointer"
                      onClick={() => {
                        setSelectedOrder(order);
                        setDetailFlipped(false);
                      }}
                    >
                      <span className="font-mono font-bold text-xs sm:text-sm text-[#0B1F3A] bg-[#FDF9EE] px-2.5 py-1 rounded-lg border border-[#C89214]/40">
                        {formatOrderCode(order.orderNumber || order.id)}
                      </span>
                      <span className="text-xs text-slate-400 font-medium">{order.date}</span>
                    </div>

                    <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                      <select
                        value={order.status === 'In Progress' ? 'Pending' : order.status}
                        onChange={(e) => onUpdateOrderStatus(order.id, e.target.value as OrderStatus)}
                        className="px-2.5 py-1 text-xs font-bold rounded-lg border border-slate-300 bg-white text-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/15 cursor-pointer shadow-2xs"
                        aria-label={`Change status for order ${order.orderNumber ?? ''}`}
                      >
                        {orderStatusOptions.map(status => (
                          <option key={status} value={status}>{getStatusLabel(status)}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Customer and Garment details */}
                  <div 
                    className="cursor-pointer space-y-1.5"
                    onClick={() => {
                      setSelectedOrder(order);
                      setDetailFlipped(false);
                    }}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <h3 className="font-bold text-[#0B1F3A] text-sm hover:text-[#B8860B] transition-colors">{order.customerName}</h3>
                      {order.mobile && (
                        <span dir="ltr" className="text-xs font-mono text-slate-600 font-bold">{order.mobile}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {(order.garment || '').split(',').map((g, i) => {
                        const trimmed = g.trim();
                        if (!trimmed) return null;
                        return (
                          <span key={i} className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-[#F6F5F0] text-[#0B1F3A] border border-slate-200/80">
                            {translateGarmentList(trimmed, tr)}
                          </span>
                        );
                      })}
                      {order.fabric && (
                        <span className="text-[11px] text-slate-500 font-medium flex items-center gap-1">
                          <span className="text-slate-400">🧵</span>
                          <span>{order.fabric}</span>
                        </span>
                      )}
                      {order.dueDate && (
                        <span className="text-[11px] text-slate-600 font-semibold ml-auto bg-[#F6F5F0] px-2 py-0.5 rounded-md">
                          {t('orders.due', 'Due')}: <span dir="ltr">{order.dueDate}</span>
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Worker Assignment / Completion Row */}
                  {(wInfo || (onAssignWorker && activeWorkers.length > 0)) && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5">
                      {wInfo ? (
                        <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold border ${
                          wInfo.isWorkerCompleted
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : 'bg-[#EEF3F9] text-[#0B1F3A] border-[#0B1F3A]/15'
                        }`}>
                          {wInfo.isWorkerCompleted ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> : <UserRound className="w-3.5 h-3.5" />}
                          <span>
                            {wInfo.isWorkerCompleted
                              ? tr(`Completed by ${wInfo.workerName}`, `مکمل: ${wInfo.workerName}`, `Complete: ${wInfo.workerName}`)
                              : tr(`Worker: ${wInfo.workerName}`, `ورکر: ${wInfo.workerName}`, `Worker: ${wInfo.workerName}`)}
                          </span>
                        </div>
                      ) : (
                        onAssignWorker && activeWorkers.length > 0 && (
                          <select
                            defaultValue=""
                            onChange={(e) => {
                              if (e.target.value) onAssignWorker(order.id, e.target.value);
                            }}
                            className="px-2 py-1 rounded-lg text-[11px] font-bold border border-slate-200 bg-slate-50 text-[#0B1F3A] cursor-pointer"
                          >
                            <option value="">{tr('+ Assign Worker', '+ ورکر لگائیں', '+ Worker Lagayein')}</option>
                            {activeWorkers.map((w) => (
                              <option key={w.id} value={w.id}>{w.name}</option>
                            ))}
                          </select>
                        )
                      )}
                      {wInfo?.isWorkerCompleted && order.status !== 'Completed' && onConfirmOrderComplete && (
                        <button
                          type="button"
                          onClick={() => onConfirmOrderComplete(order.id)}
                          className="px-2.5 py-1 rounded-lg bg-[#075B3A] text-white text-[11px] font-bold cursor-pointer"
                        >
                          {tr('Confirm Complete', 'مکمل کنفرم کریں', 'Confirm Complete')}
                        </button>
                      )}
                    </div>
                  )}

                  {/* Financial amounts */}
                  <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                    <div>
                      <span className="text-slate-400 text-[10px] uppercase font-bold block">{t('orders.totalBill', 'Total Bill')}</span>
                      <span dir="ltr" className="font-mono font-bold text-[#0B1F3A] text-sm">Rs. {order.totalAmount.toLocaleString()}</span>
                    </div>
                    <div className="text-right">
                      {remaining === 0 ? (
                        <span className="inline-block px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-800 font-bold text-xs">
                          {t('orders.paidInFull', 'Paid in Full')}
                        </span>
                      ) : (
                        <div className="leading-tight">
                          <span className="text-slate-700 font-medium text-xs">
                            {t('orders.paid', 'Paid')}: <strong dir="ltr" className="text-emerald-700 font-bold">Rs. {(order.paidAmount || 0).toLocaleString()}</strong>
                          </span>
                          <span className="text-rose-700 font-bold block text-xs">
                            {tr('Bal:', 'بقایا:', 'Baqaya:')} <span dir="ltr">Rs. {remaining.toLocaleString()}</span>
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Responsive Action Buttons Row */}
                  <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-1.5 sm:gap-2 pt-2.5 border-t border-slate-100" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      onClick={() => handlePrintOrder(order)}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold bg-[#0B1F3A] text-white hover:bg-[#102B4F] active:scale-98 transition-all shadow-2xs cursor-pointer whitespace-nowrap"
                      title={t('action.print', 'Print Slip')}
                    >
                      <Printer className="w-3.5 h-3.5 text-[#E4B334] shrink-0" />
                      <span>{t('action.print', 'Print Slip')}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => sendWhatsAppUpdate(order)}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold bg-[#FDF9EE] text-[#0B1F3A] hover:bg-[#FAF0D2] border border-[#C89214]/45 active:scale-98 transition-all shadow-2xs cursor-pointer whitespace-nowrap"
                      title={tr('Send WhatsApp update to customer', 'کسٹمر کو واٹس ایپ میسج بھیجیں', 'Customer ko WhatsApp message bhejein')}
                    >
                      <MessageCircle className="w-3.5 h-3.5 text-[#B8860B] shrink-0" />
                      <span>{t('orders.whatsapp', 'WhatsApp')}</span>
                    </button>

                    {remaining > 0 && (
                      <button
                        type="button"
                        onClick={() => onOpenPaymentModal(order.id, order.customerName, remaining)}
                        className="inline-flex items-center justify-center gap-1.5 py-2 px-2.5 rounded-xl text-xs font-bold bg-white text-[#0B1F3A] hover:bg-[#F6F5F0] border border-slate-200 active:scale-98 transition-colors cursor-pointer whitespace-nowrap shadow-2xs"
                        title={t('dash.recordPayment', 'Record payment for this order')}
                      >
                        <CreditCard className="w-3.5 h-3.5 text-[#0B1F3A] shrink-0" />
                        <span>{t('orders.payBtn', '+ Pay')}</span>
                      </button>
                    )}

                    {onDeleteOrder && (
                      <button
                        type="button"
                        onClick={() => {
                          const msg = tr(
                            `Are you sure you want to delete Order #${order.orderNumber || ''} (${order.customerName})?`,
                            `کیا آپ آرڈر #${order.orderNumber || ''} (${order.customerName}) حذف کرنا چاہتے ہیں؟`,
                            `Kya aap Order #${order.orderNumber || ''} (${order.customerName}) delete karna chahte hain?`
                          );
                          if (window.confirm(msg)) {
                            onDeleteOrder(order.id);
                          }
                        }}
                        className={`inline-flex items-center justify-center gap-1 py-2 px-2.5 rounded-xl text-xs font-semibold text-slate-500 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 transition-colors cursor-pointer ${remaining <= 0 ? 'col-span-2 sm:col-span-1' : ''}`}
                        title={t('action.delete', 'Delete')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span className="sm:hidden">{t('action.delete', 'Delete')}</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="py-12 text-center text-slate-500 font-medium text-sm">
              {searchQuery ? `${t('orders.noOrdersMatch', 'No orders found matching your search.')} "${searchQuery}"` : t('orders.noOrdersMatch', 'No orders found matching your search.')}
            </div>
          )}
        </div>

        {/* Desktop Table View (>= md) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-start border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold text-xs">
                <th className="py-3.5 px-4 sm:pl-6">{t('orders.orderNumber', 'Order')}</th>
                <th className="py-3.5 px-4">{t('orders.customer', 'Customer')}</th>
                <th className="py-3.5 px-4">{t('orders.item', 'Garment & Fabric')}</th>
                <th className="py-3.5 px-4">{t('orders.deliveryDate', 'Due Date')}</th>
                <th className="py-3.5 px-4">{tr('Status', 'سٹیٹس', 'Status')}</th>
                <th className="py-3.5 px-4">{t('cust.payments', 'Payment')}</th>
                <th className="py-3.5 px-4 text-right sm:pr-6">{t('payments.action', 'Actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredOrders.length > 0 ? (
                filteredOrders.map((order) => {
                  const remaining = Math.max(0, order.totalAmount - (order.paidAmount || 0));
                  const wInfo = getWorkerInfoForOrder(order.id);
                  return (
                    <tr
                      key={order.id}
                      onClick={() => {
                        setSelectedOrder(order);
                        setDetailFlipped(false);
                      }}
                      className="hover:bg-[#FAF9F5] transition-colors cursor-pointer"
                    >
                      <td className="py-4 px-4 sm:pl-6">
                        <div dir="ltr" className="font-mono font-bold text-[#0B1F3A]">
                          {formatOrderCode(order.orderNumber || order.id)}
                        </div>
                        <div dir="ltr" className="text-xs text-slate-400 mt-0.5">{order.date}</div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="font-bold text-[#0B1F3A]">{order.customerName}</div>
                        <div dir="ltr" className="text-xs text-slate-500 font-mono mt-0.5">{order.mobile}</div>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {(order.garment || '').split(',').map((g, i) => {
                            const trimmed = g.trim();
                            if (!trimmed) return null;
                            return (
                              <span key={i} className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-[#F6F5F0] text-[#0B1F3A] border border-slate-200/80">
                                {translateGarmentList(trimmed, tr)}
                              </span>
                            );
                          })}
                        </div>
                        {order.fabric && (
                          <div className="text-[11px] text-slate-500 mt-1 font-medium flex items-center gap-1">
                            <span className="text-slate-400">🧵</span>
                            <span>{order.fabric}</span>
                          </div>
                        )}
                      </td>
                      <td className="py-4 px-4">
                        <div dir="ltr" className="font-medium text-slate-900">{order.dueDate}</div>
                        {order.priority && order.priority !== 'Normal' && order.priority !== 'Standard' && (
                          <span className="inline-block mt-1 px-2 py-0.5 bg-rose-100 text-rose-700 font-bold text-[10px] rounded-md">
                            {translateOrderPriority(order.priority, tr)}
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-4" onClick={(e) => e.stopPropagation()}>
                        <div className="space-y-1.5">
                          <select
                            value={order.status === 'In Progress' ? 'Pending' : order.status}
                            onChange={(e) => onUpdateOrderStatus(order.id, e.target.value as OrderStatus)}
                            className="px-3 py-1.5 rounded-lg text-xs font-bold border border-slate-300 bg-white text-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/15 cursor-pointer"
                            aria-label={`Change status for order ${order.orderNumber ?? ''}`}
                          >
                            {orderStatusOptions.map(status => (
                              <option key={status} value={status}>{getStatusLabel(status)}</option>
                            ))}
                          </select>
                          {wInfo ? (
                            <div className="flex items-center gap-1 flex-wrap">
                              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                                wInfo.isWorkerCompleted
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                  : 'bg-[#EEF3F9] text-[#0B1F3A] border-[#0B1F3A]/15'
                              }`}>
                                {wInfo.isWorkerCompleted ? '✓ Done:' : '👷'} {wInfo.workerName}
                              </span>
                              {wInfo.isWorkerCompleted && order.status !== 'Completed' && onConfirmOrderComplete && (
                                <button
                                  type="button"
                                  onClick={() => onConfirmOrderComplete(order.id)}
                                  className="px-2 py-0.5 rounded-md bg-[#075B3A] hover:bg-[#064E31] text-white text-[10px] font-bold cursor-pointer"
                                >
                                  {tr('Confirm', 'کنفرم', 'Confirm')}
                                </button>
                              )}
                            </div>
                          ) : (
                            onAssignWorker && activeWorkers.length > 0 && (
                              <div>
                                <select
                                  defaultValue=""
                                  onChange={(e) => {
                                    if (e.target.value) onAssignWorker(order.id, e.target.value);
                                  }}
                                  className="px-2 py-0.5 rounded-md text-[10px] font-semibold border border-slate-200 bg-slate-50 text-slate-700 cursor-pointer"
                                >
                                  <option value="">{tr('+ Assign Worker', '+ ورکر لگائیں', '+ Worker Lagayein')}</option>
                                  {activeWorkers.map((w) => (
                                    <option key={w.id} value={w.id}>{w.name}</option>
                                  ))}
                                </select>
                              </div>
                            )
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-4">
                        <div dir="ltr" className="font-mono font-bold text-[#0B1F3A]">
                          Rs. {order.totalAmount.toLocaleString()}
                        </div>
                        <div className="text-xs">
                          {remaining === 0 ? (
                            <span className="text-emerald-600 font-bold">{t('orders.paidInFull', 'Paid in Full')}</span>
                          ) : (
                            <span className="text-amber-700 font-medium">
                              {t('orders.paid', 'Paid')}: <span dir="ltr">Rs. {(order.paidAmount || 0).toLocaleString()}</span> ({tr('Bal:', 'بقایا:', 'Baqaya:')} <span dir="ltr">{remaining.toLocaleString()}</span>)
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-4 px-4 text-right sm:pr-6" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1.5">
                          
                          {/* Print Slip Button */}
                          <button
                            type="button"
                            onClick={() => handlePrintOrder(order)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[#0B1F3A] text-white hover:bg-[#102B4F] shadow-2xs transition-all active:scale-95 cursor-pointer"
                            title={t('action.print', 'Print Slip')}
                          >
                            <Printer className="w-3.5 h-3.5 text-[#E4B334]" />
                            <span>{t('action.print', 'Print Slip')}</span>
                          </button>

                          {/* WhatsApp quick message button */}
                          <button
                            type="button"
                            onClick={() => sendWhatsAppUpdate(order)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[#FDF9EE] text-[#0B1F3A] hover:bg-[#FAF0D2] border border-[#C89214]/45 shadow-2xs transition-all active:scale-95 cursor-pointer"
                            title={tr('Send WhatsApp update to customer', 'کسٹمر کو واٹس ایپ میسج بھیجیں', 'Customer ko WhatsApp message bhejein')}
                          >
                            <MessageCircle className="w-3.5 h-3.5 text-[#B8860B]" />
                            <span>{t('orders.whatsapp', 'WhatsApp')}</span>
                          </button>

                          {remaining > 0 && (
                            <button
                              type="button"
                              onClick={() => onOpenPaymentModal(order.id, order.customerName, remaining)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold bg-white text-[#0B1F3A] hover:bg-[#F6F5F0] border border-slate-200 transition-colors cursor-pointer"
                              title={t('dash.recordPayment', 'Record payment for this order')}
                            >
                              <CreditCard className="w-3 h-3" />
                              <span>{t('orders.payBtn', '+ Pay')}</span>
                            </button>
                          )}
                          
                          {onDeleteOrder && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                const msg = tr(
                                  `Are you sure you want to delete Order #${order.orderNumber || ''} (${order.customerName})?`,
                                  `کیا آپ آرڈر #${order.orderNumber || ''} (${order.customerName}) حذف کرنا چاہتے ہیں؟`,
                                  `Kya aap Order #${order.orderNumber || ''} (${order.customerName}) delete karna chahte hain?`
                                );
                                if (window.confirm(msg)) {
                                  onDeleteOrder(order.id);
                                }
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                              title={t('action.delete', 'Delete')}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-500 font-medium">
                    {searchQuery ? `${t('orders.noOrdersMatch', 'No orders found matching your search.')} "${searchQuery}"` : t('orders.noOrdersMatch', 'No orders found matching your search.')}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>

      {/* Order Details Modal */}
      {selectedOrder && (
        <div dir={isRTL ? 'rtl' : 'ltr'} className="fixed inset-0 z-[80] bg-slate-950/55 backdrop-blur-sm p-4 sm:p-6 overflow-y-auto" onClick={() => setSelectedOrder(null)}>
          <div className="min-h-full flex items-center justify-center">
            <div className="w-full max-w-2xl" onClick={(e) => e.stopPropagation()}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                <div className="flex items-center justify-between sm:justify-start gap-3">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-white/80 font-bold">{tr('Order Details', 'آرڈر کی تفصیل', 'Order Ki Tafseel')}</p>
                    <h2 className="text-lg font-bold text-white">{tr('Order', 'آرڈر', 'Order')} <span dir="ltr">{formatOrderCode(selectedOrder.orderNumber || selectedOrder.id)}</span></h2>
                  </div>
                  <button type="button" onClick={() => setSelectedOrder(null)} className="sm:hidden px-3 py-1.5 rounded-lg bg-white/20 text-white text-xs font-bold shadow-sm cursor-pointer hover:bg-white/30 active:scale-95">{t('action.close', 'Close')}</button>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <button 
                    type="button" 
                    onClick={() => handlePrintOrder(selectedOrder)}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#0B1F3A] text-white text-xs font-bold shadow-sm hover:bg-[#102B4F] active:scale-95 cursor-pointer border border-[#C89214]/40"
                  >
                    <Printer className="w-3.5 h-3.5 text-[#E4B334]" />
                    <span>{t('action.print', 'Print Slip')}</span>
                  </button>
                  <button 
                    type="button" 
                    onClick={() => sendWhatsAppUpdate(selectedOrder)}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#FDF9EE] text-[#0B1F3A] border border-[#C89214]/45 text-xs font-bold shadow-sm hover:bg-[#FAF0D2] active:scale-95 cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#B8860B]" />
                    <span>{t('orders.whatsapp', 'WhatsApp')}</span>
                  </button>
                  <button type="button" onClick={() => setSelectedOrder(null)} className="hidden sm:inline-block px-3 py-2 rounded-xl bg-white text-slate-800 text-xs font-bold shadow-sm cursor-pointer hover:bg-slate-100 active:scale-95">{t('action.close', 'Close')}</button>
                </div>
              </div>

              {/* Stable click-only flip */}
              <div className="min-h-[460px] h-[520px]">
                <div
                  role="button"
                  tabIndex={0}
                  aria-label={detailFlipped ? 'Show full order details' : 'Show payment and status summary'}
                  onClick={flipDetailCard}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flipDetailCard(); } }}
                  className="relative w-full h-full text-start focus:outline-none cursor-pointer select-none overflow-hidden"
                  style={{
                    transform: detailAnimating ? 'rotateY(90deg)' : 'rotateY(0deg)',
                    WebkitTransform: detailAnimating ? 'rotateY(90deg)' : 'rotateY(0deg)',
                    transition: 'transform 250ms ease-in-out',
                    WebkitTransition: '-webkit-transform 250ms ease-in-out',
                    transformOrigin: 'center center',
                  }}
                >
                  {detailFlipped ? (
                    <div className="w-full h-full bg-[#0B1F3A] text-white rounded-2xl border-2 border-[#C89214]/60 shadow-2xl p-5 sm:p-7 overflow-auto">
                      <p className="text-[10px] uppercase tracking-wider text-[#E4B334] font-bold">{tr('Complete Order Summary', 'آرڈر کا مکمل خلاصہ', 'Order Ka Mukammal Khulasa')}</p>
                      <div className="mt-2 flex items-center justify-between gap-3 border-b border-white/15 pb-4">
                        <p dir="ltr" className="text-2xl font-black font-mono">{formatOrderCode(selectedOrder.orderNumber || selectedOrder.id)}</p>
                        <span className="px-3 py-1.5 rounded-lg bg-white/10 text-xs font-bold">{getStatusLabel(selectedOrder.status)}</span>
                      </div>
                      <div className="grid sm:grid-cols-3 gap-3 mt-5">
                        <div className="rounded-xl bg-white/10 border border-white/10 p-4">
                          <p className="text-[10px] uppercase font-bold text-[#E4B334]/80">{t('orders.total', 'Total')}</p>
                          <p dir="ltr" className="font-black text-lg mt-1">Rs. {Number(selectedOrder.totalAmount || 0).toLocaleString()}</p>
                        </div>
                        <div className="rounded-xl bg-white/10 border border-white/10 p-4">
                          <p className="text-[10px] uppercase font-bold text-[#E4B334]/80">{t('orders.paid', 'Paid')}</p>
                          <p dir="ltr" className="font-black text-lg mt-1">Rs. {Number(selectedOrder.paidAmount || 0).toLocaleString()}</p>
                        </div>
                        <div className="rounded-xl bg-white/10 border border-white/10 p-4">
                          <p className="text-[10px] uppercase font-bold text-[#E4B334]/80">{t('orders.balance', 'Balance')}</p>
                          <p dir="ltr" className="font-black text-lg mt-1">Rs. {Math.max(0, Number(selectedOrder.totalAmount || 0) - Number(selectedOrder.paidAmount || 0)).toLocaleString()}</p>
                        </div>
                      </div>
                      <div className="mt-4 rounded-xl bg-white/10 border border-white/10 p-4">
                        <p className="text-[10px] uppercase font-bold text-[#E4B334]/80">{t('orders.customer', 'Customer')}</p>
                        <p className="font-bold mt-1">{selectedOrder.customerName}</p>
                        <p dir="ltr" className="text-xs text-slate-300 font-mono mt-1">{selectedOrder.mobile || '—'}</p>
                      </div>
                      <div className="mt-4 rounded-xl bg-white/10 border border-white/10 p-4">
                        <p className="text-[10px] uppercase font-bold text-[#E4B334]/80">{tr('Work', 'کام کی تفصیل', 'Kaam')}</p>
                        <p className="font-bold mt-1">{translateGarmentList(selectedOrder.garment, tr) || '—'} · {selectedOrder.fabric || '—'}</p>
                        <p className="text-xs text-slate-300 mt-1">
                          {t('orders.due', 'Due')} <span dir="ltr">{selectedOrder.dueDate || '—'}</span> · {tr('Priority', 'ترجیح', 'Tarjeeh')}: {translateOrderPriority(selectedOrder.priority, tr)}
                        </p>
                      </div>
                      <p className="text-center text-xs font-bold text-[#E4B334] mt-6 pointer-events-none">
                        {tr('Click card to return to full order details', 'مکمل تفصیل پر واپس جانے کے لیے کلک کریں', 'Mukammal tafseel par wapas jane ke liye click karein')}
                      </p>
                    </div>
                  ) : (
                    <div className="w-full h-full bg-white rounded-2xl border-2 border-slate-200 shadow-2xl p-5 sm:p-7 overflow-auto">
                      <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4">
                        <div>
                          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">{t('orders.orderNumber', 'Order Number')}</p>
                          <p dir="ltr" className="text-3xl font-black font-mono text-[#0B1F3A] mt-1">{formatOrderCode(selectedOrder.orderNumber || selectedOrder.id)}</p>
                        </div>
                        <span className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-800 text-xs font-bold">{getStatusLabel(selectedOrder.status)}</span>
                      </div>
                      <div className="grid sm:grid-cols-2 gap-3 mt-5">
                        <div className="rounded-xl border border-slate-200 p-4">
                          <p className="text-[10px] uppercase font-bold text-slate-500">{t('orders.customer', 'Customer')}</p>
                          <p className="font-bold text-slate-900 mt-1">{selectedOrder.customerName}</p>
                          <p dir="ltr" className="text-xs text-slate-500 font-mono mt-1">{selectedOrder.mobile || '—'}</p>
                        </div>
                        <div className="rounded-xl border border-slate-200 p-4">
                          <p className="text-[10px] uppercase font-bold text-slate-500">{t('orders.item', 'Garment / Fabric')}</p>
                          <p className="font-bold text-slate-900 mt-1">{translateGarmentList(selectedOrder.garment, tr) || '—'}</p>
                          <p className="text-xs text-slate-500 mt-1">{selectedOrder.fabric || '—'}</p>
                        </div>
                        <div className="rounded-xl border border-slate-200 p-4">
                          <p className="text-[10px] uppercase font-bold text-slate-500">{tr('Order Date', 'آرڈر کی تاریخ', 'Order Date')}</p>
                          <p dir="ltr" className="font-bold text-slate-900 mt-1">{selectedOrder.date || '—'}</p>
                        </div>
                        <div className="rounded-xl border border-slate-200 p-4">
                          <p className="text-[10px] uppercase font-bold text-slate-500">{t('orders.deliveryDate', 'Delivery Due')}</p>
                          <p dir="ltr" className="font-bold text-slate-900 mt-1">{selectedOrder.dueDate || '—'}</p>
                        </div>
                        <div className="rounded-xl border border-slate-200 p-4">
                          <p className="text-[10px] uppercase font-bold text-slate-500">{t('orders.totalBill', 'Total Bill')}</p>
                          <p dir="ltr" className="font-bold text-slate-900 mt-1">Rs. {Number(selectedOrder.totalAmount || 0).toLocaleString()}</p>
                        </div>
                        <div className="rounded-xl border border-slate-200 p-4">
                          <p className="text-[10px] uppercase font-bold text-slate-500">{tr('Paid / Balance', 'ادا شدہ / بقایا', 'Ada / Baqaya')}</p>
                          <p dir="ltr" className="font-bold text-slate-900 mt-1">Rs. {Number(selectedOrder.paidAmount || 0).toLocaleString()} / Rs. {Math.max(0, Number(selectedOrder.totalAmount || 0) - Number(selectedOrder.paidAmount || 0)).toLocaleString()}</p>
                        </div>
                      </div>
                      <div className="mt-4 rounded-xl bg-slate-50 border border-slate-200 p-4">
                        <p className="text-[10px] uppercase font-bold text-slate-500">{tr('Priority', 'ترجیح', 'Tarjeeh')}</p>
                        <p className="font-bold text-slate-900 mt-1">{translateOrderPriority(selectedOrder.priority, tr)}</p>
                        <p className="text-[10px] uppercase font-bold text-slate-500 mt-3">{t('cust.notes', 'Notes')}</p>
                        <p className="text-sm text-slate-700 mt-1 whitespace-pre-wrap">{selectedOrder.notes || tr('No notes added.', 'کوئی نوٹ درج نہیں۔', 'Koi note darj nahi.')}</p>
                      </div>
                      <p className="text-center text-xs font-bold text-[#0B1F3A] mt-5 pointer-events-none">
                        {tr('Click card to flip for payment & status summary', 'ادائیگی اور سٹیٹس کا خلاصہ دیکھنے کے لیے کلک کریں', 'Payment aur status ka khulasa dekhne ke liye click karein')}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Reusable Slip & Receipt Printing Modal */}
      {slipOrder && (
        <FlipPrintSlipModal
          isOpen={isSlipModalOpen}
          onClose={() => {
            setIsSlipModalOpen(false);
            setSlipOrder(null);
          }}
          customer={printingCustomer}
          order={slipOrder}
          measurement={printingCustomer.measurements?.[0] || null}
          workshop={workshop}
          initialSlipType="order"
        />
      )}
    </>
  );
};
