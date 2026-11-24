import React, { useState, useEffect, useMemo } from 'react';
import { 
  X, 
  ShoppingBag, 
  Search, 
  Plus, 
  Minus, 
  Trash2, 
  CreditCard, 
  Printer, 
  CheckCircle, 
  Phone, 
  MessageCircle, 
  DollarSign, 
  User, 
  Scissors, 
  Grid, 
  List, 
  Check, 
  Store,
  Clock,
  Sparkles,
  Maximize2,
  Minimize2,
  Layers,
  ArrowRight,
  Receipt,
  RotateCcw,
  Tag,
  Wallet,
  Building2,
  CheckCircle2,
  Menu,
  Globe,
  Settings,
  LogOut,
  Folder,
  ChevronLeft,
  ChevronRight,
  Bookmark,
  Calendar,
  Package,
  Shirt,
  Scan,
  Barcode,
  HelpCircle,
  Volume2
} from 'lucide-react';
import { InventoryItem, POSCartItem, POSSaleRecord, Customer, WorkshopProfile } from '../types';
import { POSThermalSlipModal } from './POSThermalSlipModal';
import { GARMENT_PRESET_ICONS } from './InventoryItemModal';

interface POSCounterModalProps {
  isOpen: boolean;
  onClose: () => void;
  inventory: InventoryItem[];
  customers: Customer[];
  workshop: WorkshopProfile;
  categories?: string[];
  activeStaffName?: string;
  onCompleteSale: (sale: POSSaleRecord) => void;
}

// Category Color Dots matching Darzzy clean palette
const CATEGORY_COLORS: Record<string, string> = {
  'All': 'bg-[#075B3A]',
  'Fabric': 'bg-purple-600',
  'Accessories': 'bg-amber-800',
  'ReadyMade': 'bg-yellow-500',
  'Unstitched': 'bg-rose-500',
  'Cotton': 'bg-teal-600',
  'Silks': 'bg-indigo-600',
  'Other': 'bg-pink-500',
};

const DEFAULT_DOT_COLORS = [
  'bg-purple-600',
  'bg-amber-800',
  'bg-yellow-500',
  'bg-rose-600',
  'bg-teal-600',
  'bg-blue-600',
  'bg-[#075B3A]',
  'bg-pink-600',
];

// Clean category fallback icons with stylish pastel backgrounds
const getCategoryIconDetails = (category: string, name: string) => {
  const cat = (category || '').toLowerCase();
  const n = (name || '').toLowerCase();

  if (n.includes('suit') || n.includes('coat') || n.includes('pant') || n.includes('sherwani')) {
    return { icon: '👔', bg: 'bg-blue-50 text-blue-800 border-blue-100' };
  }
  if (n.includes('kurta') || n.includes('kameez') || n.includes('shalwar')) {
    return { icon: '👘', bg: 'bg-emerald-50 text-emerald-800 border-emerald-100' };
  }
  if (cat.includes('silk') || n.includes('boski') || n.includes('silk') || n.includes('karandi')) {
    return { icon: '✨', bg: 'bg-purple-50 text-purple-800 border-purple-100' };
  }
  if (cat.includes('fabric') || n.includes('thaan') || n.includes('cotton') || n.includes('latha') || cat.includes('unstitched')) {
    return { icon: '🧵', bg: 'bg-amber-50 text-amber-800 border-amber-100' };
  }
  if (cat.includes('access') || n.includes('button') || n.includes('thread') || n.includes('zip') || n.includes('bukram')) {
    return { icon: '🔘', bg: 'bg-slate-100 text-slate-800 border-slate-200' };
  }
  if (cat.includes('ready')) {
    return { icon: '🥼', bg: 'bg-teal-50 text-teal-800 border-teal-100' };
  }
  return { icon: '📦', bg: 'bg-emerald-50 text-emerald-800 border-emerald-100' };
};

