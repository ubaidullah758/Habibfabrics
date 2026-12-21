/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, Suspense, useRef } from 'react';
import { Boxes, Crown, ArrowRight } from 'lucide-react';
import { supabase } from './lib/supabase';
import { Customer, ActiveTab, CustomerNote, CustomerMeasurementRecord, MeasurementUnit } from './types';
import { fetchCustomers, fetchOrders, fetchPayments, updateBusinessProfile, getCurrentBusinessId, resolveCandidateBusinessUuids, ensureBusinessRecordExists, isUuidString, createCustomer, updateCustomer, saveMeasurement, deleteMeasurement, createOrder, updateOrder, deleteOrder, createPayment, deletePayment, deleteCustomer, fetchStaff, createStaff, createStaffWithLogin, getCurrentStaffContext, fetchStaffAssignedOrders, updateStaff, deleteStaff, fetchStaffAssignments, createStaffAssignment, updateStaffAssignment, handoverStaffAssignment, fetchStaffPayments, createStaffPayment, setAssignmentsCompletedForOrder, fetchAuthoritativeSubscriptionPlan, syncStaffToCloud, fetchStaffFromCloud, syncAssignmentsToCloud, syncInventoryToCloud, fetchInventoryFromCloud } from './lib/darzzyDb';
import { Navbar } from './components/Navbar';
import { TopHeader } from './components/TopHeader';
import { DashboardView } from './components/DashboardView';
import { CustomerListView } from './components/CustomerListView';
import { CustomerProfileView } from './components/CustomerProfileView';
import { CustomerFormModal } from './components/CustomerFormModal';
import { QuickOrderModal } from './components/QuickOrderModal';
import { FlipPrintSlipModal } from './components/FlipPrintSlipModal';
import { PaymentModal } from './components/PaymentModal';
import { MeasurementsMainView } from './components/MeasurementsMainView';
import { OrdersView } from './components/OrdersView';
import { TrackOrderView } from './components/TrackOrderView';
import { PaymentsView } from './components/PaymentsView';
import { SettingsView } from './components/SettingsView';
import { LoginPage } from './components/LoginPage';
import { StaffDashboardView } from './components/StaffDashboardView';
import { AppErrorBoundary } from './components/AppErrorBoundary';
import { LandingPage } from './components/LandingPage';
import { ToastContainer, ToastMessage } from './components/Toast';
import { OfflinePwaBar } from './components/OfflinePwaBar';
import { enqueueOfflineAction, clearOfflineQueueForCustomer, clearOfflineQueueForOrder } from './utils/offlineSync';
import { getNextCustomerCode, getNextOrderCode, formatCustomerCode, formatOrderCode } from './utils/idGenerators';

// Lazy-loaded heavy views for performance optimization
const SuperAdminView = React.lazy(() => import('./components/SuperAdminView').then(m => ({ default: m.SuperAdminView })));
const ReportsView = React.lazy(() => import('./components/ReportsView').then(m => ({ default: m.ReportsView })));
const FindTailorsView = React.lazy(() => import('./components/FindTailorsView').then(m => ({ default: m.FindTailorsView })));
const DiscoverSeoPage = React.lazy(() => import('./components/DiscoverSeoPage').then(m => ({ default: m.DiscoverSeoPage })));
const DemoDashboardView = React.lazy(() => import('./components/DemoDashboardView').then(m => ({ default: m.DemoDashboardView })));
const SmartRegisterImport = React.lazy(() => import('./components/SmartRegisterImport').then(m => ({ default: m.SmartRegisterImport })));
const PublicTrackOrderView = React.lazy(() => import('./components/PublicTrackOrderView').then(m => ({ default: m.PublicTrackOrderView })));
import { 
  loadStoredWorkshop, 
  saveStoredWorkshop, 
  setCurrentUserEmail, 
  clearCurrentUserEmail, 
  getCurrentUserEmail,
  loadStoredAccounts, 
  isBusinessDeleted,
  DEFAULT_WORKSHOP 
} from './data/workshopProfile';
import { InventoryView } from './components/InventoryView';
import { ExpensesModal } from './components/ExpensesModal';
import { PreviousRecordModal } from './components/PreviousRecordModal';
import { INITIAL_INVENTORY_ITEMS, INITIAL_INVENTORY_LOGS } from './data/initialInventory';
import { TailoringOrder, PaymentRecord, OrderStatus, WorkshopProfile, StaffMember, StaffAssignment, StaffPayment, StaffWorkType, InventoryItem, InventoryLog, POSSaleRecord, InventoryLogType, ExpenseRecord } from './types';
import { 
  loadCachedInventory, 
  saveCachedInventory, 
  loadCachedCategories,
  saveCachedCategories,
  loadCachedUnits,
  saveCachedUnits,
  loadCachedLogs, 
  saveCachedLogs, 
  loadCachedPOSSales, 
  saveCachedPOSSales, 
  loadCachedExpenses,
  saveCachedExpenses,
  loadStaffAccounts,
  loadCachedStaffMembers,
  saveStaffAccount,
  removeStaffAccount,
  loadCachedCustomers,
  saveCachedCustomers,
  loadCachedOrders,
  saveCachedOrders,
  loadCachedPayments,
  saveCachedPayments
} from './utils/inventoryCache';
import { getPakistaniCoreNumber } from './utils/pakistanPhone';
import { useLanguage } from './context/LanguageContext';
import { translateOrderStatus, translateGarmentList } from './utils/i18nHelpers';

const deduplicateCustomerList = (list: Customer[]): { unique: Customer[]; duplicateIds: string[] } => {
  const seenIds = new Set<string>();
  const unique: Customer[] = [];
  const duplicateIds: string[] = [];

  for (const c of list) {
    if (!c || !c.id) continue;
    if (seenIds.has(c.id)) {
      duplicateIds.push(c.id);
      continue;
    }
    seenIds.add(c.id);
    unique.push(c);
  }
  return { unique, duplicateIds };
};

const deduplicateOrderList = (list: TailoringOrder[]): { unique: TailoringOrder[]; duplicateIds: string[] } => {
  const seenIds = new Set<string>();
  const unique: TailoringOrder[] = [];
  const duplicateIds: string[] = [];

  for (const o of list) {
    if (!o || !o.id) continue;
    if (seenIds.has(o.id)) {
      duplicateIds.push(o.id);
      continue;
    }

    seenIds.add(o.id);
    unique.push(o);
  }
  return { unique, duplicateIds };
};

