import React, { useState, useMemo } from 'react';
import { 
  X, 
  Calendar, 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Receipt, 
  ShoppingBag, 
  Boxes, 
  Printer, 
  Building, 
  Zap, 
  Users, 
  Layers, 
  Scissors, 
  ChevronRight, 
  BarChart3, 
  PieChart, 
  FileText, 
  CheckCircle2, 
  Clock, 
  CalendarDays,
  ShieldCheck,
  AlertTriangle
} from 'lucide-react';
import { 
  Customer, 
  TailoringOrder, 
  PaymentRecord, 
  InventoryItem, 
  InventoryLog, 
  POSSaleRecord, 
  ExpenseRecord, 
  WorkshopProfile, 
  StaffMember 
} from '../types';
import { EXPENSE_CATEGORIES } from './ExpensesModal';

interface PreviousRecordModalProps {
  isOpen: boolean;
  onClose: () => void;
  orders: TailoringOrder[];
  payments: PaymentRecord[];
  inventory: InventoryItem[];
  inventoryLogs: InventoryLog[];
  posSales: POSSaleRecord[];
  expenses: ExpenseRecord[];
  workshop: WorkshopProfile;
  staff?: StaffMember[];
}

interface MonthOption {
  key: string; // e.g. "2026-08"
  label: string; // e.g. "August 2026"
  subLabel: string; // e.g. "Previous Month"
  year: number;
  month: number; // 0-indexed
}

