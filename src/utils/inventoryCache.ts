import { InventoryItem, InventoryLog, POSSaleRecord, ExpenseRecord } from '../types';
import { INITIAL_INVENTORY_ITEMS, INITIAL_INVENTORY_LOGS } from '../data/initialInventory';
import { INITIAL_EXPENSES } from '../data/initialExpenses';
import { getCleanDigits } from './pakistanPhone';

export const DEFAULT_CATEGORIES: string[] = [
  'Fabric',
  'Accessories',
  'ReadyMade',
  'Cotton & Lawn',
  'Silk & Boski',
  'Buttons & Bukram',
  'Threads & Laces',
  'Other'
];

export const DEFAULT_UNITS: string[] = [
  'Meters',
  'Yards',
  'Pieces',
  'Rolls',
  'Boxes',
  'Packets',
  'Dozens',
  'Sets'
];

const getScopedKey = (baseKey: string, businessId?: string | null): string => {
  if (!businessId) return baseKey;
  const clean = String(businessId).toLowerCase().trim().replace(/[^a-z0-9_-]/g, '_');
  return `${baseKey}_${clean}`;
};

/**
 * 3-Month Rolling Cleanup for Expenses (90 days)
 */
export function cleanupOldExpenses(expenses: ExpenseRecord[], daysThreshold = 90): ExpenseRecord[] {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysThreshold);
  const cutoffTime = cutoffDate.getTime();

  return expenses.filter((exp) => {
    try {
      const expTime = new Date(exp.date).getTime();
      return isNaN(expTime) || expTime >= cutoffTime;
    } catch {
      return true;
    }
  });
}

/**
 * 3-Month Rolling Cleanup:
 * Retains only logs within the last 90 days.
 * This prevents memory and database bloat.
 */
export function cleanupOldLogs(logs: InventoryLog[], daysThreshold = 90): InventoryLog[] {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysThreshold);
  const cutoffTime = cutoffDate.getTime();

  return logs.filter((log) => {
    try {
      const logTime = new Date(log.date).getTime();
      return isNaN(logTime) || logTime >= cutoffTime;
    } catch {
      return true;
    }
  });
}

/**
 * 3-Month Rolling Cleanup for POS Sales
 */
export function cleanupOldPOSSales(sales: POSSaleRecord[], daysThreshold = 90): POSSaleRecord[] {
  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - daysThreshold);
  const cutoffTime = cutoffDate.getTime();

  return sales.filter((sale) => {
    try {
      const saleTime = new Date(sale.date).getTime();
      return isNaN(saleTime) || saleTime >= cutoffTime;
    } catch {
      return true;
    }
  });
}

// Scoped Caching Helpers
export function loadCachedInventory(businessId?: string | null): InventoryItem[] {
  try {
    const key = getScopedKey('darzzy_inv_items_v3', businessId);
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (err) {
    console.warn('Failed to load inventory cache:', err);
  }
  return INITIAL_INVENTORY_ITEMS;
}

export function saveCachedInventory(businessId: string | null | undefined, items: InventoryItem[]) {
  try {
    const key = getScopedKey('darzzy_inv_items_v3', businessId);
    localStorage.setItem(key, JSON.stringify(items));
  } catch (err) {
    console.warn('Failed to save inventory cache:', err);
  }
}

export function loadCachedCategories(businessId?: string | null): string[] {
  try {
    const key = getScopedKey('darzzy_inv_categories_v3', businessId);
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (err) {
    console.warn('Failed to load category cache:', err);
  }
  return DEFAULT_CATEGORIES;
}

export function saveCachedCategories(businessId: string | null | undefined, categories: string[]) {
  try {
    const key = getScopedKey('darzzy_inv_categories_v3', businessId);
    localStorage.setItem(key, JSON.stringify(categories));
  } catch (err) {
    console.warn('Failed to save category cache:', err);
  }
}

export function loadCachedUnits(businessId?: string | null): string[] {
  try {
    const key = getScopedKey('darzzy_inv_units_v3', businessId);
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (err) {
    console.warn('Failed to load units cache:', err);
  }
  return DEFAULT_UNITS;
}

export function saveCachedUnits(businessId: string | null | undefined, units: string[]) {
  try {
    const key = getScopedKey('darzzy_inv_units_v3', businessId);
    localStorage.setItem(key, JSON.stringify(units));
  } catch (err) {
    console.warn('Failed to save units cache:', err);
  }
}

export function loadCachedLogs(businessId?: string | null): InventoryLog[] {
  try {
    const key = getScopedKey('darzzy_inv_logs_v3', businessId);
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return cleanupOldLogs(parsed);
      }
    }
  } catch (err) {
    console.warn('Failed to load logs cache:', err);
  }
  return INITIAL_INVENTORY_LOGS;
}

export function saveCachedLogs(businessId: string | null | undefined, logs: InventoryLog[]) {
  try {
    const key = getScopedKey('darzzy_inv_logs_v3', businessId);
    const cleaned = cleanupOldLogs(logs);
    localStorage.setItem(key, JSON.stringify(cleaned));
  } catch (err) {
    console.warn('Failed to save logs cache:', err);
  }
}

export function loadCachedPOSSales(businessId?: string | null): POSSaleRecord[] {
  try {
    const key = getScopedKey('darzzy_inv_pos_sales_v3', businessId);
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return cleanupOldPOSSales(parsed);
      }
    }
  } catch (err) {
    console.warn('Failed to load POS sales cache:', err);
  }
  return [];
}

