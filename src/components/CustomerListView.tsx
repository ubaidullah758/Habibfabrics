import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Search,
  UserPlus,
  Edit3,
  X,
  Trash2,
  ScanLine,
  ArrowLeft,
  ChevronRight,
  MoreVertical,
  Scissors,
} from 'lucide-react';
import { Customer } from '../types';
import { matchCustomer } from '../utils/pakistanPhone';
import { useLanguage } from '../context/LanguageContext';

interface CustomerListViewProps {
  customers: Customer[];
  initialSearchQuery?: string;
  onSelectCustomer: (customer: Customer) => void;
  onEditCustomer: (customer: Customer) => void;
  onOpenAddCustomer: (prefilledMobile?: string) => void;
  onQuickOrder: (customer: Customer) => void;
  onDeleteCustomer: (customer: Customer) => void;
  onOpenSmartRegister?: () => void;
  onBackToDashboard?: () => void;
}

function getInitials(name?: string): string {
  const clean = (name || '').trim();
  if (!clean) return 'C';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
}

export const CustomerListView: React.FC<CustomerListViewProps> = ({
  customers,
  initialSearchQuery = '',
  onSelectCustomer,
  onEditCustomer,
  onOpenAddCustomer,
  onQuickOrder,
  onDeleteCustomer,
  onOpenSmartRegister,
  onBackToDashboard,
}) => {
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const { t, tr, isRTL } = useLanguage();

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const filteredCustomers = useMemo(() => {
    return customers
      .filter((customer) => {
        if (!searchQuery.trim()) return true;
        return matchCustomer(customer, searchQuery);
      })
      .sort((a, b) => {
        const timeB = new Date(b.lastVisitDate || b.createdAt || 0).getTime() || 0;
        const timeA = new Date(a.lastVisitDate || a.createdAt || 0).getTime() || 0;
        return timeB - timeA;
      });
  }, [customers, searchQuery]);

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-4 max-w-4xl mx-auto animate-in fade-in duration-200">
      {/* Back to Dashboard Pill */}
      {onBackToDashboard && (
        <button
          type="button"
          onClick={onBackToDashboard}
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#0B1F3A] hover:text-[#102B4F] transition-colors cursor-pointer group"
        >
          <span className="w-8 h-8 rounded-full bg-white border border-slate-200/80 shadow-[0_2px_6px_rgba(11,31,58,0.04)] flex items-center justify-center group-hover:border-slate-300 transition-colors">
            <ArrowLeft className="w-4 h-4 text-[#0B1F3A]" />
          </span>
          <span>{tr('Back to Dashboard', 'ڈیش بورڈ پر واپس', 'Dashboard par wapas')}</span>
        </button>
      )}

      {/* Clean Header Row */}
      <div className="flex items-center justify-between gap-3 pt-0.5">
        <h1 className="text-2xl sm:text-[28px] font-extrabold text-[#0B1F3A] tracking-tight">
          {tr('Customers', 'کسٹمرز', 'Customers')}
        </h1>

        <div className="flex items-center gap-2 shrink-0">
          {onOpenSmartRegister && (
            <button
              id="smart-register-import-btn"
              type="button"
              onClick={onOpenSmartRegister}
              title={t('cust.smartRegister', 'Import Old Register')}
              className="w-10 h-10 rounded-full bg-white hover:bg-slate-50 border border-slate-200/80 text-[#0B1F3A] shadow-[0_2px_8px_rgba(11,31,58,0.04)] flex items-center justify-center transition-colors cursor-pointer"
            >
              <ScanLine className="w-4 h-4" />
            </button>
          )}
          <button
            id="list-add-customer-btn"
            type="button"
            onClick={() => onOpenAddCustomer()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white hover:bg-slate-50 border border-slate-200/80 text-[#0B1F3A] font-bold text-xs sm:text-sm shadow-[0_2px_8px_rgba(11,31,58,0.04)] transition-all active:scale-[0.98] cursor-pointer"
          >
            <UserPlus className="w-4 h-4 text-[#0B1F3A] stroke-[2.2]" />
            <span>{tr('Add Customer', 'نیا کسٹمر', 'Add Customer')}</span>
          </button>
        </div>
      </div>

      {/* Clean Search Bar */}
      <div className="relative">
        <Search className="w-4.5 h-4.5 text-slate-400 absolute start-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          id="customer-search-input"
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder={tr('Search customer...', 'کسٹمر تلاش کریں...', 'Customer talash karein...')}
          className="w-full ps-11 pe-10 py-3 sm:py-3.5 bg-white border border-slate-200/80 focus:border-[#0B1F3A]/40 rounded-2xl text-sm font-medium text-[#0B1F3A] placeholder:text-slate-400 shadow-[0_2px_8px_rgba(11,31,58,0.03)] focus:outline-hidden focus:ring-2 focus:ring-[#0B1F3A]/10 transition-all"
          autoFocus={Boolean(initialSearchQuery)}
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="absolute end-3.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-[#0B1F3A] cursor-pointer"
            title="Clear search"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Clean Customer Cards List */}
      {filteredCustomers.length > 0 ? (
        <div className="space-y-2.5">
          {filteredCustomers.map((customer) => {
            const orderCount = Number(customer.orderCount || 0);
            const orderLabel =
              orderCount === 1
                ? tr('1 Order', '1 آرڈر', '1 Order')
                : tr(`${orderCount} Orders`, `${orderCount} آرڈرز`, `${orderCount} Orders`);
            const isMenuOpen = openMenuId === customer.id;

            return (
              <div
                key={customer.id}
                id={`customer-card-${customer.id}`}
                onClick={() => onSelectCustomer(customer)}
                className="relative bg-white rounded-2xl border border-slate-200/70 shadow-[0_2px_10px_rgba(11,31,58,0.03)] px-4 py-3.5 sm:px-5 sm:py-4 hover:border-[#0B1F3A]/25 hover:shadow-md transition-all flex items-center justify-between gap-3 cursor-pointer"
              >
                {/* Left: Avatar + Name + Phone */}
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#0B1F3A] text-white font-bold text-sm sm:text-base flex items-center justify-center shrink-0">
                    {getInitials(customer.name)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm sm:text-[15px] font-bold text-[#0B1F3A] truncate">
                      {customer.name}
                    </div>
                    <div dir="ltr" className="text-xs font-medium text-slate-400 truncate mt-0.5 text-start">
                      {customer.mobile || tr('No mobile', 'نمبر درج نہیں', 'No mobile')}
                    </div>
                  </div>
                </div>

                {/* Right: Orders Pill + Active Dot Badge + Menu + Chevron */}
                <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                  <span className="px-2.5 py-1 rounded-full bg-[#F1F3F6] text-[#0B1F3A] text-[11px] font-semibold whitespace-nowrap">
                    {orderLabel}
                  </span>

                  <span className="hidden xs:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-semibold whitespace-nowrap">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span>{tr('Active', 'فعال', 'Active')}</span>
                  </span>

                  <div className="relative" onClick={(e) => e.stopPropagation()} ref={isMenuOpen ? menuRef : null}>
                    <button
                      type="button"
                      onClick={() => setOpenMenuId(isMenuOpen ? null : customer.id)}
                      className="p-1 rounded-lg text-slate-300 hover:text-[#0B1F3A] hover:bg-slate-100 transition-colors cursor-pointer"
                      aria-label="Customer actions"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>

                    {isMenuOpen && (
                      <div className="absolute end-0 top-full mt-1 w-40 bg-white rounded-xl border border-slate-200 shadow-xl py-1 z-30">
                        <button
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            onQuickOrder(customer);
                          }}
                          className="w-full px-3 py-2 text-start text-xs font-semibold text-[#0B1F3A] hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                        >
                          <Scissors className="w-3.5 h-3.5 text-[#C89214]" />
                          <span>{t('orders.newOrder', 'New Order')}</span>
                        </button>
                        <button
                          id={`list-edit-customer-btn-${customer.id}`}
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            onEditCustomer(customer);
                          }}
                          className="w-full px-3 py-2 text-start text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5 text-slate-500" />
                          <span>{t('action.edit', 'Edit')}</span>
                        </button>
                        <button
                          id={`list-delete-customer-btn-${customer.id}`}
                          type="button"
                          onClick={() => {
                            setOpenMenuId(null);
                            onDeleteCustomer(customer);
                          }}
                          className="w-full px-3 py-2 text-start text-xs font-semibold text-red-600 hover:bg-red-50 flex items-center gap-2 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{t('action.delete', 'Delete')}</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <ChevronRight className="w-4 h-4 text-slate-300 shrink-0" />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/70 p-8 sm:p-10 text-center space-y-3 shadow-[0_2px_10px_rgba(11,31,58,0.03)]">
          <div className="w-12 h-12 rounded-full bg-[#F4F5F7] text-slate-400 mx-auto flex items-center justify-center">
            <Search className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#0B1F3A]">
              {t('cust.noMatchTitle', 'No matching customers found')}
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              {searchQuery
                ? tr(`No results for "${searchQuery}"`, `"${searchQuery}" کے لیے کوئی کسٹمر نہیں ملا`, `"${searchQuery}" ke liye koi customer nahi mila`)
                : tr('Add your first customer to get started.', 'شروع کرنے کے لیے پہلا کسٹمر شامل کریں۔', 'Shuru karne ke liye pehla customer add karein.')}
            </p>
          </div>
          <div className="flex items-center justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => onOpenAddCustomer(searchQuery)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0B1F3A] hover:bg-[#102B4F] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5 text-[#E4B334]" />
              <span>{t('cust.add', 'Add Customer')}</span>
            </button>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="px-4 py-2 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                {tr('Clear', 'صاف کریں', 'Clear')}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