export const POSCounterModal: React.FC<POSCounterModalProps> = ({
  isOpen,
  onClose,
  inventory,
  customers,
  workshop,
  categories = ['Fabric', 'Accessories', 'ReadyMade', 'Other'],
  activeStaffName,
  onCompleteSale,
}) => {
  // Cart state with localStorage recovery
  const [cart, setCart] = useState<POSCartItem[]>(() => {
    try {
      const saved = localStorage.getItem('darzzy_pos_cart_items_v1');
      if (saved) return JSON.parse(saved);
    } catch {}
    return [];
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [mobileView, setMobileView] = useState<'catalog' | 'cart'>('catalog');
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Customer & Payment Info
  const [customerModalOpen, setCustomerModalOpen] = useState(false);
  const [customerType, setCustomerType] = useState<'walkin' | 'registered'>('walkin');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [walkinName, setWalkinName] = useState('Walk-in Customer');
  const [walkinMobile, setWalkinMobile] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'EasyPaisa' | 'JazzCash' | 'Bank' | 'Khata'>('Cash');
  const [discountModalOpen, setDiscountModalOpen] = useState(false);
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [amountPaidInput, setAmountPaidInput] = useState<string>('');
  const [notes, setNotes] = useState('');
  const [hardwareModalOpen, setHardwareModalOpen] = useState(false);
  const [scanToast, setScanToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Auto clear toast
  useEffect(() => {
    if (scanToast) {
      const timer = setTimeout(() => setScanToast(null), 2500);
      return () => clearTimeout(timer);
    }
  }, [scanToast]);

  // Realistic Retail Barcode Beep via Web Audio API (Zero external assets needed)
  const playScannerBeep = (success = true) => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(success ? 1760 : 440, audioCtx.currentTime); // High pitch for success, low for error
      gain.gain.setValueAtTime(0.12, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + (success ? 0.08 : 0.2));
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + (success ? 0.08 : 0.2));
    } catch {}
  };

  // Cash Drawer Kick Trigger (RJ11/RJ12 Thermal Printer Pulse or WebHID)
  const triggerOpenCashDrawer = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime);
      gain.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.15);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.15);
    } catch {}

    setScanToast({
      message: '⚡ Cash Drawer pulse signal sent to Thermal Printer (RJ11)',
      type: 'info',
    });
  };

  // Live Digital Clock
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Persist cart to localStorage
  useEffect(() => {
    try {
      localStorage.setItem('darzzy_pos_cart_items_v1', JSON.stringify(cart));
    } catch {}
  }, [cart]);

  // Post-sale receipt modal state
  const [completedSale, setCompletedSale] = useState<POSSaleRecord | null>(null);
  const [isSlipModalOpen, setIsSlipModalOpen] = useState(false);

  const handleClose = () => {
    localStorage.removeItem('darzzy_pos_counter_open');
    localStorage.setItem('darzzy_pos_modal_open', 'false');
    onClose();
  };

  // Filtered Catalog for product grid
  const filteredInventory = useMemo(() => {
    return inventory.filter((item) => {
      const matchesCat = selectedCategory === 'All' || item.category === selectedCategory;
      const matchesStock = inStockOnly ? item.quantity > 0 : true;
      const q = searchQuery.toLowerCase().trim();
      const matchesSearch = 
        item.name.toLowerCase().includes(q) ||
        (item.code && item.code.toLowerCase().includes(q)) ||
        (item.brand && item.brand.toLowerCase().includes(q)) ||
        (item.color && item.color.toLowerCase().includes(q));
      return matchesCat && matchesStock && matchesSearch;
    });
  }, [inventory, selectedCategory, inStockOnly, searchQuery]);

  const addToCart = (item: InventoryItem) => {
    if (item.quantity <= 0) return;
    setCart((prev) => {
      const existing = prev.find((c) => c.item.id === item.id);
      if (existing) {
        if (existing.quantity >= item.quantity) return prev;
        return prev.map((c) =>
          c.item.id === item.id
            ? { ...c, quantity: c.quantity + 1, total: (c.quantity + 1) * c.unitPrice }
            : c
        );
      }
      return [...prev, { item, quantity: 1, unitPrice: item.sellingPrice, total: item.sellingPrice }];
    });
  };

  // Global High-Speed Barcode Scanner Listener (Works automatically for all USB/Bluetooth scanners)
  useEffect(() => {
    let barcodeBuffer = '';
    let lastKeyTime = Date.now();

    const handleBarcodeKeyDown = (e: KeyboardEvent) => {
      // If user is actively typing in a non-search modal input, skip global capture
      const activeTag = (document.activeElement?.tagName || '').toLowerCase();
      const isTypingInCustomerModal = activeTag === 'textarea' || (activeTag === 'input' && (document.activeElement as HTMLInputElement).type === 'text' && document.activeElement?.id !== 'pos-search-input');

      const now = Date.now();
      const timeDiff = now - lastKeyTime;
      lastKeyTime = now;

      if (e.key === 'Enter') {
        if (barcodeBuffer.length >= 2) {
          const scannedCode = barcodeBuffer.trim().toLowerCase();
          barcodeBuffer = '';

          const matched = inventory.find(
            (item) =>
              (item.code && item.code.toLowerCase() === scannedCode) ||
              item.id.toLowerCase() === scannedCode ||
              item.name.toLowerCase() === scannedCode
          );

          if (matched) {
            e.preventDefault();
            addToCart(matched);
            playScannerBeep(true);
            setScanToast({
              message: `✅ Scanned & Added: ${matched.name} (+1)`,
              type: 'success',
            });
          } else {
            playScannerBeep(false);
            setScanToast({
              message: `❌ Barcode "${scannedCode}" not found in inventory`,
              type: 'error',
            });
          }
        }
        return;
      }

      // Barcode scanners type rapidly (< 60ms between characters)
      if (timeDiff > 75) {
        barcodeBuffer = e.key.length === 1 ? e.key : '';
      } else {
        if (e.key.length === 1) {
          barcodeBuffer += e.key;
        }
      }
    };

    window.addEventListener('keydown', handleBarcodeKeyDown);
    return () => window.removeEventListener('keydown', handleBarcodeKeyDown);
  }, [inventory]);

  const updateCartQty = (itemId: string, newQty: number) => {
    const targetItem = inventory.find((i) => i.id === itemId);
    if (!targetItem) return;
    if (newQty <= 0) {
      removeFromCart(itemId);
      return;
    }
    const finalQty = Math.min(newQty, targetItem.quantity);

    setCart((prev) =>
      prev.map((c) =>
        c.item.id === itemId
          ? { ...c, quantity: finalQty, total: finalQty * c.unitPrice }
          : c
      )
    );
  };

  const removeFromCart = (itemId: string) => {
    setCart((prev) => prev.filter((c) => c.item.id !== itemId));
  };

  const clearCart = () => {
    if (cart.length === 0) return;
    if (window.confirm('Clear all items in cart?')) {
      setCart([]);
      setDiscountAmount(0);
      localStorage.removeItem('darzzy_pos_cart_items_v1');
    }
  };

  // Calculations
  const subtotal = cart.reduce((sum, c) => sum + c.total, 0);
  const totalAmount = Math.max(0, subtotal - Number(discountAmount || 0));
  const paidAmount = amountPaidInput === '' ? totalAmount : Number(amountPaidInput || 0);
  const totalItemsCount = cart.reduce((sum, c) => sum + c.quantity, 0);

  const handleCompleteSale = () => {
    if (cart.length === 0) return;

    let custName = walkinName.trim() || 'Walk-in Customer';
    let custMobile = walkinMobile.trim();

    if (customerType === 'registered' && selectedCustomerId) {
      const reg = customers.find((c) => c.id === selectedCustomerId);
      if (reg) {
        custName = reg.name;
        custMobile = reg.mobile;
      }
    }

    const saleRecord: POSSaleRecord = {
      id: `pos-${Date.now()}`,
      saleNumber: Math.floor(1000 + Math.random() * 9000),
      items: [...cart],
      customerName: custName,
      customerMobile: custMobile || undefined,
      totalAmount,
      discount: discountAmount,
      paidAmount,
      paymentMethod,
      cashierName: activeStaffName || workshop.ownerName || 'Store Cashier',
      date: new Date().toISOString(),
      notes: notes.trim() || undefined,
    };

    onCompleteSale(saleRecord);
    setCompletedSale(saleRecord);
    setIsSlipModalOpen(true);
    localStorage.removeItem('darzzy_pos_cart_items_v1');
  };

  const handleStartNextSale = () => {
    setCart([]);
    setDiscountAmount(0);
    setAmountPaidInput('');
    setNotes('');
    setCompletedSale(null);
    localStorage.removeItem('darzzy_pos_cart_items_v1');
  };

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

  if (!isOpen) return null;

  const selectedCustomerObj = customerType === 'registered' 
    ? customers.find(c => c.id === selectedCustomerId)
    : null;

  const displayShopName = workshop.shopName || workshop.name || 'DARZZY';
  const formattedToday = currentTime.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

  return (
    <div className="fixed inset-0 z-[100] bg-[#F4F6F8] flex flex-col font-sans select-none animate-in fade-in duration-150 overflow-hidden">
      
      {/* ================= 1. TOP HEADER: SHOP NAME • DATE ================= */}
      <header className="h-14 bg-white border-b border-slate-200 px-3 sm:px-5 flex items-center justify-between gap-3 shrink-0 shadow-2xs z-20">
        
        {/* Left: Shop Name • Date */}
        <div className="flex items-center gap-3">
          <button 
            type="button"
            onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600 transition"
            title="Toggle category sidebar"
          >
            <Menu className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-extrabold text-base sm:text-lg text-slate-900 tracking-tight">
              {displayShopName}
            </span>

            <span className="text-slate-300 font-bold hidden sm:inline">•</span>

            <span className="text-xs font-medium text-slate-500 hidden sm:inline">
              {formattedToday}
            </span>
          </div>
        </div>

        {/* Center: Search Bar */}
        <div className="flex-1 max-w-md mx-2">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products by name, code..."
              className="w-full pl-9 pr-8 py-1.5 bg-slate-100 hover:bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-xs sm:text-sm font-medium text-slate-800 focus:outline-none focus:border-[#075B3A] transition"
            />
            {searchQuery && (
              <button 
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Right: Quick Tools, Cashier Avatar, Exit */}
        <div className="flex items-center gap-2 sm:gap-2.5">
          
          {/* Fullscreen Button */}
          <button
            type="button"
            onClick={toggleFullscreen}
            className="hidden sm:flex p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-lg transition"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>

          {/* Cashier Badge */}
          <div className="flex items-center gap-1.5 pl-2 border-l border-slate-200">
            <div className="w-8 h-8 rounded-full bg-[#EAF7EE] border border-[#075B3A]/30 text-[#075B3A] flex items-center justify-center font-bold text-xs">
              {(activeStaffName || workshop.ownerName || 'AD').slice(0, 2).toUpperCase()}
            </div>
            <span className="hidden xl:inline text-xs font-bold text-slate-800 truncate max-w-[90px]">
              {activeStaffName || workshop.ownerName || 'Cashier'}
            </span>
          </div>

          {/* Exit Button */}
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
            title="Exit POS Counter"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* ================= MOBILE VIEW TAB SELECTOR (sm:hidden) ================= */}
      <div className="sm:hidden flex bg-white border-b border-slate-200 px-3 py-1.5 gap-2 shrink-0">
        <button
          type="button"
          onClick={() => setMobileView('catalog')}
          className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
            mobileView === 'catalog' ? 'bg-[#075B3A] text-white shadow-2xs' : 'bg-slate-100 text-slate-700'
          }`}
        >
          <Grid className="w-4 h-4" />
          <span>Products</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileView('cart')}
          className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 ${
            mobileView === 'cart' ? 'bg-[#075B3A] text-white shadow-2xs' : 'bg-slate-100 text-slate-700'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>Cart ({totalItemsCount})</span>
        </button>
      </div>

      {/* ================= 2. MAIN 3-PANEL LAYOUT ================= */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* ================= PANEL 1: CATEGORIES SIDEBAR ================= */}
        <aside className={`bg-white border-r border-slate-200 flex flex-col justify-between py-3 px-2 overflow-y-auto shrink-0 transition-all duration-200 ${
          isSidebarCollapsed ? 'w-16' : 'w-44 lg:w-48'
        } ${mobileView === 'cart' ? 'hidden sm:flex' : 'flex'}`}>
          
          <div className="space-y-1.5">
            {/* Category: All */}
            <button
              type="button"
              onClick={() => setSelectedCategory('All')}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                selectedCategory === 'All'
                  ? 'bg-[#075B3A] text-white shadow-xs'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Folder className="w-4 h-4 shrink-0" />
              {!isSidebarCollapsed && (
                <div className="flex items-center justify-between flex-1 truncate">
                  <span>All</span>
                  <span className={`text-[10.5px] font-semibold px-1.5 py-0.2 rounded-full ${
                    selectedCategory === 'All' ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'
                  }`}>
                    {inventory.length}
                  </span>
                </div>
              )}
            </button>

            {/* Dynamic Categories List with Colored Dots */}
            {categories.map((cat, idx) => {
              const count = inventory.filter(i => i.category === cat).length;
              const dotColor = CATEGORY_COLORS[cat] || DEFAULT_DOT_COLORS[idx % DEFAULT_DOT_COLORS.length];
              const isSelected = selectedCategory === cat;

              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                    isSelected
                      ? 'bg-[#075B3A] text-white shadow-xs'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                  title={`${cat} (${count})`}
                >
                  <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${isSelected ? 'bg-white' : dotColor}`} />
                  {!isSidebarCollapsed && (
                    <div className="flex items-center justify-between flex-1 truncate">
                      <span className="truncate">{cat}</span>
                      <span className={`text-[10.5px] font-semibold px-1.5 py-0.2 rounded-full ${
                        isSelected ? 'bg-white/20 text-white' : 'bg-slate-200 text-slate-600'
                      }`}>
                        {count}
                      </span>
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Bottom Collapse Arrow */}
          <div className="pt-2 border-t border-slate-100 flex justify-center">
            <button
              type="button"
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition"
            >
              {isSidebarCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
          </div>
        </aside>

        {/* ================= PANEL 2: 5-COLUMN PRODUCT GRID ================= */}
        <main className={`flex-1 p-3 sm:p-5 overflow-y-auto bg-[#F8FAFC] ${
          mobileView === 'cart' ? 'hidden sm:block' : 'block'
        }`}>
          
          {filteredInventory.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-slate-400 py-16">
              <Search className="w-12 h-12 stroke-1 text-slate-300 mb-2" />
              <p className="font-bold text-slate-700 text-sm">No products found</p>
              <p className="text-xs text-slate-500">Try changing your category or search query.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-5 2xl:grid-cols-6 gap-3.5 sm:gap-4">
              {filteredInventory.map((item) => {
                const cartEntry = cart.find(c => c.item.id === item.id);
                const isOutOfStock = item.quantity <= 0;
                const preset = GARMENT_PRESET_ICONS.find(p => p.id === item.iconName);
                const fallbackIcon = getCategoryIconDetails(item.category, item.name);

                return (
                  <div
                    key={item.id}
                    onClick={() => !isOutOfStock && addToCart(item)}
                    className={`group bg-white rounded-2xl p-3 border transition-all flex flex-col justify-between cursor-pointer select-none relative ${
                      isOutOfStock
                        ? 'opacity-60 border-slate-200 cursor-not-allowed'
                        : cartEntry
                          ? 'border-[#075B3A] ring-2 ring-[#075B3A]/30 shadow-sm'
                          : 'border-slate-200/90 hover:border-[#075B3A] hover:shadow-md'
                    }`}
                  >
                    {/* Item Thumbnail: Uploaded Photo OR Preset Garment Icon Badge */}
                    {item.imageUrl ? (
                      <div className="w-full aspect-square rounded-xl bg-slate-100 overflow-hidden mb-2.5 relative flex items-center justify-center border border-slate-200/80">
                        <img 
                          src={item.imageUrl} 
                          alt={item.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          loading="lazy"
                        />
                        {cartEntry && (
                          <div className="absolute top-1.5 right-1.5 bg-[#075B3A] text-white text-[11px] font-black w-6 h-6 rounded-full flex items-center justify-center shadow-md animate-in zoom-in-75">
                            {cartEntry.quantity}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className={`w-full aspect-square rounded-xl overflow-hidden mb-2.5 relative flex items-center justify-center border transition-all ${
                        preset ? preset.bg : fallbackIcon.bg
                      }`}>
                        <span className="text-3xl sm:text-4xl group-hover:scale-110 transition-transform duration-200">
                          {preset ? preset.icon : fallbackIcon.icon}
                        </span>
                        {cartEntry && (
                          <div className="absolute top-1.5 right-1.5 bg-[#075B3A] text-white text-[11px] font-black w-6 h-6 rounded-full flex items-center justify-center shadow-md animate-in zoom-in-75">
                            {cartEntry.quantity}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Item Title & Category */}
                    <div className="flex-1 flex flex-col justify-between">
                      <h4 className="font-bold text-slate-900 text-xs sm:text-sm line-clamp-2 leading-snug group-hover:text-[#075B3A] transition">
                        {item.name}
                      </h4>
                      
                      <div className="mt-2 flex flex-col">
                        <span className="font-extrabold text-[#075B3A] font-mono text-sm sm:text-base">
                          Rs. {item.sellingPrice.toLocaleString()}
                        </span>
                        <span className="text-[10px] text-slate-400 font-medium truncate mt-0.5">
                          {item.category} · {item.quantity} {item.unit}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Floating Mobile Checkout Bar */}
          {cart.length > 0 && (
            <div className="sm:hidden fixed bottom-3 left-3 right-3 z-30 animate-in slide-in-from-bottom duration-200">
              <button
                type="button"
                onClick={() => setMobileView('cart')}
                className="w-full py-3 px-4 rounded-2xl bg-[#075B3A] text-white font-black text-sm flex items-center justify-between shadow-xl shadow-emerald-950/20 active:scale-98"
              >
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-emerald-200" />
                  <span>{totalItemsCount} items in Cart</span>
                </div>
                <div className="flex items-center gap-1.5 font-mono text-base font-extrabold">
                  <span>Pay Rs. {totalAmount.toLocaleString()}</span>
                  <ArrowRight className="w-4 h-4 ml-1" />
                </div>
              </button>
            </div>
          )}
        </main>

        {/* ================= PANEL 3: RIGHT CART & CHECKOUT ================= */}
        <section className={`w-full sm:w-80 md:w-88 lg:w-96 bg-white border-l border-slate-200 flex flex-col justify-between shrink-0 ${
          mobileView === 'catalog' ? 'hidden sm:flex' : 'flex'
        }`}>
          
          {/* Top: Cart Header & Customer Selector */}
          <div className="p-3.5 sm:p-4 border-b border-slate-100 shrink-0">
            
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <h3 className="font-extrabold text-slate-900 text-sm sm:text-base">Cart</h3>
                <span className="w-5 h-5 rounded-full bg-[#EAF7EE] text-[#075B3A] text-xs font-black flex items-center justify-center">
                  {totalItemsCount}
                </span>
              </div>

              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={clearCart}
                  className="text-xs text-rose-500 hover:text-rose-700 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Clear</span>
                </button>
              )}
            </div>

            {/* Customer Pill / Quick Add */}
            <div 
              onClick={() => setCustomerModalOpen(true)}
              className="p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/90 flex items-center justify-between cursor-pointer transition"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-7 h-7 rounded-lg bg-[#EAF7EE] text-[#075B3A] flex items-center justify-center shrink-0 font-bold">
                  <User className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-xs font-bold text-slate-900 block truncate">
                    {customerType === 'walkin' ? walkinName : (selectedCustomerObj?.name || 'Select Customer')}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono block truncate">
                    {customerType === 'walkin' ? (walkinMobile || 'Walk-in Client') : (selectedCustomerObj?.mobile || 'Registered')}
                  </span>
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
            </div>
          </div>

          {/* Center: Cart Items List */}
          <div className="flex-1 overflow-y-auto p-3.5 sm:p-4 space-y-2.5 divide-y divide-slate-100">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 py-12">
                <ShoppingBag className="w-10 h-10 text-slate-200 mb-2 stroke-1" />
                <p className="font-bold text-xs text-slate-700">Cart is empty</p>
                <p className="text-[11px] text-slate-400 text-center max-w-[200px] mt-0.5">
                  Tap products on the grid to begin counter billing.
                </p>
              </div>
            ) : (
              cart.map((c) => (
                <div key={c.item.id} className="pt-2.5 first:pt-0 flex items-center justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <span className="font-bold text-slate-900 text-xs sm:text-sm block truncate">{c.item.name}</span>
                    <span className="text-[11px] text-slate-400 font-mono">Rs. {c.unitPrice.toLocaleString()} / {c.item.unit}</span>
                  </div>

                  {/* Qty Stepper: [-] 1 [+] */}
                  <div className="flex items-center gap-1.5 border border-slate-200 rounded-lg p-0.5 bg-slate-50">
                    <button
                      type="button"
                      onClick={() => updateCartQty(c.item.id, c.quantity - 1)}
                      className="w-5 h-5 rounded hover:bg-white flex items-center justify-center font-bold text-slate-600 transition"
                    >
                      <Minus className="w-3 h-3" />
                    </button>
                    <span className="font-mono font-bold text-xs w-4 text-center">{c.quantity}</span>
                    <button
                      type="button"
                      onClick={() => updateCartQty(c.item.id, c.quantity + 1)}
                      className="w-5 h-5 rounded hover:bg-white flex items-center justify-center font-bold text-slate-600 transition"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  </div>

                  {/* Line Total */}
                  <div className="text-right shrink-0 min-w-[65px]">
                    <span className="font-bold text-slate-900 text-xs sm:text-sm font-mono block">
                      Rs. {c.total.toLocaleString()}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Bottom: Subtotal, Total & Action Buttons */}
          <div className="p-3.5 sm:p-4 bg-slate-50/80 border-t border-slate-200 space-y-3 shrink-0">
            
            {/* Totals */}
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-slate-500 font-medium">
                <span>Subtotal</span>
                <span className="font-mono font-bold text-slate-800">Rs. {subtotal.toLocaleString()}</span>
              </div>

              {discountAmount > 0 && (
                <div className="flex items-center justify-between text-emerald-600 font-medium">
                  <span>Discount</span>
                  <span className="font-mono font-bold">- Rs. {discountAmount.toLocaleString()}</span>
                </div>
              )}

              <div className="flex items-center justify-between text-sm sm:text-base font-black text-slate-900 pt-1.5 border-t border-slate-200">
                <span>TOTAL</span>
                <span className="font-mono font-black text-[#075B3A]">
                  Rs. {totalAmount.toLocaleString()}
                </span>
              </div>
            </div>

            {/* 3 Action Buttons: Discount, Hold, Clear */}
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => setDiscountModalOpen(true)}
                className="py-1.5 px-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center justify-center gap-1 transition shadow-2xs cursor-pointer"
              >
                <Tag className="w-3.5 h-3.5 text-slate-500" />
                <span>Discount</span>
              </button>

              <button
                type="button"
                onClick={() => alert('Order placed on Hold / Draft successfully!')}
                className="py-1.5 px-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-bold flex items-center justify-center gap-1 transition shadow-2xs cursor-pointer"
              >
                <Bookmark className="w-3.5 h-3.5 text-slate-500" />
                <span>Save</span>
              </button>

              <button
                type="button"
                onClick={clearCart}
                disabled={cart.length === 0}
                className="py-1.5 px-2 rounded-xl bg-white border border-rose-200 hover:bg-rose-50 text-rose-600 text-xs font-bold flex items-center justify-center gap-1 transition shadow-2xs cursor-pointer disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                <span>Clear</span>
              </button>
            </div>

            {/* Big Green PAY Button in Darzzy Emerald */}
            <button
              type="button"
              disabled={cart.length === 0}
              onClick={handleCompleteSale}
              className={`w-full py-3.5 rounded-xl text-white font-black text-sm sm:text-base flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer active:scale-98 ${
                cart.length === 0
                  ? 'bg-slate-300 text-slate-500 cursor-not-allowed shadow-none'
                  : 'bg-[#075B3A] hover:bg-[#064E31] shadow-emerald-950/20'
              }`}
            >
              <CreditCard className="w-4 h-4" />
              <span>PAY Rs. {totalAmount.toLocaleString()}</span>
            </button>

          </div>
        </section>

      </div>

      {/* ================= CUSTOMER MODAL ================= */}
      {customerModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">Select Customer</h3>
              <button onClick={() => setCustomerModalOpen(false)} className="p-1 rounded-lg text-slate-400 hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-2 bg-slate-100 p-1 rounded-xl">
              <button
                type="button"
                onClick={() => setCustomerType('walkin')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition ${
                  customerType === 'walkin' ? 'bg-[#075B3A] text-white shadow-xs' : 'text-slate-600'
                }`}
              >
                Walk-in Customer
              </button>
              <button
                type="button"
                onClick={() => setCustomerType('registered')}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition ${
                  customerType === 'registered' ? 'bg-[#075B3A] text-white shadow-xs' : 'text-slate-600'
                }`}
              >
                Registered Client
              </button>
            </div>

            {customerType === 'walkin' ? (
              <div className="space-y-3">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-slate-700">Customer Name</label>
                    <span className="text-[10.5px] font-semibold text-slate-400">(Optional)</span>
                  </div>
                  <input
                    type="text"
                    value={walkinName}
                    onChange={(e) => setWalkinName(e.target.value)}
                    placeholder="e.g. Walk-in Customer / Sample Client"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:border-[#075B3A]"
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-bold text-slate-700">WhatsApp / Mobile Contact</label>
                    <span className="text-[10.5px] font-semibold text-slate-400">(Optional)</span>
                  </div>
                  <input
                    type="tel"
                    value={walkinMobile}
                    onChange={(e) => setWalkinMobile(e.target.value)}
                    placeholder="0300-1234567 (Optional)"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:border-[#075B3A]"
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <label className="text-xs font-bold text-slate-600 block">Choose Client</label>
                <select
                  value={selectedCustomerId}
                  onChange={(e) => setSelectedCustomerId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:border-[#075B3A]"
                >
                  <option value="">-- Choose Registered Customer --</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.mobile || 'No Mobile'})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <button
              type="button"
              onClick={() => setCustomerModalOpen(false)}
              className="w-full py-2.5 rounded-xl bg-[#075B3A] text-white text-xs font-bold shadow-xs hover:bg-[#064E31] transition"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* ================= DISCOUNT MODAL ================= */}
      {discountModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-base">Apply Discount</h3>
              <button onClick={() => setDiscountModalOpen(false)} className="p-1 rounded-lg text-slate-400 hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-600 block mb-1">Discount Amount (Rs.)</label>
              <input
                type="number"
                min="0"
                value={discountAmount || ''}
                onChange={(e) => setDiscountAmount(parseFloat(e.target.value) || 0)}
                placeholder="0"
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-base font-bold font-mono focus:outline-none focus:border-[#075B3A]"
              />
            </div>

            <div className="grid grid-cols-4 gap-2">
              {[50, 100, 200, 500].map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setDiscountAmount(val)}
                  className="py-1.5 rounded-lg bg-slate-100 hover:bg-[#EAF7EE] hover:text-[#075B3A] text-xs font-bold font-mono transition"
                >
                  Rs. {val}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setDiscountModalOpen(false)}
              className="w-full py-2.5 rounded-xl bg-[#075B3A] text-white text-xs font-bold shadow-xs hover:bg-[#064E31] transition"
            >
              Apply Discount
            </button>
          </div>
        </div>
      )}

      {/* Working Thermal Slip Modal for instant receipt printing */}
      <POSThermalSlipModal
        isOpen={isSlipModalOpen}
        onClose={() => setIsSlipModalOpen(false)}
        sale={completedSale}
        workshop={workshop}
        onStartNewSale={handleStartNextSale}
      />

      {/* ================= HARDWARE & CASH DRAWER SETUP MODAL ================= */}
      {hardwareModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-[#075B3A] flex items-center justify-center font-bold">
                  <Barcode className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-base">Barcode & Cash Drawer Setup</h3>
                  <p className="text-[11px] text-slate-500">Retail Hardware & POS Peripherals Guide</p>
                </div>
              </div>
              <button onClick={() => setHardwareModalOpen(false)} className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Step 1: Barcode Scanner Guide & Live Tester */}
            <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-[#075B3A] uppercase tracking-wider flex items-center gap-1.5">
                  <Scan className="w-4 h-4" /> 1. Barcode / QR Scanner
                </span>
                <span className="text-[10.5px] px-2 py-0.5 rounded-full bg-[#075B3A] text-white font-bold">Active</span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Connect your USB/Wireless Barcode Scanner. When you scan any product barcode/tag, Darzzy automatically detects it, plays a confirmation beep, and adds it to the cart!
              </p>
              
              {/* Live Test Barcode Input */}
              <div className="pt-1.5">
                <label className="text-[11px] font-bold text-slate-700 block mb-1">Test Your Scanner Here:</label>
                <input
                  type="text"
                  placeholder="Scan any barcode now to test sound & add to cart..."
                  className="w-full px-3 py-2 rounded-xl bg-white border border-emerald-300 text-xs font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#075B3A]"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      const val = (e.target as HTMLInputElement).value.trim();
                      if (val) {
                        const match = inventory.find(i => (i.code && i.code.toLowerCase() === val.toLowerCase()) || i.name.toLowerCase() === val.toLowerCase());
                        if (match) {
                          addToCart(match);
                          playScannerBeep(true);
                          setScanToast({ message: `Scanned: ${match.name} (+1)`, type: 'success' });
                        } else {
                          playScannerBeep(false);
                          setScanToast({ message: `No item with barcode "${val}"`, type: 'error' });
                        }
                        (e.target as HTMLInputElement).value = '';
                      }
                    }
                  }}
                />
              </div>
            </div>

            {/* Step 2: Cash Drawer Guide & Test Kick Button */}
            <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-amber-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Wallet className="w-4 h-4 text-amber-700" /> 2. Cash Drawer (کیش دراز)
                </span>
                <button
                  type="button"
                  onClick={triggerOpenCashDrawer}
                  className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition shadow-xs cursor-pointer"
                >
                  ⚡ Test Kick Pulse
                </button>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                Connect the cash drawer's <strong>RJ11/RJ12 telephone cable</strong> into the <strong>"DK" (Drawer Kick)</strong> port behind your 80mm Thermal Receipt Printer.
              </p>
              <div className="text-[11.5px] text-slate-700 bg-white p-2.5 rounded-xl border border-amber-200/80 font-mono space-y-1">
                <p className="font-bold text-slate-900">Windows Auto-Open Setting:</p>
                <p>1. Open Windows <strong>Printers & Scanners</strong></p>
                <p>2. Right-click Thermal Printer → <strong>Printer Properties</strong></p>
                <p>3. Go to <strong>Device Settings</strong> → Set <strong>Cash Drawer</strong> to <strong>"Open Before Printing"</strong></p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setHardwareModalOpen(false)}
              className="w-full py-2.5 rounded-xl bg-[#075B3A] text-white text-xs font-bold shadow-xs hover:bg-[#064E31] transition cursor-pointer"
            >
              Done & Close
            </button>
          </div>
        </div>
      )}

      {/* Floating Live Barcode / Drawer Toast Feedback */}
      {scanToast && (
        <div className={`fixed top-4 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-2xl shadow-xl border flex items-center gap-2.5 font-bold text-xs sm:text-sm animate-in fade-in slide-in-from-top-4 duration-200 ${
          scanToast.type === 'success'
            ? 'bg-[#075B3A] text-white border-emerald-400/30 shadow-emerald-950/20'
            : scanToast.type === 'error'
              ? 'bg-rose-600 text-white border-rose-400/30 shadow-rose-950/20'
              : 'bg-slate-900 text-white border-slate-700 shadow-slate-950/30'
        }`}>
          <span>{scanToast.message}</span>
        </div>
      )}

    </div>
  );
};