export function saveCachedPOSSales(businessId: string | null | undefined, sales: POSSaleRecord[]) {
  try {
    const key = getScopedKey('darzzy_inv_pos_sales_v3', businessId);
    const cleaned = cleanupOldPOSSales(sales);
    localStorage.setItem(key, JSON.stringify(cleaned));
  } catch (err) {
    console.warn('Failed to save POS sales cache:', err);
  }
}

export function loadCachedExpenses(businessId?: string | null): ExpenseRecord[] {
  try {
    const key = getScopedKey('darzzy_expenses_v3', businessId);
    const raw = localStorage.getItem(key);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return cleanupOldExpenses(parsed);
      }
    }
  } catch (err) {
    console.warn('Failed to load expenses cache:', err);
  }
  return INITIAL_EXPENSES;
}

export function saveCachedExpenses(businessId: string | null | undefined, expenses: ExpenseRecord[]) {
  try {
    const key = getScopedKey('darzzy_expenses_v3', businessId);
    const cleaned = cleanupOldExpenses(expenses);
    localStorage.setItem(key, JSON.stringify(cleaned));
  } catch (err) {
    console.warn('Failed to save expenses cache:', err);
  }
}

export interface StaffAccountCache {
  id: string;
  name: string;
  phone?: string;
  email: string;
  password: string;
  pin?: string;
  role: string;
  roleType: string;
  directInventoryPos: boolean;
  businessId?: string;
  workshopEmail?: string;
  payType?: import('../types').StaffMember['payType'];
  payRate?: number;
  joiningDate?: string;
  skills?: string[];
  notes?: string;
  active?: boolean;
}

export const DEFAULT_STAFF_ACCOUNTS: StaffAccountCache[] = [];

export function loadStaffAccounts(workshopEmail?: string): StaffAccountCache[] {
  try {
    const raw = localStorage.getItem('darzzy_staff_accounts_v4');
    let list: StaffAccountCache[] = [];
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      list = Array.isArray(parsed) ? parsed : [];
    }
    
    // Purge any legacy demo accounts
    list = list.filter(a => 
      a.id !== 'staff-hamid-demo' && 
      a.id !== 'staff-cashier-demo' && 
      !a.name?.toLowerCase().includes('hamid (manager)') && 
      !a.name?.toLowerCase().includes('zahid (cashier)')
    );

    // If workshopEmail is provided, return strictly matching accounts for this specific workshop;
    // when omitted (e.g., Worker login lookup across workshops), return all cached workers.
    if (workshopEmail) {
      const current = workshopEmail.toLowerCase().trim();
      const matched = list.filter(a => {
        const we = (a.workshopEmail || '').toLowerCase().trim();
        return !we || we === current;
      });
      return matched.length > 0 ? matched : list;
    }
    return list;
  } catch (err) {
    console.warn('Failed to load staff accounts cache:', err);
    return [];
  }
}

