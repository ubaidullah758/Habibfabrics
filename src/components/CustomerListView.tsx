import React, { useState, useMemo } from 'react';
import { 
  Search, 
  UserPlus, 
  Phone, 
  Calendar, 
  ShoppingBag, 
  Edit3, 
  Eye, 
  Scissors, 
  X, 
  Trash2,
  ScanLine
} from 'lucide-react';
import { Customer } from '../types';
import { matchCustomer } from '../utils/pakistanPhone';
import { useLanguage } from '../context/LanguageContext';
import { formatCustomerCode } from '../utils/idGenerators';

interface CustomerListViewProps {
  customers: Customer[];
  initialSearchQuery?: string;
  onSelectCustomer: (customer: Customer) => void;
  onEditCustomer: (customer: Customer) => void;
  onOpenAddCustomer: (prefilledMobile?: string) => void;
  onQuickOrder: (customer: Customer) => void;
  onDeleteCustomer: (customer: Customer) => void;
  onOpenSmartRegister?: () => void;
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
}) => {
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);
  const [sortBy, setSortBy] = useState<'recent' | 'orders' | 'name'>('recent');
  const { t, tr, isRTL } = useLanguage();

  // Real-time filtering with Pakistani mobile normalization
  const filteredCustomers = useMemo(() => {
    return customers
      .filter((customer) => {
        // Search query filter with Pakistani local mobile +92 matching
        if (!searchQuery.trim()) return true;
        return matchCustomer(customer, searchQuery);
      })
      .sort((a, b) => {
        if (sortBy === 'recent') {
          const timeB = new Date(b.lastVisitDate || b.createdAt || 0).getTime() || 0;
          const timeA = new Date(a.lastVisitDate || a.createdAt || 0).getTime() || 0;
          return timeB - timeA;
        }
        if (sortBy === 'orders') {
          return (b.orderCount || 0) - (a.orderCount || 0);
        }
        return (a.name || '').localeCompare(b.name || '');
      });
  }, [customers, searchQuery, sortBy]);

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-6 animate-in fade-in duration-200">
      {/* Top Header & Search Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/70 p-5 sm:p-6 shadow-[0_2px_10px_rgba(11,31,58,0.03)] space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-baseline gap-2">
              <h1 className="text-xl font-bold text-[#0B1F3A] tracking-tight font-sans">
                {t('cust.title', 'Customer Directory')}
              </h1>
            </div>
            <p className="text-slate-600 text-sm mt-0.5 font-medium">
              {t('cust.subtitle', 'Look up customers by name or mobile number')}
            </p>
          </div>

          <div className="grid grid-cols-1 xs:grid-cols-2 sm:flex sm:items-center justify-end gap-2 w-full sm:w-auto">
            {onOpenSmartRegister && (
              <button
                id="smart-register-import-btn"
                onClick={onOpenSmartRegister}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-3 rounded-xl bg-white border-2 border-[#0B1F3A] text-[#0B1F3A] hover:bg-[#EEF3F9] font-bold text-xs sm:text-sm shadow-sm transition-all active:scale-98 cursor-pointer"
              >
                <ScanLine className="w-4 h-4 shrink-0" />
                <span>{t('cust.smartRegister', 'Import Old Register')}</span>
              </button>
            )}
            <button
              id="list-add-customer-btn"
              onClick={() => onOpenAddCustomer()}
              className="inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-2.5 sm:py-3 rounded-xl bg-[#0B1F3A] hover:bg-[#071529] text-white font-bold text-xs sm:text-sm shadow-md transition-all active:scale-98 cursor-pointer border border-[#C89214]/40"
            >
              <UserPlus className="w-4 h-4 text-[#E4B334] shrink-0" />
              <span>{t('cust.add', 'Add New Customer')}</span>
            </button>
          </div>
        </div>

        {/* Large, Easy-To-Use Search Input */}
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500">
            <Search className="w-5 h-5" />
          </div>
          <input
            id="customer-search-input"
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('cust.searchPlaceholder', 'Search by name or local mobile (e.g. 03134875992 or +92)...')}
            className="w-full pl-12 pr-10 py-3.5 bg-[#F7F6F2] hover:bg-white focus:bg-white border border-slate-200 focus:border-[#0B1F3A] rounded-xl text-sm sm:text-base font-bold text-[#0B1F3A] placeholder:text-slate-400 focus:outline-hidden focus:ring-3 focus:ring-[#0B1F3A]/15 transition-all shadow-xs"
            autoFocus={Boolean(initialSearchQuery)}
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-500 hover:text-black"
              title="Clear search"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>
        {/* Simple sort control */}
        <div className="flex justify-end pt-1 sm:pt-2">
            <div className="flex items-center gap-2 text-xs text-slate-600">
            <span className="font-medium text-slate-400">{tr('Sort by:', 'ترتیب:', 'Tarteeb:')}</span>
            <select id="customer-sort-select" value={sortBy} onChange={(e) => setSortBy(e.target.value as any)} className="bg-[#F6F5F0] border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#0B1F3A] focus:outline-hidden focus:ring-1 focus:ring-[#0B1F3A]">
              <option value="recent">{t('cust.sortRecent', 'Last Visited')}</option>
              <option value="orders">{t('cust.sortOrders', 'Most Orders')}</option>
              <option value="name">{t('cust.sortName', 'Name (A-Z)')}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Customer Count Summary Bar */}
      <div className="flex items-center justify-between px-1 text-xs text-slate-500 font-medium">
        <span>
          {tr('Showing', 'مجموعی کسٹمرز:', 'Kul Customers:')}{' '}
          <strong className="text-slate-900 font-semibold">{filteredCustomers.length}</strong>{' '}
          {tr(`of ${customers.length} registered clients`, `(کل ${customers.length})`, `(Kul ${customers.length})`)}
        </span>
        {searchQuery && (
          <span className="text-[#0B1F3A] font-semibold truncate max-w-[180px] sm:max-w-none">
            {tr('Filtered by:', 'تلاش کردہ:', 'Talash:')} "{searchQuery}"
          </span>
        )}
      </div>

      {/* Customer List Cards / Items */}
      {filteredCustomers.length > 0 ? (
        <div className="grid grid-cols-1 gap-3">
          {filteredCustomers.map((customer) => (
            <div
              key={customer.id}
              id={`customer-card-${customer.id}`}
              className="bg-white rounded-2xl border border-slate-200/70 shadow-[0_2px_10px_rgba(11,31,58,0.03)] p-4 sm:p-5 hover:border-[#0B1F3A]/40 hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4"
            >
              {/* Left Column: Customer details */}
              <div 
                className="flex items-start gap-3.5 sm:gap-4 cursor-pointer flex-1"
                onClick={() => onSelectCustomer(customer)}
              >
                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-[#0B1F3A] text-white font-sans font-bold text-base sm:text-lg flex items-center justify-center shrink-0 shadow-xs">
                  {customer.name.charAt(0)}
                </div>
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
                    <span className="text-xs font-mono font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                      {formatCustomerCode(customer.customerNumber || customer.id)}
                    </span>
                    <h3 className="text-sm sm:text-base font-bold text-black hover:text-[#0B1F3A] transition-colors truncate">{customer.name}</h3>
                    <span dir="ltr" className="text-xs sm:text-sm font-mono font-bold text-[#0B1F3A] bg-[#EEF3F9] px-2 py-0.5 rounded-md border border-[#0B1F3A]/15">{customer.mobile}</span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-500 pt-0.5 flex-wrap">
                    <div className="flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{t('cust.lastVisit', 'Last visit')}: {customer.lastVisitDate}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Column: Actions */}
              <div className="flex items-center gap-2 pt-3 sm:pt-0 border-t sm:border-t-0 border-slate-100 justify-end shrink-0 w-full sm:w-auto">
                {/* Edit Customer Button */}
                <button
                  id={`list-edit-customer-btn-${customer.id}`}
                  onClick={() => onEditCustomer(customer)}
                  className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
                  title={t('action.edit', 'Edit')}
                >
                  <Edit3 className="w-4 h-4 text-[#C89214]" />
                </button>

                {/* Delete Customer Button */}
                <button
                  id={`list-delete-customer-btn-${customer.id}`}
                  onClick={() => onDeleteCustomer(customer)}
                  className="p-2.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 transition-colors border border-red-100 cursor-pointer"
                  title={t('action.delete', 'Delete')}
                >
                  <Trash2 className="w-4 h-4" />
                </button>

                {/* View Profile Button */}
                <button
                  id={`list-view-profile-btn-${customer.id}`}
                  onClick={() => onSelectCustomer(customer)}
                  className="flex-1 sm:flex-none justify-center px-4 py-2.5 rounded-xl bg-[#0B1F3A] hover:bg-[#071529] active:scale-98 text-white text-xs sm:text-sm font-semibold transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
                >
                  <Eye className="w-4 h-4 text-[#E4B334]" />
                  <span>{t('cust.profile', 'Profile')}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* Empty State */
        <div className="bg-white rounded-2xl border border-slate-200/80 p-8 sm:p-12 text-center space-y-4">
          <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
            <Search className="w-7 h-7" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 font-sans">
              {t('cust.noMatchTitle', 'No matching customers found')}
            </h3>
            <p className="text-slate-500 text-sm max-w-md mx-auto mt-1">
              {tr(
                `We couldn't find any customer matching "${searchQuery}". You can register them right away.`,
                'کوئی کسٹمر نہیں ملا۔ آپ نیچے دیے گئے بٹن سے نیا کسٹمر فوراً شامل کر سکتے ہیں۔',
                `"${searchQuery}" ke mutabiq koi customer nahi mila. Aap neeche diye gaye button se naya customer add kar sakte hain.`
              )}
            </p>
          </div>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              onClick={() => onOpenAddCustomer(searchQuery)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B1F3A] hover:bg-[#071529] text-white font-semibold text-sm shadow-xs transition-colors cursor-pointer"
            >
              <UserPlus className="w-4 h-4 text-[#E4B334]" />
              <span>
                {searchQuery
                  ? tr(`Register "${searchQuery}"`, `"${searchQuery}" شامل کریں`, `"${searchQuery}" Shamil Karein`)
                  : t('cust.add', 'Add New Customer')}
              </span>
            </button>
            <button
              onClick={() => {
                setSearchQuery('');
              }}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-sm transition-colors"
            >
              {tr('Reset Filters', 'فلٹر صاف کریں', 'Filter Saaf Karein')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
