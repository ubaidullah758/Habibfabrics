import React, { useState, useMemo } from 'react';
import { 
  X, 
  Plus, 
  Trash2, 
  Search, 
  Filter, 
  DollarSign, 
  Receipt, 
  Calendar, 
  Building, 
  Zap, 
  Users, 
  Wrench, 
  Coffee, 
  Truck, 
  HelpCircle, 
  Layers, 
  ArrowDownRight,
  TrendingDown,
  CheckCircle2,
  AlertCircle,
  FileText,
  CreditCard,
  ChevronDown,
  Loader2
} from 'lucide-react';
import { ExpenseRecord, ExpenseCategory, StaffMember, WorkshopProfile } from '../types';

interface ExpensesModalProps {
  isOpen: boolean;
  onClose: () => void;
  expenses: ExpenseRecord[];
  staff?: StaffMember[];
  workshop: WorkshopProfile;
  onAddExpense: (expense: Omit<ExpenseRecord, 'id' | 'createdAt'>) => Promise<void> | void;
  onDeleteExpense: (expenseId: string) => void;
}

export const EXPENSE_CATEGORIES: { category: ExpenseCategory; label: string; icon: any; color: string; bg: string }[] = [
  { category: 'Shop Rent', label: 'Shop Rent', icon: Building, color: 'text-blue-600', bg: 'bg-blue-50 border-blue-200' },
  { category: 'Electricity Bill', label: 'Electricity Bill', icon: Zap, color: 'text-amber-600', bg: 'bg-amber-50 border-amber-200' },
  { category: 'Staff Salary & Wages', label: 'Staff Salary & Wages', icon: Users, color: 'text-emerald-600', bg: 'bg-emerald-50 border-emerald-200' },
  { category: 'Machine Repair & Maintenance', label: 'Machine Repair & Maintenance', icon: Wrench, color: 'text-orange-600', bg: 'bg-orange-50 border-orange-200' },
  { category: 'Tea & Refreshments', label: 'Tea & Refreshments', icon: Coffee, color: 'text-rose-600', bg: 'bg-rose-50 border-rose-200' },
  { category: 'Tailoring Supplies & Material', label: 'Tailoring Supplies & Material', icon: Layers, color: 'text-purple-600', bg: 'bg-purple-50 border-purple-200' },
  { category: 'Utilities (Gas/Water)', label: 'Utilities (Gas & Water)', icon: Receipt, color: 'text-teal-600', bg: 'bg-teal-50 border-teal-200' },
  { category: 'Delivery & Transport', label: 'Delivery & Transport', icon: Truck, color: 'text-indigo-600', bg: 'bg-indigo-50 border-indigo-200' },
  { category: 'Miscellaneous', label: 'Miscellaneous Overhead', icon: HelpCircle, color: 'text-slate-600', bg: 'bg-slate-50 border-slate-200' },
];