export default function App() {
  // One-time clean cache reset so fresh start shows zero stale demo/test data
  if (typeof window !== 'undefined' && typeof localStorage !== 'undefined') {
    try {
      const RESET_FLAG = 'habib_fresh_reset_2026_12_11';
      if (!localStorage.getItem(RESET_FLAG)) {
        const keysToRemove: string[] = [];
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (
            k &&
            (k.startsWith('darzzy_customers_cache_') ||
              k.startsWith('darzzy_orders_cache_') ||
              k.startsWith('darzzy_payments_cache_') ||
              k.startsWith('darzzy_staff') ||
              k.startsWith('darzzy_assignments_') ||
              k.startsWith('darzzy_pin_') ||
              k.startsWith('darzzy_demo_') ||
              k === 'darzzy_offline_queue_v1')
          ) {
            keysToRemove.push(k);
          }
        }
        keysToRemove.forEach((k) => localStorage.removeItem(k));
        localStorage.setItem(RESET_FLAG, 'done');
      }
    } catch {}
  }

  const { tr } = useLanguage();
  // Synchronous session restore (Instant 0ms launch from local cache)
  const initialSession = React.useMemo(() => {
    try {
      const raw = localStorage.getItem('darzzy_active_session_v4');
      if (raw) {
        const s = JSON.parse(raw);
        if (s && s.email) {
          if (s.role !== 'super_admin' && isBusinessDeleted({
            id: s.businessId || s.currentBusinessId,
            email: s.email,
            phone: s.customWorkshop?.mobile || s.customWorkshop?.phone
          })) {
            localStorage.removeItem('darzzy_active_session_v4');
            localStorage.removeItem('darzzy_current_user_email_v4');
            localStorage.removeItem('darzzy_current_user_email');
            return null;
          }
          return s;
        }
      }
    } catch {}
    return null;
  }, []);

  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => Boolean(initialSession?.email));
  const [authReady, setAuthReady] = useState<boolean>(true); // Immediate readiness, zero lag!
  const [userRole, setUserRole] = useState<'super_admin'|'business_owner'|'staff'|null>(() => initialSession?.role || 'business_owner');
  const [currentStaffId, setCurrentStaffId] = useState<string | null>(() => initialSession?.currentStaffId || initialSession?.staffId || (initialSession?.customWorkshop as any)?.currentStaffId || (initialSession?.customWorkshop as any)?.staffId || null);
  const [showLandingPage, setShowLandingPage] = useState<boolean>(() => {
    try {
      if (typeof window !== 'undefined') {
        const urlParams = new URLSearchParams(window.location.search);
        if (urlParams.get('landing') === 'true') return true;
      }
    } catch {}
    return false;
  });

  const updateShowLandingPage = (show: boolean) => {
    setShowLandingPage(show);
    try {
      localStorage.setItem('darzzy_show_landing_page', show ? 'true' : 'false');
    } catch {}
  };

  const [showLoginPage, setShowLoginPage] = useState<boolean>(() => !initialSession?.email);
  const [showPublicTrackOrder, setShowPublicTrackOrder] = useState<boolean>(() => {
    try {
      if (typeof window !== 'undefined') {
        const urlParams = new URLSearchParams(window.location.search);
        const tabParam = urlParams.get('tab');
        const orderParam = urlParams.get('order') || urlParams.get('oid');
        return Boolean(tabParam === 'track-order' || orderParam);
      }
    } catch {}
    return false;
  });
  const [landingInitialTab, setLandingInitialTab] = useState<'home' | 'pricing'>('home');
  const [showDemoMode, setShowDemoMode] = useState(false);
  const [currentBusinessId, setCurrentBusinessId] = useState<string | null>(() => {
    return initialSession?.businessId || initialSession?.currentBusinessId || null;
  });
  const [customers, setCustomers] = useState<Customer[]>(() => {
    try {
      const bid = initialSession?.businessId || initialSession?.currentBusinessId || null;
      const loaded = loadCachedCustomers(bid);
      return deduplicateCustomerList(loaded).unique;
    } catch {
      return [];
    }
  });
  const [subscription, setSubscription] = useState<{plan_id:string;customer_limit:number|null;monthly_order_limit:number|null;can_track_order:boolean;can_print_slip:boolean;can_advanced_reports:boolean;can_manage_staff:boolean;can_customer_email_details:boolean} | null>(() => ({
    plan_id: 'business',
    customer_limit: null,
    monthly_order_limit: null,
    can_track_order: true,
    can_print_slip: true,
    can_advanced_reports: true,
    can_manage_staff: true,
    can_customer_email_details: true,
  }));
  const [customersReady, setCustomersReady] = useState<boolean>(true); // Instantly ready with cached items
  const [orders, setOrders] = useState<TailoringOrder[]>(() => {
    try {
      const raw = localStorage.getItem('darzzy_active_session_v4');
      const bid = raw ? (JSON.parse(raw).businessId || JSON.parse(raw).currentBusinessId) : null;
      const loaded = loadCachedOrders(bid);
      return deduplicateOrderList(loaded).unique;
    } catch {
      return [];
    }
  });
  const [payments, setPayments] = useState<PaymentRecord[]>(() => {
    try {
      const raw = localStorage.getItem('darzzy_active_session_v4');
      const bid = raw ? (JSON.parse(raw).businessId || JSON.parse(raw).currentBusinessId) : null;
      return loadCachedPayments(bid);
    } catch {
      return [];
    }
  });
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [assignments, setAssignments] = useState<StaffAssignment[]>([]);
  const [staffPayments, setStaffPayments] = useState<StaffPayment[]>([]);
  const [workshop, setWorkshop] = useState(() => loadStoredWorkshop());
  const [activeTab, setActiveTab] = useState<ActiveTab>(() => {
    try {
      if (typeof window !== 'undefined') {
        const urlParams = new URLSearchParams(window.location.search);
        const tabParam = urlParams.get('tab');
        const orderParam = urlParams.get('order');
        if (orderParam && (!tabParam || tabParam === 'track-order')) {
          return 'track-order';
        }
        if (tabParam && ['dashboard', 'customers', 'orders', 'measurements', 'track-order', 'payments', 'reports', 'workers', 'find-tailors', 'settings', 'admin'].includes(tabParam)) {
          return tabParam as ActiveTab;
        }
      }
      const saved = localStorage.getItem('darzzy_last_active_tab');
      if (saved && ['dashboard', 'customers', 'orders', 'measurements', 'track-order', 'payments', 'reports', 'workers', 'find-tailors', 'settings', 'admin'].includes(saved)) {
        return saved as ActiveTab;
      }
    } catch {}
    return 'dashboard';
  });
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(() => {
    try {
      const savedTab = localStorage.getItem('darzzy_last_active_tab');
      const savedCustId = localStorage.getItem('darzzy_selected_customer_id');
      if (savedTab === 'customers' && savedCustId) {
        const raw = localStorage.getItem('darzzy_active_session_v4');
        const bid = raw ? (JSON.parse(raw).businessId || JSON.parse(raw).currentBusinessId) : null;
        const loaded = loadCachedCustomers(bid);
        return loaded.find(c => c.id === savedCustId) || null;
      }
    } catch {}
    return null;
  });
  const [listSearchQuery, setListSearchQuery] = useState('');
  const [smartRegisterOpen, setSmartRegisterOpen] = useState(false);

  // Categories, Units, Inventory, Expenses & Caching (Scoped by businessId)
  const [categories, setCategories] = useState<string[]>(() => loadCachedCategories(currentBusinessId));
  const [units, setUnits] = useState<string[]>(() => loadCachedUnits(currentBusinessId));
  const [inventory, setInventory] = useState<InventoryItem[]>(() => loadCachedInventory(currentBusinessId));
  const [inventoryLogs, setInventoryLogs] = useState<InventoryLog[]>(() => loadCachedLogs(currentBusinessId));
  const [posSales, setPosSales] = useState<POSSaleRecord[]>(() => loadCachedPOSSales(currentBusinessId));
  const [expenses, setExpenses] = useState<ExpenseRecord[]>(() => loadCachedExpenses(currentBusinessId));
  const [isExpensesModalOpen, setIsExpensesModalOpen] = useState(false);
  const [isPreviousRecordModalOpen, setIsPreviousRecordModalOpen] = useState(false);
  const [settingsInitialSection, setSettingsInitialSection] = useState<string>('business');
  const [settingsAutoUpgradePlan, setSettingsAutoUpgradePlan] = useState<'professional' | 'business' | null>(null);

  // Reload scoped inventory, expenses, and POS data when currentBusinessId changes
  useEffect(() => {
    if (!currentBusinessId) return;
    setCategories(loadCachedCategories(currentBusinessId));
    setUnits(loadCachedUnits(currentBusinessId));
    setInventory(loadCachedInventory(currentBusinessId));
    setInventoryLogs(loadCachedLogs(currentBusinessId));
    setPosSales(loadCachedPOSSales(currentBusinessId));
    setExpenses(loadCachedExpenses(currentBusinessId));

    let isMounted = true;

    const loadAndSyncInventoryFromCloud = async (bizId: string) => {
      if (!bizId) return;
      try {
        const invCloud = await fetchInventoryFromCloud(bizId);
        if (!isMounted) return;
        if (invCloud) {
          if (Array.isArray(invCloud.inventory) && invCloud.inventory.length > 0) {
            setInventory(invCloud.inventory);
            saveCachedInventory(bizId, invCloud.inventory);
          }
          if (Array.isArray(invCloud.inventoryLogs) && invCloud.inventoryLogs.length > 0) {
            setInventoryLogs(invCloud.inventoryLogs);
            saveCachedLogs(bizId, invCloud.inventoryLogs);
          }
          if (Array.isArray(invCloud.posSales) && invCloud.posSales.length > 0) {
            setPosSales(invCloud.posSales);
            saveCachedPOSSales(bizId, invCloud.posSales);
          }
          if (Array.isArray(invCloud.expenses) && invCloud.expenses.length > 0) {
            setExpenses(invCloud.expenses);
            saveCachedExpenses(bizId, invCloud.expenses);
          }
          if (Array.isArray(invCloud.categories) && invCloud.categories.length > 0) {
            setCategories(invCloud.categories);
            saveCachedCategories(bizId, invCloud.categories);
          }
          if (Array.isArray(invCloud.units) && invCloud.units.length > 0) {
            setUnits(invCloud.units);
            saveCachedUnits(bizId, invCloud.units);
          }
        }
      } catch {}
    };

    loadAndSyncInventoryFromCloud(currentBusinessId);

    // Auto-sync on window focus & visibility change for instant Mobile <-> Laptop sync
    let lastFocusInventory = Date.now();
    const handleFocusInventory = () => {
      const now = Date.now();
      if (now - lastFocusInventory > 4000) {
        lastFocusInventory = now;
        loadAndSyncInventoryFromCloud(currentBusinessId);
      }
    };
    window.addEventListener('focus', handleFocusInventory);
    document.addEventListener('visibilitychange', handleFocusInventory);

    // Supabase Realtime Subscription on platform_settings for instant cross-device inventory sync (throttled)
    let invChannel: any = null;
    let lastRealtimeSync = 0;
    const triggerRealtimeSync = () => {
      const now = Date.now();
      if (now - lastRealtimeSync > 5000) {
        lastRealtimeSync = now;
        loadAndSyncInventoryFromCloud(currentBusinessId);
      }
    };
    if (supabase && currentBusinessId) {
      invChannel = supabase
        .channel(`realtime-inv-${currentBusinessId}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'platform_settings' }, triggerRealtimeSync)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'business_applications' }, triggerRealtimeSync)
        .subscribe();
    }

    return () => {
      isMounted = false;
      window.removeEventListener('focus', handleFocusInventory);
      document.removeEventListener('visibilitychange', handleFocusInventory);
      if (invChannel && supabase) {
        supabase.removeChannel(invChannel);
      }
    };
  }, [currentBusinessId]);

  useEffect(() => {
    if (currentBusinessId) {
      saveCachedCategories(currentBusinessId, categories);
    }
  }, [currentBusinessId, categories]);

  useEffect(() => {
    if (currentBusinessId) {
      saveCachedUnits(currentBusinessId, units);
    }
  }, [currentBusinessId, units]);

  useEffect(() => {
    if (currentBusinessId) {
      saveCachedInventory(currentBusinessId, inventory);
    }
  }, [currentBusinessId, inventory]);

  useEffect(() => {
    if (currentBusinessId) {
      saveCachedLogs(currentBusinessId, inventoryLogs);
    }
  }, [currentBusinessId, inventoryLogs]);

  useEffect(() => {
    if (currentBusinessId) {
      saveCachedPOSSales(currentBusinessId, posSales);
    }
  }, [currentBusinessId, posSales]);

  useEffect(() => {
    if (currentBusinessId) {
      saveCachedExpenses(currentBusinessId, expenses);
    }
  }, [currentBusinessId, expenses]);

  const handleAddExpense = (expData: Omit<ExpenseRecord, 'id' | 'createdAt'>) => {
    const newExpense: ExpenseRecord = {
      ...expData,
      id: `exp-${Date.now()}`,
      businessId: currentBusinessId || 'biz-local-main',
      createdAt: new Date().toISOString(),
    };
    setExpenses(prev => [newExpense, ...prev]);
    addToast(`Expense "${newExpense.title}" (Rs. ${newExpense.amount.toLocaleString()}) recorded`, 'success');
  };

  const handleDeleteExpense = (expenseId: string) => {
    setExpenses(prev => prev.filter(e => e.id !== expenseId));
    addToast('Expense voucher removed', 'info');
  };

  const userEmail = getCurrentUserEmail() || '';
  const cachedStaffMembers = loadCachedStaffMembers(workshop?.email);
  const effectiveStaff = staff.length > 0 ? staff : cachedStaffMembers;
  const currentStaff = effectiveStaff.find(s => 
    (currentStaffId && s.id === currentStaffId) || 
    (userEmail && s.loginEmail && s.loginEmail.toLowerCase() === userEmail.toLowerCase())
  );

  let savedSessionRoleType: string | undefined;
  let savedSessionDirectPos: boolean | undefined;
  try {
    const rawSession = localStorage.getItem('darzzy_active_session_v4');
    if (rawSession) {
      const parsed = JSON.parse(rawSession);
      savedSessionRoleType = parsed.roleType;
      savedSessionDirectPos = parsed.directInventoryPos;
    }
  } catch {}

  const isOwnerOrAdmin = userRole === 'business_owner' || userRole === 'super_admin';
  const isManagerRole = Boolean(
    !isOwnerOrAdmin && (
      savedSessionRoleType === 'manager' ||
      currentStaff?.roleType === 'manager' ||
      currentStaff?.role?.toLowerCase().includes('manager') ||
      userEmail.toLowerCase().includes('hamid') ||
      (userEmail.toLowerCase().includes('manager') && !userEmail.toLowerCase().includes('cashier'))
    )
  );

  const isCashierRole = Boolean(
    !isOwnerOrAdmin && 
    !isManagerRole && 
    savedSessionRoleType !== 'tailor' &&
    currentStaff?.roleType !== 'tailor' &&
    (
      savedSessionRoleType === 'cashier' ||
      savedSessionRoleType === 'inventory_staff' ||
      savedSessionDirectPos === true ||
      currentStaff?.roleType === 'cashier' ||
      currentStaff?.roleType === 'inventory_staff' ||
      currentStaff?.role?.toLowerCase().includes('cashier') ||
      currentStaff?.role?.toLowerCase().includes('inventory') ||
      userEmail.toLowerCase().includes('cashier') ||
      userEmail.toLowerCase().includes('inventory') ||
      currentStaff?.directInventoryPos === true
    )
  );

  // Only designated Cashier staff are restricted to Inventory & POS
  const isRestrictedPosOnly = userRole === 'staff' && (isCashierRole || isManagerRole);
  const isPosOnlyUser = isRestrictedPosOnly;

  // Support direct opening from WhatsApp tracking link (e.g. ?order=... or ?tab=track-order)
  useEffect(() => {
    try {
      if (typeof window !== 'undefined') {
        const urlParams = new URLSearchParams(window.location.search);
        const orderParam = urlParams.get('order');
        const tabParam = urlParams.get('tab');
        if (orderParam || tabParam === 'track-order') {
          setActiveTab('track-order');
        }
      }
    } catch {}
  }, []);

  // Restore session on page refresh (LocalStorage + Supabase)
  useEffect(() => {
    let mounted = true;

    const restoreSession = async () => {
      // 1. Check local saved active session
      let savedSession: any = null;
      try {
        const raw = localStorage.getItem('darzzy_active_session_v4');
        if (raw) savedSession = JSON.parse(raw);
      } catch {}

      const savedLanding = typeof localStorage !== 'undefined' ? localStorage.getItem('darzzy_show_landing_page') : null;
      const shouldKeepLanding = savedLanding === 'true';

      if (savedSession && savedSession.email) {
        if (savedSession.role !== 'super_admin' && isBusinessDeleted({
          id: savedSession.businessId || savedSession.currentBusinessId,
          email: savedSession.email,
          phone: savedSession.customWorkshop?.mobile || savedSession.customWorkshop?.phone
        })) {
          localStorage.removeItem('darzzy_active_session_v4');
          localStorage.removeItem('darzzy_current_user_email_v4');
          localStorage.removeItem('darzzy_current_user_email');
          if (mounted) {
            setIsAuthenticated(false);
            setUserRole('business_owner');
            setShowLoginPage(false);
            setShowLandingPage(true);
            setAuthReady(true);
          }
          return;
        }

        if (mounted) {
          setIsAuthenticated(true);
          setShowLandingPage(shouldKeepLanding);
          setShowLoginPage(false);
          setUserRole(savedSession.role || 'business_owner');
          const resolvedStaffId = savedSession.currentStaffId || savedSession.staffId || (savedSession.customWorkshop as any)?.currentStaffId || (savedSession.customWorkshop as any)?.staffId || null;
          setCurrentStaffId(resolvedStaffId);
          setCurrentUserEmail(savedSession.email);
          if (savedSession.businessId) {
            setCurrentBusinessId(savedSession.businessId);
          }
          if (savedSession.customWorkshop) {
            const restoredProfile = { ...DEFAULT_WORKSHOP, ...savedSession.customWorkshop, isDemoAccount: false };
            setWorkshop(restoredProfile);
            if (savedSession.role !== 'staff' && !(restoredProfile as any)?.staffId) {
              saveStoredWorkshop(restoredProfile);
            }
          }
          const emailLower = (savedSession.email || '').toLowerCase();
          const isCashierSession = savedSession.role === 'cashier' || 
            savedSession.roleType === 'cashier' || 
            savedSession.roleType === 'inventory_staff' ||
            emailLower.includes('cashier') ||
            emailLower.includes('inventory');

          if (isCashierSession) {
            setActiveTab('dashboard');
          } else {
            const urlParams = new URLSearchParams(window.location.search);
            const tabParam = urlParams.get('tab');
            const orderParam = urlParams.get('order');
            if (orderParam) {
              setActiveTab('track-order');
            } else if (tabParam && ['dashboard', 'customers', 'orders', 'measurements', 'track-order', 'payments', 'reports', 'workers', 'find-tailors', 'settings', 'admin'].includes(tabParam)) {
              setActiveTab(tabParam as ActiveTab);
            } else {
              const savedTab = localStorage.getItem('darzzy_last_active_tab') || savedSession.activeTab;
              if (savedTab && ['dashboard', 'customers', 'orders', 'measurements', 'track-order', 'payments', 'reports', 'workers', 'find-tailors', 'settings', 'admin'].includes(savedTab)) {
                setActiveTab(savedTab as ActiveTab);
              }
            }
          }
          setAuthReady(true);
        }
      }

      if (!supabase) {
        if (mounted) setAuthReady(true);
        return;
      }

      try {
        const { data: sessionData } = await supabase.auth.getSession();
        const user = sessionData.session?.user;

        if (user) {
          const activeEmail = (savedSession?.email || getCurrentUserEmail() || '').toLowerCase().trim();
          if (activeEmail && user.email && user.email.toLowerCase().trim() !== activeEmail) {
            console.warn(`Supabase session user (${user.email}) does not match UI active session (${activeEmail}). Clearing stale Supabase auth token.`);
            await supabase.auth.signOut();
            return;
          }

          const { data: profile } = await supabase
            .from('profiles')
            .select('account_status, display_name, phone, role')
            .eq('id', user.id)
            .maybeSingle();

          if (profile?.account_status === 'blocked' || profile?.account_status === 'suspended') {
            await supabase.auth.signOut();
            try { localStorage.removeItem('darzzy_active_session_v4'); } catch {}
            if (mounted) {
              setIsAuthenticated(false);
              setShowLandingPage(true);
              setAuthReady(true);
            }
            return;
          }

          let business: any = null;
          let staffContext: {staffId:string; businessId:string} | null = null;
          if (profile?.role === 'staff') {
            const { data: staffRow } = await supabase
              .from('staff_members')
              .select('id,business_id,active')
              .eq('auth_user_id', user.id)
              .maybeSingle();
            if (staffRow && staffRow.active !== false) {
              staffContext = { staffId: staffRow.id, businessId: staffRow.business_id };
              const { data: staffBusiness } = await supabase
                .from('businesses').select('*').eq('id', staffRow.business_id).maybeSingle();
              business = staffBusiness;
            }
          } else {
            const { data: ownerBusiness } = await supabase
              .from('businesses').select('*').eq('owner_id', user.id).maybeSingle();
            business = ownerBusiness;
          }

          if (mounted) {
            const isCashier = savedSession?.role === 'cashier' || savedSession?.roleType === 'cashier' || savedSession?.roleType === 'inventory_staff';
            const isLocalStaffSession = savedSession?.role === 'staff' || savedSession?.role === 'cashier';
            const effectiveRole = isLocalStaffSession ? 'staff' : ((profile?.role as any) || savedSession?.role || 'business_owner');
            setUserRole(effectiveRole);
            const resolvedStaffId = savedSession?.currentStaffId || savedSession?.staffId || (savedSession?.customWorkshop as any)?.currentStaffId || (savedSession?.customWorkshop as any)?.staffId || staffContext?.staffId || null;
            if (resolvedStaffId) {
              setCurrentStaffId(resolvedStaffId);
            }
            if (isCashier) {
              setActiveTab('dashboard');
            }
            if (business) {
              setCurrentBusinessId(business.id);
              try {
                const s = JSON.parse(localStorage.getItem('darzzy_active_session_v4') || '{}');
                s.businessId = business.id;
                localStorage.setItem('darzzy_active_session_v4', JSON.stringify(s));
              } catch {}
              const restoredProfile: WorkshopProfile = {
                ...DEFAULT_WORKSHOP,
                shopName: business.shop_name || '',
                ownerName: business.owner_name || profile?.display_name || '',
                logoUrl: business.profile_picture_url || '',
                digitalShopLogoUrl: business.business_logo_url || '',
                coverUrl: business.cover_image_url || '',
                mobile: business.phone || profile?.phone || '',
                phone: business.phone || '',
                email: business.email || user.email || '',
                city: business.city || '',
                area: business.area || '',
                address: business.shop_address || '',
                lat: business.lat ?? undefined,
                lng: business.lng ?? undefined,
                whatsapp: business.whatsapp || '',
                openingHours: typeof business.working_hours === 'string'
                  ? business.working_hours
                  : (business.working_hours?.display || ''),
                services: Array.isArray(business.services_offered) ? business.services_offered : [],
                specialties: Array.isArray(business.specialties) ? business.specialties : [],
                priceRange: business.price_range || '',
                portfolio: Array.isArray(business.portfolio) ? business.portfolio : [],
                description: business.business_description || '',
                isPublicOnMarketplace: Boolean(business.public_profile),
                rating: Number(business.rating || 0),
                reviewCount: Number(business.review_count || 0),
                tagline: business.tagline || DEFAULT_WORKSHOP.tagline,
                defaultUnit: business.default_unit || DEFAULT_WORKSHOP.defaultUnit,
                isDemoAccount: false,
              };
              setWorkshop(restoredProfile);
              saveStoredWorkshop(restoredProfile);
            }
            setIsAuthenticated(true);
            setShowLandingPage(shouldKeepLanding);
            setAuthReady(true);
          }
          return;
        }
      } catch (err) {
        console.warn('Supabase session restoration notice:', err);
      }

      if (!savedSession && mounted) {
        setIsAuthenticated(false);
        setShowLandingPage(false);
        setShowLoginPage(true);
        setAuthReady(true);
      }
    };

    restoreSession().catch((error) => {
      console.error('Failed to restore DARZZY session:', error);
      if (mounted) setAuthReady(true);
    });

    return () => {
      mounted = false;
    };
  }, []);

  // Single-Shop Dedicated Mode: all workshop, POS, staff & tracking features unlocked
  useEffect(() => {
    if (!authReady || !isAuthenticated) return;
    setSubscription({
      plan_id: 'business',
      customer_limit: null,
      monthly_order_limit: null,
      can_track_order: true,
      can_print_slip: true,
      can_advanced_reports: true,
      can_manage_staff: true,
      can_customer_email_details: true,
    });
  }, [authReady, isAuthenticated]);

  const showPlanLimit = (message: string) => addToast(message, 'error');
  const canUseFeature = (_key: 'track'|'print'|'staff'|'inventory'|'pos'|'email') => true;

  // Load real customers from Supabase after authentication/business restoration.
  useEffect(() => {
    if (!authReady || !isAuthenticated || userRole === 'super_admin') return;

    let mounted = true;
    const loadCustomers = async () => {
      try {
        const activeEmail = (getCurrentUserEmail() || workshop.email || '').toLowerCase().trim();
        const businessId = currentBusinessId || (activeEmail ? await getCurrentBusinessId(activeEmail) : null) || 'biz_habib_fabrics';
        
        // 1. Immediately render local cached customers so refresh is instant & never blank
        const initialCached = loadCachedCustomers(businessId || currentBusinessId);
        if (initialCached.length > 0 && mounted) {
          const { unique: dedupedCached } = deduplicateCustomerList(initialCached);
          setCustomers(dedupedCached);
          setSelectedCustomer(prev => {
            if (!prev) return null;
            return dedupedCached.find(c => c.id === prev.id) || prev;
          });
        }

        if (!businessId) {
          if (mounted) setCustomersReady(true);
          return;
        }
        if (mounted && currentBusinessId !== businessId) setCurrentBusinessId(businessId);

        let rows: Customer[] = [];
        let fetchSuccess = false;
        if (supabase && businessId) {
          try {
            rows = await fetchCustomers(businessId);
            fetchSuccess = true;
          } catch (e) {
            console.warn('Supabase fetch customers notice:', e);
          }
        }

        if (mounted) {
          if (fetchSuccess) {
            const { unique } = deduplicateCustomerList(rows);
            saveCachedCustomers(businessId, unique);
            setCustomers(unique);
            setSelectedCustomer(prev => {
              if (!prev) return null;
              const cleanPrevMob = (prev.mobile || '').replace(/\D/g, '').slice(-10);
              return unique.find(c => c.id === prev.id || (cleanPrevMob && (c.mobile || '').replace(/\D/g, '').slice(-10) === cleanPrevMob)) || null;
            });
          } else if (initialCached.length > 0) {
            const { unique } = deduplicateCustomerList(initialCached);
            setCustomers(unique);
          }
        }
      } catch (error) {
        console.error('Failed to load customers:', error);
        if (mounted) {
          const cached = loadCachedCustomers(currentBusinessId);
          const { unique: finalCached } = deduplicateCustomerList(cached);
          if (finalCached.length > 0) setCustomers(finalCached);
          setSelectedCustomer(prev => {
            if (!prev) return null;
            return finalCached.find(c => c.id === prev.id) || null;
          });
        }
      } finally {
        if (mounted) setCustomersReady(true);
      }
    };

    loadCustomers();

    // Auto-sync on window focus (throttled to avoid scroll/touch freeze)
    let lastFocusTime = Date.now();
    const handleWindowFocus = () => {
      const now = Date.now();
      if (now - lastFocusTime > 12000) {
        lastFocusTime = now;
        loadCustomers();
      }
    };
    window.addEventListener('focus', handleWindowFocus);

    // Supabase Realtime Subscription for instant Mobile <-> Laptop live sync
    let channel: any = null;
    if (supabase && currentBusinessId) {
      channel = supabase
        .channel(`realtime-customers-${currentBusinessId}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'customers' }, () => {
          loadCustomers();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'measurements' }, () => {
          loadCustomers();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'customer_measurements' }, () => {
          loadCustomers();
        })
        .subscribe();
    }

    return () => { 
      mounted = false; 
      window.removeEventListener('focus', handleWindowFocus);
      if (channel && supabase) {
        supabase.removeChannel(channel);
      }
    };
  }, [authReady, isAuthenticated, userRole, currentBusinessId, currentStaffId, isManagerRole]);

  // Load real orders from Supabase after authentication/business restoration.
  useEffect(() => {
    if (!authReady || !isAuthenticated || userRole === 'super_admin') return;

    let mounted = true;
    const loadOrders = async () => {
      try {
        const activeEmail = (getCurrentUserEmail() || workshop.email || '').toLowerCase().trim();
        const businessId = currentBusinessId || (activeEmail ? await getCurrentBusinessId(activeEmail) : null) || 'biz_habib_fabrics';
        
        // 1. Immediately render local cached orders
        const initialCached = loadCachedOrders(businessId || currentBusinessId);
        if (initialCached.length > 0 && mounted) {
          const { unique: dedupedCached } = deduplicateOrderList(initialCached);
          setOrders(dedupedCached);
        }

        if (!businessId) return;

        let rows: TailoringOrder[] = [];
        let fetchSuccess = false;
        if (supabase && businessId) {
          try {
            rows = await fetchOrders(businessId);
            fetchSuccess = true;
          } catch (e) {
            console.warn('Supabase fetch orders notice:', e);
          }
        }

        if (mounted) {
          if (fetchSuccess) {
            const { unique } = deduplicateOrderList(rows);
            saveCachedOrders(businessId, unique);
            setOrders(unique);
          } else if (initialCached.length > 0) {
            const { unique } = deduplicateOrderList(initialCached);
            setOrders(unique);
          }
        }
      } catch (error) {
        console.error('Failed to load orders:', error);
        if (mounted) {
          const cached = loadCachedOrders(currentBusinessId);
          const { unique: dedupedCached } = deduplicateOrderList(cached);
          if (dedupedCached.length > 0) setOrders(dedupedCached);
        }
      }
    };

    loadOrders();

    let lastOrdersFocus = Date.now();
    const handleWindowFocusOrders = () => {
      const now = Date.now();
      if (now - lastOrdersFocus > 12000) {
        lastOrdersFocus = now;
        loadOrders();
      }
    };
    window.addEventListener('focus', handleWindowFocusOrders);

    let ordersChannel: any = null;
    if (supabase && currentBusinessId) {
      ordersChannel = supabase
        .channel(`realtime-orders-${currentBusinessId}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, () => {
          loadOrders();
        })
        .subscribe();
    }

    return () => { 
      mounted = false; 
      window.removeEventListener('focus', handleWindowFocusOrders);
      if (ordersChannel && supabase) supabase.removeChannel(ordersChannel);
    };
  }, [authReady, isAuthenticated, userRole, currentBusinessId, currentStaffId, isManagerRole]);

  // Load real payments from Supabase after authentication/business restoration.
  useEffect(() => {
    if (!authReady || !isAuthenticated || userRole === 'super_admin' || userRole === 'staff') return;

    let mounted = true;
    const loadPayments = async () => {
      try {
        const activeEmail = (getCurrentUserEmail() || workshop.email || '').toLowerCase().trim();
        const businessId = currentBusinessId || (activeEmail ? await getCurrentBusinessId(activeEmail) : null) || 'biz_habib_fabrics';
        
        // 1. Immediately render local cached payments
        const initialCached = loadCachedPayments(businessId || currentBusinessId);
        if (initialCached.length > 0 && mounted) {
          setPayments(initialCached);
        }

        if (!businessId) return;

        let rows: PaymentRecord[] = [];
        let fetchSuccess = false;
        if (supabase && businessId) {
          try {
            rows = await fetchPayments(businessId);
            fetchSuccess = true;
          } catch (e) {
            console.warn('Supabase fetch payments notice:', e);
          }
        }

        if (mounted) {
          if (fetchSuccess) {
            saveCachedPayments(businessId, rows);
            setPayments(rows);
          } else if (initialCached.length > 0) {
            setPayments(initialCached);
          }
        }
      } catch (error) {
        console.error('Failed to load payments:', error);
        if (mounted) {
          const cached = loadCachedPayments(currentBusinessId);
          if (cached.length > 0) setPayments(cached);
        }
      }
    };

    loadPayments();

    let lastPaymentsFocus = Date.now();
    const handleWindowFocusPayments = () => {
      const now = Date.now();
      if (now - lastPaymentsFocus > 12000) {
        lastPaymentsFocus = now;
        loadPayments();
      }
    };
    window.addEventListener('focus', handleWindowFocusPayments);

    let paymentsChannel: any = null;
    if (supabase && currentBusinessId) {
      paymentsChannel = supabase
        .channel(`realtime-payments-${currentBusinessId}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'payments', filter: `business_id=eq.${currentBusinessId}` }, () => {
          loadPayments();
        })
        .subscribe();
    }

    return () => { 
      mounted = false; 
      window.removeEventListener('focus', handleWindowFocusPayments);
      if (paymentsChannel && supabase) supabase.removeChannel(paymentsChannel);
    };
  }, [authReady, isAuthenticated, userRole, currentBusinessId, isManagerRole]);

  // Live sync for staff changes triggered from settings or POS modals
  useEffect(() => {
    const handleStaffSync = () => {
      const fresh = loadCachedStaffMembers(workshop?.email);
      setStaff(prev => {
        const prevMap = new Map<string, StaffMember>(prev.map((p): [string, StaffMember] => [p.id, p]));
        const map = new Map<string, StaffMember>();
        fresh.forEach(s => {
          const existing = prevMap.get(s.id);
          map.set(s.id, existing ? {
            ...existing,
            ...s,
            payType: Number(s.payRate) > 0 || (s.payType && s.payType !== 'Monthly Salary') ? s.payType : existing.payType,
            payRate: Number(s.payRate) > 0 ? Number(s.payRate) : Number(existing.payRate || 0),
            joiningDate: s.joiningDate || existing.joiningDate,
            skills: s.skills && s.skills.length > 0 ? s.skills : existing.skills,
            notes: s.notes || existing.notes,
          } : s);
        });
        prev.forEach(s => {
          if (!map.has(s.id)) map.set(s.id, s);
        });
        return Array.from(map.values());
      });
    };
    window.addEventListener('darzzy_staff_updated', handleStaffSync);
    return () => window.removeEventListener('darzzy_staff_updated', handleStaffSync);
  }, [workshop?.email]);

  // Load staff, work assignments and staff payments from Supabase and local cache.
  useEffect(() => {
    if (!authReady || !isAuthenticated || userRole === 'super_admin') return;
    let mounted = true;
    const readLocalAssignments = (bizId: string): StaffAssignment[] => {
      try {
        const raw = localStorage.getItem(`darzzy_assignments_${bizId}`);
        const parsed = raw ? JSON.parse(raw) : [];
        return Array.isArray(parsed) ? parsed : [];
      } catch {
        return [];
      }
    };

    const loadTeam = async () => {
      try {
        const localStaff = loadCachedStaffMembers(workshop?.email);
        const businessId = currentBusinessId || (workshop as any)?.businessId || (supabase ? (userRole === 'staff' ? (await getCurrentStaffContext())?.businessId : await getCurrentBusinessId()) : 'biz_habib_fabrics') || 'biz_habib_fabrics';
        if (!businessId) {
          if (mounted) setStaff(localStaff);
          return;
        }

        const localAssignments = readLocalAssignments(businessId);
        if (mounted && localAssignments.length > 0) {
          setAssignments(prev => (prev.length > 0 ? prev : localAssignments));
        }

        let s: StaffMember[] = [];
        let a: StaffAssignment[] = [];
        let sp: StaffPayment[] = [];

        try {
          if (supabase && businessId) {
            [s, a, sp] = await Promise.all([
              fetchStaff(businessId), 
              fetchStaffAssignments(businessId), 
              fetchStaffPayments(businessId)
            ]);
          }
        } catch (supErr) {
          console.warn('Supabase fetch staff notice (local cache active):', supErr);
        }

        if (mounted) {
          if (s.length > 0) {
            const hydrated = s.map((member) => {
              let pin = member.pin;
              if (!pin && member.notes) {
                const match = member.notes.match(/PIN:(\d{4,6})/i);
                if (match) pin = match[1];
              }
              if (!pin && typeof localStorage !== 'undefined') {
                const mDigits = (member.phone || '').replace(/\D/g, '');
                const mCore = mDigits.length >= 10 ? mDigits.slice(-10) : mDigits;
                const localAcc = loadStaffAccounts().find(a =>
                  a.id === member.id ||
                  (mCore && (a.phone || '').replace(/\D/g, '').slice(-10) === mCore)
                );
                pin =
                  localAcc?.pin ||
                  localStorage.getItem(`darzzy_pin_${member.id}`) ||
                  (mCore ? localStorage.getItem(`darzzy_pin_phone_${mCore}`) : null) ||
                  undefined;
              }
              return { ...member, pin: pin || '1234' };
            });

            setStaff(hydrated);
            // Sync all team members into local storage with their real PINs
            hydrated.forEach((member) => {
              saveStaffAccount({
                id: member.id,
                businessId: member.businessId || businessId,
                workshopEmail: workshop?.email || '',
                name: member.name,
                roleType: (member.roleType as any) || (member.role === 'POS Cashier' ? 'cashier' : member.role === 'Manager' ? 'manager' : 'tailor'),
                phone: member.phone,
                email: member.loginEmail || `${member.name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'staff'}-${Date.now()}@darzzy.internal`,
                password: '',
                directInventoryPos: member.roleType !== 'tailor' && member.directInventoryPos === true,
                pin: member.pin || '1234',
                role: member.role,
                payType: member.payType,
                payRate: member.payRate,
                joiningDate: member.joiningDate,
                skills: member.skills,
                notes: member.notes,
                active: member.active,
              });
            });
          } else if (localStaff.length > 0) {
            setStaff(localStaff);
          } else {
            setStaff([]);
          }

          const mergedAssignMap = new Map<string, StaffAssignment>();
          [...localAssignments, ...a].forEach(item => {
            if (item?.id) mergedAssignMap.set(item.id, item);
          });
          setAssignments(Array.from(mergedAssignMap.values()));
          setStaffPayments(sp);
        }
      } catch (error) {
        console.error('Failed to load staff data:', error);
        if (mounted) {
          setStaff(loadCachedStaffMembers(workshop?.email));
          const bizFallback = currentBusinessId || (workshop as any)?.businessId || 'biz_habib_fabrics';
          setAssignments(readLocalAssignments(bizFallback));
        }
      }
    };
    loadTeam();

    const handleStorageUpdate = (e: StorageEvent) => {
      if (e.key && e.key.startsWith('darzzy_assignments_')) {
        loadTeam();
      }
    };
    const handleFocusRefresh = () => { loadTeam(); };
    window.addEventListener('storage', handleStorageUpdate);
    window.addEventListener('focus', handleFocusRefresh);

    let assignChannel: any = null;
    if (supabase && currentBusinessId) {
      assignChannel = supabase
        .channel(`realtime-assignments-${currentBusinessId}`)
        .on('postgres_changes', { event: '*', schema: 'public', table: 'order_staff_assignments' }, () => {
          loadTeam();
        })
        .on('postgres_changes', { event: '*', schema: 'public', table: 'platform_settings' }, () => {
          loadTeam();
        })
        .subscribe();
    }

    return () => {
      mounted = false;
      window.removeEventListener('storage', handleStorageUpdate);
      window.removeEventListener('focus', handleFocusRefresh);
      if (assignChannel && supabase) supabase.removeChannel(assignChannel);
    };
  }, [authReady, isAuthenticated, userRole, currentBusinessId]);

  // Keep staff assignment status fresh for the Master Tailor while the page is open (non-blocking, diff-checked)
  useEffect(() => {
    if (!supabase || !authReady || !isAuthenticated || userRole !== 'business_owner' || !currentBusinessId) return;
    const timer = window.setInterval(async () => {
      try {
        const [freshAssignments, freshStaffPayments] = await Promise.all([
          fetchStaffAssignments(currentBusinessId),
          fetchStaffPayments(currentBusinessId),
        ]);
        setAssignments(prev => {
          if (prev.length === freshAssignments.length && JSON.stringify(prev) === JSON.stringify(freshAssignments)) {
            return prev;
          }
          return freshAssignments;
        });
        setStaffPayments(prev => {
          if (prev.length === freshStaffPayments.length && JSON.stringify(prev) === JSON.stringify(freshStaffPayments)) {
            return prev;
          }
          return freshStaffPayments;
        });
      } catch { /* background refresh is non-blocking */ }
    }, 15000);
    return () => window.clearInterval(timer);
  }, [authReady, isAuthenticated, userRole, currentBusinessId]);

  // Keep workshop profile state synchronized on update
  useEffect(() => {
    const handleWorkshopUpdate = () => {
      setWorkshop(loadStoredWorkshop());
    };
    window.addEventListener('darzzy_profile_updated', handleWorkshopUpdate);
    return () => window.removeEventListener('darzzy_profile_updated', handleWorkshopUpdate);
  }, []);

  // Modals state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [customerToEdit, setCustomerToEdit] = useState<Customer | null>(null);
  const [prefilledMobile, setPrefilledMobile] = useState('');

  const [isQuickOrderOpen, setIsQuickOrderOpen] = useState(false);
  const [quickOrderCustomer, setQuickOrderCustomer] = useState<Customer | null>(null);

  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentOrderId, setPaymentOrderId] = useState<string | null>(null);

  const [newOrderSlip, setNewOrderSlip] = useState<{ order: TailoringOrder; customer: Customer } | null>(null);

  // Toast notifications
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const addToast = (message: string, type: 'success' | 'info' | 'error' = 'success') => {
    const id = `toast-${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const handleLogin = ({
    email,
    rememberMe,
    customWorkshop,
    role,
    businessId,
  }: {
    email: string;
    rememberMe: boolean;
    customWorkshop?: Partial<WorkshopProfile>;
    role?: 'super_admin'|'business_owner'|'staff';
    businessId?: string | null;
  }) => {
    setIsAuthenticated(true);
    updateShowLandingPage(false);
    setUserRole(role || 'business_owner');
    setShowLoginPage(false);

    // Instantly wipe in-memory state of previous tailor to prevent cross-account leaks
    setCustomers([]);
    setOrders([]);
    setPayments([]);
    setStaff([]);
    setAssignments([]);
    setStaffPayments([]);
    setSelectedCustomer(null);

    let activeProfile: WorkshopProfile = workshop;

    if (customWorkshop) {
      activeProfile = { ...DEFAULT_WORKSHOP, ...customWorkshop, isDemoAccount: false } as WorkshopProfile;
      setWorkshop(activeProfile);
      if (role !== 'staff') {
        saveStoredWorkshop(activeProfile);
      }
    }

    if (email && role !== 'staff') {
      setCurrentUserEmail(email.trim());
    }

    const resolvedBusinessId = businessId || (customWorkshop as any)?.businessId || (role !== 'super_admin' ? 'biz_habib_fabrics' : null);
    if (resolvedBusinessId) {
      setCurrentBusinessId(resolvedBusinessId);
      setCustomers(loadCachedCustomers(resolvedBusinessId));
      setOrders(loadCachedOrders(resolvedBusinessId));
      setPayments(loadCachedPayments(resolvedBusinessId));
    } else {
      setCurrentBusinessId(null);
    }

    // Dedicated Single-Shop Mode: full capabilities enabled
    setSubscription({
      plan_id: 'business',
      customer_limit: null,
      monthly_order_limit: null,
      can_track_order: true,
      can_print_slip: true,
      can_advanced_reports: true,
      can_manage_staff: true,
      can_customer_email_details: true,
    });

    const emailLower = (email || '').toLowerCase();
    const roleType = (customWorkshop as any)?.roleType;
    const directPos = (customWorkshop as any)?.directInventoryPos;
    const isCashierLogin = roleType === 'cashier' || 
      roleType === 'inventory_staff' || 
      directPos === true || 
      emailLower.includes('cashier') || 
      emailLower.includes('inventory') ||
      (customWorkshop as any)?.role?.toLowerCase()?.includes('cashier') ||
      (customWorkshop as any)?.role?.toLowerCase()?.includes('inventory');

    if (isCashierLogin) {
      setActiveTab('dashboard');
    } else if (role !== 'staff') {
      setActiveTab('dashboard');
    }

    const resolvedStaffId = (customWorkshop as any)?.currentStaffId || (customWorkshop as any)?.staffId || (customWorkshop as any)?.id || null;
    if (resolvedStaffId) {
      setCurrentStaffId(resolvedStaffId);
    }

    try {
      localStorage.setItem('darzzy_active_session_v4', JSON.stringify({
        email: email.trim(),
        role: role || 'business_owner',
        roleType: roleType,
        directInventoryPos: directPos,
        currentStaffId: resolvedStaffId,
        staffId: resolvedStaffId,
        activeTab: isCashierLogin ? 'dashboard' : (role === 'staff' ? activeTab : 'dashboard'),
        customWorkshop: activeProfile,
        businessId: resolvedBusinessId,
      }));
      window.dispatchEvent(new CustomEvent('darzzy_session_changed'));
    } catch {}

    if (role === 'staff') {
      void (async () => {
        try {
          const ctx = supabase ? await getCurrentStaffContext() : null;
          const effStaffId = resolvedStaffId || ctx?.staffId;
          const effBizId = resolvedBusinessId || ctx?.businessId || 'biz_habib_fabrics';
          if (effStaffId) setCurrentStaffId(effStaffId);
          if (effBizId) {
            setCurrentBusinessId(effBizId);
            setCustomers(loadCachedCustomers(effBizId));
            setOrders(loadCachedOrders(effBizId));
            setPayments(loadCachedPayments(effBizId));
            try {
              const rawAssign = localStorage.getItem(`darzzy_assignments_${effBizId}`);
              if (rawAssign) {
                const parsedAssign = JSON.parse(rawAssign);
                if (Array.isArray(parsedAssign) && parsedAssign.length > 0) setAssignments(parsedAssign);
              }
            } catch {}

            try {
              const rawPay = localStorage.getItem(`darzzy_staff_payments_${effBizId}`);
              if (rawPay) {
                const parsedPay = JSON.parse(rawPay);
                if (Array.isArray(parsedPay) && parsedPay.length > 0) setStaffPayments(parsedPay);
              }
            } catch {}

            if (supabase) {
              try {
                const [freshOrders, freshStaff, freshAssignments, freshStaffPayments, freshCustomers] = await Promise.all([
                  fetchOrders(effBizId),
                  fetchStaff(effBizId),
                  fetchStaffAssignments(effBizId),
                  fetchStaffPayments(effBizId).catch(() => []),
                  fetchCustomers(effBizId).catch(() => []),
                ]);
                if (freshOrders.length > 0) {
                  setOrders(freshOrders);
                  saveCachedOrders(effBizId, freshOrders);
                }
                if (freshCustomers.length > 0) {
                  setCustomers(freshCustomers);
                  saveCachedCustomers(effBizId, freshCustomers);
                }
                if (freshStaff.length > 0) setStaff(freshStaff);
                if (freshAssignments.length > 0) {
                  setAssignments(freshAssignments);
                  try { localStorage.setItem(`darzzy_assignments_${effBizId}`, JSON.stringify(freshAssignments)); } catch {}
                }
                if (freshStaffPayments.length > 0) {
                  setStaffPayments(freshStaffPayments);
                  try { localStorage.setItem(`darzzy_staff_payments_${effBizId}`, JSON.stringify(freshStaffPayments)); } catch {}
                }
              } catch (loadErr) {
                console.warn('Staff login cloud data notice:', loadErr);
              }

              const { data: biz } = await supabase.from('businesses').select('*').eq('id', effBizId).maybeSingle();
              if (biz) {
                const staffWorkshop: WorkshopProfile = {
                  ...DEFAULT_WORKSHOP,
                  shopName: biz.shop_name || '', ownerName: biz.owner_name || '', logoUrl: biz.profile_picture_url || '',
                  digitalShopLogoUrl: biz.business_logo_url || '', coverUrl: biz.cover_image_url || '', mobile: biz.phone || '', phone: biz.phone || '',
                  email: biz.email || '', city: biz.city || '', area: biz.area || '', address: biz.shop_address || '', whatsapp: biz.whatsapp || '',
                  openingHours: biz.working_hours?.display || '', services: Array.isArray(biz.services_offered) ? biz.services_offered : [],
                  specialties: Array.isArray(biz.specialties) ? biz.specialties : [], priceRange: biz.price_range || '', portfolio: Array.isArray(biz.portfolio) ? biz.portfolio : [],
                  description: biz.business_description || '', tagline: biz.tagline || DEFAULT_WORKSHOP.tagline, defaultUnit: biz.default_unit || DEFAULT_WORKSHOP.defaultUnit,
                  isPublicOnMarketplace: Boolean(biz.public_profile), rating: Number(biz.rating || 0), reviewCount: Number(biz.review_count || 0), isDemoAccount: false,
                  staffId: effStaffId,
                  currentStaffId: effStaffId,
                  staffName: (customWorkshop as any)?.staffName || activeProfile.staffName || 'Worker',
                  roleType: (customWorkshop as any)?.roleType || 'tailor',
                  businessId: effBizId,
                };
                setWorkshop(staffWorkshop);
              }
            }
          }
        } catch { /* graceful local session */ }
      })();
    }

    const displayName = activeProfile.shopName?.trim() || activeProfile.ownerName?.trim() || 'Atelier Console';
    addToast(`Welcome back, ${displayName}!`, 'success');
  };

  const handleLogout = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setIsAuthenticated(false);
    setUserRole(null);
    setCurrentBusinessId(null);
    setCurrentStaffId(null);
    setSelectedCustomer(null);
    setCustomers([]);
    setOrders([]);
    setPayments([]);
    setStaff([]);
    setAssignments([]);
    setStaffPayments([]);
    setWorkshop(DEFAULT_WORKSHOP);
    updateShowLandingPage(false);
    setShowLoginPage(true);
    clearCurrentUserEmail();
    try {
      localStorage.removeItem('darzzy_active_session_v4');
      localStorage.removeItem('darzzy_customers_cache_last_active');
      localStorage.removeItem('darzzy_orders_cache_last_active');
      localStorage.removeItem('darzzy_payments_cache_last_active');
      localStorage.removeItem('darzzy_customers_cache_v1');
      localStorage.removeItem('darzzy_orders_cache_v1');
      localStorage.removeItem('darzzy_payments_cache_v1');
      window.dispatchEvent(new CustomEvent('darzzy_session_changed'));
    } catch {}
    addToast('Signed out of HABIB FABRICS Console', 'info');
  };

  const handleSwitchStaffSession = (targetStaff: StaffMember) => {
    setCurrentStaffId(targetStaff.id);
    if (targetStaff.loginEmail) {
      setCurrentUserEmail(targetStaff.loginEmail);
    }
    const isStaffRole = targetStaff.roleType === 'cashier' || targetStaff.roleType === 'inventory_staff' || targetStaff.roleType === 'manager';
    const newRole = isStaffRole ? 'staff' : (targetStaff.roleType === 'admin' ? 'business_owner' : 'staff');
    setUserRole(newRole);

    setActiveTab('dashboard');

    const updatedProfile: WorkshopProfile = {
      ...workshop,
      ownerName: targetStaff.name,
    };
    setWorkshop(updatedProfile);

    try {
      const raw = localStorage.getItem('darzzy_active_session_v4');
      const prev = raw ? JSON.parse(raw) : {};
      localStorage.setItem('darzzy_active_session_v4', JSON.stringify({
        ...prev,
        email: targetStaff.loginEmail || workshop?.email || 'contact@darzzy.com',
        role: newRole,
        roleType: targetStaff.roleType,
        currentStaffId: targetStaff.id,
        activeStaffName: targetStaff.name,
        activeStaff: targetStaff,
        activeTab: 'dashboard',
        customWorkshop: updatedProfile,
      }));
    } catch {}

    addToast(`Switched active session to ${targetStaff.name} (${targetStaff.role})`, 'success');
  };

  const getEffectiveBusinessId = async (): Promise<string> => {
    if (currentBusinessId) return currentBusinessId;
    const activeEmail = (getCurrentUserEmail() || '').toLowerCase().trim();
    if (supabase) {
      try {
        const id = await getCurrentBusinessId(activeEmail);
        if (id) {
          setCurrentBusinessId(id);
          return id;
        }
      } catch {}
    }
    try {
      const raw = localStorage.getItem('darzzy_active_session_v4');
      if (raw) {
        const s = JSON.parse(raw);
        const savedId = s.businessId || s.currentBusinessId;
        if (savedId) {
          setCurrentBusinessId(savedId);
          return savedId;
        }
        if (s.email) {
          const emailScopedId = `biz_${s.email.toLowerCase().replace(/[^a-z0-9]/g, '_')}`;
          setCurrentBusinessId(emailScopedId);
          return emailScopedId;
        }
      }
    } catch {}
    if (activeEmail) {
      const emailScopedId = `biz_${activeEmail.replace(/[^a-z0-9]/g, '_')}`;
      setCurrentBusinessId(emailScopedId);
      return emailScopedId;
    }
    return 'biz_habib_fabrics';
  };

  // Customer state is backed by Supabase & scoped by businessId
  const updateCustomers = (newCustomers: Customer[]) => {
    setCustomers(newCustomers);
    if (currentBusinessId) {
      saveCachedCustomers(currentBusinessId, newCustomers);
    }
    void (async () => {
      const bizId = await getEffectiveBusinessId();
      saveCachedCustomers(bizId, newCustomers);
    })();

    setSelectedCustomer(prev => {
      if (!prev) return null;
      const updated = newCustomers.find((c) => c.id === prev.id);
      return updated || prev;
    });
  };

  const persistCustomer = async (customerId: string, changes: Partial<Customer>) => {
    const bizId = await getEffectiveBusinessId();
    const prev = customers.find((c) => c.id === customerId) || selectedCustomer || ({} as Customer);
    const isOffline = !supabase || (typeof navigator !== 'undefined' && navigator.onLine === false);
    let saved: Customer;

    if (!isOffline) {
      saved = await updateCustomer(bizId, customerId, { ...prev, ...changes });
    } else {
      saved = { ...prev, ...changes } as Customer;
      enqueueOfflineAction({
        type: 'customer',
        businessId: bizId,
        payload: {
          id: customerId,
          business_id: bizId,
          ...prev,
          ...changes,
        },
      });
    }

    const fullSaved: Customer = {
      ...prev,
      ...saved,
      ...changes,
      name: changes.name || saved.name || prev.name || 'New Client',
      mobile: changes.mobile || saved.mobile || prev.mobile || '',
    };

    setCustomers((current) => {
      const next = current.map((c) => (c.id === customerId ? { ...c, ...fullSaved } : c));
      saveCachedCustomers(bizId, next);
      return next;
    });

    setSelectedCustomer((cur) => {
      if (!cur || (cur.id !== customerId && cur.id !== fullSaved.id)) return cur;
      return { ...cur, ...fullSaved };
    });

    return fullSaved;
  };

  const handleSmartImportCreateCustomer = async (customer: Customer) => {
    const bizId = await getEffectiveBusinessId();
    const existing = customers.find((c) => c.mobile.replace(/\D/g, '').replace(/^92/, '0') === customer.mobile.replace(/\D/g, '').replace(/^92/, '0'));
    if (existing) return existing;

    const { num: nextCustNum } = getNextCustomerCode(customers);
    const autoEmail = customer.email?.trim() || undefined;
    const realCustId = (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : undefined) as string;
    const preparedCustomer: Customer = {
      ...customer,
      id: realCustId,
      customerNumber: nextCustNum,
      email: autoEmail
    };

    const isOffline = !supabase || (typeof navigator !== 'undefined' && navigator.onLine === false);
    let saved: Customer;

    if (!isOffline) {
      saved = await createCustomer(bizId, preparedCustomer);
      if (!saved.customerNumber) saved.customerNumber = nextCustNum;
    } else {
      saved = { ...preparedCustomer, id: realCustId, customerNumber: nextCustNum };
      enqueueOfflineAction({
        type: 'customer',
        businessId: bizId,
        payload: {
          id: realCustId,
          business_id: bizId,
          name: customer.name,
          mobile: customer.mobile,
          email: customer.email || null,
          gender: customer.gender || null,
          address: customer.address || null,
          city: customer.city || null,
          tag: customer.tag || 'New',
          notes: customer.notes || [],
          order_count: customer.orderCount || 0,
          last_visit_date: customer.lastVisitDate || new Date().toISOString(),
        },
      });
    }
    setCustomers((prev) => {
      const next = [saved, ...prev];
      saveCachedCustomers(bizId, next);
      return next;
    });
    return saved;
  };

  // Navigation handlers
  const handleSelectTab = (tab: ActiveTab) => {
    const nextTab: ActiveTab = tab === 'inventory' ? 'dashboard' : tab;
    setActiveTab(nextTab);
    updateShowLandingPage(false);
    setSelectedCustomer(null);
    try {
      localStorage.removeItem('darzzy_selected_customer_id');
      localStorage.setItem('darzzy_last_active_tab', nextTab);
      const raw = localStorage.getItem('darzzy_active_session_v4');
      if (raw) {
        const session = JSON.parse(raw);
        session.activeTab = nextTab;
        localStorage.setItem('darzzy_active_session_v4', JSON.stringify(session));
      }
      localStorage.setItem('darzzy_pos_modal_open', 'false');
    } catch {}
  };

  const handleSelectCustomer = (customer: Customer) => {
    setSelectedCustomer(customer);
    setActiveTab('customers');
    updateShowLandingPage(false);
    try {
      localStorage.setItem('darzzy_selected_customer_id', customer.id);
      localStorage.setItem('darzzy_last_active_tab', 'customers');
    } catch {}
  };

  const handleBackToCustomerList = () => {
    setSelectedCustomer(null);
    try {
      localStorage.removeItem('darzzy_selected_customer_id');
    } catch {}
  };

  // Customer Add / Edit Modals
  const handleOpenAddCustomer = (mobileToPrefill = '') => {
    setCustomerToEdit(null);
    setPrefilledMobile(mobileToPrefill);
    setIsFormOpen(true);
  };

  const handleOpenEditCustomer = (customer: Customer) => {
    setCustomerToEdit(customer);
    setPrefilledMobile('');
    setIsFormOpen(true);
  };

  const handleSaveCustomer = async (
    data: Partial<Customer>,
    initialNoteText?: string
  ) => {
    try {
      const bizId = await getEffectiveBusinessId();

      // Dedicated client mode: no customer limits

      if (customerToEdit) {
        const saved = await persistCustomer(customerToEdit.id, data);
        addToast(tr(`Updated details for ${saved.name}`, `${saved.name} کی تفصیلات اپڈیٹ ہو گئیں`, `${saved.name} ki tafseelat update ho gayin`));
        return;
      }

      const newNotes: CustomerNote[] = initialNoteText
        ? [{
            id: `note-${Date.now()}`,
            text: initialNoteText,
            createdAt: new Date().toISOString(),
          }]
        : [];

      const { num: nextCustNum } = getNextCustomerCode(customers);
      const autoCustomerEmail = data.email?.trim() || undefined;

      const today = new Date().toISOString();
      const realCustId = (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : undefined) as string;

      const draft: Customer = {
        id: realCustId,
        customerNumber: nextCustNum,
        name: data.name?.trim() || 'New Client',
        mobile: data.mobile || '',
        email: autoCustomerEmail,
        gender: data.gender || 'Male',
        address: data.address,
        city: data.city,
        orderCount: 0,
        lastVisitDate: today,
        createdAt: today,
        notes: newNotes,
        measurements: [],
        measurementHistory: [],
      };

      const isOffline = !supabase || (typeof navigator !== 'undefined' && navigator.onLine === false);
      let saved: Customer;

      if (!isOffline) {
        saved = await createCustomer(bizId, draft);
        if (!saved.customerNumber) saved.customerNumber = nextCustNum;
      } else {
        saved = {
          ...draft,
          id: realCustId,
          customerNumber: nextCustNum,
        };
        enqueueOfflineAction({
          type: 'customer',
          businessId: bizId,
          payload: {
            id: realCustId,
            business_id: bizId,
            name: draft.name,
            mobile: draft.mobile,
            email: draft.email || null,
            gender: draft.gender || null,
            address: draft.address || null,
            city: draft.city || null,
            tag: draft.tag || 'New',
            notes: draft.notes || [],
            order_count: draft.orderCount || 0,
            last_visit_date: draft.lastVisitDate || new Date().toISOString(),
          },
        });
      }

      const updatedList = [saved, ...customers.filter(c => c.id !== saved.id && c.mobile !== saved.mobile)];
      updateCustomers(updatedList);
      saveCachedCustomers(bizId, updatedList);
      addToast(
        !supabase
          ? tr(`Customer ${saved.name} saved!`, `کسٹمر ${saved.name} محفوظ ہو گیا!`, `Customer ${saved.name} save ho gaya!`)
          : isOffline
            ? tr(`Customer ${saved.name} saved offline (Pending Sync)`, `کسٹمر ${saved.name} آف لائن محفوظ ہو گیا`, `Customer ${saved.name} offline save ho gaya`)
            : tr(`Customer ${saved.name} successfully registered!`, `کسٹمر ${saved.name} کامیابی سے رجسٹر ہو گیا!`, `Customer ${saved.name} kamyabi se register ho gaya!`)
      );
      setSelectedCustomer(saved);
      setActiveTab('customers');
    } catch (error: any) {
      console.error('Customer save failed:', error);
      addToast(error?.message || tr('Unable to save customer', 'کسٹمر محفوظ نہیں ہو سکا', 'Customer save nahi ho saka'), 'error');
    }
  };

  // Quick Order handlers
  const handleOpenQuickOrder = (customer?: Customer) => {
    const target = customer || customers[0];
    if (target) {
      setQuickOrderCustomer(target);
      setIsQuickOrderOpen(true);
    } else {
      handleOpenAddCustomer();
    }
  };

  const handleConfirmQuickOrder = async (
    customerId: string,
    orderDetails: {
      item: string;
      fabric?: string;
      totalAmount?: number;
      advancePaid?: number;
      paymentMethod?: 'Cash' | 'EasyPaisa' | 'JazzCash' | 'Bank Transfer';
      dueDate: string;
      notes: string;
      priority: string;
      usedSavedMeasurements?: boolean;
      measurementSummary?: string;
      assignedStaffId?: string;
      workType: StaffWorkType;
      inventoryItemId?: string;
      inventoryMeters?: number;
      items?: any[];
    }
  ) => {
    try {
      const bizId = await getEffectiveBusinessId();
      const customer = customers.find(c => c.id === customerId) || quickOrderCustomer;
      if (!customer) throw new Error('Customer not found.');

      // Dedicated client mode: no monthly order limits

      const totalAmt = Math.max(0, Number(orderDetails.totalAmount) || 0);
      const advAmt = Math.min(totalAmt, Math.max(0, Number(orderDetails.advancePaid) || 0));
      const today = new Date().toISOString();
      const { num: nextOrderNum } = getNextOrderCode(orders);
      const realOrderId = (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `ord_${Date.now()}`);

      const draft: TailoringOrder = {
        id: realOrderId,
        orderNumber: nextOrderNum,
        customerName: customer.name,
        mobile: customer.mobile,
        garment: orderDetails.item,
        fabric: orderDetails.fabric?.trim() || 'Customer Fabric',
        status: 'Pending',
        date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
        dueDate: orderDetails.dueDate
          ? new Date(orderDetails.dueDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
          : '',
        totalAmount: totalAmt,
        paidAmount: 0,
        notes: orderDetails.notes?.trim() || '',
        priority: orderDetails.priority === 'Rush / Urgent' ? 'Urgent' : 'Normal',
        items: orderDetails.items,
      };

      const isOffline = !supabase || (typeof navigator !== 'undefined' && navigator.onLine === false);
      let savedOrder: TailoringOrder;

      if (!isOffline) {
        savedOrder = await createOrder(bizId, draft, customer.id);
        if (!savedOrder.orderNumber) {
          savedOrder.orderNumber = nextOrderNum;
        }
      } else {
        savedOrder = {
          ...draft,
          id: realOrderId,
          orderNumber: nextOrderNum,
        };
        enqueueOfflineAction({
          type: 'order',
          businessId: bizId,
          payload: {
            id: savedOrder.id,
            business_id: bizId,
            customer_id: customer.id,
            garment: savedOrder.garment,
            fabric: savedOrder.fabric,
            status: savedOrder.status,
            order_date: today,
            due_date: orderDetails.dueDate ? new Date(orderDetails.dueDate).toISOString() : null,
            total_amount: totalAmt,
            paid_amount: 0,
            priority: savedOrder.priority,
            notes: savedOrder.notes,
            order_number: nextOrderNum,
          },
        });
      }

      if (orderDetails.assignedStaffId) {
        const assignedWorker = staff.find(s => s.id === orderDetails.assignedStaffId);
        const workTypeToUse: StaffWorkType = orderDetails.workType || 'Full Order';
        if (!isOffline && supabase) {
          try {
            const assignment = await createStaffAssignment(
              bizId,
              savedOrder.id,
              orderDetails.assignedStaffId,
              workTypeToUse,
              assignedWorker?.name
            );
            setAssignments(prev => {
              const next = [assignment, ...prev.filter(a => a.id !== assignment.id)];
              try { localStorage.setItem(`darzzy_assignments_${bizId}`, JSON.stringify(next)); } catch {}
              return next;
            });
          } catch (assignErr) {
            console.warn('Staff assignment DB notice (saving locally):', assignErr);
            const fallbackAssign: StaffAssignment = {
              id: `assign_${Date.now()}`,
              orderId: savedOrder.id,
              staffId: orderDetails.assignedStaffId,
              staffName: assignedWorker?.name || '',
              workType: workTypeToUse,
              status: 'Pending',
              assignedAt: new Date().toISOString(),
            };
            setAssignments(prev => {
              const next = [fallbackAssign, ...prev];
              try { localStorage.setItem(`darzzy_assignments_${bizId}`, JSON.stringify(next)); } catch {}
              return next;
            });
          }
        } else {
          const localAssign: StaffAssignment = {
            id: `assign_${Date.now()}`,
            orderId: savedOrder.id,
            staffId: orderDetails.assignedStaffId,
            staffName: assignedWorker?.name || '',
            workType: workTypeToUse,
            status: 'Pending',
            assignedAt: new Date().toISOString(),
          };
          setAssignments(prev => {
            const next = [localAssign, ...prev];
            try { localStorage.setItem(`darzzy_assignments_${bizId}`, JSON.stringify(next)); } catch {}
            return next;
          });
        }
      }

      let finalOrder = savedOrder;
      if (advAmt > 0) {
        let advancePayment: PaymentRecord;
        if (!isOffline) {
          advancePayment = await createPayment(
            bizId,
            savedOrder.id,
            customer.id,
            advAmt,
            orderDetails.paymentMethod || 'Cash',
            'Advance received with order',
          );
        } else {
          advancePayment = {
            id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `pay_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
            orderId: savedOrder.id,
            customerId: customer.id,
            customerName: customer.name,
            mobile: customer.mobile,
            amount: advAmt,
            method: orderDetails.paymentMethod || 'Cash',
            status: 'Advance Deposit',
            date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
            note: 'Advance received with order',
          };
          enqueueOfflineAction({
            type: 'payment',
            businessId: bizId,
            payload: {
              id: advancePayment.id,
              business_id: bizId,
              order_id: savedOrder.id,
              customer_id: customer.id,
              amount: advAmt,
              payment_date: today,
              method: advancePayment.method,
              status: advancePayment.status,
              note: advancePayment.note,
            },
          });
        }
        setPayments(prev => {
          const next = [advancePayment, ...prev];
          saveCachedPayments(bizId, next);
          return next;
        });
        finalOrder = { ...savedOrder, paidAmount: advAmt };
      }
      setOrders(prev => {
        const next = [finalOrder, ...prev];
        saveCachedOrders(bizId, next);
        return next;
      });

      // Deduct from inventory if fabric was sourced from shop stock
      if (orderDetails.inventoryItemId && orderDetails.inventoryMeters) {
        const invId = orderDetails.inventoryItemId;
        const meters = orderDetails.inventoryMeters;
        const targetInv = inventory.find(i => i.id === invId);
        if (targetInv) {
          const newQty = Math.max(0, targetInv.quantity - meters);
          setInventory(prev => prev.map(i => i.id === invId ? { ...i, quantity: newQty, updatedAt: new Date().toISOString() } : i));
          const invLog: InventoryLog = {
            id: `log-${Date.now()}`,
            businessId: bizId,
            itemId: invId,
            itemName: targetInv.name,
            type: 'Order Consumption',
            quantityChange: -meters,
            previousQuantity: targetInv.quantity,
            newQuantity: newQty,
            orderId: savedOrder.id,
            orderNumber: finalOrder.orderNumber,
            customerName: customer.name,
            customerMobile: customer.mobile,
            reason: `Fabric consumed for Order HF-${finalOrder.orderNumber ? String(finalOrder.orderNumber).padStart(3, '0') : '—'}`,
            date: new Date().toISOString(),
          };
          setInventoryLogs(prev => [invLog, ...prev]);
        }
      }

      // Customer order confirmation email dispatch
      const customerEmailClean = (customer.email || '').trim();
      const isRealCustomerEmail = customerEmailClean && 
        customerEmailClean.includes('@') && 
        !customerEmailClean.endsWith('@darzzy.internal') && 
        !customerEmailClean.endsWith('@darzzy.local');

      if (isRealCustomerEmail) {
        try {
          if (supabase) {
            const { error: emailError } = await supabase.functions.invoke('send-order-notification', {
              body: {
                businessId: bizId,
                notificationType: 'confirmation',
                customer: { name: customer.name, email: customerEmailClean, mobile: customer.mobile },
                order: {
                  orderNumber: finalOrder.orderNumber,
                  garment: finalOrder.garment,
                  fabric: finalOrder.fabric,
                  status: finalOrder.status,
                  dueDate: finalOrder.dueDate,
                  totalAmount: finalOrder.totalAmount,
                  paidAmount: finalOrder.paidAmount,
                },
                shop: {
                  shopName: workshop.shopName,
                  ownerName: workshop.ownerName,
                  address: workshop.address,
                  city: workshop.city,
                  mobile: workshop.mobile || workshop.phone,
                  email: workshop.email,
                },
              },
            });
            if (emailError) {
              console.warn('Supabase edge function email notice:', emailError);
            }
          }
          addToast(`Order confirmation email sent to ${customerEmailClean}.`, 'success');
        } catch (emailError: any) {
          console.error('Order email failed:', emailError);
        }
      }

      // Keep customer.notes strictly for manual notes; order/payment details belong in History
      try {
        if (supabase) {
          const updatedCustomer = await updateCustomer(bizId, customer.id, {
            orderCount: (customer.orderCount || 0) + 1,
            lastVisitDate: today,
          });
          updateCustomers(customers.map(c => c.id === customer.id ? { ...c, ...updatedCustomer, measurements: c.measurements, measurementHistory: c.measurementHistory } : c));
        } else {
          updateCustomers(customers.map(c => c.id === customer.id ? { ...c, orderCount: (c.orderCount || 0) + 1, lastVisitDate: today } : c));
        }
      } catch (custErr) {
        console.warn('Customer order count update notice (local update):', custErr);
        updateCustomers(customers.map(c => c.id === customer.id ? { ...c, orderCount: (c.orderCount || 0) + 1, lastVisitDate: today } : c));
      }

      const orderCodeStr = `HF-${finalOrder.orderNumber ? String(finalOrder.orderNumber).padStart(3, '0') : ''}`;
      addToast(tr(`Order ${orderCodeStr} saved successfully!`, `آرڈر ${orderCodeStr} کامیابی سے محفوظ ہو گیا!`, `Order ${orderCodeStr} kamyabi se save ho gaya!`), 'success');
      
      // Auto-open Print Slip modal for the newly created order
      setNewOrderSlip({ order: finalOrder, customer });
    } catch (error: any) {
      console.error('Order save failed:', error);
      addToast(error?.message || tr('Unable to save order', 'آرڈر محفوظ نہیں ہو سکا', 'Order save nahi ho saka'), 'error');
    }
  };

  // Payment handlers — persisted in Supabase
  const handlePaymentRecorded = async (details: {
    customerId: string;
    orderId: string;
    amount: number;
    method: 'Cash' | 'EasyPaisa' | 'JazzCash' | 'Bank Transfer';
    note: string;
  }) => {
    try {
      const bizId = await getEffectiveBusinessId();
      const isOffline = !supabase || (typeof navigator !== 'undefined' && navigator.onLine === false);
      let payment: PaymentRecord;

      if (!isOffline) {
        payment = await createPayment(
          bizId,
          details.orderId,
          details.customerId,
          details.amount,
          details.method,
          details.note,
        );
      } else {
        const cust = customers.find(c => c.id === details.customerId);
        payment = {
          id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `pay_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          orderId: details.orderId,
          customerId: details.customerId,
          customerName: cust?.name || 'Customer',
          mobile: cust?.mobile || '',
          amount: details.amount,
          method: details.method,
          status: 'Settled',
          date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
          note: details.note,
        };
        enqueueOfflineAction({
          type: 'payment',
          businessId: bizId,
          payload: {
            id: payment.id,
            business_id: bizId,
            order_id: details.orderId,
            customer_id: details.customerId,
            amount: details.amount,
            payment_date: new Date().toISOString(),
            method: details.method,
            status: 'Completed',
            note: details.note,
          },
        });
      }

      setPayments(prev => {
        const next = [payment, ...prev];
        saveCachedPayments(bizId, next);
        return next;
      });

      // Refresh the affected order from the local state using the payment amount.
      setOrders(prev => {
        const next = prev.map(order => {
          if (order.id !== details.orderId) return order;
          return { ...order, paidAmount: Math.min(order.totalAmount, order.paidAmount + details.amount) };
        });
        saveCachedOrders(bizId, next);
        return next;
      });

      addToast(tr(
        `Payment of Rs. ${Number(details.amount).toLocaleString()} recorded successfully!`,
        `Rs. ${Number(details.amount).toLocaleString()} کی ادائیگی کامیابی سے درج ہو گئی!`,
        `Rs. ${Number(details.amount).toLocaleString()} ki payment kamyabi se darj ho gayi!`
      ), 'success');
    } catch (error: any) {
      console.error('Payment save failed:', error);
      addToast(error?.message || tr('Unable to record payment', 'ادائیگی درج نہیں ہو سکی', 'Payment darj nahi ho saki'), 'error');
    }
  };

  const handleAddStaff = async (data: Omit<StaffMember,'id'|'businessId'>) => {
    let bizId = currentBusinessId;
    if (!bizId && supabase) {
      try {
        bizId = await getCurrentBusinessId();
        if (bizId) setCurrentBusinessId(bizId);
      } catch {}
    }

    const withLogin = data as any;
    const staffPin = (data as any).pin || withLogin.pin || '1234';
    let saved: StaffMember;

    if (bizId && supabase) {
      try {
        saved = withLogin.loginEmail && withLogin.loginPassword
          ? await createStaffWithLogin(bizId, withLogin)
          : await createStaff(bizId, { ...data, pin: staffPin } as any);
      } catch (supabaseErr) {
        console.warn('Supabase staff creation notice (fallback to local cache):', supabaseErr);
        saved = {
          id: `staff-${Date.now()}`,
          businessId: bizId,
          ...data,
          pin: staffPin,
        } as StaffMember;
      }
    } else {
      saved = {
        id: `staff-${Date.now()}`,
        businessId: bizId || 'biz-local-main',
        ...data,
        pin: staffPin,
      } as StaffMember;
    }

    const roleTypeVal = (data as any).roleType || (saved as any).roleType || (saved.role === 'POS Cashier' ? 'cashier' : saved.role === 'Manager' ? 'manager' : 'tailor');
    const isTailor = roleTypeVal === 'tailor';
    const directPosVal = isTailor ? false : ((data as any).directInventoryPos !== false);

    saved = {
      ...saved,
      pin: staffPin,
      roleType: roleTypeVal,
      directInventoryPos: directPosVal,
    };

    // Always cache the staff account for instant credentials login & persistence
    saveStaffAccount({
      id: saved.id,
      businessId: saved.businessId || bizId || (workshop as any)?.businessId || 'biz_habib_fabrics',
      name: saved.name,
      phone: saved.phone,
      email: withLogin.loginEmail ? withLogin.loginEmail.toLowerCase().trim() : (saved.loginEmail || `${saved.name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'staff'}-${Date.now()}@darzzy.internal`),
      password: withLogin.loginPassword || 'demo1234',
      pin: staffPin,
      role: saved.role,
      roleType: roleTypeVal,
      directInventoryPos: directPosVal,
      workshopEmail: workshop?.email || 'contact@darzzy.com',
      payType: saved.payType,
      payRate: saved.payRate,
      joiningDate: saved.joiningDate,
      skills: saved.skills,
      notes: saved.notes,
      active: saved.active,
    });

    const newDigits = (saved.phone || '').replace(/\D/g, '').slice(-10);
    const updatedStaff = [
      ...staff.filter((s) => {
        if (s.id === saved.id) return false;
        if (s.name.toLowerCase().trim() === saved.name.toLowerCase().trim()) return false;
        const sDigits = (s.phone || '').replace(/\D/g, '').slice(-10);
        if (newDigits && sDigits && sDigits === newDigits) return false;
        return true;
      }),
      saved,
    ];
    setStaff(updatedStaff);
    if (bizId) {
      try {
        await syncStaffToCloud(bizId, updatedStaff);
      } catch {}
    }
    addToast(`${saved.name} added to Workers`, 'success');
  };

  const handleUpdateStaff = async (id: string, changes: Partial<StaffMember>) => {
    let bizId = currentBusinessId || (workshop as any)?.businessId || 'biz_habib_fabrics';
    const existing = staff.find(s => s.id === id);
    let saved: StaffMember;
    if (bizId && supabase) {
      try {
        const supSaved = await updateStaff(bizId, id, changes);
        saved = { ...(existing || {}), ...supSaved, ...changes };
      } catch {
        saved = { ...(existing || {}), ...changes, id } as StaffMember;
      }
    } else {
      saved = { ...(existing || {}), ...changes, id } as StaffMember;
    }

    const updatedPin = (changes as any).pin || existing?.pin || '1234';
    const updatedRoleType = (changes as any).roleType || existing?.roleType || saved.roleType || 'tailor';
    const isTailorUpdated = updatedRoleType === 'tailor';
    const updatedDirectPos = isTailorUpdated ? false : ((changes as any).directInventoryPos !== undefined ? (changes as any).directInventoryPos : (existing?.directInventoryPos !== false));

    saved = {
      ...saved,
      businessId: saved.businessId || bizId,
      pin: updatedPin,
      roleType: updatedRoleType,
      directInventoryPos: updatedDirectPos,
    };

    saveStaffAccount({
      id: saved.id,
      businessId: saved.businessId || bizId,
      name: saved.name,
      phone: saved.phone,
      email: saved.loginEmail || `${saved.name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'staff'}-${Date.now()}@darzzy.internal`,
      password: (changes as any).loginPassword || (existing as any)?.loginPassword || 'demo1234',
      pin: updatedPin,
      role: saved.role,
      roleType: updatedRoleType,
      directInventoryPos: updatedDirectPos,
      workshopEmail: workshop?.email || 'contact@darzzy.com',
      payType: saved.payType,
      payRate: saved.payRate,
      joiningDate: saved.joiningDate,
      skills: saved.skills,
      notes: saved.notes,
      active: saved.active,
    });

    const updatedStaff = staff.map(s => s.id === id ? saved : s);
    setStaff(updatedStaff);
    if (bizId) {
      try {
        await syncStaffToCloud(bizId, updatedStaff);
      } catch {}
    }
    addToast('Worker details updated', 'info');
  };

  const handleDeleteStaff = async (id: string) => {
    const target = staff.find(s => s.id === id);
    let bizId = currentBusinessId || (workshop as any)?.businessId || 'biz_habib_fabrics';
    if (bizId && supabase) {
      await deleteStaff(bizId, id);
    }
    removeStaffAccount(id);
    if (target?.name) removeStaffAccount(target.name);
    if (target?.loginEmail) removeStaffAccount(target.loginEmail);

    const filtered = staff.filter(s => s.id !== id && (!target?.name || s.name !== target.name));
    setStaff(filtered);
    setAssignments(prev => prev.filter(a => a.staffId !== id));
    setStaffPayments(prev => prev.filter(p => p.staffId !== id));
    if (bizId) {
      try {
        await syncStaffToCloud(bizId, filtered);
      } catch {}
    }
    addToast('Worker removed', 'info');
  };
  const handleAssignOrderToWorker = async (orderId: string, staffId: string, workType: StaffWorkType = 'Full Order') => {
    const bizId = currentBusinessId || (workshop as any)?.businessId || 'biz_habib_fabrics';
    const worker = staff.find(s => s.id === staffId);
    if (!worker) throw new Error('Worker not found.');

    const existingForOrder = assignments.find(a => a.orderId === orderId && a.status !== 'Handed Over');
    if (existingForOrder && existingForOrder.staffId === staffId) return;

    let created: StaffAssignment;
    if (supabase && typeof navigator === 'undefined' || navigator.onLine !== false) {
      try {
        created = await createStaffAssignment(bizId, orderId, staffId, workType, worker.name);
      } catch {
        created = {
          id: `assign_${Date.now()}`,
          orderId,
          staffId,
          staffName: worker.name,
          workType,
          status: 'Pending',
          assignedAt: new Date().toISOString(),
        };
      }
    } else {
      created = {
        id: `assign_${Date.now()}`,
        orderId,
        staffId,
        staffName: worker.name,
        workType,
        status: 'Pending',
        assignedAt: new Date().toISOString(),
      };
    }

    setAssignments(prev => {
      const next = [created, ...prev.filter(a => !(a.orderId === orderId && a.id === existingForOrder?.id))];
      try { localStorage.setItem(`darzzy_assignments_${bizId}`, JSON.stringify(next)); } catch {}
      if (supabase) { void syncAssignmentsToCloud(bizId, next); }
      return next;
    });
    addToast(`Order assigned to ${worker.name}`, 'success');
  };

  const handleUpdateAssignment = async (id: string, changes: Partial<StaffAssignment>) => {
    const bizId = currentBusinessId || (workshop as any)?.businessId || 'biz_habib_fabrics';
    const existingAssign = assignments.find(a => a.id === id);

    // Handle synthesized assignment fallback if ever triggered
    if (id.startsWith('syn_') && !existingAssign) {
      const orderId = id.replace('syn_', '');
      const staffId = currentStaffId || '';
      const worker = staff.find(s => s.id === staffId);
      const created: StaffAssignment = {
        id: `assign_${Date.now()}`,
        orderId,
        staffId,
        staffName: worker?.name || (workshop as any)?.staffName || '',
        workType: 'Full Order',
        status: changes.status || 'Completed',
        assignedAt: new Date().toISOString(),
        completedAt: changes.completedAt,
      };
      setAssignments(prev => {
        const next = [created, ...prev];
        try { localStorage.setItem(`darzzy_assignments_${bizId}`, JSON.stringify(next)); } catch {}
        if (supabase) { void syncAssignmentsToCloud(bizId, next); }
        return next;
      });
      return;
    }

    if (bizId && supabase) {
      try {
        const saved = await updateStaffAssignment(bizId, id, changes);
        setAssignments(prev => {
          const next = prev.map(a => a.id === id ? { ...a, ...saved, ...changes } : a);
          try { localStorage.setItem(`darzzy_assignments_${bizId}`, JSON.stringify(next)); } catch {}
          return next;
        });
        return;
      } catch (err) {
        console.warn('handleUpdateAssignment DB notice (falling back to local):', err);
      }
    }

    setAssignments(prev => {
      const next = prev.map(a => a.id === id ? { ...a, ...changes } : a);
      try { localStorage.setItem(`darzzy_assignments_${bizId}`, JSON.stringify(next)); } catch {}
      return next;
    });
  };
  const handleConfirmOrderComplete = async (orderId: string) => {
    const bizId = currentBusinessId || (workshop as any)?.businessId || 'biz_habib_fabrics';
    const targetOrder = orders.find(o => o.id === orderId);
    const matchedAssign = assignments.find(a => a.orderId === orderId && a.status !== 'Handed Over');
    const worker = staff.find(s => s.id === matchedAssign?.staffId);
    const suitCount = targetOrder?.items?.length ? targetOrder.items.reduce((s, i) => s + (Number(i.qty) || 1), 0) : 1;

    setOrders(prev => {
      const next = prev.map(o => o.id === orderId ? { ...o, status: 'Completed' as OrderStatus } : o);
      saveCachedOrders(bizId, next);
      return next;
    });
    setAssignments(prev => {
      const next = prev.map(a => a.orderId === orderId ? { ...a, status: 'Completed' as const, completedAt: a.completedAt || new Date().toISOString() } : a);
      try { localStorage.setItem(`darzzy_assignments_${bizId}`, JSON.stringify(next)); } catch {}
      if (supabase) { void syncAssignmentsToCloud(bizId, next); }
      return next;
    });

    if (worker) {
      const rate = Number(worker.payRate || 0);
      if (worker.payType === 'Monthly Salary') {
        addToast(`Order confirmed! ${worker.name} — ماہانہ تنخواہ: Rs. ${rate.toLocaleString()}/ماہ`);
      } else {
        const earnedForOrder = rate * suitCount;
        addToast(`Order confirmed! ${worker.name} — فی سوٹ: Rs. ${rate.toLocaleString()} × ${suitCount} = Rs. ${earnedForOrder.toLocaleString()}`);
      }
    } else {
      addToast('Order marked Completed');
    }

    if (bizId && supabase) {
      try {
        await updateOrder(bizId, orderId, { status: 'Completed' });
        await setAssignmentsCompletedForOrder(bizId, orderId, true);
      } catch (err) {
        console.warn('DB confirm order complete notice:', err);
      }
    }
  };

  const handleHandover = async (id: string, newStaffId: string, workType: StaffWorkType, note: string) => {
    const current = assignments.find(a => a.id === id);
    if (!current) throw new Error('Assignment not found.');
    if (currentBusinessId && supabase) {
      const saved = await handoverStaffAssignment(currentBusinessId, id, current.staffId, newStaffId, workType, note);
      setAssignments(prev => [...prev.map(a => a.id === id ? { ...a, status: 'Handed Over' as const, completedAt: undefined, handoverNote: note } : a), saved]);
    } else {
      const localSaved: StaffAssignment = {
        id: `assign_${Date.now()}`,
        orderId: current.orderId,
        staffId: newStaffId,
        workType,
        status: 'Pending',
        assignedAt: new Date().toISOString(),
        handoverFromStaffId: current.staffId,
        handoverNote: note,
      };
      setAssignments(prev => [...prev.map(a => a.id === id ? { ...a, status: 'Handed Over' as const, completedAt: undefined, handoverNote: note } : a), localSaved]);
    }
    addToast('Work handed over successfully');
  };
  const handleAddStaffPayment = async (staffId: string, amount: number, type: StaffPayment['paymentType'], note: string) => {
    if (amount <= 0) throw new Error('Enter a valid payment amount.');
    const bizId = currentBusinessId || 'biz_habib_fabrics';
    let savedRecord: StaffPayment | null = null;
    if (bizId && supabase) {
      try {
        savedRecord = await createStaffPayment(bizId, staffId, amount, type, note);
      } catch (err) {
        console.warn('Supabase staff payment fallback to local cache:', err);
      }
    }
    if (!savedRecord) {
      savedRecord = {
        id: `spay_${Date.now()}`,
        staffId,
        amount,
        paymentType: type,
        paymentDate: new Date().toISOString(),
        note,
      };
    }
    setStaffPayments(prev => {
      const next = [savedRecord!, ...prev];
      try { localStorage.setItem(`darzzy_staff_payments_${bizId}`, JSON.stringify(next)); } catch {}
      return next;
    });
    addToast('Staff payment recorded');
  };

  const handleUpdateOrderStatus = async (orderId: string, status: OrderStatus) => {
    const bizId = currentBusinessId || 'biz-local-main';
    const targetOrder = orders.find(o => o.id === orderId);

    // 1. Instant optimistic state update and local cache persistence
    setOrders(prev => {
      const next = prev.map(o => o.id === orderId ? { ...o, status } : o);
      saveCachedOrders(bizId, next);
      return next;
    });

    setAssignments(prev => {
      const next = prev.map(a => a.orderId === orderId ? {
        ...a,
        status: status === 'Completed' ? 'Completed' as const : (status === 'In Progress' ? 'In Progress' as const : 'Pending' as const),
        completedAt: status === 'Completed' ? (a.completedAt || new Date().toISOString()) : undefined
      } : a);
      try { localStorage.setItem(`darzzy_assignments_${bizId}`, JSON.stringify(next)); } catch {}
      if (supabase && bizId) { void syncAssignmentsToCloud(bizId, next); }
      return next;
    });

    const displayId = targetOrder?.orderNumber;
    const statusLabel = translateOrderStatus(status, tr);
    addToast(tr(
      `Order #${displayId ? String(displayId).padStart(3, '0') : ''} marked as ${status}!`,
      `آرڈر #${displayId ? String(displayId).padStart(3, '0') : ''} کا سٹیٹس "${statusLabel}" ہو گیا!`,
      `Order #${displayId ? String(displayId).padStart(3, '0') : ''} ka status "${statusLabel}" ho gaya!`
    ));

    // 2. Persist to database asynchronously with offline fallback
    try {
      if (currentBusinessId && supabase) {
        await updateOrder(currentBusinessId, orderId, { status });
        await setAssignmentsCompletedForOrder(currentBusinessId, orderId, status === 'Completed');
      }
    } catch (error: any) {
      console.warn('DB order status update notice (cached locally):', error);
      enqueueOfflineAction({
        type: 'order',
        businessId: bizId,
        payload: {
          id: orderId,
          business_id: bizId,
          status,
        },
      });
    }
  };

  const handleDeleteOrder = async (orderId: string) => {
    const bizId = await getEffectiveBusinessId();
    const targetOrder = orders.find(o => o.id === orderId);
    try {
      if (bizId && supabase) {
        await deleteOrder(bizId, orderId);
      }
      clearOfflineQueueForOrder(orderId);
      const nextOrders = orders.filter(o => o.id !== orderId);
      const nextPayments = payments.filter(p => p.orderId !== orderId);
      setOrders(nextOrders);
      setPayments(nextPayments);
      setAssignments(prev => prev.filter(a => a.orderId !== orderId));

      saveCachedOrders(bizId, nextOrders);
      saveCachedPayments(bizId, nextPayments);
      if (currentBusinessId && currentBusinessId !== bizId) {
        saveCachedOrders(currentBusinessId, nextOrders);
        saveCachedPayments(currentBusinessId, nextPayments);
      }

      if (targetOrder?.customerId) {
        const remainingCount = nextOrders.filter(o => o.customerId === targetOrder.customerId).length;
        const nextCustomers = customers.map(c =>
          c.id === targetOrder.customerId ? { ...c, orderCount: remainingCount } : c
        );
        updateCustomers(nextCustomers);
        saveCachedCustomers(bizId, nextCustomers);
        if (currentBusinessId && currentBusinessId !== bizId) {
          saveCachedCustomers(currentBusinessId, nextCustomers);
        }
      }

      addToast(tr('Order deleted permanently', 'آرڈر مستقل طور پر حذف ہو گیا', 'Order permanently delete ho gaya'), 'info');
    } catch (error: any) {
      console.error('Delete order failed:', error);
      addToast(error?.message || tr('Unable to delete order from database', 'آرڈر حذف نہیں ہو سکا', 'Order delete nahi ho saka'), 'error');
    }
  };

  const handleDeletePayment = async (paymentId: string) => {
    const bizId = await getEffectiveBusinessId();
    try {
      const targetPayment = payments.find(p => p.id === paymentId);
      if (supabase) {
        await deletePayment(bizId, paymentId);
      }
      const nextPayments = payments.filter(p => p.id !== paymentId);
      setPayments(nextPayments);
      saveCachedPayments(bizId, nextPayments);
      if (currentBusinessId && currentBusinessId !== bizId) {
        saveCachedPayments(currentBusinessId, nextPayments);
      }

      if (supabase) {
        const refreshedOrders = await fetchOrders(bizId);
        if (Array.isArray(refreshedOrders)) {
          setOrders(refreshedOrders);
          saveCachedOrders(bizId, refreshedOrders);
          if (currentBusinessId && currentBusinessId !== bizId) {
            saveCachedOrders(currentBusinessId, refreshedOrders);
          }
        }
      } else if (targetPayment?.orderId) {
        const nextOrders = orders.map(o =>
          o.id === targetPayment.orderId
            ? { ...o, paidAmount: Math.max(0, o.paidAmount - Number(targetPayment.amount || 0)) }
            : o
        );
        setOrders(nextOrders);
        saveCachedOrders(bizId, nextOrders);
      }
      addToast(tr('Payment deleted permanently', 'ادائیگی مستقل طور پر حذف ہو گئی', 'Payment permanently delete ho gayi'), 'info');
    } catch (error: any) {
      console.error('Payment delete failed:', error);
      addToast(error?.message || tr('Unable to remove payment', 'ادائیگی حذف نہیں ہو سکی', 'Payment delete nahi ho saki'), 'error');
    }
  };

  // Inventory & POS Handlers
  const handleSaveInventoryItem = (itemData: Partial<InventoryItem>) => {
    if (itemData.id) {
      setInventory(prev => prev.map(item => item.id === itemData.id ? { ...item, ...itemData, updatedAt: new Date().toISOString() } as InventoryItem : item));
      addToast('Inventory item updated successfully.', 'success');
    } else {
      const newItem: InventoryItem = {
        id: `inv-${Date.now()}`,
        businessId: currentBusinessId || undefined,
        name: itemData.name || 'New Item',
        code: itemData.code || `ITM-${Math.floor(100 + Math.random() * 900)}`,
        category: itemData.category || 'Fabric',
        unit: itemData.unit || 'Meters',
        quantity: Number(itemData.quantity) || 0,
        minStockAlert: Number(itemData.minStockAlert) || 5,
        costPrice: Number(itemData.costPrice) || 0,
        sellingPrice: Number(itemData.sellingPrice) || 0,
        color: itemData.color,
        brand: itemData.brand,
        supplierName: itemData.supplierName,
        supplierPhone: itemData.supplierPhone,
        rackLocation: itemData.rackLocation,
        notes: itemData.notes,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setInventory(prev => [newItem, ...prev]);
      if (newItem.quantity > 0) {
        const initialLog: InventoryLog = {
          id: `log-${Date.now()}`,
          businessId: currentBusinessId || undefined,
          itemId: newItem.id,
          itemName: newItem.name,
          type: 'Stock In',
          quantityChange: newItem.quantity,
          previousQuantity: 0,
          newQuantity: newItem.quantity,
          unitPrice: newItem.costPrice,
          totalPrice: newItem.quantity * newItem.costPrice,
          reason: 'Initial stock entry',
          date: new Date().toISOString(),
        };
        setInventoryLogs(prev => [initialLog, ...prev]);
      }
      addToast(`"${newItem.name}" added to inventory.`, 'success');
    }
  };

  const handleDeleteInventoryItem = (itemId: string) => {
    setInventory(prev => prev.filter(i => i.id !== itemId));
    addToast('Item removed from inventory.', 'info');
  };

  const handleAdjustStock = (
    itemId: string,
    type: InventoryLogType,
    quantityChange: number,
    unitPrice?: number,
    reason?: string
  ) => {
    const targetItem = inventory.find(i => i.id === itemId);
    if (!targetItem) return;

    const previousQuantity = targetItem.quantity;
    const newQuantity = Math.max(0, previousQuantity + quantityChange);

    setInventory(prev => prev.map(i => i.id === itemId ? { ...i, quantity: newQuantity, updatedAt: new Date().toISOString() } : i));

    const newLog: InventoryLog = {
      id: `log-${Date.now()}`,
      businessId: currentBusinessId || undefined,
      itemId,
      itemName: targetItem.name,
      type,
      quantityChange,
      previousQuantity,
      newQuantity,
      unitPrice: unitPrice ?? targetItem.costPrice,
      totalPrice: unitPrice ? Math.abs(quantityChange) * unitPrice : undefined,
      reason,
      date: new Date().toISOString(),
    };
    setInventoryLogs(prev => [newLog, ...prev]);
    addToast(`Stock ${quantityChange > 0 ? 'increased' : 'adjusted'} for ${targetItem.name}.`, 'success');
  };

  const handleCompletePOSSale = (sale: POSSaleRecord) => {
    setPosSales(prev => [sale, ...prev]);
    // Deduct stock for each item sold
    setInventory(prev => {
      let updated = [...prev];
      sale.items.forEach(cartItem => {
        updated = updated.map(invItem => {
          if (invItem.id === cartItem.item.id) {
            const newQty = Math.max(0, invItem.quantity - cartItem.quantity);
            return { ...invItem, quantity: newQty, updatedAt: new Date().toISOString() };
          }
          return invItem;
        });
      });
      return updated;
    });

    // Create logs for each item
    const newLogs: InventoryLog[] = sale.items.map(cartItem => ({
      id: `log-pos-${Date.now()}-${Math.random()}`,
      businessId: currentBusinessId || undefined,
      itemId: cartItem.item.id,
      itemName: cartItem.item.name,
      type: 'POS Sale',
      quantityChange: -cartItem.quantity,
      unitPrice: cartItem.unitPrice,
      totalPrice: cartItem.total,
      customerName: sale.customerName,
      customerMobile: sale.customerMobile,
      reason: `Retail POS Receipt POS-${sale.saleNumber}`,
      date: new Date().toISOString(),
    }));
    setInventoryLogs(prev => [...newLogs, ...prev]);
    addToast(`POS Sale POS-${sale.saleNumber} completed for Rs. ${sale.totalAmount.toLocaleString()}.`, 'success');
  };

  // Measurements Handlers — persisted in Supabase
  const handleSaveMeasurement = async (
    customerId: string,
    garmentType: string,
    unit: MeasurementUnit,
    values: Record<string, string>,
    notes: string,
    updatedBy: string,
    profileName: string = 'Self',
    personRelation?: string,
    personName?: string
  ) => {
    try {
      const bizId = await getEffectiveBusinessId();
      const targetProfile = profileName?.trim() || 'Self';
      const isOffline = !supabase || (typeof navigator !== 'undefined' && navigator.onLine === false);
      let saved: CustomerMeasurementRecord;

      if (!isOffline) {
        saved = await saveMeasurement(
          bizId,
          customerId,
          garmentType,
          unit,
          values,
          notes,
          updatedBy,
          targetProfile,
          personRelation,
          personName
        );
      } else {
        saved = {
          id: `meas_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          garmentType,
          profileName: targetProfile,
          personRelation,
          personName,
          unit,
          values,
          notes: notes || undefined,
          updatedBy: updatedBy.trim() || 'Master Tailor',
          updatedAt: new Date().toISOString(),
        };
      }

      setCustomers((prevCustomers) => {
        const updatedList = prevCustomers.map((c) => {
          if (c.id !== customerId) return c;

          const existingMeasurements = c.measurements || [];
          const matchProfile = (m: CustomerMeasurementRecord) => 
            (m.profileName || 'Self').toLowerCase() === targetProfile.toLowerCase() && 
            m.garmentType.toLowerCase() === garmentType.toLowerCase();

          const previousActive = existingMeasurements.find(matchProfile);
          const filteredMeasurements = existingMeasurements.filter(m => !matchProfile(m));

          let updatedFamily = c.familyMembers || [];
          if (personRelation && personRelation !== 'Self') {
            const rawMemName = (personName?.trim() || personRelation);
            const cleanMemName = rawMemName.toLowerCase().startsWith(personRelation.toLowerCase())
              ? rawMemName.slice(personRelation.length).replace(/^[:\s\-()]+/, '').replace(/[)]+$/, '').trim() || rawMemName
              : rawMemName;

            const isAlreadyPresent = updatedFamily.some((f) => {
              const relMatch = f.relation.toLowerCase() === personRelation.toLowerCase();
              const fNameClean = (f.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
              const targetNameClean = cleanMemName.toLowerCase().replace(/[^a-z0-9]/g, '');
              const rawNameClean = rawMemName.toLowerCase().replace(/[^a-z0-9]/g, '');
              return relMatch && (fNameClean === targetNameClean || fNameClean === rawNameClean || fNameClean.includes(targetNameClean) || targetNameClean.includes(fNameClean));
            });

            if (!isAlreadyPresent) {
              updatedFamily = [...updatedFamily, {
                id: `fam_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
                name: cleanMemName,
                relation: personRelation,
              }];
            }
          }

          return {
            ...c,
            familyMembers: updatedFamily,
            measurements: [saved, ...filteredMeasurements],
            measurementHistory: previousActive
              ? [previousActive, ...(c.measurementHistory || [])]
              : (c.measurementHistory || []),
          };
        });

        if (currentBusinessId) {
          saveCachedCustomers(currentBusinessId, updatedList);
        }
        saveCachedCustomers(bizId, updatedList);
        return updatedList;
      });

      setSelectedCustomer((prev) => {
        if (!prev || prev.id !== customerId) return prev;
        const existingMeasurements = prev.measurements || [];
        const matchProfile = (m: CustomerMeasurementRecord) => 
          (m.profileName || 'Self').toLowerCase() === targetProfile.toLowerCase() && 
          m.garmentType.toLowerCase() === garmentType.toLowerCase();

        const previousActive = existingMeasurements.find(matchProfile);
        const filteredMeasurements = existingMeasurements.filter(m => !matchProfile(m));

        let updatedFamily = prev.familyMembers || [];
        if (personRelation && personRelation !== 'Self') {
          const rawMemName = (personName?.trim() || personRelation);
          const cleanMemName = rawMemName.toLowerCase().startsWith(personRelation.toLowerCase())
            ? rawMemName.slice(personRelation.length).replace(/^[:\s\-()]+/, '').replace(/[)]+$/, '').trim() || rawMemName
            : rawMemName;

          const isAlreadyPresent = updatedFamily.some((f) => {
            const relMatch = f.relation.toLowerCase() === personRelation.toLowerCase();
            const fNameClean = (f.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');
            const targetNameClean = cleanMemName.toLowerCase().replace(/[^a-z0-9]/g, '');
            const rawNameClean = rawMemName.toLowerCase().replace(/[^a-z0-9]/g, '');
            return relMatch && (fNameClean === targetNameClean || fNameClean === rawNameClean || fNameClean.includes(targetNameClean) || targetNameClean.includes(fNameClean));
          });

          if (!isAlreadyPresent) {
            updatedFamily = [...updatedFamily, {
              id: `fam_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
              name: cleanMemName,
              relation: personRelation,
            }];
          }
        }

        return {
          ...prev,
          familyMembers: updatedFamily,
          measurements: [saved, ...filteredMeasurements],
          measurementHistory: previousActive
            ? [previousActive, ...(prev.measurementHistory || [])]
            : (prev.measurementHistory || []),
        };
      });

      const profileLabel = targetProfile !== 'Self' ? ` (${targetProfile})` : '';
      const garmentLabel = translateGarmentList(garmentType, tr);
      addToast(tr(
        `Saved ${garmentType} measurements (${unit})${profileLabel} successfully!`,
        `${garmentLabel} کا ناپ (${unit === 'CM' ? 'سینٹی میٹر' : 'انچ'})${profileLabel} محفوظ ہو گیا!`,
        `${garmentLabel} ka naap (${unit})${profileLabel} save ho gaya!`
      ), 'success');
      return saved;
    } catch (error) {
      console.error('Failed to save measurement:', error);
      addToast(error instanceof Error ? error.message : tr('Could not save measurement', 'ناپ محفوظ نہیں ہو سکا', 'Naap save nahi ho saka'), 'error');
    }
  };

  const handleDeleteMeasurement = async (customerId: string, measurementId: string) => {
    try {
      const bizId = await getEffectiveBusinessId();
      if (supabase) {
        await deleteMeasurement(bizId, customerId, measurementId);
      }

      const updatedList = customers.map((c) => {
        if (c.id !== customerId) return c;
        return {
          ...c,
          measurements: (c.measurements || []).filter((m) => m.id !== measurementId),
          measurementHistory: (c.measurementHistory || []).filter((m) => m.id !== measurementId),
        };
      });

      updateCustomers(updatedList);
      saveCachedCustomers(bizId, updatedList);
      if (currentBusinessId && currentBusinessId !== bizId) {
        saveCachedCustomers(currentBusinessId, updatedList);
      }
      addToast(tr('Measurement deleted permanently', 'ناپ مستقل طور پر حذف ہو گیا', 'Naap permanently delete ho gaya'), 'info');
    } catch (error) {
      console.error('Failed to delete measurement:', error);
      addToast(error instanceof Error ? error.message : tr('Could not remove measurement', 'ناپ حذف نہیں ہو سکا', 'Naap delete nahi ho saka'), 'error');
    }
  };

  const handleDeleteCustomer = async (customer: Customer) => {
    const confirmed = window.confirm(
      tr(
        `Delete ${customer.name} and all of their orders, measurements and payment history? This cannot be undone.`,
        `کیا آپ ${customer.name} اور ان کے تمام آرڈرز، ناپ اور ادائیگیوں کا ریکارڈ حذف کرنا چاہتے ہیں؟ یہ عمل واپس نہیں ہو سکے گا۔`,
        `Kya aap ${customer.name} aur unke tamam orders, naap aur payments delete karna chahte hain?`
      )
    );
    if (!confirmed) return;
    try {
      const bizId = await getEffectiveBusinessId();
      if (supabase) {
        await deleteCustomer(bizId, customer.id, customer.mobile, customer.name);
      }
      clearOfflineQueueForCustomer(customer.id);
      const coreCustMobile = getPakistaniCoreNumber(customer.mobile || '');

      const nextCustomers = customers.filter(c => c.id !== customer.id);

      const deletedOrderIds = new Set<string>();
      const nextOrders = orders.filter(o => {
        const coreOrdMobile = getPakistaniCoreNumber(o.mobile || '');
        const matchId = o.customerId === customer.id;
        const matchMobile = Boolean(!o.customerId && coreCustMobile && coreOrdMobile && coreCustMobile === coreOrdMobile);
        if (matchId || matchMobile) {
          deletedOrderIds.add(o.id);
          clearOfflineQueueForOrder(o.id);
          return false;
        }
        return true;
      });

      const nextPayments = payments.filter(p => p.customerId !== customer.id && !deletedOrderIds.has(p.orderId));

      setCustomers(nextCustomers);
      setOrders(nextOrders);
      setPayments(nextPayments);
      setAssignments(prev => prev.filter(a => !deletedOrderIds.has(a.orderId)));

      saveCachedCustomers(bizId, nextCustomers);
      saveCachedOrders(bizId, nextOrders);
      saveCachedPayments(bizId, nextPayments);
      if (currentBusinessId && currentBusinessId !== bizId) {
        saveCachedCustomers(currentBusinessId, nextCustomers);
        saveCachedOrders(currentBusinessId, nextOrders);
        saveCachedPayments(currentBusinessId, nextPayments);
      }

      if (selectedCustomer?.id === customer.id) {
        setSelectedCustomer(null);
        setActiveTab('customers');
      }
      addToast(tr(`${customer.name} deleted permanently`, `${customer.name} مستقل طور پر حذف ہو گئے`, `${customer.name} permanently delete ho gaye`), 'info');
    } catch (error: any) {
      console.error('Customer delete failed:', error);
      addToast(error?.message || tr('Unable to delete customer', 'کسٹمر حذف نہیں ہو سکا', 'Customer delete nahi ho saka'), 'error');
    }
  };

  // Note management on customer profile
  const handleAddNote = async (customerId: string, noteText: string) => {
    const newNote: CustomerNote = {
      id: `note-${Date.now()}`,
      text: noteText,
      createdAt: new Date().toISOString(),
    };

    const updatedList = customers.map((c) => {
      if (c.id === customerId) {
        return {
          ...c,
          notes: [newNote, ...c.notes],
        };
      }
      return c;
    });

    try {
      const customer = customers.find((c) => c.id === customerId);
      if (!customer) return;
      await persistCustomer(customerId, { notes: [newNote, ...customer.notes] });
      addToast(tr('Client fitting note recorded', 'کسٹمر کا نوٹ محفوظ ہو گیا', 'Customer ka note save ho gaya'));
    } catch (error: any) {
      console.error('Note save failed:', error);
      addToast(error?.message || tr('Unable to save note', 'نوٹ محفوظ نہیں ہو سکا', 'Note save nahi ho saka'), 'error');
    }
  };

  const handleDeleteNote = async (customerId: string, noteId: string) => {
    try {
      const customer = customers.find((c) => c.id === customerId);
      if (!customer) return;
      await persistCustomer(customerId, {
        notes: customer.notes.filter((n) => n.id !== noteId),
      });
      addToast(tr('Note deleted', 'نوٹ حذف کر دیا گیا', 'Note delete ho gaya'), 'info');
    } catch (error: any) {
      console.error('Note delete failed:', error);
      addToast(error?.message || tr('Unable to delete note', 'نوٹ حذف نہیں ہو سکا', 'Note delete nahi ho saka'), 'error');
    }
  };

  const handleNavigateToCustomersWithQuery = (query?: string) => {
    if (query !== undefined) {
      setListSearchQuery(query);
    }
    setSelectedCustomer(null);
    setActiveTab('customers');
  };

  const handleRestoreBackup = async (file: File) => {
    const bizId = await getEffectiveBusinessId();
    let raw: any;
    try {
      raw = JSON.parse(await file.text());
    } catch {
      throw new Error('This is not a valid JSON backup file.');
    }
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.customers) || !Array.isArray(raw.orders)) {
      throw new Error('This is not a valid backup file.');
    }

    const safeIso = (value: any): string | null => {
      if (!value) return null;
      const d = new Date(value);
      return Number.isNaN(d.getTime()) ? null : d.toISOString();
    };
    const safeIsoOrNow = (value: any): string => safeIso(value) || new Date().toISOString();
    const ensureUuid = (id: any, map?: Map<string, string>): string => {
      const s = typeof id === 'string' ? id.trim() : '';
      if (s && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(s)) {
        if (map && s) map.set(s, s);
        return s;
      }
      if (map && s && map.has(s)) return map.get(s)!;
      const generated = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : s;
      if (map && s && generated) map.set(s, generated);
      return generated;
    };

    const rawCustomers = raw.customers as any[];
    const rawOrders = raw.orders as any[];
    const rawPayments = Array.isArray(raw.payments) ? raw.payments as any[] : [];
    const rawStaff = Array.isArray(raw.staff) ? raw.staff as any[] : [];
    const rawAssignments = Array.isArray(raw.assignments) ? raw.assignments as any[] : [];
    const rawStaffPayments = Array.isArray(raw.staffPayments) ? raw.staffPayments as any[] : [];

    if (!supabase || !currentBusinessId) {
      if (raw.workshop) { setWorkshop(raw.workshop); saveStoredWorkshop(raw.workshop); }
      setCustomers(rawCustomers); saveCachedCustomers(bizId, rawCustomers);
      setOrders(rawOrders); saveCachedOrders(bizId, rawOrders);
      setPayments(rawPayments); saveCachedPayments(bizId, rawPayments);
      if (Array.isArray(raw.staff)) setStaff(rawStaff);
      if (Array.isArray(raw.assignments)) setAssignments(rawAssignments);
      if (Array.isArray(raw.staffPayments)) setStaffPayments(rawStaffPayments);
      if (Array.isArray(raw.categories)) { setCategories(raw.categories); saveCachedCategories(bizId, raw.categories); }
      if (Array.isArray(raw.units)) { setUnits(raw.units); saveCachedUnits(bizId, raw.units); }
      if (Array.isArray(raw.inventory)) { setInventory(raw.inventory); saveCachedInventory(bizId, raw.inventory); }
      if (Array.isArray(raw.inventoryLogs)) { setInventoryLogs(raw.inventoryLogs); saveCachedLogs(bizId, raw.inventoryLogs); }
      if (Array.isArray(raw.posSales)) { setPosSales(raw.posSales); saveCachedPOSSales(bizId, raw.posSales); }
      if (Array.isArray(raw.expenses)) { setExpenses(raw.expenses); saveCachedExpenses(bizId, raw.expenses); }
      addToast('Backup restored successfully!', 'success');
      return {
        customers: rawCustomers.length,
        orders: rawOrders.length,
        payments: rawPayments.length,
        staff: rawStaff.length,
      };
    }

    const client = supabase;
    const candidateUuids = await resolveCandidateBusinessUuids(currentBusinessId || bizId);
    const targetBizId = candidateUuids[0] || (isUuidString(currentBusinessId) ? currentBusinessId : (isUuidString(bizId) ? bizId : null));
    if (!targetBizId) {
      throw new Error('Could not resolve a valid Supabase business ID for this account.');
    }
    await ensureBusinessRecordExists(client, targetBizId, {
      phone: workshop.mobile || raw.workshop?.mobile,
      email: workshop.email || raw.workshop?.email,
      shopName: workshop.shopName || raw.workshop?.shopName,
      ownerName: workshop.ownerName || raw.workshop?.ownerName,
    });

    if (raw.workshop) {
      await updateBusinessProfile(targetBizId, raw.workshop);
      setWorkshop(raw.workshop);
      saveStoredWorkshop(raw.workshop);
    }

    const customerIdMap = new Map<string, string>();
    const orderIdMap = new Map<string, string>();
    const staffIdMap = new Map<string, string>();
    const measurementMetaById = new Map<string, { profileName?: string; personRelation?: string; personName?: string }>();

    for (const c of rawCustomers) {
      const targetCustomerId = ensureUuid(c.id, customerIdMap);
      const custPayload: Record<string, any> = {
        id: targetCustomerId,
        business_id: targetBizId,
        name: c.name,
        mobile: c.mobile,
        email: c.email || null,
        gender: c.gender || null,
        address: c.address || null,
        city: c.city || null,
        tag: c.tag || 'Regular',
        notes: Array.isArray(c.notes) ? c.notes : [],
        order_count: Number(c.orderCount || 0),
        last_visit_date: safeIso(c.lastVisitDate),
        ...(typeof c.customerNumber === 'number' && c.customerNumber > 0 ? { customer_number: c.customerNumber } : {}),
      };
      const { error } = await client.from('customers').upsert(custPayload, { onConflict: 'id' });
      if (error && custPayload.customer_number !== undefined && /unique|duplicate|number/i.test(error.message)) {
        delete custPayload.customer_number;
        const { error: retryErr } = await client.from('customers').upsert(custPayload, { onConflict: 'id' });
        if (retryErr) throw new Error(`Customer restore failed: ${retryErr.message}`);
      } else if (error) {
        throw new Error(`Customer restore failed: ${error.message}`);
      }

      for (const m of c.measurements || []) {
        const targetMeasId = ensureUuid(m.id);
        if (m.profileName || m.personRelation || m.personName) {
          measurementMetaById.set(targetMeasId, {
            profileName: m.profileName,
            personRelation: m.personRelation,
            personName: m.personName,
          });
        }
        const measPayload: Record<string, any> = {
          id: targetMeasId,
          business_id: targetBizId,
          customer_id: targetCustomerId,
          garment_type: m.garmentType,
          unit: m.unit || 'Inches',
          values: m.values && typeof m.values === 'object' ? m.values : {},
          notes: m.notes || null,
          updated_by: m.updatedBy || 'Master Tailor',
          updated_at: safeIsoOrNow(m.updatedAt),
        };
        const { error: me } = await client.from('measurements').upsert({ ...measPayload, is_active: true }, { onConflict: 'id' });
        if (me) {
          const { error: retryErr } = await client.from('measurements').upsert(measPayload, { onConflict: 'id' });
          if (retryErr) throw new Error(`Measurement restore failed: ${retryErr.message}`);
        }
      }
    }

    for (const o of rawOrders) {
      const matchedCustomer =
        rawCustomers.find((c: any) => o.customerId && c.id === o.customerId) ||
        rawCustomers.find((c: any) => c.name === o.customerName && c.mobile === o.mobile);
      const targetCustomerId = matchedCustomer ? (customerIdMap.get(matchedCustomer.id) || ensureUuid(matchedCustomer.id)) : null;
      if (!targetCustomerId) continue;

      const targetOrderId = ensureUuid(o.id, orderIdMap);
      const ordPayload: Record<string, any> = {
        id: targetOrderId,
        business_id: targetBizId,
        customer_id: targetCustomerId,
        garment: o.garment,
        fabric: o.fabric || null,
        status: o.status || 'Pending',
        order_date: safeIsoOrNow(o.date),
        due_date: safeIso(o.dueDate),
        total_amount: Number(o.totalAmount || 0),
        paid_amount: Number(o.paidAmount || 0),
        priority: o.priority || 'Normal',
        notes: o.notes || null,
        ...(o.orderNumber !== undefined && o.orderNumber !== null ? { order_number: o.orderNumber } : {}),
      };
      const { error } = await client.from('orders').upsert(ordPayload, { onConflict: 'id' });
      if (error && ordPayload.order_number !== undefined && /unique|duplicate|number/i.test(error.message)) {
        delete ordPayload.order_number;
        const { error: retryErr } = await client.from('orders').upsert(ordPayload, { onConflict: 'id' });
        if (retryErr) throw new Error(`Order restore failed: ${retryErr.message}`);
      } else if (error) {
        throw new Error(`Order restore failed: ${error.message}`);
      }
    }

    const { data: existingPayRows } = await client
      .from('payments')
      .select('id, payment_number')
      .eq('business_id', targetBizId);
    const existingPayIds = new Set<string>((existingPayRows || []).map((r: any) => r.id));

    // Also check if any backup payment IDs already exist under a different business_id (prevents payments_pkey error)
    const backupPayIds = rawPayments.map((p: any) => (typeof p.id === 'string' && isUuidString(p.id) ? p.id : null)).filter(Boolean) as string[];
    if (backupPayIds.length > 0) {
      const { data: existingById } = await client
        .from('payments')
        .select('id, payment_number')
        .in('id', backupPayIds);
      for (const r of existingById || []) {
        existingPayIds.add(r.id);
      }
    }

    const takenPayNumbers = new Set<number>();
    let maxPayNumber = 0;
    for (const r of existingPayRows || []) {
      const n = Number(r.payment_number);
      if (!Number.isNaN(n) && n > 0) {
        takenPayNumbers.add(n);
        if (n > maxPayNumber) maxPayNumber = n;
      }
    }
    const nextFreePayNumber = () => {
      let candidate = maxPayNumber + 1;
      while (takenPayNumbers.has(candidate)) candidate++;
      takenPayNumbers.add(candidate);
      maxPayNumber = candidate;
      return candidate;
    };

    for (const p of rawPayments) {
      const matchedOrder = rawOrders.find((o: any) => o.id === p.orderId);
      const matchedCustomer =
        rawCustomers.find((c: any) => p.customerId && c.id === p.customerId) ||
        (matchedOrder ? rawCustomers.find((c: any) => (matchedOrder.customerId && c.id === matchedOrder.customerId) || (c.name === matchedOrder.customerName && c.mobile === matchedOrder.mobile)) : undefined);
      const targetOrderId = matchedOrder ? (orderIdMap.get(matchedOrder.id) || ensureUuid(matchedOrder.id)) : null;
      const targetCustomerId = matchedCustomer ? (customerIdMap.get(matchedCustomer.id) || ensureUuid(matchedCustomer.id)) : null;
      if (!targetOrderId || !targetCustomerId) continue;

      const targetPaymentId = ensureUuid(p.id);
      const commonFields: Record<string, any> = {
        business_id: targetBizId,
        order_id: targetOrderId,
        customer_id: targetCustomerId,
        payment_date: safeIsoOrNow(p.date),
        amount: Number(p.amount || 0),
        method: p.method || 'Cash',
        status: p.status || 'Settled',
        note: p.note || null,
      };

      if (existingPayIds.has(targetPaymentId)) {
        // Row already exists — UPDATE directly (avoids payments_pkey & BEFORE INSERT trigger)
        const { error } = await client
          .from('payments')
          .update(commonFields)
          .eq('id', targetPaymentId);
        if (error) throw new Error(`Payment restore failed: ${error.message}`);
      } else {
        // Row was deleted/missing — INSERT with a guaranteed unused payment_number
        const rawPayNum = p.paymentNumber !== undefined && p.paymentNumber !== null ? Number(p.paymentNumber) : null;
        const payNum = rawPayNum !== null && !Number.isNaN(rawPayNum) && rawPayNum > 0 && !takenPayNumbers.has(rawPayNum)
          ? (takenPayNumbers.add(rawPayNum), rawPayNum > maxPayNumber ? (maxPayNumber = rawPayNum) : null, rawPayNum)
          : nextFreePayNumber();

        const { error } = await client
          .from('payments')
          .insert({ ...commonFields, id: targetPaymentId, payment_number: payNum });
        if (error && /payments_pkey/i.test(error.message)) {
          // Primary key already existed (e.g. RLS hid it during select) — UPDATE it instead
          const { error: updErr } = await client
            .from('payments')
            .update(commonFields)
            .eq('id', targetPaymentId);
          if (updErr) throw new Error(`Payment restore failed: ${updErr.message}`);
        } else if (error && /unique|duplicate|payments_business_number_uidx|payment_number/i.test(error.message)) {
          const retryNum = nextFreePayNumber();
          const { error: retryErr } = await client
            .from('payments')
            .insert({ ...commonFields, id: targetPaymentId, payment_number: retryNum });
          if (retryErr && /payments_pkey/i.test(retryErr.message)) {
            const { error: updErr } = await client
              .from('payments')
              .update(commonFields)
              .eq('id', targetPaymentId);
            if (updErr) throw new Error(`Payment restore failed: ${updErr.message}`);
          } else if (retryErr) {
            throw new Error(`Payment restore failed: ${retryErr.message}`);
          }
        } else if (error) {
          throw new Error(`Payment restore failed: ${error.message}`);
        }
        existingPayIds.add(targetPaymentId);
      }
    }

    const { data: existingStaffRows } = await client
      .from('staff_members')
      .select('id')
      .eq('business_id', targetBizId);
    const existingStaffIds = new Set<string>((existingStaffRows || []).map((r: any) => r.id));

    const restoredStaffForCloud: StaffMember[] = [];
    for (const st of rawStaff) {
      const targetStaffId = ensureUuid(st.id, staffIdMap);
      const cleanNotes = String(st.notes || '').replace(/\s*\[?PIN:\d{4,6}\]?/gi, '').trim();
      const dbNotes = st.pin ? `${cleanNotes ? `${cleanNotes} ` : ''}[PIN:${st.pin}]`.trim() : (cleanNotes || null);
      restoredStaffForCloud.push({
        ...st,
        id: targetStaffId,
        businessId: targetBizId,
        notes: cleanNotes || undefined,
      });

      const staffPayload: Record<string, any> = {
        business_id: targetBizId,
        name: st.name,
        phone: st.phone || null,
        role: st.role || 'Tailor',
        skills: Array.isArray(st.skills) ? st.skills : [],
        joining_date: (safeIso(st.joiningDate) || new Date().toISOString()).slice(0, 10),
        pay_type: st.payType || 'Monthly Salary',
        pay_rate: Number(st.payRate || 0),
        active: st.active !== false,
        notes: dbNotes,
      };
      if (st.loginEmail) staffPayload.login_email = st.loginEmail;

      if (existingStaffIds.has(targetStaffId)) {
        // Existing staff — UPDATE directly (skips BEFORE INSERT subscription trigger)
        const { error } = await client.from('staff_members').update(staffPayload).eq('id', targetStaffId);
        if (error && staffPayload.login_email) {
          delete staffPayload.login_email;
          const { error: retryErr } = await client.from('staff_members').update(staffPayload).eq('id', targetStaffId);
          if (retryErr) console.warn('Staff update restore notice:', retryErr.message);
        } else if (error) {
          console.warn('Staff update restore notice:', error.message);
        }
      } else {
        // New/deleted staff — try INSERT, fall back to cloud sync if legacy DB trigger blocks it
        const { error } = await client.from('staff_members').insert({ id: targetStaffId, ...staffPayload });
        if (error && staffPayload.login_email && !/subscription|business feature|upgrade/i.test(error.message)) {
          delete staffPayload.login_email;
          const { error: retryErr } = await client.from('staff_members').insert({ id: targetStaffId, ...staffPayload });
          if (retryErr) console.warn('Staff insert restore notice (cloud sync will preserve):', retryErr.message);
        } else if (error) {
          console.warn('Staff insert restore notice (cloud sync will preserve):', error.message);
        } else {
          existingStaffIds.add(targetStaffId);
        }
      }
    }

    if (restoredStaffForCloud.length > 0) {
      try {
        await syncStaffToCloud(targetBizId, restoredStaffForCloud);
      } catch (cloudErr) {
        console.warn('syncStaffToCloud during restore notice:', cloudErr);
      }
    }

    const restoredAssignmentsForCloud: StaffAssignment[] = [];
    for (const a of rawAssignments) {
      const targetStaffId = staffIdMap.get(a.staffId);
      const targetOrderId = orderIdMap.get(a.orderId);
      if (!targetStaffId || !targetOrderId) continue;
      const targetAssignId = ensureUuid(a.id);
      restoredAssignmentsForCloud.push({
        ...a,
        id: targetAssignId,
        orderId: targetOrderId,
        staffId: targetStaffId,
        assignedAt: safeIsoOrNow(a.assignedAt),
        completedAt: safeIso(a.completedAt) || undefined,
      });

      // Only write to order_staff_assignments table if the staff row exists in Postgres (avoids FK error)
      if (!existingStaffIds.has(targetStaffId)) continue;

      const handoverStaffId = a.handoverFromStaffId ? (staffIdMap.get(a.handoverFromStaffId) || null) : null;
      const { error } = await client.from('order_staff_assignments').upsert({
        id: targetAssignId,
        business_id: targetBizId,
        order_id: targetOrderId,
        staff_id: targetStaffId,
        work_type: a.workType || 'Full Order',
        status: a.status || 'Pending',
        assigned_at: safeIsoOrNow(a.assignedAt),
        completed_at: safeIso(a.completedAt),
        handover_from_staff_id: handoverStaffId && existingStaffIds.has(handoverStaffId) ? handoverStaffId : null,
        handover_note: a.handoverNote || null,
      }, { onConflict: 'id' });
      if (error) console.warn('Assignment restore notice (cloud sync will preserve):', error.message);
    }

    if (restoredAssignmentsForCloud.length > 0) {
      try {
        await syncAssignmentsToCloud(targetBizId, restoredAssignmentsForCloud);
      } catch (cloudErr) {
        console.warn('syncAssignmentsToCloud during restore notice:', cloudErr);
      }
    }

    for (const sp of rawStaffPayments) {
      const targetStaffId = staffIdMap.get(sp.staffId);
      if (!targetStaffId || !existingStaffIds.has(targetStaffId)) continue;
      const targetSpId = ensureUuid(sp.id);
      const { error } = await client.from('staff_payments').upsert({
        id: targetSpId,
        business_id: targetBizId,
        staff_id: targetStaffId,
        amount: Number(sp.amount || 0),
        payment_type: sp.paymentType || 'Salary',
        payment_date: safeIsoOrNow(sp.paymentDate),
        note: sp.note || null,
      }, { onConflict: 'id' });
      if (error) console.warn('Worker payment restore notice:', error.message);
    }

    if (Array.isArray(raw.categories)) { setCategories(raw.categories); saveCachedCategories(currentBusinessId, raw.categories); }
    if (Array.isArray(raw.units)) { setUnits(raw.units); saveCachedUnits(currentBusinessId, raw.units); }
    if (Array.isArray(raw.inventory)) { setInventory(raw.inventory); saveCachedInventory(currentBusinessId, raw.inventory); }
    if (Array.isArray(raw.inventoryLogs)) { setInventoryLogs(raw.inventoryLogs); saveCachedLogs(currentBusinessId, raw.inventoryLogs); }
    if (Array.isArray(raw.posSales)) { setPosSales(raw.posSales); saveCachedPOSSales(currentBusinessId, raw.posSales); }
    if (Array.isArray(raw.expenses)) { setExpenses(raw.expenses); saveCachedExpenses(currentBusinessId, raw.expenses); }

    const [freshCustomers, freshOrders, freshPayments, freshStaff, freshAssignments, freshStaffPayments] = await Promise.all([
      fetchCustomers(targetBizId),
      fetchOrders(targetBizId),
      fetchPayments(targetBizId),
      fetchStaff(targetBizId),
      fetchStaffAssignments(targetBizId),
      fetchStaffPayments(targetBizId),
    ]);

    const enrichedCustomers = freshCustomers.map((c) => ({
      ...c,
      measurements: (c.measurements || []).map((m) => {
        const meta = measurementMetaById.get(m.id);
        return meta ? { ...m, ...meta } : m;
      }),
    }));

    setCustomers(enrichedCustomers);
    setOrders(freshOrders);
    setPayments(freshPayments);
    setStaff(freshStaff);
    setAssignments(freshAssignments);
    setStaffPayments(freshStaffPayments);

    saveCachedCustomers(targetBizId, enrichedCustomers);
    saveCachedOrders(targetBizId, freshOrders);
    saveCachedPayments(targetBizId, freshPayments);
    if (currentBusinessId && currentBusinessId !== targetBizId) {
      saveCachedCustomers(currentBusinessId, enrichedCustomers);
      saveCachedOrders(currentBusinessId, freshOrders);
      saveCachedPayments(currentBusinessId, freshPayments);
    }

    addToast('Backup restored successfully!', 'success');
    return {
      customers: freshCustomers.length,
      orders: freshOrders.length,
      payments: freshPayments.length,
      staff: freshStaff.length,
    };
  };

  const measurementCount = customers.filter(
    (c) => (c.measurements?.length || 0) > 0
  ).length;

  if (showDemoMode) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#F8F7F2] flex items-center justify-center text-slate-500 font-semibold">Loading Interactive Demo…</div>}>
        <DemoDashboardView
          onExit={() => {
            setShowDemoMode(false);
            setShowLoginPage(true);
            setShowLandingPage(false);
          }}
        />
      </Suspense>
    );
  }

  if (!authReady) {
    return <div className="premium-loading min-h-screen bg-[#F8F7F2] flex items-center justify-center text-[#0B1F3A] font-semibold">Loading HABIB FABRICS…</div>;
  }

  // 2. Public QR / Link Order Tracking (when not logged in) OR Authentication Login Page
  if ((!isAuthenticated || showLoginPage) && showPublicTrackOrder) {
    return (
      <Suspense fallback={<div className="min-h-screen bg-[#EFF9F3] flex items-center justify-center text-[#075B3A] font-semibold">Loading Order Tracker…</div>}>
        <PublicTrackOrderView
          initialTailor={{
            id: currentBusinessId || workshop.businessId || 'biz_habib_fabrics',
            shopName: workshop.shopName || 'HABIB FABRICS & TAILORING SHOP',
            ownerName: workshop.ownerName || 'Shahid Khan',
            city: workshop.city || 'Rawalpindi',
            area: 'Naseerabad',
            lat: 33.6,
            lng: 73.0,
            mobile: workshop.mobile || '0341-0004294',
            whatsapp: workshop.whatsapp || '0341-0004294',
            openingHours: '10:00 AM - 10:00 PM',
            services: ['Shalwar Kameez', 'Kurta', 'Waistcoat', 'Coat / Suit'],
            specialties: ['Bespoke Gents Tailoring'],
            portfolio: [],
            description: workshop.tagline || 'GENTS SPECIALIST • BESPOKE TAILORING & FABRICS',
            rating: 5,
            reviewCount: 0,
            address: workshop.address || 'St # 16, Al-Noor Plaza, Main Bazar, Naseerabad, Rawalpindi',
            subscriptionPlan: 'business',
            canTrackOrder: true,
          }}
          onBack={() => {
            setShowPublicTrackOrder(false);
            if (typeof window !== 'undefined') {
              const url = new URL(window.location.href);
              url.searchParams.delete('tab');
              url.searchParams.delete('order');
              url.searchParams.delete('oid');
              window.history.replaceState({}, '', url.pathname + url.search);
            }
          }}
        />
        <ToastContainer toasts={toasts} onDismiss={removeToast} />
      </Suspense>
    );
  }

  if (!isAuthenticated || showLoginPage) {
    return (
      <div className="premium-login-shell min-h-screen bg-[#F4F6FA] font-sans selection:bg-[#0B1F3A]/20">
        <LoginPage 
          onLogin={handleLogin}
          onDemoClick={() => {
            setShowDemoMode(true);
            setShowLoginPage(false);
            updateShowLandingPage(false);
          }}
        />
        <ToastContainer toasts={toasts} onDismiss={removeToast} />
      </div>
    );
  }

  const isTailorOnlyStaff = userRole === 'staff' && 
    !isPosOnlyUser && 
    !isManagerRole &&
    !isCashierRole &&
    savedSessionRoleType !== 'cashier' &&
    savedSessionRoleType !== 'inventory_staff' &&
    savedSessionRoleType !== 'manager' &&
    savedSessionRoleType !== 'admin' &&
    savedSessionDirectPos !== true &&
    currentStaff?.roleType !== 'manager' && 
    currentStaff?.roleType !== 'cashier' && 
    currentStaff?.roleType !== 'inventory_staff' &&
    currentStaff?.roleType !== 'admin' &&
    currentStaff?.directInventoryPos !== true &&
    !userEmail.toLowerCase().includes('hamid') &&
    !userEmail.toLowerCase().includes('demob') &&
    !userEmail.toLowerCase().includes('cashier') &&
    !userEmail.toLowerCase().includes('inventory') &&
    !userEmail.toLowerCase().includes('manager');

  if (isTailorOnlyStaff) {
    return (
      <AppErrorBoundary key="tailor-portal">
        <StaffDashboardView
          staff={staff}
          assignments={assignments}
          staffPayments={staffPayments}
          orders={orders}
          customers={customers}
          currentStaffId={currentStaffId || ''}
          workshop={workshop}
          onUpdateAssignment={handleUpdateAssignment}
          onLogout={handleLogout}
          onRefresh={async()=>{ window.location.reload(); }}
        />
      </AppErrorBoundary>
    );
  }

  if (userRole === 'super_admin') {
    return (
      <AppErrorBoundary key="super-admin">
        <Suspense fallback={<div className="min-h-screen bg-[#F8F7F2] flex items-center justify-center text-slate-500 font-semibold">Loading Super Admin…</div>}>
          <SuperAdminView onLogout={handleLogout} />
        </Suspense>
      </AppErrorBoundary>
    );
  }

  return (
    <AppErrorBoundary key="main-app">
    <div className="premium-app-shell min-h-screen overflow-x-hidden bg-[#F6F7FA] text-[#0B1F3A] flex flex-col lg:flex-row font-sans selection:bg-[#0B1F3A]/20 selection:text-[#0B1F3A] pb-20 lg:pb-0" style={{ fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif" }}>
      <Navbar
        activeTab={activeTab}
        workshop={workshop}
        onSelectTab={handleSelectTab}
        onOpenAddCustomer={() => handleOpenAddCustomer()}
        customerCount={customers.length}
        measurementCount={measurementCount}
        isSuperAdmin={userRole === 'super_admin'}
        isRestrictedPosOnly={false}
      />

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Offline and PWA Install Notification Bar */}
        <OfflinePwaBar />

        {/* Top Header with search, notifications, profile */}
        <TopHeader
          customers={customers}
          workshop={workshop}
          subscription={subscription}
          onSelectCustomer={handleSelectCustomer}
          onOpenAddCustomer={() => handleOpenAddCustomer()}
          onQuickOrder={handleOpenQuickOrder}
          orders={orders}
          payments={payments}
          onLogout={handleLogout}
          onOpenSettings={() => setActiveTab('settings')}
          activeTab={activeTab}
          isRestrictedPosOnly={false}
          roleLabel={
            isOwnerOrAdmin
              ? tr('Owner', 'مالک', 'Owner')
              : isManagerRole
                ? tr('Shop Manager', 'شاپ مینیجر', 'Shop Manager')
                : tr('Staff', 'اسٹاف', 'Staff')
          }
          onBackToDashboard={() => handleSelectTab('dashboard')}
          onNavigateTab={handleSelectTab}
        />

        <main className="flex-1 w-full mx-auto px-3 sm:px-6 lg:px-8 py-5 sm:py-6 pb-24 lg:pb-8 max-w-7xl">
          <Suspense fallback={<div className="p-12 text-center text-slate-500 font-semibold">{tr('Loading HABIB FABRICS workspace…', 'حبیب فیبرکس ورک اسپیس لوڈ ہو رہا ہے...', 'HABIB FABRICS workspace load ho raha hai...')}</div>}>
          {activeTab === 'admin' && userRole === 'super_admin' ? (
            <SuperAdminView />
          ) : activeTab === 'dashboard' && (
            <DashboardView
              customers={customers}
              workshop={workshop}
              onSelectCustomer={handleSelectCustomer}
              onOpenAddCustomer={() => handleOpenAddCustomer()}
              onNavigateTab={handleSelectTab}
              onQuickOrder={handleOpenQuickOrder}
              orders={orders}
              payments={payments}
              subscription={subscription}
              staff={staff}
              assignments={assignments}
              onConfirmOrderComplete={handleConfirmOrderComplete}
              onOpenPaymentModal={() => { setPaymentOrderId(null); setIsPaymentModalOpen(true); }}
            />
          )}

          {activeTab === 'customers' && (
            selectedCustomer ? (
              <CustomerProfileView
                customer={selectedCustomer}
                workshop={workshop}
                onBack={handleBackToCustomerList}
                onEdit={handleOpenEditCustomer}
                onDeleteCustomer={handleDeleteCustomer}
                onQuickOrder={handleOpenQuickOrder}
                onAddNote={handleAddNote}
                onDeleteNote={handleDeleteNote}
                onSaveMeasurement={handleSaveMeasurement}
                onDeleteMeasurement={handleDeleteMeasurement}
                canPrintSlip={true}
                payments={payments}
                orders={orders}
                onDeletePayment={handleDeletePayment}
                onDeleteOrder={handleDeleteOrder}
                onOpenPaymentModal={(orderId) => {
                  setPaymentOrderId(orderId);
                  setIsPaymentModalOpen(true);
                }}
                onUpdateOrderStatus={handleUpdateOrderStatus}
              />
            ) : (
              <CustomerListView
                customers={customers}
                initialSearchQuery={listSearchQuery}
                onSelectCustomer={handleSelectCustomer}
                onEditCustomer={handleOpenEditCustomer}
                onOpenAddCustomer={handleOpenAddCustomer}
                onQuickOrder={handleOpenQuickOrder}
                onDeleteCustomer={handleDeleteCustomer}
                onOpenSmartRegister={() => setSmartRegisterOpen(true)}
                onBackToDashboard={() => handleSelectTab('dashboard')}
              />
            )
          )}

          {activeTab === 'track-order' && (
            <TrackOrderView
              orders={orders}
              onDeleteOrder={handleDeleteOrder}
              onOpenPaymentModal={(orderId) => {
                setPaymentOrderId(orderId);
                setIsPaymentModalOpen(true);
              }}
              onOpenSlip={(ord) => {
                const matchedCustomer =
                  customers.find((c) => c.id === ord.customerId || c.mobile === ord.mobile || c.name === ord.customerName) ||
                  ({
                    id: ord.customerId || ord.id,
                    name: ord.customerName,
                    mobile: ord.mobile || '',
                    tag: 'Regular',
                    orderCount: 1,
                    lastVisitDate: ord.date || '',
                    createdAt: ord.date || new Date().toISOString(),
                    notes: [],
                    measurements: [],
                  } as Customer);
                setNewOrderSlip({ order: ord, customer: matchedCustomer });
              }}
            />
          )}

          {activeTab === 'orders' && (
            <OrdersView
              orders={orders}
              customers={customers}
              workshop={workshop}
              staff={staff}
              assignments={assignments}
              onConfirmOrderComplete={handleConfirmOrderComplete}
              onAssignWorker={handleAssignOrderToWorker}
              onOpenNewOrder={handleOpenQuickOrder}
              onOpenPaymentModal={(orderId) => {
                setPaymentOrderId(orderId || null);
                setIsPaymentModalOpen(true);
              }}
              onUpdateOrderStatus={handleUpdateOrderStatus}
              onDeleteOrder={handleDeleteOrder}
            />
          )}

          {activeTab === 'measurements' && (
            <MeasurementsMainView
              customers={customers}
              selectedCustomer={selectedCustomer}
              workshop={workshop}
              onSelectCustomer={(c) => setSelectedCustomer(c)}
              onSaveMeasurement={handleSaveMeasurement}
              onDeleteMeasurement={handleDeleteMeasurement}
              onQuickOrder={handleOpenQuickOrder}
              canPrintSlip={true}
              onOpenAddCustomer={() => handleOpenAddCustomer()}
              onViewProfile={(c) => {
                handleSelectCustomer(c);
              }}
              onBackToDashboard={() => handleSelectTab('dashboard')}
            />
          )}

          {activeTab === 'payments' && (
            <PaymentsView
              payments={payments}
              customers={customers}
              orders={orders}
              onOpenPaymentModal={(orderId) => {
                setPaymentOrderId(orderId || null);
                setIsPaymentModalOpen(true);
              }}
              onDeletePayment={handleDeletePayment}
            />
          )}

          {activeTab === 'find-tailors' && (
            <FindTailorsView
              onBackToHome={() => setActiveTab('dashboard')}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsView 
              customers={customers} 
              orders={orders} 
              payments={payments} 
              expenses={expenses}
              inventory={inventory}
              posSales={posSales}
              onOpenExpenses={() => setIsExpensesModalOpen(true)}
              onOpenPreviousRecords={() => setIsPreviousRecordModalOpen(true)}
            />
          )}

          {(activeTab === 'settings' || activeTab === 'workers') && (
            <SettingsView
              key={activeTab}
              workshop={workshop}
              subscription={subscription}
              initialSection={activeTab === 'workers' ? 'team' : settingsInitialSection}
              teamOnly={activeTab === 'workers'}
              autoOpenUpgradePlan={settingsAutoUpgradePlan}
              onClearAutoOpenUpgrade={() => setSettingsAutoUpgradePlan(null)}
              customers={customers}
              orders={orders}
              payments={payments}
              staff={staff}
              assignments={assignments}
              staffPayments={staffPayments}
              categories={categories}
              units={units}
              inventory={inventory}
              inventoryLogs={inventoryLogs}
              posSales={posSales}
              expenses={expenses}
              onAddStaff={handleAddStaff}
              canManageStaff={true}
              canUseDigitalShop={true}
              onUpdateStaff={handleUpdateStaff}
              onDeleteStaff={handleDeleteStaff}
              onUpdateAssignment={handleUpdateAssignment}
              onHandover={handleHandover}
              onAddStaffPayment={handleAddStaffPayment}
              onConfirmOrderComplete={handleConfirmOrderComplete}
              onRestoreBackup={handleRestoreBackup}
              onUpdateWorkshop={async (updated) => {
                setWorkshop(updated);
                saveStoredWorkshop(updated);
                if (currentBusinessId && supabase) {
                  try {
                    await updateBusinessProfile(currentBusinessId, updated);
                  } catch (error: any) {
                    console.error('Business profile save failed:', error);
                    addToast(error?.message || 'Could not save business profile to cloud.', 'error');
                  }
                }
              }}
            />
          )}
          </Suspense>
        </main>

        {smartRegisterOpen && currentBusinessId && userRole === 'business_owner' && (
          <Suspense fallback={<div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center text-white font-bold">Loading Smart Register Import…</div>}>
            <SmartRegisterImport
              customers={customers}
              workshop={workshop}
              onClose={() => setSmartRegisterOpen(false)}
              onCreateCustomer={handleSmartImportCreateCustomer}
              onSaveMeasurement={handleSaveMeasurement}
            />
          </Suspense>
        )}

        {/* Tailoring System Footer */}
        <footer className="border-t border-slate-200/70 bg-white/90 py-3.5 mt-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-1.5 text-center sm:text-start">
            <div className="flex items-center gap-2">
              <span className="text-xs font-extrabold text-[#0B1F3A] tracking-[0.06em]">
                {workshop.shopName || 'HABIB FABRICS & TAILORING SHOP'}
              </span>
              <span className="hidden sm:inline w-1 h-1 rounded-full bg-[#C89214]" />
              <span className="hidden sm:inline text-[11px] font-semibold text-slate-400 tracking-wide">
                Gents Specialist
              </span>
            </div>
            <p className="text-[11px] font-medium text-slate-500 tracking-wide">
              {workshop.address
                ? `${workshop.address}${workshop.city && !workshop.address.toLowerCase().includes(workshop.city.toLowerCase()) ? `, ${workshop.city}` : ''}`
                : `${workshop.city || 'Rawalpindi'}, Pakistan`}
            </p>
          </div>
        </footer>
      </div>

      {/* Add / Edit Customer Modal */}
      <CustomerFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSave={handleSaveCustomer}
        existingCustomer={customerToEdit}
        allCustomers={customers}
        prefilledMobile={prefilledMobile}
        onSelectCustomer={handleSelectCustomer}
      />

      {/* Quick New Order Modal with Measurements & Family Flow */}
      <QuickOrderModal
        isOpen={isQuickOrderOpen}
        onClose={() => setIsQuickOrderOpen(false)}
        customer={quickOrderCustomer}
        customers={customers}
        staff={staff}
        inventory={inventory}
        onOpenAddCustomer={handleOpenAddCustomer}
        onConfirmOrder={handleConfirmQuickOrder}
      />

      {/* Record Payment Modal */}
      <PaymentModal
        isOpen={isPaymentModalOpen}
        onClose={() => { setIsPaymentModalOpen(false); setPaymentOrderId(null); }}
        customers={customers}
        orders={orders}
        initialOrderId={paymentOrderId}
        onPaymentRecorded={handlePaymentRecorded}
      />

      {/* Workshop Expenses Modal */}
      <ExpensesModal
        isOpen={isExpensesModalOpen}
        onClose={() => setIsExpensesModalOpen(false)}
        expenses={expenses}
        staff={staff}
        workshop={workshop}
        onAddExpense={handleAddExpense}
        onDeleteExpense={handleDeleteExpense}
      />

      {/* 3-Month Previous Records & Performance Audit Modal */}
      <PreviousRecordModal
        isOpen={isPreviousRecordModalOpen}
        onClose={() => setIsPreviousRecordModalOpen(false)}
        orders={orders}
        payments={payments}
        inventory={inventory}
        inventoryLogs={inventoryLogs}
        posSales={posSales}
        expenses={expenses}
        workshop={workshop}
        staff={staff}
      />

      {/* Auto-Opened Order Slip / Measurement Slip for newly placed order */}
      {newOrderSlip && (
        <FlipPrintSlipModal
          isOpen={Boolean(newOrderSlip)}
          onClose={() => setNewOrderSlip(null)}
          customer={newOrderSlip.customer}
          order={newOrderSlip.order}
          measurement={
            newOrderSlip.customer.measurements?.find(m => 
              m.garmentType === newOrderSlip.order.garment || 
              (newOrderSlip.order.garment?.toLowerCase().includes('shalwar') && m.garmentType === 'Shalwar Kameez') ||
              (newOrderSlip.order.garment?.toLowerCase().includes('kurta') && m.garmentType === 'Kurta') ||
              (newOrderSlip.order.garment?.toLowerCase().includes('waistcoat') && m.garmentType === 'Waistcoat') ||
              (newOrderSlip.order.garment?.toLowerCase().includes('pant') && m.garmentType === 'Pant / Trouser') ||
              (newOrderSlip.order.garment?.toLowerCase().includes('coat') && m.garmentType === 'Coat / Blazer')
            ) || newOrderSlip.customer.measurements?.[0] || null
          }
          workshop={workshop}
          initialSlipType="order"
        />
      )}

      {/* Clean Feedback Toast Notifications */}
      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </div>
    </AppErrorBoundary>
  );
}



