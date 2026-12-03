import React, { useState, useEffect, useRef } from 'react';
import { 
  Search, 
  ChevronDown, 
  User, 
  LogOut, 
  Key, 
  CheckCircle2, 
  CreditCard,
  X,
  Globe,
  Languages,
  Check,
  ArrowLeft,
  Maximize2,
  Minimize2,
  Crown
} from 'lucide-react';
import { Customer, WorkshopProfile, TailoringOrder, PaymentRecord, ActiveTab } from '../types';
import { matchCustomer } from '../utils/pakistanPhone';
import { DEFAULT_WORKSHOP } from '../data/workshopProfile';
import { useLanguage, Language } from '../context/LanguageContext';

interface TopHeaderProps {
  customers: Customer[];
  workshop?: WorkshopProfile;
  subscription?: { plan_id: string; [key: string]: any } | null;
  onSelectCustomer: (customer: Customer) => void;
  onOpenAddCustomer: () => void;
  onQuickOrder: (customer: Customer) => void;
  onLogout?: () => void;
  onViewLandingPage?: () => void;
  onOpenSettings?: (section?: string) => void;
  orders?: TailoringOrder[];
  payments?: PaymentRecord[];
  activeTab?: ActiveTab;
  isRestrictedPosOnly?: boolean;
  roleLabel?: string;
  onBackToDashboard?: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  customers,
  workshop = DEFAULT_WORKSHOP,
  subscription,
  onSelectCustomer,
  onOpenAddCustomer,
  onQuickOrder,
  onLogout,
  onViewLandingPage,
  onOpenSettings,
  orders = [],
  payments = [],
  activeTab = 'dashboard',
  isRestrictedPosOnly = false,
  roleLabel,
  onBackToDashboard,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Fullscreen state listener
  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
      setIsFullscreen(true);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
        setIsFullscreen(false);
      }
    }
  };

  const { language, setLanguage, t, tr, isRTL } = useLanguage();

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);
  const showGlobalSearch = !isRestrictedPosOnly && activeTab !== 'customers' && activeTab !== 'orders';
  const profileRef = useRef<HTMLDivElement>(null);

  // Focus mobile input when opened
  useEffect(() => {
    if (isSearchFocused) {
      setTimeout(() => {
        mobileSearchInputRef.current?.focus();
      }, 50);
    }
  }, [isSearchFocused]);

  // Global Ctrl + K listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        if (showGlobalSearch) {
          setIsSearchFocused(true);
          searchInputRef.current?.focus();
        }
      }
      if (e.key === 'Escape') {
        setIsSearchFocused(false);
        setProfileOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showGlobalSearch]);

  // Click outside listener for dropdowns
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (searchContainerRef.current && !searchContainerRef.current.contains(target)) {
        setIsSearchFocused(false);
      }
      if (profileRef.current && !profileRef.current.contains(target) && !target.closest('[data-profile-trigger]')) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredCustomers = searchQuery.trim()
    ? customers.filter((c) => matchCustomer(c, searchQuery))
    : [];

  const recentCustomers = customers.slice(0, 6);

  const renderSearchResultsList = () => (
    <div className="overflow-y-auto divide-y divide-slate-100 p-1.5 flex-1">
      {searchQuery.trim() ? (
        filteredCustomers.length > 0 ? (
          filteredCustomers.map((cust) => (
            <div
              key={cust.id}
              onClick={() => {
                onSelectCustomer(cust);
                setIsSearchFocused(false);
                setSearchQuery('');
              }}
              className="p-3 hover:bg-[#FAF9F5] rounded-xl cursor-pointer flex items-center justify-between transition-colors group"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1 pr-2">
                <div className="w-10 h-10 rounded-full bg-[#0B1F3A] text-[#E4B334] flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                  {cust.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-sm text-[#0B1F3A] truncate flex items-center gap-1.5">
                    <span className="truncate">{cust.name}</span>
                    {cust.tag && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#FDF9EE] text-[#B8860B] border border-[#C89214]/40 shrink-0">
                        {cust.tag}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 font-mono truncate mt-0.5">
                    {cust.mobile || tr('No mobile number', 'موبائل نمبر نہیں', 'Mobile number nahi')}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onQuickOrder(cust);
                    setIsSearchFocused(false);
                  }}
                  className="text-xs px-3 py-1.5 rounded-lg bg-[#0B1F3A] hover:bg-[#102B4F] text-white font-bold transition-colors shadow-2xs"
                >
                  {tr('+ Order', '+ نیا آرڈر', '+ Order')}
                </button>
              </div>
            </div>
          ))
        ) : (
          <div className="p-6 text-center">
            <p className="text-sm font-semibold text-slate-800">
              {tr(`No customer found for "${searchQuery}"`, `"${searchQuery}" کے نام سے کوئی کسٹمر نہیں ملا`, `"${searchQuery}" ke liye koi customer nahi mila`)}
            </p>
            <p className="text-xs text-slate-400 mt-1">
              {tr('Register this client directly with one click:', 'صرف ایک کلک سے نیا کسٹمر رجسٹر کریں:', 'Ek click se naya customer register karein:')}
            </p>
            <button
              type="button"
              onClick={() => {
                onOpenAddCustomer();
                setIsSearchFocused(false);
              }}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B1F3A] hover:bg-[#102B4F] text-white text-xs font-bold shadow-xs transition"
            >
              {tr(`+ Register "${searchQuery}" as New Client`, `+ "${searchQuery}" نیا کسٹمر رجسٹر کریں`, `+ "${searchQuery}" Naya Customer Register Karein`)}
            </button>
          </div>
        )
      ) : (
        /* Initial quick list when search input is clicked */
        <div>
          <div className="px-3 py-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            {tr('Recent Clients', 'حالیہ کسٹمرز', 'Haliya Customers')}
          </div>
          {recentCustomers.length > 0 ? (
            recentCustomers.map((cust) => (
              <div
                key={cust.id}
                onClick={() => {
                  onSelectCustomer(cust);
                  setIsSearchFocused(false);
                }}
                className="p-3 hover:bg-[#FAF9F5] rounded-xl cursor-pointer flex items-center justify-between transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1 pr-2">
                  <div className="w-9 h-9 rounded-full bg-[#0B1F3A] text-[#E4B334] flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                    {cust.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-sm text-[#0B1F3A] truncate">{cust.name}</p>
                    <p dir="ltr" className="text-xs text-slate-500 font-mono truncate mt-0.5">{cust.mobile || tr('No mobile number', 'موبائل نمبر نہیں', 'Mobile number nahi')}</p>
                  </div>
                </div>
                <span className="text-xs text-slate-500 font-medium shrink-0 bg-[#F6F5F0] px-2 py-0.5 rounded-md">
                  {cust.orderCount} {tr('orders', 'آرڈرز', 'orders')}
                </span>
              </div>
            ))
          ) : (
            <div className="p-6 text-center text-xs text-slate-400">
              {tr('Type a customer name or mobile number to search', 'تلاش کے لیے کسٹمر کا نام یا موبائل نمبر لکھیں', 'Talash ke liye customer ka naam ya mobile number likhein')}
            </div>
          )}

          <div className="pt-3 pb-1 px-1">
            <button
              type="button"
              onClick={() => {
                onOpenAddCustomer();
                setIsSearchFocused(false);
              }}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-[#F6F5F0] hover:bg-[#FDF9EE] hover:text-[#0B1F3A] border border-slate-200/80 text-[#0B1F3A] text-xs font-bold transition"
            >
              {tr('+ Add New Customer', '+ نیا کسٹمر شامل کریں', '+ Naya Customer Shamil Karein')}
            </button>
          </div>
        </div>
      )}
    </div>
  );

  const shopTitle = workshop.shopName?.trim() || 'Habib Fabrics';

  return (
    <>
    <header className="bg-[#0B1F3A] lg:bg-white/95 lg:backdrop-blur-md border-b border-[#17335A] lg:border-slate-200/80 sticky top-0 z-30 rounded-b-[24px] lg:rounded-none px-4 sm:px-6 lg:px-8 pt-3.5 pb-4 lg:py-3.5 font-sans shadow-md lg:shadow-none">
      <div className={`${activeTab === 'inventory' ? 'w-full' : 'max-w-7xl'} mx-auto flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 lg:gap-4`}>

        {/* Mobile Brand Header Row (Unified Navy Header: Monogram + Shop Name + Profile Button) */}
        <div className="flex lg:hidden items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {workshop.logoUrl ? (
              <img
                src={workshop.logoUrl}
                alt={shopTitle}
                className="w-10 h-10 rounded-xl object-cover border border-[#C89214]/70 shrink-0 shadow-xs"
              />
            ) : (
              <img
                src="/habib-fabrics-icon.svg"
                alt={shopTitle}
                className="w-10 h-10 rounded-xl object-cover border border-[#C89214]/70 shrink-0 shadow-xs"
                draggable={false}
              />
            )}
            <div className="min-w-0">
              <div className="font-bold text-base text-white leading-tight truncate tracking-tight">
                {shopTitle}
              </div>
              <div className="text-[10px] font-bold tracking-[0.16em] text-[#E4B334] uppercase mt-0.5 truncate">
                {tr('TAILORING SHOP', 'ٹیلرنگ شاپ', 'TAILORING SHOP')}
              </div>
            </div>
          </div>

          {/* Mobile Profile / Account Trigger */}
          <button
            type="button"
            data-profile-trigger="true"
            onClick={() => setProfileOpen(!profileOpen)}
            className="w-10 h-10 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            aria-label="Account & Settings"
          >
            <User className="w-4 h-4 text-[#E4B334]" />
          </button>
        </div>

        {/* Global Search (Mobile embedded dark pill / Desktop light bar) */}
        <div className="flex-1 lg:max-w-xl flex items-center gap-2.5 sm:gap-3">
          {activeTab === 'inventory' && onBackToDashboard && !isRestrictedPosOnly && (
            <button
              type="button"
              onClick={onBackToDashboard}
              className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs sm:text-sm font-bold border border-slate-200 shadow-2xs transition-all cursor-pointer shrink-0 group active:scale-98"
              title="Return to Main Tailoring Dashboard"
            >
              <ArrowLeft className="w-4 h-4 text-slate-600 group-hover:-translate-x-0.5 transition-transform shrink-0" />
              <span>{t('action.back', 'Back')}</span>
            </button>
          )}

          <div ref={searchContainerRef} className="flex-1 min-w-0 relative">
            {showGlobalSearch && <>
            <div className="relative flex items-center">
            <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-300 lg:text-slate-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setIsSearchFocused(true)}
              placeholder={t('header.searchPlaceholder', 'Search customers or orders')}
              className="w-full pl-10 pr-10 lg:pr-20 py-2.5 bg-[#162D4D] lg:bg-[#F7F6F2] hover:bg-[#1B355B] lg:hover:bg-slate-100/80 focus:bg-[#1B355B] lg:focus:bg-white border border-white/15 lg:border-slate-200/90 focus:border-[#C89214]/60 lg:focus:border-[#0B1F3A] rounded-xl text-xs sm:text-sm font-medium text-white lg:text-slate-900 placeholder:text-slate-300/75 lg:placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#C89214]/25 lg:focus:ring-[#0B1F3A]/15 transition-all font-sans cursor-pointer sm:cursor-text"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  searchInputRef.current?.focus();
                }}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-300 lg:text-slate-400 hover:text-white lg:hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <div className="absolute inset-y-0 right-0 pr-3 hidden lg:flex items-center pointer-events-none">
                <kbd className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-white border border-slate-200 text-slate-400 shadow-2xs">
                  Ctrl + K
                </kbd>
              </div>
            )}
          </div>

          {/* Desktop Dropdown */}
          {isSearchFocused && (
            <div dir={isRTL ? 'rtl' : 'ltr'} className="hidden sm:flex absolute left-0 right-0 top-full mt-2 bg-white rounded-2xl border border-slate-200/90 shadow-2xl z-50 overflow-hidden animate-in fade-in slide-in-from-top-1 duration-150 max-h-[420px] flex-col">
              <div className="px-3.5 py-2.5 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  {searchQuery.trim()
                    ? tr(`Matching Customers (${filteredCustomers.length})`, `ملتے جلتے کسٹمرز (${filteredCustomers.length})`, `Milte Julte Customers (${filteredCustomers.length})`)
                    : tr('Recent Clients / Quick Search', 'حالیہ کسٹمرز / فوری تلاش', 'Haliya Customers / Fauri Talash')}
                </span>
                <button
                  type="button"
                  onClick={() => setIsSearchFocused(false)}
                  className="p-1 rounded-lg hover:bg-slate-200/60 text-slate-400 hover:text-slate-700 transition"
                  title={t('action.close', 'Close (Esc)')}
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              {renderSearchResultsList()}
            </div>
          )}

          {/* Mobile Fullscreen Clean Search Modal */}
          {isSearchFocused && (
            <div dir={isRTL ? 'rtl' : 'ltr'} className="sm:hidden fixed inset-0 z-[150] bg-white flex flex-col animate-in fade-in duration-150">
              {/* Top Search Input Bar on Mobile */}
              <div className="p-3 bg-white border-b border-slate-200 flex items-center gap-2.5 shadow-xs">
                <button
                  type="button"
                  onClick={() => setIsSearchFocused(false)}
                  className="p-2 -ml-1 rounded-full text-slate-700 hover:bg-slate-100 transition shrink-0"
                  aria-label="Back"
                >
                  <ArrowLeft className="w-5 h-5 text-slate-800" />
                </button>
                <div className="flex-1 relative flex items-center">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                    <Search className="w-4 h-4" />
                  </div>
                  <input
                    ref={mobileSearchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t('cust.searchPlaceholder', 'Search name or mobile 03xx...')}
                    className="w-full pl-9 pr-9 py-2.5 bg-slate-100 rounded-xl text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0B1F3A] transition"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        mobileSearchInputRef.current?.focus();
                      }}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Status Header on Mobile */}
              <div className="px-4 py-2 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-600">
                  {searchQuery.trim()
                    ? tr(`Results (${filteredCustomers.length})`, `نتائج (${filteredCustomers.length})`, `Nataij (${filteredCustomers.length})`)
                    : tr('Recent Clients', 'حالیہ کسٹمرز', 'Haliya Customers')}
                </span>
                {searchQuery.trim() && (
                  <span className="text-[11px] text-slate-400 font-mono">
                    "{searchQuery}"
                  </span>
                )}
              </div>

              {/* Scrollable Results */}
              <div className="flex-1 overflow-y-auto">
                {renderSearchResultsList()}
              </div>
            </div>
          )}
          </>}
          </div>
        </div>

        {/* Right Section (Desktop): Fullscreen + User Profile (No Top Language Clutter) */}
        <div className="hidden lg:flex items-center gap-2.5" ref={profileRef}>
          {/* Fullscreen Toggle Button */}
          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-2 rounded-xl text-slate-500 hover:text-[#0B1F3A] hover:bg-slate-100 transition-colors cursor-pointer"
            title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
          >
            {isFullscreen ? <Minimize2 className="w-4.5 h-4.5" /> : <Maximize2 className="w-4.5 h-4.5" />}
          </button>

          {/* User & Workshop Profile Pill */}
          <div className="relative">
            <button
              id="user-profile-menu-btn"
              data-profile-trigger="true"
              onClick={() => setProfileOpen(!profileOpen)}
              className="flex items-center gap-3 px-2.5 py-1.5 rounded-xl hover:bg-slate-50 transition-all border border-transparent hover:border-slate-200 cursor-pointer"
            >
              {workshop.logoUrl ? (
                <img
                  src={workshop.logoUrl}
                  alt={shopTitle}
                  className="w-9 h-9 rounded-full object-cover border-2 border-[#C89214] shadow-xs"
                />
              ) : (
                <div className="w-9 h-9 rounded-full bg-[#0B1F3A] text-white flex items-center justify-center font-bold text-xs shadow-xs tracking-wider uppercase border border-[#C89214]/50">
                  {shopTitle.split(' ').map((w) => w[0]).join('').slice(0, 2)}
                </div>
              )}
              <div className="text-left">
                <div className="text-xs font-bold text-[#0B1F3A] leading-tight truncate max-w-[140px]">
                  {workshop.ownerName || shopTitle}
                </div>
                <div className="text-[10px] text-slate-500 font-semibold truncate max-w-[160px]">
                  {roleLabel || (isRestrictedPosOnly ? 'POS Cashier' : 'Owner')} • {shopTitle}
                </div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-0.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Shared Profile & Account Dropdown (Desktop + Mobile) */}
      {profileOpen && (
        <div
          ref={profileRef}
          className="fixed lg:absolute right-4 lg:right-8 top-16 lg:top-full lg:mt-2 w-64 bg-white rounded-2xl border border-slate-200 shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150"
        >
          <div className="p-3 border-b border-slate-100 flex items-center gap-3">
            {workshop.logoUrl ? (
              <img
                src={workshop.logoUrl}
                alt={shopTitle}
                className="w-10 h-10 rounded-xl object-cover border border-[#C89214]/40 shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-[#0B1F3A] text-[#E4B334] flex items-center justify-center font-bold text-sm shrink-0 border border-[#C89214]/50">
                HF
              </div>
            )}
            <div className="min-w-0">
              <p className="font-bold text-xs text-slate-900 truncate">{shopTitle}</p>
              <p className="text-[11px] text-slate-600 truncate">
                {workshop.ownerName} • <span className="font-semibold text-[#0B1F3A]">{roleLabel || (isRestrictedPosOnly ? 'Cashier' : 'Owner')}</span>
              </p>
            </div>
          </div>

          {/* Discreet Language Switcher inside Profile Menu */}
          <div className="px-2.5 py-2 border-b border-slate-100">
            <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">
              {tr('Language', 'زبان', 'Zuban')}
            </div>
            <div className="grid grid-cols-3 gap-1">
              {[
                { id: 'en' as Language, label: 'EN' },
                { id: 'roman' as Language, label: 'Roman' },
                { id: 'ur' as Language, label: 'اردو' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLanguage(opt.id)}
                  className={`py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                    language === opt.id || (opt.id === 'roman' && language === 'bilingual')
                      ? 'bg-[#0B1F3A] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="py-1">
            {!isRestrictedPosOnly && onOpenSettings && (
              <button
                onClick={() => {
                  setProfileOpen(false);
                  onOpenSettings();
                }}
                className="w-full px-3 py-2 text-left text-xs hover:bg-slate-50 rounded-lg flex items-center gap-2 font-semibold text-[#0B1F3A] cursor-pointer"
              >
                <User className="w-3.5 h-3.5 text-[#0B1F3A]" />
                <span>{t('header.viewProfile', 'Workshop & Profile Settings')}</span>
              </button>
            )}
          </div>

          {onLogout && (
            <div className="pt-1 border-t border-slate-100">
              <button
                onClick={() => {
                  setProfileOpen(false);
                  onLogout();
                }}
                className="w-full px-3 py-2 text-left text-xs text-red-600 hover:bg-red-50 rounded-lg flex items-center gap-2 font-medium cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5 text-red-500" />
                <span>{t('header.logout', 'Log Out')}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </header>
    </>
  );
};
