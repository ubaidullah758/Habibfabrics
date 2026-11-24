import React from 'react';
import { 
  ShoppingBag, 
  CreditCard, 
  BarChart3, 
  Settings, 
  CheckCircle2, 
  Clock, 
  Users,
  Package
} from 'lucide-react';
import { ActiveTab } from '../types';

interface NextPhaseViewProps {
  tab: ActiveTab;
  onNavigateToCustomers: () => void;
  onNavigateToDashboard: () => void;
}

export const NextPhaseView: React.FC<NextPhaseViewProps> = ({
  tab,
  onNavigateToCustomers,
  onNavigateToDashboard,
}) => {
  const metaMap: Record<string, { title: string; icon: any; description: string; nextStepNote: string }> = {
    orders: {
      title: 'Orders Management',
      icon: ShoppingBag,
      description: 'Order tracking, garment stages, fitting schedules, and production pipeline.',
      nextStepNote: 'The Customer Management and Measurements modules are fully configured with quick order triggers and saved specs ready for this module.',
    },
    payments: {
      title: 'Payments & Billing',
      icon: CreditCard,
      description: 'Invoicing, advance deposits, receipt generation, and balance settlements.',
      nextStepNote: 'Will integrate seamlessly with primary customer mobile numbers and order IDs.',
    },
    reports: {
      title: 'Business Reports & Analytics',
      icon: BarChart3,
      description: 'Monthly workshop revenue, top tailor clients, repeat order ratios, and sales forecasts.',
      nextStepNote: 'Will draw real-time metrics from customer histories and order volumes.',
    },
    inventory: {
      title: 'Fabric & Materials Inventory',
      icon: Package,
      description: 'Rolls of fabric, buttons, zippers, thread stock, and material consumption tracking.',
      nextStepNote: 'Ready to connect client garment orders with active stock meters.',
    },
    settings: {
      title: 'Workshop Settings',
      icon: Settings,
      description: 'Tailoring price lists, SMS/WhatsApp notifications, staff accounts, and shop preferences.',
      nextStepNote: 'Configurable defaults for customer registration and order numbering.',
    },
    dashboard: {
      title: 'Dashboard',
      icon: Users,
      description: '',
      nextStepNote: '',
    },
    customers: {
      title: 'Customers',
      icon: Users,
      description: '',
      nextStepNote: '',
    },
  };

  const currentMeta = metaMap[tab] || metaMap.orders;
  const Icon = currentMeta.icon;

  return (
    <div className="max-w-2xl mx-auto py-12 px-4 text-center space-y-6 animate-in fade-in duration-200">
      <div className="w-16 h-16 rounded-2xl bg-white border border-slate-200 shadow-sm mx-auto flex items-center justify-center text-[#075B3A]">
        <Icon className="w-8 h-8 text-[#075B3A]" />
      </div>

      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#075B3A]/10 text-[#075B3A] text-xs font-semibold border border-[#075B3A]/20">
          <Clock className="w-3.5 h-3.5 text-[#075B3A]" />
          <span>Scheduled for Upcoming Step</span>
        </div>
        <h1 className="text-xl sm:text-xl font-bold text-[#172033] font-sans">
          {currentMeta.title}
        </h1>
        <p className="text-slate-500 text-sm sm:text-base max-w-lg mx-auto">
          {currentMeta.description}
        </p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 text-left shadow-xs space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#075B3A]">
          <CheckCircle2 className="w-4 h-4 text-[#075B3A]" />
          <span>Tailoring Module Foundation Status</span>
        </div>
        <p className="text-sm text-slate-700 leading-relaxed">
          {currentMeta.nextStepNote}
        </p>
        <div className="flex items-center gap-2 text-xs text-slate-500 pt-1">
          <Clock className="w-3.5 h-3.5" />
          <span>Customer & Measurements Foundation Active and Ready</span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <button
          onClick={onNavigateToCustomers}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#075B3A] hover:bg-[#0B7A4B] text-white font-semibold text-sm shadow-xs transition-colors"
        >
          <Users className="w-4 h-4 text-amber-300" />
          <span>Go to Customers Directory</span>
        </button>
        <button
          onClick={onNavigateToDashboard}
          className="px-5 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-sm transition-colors"
        >
          View Dashboard
        </button>
      </div>
    </div>
  );
};

