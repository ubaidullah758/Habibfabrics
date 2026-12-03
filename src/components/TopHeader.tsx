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
  const [langOpen, setLangOpen] = useState(false);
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
  const langRef = useRef<HTMLDivElement>(null);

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
        setLangOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showGlobalSearch]);

  // Click outside listener for dropdowns
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setIsSearchFocused(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangOpen(false);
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
              className="p-3 hover:bg-emerald-50/60 rounded-xl cursor-pointer flex items-center justify-between transition-colors group"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1 pr-2">
                <div className="w-10 h-10 rounded-full bg-[#075B3A] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                  {cust.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-sm text-slate-900 truncate flex items-center gap-1.5">
                    <span className="truncate">{cust.name}</span>
                    {cust.tag && (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60 shrink-0">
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
                  className="text-xs px-3 py-1.5 rounded-lg bg-[#EAF7EE] hover:bg-emerald-200 text-[#075B3A] font-bold transition-colors shadow-2xs"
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
              className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#075B3A] hover:bg-[#064E31] text-white text-xs font-bold shadow-xs transition"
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
                className="p-3 hover:bg-slate-50 rounded-xl cursor-pointer flex items-center justify-between transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1 pr-2">
                  <div className="w-9 h-9 rounded-full bg-[#075B3A] text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-2xs">
                    {cust.name.split(' ').map((n) => n[0]).join('').slice(0, 2).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-sm text-slate-900 truncate">{cust.name}</p>
                    <p dir="ltr" className="text-xs text-slate-500 font-mono truncate mt-0.5">{cust.mobile || tr('No mobile number', 'موبائل نمبر نہیں', 'Mobile number nahi')}</p>
                  </div>
                </div>
                <span className="text-xs text-slate-400 font-medium shrink-0 bg-slate-100 px-2 py-0.5 rounded-md">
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
              className="w-full flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl bg-slate-100 hover:bg-[#EAF7EE] hover:text-[#075B3A] text-slate-700 text-xs font-bold transition"
            >
              {tr('+ Add New Customer', '+ نیا کسٹمر شامل کریں', '+ Naya Customer Shamil Karein')}
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <header className="bg-white border-b border-slate-200/80 lg:sticky lg:top-0 z-30 px-3 sm:px-6 lg:px-8 py-2.5 sm:py-3.5 font-sans">
      <div className={`${activeTab === 'inventory' ? 'w-full' : 'max-w-7xl'} mx-auto flex items-center justify-between gap-2.5 sm:gap-4`}>
        {/* Left Side: Back button (when in Inventory) + Global Search */}
        <div className="flex-1 max-w-xl flex items-center gap-2.5 sm:gap-3">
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

          {/* Global Search with Clean Anchored Dropdown & Backdrop */}
          <div ref={searchContainerRef} className="flex-1 min-w-0 relative">
            {showGlobalSearch && <>
            <div className="relative flex items-center">
            <div className="absolute inset-y-0 left-0 pl-3 sm:pl-3.5 flex items-center pointer-events-none text-slate-400">
              <Search className="w-4 h-4" />
            </div>
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setIsSearchFocused(true)}
              placeholder={t('header.searchPlaceholder', 'Search customers by name or mobile...')}
              className="w-full pl-9 sm:pl-10 pr-12 sm:pr-20 py-2 sm:py-2.5 bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 focus:border-[#0B1F3A] rounded-xl text-xs sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#0B1F3A]/20 transition-all font-sans cursor-pointer sm:cursor-text"
            />
            {searchQuery ? (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  searchInputRef.current?.focus();
                }}
                className="absolute inset-y-0 right-0 pr-2.5 sm:pr-3 flex items-center text-slate-400 hover:text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            ) : (
              <div className="absolute inset-y-0 right-0 pr-3 hidden sm:flex items-center pointer-events-none">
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
                    className="w-full pl-9 pr-9 py-2.5 bg-slate-100 rounded-xl text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#075B3A] transition"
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

        {/* Right Section: Language + Fullscreen + User Profile */}
        <div className="flex items-center gap-2 sm:gap-3">
          {/* Quick Language Switcher Dropdown */}
          <div className="relative" ref={langRef}>
            <button
              type="button"
              onClick={() => setLangOpen(!langOpen)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-bold transition shadow-2xs ${
                language === 'ur'
                  ? 'bg-emerald-50 border-emerald-300 text-[#075B3A]'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
              title="Change Language / زبان تبدیل کریں"
            >
              <Languages className="w-3.5 h-3.5 text-[#075B3A]" />
              <span className="font-semibold">{language === 'ur' ? 'اردو' : language === 'roman' || language === 'bilingual' ? 'Roman' : 'EN'}</span>
              <ChevronDown className="w-3 h-3 text-slate-400" />
            </button>

            {langOpen && (
              <div className="absolute right-0 top-full mt-2 w-52 bg-white rounded-2xl border border-slate-200 shadow-2xl p-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="px-2.5 py-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                  Select Language / زبان
                </div>
                <div className="py-1 space-y-0.5">
                  {[
                    { id: 'en' as Language, label: 'English', sub: 'Standard (EN)' },
                    { id: 'roman' as Language, label: 'Roman Urdu', sub: 'Gahak, Silai, Khata' },
                    { id: 'ur' as Language, label: 'اردو', sub: 'مکمل اردو انٹرفیس' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setLanguage(item.id);
                        setLangOpen(false);
                      }}
                      className={`w-full px-2.5 py-2 text-left rounded-xl flex items-center justify-between text-xs transition ${
                        language === item.id || (item.id === 'roman' && language === 'bilingual')
                          ? 'bg-[#EAF7EE] text-[#075B3A] font-bold'
                          : 'text-slate-700 hover:bg-slate-50 font-medium'
                      }`}
                    >
                      <div>
                        <div className={item.id === 'ur' ? 'font-urdu font-bold text-sm leading-normal' : 'font-bold'}>{item.label}</div>
                        <div className={`text-[10px] text-slate-400 ${item.id === 'ur' ? 'font-urdu text-[11px]' : ''}`}>{item.sub}</div>
                      </div>
                      {(language === item.id || (item.id === 'roman' && language === 'bilingual')) && <Check className="w-3.5 h-3.5 text-[#075B3A] shrink-0" />}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Fullscreen Toggle Button */}
          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
          >
            {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
          </button>

          {/* User & Workshop Profile Pill */}
          <div className="relative" ref={profileRef}>
            <button
              id="user-profile-menu-btn"
              onClick={() => setProfileOpen(!profileOpen)}
              className="flex items-center gap-3 p-1.5 sm:px-2 sm:py-1 rounded-xl hover:bg-slate-100 transition-all border border-transparent hover:border-slate-200"
            >
              {/* Avatar: Workshop Logo or Owner initials */}
              {workshop.logoUrl ? (
                <img
                  src={workshop.logoUrl}
                  alt={workshop.shopName}
                  className="w-9 h-9 rounded-full object-cover border-2 border-[#C89214] shadow-xs"
                />
              ) : (
                <div className="w-9 h-9 rounded-full bg-[#0B1F3A] text-white flex items-center justify-center font-bold text-xs shadow-xs tracking-wider uppercase border border-[#C89214]/50">
                  {workshop.shopName
                    ? workshop.shopName.split(' ').map((w) => w[0]).join('').slice(0, 2)
                    : 'HF'}
                </div>
              )}
              <div className="hidden sm:block text-left">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-bold text-slate-900 leading-tight truncate max-w-[140px]">
                    {workshop.ownerName || workshop.shopName}
                  </span>
                </div>
                <div className="text-[10px] text-[#0B1F3A] font-semibold truncate max-w-[140px]">
                  {roleLabel || (isRestrictedPosOnly ? 'POS Cashier' : 'CEO • Habib Fabrics')}
                </div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-0.5" />
            </button>

            {/* Profile Dropdown */}
            {profileOpen && (
              <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-2xl border border-slate-200 shadow-2xl p-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="p-3 border-b border-slate-100 flex items-center gap-3">
                  {workshop.logoUrl ? (
                    <img
                      src={workshop.logoUrl}
                      alt={workshop.shopName}
                      className="w-10 h-10 rounded-xl object-cover border border-[#C89214]/40 shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-[#0B1F3A] text-white flex items-center justify-center font-bold text-sm shrink-0">
                      HF
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="font-bold text-xs text-slate-900 truncate">{workshop.shopName}</p>
                    <p className="text-[11px] text-slate-600 truncate">
                      {workshop.ownerName} • <span className="font-semibold text-[#0B1F3A]">{roleLabel || (isRestrictedPosOnly ? 'Cashier' : 'CEO')}</span>
                    </p>
                    <p className="text-[10px] text-[#A6770C] font-bold mt-0.5">Gents Specialist</p>
                  </div>
                </div>
                <div className="py-1">
                  {!isRestrictedPosOnly && onOpenSettings && (
                    <button 
                      onClick={() => {
                        setProfileOpen(false);
                        onOpenSettings();
                      }}
                      className="w-full px-3 py-2 text-left text-xs hover:bg-slate-50 rounded-lg flex items-center gap-2 font-semibold text-[#0B1F3A]"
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
                      className="w-full px-3 py-2 text-left text-xs text-red-600 hover:bg-red-50 rounded-lg flex items-center gap-2 font-medium"
                    >
                      <LogOut className="w-3.5 h-3.5 text-red-500" />
                      <span>{t('header.logout', 'Log Out')}</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
