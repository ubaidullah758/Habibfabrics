import React, { useState } from 'react';
import {
  Search,
  Plus,
  CreditCard,
  Trash2,
  MessageCircle,
  Printer,
  CheckCircle2,
  X,
} from 'lucide-react';
import {
  Customer,
  OrderStatus,
  StaffAssignment,
  StaffMember,
  TailoringOrder,
  WorkshopProfile,
} from '../types';
import { openWhatsAppLink, generateStatusWhatsAppMessage } from '../utils/whatsapp';
import { useLanguage } from '../context/LanguageContext';
import { FlipPrintSlipModal } from './FlipPrintSlipModal';
import { DEFAULT_WORKSHOP } from '../data/workshopProfile';
import { formatOrderCode } from '../utils/idGenerators';
import { translateOrderStatus, translateGarmentList } from '../utils/i18nHelpers';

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

  const [slipOrder, setSlipOrder] = useState<TailoringOrder | null>(null);
  const [isSlipModalOpen, setIsSlipModalOpen] = useState(false);

  const { t, tr, isRTL } = useLanguage();

  const activeWorkers = staff.filter(
    (s) =>
      s.active &&
      s.roleType !== 'cashier' &&
      s.roleType !== 'inventory_staff' &&
      !['POS Cashier', 'Inventory Staff'].includes(s.role)
  );

  const getWorkerInfoForOrder = (orderId: string) => {
    const orderAssigns = assignments.filter(
      (a) => a.orderId === orderId && a.status !== 'Handed Over'
    );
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

  const statusCounts: Record<string, number> = {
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
    const formattedNumStr = order.orderNumber
      ? `hf-${String(order.orderNumber).padStart(3, '0')}`
      : '';
    const matchesSearch =
      !q ||
      order.customerName.toLowerCase().includes(q) ||
      (order.mobile && order.mobile.includes(searchQuery)) ||
      (order.garment && order.garment.toLowerCase().includes(q)) ||
      (order.id && order.id.toLowerCase().includes(q)) ||
      orderNumStr.includes(q) ||
      formattedNumStr.includes(q);
    return matchesStatus && matchesSearch;
  });

  const sendWhatsAppUpdate = (order: TailoringOrder) => {
    const message = generateStatusWhatsAppMessage(order, order.customerName, workshop);
    openWhatsAppLink(order.mobile || '', message);
  };

  const handlePrintOrder = (order: TailoringOrder) => {
    setSlipOrder(order);
    setIsSlipModalOpen(true);
  };

  const printingCustomer: Customer = slipOrder
    ? customers.find(
        (c) =>
          (c.mobile &&
            slipOrder.mobile &&
            c.mobile.replace(/\D/g, '') === slipOrder.mobile.replace(/\D/g, '')) ||
          c.name.toLowerCase().trim() === slipOrder.customerName.toLowerCase().trim()
      ) || {
        id: slipOrder.id || 'cust-auto',
        name: slipOrder.customerName,
        mobile: slipOrder.mobile,
        orderCount: 1,
        lastVisitDate: slipOrder.date || new Date().toISOString(),
        createdAt: slipOrder.date || new Date().toISOString(),
        notes: [],
        measurements: [],
      }
    : {
        id: 'cust-temp',
        name: 'Valued Customer',
        mobile: '',
        orderCount: 1,
        lastVisitDate: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        notes: [],
      };

  const handleDeleteClick = (order: TailoringOrder) => {
    if (!onDeleteOrder) return;
    const msg = tr(
      `Delete order ${formatOrderCode(order.orderNumber || order.id)} (${order.customerName})?`,
      `کیا آپ آرڈر ${formatOrderCode(order.orderNumber || order.id)} (${order.customerName}) حذف کرنا چاہتے ہیں؟`,
      `Kya aap order ${formatOrderCode(order.orderNumber || order.id)} (${order.customerName}) delete karna chahte hain?`
    );
    if (window.confirm(msg)) {
      onDeleteOrder(order.id);
    }
  };

  return (
    <>
      <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-4 max-w-6xl mx-auto animate-in fade-in duration-200">
        {/* Clean Header Row */}
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-2xl sm:text-[26px] font-extrabold text-[#0B1F3A] tracking-tight">
            {tr('Orders', 'آرڈرز', 'Orders')}
          </h1>
          <button
            type="button"
            id="orders-new-order-btn"
            onClick={() => onOpenNewOrder()}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#0B1F3A] hover:bg-[#102B4F] text-white font-bold text-xs sm:text-sm shadow-xs transition-all cursor-pointer shrink-0 whitespace-nowrap"
          >
            <Plus className="w-4 h-4 text-[#E4B334] stroke-[2.5]" />
            <span>{t('orders.newOrder', 'New Order')}</span>
          </button>
        </div>

        {/* Clean Filter Pills + Search Row */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {['All', 'Pending', 'Cutting', 'Ready', 'Completed'].map((status) => {
              const count = status === 'All' ? orders.length : statusCounts[status] || 0;
              const isActive = filterStatus === status;
              return (
                <button
                  key={status}
                  type="button"
                  onClick={() => setFilterStatus(status)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-[#0B1F3A] text-white'
                      : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200/80'
                  }`}
                >
                  <span>{getStatusLabel(status)}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] tabular-nums ${
                      isActive ? 'bg-[#E4B334] text-[#0B1F3A] font-extrabold' : 'bg-[#F1F3F6] text-slate-600'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72 shrink-0">
            <Search className="absolute start-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder={tr('Search order, customer...', 'آرڈر یا کسٹمر تلاش کریں...', 'Order ya customer talash...')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full ps-10 pe-8 py-2 bg-white border border-slate-200/80 focus:border-[#0B1F3A]/40 rounded-full text-xs sm:text-sm font-medium text-[#0B1F3A] placeholder:text-slate-400 shadow-[0_2px_8px_rgba(11,31,58,0.03)] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/10"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute end-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0B1F3A] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Slim Worker Completed Banner (only shown if a worker completed an order) */}
        {workerCompletedOrders.length > 0 && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl px-4 py-3 space-y-2">
            <div className="flex items-center gap-2 text-emerald-900 text-xs sm:text-sm font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>
                {tr(
                  `${workerCompletedOrders.length} order(s) ready from worker`,
                  `ورکر نے ${workerCompletedOrders.length} آرڈر مکمل کر دیے`,
                  `Worker ne ${workerCompletedOrders.length} order complete kiye`
                )}
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {workerCompletedOrders.map((ord) => {
                const wInfo = getWorkerInfoForOrder(ord.id);
                const assign = assignments.find(
                  (a) => a.orderId === ord.id && a.status === 'Completed'
                );
                const wObj = staff.find((s) => s.id === assign?.staffId);
                const suits = ord.items?.length
                  ? ord.items.reduce((s, i) => s + (Number(i.qty) || 1), 0)
                  : 1;
                const rate = Number(wObj?.payRate || 0);
                const paySummary = wObj
                  ? wObj.payType === 'Monthly Salary'
                    ? `${rate.toLocaleString()}/mo`
                    : `${(rate * suits).toLocaleString()}`
                  : '';
                return (
                  <div
                    key={ord.id}
                    className="inline-flex items-center gap-2 bg-white border border-emerald-200/80 rounded-xl px-3 py-1.5 text-xs"
                  >
                    <span className="font-bold text-[#0B1F3A] tabular-nums">
                      {formatOrderCode(ord.orderNumber || ord.id)}
                    </span>
                    <span className="font-semibold text-slate-700">{ord.customerName}</span>
                    <span className="text-emerald-700 font-bold">✓ {wInfo?.workerName}</span>
                    {paySummary && (
                      <span className="text-[11px] text-slate-500 tabular-nums">{paySummary}</span>
                    )}
                    {onConfirmOrderComplete && (
                      <button
                        type="button"
                        onClick={() => onConfirmOrderComplete(ord.id)}
                        className="px-2 py-0.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[11px] cursor-pointer"
                      >
                        {tr('Confirm', 'کنفرم', 'Confirm')}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Unified Clean Order Cards List (Zero Wrapping, Zero Horizontal Scrollbars) */}
        {filteredOrders.length > 0 ? (
          <div className="space-y-3">
            {filteredOrders.map((order) => {
              const total = Number(order.totalAmount || 0);
              const paid = Number(order.paidAmount || 0);
              const remaining = Math.max(0, total - paid);
              const wInfo = getWorkerInfoForOrder(order.id);
              const orderCode = formatOrderCode(order.orderNumber || order.id);

              return (
                <div
                  key={order.id}
                  onClick={() => setSelectedOrder(order)}
                  className="bg-white rounded-2xl border border-slate-200/75 shadow-[0_2px_10px_rgba(11,31,58,0.03)] hover:border-[#0B1F3A]/25 hover:shadow-md transition-all p-4 sm:px-5 sm:py-4 space-y-3 cursor-pointer"
                >
                  {/* Row 1: Order # + Customer + Garment + Due Date | Status + Worker */}
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 min-w-0">
                      <span
                        dir="ltr"
                        className="px-2.5 py-1 rounded-lg bg-[#0B1F3A] text-white text-xs font-bold tabular-nums whitespace-nowrap shrink-0"
                      >
                        {orderCode}
                      </span>

                      <div className="min-w-0">
                        <span className="text-sm sm:text-[15px] font-bold text-[#0B1F3A] me-2">
                          {order.customerName}
                        </span>
                        {order.mobile && (
                          <span
                            dir="ltr"
                            className="text-xs font-medium text-slate-400 tabular-nums whitespace-nowrap"
                          >
                            {order.mobile}
                          </span>
                        )}
                      </div>

                      <span className="hidden sm:inline text-slate-200">•</span>

                      <span className="text-xs font-semibold text-slate-600 bg-[#F4F5F7] px-2.5 py-0.5 rounded-full whitespace-nowrap">
                        {translateGarmentList(order.garment || 'Shalwar Kameez', tr)}
                      </span>

                      {order.dueDate && (
                        <span
                          dir="ltr"
                          className="text-xs text-slate-400 font-medium tabular-nums whitespace-nowrap"
                        >
                          {tr('Due', 'واپسی', 'Due')}: <strong className="text-slate-600 font-semibold">{order.dueDate}</strong>
                        </span>
                      )}
                    </div>

                    {/* Right: Status Select + Worker Pill */}
                    <div
                      className="flex items-center gap-2 flex-wrap shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {wInfo ? (
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap ${
                            wInfo.isWorkerCompleted
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-[#EEF3F9] text-[#0B1F3A]'
                          }`}
                        >
                          {wInfo.isWorkerCompleted ? `✓ ${wInfo.workerName}` : wInfo.workerName}
                        </span>
                      ) : (
                        onAssignWorker &&
                        activeWorkers.length > 0 && (
                          <select
                            defaultValue=""
                            onChange={(e) => {
                              if (e.target.value) onAssignWorker(order.id, e.target.value);
                            }}
                            className="px-2.5 py-1 rounded-full text-[11px] font-semibold border border-slate-200 bg-[#F6F7FA] text-slate-600 cursor-pointer whitespace-nowrap"
                          >
                            <option value="">{tr('+ Worker', '+ ورکر', '+ Worker')}</option>
                            {activeWorkers.map((w) => (
                              <option key={w.id} value={w.id}>
                                {w.name}
                              </option>
                            ))}
                          </select>
                        )
                      )}

                      {wInfo?.isWorkerCompleted &&
                        order.status !== 'Completed' &&
                        onConfirmOrderComplete && (
                          <button
                            type="button"
                            onClick={() => onConfirmOrderComplete(order.id)}
                            className="px-2.5 py-1 rounded-full bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold cursor-pointer whitespace-nowrap"
                          >
                            {tr('Confirm', 'کنفرم', 'Confirm')}
                          </button>
                        )}

                      <select
                        value={order.status === 'In Progress' ? 'Pending' : order.status}
                        onChange={(e) => onUpdateOrderStatus(order.id, e.target.value as OrderStatus)}
                        className="px-3 py-1 rounded-full text-xs font-bold border border-slate-200 bg-[#F6F7FA] hover:bg-slate-100 text-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/10 cursor-pointer whitespace-nowrap"
                        aria-label={`Change status for order ${orderCode}`}
                      >
                        {orderStatusOptions.map((status) => (
                          <option key={status} value={status}>
                            {getStatusLabel(status)}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Row 2: Clear Dashboard-Style Amounts | Single-Line Clean Action Buttons */}
                  <div
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2.5 border-t border-slate-100"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="flex items-center gap-3 flex-wrap">
                      <span
                        dir="ltr"
                        className="text-lg sm:text-xl font-extrabold text-[#0B1F3A] tabular-nums tracking-tight leading-none"
                      >
                        {total.toLocaleString()}
                      </span>

                      {remaining === 0 ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-bold whitespace-nowrap">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                          {tr('Paid', 'ادا شدہ', 'Paid')}
                        </span>
                      ) : (
                        <div className="flex items-center gap-2 text-xs font-semibold tabular-nums whitespace-nowrap">
                          <span className="text-emerald-700">
                            {tr('Paid', 'ادا', 'Paid')}: <strong className="font-extrabold">{paid.toLocaleString()}</strong>
                          </span>
                          <span className="text-slate-300">·</span>
                          <span className="text-rose-600">
                            {tr('Balance', 'بقایا', 'Baqaya')}: <strong className="font-extrabold">{remaining.toLocaleString()}</strong>
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 flex-wrap sm:flex-nowrap shrink-0">
                      <button
                        type="button"
                        onClick={() => handlePrintOrder(order)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B1F3A] hover:bg-[#102B4F] text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Printer className="w-3.5 h-3.5 text-[#E4B334] shrink-0" />
                        <span>{tr('Print', 'پرنٹ', 'Print')}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => sendWhatsAppUpdate(order)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                        <span>{tr('WhatsApp', 'واٹس ایپ', 'WhatsApp')}</span>
                      </button>

                      {remaining > 0 && (
                        <button
                          type="button"
                          onClick={() => onOpenPaymentModal(order.id, order.customerName, remaining)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 text-[#0B1F3A] text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <CreditCard className="w-3.5 h-3.5 text-[#C89214] shrink-0" />
                          <span>{tr('Pay', 'ادائیگی', 'Pay')}</span>
                        </button>
                      )}

                      {onDeleteOrder && (
                        <button
                          type="button"
                          onClick={() => handleDeleteClick(order)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer shrink-0"
                          title={t('action.delete', 'Delete')}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-slate-200/70 p-10 text-center text-sm text-slate-400 font-medium shadow-[0_2px_10px_rgba(11,31,58,0.03)]">
            {searchQuery
              ? `${t('orders.noOrdersMatch', 'No orders found')} "${searchQuery}"`
              : tr('No orders yet.', 'ابھی تک کوئی آرڈر نہیں۔', 'Abhi tak koi order nahi.')}
          </div>
        )}
      </div>

      {/* Clean Single-Card Order Details Modal (No Flip, No Scroll) */}
      {selectedOrder && (() => {
        const ordTotal = Number(selectedOrder.totalAmount || 0);
        const ordPaid = Number(selectedOrder.paidAmount || 0);
        const ordBalance = Math.max(0, ordTotal - ordPaid);
        const cleanOrderNote = (selectedOrder.notes || '')
          .replace(/\[Order For:[^\]]*\]/gi, '')
          .replace(/\[Attached Measurements[^\]]*\][^\n]*/gi, '')
          .trim();

        return (
          <div
            dir={isRTL ? 'rtl' : 'ltr'}
            className="fixed inset-0 z-[110] bg-[#0B1F3A]/55 backdrop-blur-xs p-4 flex items-center justify-center animate-in fade-in duration-150"
            onClick={() => setSelectedOrder(null)}
          >
            <div
              className="w-full max-w-md bg-white rounded-3xl border border-slate-200/80 shadow-2xl overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Header */}
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    dir="ltr"
                    className="text-xl font-extrabold text-[#0B1F3A] tabular-nums tracking-tight"
                  >
                    {formatOrderCode(selectedOrder.orderNumber || selectedOrder.id)}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      selectedOrder.status === 'Completed'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-800'
                    }`}
                  >
                    {getStatusLabel(selectedOrder.status)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="w-8 h-8 rounded-full text-slate-400 hover:text-[#0B1F3A] hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                  aria-label="Close"
                >
                  <X className="w-4.5 h-4.5" />
                </button>
              </div>

              {/* Body */}
              <div className="px-5 py-4 space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl bg-[#F6F7FA] p-3 min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {t('orders.customer', 'Customer')}
                    </p>
                    <p className="text-sm font-bold text-[#0B1F3A] truncate mt-0.5">
                      {selectedOrder.customerName}
                    </p>
                    <p dir="ltr" className="text-xs font-medium text-slate-500 tabular-nums truncate text-start">
                      {selectedOrder.mobile || '—'}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#F6F7FA] p-3 min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {tr('Item', 'آئٹم', 'Item')}
                    </p>
                    <p className="text-sm font-bold text-[#0B1F3A] truncate mt-0.5">
                      {translateGarmentList(selectedOrder.garment, tr) || '—'}
                    </p>
                    {selectedOrder.fabric && (
                      <p className="text-xs text-slate-500 truncate">{selectedOrder.fabric}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-xl bg-[#F6F7FA] p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {tr('Order Date', 'آرڈر تاریخ', 'Order Date')}
                    </p>
                    <p dir="ltr" className="text-sm font-bold text-[#0B1F3A] tabular-nums mt-0.5 text-start">
                      {selectedOrder.date || '—'}
                    </p>
                  </div>

                  <div className="rounded-xl bg-[#F6F7FA] p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {tr('Delivery Date', 'واپسی تاریخ', 'Delivery Date')}
                    </p>
                    <p dir="ltr" className="text-sm font-bold text-[#0B1F3A] tabular-nums mt-0.5 text-start">
                      {selectedOrder.dueDate || '—'}
                    </p>
                  </div>
                </div>

                {/* 3 Separate Amount Boxes (Total Bill | Paid | Balance) */}
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-xl bg-[#F6F7FA] border border-slate-200/70 p-3 text-center">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {tr('Total Bill', 'کل بل', 'Total Bill')}
                    </p>
                    <p dir="ltr" className="text-lg font-extrabold text-[#0B1F3A] tabular-nums mt-0.5 leading-tight">
                      {ordTotal.toLocaleString()}
                    </p>
                  </div>

                  <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/60 p-3 text-center">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                      {tr('Paid', 'ادا شدہ', 'Paid')}
                    </p>
                    <p dir="ltr" className="text-lg font-extrabold text-emerald-700 tabular-nums mt-0.5 leading-tight">
                      {ordPaid.toLocaleString()}
                    </p>
                  </div>

                  <div
                    className={`rounded-xl border p-3 text-center ${
                      ordBalance > 0
                        ? 'bg-rose-50/70 border-rose-200/60'
                        : 'bg-[#F6F7FA] border-slate-200/70'
                    }`}
                  >
                    <p
                      className={`text-[10px] font-bold uppercase tracking-wider ${
                        ordBalance > 0 ? 'text-rose-600' : 'text-slate-400'
                      }`}
                    >
                      {tr('Balance', 'بقایا', 'Balance')}
                    </p>
                    <p
                      dir="ltr"
                      className={`text-lg font-extrabold tabular-nums mt-0.5 leading-tight ${
                        ordBalance > 0 ? 'text-rose-600' : 'text-[#0B1F3A]'
                      }`}
                    >
                      {ordBalance.toLocaleString()}
                    </p>
                  </div>
                </div>

                {cleanOrderNote && (
                  <div className="rounded-xl bg-[#FAFBFD] border border-slate-200/70 p-3">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {t('cust.notes', 'Notes')}
                    </p>
                    <p className="text-xs text-[#0B1F3A] mt-1 leading-relaxed line-clamp-3">
                      {cleanOrderNote}
                    </p>
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="px-5 py-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                <div>
                  {onDeleteOrder && (
                    <button
                      type="button"
                      onClick={() => {
                        const ord = selectedOrder;
                        const msg = tr(
                          `Delete order ${formatOrderCode(ord.orderNumber || ord.id)} (${ord.customerName})?`,
                          `کیا آپ آرڈر ${formatOrderCode(ord.orderNumber || ord.id)} (${ord.customerName}) حذف کرنا چاہتے ہیں؟`,
                          `Kya aap order ${formatOrderCode(ord.orderNumber || ord.id)} (${ord.customerName}) delete karna chahte hain?`
                        );
                        if (window.confirm(msg)) {
                          setSelectedOrder(null);
                          onDeleteOrder(ord.id);
                        }
                      }}
                      className="p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 border border-transparent hover:border-rose-200 transition-colors cursor-pointer"
                      title={t('action.delete', 'Delete')}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handlePrintOrder(selectedOrder)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-[#0B1F3A] text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5 text-[#0B1F3A]" />
                    <span>{tr('Print Slip', 'پرنٹ', 'Print Slip')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => sendWhatsAppUpdate(selectedOrder)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>{t('orders.whatsapp', 'WhatsApp')}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedOrder(null)}
                    className="px-3.5 py-2 rounded-xl bg-[#0B1F3A] hover:bg-[#102B4F] text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    {t('action.close', 'Close')}
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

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
