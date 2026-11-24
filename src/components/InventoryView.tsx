import React, { useState, useEffect } from 'react';
import { 
  Package, 
  Plus, 
  Search, 
  Filter, 
  AlertTriangle, 
  ArrowDownRight, 
  ArrowUpRight, 
  ShoppingBag, 
  TrendingUp, 
  Edit3, 
  Trash2, 
  DollarSign, 
  Layers, 
  Phone, 
  MessageCircle, 
  History, 
  CheckCircle, 
  FileText, 
  Boxes, 
  Scissors, 
  Store, 
  Calendar, 
  Settings, 
  PieChart, 
  Printer, 
  Minus, 
  ArrowRight, 
  Info,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  BarChart3,
  Wallet,
  Home,
  RotateCcw,
  KeyRound,
  Lock,
  Unlock,
  UserCheck,
  Receipt,
  X,
  Eye,
  ExternalLink,
  ArrowLeft,
  Maximize2,
  Minimize2
} from 'lucide-react';
import { 
  InventoryItem, 
  InventoryLog, 
  InventoryCategory, 
  InventoryLogType, 
  POSSaleRecord, 
  Customer, 
  WorkshopProfile, 
  StaffMember, 
  ExpenseRecord 
} from '../types';
import { InventoryItemModal } from './InventoryItemModal';
import { StockAdjustmentModal } from './StockAdjustmentModal';
import { POSCounterModal } from './POSCounterModal';
import { InventorySettingsModal } from './InventorySettingsModal';
import { POSThermalSlipModal } from './POSThermalSlipModal';
import { openWhatsAppLink } from '../utils/whatsapp';
import { useLanguage } from '../context/LanguageContext';

interface InventoryViewProps {
  inventory: InventoryItem[];
  logs: InventoryLog[];
  posSales: POSSaleRecord[];
  customers: Customer[];
  workshop: WorkshopProfile;
  categories: string[];
  units: string[];
  staff?: StaffMember[];
  onSaveCategories: (categories: string[]) => void;
  onSaveUnits: (units: string[]) => void;
  onSaveItem: (item: Partial<InventoryItem>) => void;
  onDeleteItem: (itemId: string) => void;
  onAdjustStock: (
    itemId: string,
    type: InventoryLogType,
    quantityChange: number,
    unitPrice?: number,
    reason?: string
  ) => void;
  onCompletePOSSale: (sale: POSSaleRecord) => void;
  canManageItems?: boolean;
  canCreateUsers?: boolean;
  isCashier?: boolean;
  isOwnerOrAdmin?: boolean;
  onAddStaff?: (staff: Omit<StaffMember, 'id' | 'businessId'>) => Promise<void>;
  onUpdateStaff?: (id: string, changes: Partial<StaffMember>) => Promise<void>;
  onDeleteStaff?: (id: string) => Promise<void>;
  onSwitchUserSession?: (staff: StaffMember) => void;
  expenses?: ExpenseRecord[];
  onOpenExpenses?: () => void;
  onOpenPreviousRecords?: () => void;
  onBackToDashboard?: () => void;
}

type InventorySubTab = 'items' | 'low-stock' | 'valuation-hub' | 'logs' | 'pos-sales' | 'expenses';