export const PreviousRecordModal: React.FC<PreviousRecordModalProps> = ({
  isOpen,
  onClose,
  orders,
  payments,
  inventory,
  inventoryLogs,
  posSales,
  expenses,
  workshop,
  staff = [],
}) => {
  // Generate the last 3 rolling months options dynamically
  const last3Months = useMemo<MonthOption[]>(() => {
    const list: MonthOption[] = [];
    const now = new Date();
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December'
    ];

    for (let i = 0; i < 3; i++) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const y = d.getFullYear();
      const m = d.getMonth();
      const key = `${y}-${String(m + 1).padStart(2, '0')}`;
      const subLabel = i === 0 ? 'Current Month' : i === 1 ? 'Last Month' : '2 Months Ago';
      list.push({
        key,
        label: `${monthNames[m]} ${y}`,
        subLabel,
        year: y,
        month: m,
      });
    }
    return list;
  }, []);

  const [selectedMonthKey, setSelectedMonthKey] = useState<string>(last3Months[0]?.key || '2026-09');
  const [activeReportTab, setActiveReportTab] = useState<'pnl' | 'expenses' | 'stock' | 'sales'>('pnl');

  const currentSelectedMonth = last3Months.find(m => m.key === selectedMonthKey) || last3Months[0];

  // Helper date checker for a target month & year
  const isDateInSelectedMonth = (dateStr?: string) => {
    if (!dateStr) return false;
    const parsed = new Date(dateStr);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.getFullYear() === currentSelectedMonth.year && parsed.getMonth() === currentSelectedMonth.month;
    }
    // Fallback for formatted string dates e.g. "Sep 9, 2026"
    const match = dateStr.match(/([A-Za-z]{3,9})\s+\d{1,2},?\s+(\d{4})/i);
    if (match) {
      const monthIdx = new Date(`${match[1]} 1, 2000`).getMonth();
      const yr = Number(match[2]);
      return yr === currentSelectedMonth.year && monthIdx === currentSelectedMonth.month;
    }
    return false;
  };

  // 1. ORDERS REVENUE FOR SELECTED MONTH
  const monthOrders = orders.filter(o => isDateInSelectedMonth(o.date));
  const monthOrdersTotal = monthOrders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);
  const monthOrdersCompleted = monthOrders.filter(o => o.status === 'Completed');

  // 2. POS COUNTER SALES FOR SELECTED MONTH
  const monthPOSSales = posSales.filter(s => isDateInSelectedMonth(s.date));
  const monthPOSSalesTotal = monthPOSSales.reduce((sum, s) => sum + Number(s.totalAmount || 0), 0);

  // TOTAL GROSS SALES (Orders + POS)
  const totalGrossSales = monthOrdersTotal + monthPOSSalesTotal;

  // 3. INVENTORY STOCK INVESTMENT / PURCHASES FOR SELECTED MONTH
  // Stock-In logs in that month + initial items created in that month
  const monthStockLogs = inventoryLogs.filter(log => (log.type === 'Stock In' || log.type === 'Adjustment') && isDateInSelectedMonth(log.date));
  const stockLogsInvestment = monthStockLogs.reduce((sum, log) => sum + Number(log.totalPrice || ((log.quantityChange > 0 ? log.quantityChange : 0) * (log.unitPrice || 0))), 0);
  
  // Fallback: estimate items acquired in this month
  const monthItemsCreated = inventory.filter(i => isDateInSelectedMonth(i.createdAt || i.updatedAt));
  const itemsCreatedInvestment = monthItemsCreated.reduce((sum, i) => sum + (Number(i.quantity || 0) * Number(i.costPrice || 0)), 0);
  
  const totalStockInvestment = stockLogsInvestment > 0 ? stockLogsInvestment : itemsCreatedInvestment;

  // 4. EXPENSES FOR SELECTED MONTH
  const monthExpenses = expenses.filter(e => isDateInSelectedMonth(e.date));
  const totalExpensesAmount = monthExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);

  // Group expenses by category
  const expensesByCategory = useMemo(() => {
    const map: Record<string, { total: number; count: number }> = {};
    monthExpenses.forEach(e => {
      const cur = map[e.category] || { total: 0, count: 0 };
      cur.total += Number(e.amount || 0);
      cur.count += 1;
      map[e.category] = cur;
    });
    return map;
  }, [monthExpenses]);

  // 5. NET PROFIT / LOSS CALCULATION
  // Net Profit = Gross Sales - (Stock Investment + Total Operating Expenses)
  const totalOutflow = totalStockInvestment + totalExpensesAmount;
  const netProfitOrLoss = totalGrossSales - totalOutflow;
  const isProfitable = netProfitOrLoss >= 0;
  const profitMarginPercent = totalGrossSales > 0 ? ((netProfitOrLoss / totalGrossSales) * 100).toFixed(1) : '0';

  const handlePrint = () => {
    window.print();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[115] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl w-full max-w-5xl max-h-[94vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden text-sm print:m-0 print:max-w-none print:shadow-none print:border-none">
        
        {/* MODAL HEADER */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-[#073B28] via-[#064E31] to-[#075B3A] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 text-white flex items-center justify-center font-bold">
              <CalendarDays className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white">
                  3-Month Previous Records &amp; Performance Audit
                </h2>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-400/20 text-emerald-200 border border-emerald-400/30">
                  Audit Report
                </span>
              </div>
              <p className="text-[11px] text-emerald-200/80">
                {workshop.shopName || 'DARZZY Workshop'} · Stock Investment, Sales &amp; Net Profit/Loss Analysis
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-3 py-1.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
              title="Print Monthly Report"
            >
              <Printer className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Print Report</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-emerald-200/80 hover:text-white hover:bg-white/10 rounded-xl transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* MONTH SELECTOR BANNER */}
        <div className="bg-[#EAF7EE] border-b border-emerald-200 p-3 sm:p-4 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-[#075B3A] uppercase tracking-wider flex items-center gap-1.5">
              <Calendar className="w-4 h-4" /> Select Audit Month:
            </span>
          </div>

          {/* 3 Interactive Month Cards */}
          <div className="grid grid-cols-3 gap-2 w-full sm:w-auto">
            {last3Months.map((m) => {
              const isSelected = selectedMonthKey === m.key;
              return (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setSelectedMonthKey(m.key)}
                  className={`px-3 py-2 rounded-xl text-left transition flex flex-col justify-between cursor-pointer ${
                    isSelected 
                      ? 'bg-[#075B3A] text-white shadow-md ring-2 ring-[#075B3A]/30 scale-[1.02]' 
                      : 'bg-white text-slate-700 border border-emerald-200 hover:bg-emerald-50/80'
                  }`}
                >
                  <span className={`text-[10px] font-bold uppercase tracking-wider ${isSelected ? 'text-emerald-200' : 'text-slate-400'}`}>
                    {m.subLabel}
                  </span>
                  <span className="text-xs font-bold truncate leading-tight mt-0.5">
                    {m.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* MODAL BODY */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">

          {/* 4 CORE EXECUTIVE KPI CARDS */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
            
            {/* Total Stock Investment */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Stock Investment
                </span>
                <div className="w-7 h-7 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center">
                  <Boxes className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="mt-2">
                <div className="text-lg sm:text-xl font-bold font-mono text-slate-900">
                  Rs. {totalStockInvestment.toLocaleString()}
                </div>
                <p className="text-[10px] text-slate-500 mt-0.5 flex items-center gap-1">
                  Total inventory stock purchased
                </p>
              </div>
            </div>

            {/* Total Gross Sales */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Total Sales Revenue
                </span>
                <div className="w-7 h-7 rounded-xl bg-emerald-50 text-[#075B3A] flex items-center justify-center">
                  <TrendingUp className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="mt-2">
                <div className="text-lg sm:text-xl font-bold font-mono text-[#075B3A]">
                  Rs. {totalGrossSales.toLocaleString()}
                </div>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  {monthOrders.length} Orders + {monthPOSSales.length} POS Sales
                </p>
              </div>
            </div>

            {/* Total Expenses */}
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col justify-between">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  Workshop Expenses
                </span>
                <div className="w-7 h-7 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center">
                  <Receipt className="w-3.5 h-3.5" />
                </div>
              </div>
              <div className="mt-2">
                <div className="text-lg sm:text-xl font-bold font-mono text-rose-600">
                  Rs. {totalExpensesAmount.toLocaleString()}
                </div>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  Rent, power, salaries &amp; utilities
                </p>
              </div>
            </div>

            {/* Net Profit / Loss */}
            <div className={`p-4 rounded-2xl border shadow-2xs flex flex-col justify-between ${
              isProfitable 
                ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950' 
                : 'bg-rose-50/80 border-rose-300 text-rose-950'
            }`}>
              <div className="flex items-center justify-between">
                <span className={`text-[11px] font-bold uppercase tracking-wider ${isProfitable ? 'text-emerald-800' : 'text-rose-800'}`}>
                  {isProfitable ? 'Net Profit' : 'Net Loss'}
                </span>
                <div className={`w-7 h-7 rounded-xl flex items-center justify-center font-bold ${
                  isProfitable ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                }`}>
                  {isProfitable ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                </div>
              </div>
              <div className="mt-2">
                <div className={`text-lg sm:text-xl font-black font-mono ${isProfitable ? 'text-[#075B3A]' : 'text-rose-700'}`}>
                  {isProfitable ? '+' : ''}Rs. {Math.abs(netProfitOrLoss).toLocaleString()}
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${isProfitable ? 'bg-emerald-200/80 text-emerald-900' : 'bg-rose-200/80 text-rose-900'}`}>
                    {profitMarginPercent}% Margin
                  </span>
                  <span className="text-[10px] opacity-75">
                    {isProfitable ? 'Profitable Month' : 'High Cost Period'}
                  </span>
                </div>
              </div>
            </div>

          </div>

          {/* REPORT SUB-TABS NAVIGATION */}
          <div className="flex border-b border-slate-200 gap-2 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveReportTab('pnl')}
              className={`pb-2.5 px-3 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap border-b-2 ${
                activeReportTab === 'pnl' 
                  ? 'border-[#075B3A] text-[#075B3A]' 
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <BarChart3 className="w-4 h-4" />
              <span>Profit & Loss Statement</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveReportTab('expenses')}
              className={`pb-2.5 px-3 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap border-b-2 ${
                activeReportTab === 'expenses' 
                  ? 'border-[#075B3A] text-[#075B3A]' 
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Receipt className="w-4 h-4" />
              <span>Expenses Breakdown ({monthExpenses.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveReportTab('stock')}
              className={`pb-2.5 px-3 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap border-b-2 ${
                activeReportTab === 'stock' 
                  ? 'border-[#075B3A] text-[#075B3A]' 
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <Boxes className="w-4 h-4" />
              <span>Stock & Purchases ({monthStockLogs.length || monthItemsCreated.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveReportTab('sales')}
              className={`pb-2.5 px-3 text-xs font-bold transition flex items-center gap-1.5 cursor-pointer whitespace-nowrap border-b-2 ${
                activeReportTab === 'sales' 
                  ? 'border-[#075B3A] text-[#075B3A]' 
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <ShoppingBag className="w-4 h-4" />
              <span>Sales & POS Orders ({monthOrders.length + monthPOSSales.length})</span>
            </button>
          </div>

          {/* TAB 1: P&L FINANCIAL STATEMENT */}
          {activeReportTab === 'pnl' && (
            <div className="space-y-5 animate-in fade-in duration-150">
              <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-2xs">
                <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">
                      Income & Expenditure Statement — {currentSelectedMonth.label}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Standardized audit summary for tailoring workshop revenue, stock purchases & operating overhead
                    </p>
                  </div>
                  <span className="text-xs font-mono font-bold text-slate-700 bg-white px-3 py-1 rounded-xl border border-slate-200">
                    Currency: PKR (Rs.)
                  </span>
                </div>

                <div className="p-4 sm:p-6 space-y-4">
                  {/* Revenue Section */}
                  <div className="space-y-2">
                    <div className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center justify-between border-b border-slate-200 pb-1.5">
                      <span>1. Gross Sales Revenue</span>
                      <span className="font-mono text-[#075B3A]">Rs. {totalGrossSales.toLocaleString()}</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pl-2">
                      <div className="flex justify-between py-1 border-b border-slate-100 text-slate-600">
                        <span>• Tailoring Orders ({monthOrders.length} orders)</span>
                        <span className="font-mono font-bold text-slate-800">Rs. {monthOrdersTotal.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-100 text-slate-600">
                        <span>• POS Counter &amp; Fabric Sales ({monthPOSSales.length} sales)</span>
                        <span className="font-mono font-bold text-slate-800">Rs. {monthPOSSalesTotal.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  {/* Stock Investment Section */}
                  <div className="space-y-2 pt-2">
                    <div className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center justify-between border-b border-slate-200 pb-1.5">
                      <span>2. Stock &amp; Inventory Purchases</span>
                      <span className="font-mono text-blue-700">Rs. {totalStockInvestment.toLocaleString()}</span>
                    </div>
                    <div className="text-xs text-slate-500 pl-2">
                      Cost of inventory thaans, unstitched suit cuts, buttons, threads &amp; bukram added during this month.
                    </div>
                  </div>

                  {/* Operating Expenses Section */}
                  <div className="space-y-2 pt-2">
                    <div className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center justify-between border-b border-slate-200 pb-1.5">
                      <span>3. Operating Expenses</span>
                      <span className="font-mono text-rose-600">Rs. {totalExpensesAmount.toLocaleString()}</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs pl-2">
                      {Object.entries(expensesByCategory).map(([cat, data]: [string, any]) => (
                        <div key={cat} className="flex justify-between py-1 border-b border-slate-100 text-slate-600">
                          <span>• {cat} ({data.count} vouchers)</span>
                          <span className="font-mono font-bold text-rose-700">Rs. {data.total.toLocaleString()}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* NET BOTTOM LINE */}
                  <div className={`p-4 rounded-2xl border mt-4 flex items-center justify-between ${
                    isProfitable 
                      ? 'bg-[#EAF7EE] border-emerald-300 text-emerald-950' 
                      : 'bg-rose-50 border-rose-300 text-rose-950'
                  }`}>
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider block">
                        Net Operating {isProfitable ? 'Profit' : 'Loss'}
                      </span>
                      <p className="text-[11px] opacity-80 mt-0.5">
                        [Total Sales (Rs. {totalGrossSales.toLocaleString()})] - [Investment &amp; Expenses (Rs. {totalOutflow.toLocaleString()})]
                      </p>
                    </div>
                    <div className="text-right">
                      <span className={`text-xl sm:text-2xl font-black font-mono ${isProfitable ? 'text-[#075B3A]' : 'text-rose-700'}`}>
                        {isProfitable ? '+' : ''}Rs. {netProfitOrLoss.toLocaleString()}
                      </span>
                      <div className="text-xs font-bold opacity-90">
                        {profitMarginPercent}% Net Return
                      </div>
                    </div>
                  </div>

                </div>
              </div>
            </div>
          )}

          {/* TAB 2: EXPENSES BREAKDOWN */}
          {activeReportTab === 'expenses' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {EXPENSE_CATEGORIES.map(cat => {
                  const data = expensesByCategory[cat.category] || { total: 0, count: 0 };
                  const Icon = cat.icon;
                  const pct = totalExpensesAmount > 0 ? Math.round((data.total / totalExpensesAmount) * 100) : 0;
                  return (
                    <div key={cat.category} className={`p-3.5 rounded-2xl border ${cat.bg} flex flex-col justify-between`}>
                      <div className="flex items-center justify-between">
                        <span className={`text-xs font-bold ${cat.color} flex items-center gap-1.5`}>
                          <Icon className="w-3.5 h-3.5" />
                          <span>{cat.label}</span>
                        </span>
                        <span className="text-[10px] font-bold text-slate-500 font-mono">
                          {pct}%
                        </span>
                      </div>
                      <div className="mt-2">
                        <div className="text-base font-bold font-mono text-slate-900">
                          Rs. {data.total.toLocaleString()}
                        </div>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          {data.count} vouchers recorded
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Expense Table for this month */}
              <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs mt-4">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">Date</th>
                      <th className="py-2.5 px-3">Description</th>
                      <th className="py-2.5 px-3">Category</th>
                      <th className="py-2.5 px-3">Paid To</th>
                      <th className="py-2.5 px-3 text-right">Amount (PKR)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {monthExpenses.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-8 text-center text-slate-400 text-xs">
                          No expense vouchers recorded for {currentSelectedMonth.label}.
                        </td>
                      </tr>
                    ) : (
                      monthExpenses.map(exp => (
                        <tr key={exp.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-3 font-mono text-slate-500 whitespace-nowrap">
                            {new Date(exp.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                          </td>
                          <td className="py-2.5 px-3 font-bold text-slate-900">{exp.title}</td>
                          <td className="py-2.5 px-3 text-slate-600">{exp.category}</td>
                          <td className="py-2.5 px-3 text-slate-500">{exp.paidTo || '—'}</td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold text-rose-600 whitespace-nowrap">
                            Rs. {Number(exp.amount || 0).toLocaleString()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 3: STOCK PURCHASES */}
          {activeReportTab === 'stock' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="bg-blue-50/70 border border-blue-200 rounded-2xl p-4 flex items-center justify-between">
                <div>
                  <h4 className="font-bold text-blue-950 text-xs uppercase tracking-wider">
                    Total Month Stock Investment
                  </h4>
                  <p className="text-xs text-blue-800/80 mt-0.5">
                    Fabric thaans, accessories and trims acquired for workshop in {currentSelectedMonth.label}
                  </p>
                </div>
                <div className="text-xl font-bold font-mono text-blue-950">
                  Rs. {totalStockInvestment.toLocaleString()}
                </div>
              </div>

              <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">Item / Fabric</th>
                      <th className="py-2.5 px-3">Category</th>
                      <th className="py-2.5 px-3">Supplier</th>
                      <th className="py-2.5 px-3">Quantity</th>
                      <th className="py-2.5 px-3 text-right">Cost Value</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {inventory.slice(0, 8).map(item => {
                      const costVal = Number(item.quantity || 0) * Number(item.costPrice || 0);
                      return (
                        <tr key={item.id} className="hover:bg-slate-50/70">
                          <td className="py-2.5 px-3">
                            <div className="font-bold text-slate-900">{item.name}</div>
                            {item.brand && <span className="text-[10px] text-slate-400">{item.brand}</span>}
                          </td>
                          <td className="py-2.5 px-3 text-slate-600">{item.category}</td>
                          <td className="py-2.5 px-3 text-slate-500">{item.supplierName || 'Wholesale Market'}</td>
                          <td className="py-2.5 px-3 font-mono text-slate-700">{item.quantity} {item.unit}</td>
                          <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-800">
                            Rs. {costVal.toLocaleString()}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TAB 4: SALES & POS ORDERS */}
          {activeReportTab === 'sales' && (
            <div className="space-y-4 animate-in fade-in duration-150">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4">
                  <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">Tailoring Orders Sales</span>
                  <div className="text-lg font-bold font-mono text-[#075B3A] mt-1">
                    Rs. {monthOrdersTotal.toLocaleString()}
                  </div>
                  <span className="text-xs text-emerald-700 mt-0.5 block">{monthOrders.length} bespoke customer orders</span>
                </div>

                <div className="bg-teal-50/70 border border-teal-200 rounded-2xl p-4">
                  <span className="text-xs font-bold text-teal-800 uppercase tracking-wider">POS Counter Sales</span>
                  <div className="text-lg font-bold font-mono text-teal-900 mt-1">
                    Rs. {monthPOSSalesTotal.toLocaleString()}
                  </div>
                  <span className="text-xs text-teal-700 mt-0.5 block">{monthPOSSales.length} retail counter transactions</span>
                </div>
              </div>

              <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">Order / Ref</th>
                      <th className="py-2.5 px-3">Customer</th>
                      <th className="py-2.5 px-3">Type</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 text-right">Amount (PKR)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {monthOrders.slice(0, 10).map(ord => (
                      <tr key={ord.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-3 font-mono font-bold text-slate-800">{ord.id}</td>
                        <td className="py-2.5 px-3 font-medium text-slate-900">{ord.customerName}</td>
                        <td className="py-2.5 px-3 text-slate-600">{ord.garment}</td>
                        <td className="py-2.5 px-3">
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border ${ord.badgeColor || 'bg-slate-100 text-slate-700 border-slate-200'}`}>
                            {ord.status}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-bold text-[#075B3A]">
                          Rs. {Number(ord.totalAmount || 0).toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>

        {/* MODAL FOOTER */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-slate-500 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#075B3A]" />
            <span>DARZZY 3-Month Automated Audit Engine · Data synchronized in real-time</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition cursor-pointer w-full sm:w-auto"
          >
            Close Report
          </button>
        </div>

      </div>
    </div>
  );
};