export function saveStaffAccount(account: StaffAccountCache) {
  try {
    const raw = localStorage.getItem('darzzy_staff_accounts_v4');
    let existing: StaffAccountCache[] = [];
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      existing = Array.isArray(parsed) ? parsed : [];
    }
    
    // Clean out legacy demo accounts
    existing = existing.filter(a => 
      a.id !== 'staff-hamid-demo' && 
      a.id !== 'staff-cashier-demo' && 
      !a.name?.toLowerCase().includes('hamid (manager)') && 
      !a.name?.toLowerCase().includes('zahid (cashier)')
    );
    
    // Deduplicate by ID, email, phone, or exact name
    const accId = (account.id || '').toLowerCase().trim();
    const accEmail = (account.email || '').toLowerCase().trim();
    const accName = (account.name || '').toLowerCase().trim();
    const accPhoneDigits = (account.phone || '').replace(/\D/g, '');
    const accPhoneCore = accPhoneDigits.length >= 10 ? accPhoneDigits.slice(-10) : accPhoneDigits;
    
    existing = existing.filter((a) => {
      const aId = (a.id || '').toLowerCase().trim();
      const aEmail = (a.email || '').toLowerCase().trim();
      const aName = (a.name || '').toLowerCase().trim();
      const aPhoneDigits = (a.phone || '').replace(/\D/g, '');
      const aPhoneCore = aPhoneDigits.length >= 10 ? aPhoneDigits.slice(-10) : aPhoneDigits;
      
      if (accId && aId === accId) return false;
      if (accEmail && aEmail === accEmail) return false;
      if (accName && aName === accName) return false;
      if (accPhoneCore && aPhoneCore && accPhoneCore === aPhoneCore) return false;
      return true;
    });
    
    existing.push(account);
    localStorage.setItem('darzzy_staff_accounts_v4', JSON.stringify(existing));

    // Save PIN references for instant offline authentication
    if (account.pin) {
      const pinClean = String(account.pin).trim();
      if (account.id) {
        localStorage.setItem(`darzzy_pin_${account.id}`, pinClean);
      }
      if (account.name) {
        localStorage.setItem(`darzzy_pin_name_${account.name.toLowerCase().trim()}`, pinClean);
      }
      if (account.email) {
        localStorage.setItem(`darzzy_pin_email_${account.email.toLowerCase().trim()}`, pinClean);
      }
      if (accPhoneDigits) {
        localStorage.setItem(`darzzy_pin_phone_${accPhoneDigits}`, pinClean);
      }
      if (accPhoneCore) {
        localStorage.setItem(`darzzy_pin_phone_${accPhoneCore}`, pinClean);
      }
    }

    // Broadcast local event for instant reactive updates in all components
    try {
      window.dispatchEvent(new CustomEvent('darzzy_staff_updated', { detail: account }));
    } catch {}
  } catch (err) {
    console.warn('Failed to save staff account cache:', err);
  }
}

export function removeStaffAccount(idOrIdentifier: string) {
  try {
    const raw = localStorage.getItem('darzzy_staff_accounts_v4');
    let list: StaffAccountCache[] = [];
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      list = Array.isArray(parsed) ? parsed : [];
    }
    const target = (idOrIdentifier || '').toLowerCase().trim();
    const updated = list.filter((a) => {
      const aId = (a.id || '').toLowerCase().trim();
      const aName = (a.name || '').toLowerCase().trim();
      const aEmail = (a.email || '').toLowerCase().trim();
      return aId !== target && aName !== target && aEmail !== target && !aName.includes(target);
    });
    localStorage.setItem('darzzy_staff_accounts_v4', JSON.stringify(updated));

    try {
      window.dispatchEvent(new CustomEvent('darzzy_staff_updated'));
    } catch {}
  } catch (err) {
    console.warn('Failed to remove staff account cache:', err);
  }
}

export function loadCachedStaffMembers(workshopEmail?: string): import('../types').StaffMember[] {
  if (!workshopEmail) return [];
  const accounts = loadStaffAccounts(workshopEmail);
  return accounts.map(a => {
    const pinToUse = a.pin || 
      (a.id ? localStorage.getItem(`darzzy_pin_${a.id}`) : null) || 
      (a.name ? localStorage.getItem(`darzzy_pin_name_${a.name.toLowerCase().trim()}`) : null) || 
      (a.email ? localStorage.getItem(`darzzy_pin_email_${a.email.toLowerCase().trim()}`) : null) || 
      (a.roleType === 'cashier' ? '5678' : '1234');

    return {
      id: a.id,
      businessId: a.businessId || 'biz-local-main',
      name: a.name,
      phone: a.phone || '',
      role: (a.role || (a.roleType === 'cashier' ? 'POS Cashier' : a.roleType === 'manager' ? 'Manager' : 'Staff')) as any,
      roleType: a.roleType || 'cashier',
      directInventoryPos: a.directInventoryPos !== false,
      loginEmail: a.email,
      pin: pinToUse,
      skills: a.skills || (a.roleType === 'tailor' ? [] : ['POS & Billing', 'Stock Management']),
      joiningDate: a.joiningDate || new Date().toISOString().slice(0, 10),
      payType: (a.payType || 'Monthly Salary') as import('../types').StaffMember['payType'],
      payRate: Number(a.payRate || 0),
      active: a.active !== false,
      notes: a.notes || (a.roleType === 'tailor' ? '' : `Direct Access: ${a.directInventoryPos !== false ? 'Inventory & POS Only' : 'Full Access'} | PIN:${pinToUse}`),
    } as import('../types').StaffMember;
  });
}

