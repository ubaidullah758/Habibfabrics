import React, { useState } from 'react';
import { 
  Users, 
  LayoutDashboard, 
  FileText, 
  CreditCard, 
  BarChart2, 
  Settings, 
  Ruler, 
  BriefcaseBusiness,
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
  onSelectTab,
  customerCount,
}) => {
  const { t, tr } = useLanguage();

  // Exact menu items for Dedicated Single-Shop Mode (Habib Fabrics & Tailoring Shop)
  const navItems = [
    { id: 'dashboard' as ActiveTab, label: t('nav.dashboard', 'Dashboard'), icon: LayoutDashboard },
    { id: 'customers' as ActiveTab, label: t('nav.customers', 'Customers'), icon: Users },
    { id: 'orders' as ActiveTab, label: t('nav.orders', 'Orders'), icon: FileText },
    { id: 'track-order' as ActiveTab, label: t('nav.trackOrder', 'Track Order'), icon: PackageSearch },
    { id: 'measurements' as ActiveTab, label: t('nav.measurements', 'Measurements'), icon: Ruler },
    { id: 'payments' as ActiveTab, label: t('nav.payments', 'Payments'), icon: CreditCard },
    { id: 'reports' as ActiveTab, label: t('nav.reports', 'Reports'), icon: BarChart2 },
    { id: 'workers' as ActiveTab, label: tr('Workers Accounts', 'ورکرز اکاؤنٹس', 'Workers Accounts'), icon: BriefcaseBusiness },
  ];

  const handleNavClick = (tabId: ActiveTab) => {
    onSelectTab(tabId);
  };

  return (
    <>
      {/* DESKTOP SIDEBAR - HABIB FABRICS Navy & Gold Branding */}
      <aside className="hidden lg:flex flex-col w-64 bg-[#0B1F3A] text-white shrink-0 min-h-screen select-none justify-between border-r border-[#162D4D] font-sans">
        <div>
          {/* Brand Header with official HF Monogram Logo */}
          <div className="px-5 pt-6 pb-5 border-b border-white/10">
            <DarzzyLogo size="md" variant="dark" showTagline={true} />
          </div>

          {/* Navigation Links */}
          <nav className="px-3.5 py-5 space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  id={`sidebar-nav-${item.id}`}
                  onClick={() => handleNavClick(item.id)}
                  className={`w-full flex items-center gap-3.5 px-4 py-2.5 rounded-xl text-sm transition-all cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-[#E4B334] to-[#C89214] text-[#0B1F3A] shadow-[0_4px_14px_rgba(200,146,20,0.28)] font-bold'
                      : 'text-slate-200/85 hover:text-white hover:bg-white/10 font-semibold'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-[#0B1F3A] stroke-[2.3]' : 'text-[#E4B334]/85 stroke-[1.9]'
                    }`}
                  />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Sidebar - Habib Fabrics Footer */}
        <div className="m-3.5 p-4 rounded-2xl bg-white/5 border border-white/10">
          <div className="mb-2">
            <p className="text-xs font-extrabold text-white tracking-wider">HABIB FABRICS</p>
            <p className="text-[11px] text-[#E4B334] font-semibold mt-0.5">Gents Specialist • Tailoring Shop</p>
          </div>
          <div className="text-[11px] text-slate-300/85 space-y-0.5 font-mono">
            <div>+92 341 0004 294</div>
            <div>+92 302 2000 685</div>
          </div>
        </div>
      </aside>

      {/* MOBILE BOTTOM NAVIGATION BAR */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-200/80 shadow-[0_-6px_24px_rgba(11,31,58,0.06)] px-2 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] font-sans">
        <div className="flex items-center justify-between gap-1 overflow-x-auto no-scrollbar scroll-smooth touch-pan-x px-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`flex flex-col items-center justify-center shrink-0 min-w-[64px] flex-1 py-1 px-1.5 rounded-xl transition-all select-none cursor-pointer ${
                  isActive
                    ? 'text-[#0B1F3A]'
                    : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                <div className={`px-3 py-1 rounded-xl transition-all ${isActive ? 'bg-[#FDF3DC] text-[#B8860B] shadow-2xs' : ''}`}>
                  <Icon className={`w-5 h-5 ${isActive ? 'text-[#0B1F3A] stroke-[2.2]' : 'text-slate-400 stroke-[1.8]'}`} />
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

