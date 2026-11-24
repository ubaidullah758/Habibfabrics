import React, { useState } from 'react';
import { 
  Users, 
  LayoutDashboard, 
  FileText, 
  CreditCard, 
  BarChart2, 
  Settings, 
  Ruler, 
  Menu, 
  X,
  MapPin,
  ShieldCheck,
  PackageSearch,
  Boxes,
  Home,
  LayoutGrid,
  ShoppingBag,
  Wallet,
  ChevronUp,
  ArrowLeft,
  Eye,
  EyeOff
} from 'lucide-react';
import { ActiveTab, WorkshopProfile } from '../types';
import { DarzzyLogo } from './DarzzyLogo';
import { DEFAULT_WORKSHOP } from '../data/workshopProfile';
import { useLanguage } from '../context/LanguageContext';

interface NavbarProps {
  activeTab: ActiveTab;
  workshop?: WorkshopProfile;
  onSelectTab: (tab: ActiveTab) => void;
  onOpenAddCustomer: () => void;
  customerCount: number;
  measurementCount?: number;
  isSuperAdmin?: boolean;
  isRestrictedPosOnly?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  workshop = DEFAULT_WORKSHOP,
  onSelectTab,
  customerCount,
  isSuperAdmin = false,
  isRestrictedPosOnly = false,
}) => {
  const [inventoryFocusMode, setInventoryFocusMode] = useState(true);
  const { t, isUrdu } = useLanguage();

  // Exact menu items for Dedicated Single-Shop Mode (Habib Fabrics & Tailoring Shop)
  const fullNavItems = [
    { id: 'dashboard' as ActiveTab, label: t('nav.dashboard', 'Dashboard'), icon: LayoutDashboard },
    { id: 'customers' as ActiveTab, label: t('nav.customers', 'Customers'), icon: Users },
    { id: 'orders' as ActiveTab, label: t('nav.orders', 'Orders'), icon: FileText },
    { id: 'track-order' as ActiveTab, label: t('nav.trackOrder', 'Track Order'), icon: PackageSearch },
    { id: 'measurements' as ActiveTab, label: t('nav.measurements', 'Measurements'), icon: Ruler },
    { id: 'payments' as ActiveTab, label: t('nav.payments', 'Payments'), icon: CreditCard },
    { id: 'reports' as ActiveTab, label: t('nav.reports', 'Reports'), icon: BarChart2 },
    { id: 'inventory' as ActiveTab, label: t('nav.inventory', 'Inventory & POS'), icon: Boxes },
    { id: 'settings' as ActiveTab, label: t('nav.settings', 'Settings'), icon: Settings },
  ];

  const isInventoryMode = activeTab === 'inventory' && inventoryFocusMode && !isRestrictedPosOnly;

  const navItems = isRestrictedPosOnly
    ? [{ id: 'inventory' as ActiveTab, label: 'Inventory & POS', icon: Boxes }]
    : isInventoryMode
      ? [
          { id: 'inventory' as ActiveTab, label: isUrdu ? 'انوینٹری و POS' : 'Inventory & POS', icon: Boxes },
          { id: 'settings' as ActiveTab, label: isUrdu ? 'ترتیبات' : 'Settings', icon: Settings },
        ]
      : fullNavItems;

  const handleNavClick = (tabId: ActiveTab) => {
    onSelectTab(tabId);
  };

  return (
    <>
      {/* DESKTOP SIDEBAR - HABIB FABRICS Navy & Gold Branding */}
      <aside className="hidden lg:flex flex-col w-64 bg-[#0B1F3A] text-white shrink-0 min-h-screen select-none justify-between border-r border-[#17335A] font-sans">
        <div>
          {/* Brand Header with official HF Monogram Logo */}
          <div className="px-5 pt-6 pb-5 border-b border-white/10">
            <DarzzyLogo size="md" variant="dark" showTagline={true} />
          </div>

          {/* Navigation Links */}
          <nav className="px-4 py-4 space-y-1.5">
            {/* If in Inventory mode, show a prominent Back to Dashboard button */}
            {activeTab === 'inventory' && (
              <button
                type="button"
                onClick={() => handleNavClick('dashboard')}
                className="w-full flex items-center gap-3 px-4 py-2.5 mb-2 rounded-xl text-xs font-extrabold bg-white/10 hover:bg-white/20 text-amber-200 transition-all border border-white/10 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 text-[#E4B334]" />
                <span>{isUrdu ? '← مین ڈیش بورڈ پر واپس' : '← Back to Dashboard'}</span>
              </button>
            )}

            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  id={`sidebar-nav-${item.id}`}
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center gap-3.5 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-[#C89214] text-[#071529] shadow-xs font-bold'
                      : 'text-white/80 hover:text-white hover:bg-white/10'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-[#071529]' : 'text-amber-200/80'
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}

            {/* If in Inventory, show Toggle for Focus Mode */}
            {activeTab === 'inventory' && !isRestrictedPosOnly && (
              <button
                type="button"
                onClick={() => setInventoryFocusMode(!inventoryFocusMode)}
                className="w-full flex items-center justify-between px-4 py-2 mt-4 rounded-xl text-xs text-white/70 hover:text-white hover:bg-white/5 transition border border-dashed border-white/15"
                title="Toggle focus mode or show all modules"
              >
                <span>{inventoryFocusMode ? (isUrdu ? 'تمام ماڈیولز دکھائیں' : 'Show All Modules') : (isUrdu ? 'صرف انوینٹری فوکس' : 'Focus Inventory')}</span>
                {inventoryFocusMode ? <Eye className="w-3.5 h-3.5 text-[#E4B334]" /> : <EyeOff className="w-3.5 h-3.5 text-[#E4B334]" />}
              </button>
            )}
          </nav>
        </div>

        {/* Bottom Sidebar - Habib Fabrics Footer */}
        <div className="p-5 pt-4 border-t border-white/10">
          <div className="mb-2.5">
            <p className="text-xs font-extrabold text-white tracking-wide">HABIB FABRICS</p>
            <p className="text-[11px] text-[#E4B334] font-semibold">Gents Specialist • Tailoring Shop</p>
          </div>
          <div className="text-[11px] text-slate-300/80 space-y-0.5 font-mono">
            <div>+92 341 0004 294</div>
            <div>+92 302 2000 685</div>
          </div>
        </div>
      </aside>

      {/* MOBILE TOP BAR */}
      <div className="lg:hidden sticky top-0 z-40 bg-[#0B1F3A] text-white border-b border-[#17335A] px-4 py-2.5 flex items-center justify-between font-sans shadow-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          <DarzzyLogo size="sm" variant="dark" showTagline={false} />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] px-2.5 py-0.5 rounded-full bg-[#C89214]/20 border border-[#C89214]/40 text-[#E4B334] font-bold">
            {customerCount} {isUrdu ? 'کسٹمرز' : 'Clients'}
          </span>
        </div>
      </div>

      {/* MOBILE BOTTOM HORIZONTAL SCROLLABLE NAVIGATION BAR */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] px-2 py-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] font-sans">
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-smooth touch-pan-x px-1 py-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`flex flex-col items-center justify-center shrink-0 min-w-[64px] max-w-[85px] py-1 px-2 rounded-xl transition-all select-none cursor-pointer ${
                  isActive
                    ? 'bg-[#EEF3F9] text-[#0B1F3A] font-bold shadow-xs ring-1 ring-[#C89214]/40'
                    : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
                }`}
              >
                <div className={`p-1 rounded-lg transition-transform ${isActive ? 'scale-110' : ''}`}>
                  <Icon className={`w-5 h-5 ${isActive ? 'text-[#0B1F3A] stroke-[2.4]' : 'text-slate-500 stroke-[1.8]'}`} />
                </div>
                <span className={`text-[10px] tracking-tight mt-0.5 truncate w-full text-center ${isActive ? 'font-bold text-[#0B1F3A]' : 'font-medium text-slate-500'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
};