export const ExpensesModal: React.FC<ExpensesModalProps> = ({
  isOpen,
  onClose,
  expenses,
  staff = [],
  workshop,
  onAddExpense,
  onDeleteExpense,
}) => {
  const [isAdding, setIsAdding] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('All');
  const [filterMonth, setFilterMonth] = useState<string>('all');

  // Form State
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('Shop Rent');
  const [amount, setAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [paidTo, setPaidTo] = useState('');
  const [expenseDate, setExpenseDate] = useState(new Date().toISOString().slice(0, 10));
  const [notes, setNotes] = useState('');

  // Filtered expenses
  const filteredExpenses = expenses.filter(exp => {
    if (filterCategory !== 'All' && exp.category !== filterCategory) return false;
    if (filterMonth !== 'all') {
      const expDate = new Date(exp.date);
      const [year, month] = filterMonth.split('-');
      if (expDate.getFullYear() !== Number(year) || expDate.getMonth() !== Number(month) - 1) {
        return false;
      }
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchTitle = exp.title.toLowerCase().includes(q);
      const matchPaidTo = exp.paidTo?.toLowerCase().includes(q) || false;
      const matchCat = exp.category.toLowerCase().includes(q);
      if (!matchTitle && !matchPaidTo && !matchCat) return false;
    }
    return true;
  });

  const totalExpenseAmount = filteredExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);

  // Category totals
  const categoryTotals = useMemo(() => {
    const map: Record<string, number> = {};
    expenses.forEach(e => {
      map[e.category] = (map[e.category] || 0) + Number(e.amount || 0);
    });
    return map;
  }, [expenses]);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!title.trim()) {
      alert('Please enter expense title or description.');
      return;
    }
    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0) {
      alert('Please enter a valid expense amount in PKR.');
      return;
    }

    try {
      setIsSubmitting(true);
      await onAddExpense({
        title: title.trim(),
        category: category,
        amount: numAmount,
        date: new Date(expenseDate).toISOString(),
        paymentMethod: paymentMethod,
        paidTo: paidTo.trim() || undefined,
        notes: notes.trim() || undefined,
      });

      // Reset Form
      setTitle('');
      setAmount('');
      setPaidTo('');
      setNotes('');
      setIsAdding(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[110] bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl w-full max-w-5xl max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden text-sm">
        
        {/* Modal Header */}
        <div className="p-4 sm:p-5 bg-gradient-to-r from-[#073B28] to-[#064E31] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 text-white flex items-center justify-center font-bold">
              <TrendingDown className="w-5 h-5 text-rose-300" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <span>POS &amp; Workshop Expenses</span>
                <span className="text-[11px] font-normal px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-200 border border-rose-400/30">
                  Cost Manager
                </span>
              </h2>
              <p className="text-[11px] text-emerald-200/80">
                Track Rent, Electricity, Staff Wages, Machine Repairs &amp; Utility Costs
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsAdding(!isAdding)}
              className={`px-3 py-1.5 rounded-xl font-bold text-xs flex items-center gap-1.5 transition cursor-pointer ${
                isAdding 
                  ? 'bg-white/20 text-white' 
                  : 'bg-emerald-400 text-slate-950 hover:bg-emerald-300'
              }`}
            >
              {isAdding ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>{isAdding ? 'Cancel' : 'Record New Expense'}</span>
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

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          
          {/* Top Metric Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="bg-rose-50/70 border border-rose-200/80 rounded-2xl p-3.5 flex flex-col justify-between">
              <span className="text-[11px] font-bold text-rose-700 uppercase tracking-wider flex items-center gap-1">
                <Receipt className="w-3.5 h-3.5" /> Total Expenses
              </span>
              <div className="text-lg sm:text-xl font-bold font-mono text-rose-950 mt-1">
                Rs. {totalExpenseAmount.toLocaleString()}
              </div>
              <span className="text-[10px] text-rose-600 mt-0.5">{filteredExpenses.length} recorded vouchers</span>
            </div>

            <div className="bg-blue-50/70 border border-blue-200/80 rounded-2xl p-3.5 flex flex-col justify-between">
              <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wider flex items-center gap-1">
                <Building className="w-3.5 h-3.5" /> Shop Rent
              </span>
              <div className="text-base sm:text-lg font-bold font-mono text-blue-950 mt-1">
                Rs. {(categoryTotals['Shop Rent'] || 0).toLocaleString()}
              </div>
              <span className="text-[10px] text-blue-600 mt-0.5">Location rent</span>
            </div>

            <div className="bg-amber-50/70 border border-amber-200/80 rounded-2xl p-3.5 flex flex-col justify-between">
              <span className="text-[11px] font-bold text-amber-700 uppercase tracking-wider flex items-center gap-1">
                <Zap className="w-3.5 h-3.5" /> Electricity Bills
              </span>
              <div className="text-base sm:text-lg font-bold font-mono text-amber-950 mt-1">
                Rs. {(categoryTotals['Electricity Bill'] || 0).toLocaleString()}
              </div>
              <span className="text-[10px] text-amber-600 mt-0.5">Power &amp; lights</span>
            </div>

            <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl p-3.5 flex flex-col justify-between">
              <span className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider flex items-center gap-1">
                <Users className="w-3.5 h-3.5" /> Staff Salaries
              </span>
              <div className="text-base sm:text-lg font-bold font-mono text-emerald-950 mt-1">
                Rs. {(categoryTotals['Staff Salary & Wages'] || 0).toLocaleString()}
              </div>
              <span className="text-[10px] text-emerald-600 mt-0.5">Wages &amp; advances</span>
            </div>
          </div>

          {/* ADD EXPENSE FORM ACCORDION */}
          {isAdding && (
            <form onSubmit={handleSubmit} className="bg-slate-50 rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-4 animate-in slide-in-from-top-3 duration-200">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-xl bg-[#075B3A] text-white flex items-center justify-center font-bold text-xs">
                    <Plus className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">Add New Expense Record</h3>
                    <p className="text-[11px] text-slate-500">Record shop rent, electricity, wages, supplies, or repairs</p>
                  </div>
                </div>
              </div>

              {/* Category Quick Select */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-2">
                  Expense Category <span className="text-red-500">*</span>
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {EXPENSE_CATEGORIES.map(cat => {
                    const Icon = cat.icon;
                    const isSelected = category === cat.category;
                    return (
                      <button
                        key={cat.category}
                        type="button"
                        onClick={() => setCategory(cat.category)}
                        className={`p-2.5 rounded-xl border text-left transition flex items-center gap-2.5 cursor-pointer ${
                          isSelected 
                            ? 'bg-[#EAF7EE] border-[#075B3A] ring-2 ring-[#075B3A]/20' 
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${isSelected ? 'bg-[#075B3A] text-white' : 'bg-slate-100 text-slate-600'}`}>
                          <Icon className="w-3.5 h-3.5" />
                        </div>
                        <p className={`text-xs font-bold leading-tight truncate ${isSelected ? 'text-[#075B3A]' : 'text-slate-800'}`}>
                          {cat.label}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Form Input Fields */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Expense Title / Description <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Workshop Monthly Rent September, WAPDA Power Bill"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-800 outline-none focus:ring-2 focus:ring-[#075B3A]/20 focus:border-[#075B3A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Amount (Rs. PKR) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 font-mono">Rs.</span>
                    <input
                      type="number"
                      min="1"
                      required
                      placeholder="0"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-bold font-mono text-slate-800 outline-none focus:ring-2 focus:ring-[#075B3A]/20 focus:border-[#075B3A]"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    value={expenseDate}
                    onChange={(e) => setExpenseDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-800 outline-none focus:ring-2 focus:ring-[#075B3A]/20 focus:border-[#075B3A]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Payment Method
                  </label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-800 outline-none focus:ring-2 focus:ring-[#075B3A]/20 focus:border-[#075B3A]"
                  >
                    <option value="Cash">Cash</option>
                    <option value="JazzCash">JazzCash</option>
                    <option value="EasyPaisa">EasyPaisa</option>
                    <option value="Bank Transfer">Bank Transfer</option>
                    <option value="Cheque">Cheque</option>
                  </select>
                </div>

                <div className="col-span-1 sm:col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Paid To / Recipient
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Landlord, WAPDA, Ustad Rafiq"
                    value={paidTo}
                    onChange={(e) => setPaidTo(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-800 outline-none focus:ring-2 focus:ring-[#075B3A]/20 focus:border-[#075B3A]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Notes / Voucher Remarks (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Receipt voucher #492, payment cleared for AC service"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-800 outline-none focus:ring-2 focus:ring-[#075B3A]/20 focus:border-[#075B3A]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsAdding(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 rounded-xl bg-[#075B3A] hover:bg-[#064E31] disabled:bg-slate-400 disabled:cursor-not-allowed text-white text-xs font-bold shadow-md transition cursor-pointer flex items-center gap-1.5"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                      <span>Saving Expense...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Save Expense Record</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          )}

          {/* FILTER & SEARCH TOOLBAR */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-slate-50 p-3 rounded-2xl border border-slate-200/80">
            <div className="relative w-full sm:w-72">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search expense description, vendor..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-800 outline-none focus:ring-2 focus:ring-[#075B3A]/15"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 outline-none"
              >
                <option value="All">All Categories</option>
                {EXPENSE_CATEGORIES.map(c => (
                  <option key={c.category} value={c.category}>{c.label}</option>
                ))}
              </select>

              <select
                value={filterMonth}
                onChange={(e) => setFilterMonth(e.target.value)}
                className="px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 outline-none"
              >
                <option value="all">All Months</option>
                <option value="2026-09">September 2026</option>
                <option value="2026-08">August 2026</option>
                <option value="2026-07">July 2026</option>
              </select>
            </div>
          </div>

          {/* EXPENSES LIST TABLE */}
          <div className="border border-slate-200 rounded-2xl overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold uppercase tracking-wider text-[10px] border-b border-slate-200">
                  <tr>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Expense Details</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Payment Method</th>
                    <th className="py-3 px-4 text-right">Amount (PKR)</th>
                    <th className="py-3 px-3 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {filteredExpenses.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-400">
                        <Receipt className="w-8 h-8 mx-auto mb-2 opacity-40" />
                        <p className="font-semibold text-xs">No expense records found</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">Click "Record New Expense" above to add costs</p>
                      </td>
                    </tr>
                  ) : (
                    filteredExpenses.map((exp) => {
                      const catConfig = EXPENSE_CATEGORIES.find(c => c.category === exp.category) || EXPENSE_CATEGORIES[EXPENSE_CATEGORIES.length - 1];
                      const Icon = catConfig.icon;
                      const dateFormatted = new Date(exp.date).toLocaleDateString('en-GB', {
                        day: '2-digit',
                        month: 'short',
                        year: 'numeric'
                      });

                      return (
                        <tr key={exp.id} className="hover:bg-slate-50/70 transition">
                          <td className="py-3 px-4 text-slate-500 font-mono whitespace-nowrap">
                            {dateFormatted}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-bold text-slate-900 leading-tight">
                              {exp.title}
                            </div>
                            {exp.paidTo && (
                              <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1">
                                <span className="font-semibold text-slate-600">Paid to:</span> {exp.paidTo}
                              </div>
                            )}
                            {exp.notes && (
                              <div className="text-[10px] text-slate-400 italic mt-0.5">
                                "{exp.notes}"
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${catConfig.bg} ${catConfig.color}`}>
                              <Icon className="w-3 h-3" />
                              <span>{catConfig.label}</span>
                            </span>
                          </td>
                          <td className="py-3 px-4 text-slate-600 font-medium">
                            <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10px] font-bold text-slate-700">
                              {exp.paymentMethod}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono font-bold text-rose-600 text-sm whitespace-nowrap">
                            Rs. {Number(exp.amount || 0).toLocaleString()}
                          </td>
                          <td className="py-3 px-3 text-center">
                            <button
                              type="button"
                              onClick={() => {
                                if (window.confirm(`Delete expense record "${exp.title}"?`)) {
                                  onDeleteExpense(exp.id);
                                }
                              }}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
                              title="Delete Expense Record"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Footer Summary */}
            {filteredExpenses.length > 0 && (
              <div className="bg-slate-50 p-3.5 border-t border-slate-200 flex items-center justify-between font-bold text-xs text-slate-800">
                <span>Showing {filteredExpenses.length} Expense Vouchers</span>
                <span className="font-mono text-sm text-rose-700">
                  Total: Rs. {totalExpenseAmount.toLocaleString()}
                </span>
              </div>
            )}
          </div>

        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <p className="text-[11px] text-slate-500">
            Expenses automatically deduct from gross revenue in the 3-Month Profit &amp; Loss Audit Report.
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition cursor-pointer"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