export function findStaffByCredentials(email: string, password: string): StaffAccountCache | null {
  try {
    const raw = localStorage.getItem('darzzy_staff_accounts_v4');
    let list: StaffAccountCache[] = [];
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      list = Array.isArray(parsed) ? parsed : [];
    }
    const lowerEmail = email.toLowerCase().trim();
    const inputPass = password.trim();

    return list.find(
      (a) => a.email.toLowerCase().trim() === lowerEmail && (a.password === inputPass || !a.password)
    ) || null;
  } catch {
    return null;
  }
}

function getBusinessCacheKeys(businessId?: string | null): string[] {
  const keys = new Set<string>();
  if (businessId) {
    const bStr = String(businessId).toLowerCase().trim();
    keys.add(bStr);
    const raw = bStr.replace(/^(biz|prof|local|app)_/, '');
    keys.add(raw);
    keys.add(`biz_${raw}`);
    keys.add(`prof_${raw}`);
    keys.add(`local_${raw}`);
    keys.add(`app_${raw}`);
    const digits = getCleanDigits(bStr);
    if (digits) {
      keys.add(digits);
      keys.add(`biz_${digits}`);
      const core = digits.slice(-10);
      keys.add(core);
      keys.add(`0${core}`);
    }
  }
  try {
    const rawSession = localStorage.getItem('darzzy_active_session_v4');
    if (rawSession) {
      const s = JSON.parse(rawSession);
      if (s.businessId) {
        const b = String(s.businessId).toLowerCase().trim();
        keys.add(b);
        const r = b.replace(/^(biz|prof|local|app)_/, '');
        keys.add(r);
        keys.add(`biz_${r}`);
      }
      if (s.currentBusinessId) {
        const cb = String(s.currentBusinessId).toLowerCase().trim();
        keys.add(cb);
        const cr = cb.replace(/^(biz|prof|local|app)_/, '');
        keys.add(cr);
      }
      if (s.email) {
        const e = String(s.email).toLowerCase().trim();
        keys.add(e);
        keys.add(`biz_${e.replace(/[^a-z0-9]/g, '_')}`);
      }
      const mob = s.mobile || s.phone || s.customWorkshop?.mobile || s.customWorkshop?.phone;
      if (mob) {
        const digits = getCleanDigits(mob);
        if (digits) {
          keys.add(digits);
          keys.add(`biz_${digits}`);
          const core = digits.slice(-10);
          keys.add(core);
          keys.add(`0${core}`);
        }
      }
      const sName = s.customWorkshop?.shopName || s.customWorkshop?.ownerName;
      if (sName) {
        const cleanName = sName.toLowerCase().replace(/[^a-z0-9]/g, '_');
        keys.add(cleanName);
      }
    }
  } catch {}
  try {
    const curEmail = localStorage.getItem('darzzy_current_user_email_v4');
    if (curEmail) {
      const e = curEmail.toLowerCase().trim();
      keys.add(e);
      keys.add(`biz_${e.replace(/[^a-z0-9]/g, '_')}`);
    }
  } catch {}
  return Array.from(keys).filter(Boolean);
}

export function loadCachedCustomers(businessId?: string | null): import('../types').Customer[] {
  try {
    const allKeys = getBusinessCacheKeys(businessId);
    for (const key of allKeys) {
      const raw = localStorage.getItem(`darzzy_customers_cache_${key}`);
      if (raw) {
        const list = JSON.parse(raw);
        if (Array.isArray(list) && list.length > 0) {
          return list;
        }
      }
    }

    // Fallback: search all customer cache keys in localStorage (single-shop recovery)
    if (typeof localStorage !== 'undefined') {
      let bestList: import('../types').Customer[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const storageKey = localStorage.key(i);
        if (storageKey && storageKey.startsWith('darzzy_customers_cache_')) {
          const raw = localStorage.getItem(storageKey);
          if (raw) {
            try {
              const list = JSON.parse(raw);
              if (Array.isArray(list) && list.length > 0) {
                const hasMatch = allKeys.some(k => k.length >= 3 && storageKey.toLowerCase().includes(k));
                if (hasMatch) return list;
                if (list.length > bestList.length) bestList = list;
              }
            } catch {}
          }
        }
      }
      if (bestList.length > 0) return bestList;
    }

    return [];
  } catch {
    return [];
  }
}

export function setCloudBackupSyncHandler(_handler: any): void {
  // No-op: Supabase Postgres tables are the authoritative single source of truth
}