export const InventoryView: React.FC<InventoryViewProps> = ({
  inventory,
  logs,
  posSales,
  customers,
  workshop,
  categories,
  units,
  staff = [],
  canManageItems = true,
  canCreateUsers = true,
  isCashier = false,
  isOwnerOrAdmin = true,
  expenses = [],
  onOpenExpenses,
  onOpenPreviousRecords,
  onBackToDashboard,
  onSaveCategories,
  onSaveUnits,
  onSaveItem,
  onDeleteItem,
  onAdjustStock,
  onCompletePOSSale,
  onAddStaff,
  onUpdateStaff,
  onDeleteStaff,
  onSwitchUserSession,
}) => {
  const { t, isUrdu } = useLanguage();
  const [activeTab, setActiveTab] = useState<InventorySubTab>('items');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [showValuationBanner, setShowValuationBanner] = useState(true);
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
  
  // Modals state
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<InventoryItem | null>(null);
  const [isAdjustmentModalOpen, setIsAdjustmentModalOpen] = useState(false);
  const [adjustmentTargetItem, setAdjustmentTargetItem] = useState<InventoryItem | null>(null);

  const [isPOSModalOpen, setIsPOSModalOpen] = useState(() => {
    try {
      return localStorage.getItem('darzzy_pos_modal_open') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem('darzzy_pos_modal_open', isPOSModalOpen ? 'true' : 'false');
    } catch {}
  }, [isPOSModalOpen]);

  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [isPinModalOpen, setIsPinModalOpen] = useState(false);
  const [isTerminalLocked, setIsTerminalLocked] = useState(false);

  // Drill-down Detail Modals State for Stat Cards
  const [isSalesDetailOpen, setIsSalesDetailOpen] = useState(false);
  const [isCatalogDetailOpen, setIsCatalogDetailOpen] = useState(false);
  const [isCriticalAlertsOpen, setIsCriticalAlertsOpen] = useState(false);
  const [activeCounterStaff, setActiveCounterStaff] = useState<StaffMember | null>(() => {
    try {
      const saved = localStorage.getItem('darzzy_active_session_v4');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.activeStaff) return parsed.activeStaff;
      }
    } catch {}
    return null;
  });

  useEffect(() => {
    try {
      const saved = localStorage.getItem('darzzy_active_session_v4');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.currentStaffId && staff.length > 0) {
          const matched = staff.find(s => s.id === parsed.currentStaffId);
          if (matched) {
            setActiveCounterStaff(matched);
            return;
          }
        }
        if (parsed.activeStaffName && staff.length > 0) {
          const matched = staff.find(s => s.name.toLowerCase() === parsed.activeStaffName.toLowerCase());
          if (matched) {
            setActiveCounterStaff(matched);
            return;
          }
        }
        if (parsed.activeStaff) {
          setActiveCounterStaff(parsed.activeStaff);
        }
      }
    } catch {}
  }, [staff]);

  // Thermal Slip Modal State for reprint
  const [selectedSlipSale, setSelectedSlipSale] = useState<POSSaleRecord | null>(null);

  // Home Button Handler: Resets all filters, search and tabs
  const handleInventoryHomeReset = () => {
    setActiveTab('items');
    setSearchQuery('');
    setSelectedCategory('All');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Calculate Realized Total Sales & Net Profit from POS Sales
  const totalSalesAmount = posSales.reduce((sum, sale) => sum + Number(sale.totalAmount || 0), 0);
  
  const totalProfitRealized = posSales.reduce((sum, sale) => {
    const saleCost = sale.items.reduce((itemSum, i) => itemSum + ((Number(i.item.costPrice) || 0) * (Number(i.quantity) || 0)), 0);
    const saleProfit = Math.max(0, Number(sale.totalAmount || 0) - saleCost);
    return sum + saleProfit;
  }, 0);

  // Stock Quantities & Total Cost & Retail Valuation
  const lowStockItems = inventory.filter((item) => Number(item.quantity || 0) <= Number(item.minStockAlert || 0));
  const totalStockUnits = inventory.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  const totalCostInvestment = inventory.reduce((sum, item) => sum + (Number(item.quantity || 0) * Number(item.costPrice || 0)), 0);
  const totalRetailPotential = inventory.reduce((sum, item) => sum + (Number(item.quantity || 0) * Number(item.sellingPrice || 0)), 0);
  const potentialMargin = Math.max(0, totalRetailPotential - totalCostInvestment);
  const marginPercent = totalRetailPotential > 0 ? ((potentialMargin / totalRetailPotential) * 100).toFixed(1) : '0';

  // Filtered Items for Display Table
  const filteredItems = inventory.filter((item) => {
    const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
    const q = searchQuery.toLowerCase().trim();
    const matchesSearch = 
      item.name.toLowerCase().includes(q) ||
      (item.code && item.code.toLowerCase().includes(q)) ||
      (item.brand && item.brand.toLowerCase().includes(q)) ||
      (item.color && item.color.toLowerCase().includes(q)) ||
      (item.supplierName && item.supplierName.toLowerCase().includes(q));
    return matchesCat && matchesSearch;
  });

  const displayList = activeTab === 'low-stock' ? lowStockItems : filteredItems;

  const handleSendSupplierRestockWhatsApp = () => {
    if (lowStockItems.length === 0) return;
    const shopName = workshop.shopName || 'DARZZY Studio';
    
    const itemsList = lowStockItems.map((item, idx) => 
      `${idx + 1}. *${item.name}* (Code: ${item.code || '—'})\n` +
      `   • Current Stock: ${item.quantity} ${item.unit} (Need Restock)\n` +
      `   • Supplier: ${item.supplierName || 'Market Wholesaler'}`
    ).join('\n\n');

    const message = 
      `*Assalam-o-Alaikum!* 📦\n\n` +
      `*${shopName}* restock order request:\n\n` +
      `*REQUIRED STOCK LIST:*\n\n` +
      `${itemsList}\n\n` +
      `Please confirm stock availability and pricing.\n\n` +
      `Thank you!\n*${shopName}*\n` +
      `${workshop.mobile || workshop.phone ? `Mobile: ${workshop.mobile || workshop.phone}\n` : ''}` +
      `_Powered by DARZZY_`;

    openWhatsAppLink('', message);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-200 font-sans select-none text-slate-800">
      
      {/* 1. TOP HEADER & WELCOME CARD - Fully Mobile-Responsive */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 bg-white p-3.5 sm:p-4 rounded-2xl border border-slate-200/80 shadow-2xs">
        
        {/* Left: Icon + Title */}
        <div 
          onClick={handleInventoryHomeReset}
          className="flex items-center gap-3 cursor-pointer group min-w-0"
          title="Click to reset filters and go to Inventory Home"
        >
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-[#073B28] text-white flex items-center justify-center font-bold text-base shadow-xs shrink-0 uppercase tracking-wider group-hover:bg-[#075B3A] transition">
            <Package className="w-5 h-5 text-emerald-300" />
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2 font-sans flex-wrap">
              <span>{t('inventory.title', 'Inventory & POS')}</span>
              <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#EAF5EF] border border-[#A7E2BE] text-[#075B3A] font-bold">
                {inventory.length} {isUrdu ? 'آئٹمز' : 'Items'}
              </span>
            </h1>
            <p className="text-[11px] sm:text-xs text-slate-500 mt-0.5 truncate">
              {t('inventory.subtitle', 'Retail fabric, ready-made clothing, and daily sales counter.')}
            </p>
          </div>
        </div>

        {/* Right Action Group - responsive flex */}
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto shrink-0 justify-start sm:justify-end">
          <button
            type="button"
            onClick={toggleFullscreen}
            className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold shadow-2xs transition cursor-pointer flex items-center justify-center"
            title={isFullscreen ? 'Exit Fullscreen' : 'Toggle Fullscreen'}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={() => setIsPOSModalOpen(true)}
            className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#075B3A] hover:bg-[#064E31] text-white text-xs sm:text-sm font-bold shadow-xs transition cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4 text-amber-300 shrink-0" />
            <span>{t('inventory.posSale', 'Open POS')}</span>
          </button>

          {canManageItems && (
            <button
              type="button"
              onClick={() => {
                setEditingItem(null);
                setIsItemModalOpen(true);
              }}
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs sm:text-sm font-bold shadow-xs transition cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>{t('inventory.addItem', 'Add Item')}</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setIsSettingsModalOpen(true)}
            className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-bold shadow-2xs transition cursor-pointer"
            title="Configure categories, units & print slip"
          >
            <Settings className="w-3.5 h-3.5 text-slate-600 shrink-0" />
            <span>{t('settings.title', 'Settings')}</span>
          </button>
        </div>
      </div>

      {/* 2. VALUATION & OPERATING CAPITAL BANNER */}
      {showValuationBanner && activeTab !== 'valuation-hub' && (
        <div className="rounded-2xl border border-emerald-200 bg-[#EAF7EE] p-3.5 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-3.5 sm:gap-4">
          <div className="grid grid-cols-3 gap-2 sm:gap-6 flex-1 text-left">
            <div className="bg-white/60 sm:bg-transparent p-2 sm:p-0 rounded-xl border border-emerald-100/80 sm:border-0">
              <p className="text-[9px] sm:text-[10px] uppercase tracking-wider font-bold text-[#075B3A] truncate">Total Cost</p>
              <p className="mt-0.5 sm:mt-1 text-xs sm:text-lg lg:text-xl font-bold text-slate-900 font-sans truncate">
                Rs. {Math.round(totalCostInvestment).toLocaleString()}
              </p>
            </div>
            <div className="bg-white/60 sm:bg-transparent p-2 sm:p-0 rounded-xl border border-emerald-100/80 sm:border-0">
              <p className="text-[9px] sm:text-[10px] uppercase tracking-wider font-bold text-[#075B3A] truncate">Retail Worth</p>
              <p className="mt-0.5 sm:mt-1 text-xs sm:text-lg lg:text-xl font-bold text-slate-900 font-sans truncate">
                Rs. {Math.round(totalRetailPotential).toLocaleString()}
              </p>
            </div>
            <div className="bg-white/60 sm:bg-transparent p-2 sm:p-0 rounded-xl border border-emerald-100/80 sm:border-0">
              <p className="text-[9px] sm:text-[10px] uppercase tracking-wider font-bold text-[#075B3A] truncate">Gross Margin</p>
              <p className="mt-0.5 sm:mt-1 text-xs sm:text-lg lg:text-xl font-bold text-[#075B3A] font-sans truncate">
                Rs. {Math.round(potentialMargin).toLocaleString()}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('valuation-hub')}
              className="inline-flex items-center justify-center rounded-xl bg-[#075B3A] text-white px-3.5 py-2 sm:py-2.5 text-xs sm:text-sm font-bold hover:bg-[#064E31] transition cursor-pointer shadow-xs whitespace-nowrap"
            >
              <span>View Valuation Report</span>
              <ArrowRight className="w-4 h-4 ml-1.5" />
            </button>

            <div className="grid grid-cols-2 sm:flex sm:flex-col gap-1.5 min-w-[155px]">
              {onOpenExpenses && (
                <button
                  type="button"
                  onClick={onOpenExpenses}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-rose-200 text-rose-700 hover:bg-rose-50 text-xs font-bold shadow-2xs transition cursor-pointer truncate"
                  title="Record & Manage Shop Expenses"
                >
                  <Receipt className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                  <span className="truncate">Expenses ({expenses.length})</span>
                </button>
              )}
              {onOpenPreviousRecords && (
                <button
                  type="button"
                  onClick={onOpenPreviousRecords}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-emerald-300 text-[#075B3A] hover:bg-emerald-50 text-xs font-bold shadow-2xs transition cursor-pointer truncate"
                  title="View 3-Month Performance & Audit"
                >
                  <Calendar className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                  <span className="truncate">3-Month Records</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 3. 4 STAT CARDS (2x2 Grid on mobile, 4-col on desktop) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        
        {/* Card 1: Total Sales */}
        <div 
          onClick={() => setIsSalesDetailOpen(true)}
          className="bg-white rounded-2xl p-3.5 sm:p-5 border border-slate-200/80 shadow-2xs hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-2 sm:mb-3">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl bg-[#E8F8EE] text-[#10B981] flex items-center justify-center shrink-0">
                <DollarSign className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <span className="text-[11px] sm:text-xs font-bold text-slate-800 truncate">Total Sales</span>
            </div>
            <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 group-hover:text-slate-700 transition-colors shrink-0" />
          </div>
          <div className="text-base sm:text-2xl lg:text-3xl font-bold text-slate-900 font-sans tracking-tight truncate">
            Rs. {Math.round(totalSalesAmount).toLocaleString()}
          </div>
        </div>

        {/* Card 2: In-Stock Catalog */}
        <div 
          onClick={() => setIsCatalogDetailOpen(true)}
          className="bg-white rounded-2xl p-3.5 sm:p-5 border border-slate-200/80 shadow-2xs hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-2 sm:mb-3">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl bg-[#EBF5FF] text-[#2563EB] flex items-center justify-center shrink-0">
                <Package className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <span className="text-[11px] sm:text-xs font-bold text-slate-800 truncate">In-Stock Catalog</span>
            </div>
            <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 group-hover:text-slate-700 transition-colors shrink-0" />
          </div>
          <div className="text-base sm:text-2xl lg:text-3xl font-bold text-slate-900 font-sans tracking-tight truncate">
            {inventory.length}
          </div>
        </div>

        {/* Card 3: Critical Alerts */}
        <div 
          onClick={() => setIsCriticalAlertsOpen(true)}
          className="bg-white rounded-2xl p-3.5 sm:p-5 border border-slate-200/80 shadow-2xs hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-2 sm:mb-3">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className={`w-8 h-8 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0 ${
                lowStockItems.length > 0 ? 'bg-[#FFF4ED] text-[#EA580C]' : 'bg-[#E8F8EE] text-[#10B981]'
              }`}>
                <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <span className="text-[11px] sm:text-xs font-bold text-slate-800 truncate">Critical Alerts</span>
            </div>
            <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 group-hover:text-slate-700 transition-colors shrink-0" />
          </div>
          <div className="text-base sm:text-2xl lg:text-3xl font-bold text-slate-900 font-sans tracking-tight truncate">
            {lowStockItems.length}
          </div>
        </div>

        {/* Card 4: Stock Assets */}
        <div 
          onClick={() => setActiveTab('valuation-hub')}
          className="bg-white rounded-2xl p-3.5 sm:p-5 border border-slate-200/80 shadow-2xs hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-2 sm:mb-3">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl bg-[#F3E8FF] text-[#8B5CF6] flex items-center justify-center shrink-0">
                <BarChart3 className="w-4 h-4 sm:w-5 sm:h-5" />
              </div>
              <span className="text-[11px] sm:text-xs font-bold text-slate-800 truncate">Stock Assets</span>
            </div>
            <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-slate-400 group-hover:text-slate-700 transition-colors shrink-0" />
          </div>
          <div className="text-base sm:text-2xl lg:text-3xl font-bold text-slate-900 font-sans tracking-tight truncate">
            Rs. {Math.round(totalCostInvestment).toLocaleString()}
          </div>
        </div>

      </div>

      {/* 4. SEARCH & CATEGORIES BAR (Clean card design) */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-2xs space-y-4">
        
        {/* Search Input & Category Filter Pills */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-3 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search inventory by item name, SKU code, category, supplier..."
              className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs sm:text-sm font-medium focus:ring-2 focus:ring-[#075B3A]/10 focus:bg-white transition"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wider shrink-0 mr-1">Category:</span>
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                selectedCategory === 'All'
                  ? 'bg-[#075B3A] text-white shadow-2xs'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              All Categories
            </button>
            {categories.map((cat) => {
              const catCount = inventory.filter(i => i.category === cat).length;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    selectedCategory === cat
                      ? 'bg-[#075B3A] text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {cat} ({catCount})
                </button>
              );
            })}
          </div>
        </div>

      </div>

      {/* 5. SUB-NAVIGATION TABS */}
      <div className="flex items-center justify-between border-b border-slate-200/80 pb-3 gap-2 overflow-x-auto no-scrollbar">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
          {[
            { id: 'items' as InventorySubTab, label: 'Stock Items', icon: Package, count: inventory.length },
            { id: 'low-stock' as InventorySubTab, label: 'Low Stock Alerts', icon: AlertTriangle, count: lowStockItems.length, badgeColor: 'bg-rose-100 text-rose-800' },
            { id: 'valuation-hub' as InventorySubTab, label: 'Stock Valuation & Assets', icon: PieChart },
            { id: 'logs' as InventorySubTab, label: 'Movement Logs', icon: History, count: logs.length },
            { id: 'pos-sales' as InventorySubTab, label: 'POS Receipts', icon: ShoppingBag, count: posSales.length },
            { id: 'expenses' as InventorySubTab, label: 'Shop Expenses', icon: Receipt, count: expenses.length },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-2 transition cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#075B3A] text-white shadow-2xs'
                    : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200/80'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-amber-300' : 'text-slate-500'}`} />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                    isActive ? 'bg-white/20 text-white' : (tab.badgeColor || 'bg-slate-100 text-slate-700')
                  }`}>
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {activeTab === 'low-stock' && lowStockItems.length > 0 && (
          <button
            type="button"
            onClick={handleSendSupplierRestockWhatsApp}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#075B3A] text-white font-bold text-xs sm:text-sm shadow-2xs hover:bg-[#064E31] transition cursor-pointer shrink-0"
          >
            <MessageCircle className="w-4 h-4 text-amber-300" />
            <span className="hidden sm:inline">Supplier WhatsApp</span>
          </button>
        )}
      </div>

      {/* TAB 1 & 2: ITEMS LIST & LOW STOCK */}
      {(activeTab === 'items' || activeTab === 'low-stock') && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider text-xs">
                <tr>
                  <th className="py-3.5 px-4">ITEM</th>
                  <th className="py-3.5 px-3">SKU</th>
                  <th className="py-3.5 px-3">CATEGORY</th>
                  <th className="py-3.5 px-3 text-center">STOCK</th>
                  <th className="py-3.5 px-3 text-right">COST</th>
                  <th className="py-3.5 px-3 text-right">PRICE</th>
                  <th className="py-3.5 px-4 text-center">ACTIONS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {displayList.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-14 text-center text-slate-400">
                      <Package className="w-10 h-10 mx-auto mb-2 text-slate-300 stroke-1" />
                      <p className="font-bold text-base text-slate-700">No stock items found.</p>
                      <p className="text-xs sm:text-sm text-slate-400 mt-1">Click "Add Item" above to add new stock into inventory.</p>
                    </td>
                  </tr>
                ) : (
                  displayList.map((item) => {
                    const isLowStock = Number(item.quantity || 0) <= Number(item.minStockAlert || 0);
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/80 transition-colors">
                        
                        {/* ITEM name & details */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-[#E8F8EE] text-[#10B981] flex items-center justify-center font-bold text-sm shrink-0">
                              <Package className="w-5 h-5" />
                            </div>
                            <div>
                              <div className="font-bold text-slate-900 text-sm sm:text-base flex items-center gap-2">
                                <span>{item.name}</span>
                                {isLowStock && (
                                  <span className="px-2 py-0.5 rounded-md bg-rose-100 text-rose-800 text-xs font-bold">
                                    Low Stock
                                  </span>
                                )}
                              </div>
                              <div className="text-xs font-medium text-slate-500 flex items-center gap-2 mt-0.5">
                                {item.color && <span>{item.color}</span>}
                                {item.rackLocation && <span>• Location: {item.rackLocation}</span>}
                                {item.supplierName && <span>• {item.supplierName}</span>}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* SKU */}
                        <td className="py-3.5 px-3 font-semibold text-slate-600 text-xs sm:text-sm">
                          {item.code || '—'}
                        </td>

                        {/* CATEGORY */}
                        <td className="py-3.5 px-3">
                          <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold text-xs">
                            {item.category}
                          </span>
                        </td>

                        {/* STOCK with quick - / + buttons */}
                        <td className="py-3.5 px-3 text-center">
                          {canManageItems ? (
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => onAdjustStock(item.id, 'Stock Out', -1, undefined, 'Quick inline reduction')}
                                className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 flex items-center justify-center font-bold cursor-pointer transition active:scale-95"
                                title="Decrease 1"
                              >
                                <Minus className="w-3.5 h-3.5" />
                              </button>
                              
                              <span className={`font-bold text-sm sm:text-base px-2.5 py-0.5 rounded-lg ${
                                isLowStock ? 'text-rose-800 bg-rose-50' : 'text-slate-900 bg-slate-50'
                              }`}>
                                {item.quantity} <span className="text-xs text-slate-500 font-medium">{item.unit}</span>
                              </span>

                              <button
                                type="button"
                                onClick={() => onAdjustStock(item.id, 'Stock In', 1, item.costPrice, 'Quick inline stock in')}
                                className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 flex items-center justify-center font-bold cursor-pointer transition active:scale-95"
                                title="Add 1"
                              >
                                <Plus className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <span className={`font-bold text-sm sm:text-base px-2.5 py-0.5 rounded-lg ${
                              isLowStock ? 'text-rose-800 bg-rose-50' : 'text-slate-900 bg-slate-50'
                            }`}>
                              {item.quantity} <span className="text-xs text-slate-500 font-medium">{item.unit}</span>
                            </span>
                          )}
                        </td>

                        {/* COST */}
                        <td className="py-3.5 px-3 text-right font-medium text-slate-600 text-xs sm:text-sm">
                          {item.costPrice ? `${item.costPrice.toLocaleString()} PKR` : '—'}
                        </td>

                        {/* PRICE */}
                        <td className="py-3.5 px-3 text-right font-bold text-slate-900 text-sm sm:text-base font-sans">
                          {item.sellingPrice ? `${item.sellingPrice.toLocaleString()} PKR` : '0 PKR'}
                        </td>

                        {/* ACTIONS */}
                        <td className="py-3.5 px-4 text-center">
                          {canManageItems ? (
                            <div className="inline-flex items-center gap-2">
                              {/* Full Stock Adjustment Modal */}
                              <button
                                type="button"
                                onClick={() => {
                                  setAdjustmentTargetItem(item);
                                  setIsAdjustmentModalOpen(true);
                                }}
                                className="p-2 rounded-xl bg-emerald-50 text-[#075B3A] hover:bg-[#075B3A] hover:text-white transition cursor-pointer"
                                title="Detailed stock adjustment"
                              >
                                <ArrowDownRight className="w-4 h-4" />
                              </button>

                              {/* Edit */}
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingItem(item);
                                  setIsItemModalOpen(true);
                                }}
                                className="p-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 transition cursor-pointer"
                                title="Edit item"
                              >
                                <Edit3 className="w-4 h-4" />
                              </button>

                              {/* Delete */}
                              <button
                                type="button"
                                onClick={() => {
                                  if (window.confirm(`Delete "${item.name}" from inventory?`)) {
                                    onDeleteItem(item.id);
                                  }
                                }}
                                className="p-2 rounded-xl bg-rose-50 text-rose-600 hover:bg-rose-100 transition cursor-pointer"
                                title="Delete item"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs font-semibold text-slate-400 bg-slate-100 px-2.5 py-1 rounded-lg">View Only</span>
                          )}
                        </td>

                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB: STOCK VALUATION & ASSETS (PROMINENT HUB) */}
      {activeTab === 'valuation-hub' && (
        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-2xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2.5">
                  <PieChart className="w-5 h-5 text-[#075B3A]" />
                  <span>Stock Valuation &amp; Asset Portfolio</span>
                </h2>
                <p className="text-xs sm:text-sm font-normal text-slate-500 mt-1">
                  Financial overview of physical inventory, profit margins, and category distribution.
                </p>
              </div>
            </div>

            {/* 3 Metric Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-1.5">
                <span className="text-xs uppercase font-bold tracking-wider text-slate-500">Total Purchase Investment</span>
                <div className="text-2xl sm:text-3xl font-bold font-sans text-slate-900 tracking-tight">
                  Rs. {Math.round(totalCostInvestment).toLocaleString()}
                </div>
                <p className="text-xs font-normal text-slate-500">Total capital tied up in current stock</p>
              </div>

              <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-1.5">
                <span className="text-xs uppercase font-bold tracking-wider text-[#2563EB]">Projected Retail Revenue</span>
                <div className="text-2xl sm:text-3xl font-bold font-sans text-slate-900 tracking-tight">
                  Rs. {Math.round(totalRetailPotential).toLocaleString()}
                </div>
                <p className="text-xs font-normal text-slate-500">Total revenue if all in-stock items are sold</p>
              </div>

              <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-2xs space-y-1.5">
                <span className="text-xs uppercase font-bold tracking-wider text-[#10B981]">Gross Profit Margin Potential</span>
                <div className="text-2xl sm:text-3xl font-bold font-sans text-[#075B3A] tracking-tight">
                  Rs. {Math.round(potentialMargin).toLocaleString()} <span className="text-sm font-bold">({marginPercent}%)</span>
                </div>
                <p className="text-xs font-normal text-slate-500">Expected gross profit across stock</p>
              </div>
            </div>

            {/* Category-Wise Valuation Breakdown */}
            <div className="space-y-3 pt-2">
              <h3 className="text-xs sm:text-sm font-bold text-slate-800 uppercase tracking-wider">
                Valuation &amp; Inventory Breakdown by Category
              </h3>

              <div className="rounded-2xl border border-slate-200/80 overflow-hidden shadow-2xs">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider text-xs">
                    <tr>
                      <th className="py-3 px-4">Category</th>
                      <th className="py-3 px-3">Items Count</th>
                      <th className="py-3 px-3 text-right">Cost Value</th>
                      <th className="py-3 px-3 text-right">Retail Worth</th>
                      <th className="py-3 px-4 text-right">Projected Profit</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {categories.map((cat) => {
                      const catItems = inventory.filter((i) => i.category === cat);
                      if (catItems.length === 0) return null;
                      const catCost = catItems.reduce((sum, i) => sum + (Number(i.quantity || 0) * Number(i.costPrice || 0)), 0);
                      const catRetail = catItems.reduce((sum, i) => sum + (Number(i.quantity || 0) * Number(i.sellingPrice || 0)), 0);
                      const catProfit = Math.max(0, catRetail - catCost);

                      return (
                        <tr key={cat} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3.5 px-4 font-bold text-slate-900">{cat}</td>
                          <td className="py-3.5 px-3 font-medium text-slate-600">{catItems.length} products</td>
                          <td className="py-3.5 px-3 text-right font-medium text-slate-700">Rs. {Math.round(catCost).toLocaleString()}</td>
                          <td className="py-3.5 px-3 text-right font-bold text-[#2563EB]">Rs. {Math.round(catRetail).toLocaleString()}</td>
                          <td className="py-3.5 px-4 text-right font-bold text-[#075B3A] text-sm">Rs. {Math.round(catProfit).toLocaleString()}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: MOVEMENT LOGS */}
      {activeTab === 'logs' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">Inventory Movement Logs</h3>
              <p className="text-xs sm:text-sm font-normal text-slate-500">Track all purchases, order cuts, and retail counter sales.</p>
            </div>
            <span className="px-3 py-1 rounded-xl bg-[#EAF5EF] border border-[#A7E2BE] text-[#075B3A] text-xs sm:text-sm font-bold">
              90-Day Rolling Log
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider text-xs">
                <tr>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3">Item</th>
                  <th className="py-3 px-3">Type</th>
                  <th className="py-3 px-3">Qty Change</th>
                  <th className="py-3 px-3">New Balance</th>
                  <th className="py-3 px-3">Reason / Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400 font-medium">
                      No movement logs recorded yet.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => {
                    const isPositive = Number(log.quantityChange || 0) > 0;
                    return (
                      <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-3 text-slate-500 font-medium">
                          {log.date ? new Date(log.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                        </td>
                        <td className="py-3.5 px-3 font-bold text-slate-900 text-sm">
                          {log.itemName}
                        </td>
                        <td className="py-3.5 px-3">
                          <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                            log.type === 'Stock In' ? 'bg-[#E8F8EE] text-[#10B981]' :
                            log.type === 'Order Consumption' ? 'bg-[#EBF5FF] text-[#2563EB]' :
                            log.type === 'POS Sale' ? 'bg-[#F3E8FF] text-[#8B5CF6]' :
                            'bg-rose-100 text-rose-800'
                          }`}>
                            {log.type}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 font-bold text-sm">
                          <span className={isPositive ? 'text-[#10B981]' : 'text-rose-600'}>
                            {isPositive ? `+${log.quantityChange}` : log.quantityChange}
                          </span>
                        </td>
                        <td className="py-3.5 px-3 text-slate-900 font-bold">
                          {log.newQuantity !== undefined ? log.newQuantity : '—'}
                        </td>
                        <td className="py-3.5 px-3 text-slate-600 font-medium">
                          {log.reason || (log.orderNumber ? `Order DZ-${String(log.orderNumber).padStart(3, '0')}` : '—')}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: POS SALES RECEIPTS */}
      {activeTab === 'pos-sales' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden p-4 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-slate-900">POS Sales History &amp; Receipts</h3>
              <p className="text-xs sm:text-sm font-normal text-slate-500 mt-0.5">View and reprint past receipts for counter sales.</p>
            </div>
            <button
              type="button"
              onClick={() => setIsPOSModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#075B3A] text-white text-xs sm:text-sm font-bold shadow-2xs hover:bg-[#064E31] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>New POS Sale</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider text-xs">
                <tr>
                  <th className="py-3 px-3">Receipt No.</th>
                  <th className="py-3 px-3">Date</th>
                  <th className="py-3 px-3">Customer</th>
                  <th className="py-3 px-3">Items Purchased</th>
                  <th className="py-3 px-3">Method</th>
                  <th className="py-3 px-3 text-right">Total Amount</th>
                  <th className="py-3 px-3 text-center">Print Slip</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {posSales.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-slate-400 font-medium">
                      No counter sales recorded yet. Click "POS Direct Sale" to start billing.
                    </td>
                  </tr>
                ) : (
                  posSales.map((sale) => (
                    <tr key={sale.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-3 font-bold text-[#075B3A] text-sm">
                        POS-{sale.saleNumber || '000'}
                      </td>
                      <td className="py-3.5 px-3 text-slate-500 font-medium">
                        {sale.date ? new Date(sale.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—'}
                      </td>
                      <td className="py-3.5 px-3">
                        <span className="font-bold text-slate-900 block text-sm">{sale.customerName}</span>
                        {sale.customerMobile && <span className="text-xs text-slate-400 font-medium">{sale.customerMobile}</span>}
                      </td>
                      <td className="py-3.5 px-3 text-slate-600 font-medium">
                        {sale.items.map((i) => `${i.item.name} (${i.quantity})`).join(', ')}
                      </td>
                      <td className="py-3.5 px-3">
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold text-xs">
                          {sale.paymentMethod}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right font-bold text-slate-900 text-sm sm:text-base font-sans">
                        Rs. {Number(sale.totalAmount || 0).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() => setSelectedSlipSale(sale)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs transition cursor-pointer"
                        >
                          <Printer className="w-3.5 h-3.5 text-slate-600" />
                          <span>Print Slip</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 6: EXPENSES & OPERATING COSTS */}
      {activeTab === 'expenses' && (
        <div className="space-y-4">
          <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-bold text-slate-900">Workshop &amp; POS Expenses</h3>
              <p className="text-xs sm:text-sm font-normal text-slate-500 mt-0.5">
                Track and record rent, electricity bills, staff wages, machine repairs &amp; overheads.
              </p>
            </div>
            {onOpenExpenses && (
              <button
                type="button"
                onClick={onOpenExpenses}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#075B3A] text-white text-xs sm:text-sm font-bold shadow-2xs hover:bg-[#064E31] cursor-pointer shrink-0"
              >
                <Plus className="w-4 h-4" />
                <span>Record New Expense</span>
              </button>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200 uppercase tracking-wider text-xs">
                  <tr>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Title / Description</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4">Paid To</th>
                    <th className="py-3 px-4">Method</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {expenses.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-10 text-center text-slate-400 font-medium">
                        No expenses recorded yet. Click "Record New Expense" to add your first expense voucher.
                      </td>
                    </tr>
                  ) : (
                    expenses.map((exp) => (
                      <tr key={exp.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3.5 px-4 text-slate-500 font-mono text-xs whitespace-nowrap">
                          {new Date(exp.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </td>
                        <td className="py-3.5 px-4 font-bold text-slate-900">
                          {exp.title}
                          {exp.notes && <span className="block text-[11px] text-slate-400 font-normal italic">{exp.notes}</span>}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2.5 py-1 rounded-full bg-slate-100 text-slate-800 text-xs font-semibold border border-slate-200">
                            {exp.category}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-slate-600">
                          {exp.paidTo || '—'}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700">
                            {exp.paymentMethod}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-right font-mono font-bold text-rose-600 text-sm sm:text-base whitespace-nowrap">
                          Rs. {Number(exp.amount || 0).toLocaleString()}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {expenses.length > 0 && (
              <div className="p-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs font-bold text-slate-800">
                <span>{expenses.length} Total Expense Records</span>
                <span className="font-mono text-rose-700 text-sm">
                  Total Outflow: Rs. {expenses.reduce((s, e) => s + Number(e.amount || 0), 0).toLocaleString()}
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Item Modal */}
      <InventoryItemModal
        isOpen={isItemModalOpen}
        onClose={() => {
          setIsItemModalOpen(false);
          setEditingItem(null);
        }}
        onSave={onSaveItem}
        editingItem={editingItem}
        categories={categories}
        units={units}
      />

      {/* Stock Adjustment Modal */}
      <StockAdjustmentModal
        isOpen={isAdjustmentModalOpen}
        onClose={() => {
          setIsAdjustmentModalOpen(false);
          setAdjustmentTargetItem(null);
        }}
        item={adjustmentTargetItem}
        onConfirm={onAdjustStock}
      />

      {/* POS Counter Modal */}
      <POSCounterModal
        isOpen={isPOSModalOpen}
        onClose={() => setIsPOSModalOpen(false)}
        inventory={inventory}
        categories={categories}
        customers={customers}
        workshop={workshop}
        activeStaffName={activeCounterStaff?.name}
        onCompleteSale={onCompletePOSSale}
      />

      {/* Settings Modal (Categories, Units, Print Templates & Valuation) */}
      <InventorySettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        categories={categories}
        units={units}
        inventory={inventory}
        workshop={workshop}
        onSaveCategories={onSaveCategories}
        onSaveUnits={onSaveUnits}
      />

      {/* Re-Print POS Slip Modal */}
      <POSThermalSlipModal
        isOpen={Boolean(selectedSlipSale)}
        onClose={() => setSelectedSlipSale(null)}
        sale={selectedSlipSale}
        workshop={workshop}
      />

      {/* ================= 1. TOTAL SALES DETAILS MODAL ================= */}
      {isSalesDetailOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150 font-sans">
          <div className="bg-white rounded-3xl w-full max-w-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="px-5 py-4 bg-[#075B3A] text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center text-white shadow-inner">
                  <DollarSign className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-white">Total Sales Performance & Breakdown</h2>
                  <p className="text-xs text-white/80">Realized revenue, net profit & sales transaction ledger</p>
                </div>
              </div>
              <button 
                onClick={() => setIsSalesDetailOpen(false)}
                className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Summary KPI Cards */}
            <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200">
                  <span className="text-[10px] font-bold text-[#075B3A] uppercase">Total Sales</span>
                  <div className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5 font-sans">
                    Rs. {Math.round(totalSalesAmount).toLocaleString()}
                  </div>
                  <span className="text-[10px] text-slate-500 font-medium">{posSales.length} Transactions</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-teal-50 border border-teal-200">
                  <span className="text-[10px] font-bold text-teal-800 uppercase">Net Profit</span>
                  <div className="text-lg sm:text-xl font-bold text-teal-900 mt-0.5 font-sans">
                    Rs. {Math.round(totalProfitRealized).toLocaleString()}
                  </div>
                  <span className="text-[10px] text-teal-700 font-medium">Realized profit</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-blue-50 border border-blue-200">
                  <span className="text-[10px] font-bold text-blue-800 uppercase">Avg Bill Value</span>
                  <div className="text-lg sm:text-xl font-bold text-blue-900 mt-0.5 font-sans">
                    Rs. {posSales.length > 0 ? Math.round(totalSalesAmount / posSales.length).toLocaleString() : '0'}
                  </div>
                  <span className="text-[10px] text-blue-700 font-medium">Per customer</span>
                </div>
              </div>

              {/* Payment Methods Breakdown */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2.5">Payment Modes Breakdown</h3>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  {['Cash', 'Card', 'Bank Transfer', 'Credit'].map((mode) => {
                    const modeSales = posSales.filter(s => (s.paymentMethod || 'Cash').toLowerCase().includes(mode.toLowerCase().replace(' ', '')));
                    const modeTotal = modeSales.reduce((acc, s) => acc + Number(s.totalAmount || 0), 0);
                    return (
                      <div key={mode} className="p-2.5 rounded-xl bg-white border border-slate-200/80 flex flex-col justify-between">
                        <span className="text-slate-500 font-medium text-[11px]">{mode}</span>
                        <span className="text-sm font-bold text-slate-900 mt-1 font-mono">Rs. {Math.round(modeTotal).toLocaleString()}</span>
                        <span className="text-[10px] text-slate-400 font-medium">{modeSales.length} bills</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Recent Transactions List */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider">Recent POS Sales</h3>
                  <button
                    onClick={() => {
                      setIsSalesDetailOpen(false);
                      setActiveTab('pos-sales');
                    }}
                    className="text-xs font-bold text-[#075B3A] hover:underline"
                  >
                    Open Full POS Ledger ➔
                  </button>
                </div>
                <div className="overflow-x-auto rounded-2xl border border-slate-200">
                  <table className="w-full text-left text-xs min-w-[500px]">
                    <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] border-b border-slate-200">
                      <tr>
                        <th className="p-3">Bill / Slip #</th>
                        <th className="p-3">Customer</th>
                        <th className="p-3">Items</th>
                        <th className="p-3">Payment</th>
                        <th className="p-3 text-right">Amount</th>
                        <th className="p-3 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {posSales.slice(0, 5).map((sale) => (
                        <tr key={sale.id} className="hover:bg-slate-50">
                          <td className="p-3 font-mono font-bold text-[#075B3A]">#{sale.invoiceNumber || sale.id.slice(0, 6)}</td>
                          <td className="p-3 font-semibold text-slate-800">{sale.customerName || 'Walk-in Customer'}</td>
                          <td className="p-3 text-slate-600">{sale.items.reduce((sum, i) => sum + i.quantity, 0)} pcs</td>
                          <td className="p-3">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700">{sale.paymentMethod || 'Cash'}</span>
                          </td>
                          <td className="p-3 text-right font-mono font-bold text-slate-900">Rs. {Number(sale.totalAmount || 0).toLocaleString()}</td>
                          <td className="p-3 text-center">
                            <button
                              onClick={() => {
                                setSelectedSlipSale(sale);
                              }}
                              className="px-2 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-bold transition"
                            >
                              Slip
                            </button>
                          </td>
                        </tr>
                      ))}
                      {posSales.length === 0 && (
                        <tr><td colSpan={6} className="p-6 text-center text-slate-400">No POS sales logged yet.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-3.5 bg-slate-50 border-t border-slate-200 flex justify-between items-center">
              <button
                onClick={() => {
                  setIsSalesDetailOpen(false);
                  setIsPOSModalOpen(true);
                }}
                className="px-4 py-2 rounded-xl bg-[#075B3A] text-white font-bold text-xs hover:bg-[#064E31] transition shadow-xs flex items-center gap-1.5"
              >
                <ShoppingBag className="w-4 h-4 text-amber-300" />
                <span>+ New POS Sale</span>
              </button>
              <button
                onClick={() => setIsSalesDetailOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= 2. IN-STOCK CATALOG DETAILS MODAL ================= */}
      {isCatalogDetailOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150 font-sans">
          <div className="bg-white rounded-3xl w-full max-w-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="px-5 py-4 bg-[#075B3A] text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center text-white shadow-inner">
                  <Package className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-white">In-Stock Catalog Overview & Categories</h2>
                  <p className="text-xs text-white/80">Category composition, unit volumes, and asset valuations</p>
                </div>
              </div>
              <button 
                onClick={() => setIsCatalogDetailOpen(false)}
                className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
              {/* KPI Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200">
                  <span className="text-[10px] font-bold text-sky-800 uppercase">Total Items</span>
                  <div className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">{inventory.length} Items</div>
                  <span className="text-[10px] text-sky-700 font-medium">In catalog</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200">
                  <span className="text-[10px] font-bold text-[#075B3A] uppercase">Total Units</span>
                  <div className="text-lg sm:text-xl font-bold text-slate-900 mt-0.5">{Math.round(totalStockUnits).toLocaleString()} Units</div>
                  <span className="text-[10px] text-[#075B3A] font-medium">Combined volume</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-indigo-50 border border-indigo-200">
                  <span className="text-[10px] font-bold text-indigo-800 uppercase">Retail Worth</span>
                  <div className="text-lg sm:text-xl font-bold text-indigo-900 mt-0.5 font-sans">Rs. {Math.round(totalRetailPotential).toLocaleString()}</div>
                  <span className="text-[10px] text-indigo-700 font-medium">Selling value</span>
                </div>
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200">
                  <span className="text-[10px] font-bold text-amber-800 uppercase">Est. Gross Margin</span>
                  <div className="text-lg sm:text-xl font-bold text-amber-900 mt-0.5">{marginPercent}%</div>
                  <span className="text-[10px] text-amber-700 font-medium">Rs. {Math.round(potentialMargin).toLocaleString()}</span>
                </div>
              </div>

              {/* Categories Breakdown */}
              <div>
                <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2.5">Category Breakdown</h3>
                <div className="overflow-x-auto rounded-2xl border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] border-b border-slate-200">
                      <tr>
                        <th className="p-3">Category Name</th>
                        <th className="p-3 text-center">Item Types</th>
                        <th className="p-3 text-center">Total Units</th>
                        <th className="p-3 text-right">Retail Value</th>
                        <th className="p-3 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {categories.map((cat) => {
                        const catItems = inventory.filter(i => i.category === cat);
                        const catUnits = catItems.reduce((acc, i) => acc + Number(i.quantity || 0), 0);
                        const catVal = catItems.reduce((acc, i) => acc + (Number(i.quantity || 0) * Number(i.sellingPrice || 0)), 0);
                        return (
                          <tr key={cat} className="hover:bg-slate-50">
                            <td className="p-3 font-bold text-slate-800">{cat}</td>
                            <td className="p-3 text-center font-semibold text-slate-600">{catItems.length} items</td>
                            <td className="p-3 text-center font-mono font-bold text-[#075B3A]">{catUnits}</td>
                            <td className="p-3 text-right font-mono font-bold text-slate-900">Rs. {Math.round(catVal).toLocaleString()}</td>
                            <td className="p-3 text-center">
                              <button
                                onClick={() => {
                                  setSelectedCategory(cat);
                                  setActiveTab('items');
                                  setIsCatalogDetailOpen(false);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-emerald-50 text-[#075B3A] hover:bg-emerald-100 text-[11px] font-bold transition"
                              >
                                Filter
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-3.5 bg-slate-50 border-t border-slate-200 flex justify-between items-center">
              {canManageItems && (
                <button
                  onClick={() => {
                    setIsCatalogDetailOpen(false);
                    setEditingItem(null);
                    setIsItemModalOpen(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs transition shadow-xs flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  <span>+ Add New Item to Catalog</span>
                </button>
              )}
              <button
                onClick={() => {
                  setIsCatalogDetailOpen(false);
                  setActiveTab('items');
                  setSelectedCategory('All');
                }}
                className="px-4 py-2 rounded-xl bg-[#075B3A] text-white font-bold text-xs hover:bg-[#064E31] transition"
              >
                View Full Catalog List
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= 3. CRITICAL ALERTS & RESTOCK MODAL ================= */}
      {isCriticalAlertsOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150 font-sans">
          <div className="bg-white rounded-3xl w-full max-w-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="px-5 py-4 bg-[#EA580C] text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center text-white shadow-inner">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold text-white">Critical Low Stock & Restock Alerts</h2>
                  <p className="text-xs text-white/90">Items at or below safety reorder threshold requiring purchase</p>
                </div>
              </div>
              <button 
                onClick={() => setIsCriticalAlertsOpen(false)}
                className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
              {lowStockItems.length === 0 ? (
                <div className="p-8 text-center flex flex-col items-center justify-center">
                  <div className="w-14 h-14 rounded-full bg-emerald-100 text-[#075B3A] flex items-center justify-center mb-3">
                    <CheckCircle className="w-7 h-7" />
                  </div>
                  <h3 className="font-bold text-base text-slate-800">All Stock Levels Healthy!</h3>
                  <p className="text-xs text-slate-500 mt-1 max-w-sm">No items in your inventory are currently below their minimum safety alert threshold.</p>
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs font-bold text-slate-700">
                      {lowStockItems.length} {lowStockItems.length === 1 ? 'item requires' : 'items require'} immediate reordering:
                    </span>
                    <button
                      onClick={handleSendSupplierRestockWhatsApp}
                      className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>Send WhatsApp Restock Order</span>
                    </button>
                  </div>

                  <div className="overflow-x-auto rounded-2xl border border-slate-200">
                    <table className="w-full text-left text-xs min-w-[500px]">
                      <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] border-b border-slate-200">
                        <tr>
                          <th className="p-3">Item Details</th>
                          <th className="p-3">Category</th>
                          <th className="p-3 text-center">Current Stock</th>
                          <th className="p-3 text-center">Min Threshold</th>
                          <th className="p-3">Supplier</th>
                          <th className="p-3 text-center">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {lowStockItems.map((item) => (
                          <tr key={item.id} className="hover:bg-slate-50">
                            <td className="p-3">
                              <div className="font-bold text-slate-900">{item.name}</div>
                              <div className="text-[10px] font-mono text-slate-400">Code: {item.code || '—'}</div>
                            </td>
                            <td className="p-3 text-slate-600 font-medium">{item.category}</td>
                            <td className="p-3 text-center font-mono font-bold text-rose-600">
                              {item.quantity} {item.unit}
                            </td>
                            <td className="p-3 text-center font-mono text-slate-500">
                              {item.minStockAlert || 5} {item.unit}
                            </td>
                            <td className="p-3 text-slate-600 text-xs">{item.supplierName || 'Market Wholesaler'}</td>
                            <td className="p-3 text-center">
                              <button
                                onClick={() => {
                                  setAdjustmentTargetItem(item);
                                  setIsAdjustmentModalOpen(true);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-[#075B3A] hover:bg-[#064E31] text-white text-[11px] font-bold transition shadow-2xs"
                              >
                                Restock
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="p-3.5 bg-slate-50 border-t border-slate-200 flex justify-between items-center">
              {lowStockItems.length > 0 && (
                <button
                  onClick={handleSendSupplierRestockWhatsApp}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition shadow-xs flex items-center gap-1.5"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>WhatsApp Restock List</span>
                </button>
              )}
              <button
                onClick={() => setIsCriticalAlertsOpen(false)}
                className="ml-auto px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 font-bold text-xs transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