export function saveCachedCustomers(businessId: string | null | undefined, customers: import('../types').Customer[]): void {
  try {
    const list = Array.isArray(customers) ? customers : [];
    const allKeys = getBusinessCacheKeys(businessId);
    const json = JSON.stringify(list);
    for (const key of allKeys) {
      localStorage.setItem(`darzzy_customers_cache_${key}`, json);
    }
    if (typeof localStorage !== 'undefined') {
      for (let i = 0; i < localStorage.length; i++) {
        const storageKey = localStorage.key(i);
        if (storageKey && storageKey.startsWith('darzzy_customers_cache_')) {
          const hasMatch = allKeys.some(k => k.length >= 3 && storageKey.toLowerCase().includes(k));
          if (hasMatch) {
            localStorage.setItem(storageKey, json);
          }
        }
      }
    }
  } catch (e) {
    console.error('Failed to save cached customers:', e);
  }
}

export function loadCachedOrders(businessId?: string | null): import('../types').TailoringOrder[] {
  try {
    const allKeys = getBusinessCacheKeys(businessId);
    for (const key of allKeys) {
      const raw = localStorage.getItem(`darzzy_orders_cache_${key}`);
      if (raw) {
        const list = JSON.parse(raw);
        if (Array.isArray(list) && list.length > 0) {
          return list;
        }
      }
    }

    // Fallback: search all order cache keys in localStorage (single-shop recovery)
    if (typeof localStorage !== 'undefined') {
      let bestList: import('../types').TailoringOrder[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const storageKey = localStorage.key(i);
        if (storageKey && storageKey.startsWith('darzzy_orders_cache_')) {
          const raw = localStorage.getItem(storageKey);
          if (raw) {
            try {
              const list = JSON.parse(raw);
              if (Array.isArray(list) && list.length > 0) {
                const hasMatch = allKeys.some(k => k.length >= 3 && storageKey.toLowerCase().includes(k));
                if (hasMatch) return list;
                if (list.length > bestList.length) bestList = list;
              }
            } catch {}
          }
        }
      }
      if (bestList.length > 0) return bestList;
    }

    return [];
  } catch {
    return [];
  }
}

export function saveCachedOrders(businessId: string | null | undefined, orders: import('../types').TailoringOrder[]): void {
  try {
    const list = Array.isArray(orders) ? orders : [];
    const allKeys = getBusinessCacheKeys(businessId);
    const json = JSON.stringify(list);
    for (const key of allKeys) {
      localStorage.setItem(`darzzy_orders_cache_${key}`, json);
    }
    if (typeof localStorage !== 'undefined') {
      for (let i = 0; i < localStorage.length; i++) {
        const storageKey = localStorage.key(i);
        if (storageKey && storageKey.startsWith('darzzy_orders_cache_')) {
          const hasMatch = allKeys.some(k => k.length >= 3 && storageKey.toLowerCase().includes(k));
          if (hasMatch) {
            localStorage.setItem(storageKey, json);
          }
        }
      }
    }
  } catch (e) {
    console.error('Failed to save cached orders:', e);
  }
}

export function loadCachedPayments(businessId?: string | null): import('../types').PaymentRecord[] {
  try {
    const allKeys = getBusinessCacheKeys(businessId);
    for (const key of allKeys) {
      const raw = localStorage.getItem(`darzzy_payments_cache_${key}`);
      if (raw) {
        const list = JSON.parse(raw);
        if (Array.isArray(list) && list.length > 0) {
          return list;
        }
      }
    }
    if (typeof localStorage !== 'undefined') {
      let bestList: import('../types').PaymentRecord[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const storageKey = localStorage.key(i);
        if (storageKey && storageKey.startsWith('darzzy_payments_cache_')) {
          try {
            const list = JSON.parse(localStorage.getItem(storageKey) || '[]');
            if (Array.isArray(list) && list.length > bestList.length) bestList = list;
          } catch {}
        }
      }
      if (bestList.length > 0) return bestList;
    }
    return [];
  } catch {
    return [];
  }
}

export function saveCachedPayments(businessId: string | null | undefined, payments: import('../types').PaymentRecord[]): void {
  try {
    const list = Array.isArray(payments) ? payments : [];
    const allKeys = getBusinessCacheKeys(businessId);
    if (allKeys.length === 0) return;
    const json = JSON.stringify(list);
    for (const key of allKeys) {
      localStorage.setItem(`darzzy_payments_cache_${key}`, json);
    }
  } catch (e) {
    console.error('Failed to save cached payments:', e);
  }
}
