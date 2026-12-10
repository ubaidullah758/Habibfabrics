import { WorkshopProfile } from '../types';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { createClient } from '@supabase/supabase-js';

export const DEFAULT_WORKSHOP: WorkshopProfile = {
  shopName: 'HABIB FABRICS & TAILORING SHOP',
  ownerName: 'Shahid Khan',
  logoUrl: '/habib-fabrics-icon.svg',
  coverUrl: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=1200&q=80',
  mobile: '+92 341 0004 294',
  phone: '+92 302 2000 685',
  whatsapp: '03410004294',
  email: 'contact@habibfabrics.pk',
  city: 'Rawalpindi',
  area: 'Naseerabad, Main Bazar',
  address: 'St # 16, Al-Noor Plaza, Main Bazar, Naseerabad, Rawalpindi',
  lat: 33.6007,
  lng: 73.0279,
  openingHours: '10:00 AM - 10:00 PM (Mon - Sat)',
  services: [
    'Shalwar Kameez',
    'Suiting & Coat Pant',
    'Waistcoat',
    'Kurta Pajama',
    'Sherwani & Prince Coat',
    'Express Alterations'
  ],
  specialties: [
    'Gents Specialist',
    'Master Bespoke Cutting',
    'Premium Suiting & Fabrics',
    'Designer Kurta & Waistcoat'
  ],
  priceRange: 'Rs. 2,500 - Rs. 18,000',
  description: 'Gents Specialist bespoke tailoring & premium fabrics in Naseerabad, Rawalpindi. Master stitching for Shalwar Kameez, Kurta, Waistcoat, Coat Pant & Sherwani.',
  isPublicOnMarketplace: false,
  rating: 5.0,
  reviewCount: 0,
  tagline: 'Gents Specialist • Bespoke Tailoring & Fabrics',
  defaultUnit: 'Inches',
  isDemoAccount: false,
  subscription_plan: 'business',
  subscriptionPlan: 'business',
  plan_id: 'business',
  businessId: 'biz_habib_fabrics',
};

const STORAGE_KEY = 'habib_fabrics_workshop_profile_v1';
const ACCOUNTS_STORAGE_KEY = 'habib_fabrics_registered_accounts_v1';
const CURRENT_USER_KEY = 'habib_fabrics_current_user_email_v1';

export interface UserAccount {
  email: string;
  password?: string;
  pin?: string;
  role?: 'super_admin' | 'business_owner' | 'staff';
  profile: WorkshopProfile;
}

import { getCleanDigits, getPakistaniCoreNumber } from '../utils/pakistanPhone';

const DELETED_BIZ_KEY = 'darzzy_deleted_businesses_v2';

export const isSuperAdminIdentifier = (val?: string | null): boolean => {
  if (!val) return false;
  const s = String(val).toLowerCase().trim();
  if (s === 'admin@darzzy.com' || s === 'admin@darzzy.app' || s === 'super_admin' || s === 'darzzy super admin console') return true;
  return false;
};

export const getDeletedBusinessKeys = (): Set<string> => {
  try {
    const raw = localStorage.getItem(DELETED_BIZ_KEY);
    if (raw) {
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        return new Set(arr.filter((k: string) => !isSuperAdminIdentifier(k)));
      }
    }
  } catch {}
  return new Set();
};

export const markBusinessDeleted = (b: { id?: string; owner_id?: string; phone?: string; email?: string; role?: string; shop_name?: string }): void => {
  if (b.role === 'super_admin' || b.email === 'admin@darzzy.com' || b.shop_name === 'DARZZY Super Admin Console') return;
  try {
    const set = getDeletedBusinessKeys();
    
    if (b.id) {
      set.add(b.id);
      if (b.id.startsWith('prof_')) set.add(b.id.replace('prof_', ''));
      if (b.id.startsWith('local_')) set.add(b.id.replace('local_', ''));
      if (b.id.startsWith('app_')) set.add(b.id.replace('app_', ''));
    }
    if (b.owner_id) {
      set.add(b.owner_id);
      if (b.owner_id.startsWith('owner_')) set.add(b.owner_id.replace('owner_', ''));
    }
    if (b.phone) {
      const core = getPakistaniCoreNumber(b.phone);
      if (core !== '3004875992') {
        set.add(b.phone);
        const digits = getCleanDigits(b.phone);
        if (digits) set.add(digits);
        if (core) {
          set.add(core);
          set.add(`0${core}`);
          set.add(`92${core}`);
          set.add(`+92${core}`);
          set.add(`+92 ${core.slice(0, 3)} ${core.slice(3)}`);
        }
      }
    }
    if (b.email && !isSuperAdminIdentifier(b.email)) {
      set.add(b.email.toLowerCase());
    }
    
    // Safety guard: ensure Super Admin email/role are never in blacklist
    ['admin@darzzy.com', 'admin@darzzy.app', 'super_admin'].forEach(k => set.delete(k));

    localStorage.setItem(DELETED_BIZ_KEY, JSON.stringify(Array.from(set)));

    // Clean active session if currently logged in user was deleted
    try {
      const curSessionRaw = localStorage.getItem('darzzy_active_session_v4');
      if (curSessionRaw) {
        const sess = JSON.parse(curSessionRaw);
        if (sess.role !== 'super_admin') {
          const sessEmail = sess.email?.toLowerCase();
          const sessPhone = sess.customWorkshop?.mobile;
          const sessCore = sessPhone ? getPakistaniCoreNumber(sessPhone) : '';
          const sessBid = sess.businessId || sess.currentBusinessId;
          if (
            (sessEmail && set.has(sessEmail)) ||
            (sessPhone && (set.has(sessPhone) || set.has(getCleanDigits(sessPhone)))) ||
            (sessCore && set.has(sessCore)) ||
            (sessBid && set.has(sessBid))
          ) {
            localStorage.removeItem('darzzy_active_session_v4');
            localStorage.removeItem('darzzy_current_user_email_v4');
            localStorage.removeItem('darzzy_current_user_email');
          }
        }
      }
    } catch {}

    // Clean from all stored account lists
    const accounts = loadStoredAccounts();
    const filtered = accounts.filter(acc => {
      if (acc.role === 'super_admin' || isSuperAdminIdentifier(acc.email) || isSuperAdminIdentifier(acc.profile?.mobile)) return true;
      const email = acc.email?.toLowerCase();
      const phone = acc.profile?.mobile;
      const core = phone ? getPakistaniCoreNumber(phone) : '';
      const bid = acc.profile?.businessId;
      return !(
        (email && set.has(email)) ||
        (phone && (set.has(phone) || set.has(getCleanDigits(phone)))) ||
        (core && set.has(core)) ||
        (bid && set.has(bid))
      );
    });
    localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(filtered));
    localStorage.setItem('darzzy_stored_accounts_v4', JSON.stringify(filtered));
  } catch (e) {
    console.error('Failed to mark business as deleted:', e);
  }
};

export const syncDeletedBlacklistFromCloud = async (): Promise<Set<string>> => {
  const set = getDeletedBusinessKeys();
  if (!isSupabaseConfigured || !supabase) return set;
  try {
    // 1. Check business_applications blacklist record
    const { data: blacklistApps } = await supabase
      .from('business_applications')
      .select('admin_notes, shop_name, phone, email, id')
      .or('shop_name.eq.__DARZZY_DELETED_BLACKLIST__,shop_name.eq.__DELETED__,status.eq.rejected,status.eq.deleted');

    if (Array.isArray(blacklistApps)) {
      for (const app of blacklistApps) {
        if (app.shop_name === '__DARZZY_DELETED_BLACKLIST__' && app.admin_notes) {
          try {
            const arr = JSON.parse(app.admin_notes);
            if (Array.isArray(arr)) {
              arr.forEach((k: string) => {
                if (k && !isSuperAdminIdentifier(k)) set.add(String(k).trim());
              });
            }
          } catch {}
        } else {
          // If individual application was marked deleted/rejected
          if (app.id) set.add(String(app.id));
          if (app.phone) {
            const core = getPakistaniCoreNumber(app.phone);
            if (core && core !== '3004875992') {
              set.add(app.phone);
              set.add(core);
              set.add(`0${core}`);
              set.add(`92${core}`);
            }
          }
          if (app.email && !isSuperAdminIdentifier(app.email)) {
            set.add(app.email.toLowerCase());
          }
        }
      }
    }

    // 2. Check platform_settings deleted_business_keys
    const { data: delRow } = await supabase.from('platform_settings').select('value').eq('key', 'deleted_business_keys').maybeSingle();
    if (delRow?.value) {
      const arr = typeof delRow.value === 'string' ? JSON.parse(delRow.value) : delRow.value;
      if (Array.isArray(arr)) {
        arr.forEach((k: string) => {
          if (k && !isSuperAdminIdentifier(k)) set.add(String(k).trim());
        });
      }
    }

    // Safety guard: Super Admin is never deleted
    ['03004875992', '3004875992', '923004875992', '+923004875992', '0300 4875992', 'admin@darzzy.com', 'admin@darzzy.app', 'super_admin'].forEach(k => set.delete(k));
    localStorage.setItem(DELETED_BIZ_KEY, JSON.stringify(Array.from(set)));
  } catch (e) {
    console.warn('Blacklist sync notice:', e);
  }
  return set;
};

export const persistDeletedBlacklistToCloud = async (keysToAdd: string[]): Promise<void> => {
  if (!isSupabaseConfigured || !supabase) return;
  try {
    const set = getDeletedBusinessKeys();
    keysToAdd.forEach(k => {
      if (k && !isSuperAdminIdentifier(k)) set.add(String(k).trim());
    });
    // Safety guard
    ['03004875992', '3004875992', '923004875992', '+923004875992', '0300 4875992', 'admin@darzzy.com', 'admin@darzzy.app', 'super_admin'].forEach(k => set.delete(k));
    const keyArray = Array.from(set);
    localStorage.setItem(DELETED_BIZ_KEY, JSON.stringify(keyArray));

    // 1. Update platform_settings
    try {
      await supabase.from('platform_settings').upsert({
        key: 'deleted_business_keys',
        value: JSON.stringify(keyArray),
        updated_at: new Date().toISOString()
      }, { onConflict: 'key' });
    } catch {}

    // 2. Upsert into business_applications system blacklist
    try {
      const payload = {
        shop_name: '__DARZZY_DELETED_BLACKLIST__',
        owner_name: 'DARZZY_SYSTEM',
        phone: '00000000000',
        email: 'blacklist@darzzy.app',
        city: 'System',
        shop_address: 'System',
        status: 'rejected',
        admin_notes: JSON.stringify(keyArray),
        updated_at: new Date().toISOString()
      };

      const { data: existingApp } = await supabase.from('business_applications').select('id').eq('shop_name', '__DARZZY_DELETED_BLACKLIST__').maybeSingle();
      if (existingApp?.id) {
        await supabase.from('business_applications').update(payload).eq('id', existingApp.id);
      } else {
        await supabase.from('business_applications').insert(payload);
      }
    } catch {}
  } catch (e) {
    console.warn('Blacklist persist notice:', e);
  }
};

export const unmarkBusinessDeleted = (b: { id?: string; owner_id?: string; phone?: string; email?: string }): void => {
  try {
    const set = getDeletedBusinessKeys();
    if (!set || set.size === 0) return;

    if (b.id) {
      set.delete(b.id);
      if (b.id.startsWith('prof_')) set.delete(b.id.replace('prof_', ''));
      if (b.id.startsWith('local_')) set.delete(b.id.replace('local_', ''));
      if (b.id.startsWith('app_')) set.delete(b.id.replace('app_', ''));
    }
    if (b.owner_id) {
      set.delete(b.owner_id);
      if (b.owner_id.startsWith('owner_')) set.delete(b.owner_id.replace('owner_', ''));
    }
    if (b.phone) {
      set.delete(b.phone);
      const digits = getCleanDigits(b.phone);
      if (digits) set.delete(digits);
      const core = getPakistaniCoreNumber(b.phone);
      if (core) {
        set.delete(core);
        set.delete(`0${core}`);
        set.delete(`92${core}`);
        set.delete(`+92${core}`);
        set.delete(`+92 ${core.slice(0, 3)} ${core.slice(3)}`);
      }
    }
    if (b.email) {
      set.delete(b.email.toLowerCase());
    }
    localStorage.setItem(DELETED_BIZ_KEY, JSON.stringify(Array.from(set)));
  } catch (e) {
    console.error('Failed to unmark business as deleted:', e);
  }
};

export const isBusinessDeleted = (b: { id?: string; owner_id?: string; phone?: string; email?: string; role?: string; shop_name?: string }): boolean => {
  if (b.role === 'super_admin' || b.email === 'admin@darzzy.com' || b.shop_name === 'DARZZY Super Admin Console') {
    return false;
  }
  const set = getDeletedBusinessKeys();
  if (!set || set.size === 0) return false;

  if (b.id) {
    if (set.has(b.id)) return true;
    if (b.id.startsWith('prof_') && set.has(b.id.replace('prof_', ''))) return true;
    if (b.id.startsWith('local_') && set.has(b.id.replace('local_', ''))) return true;
    if (b.id.startsWith('app_') && set.has(b.id.replace('app_', ''))) return true;
  }
  if (b.owner_id) {
    if (set.has(b.owner_id)) return true;
    if (b.owner_id.startsWith('owner_') && set.has(b.owner_id.replace('owner_', ''))) return true;
  }
  if (b.phone) {
    if (set.has(b.phone)) return true;
    const digits = getCleanDigits(b.phone);
    if (digits && set.has(digits)) return true;
    const core = getPakistaniCoreNumber(b.phone);
    if (core && (set.has(core) || set.has(`0${core}`) || set.has(`92${core}`) || set.has(`+92${core}`))) return true;
  }
  if (b.email && set.has(b.email.toLowerCase())) return true;
  return false;
};

export const getSuperAdminPin = (): string => {
  try {
    const saved = localStorage.getItem('darzzy_super_admin_pin');
    if (saved && saved.trim()) return saved.trim();
    const stored = getStoredTailorPin('03004875992') || getStoredTailorPin('super_admin');
    if (stored && stored.trim()) return stored.trim();
  } catch {}
  return '786786';
};

export const getSuperAdminPassword = (): string => {
  try {
    const saved = localStorage.getItem('darzzy_super_admin_password');
    if (saved && saved.trim()) return saved.trim();
  } catch {}
  return '';
};

const getInitialAccounts = (): UserAccount[] => {
  const defaultPin = getStoredTailorPin('03410004294') || getStoredTailorPin('03022000685') || '123456';
  return [
    {
      email: 'contact@habibfabrics.pk',
      password: `hf${defaultPin}00`,
      pin: defaultPin,
      role: 'business_owner',
      profile: {
        ...DEFAULT_WORKSHOP,
        businessId: 'biz_habib_fabrics',
        pin: defaultPin,
        isDemoAccount: false,
      },
    },
  ];
};

export const loadStoredAccounts = (): UserAccount[] => {
  try {
    const saved = localStorage.getItem(ACCOUNTS_STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const deletedSet = getDeletedBusinessKeys();
        const cleaned = parsed
          .filter(a => {
            if (a.role === 'staff' || (a.profile as any)?.staffId || (a.profile as any)?.currentStaffId) return false;
            const email = a.email?.toLowerCase();
            const phone = a.profile?.mobile?.replace(/\D/g, '');
            const core = phone ? getPakistaniCoreNumber(phone) : '';
            const bid = a.profile?.businessId;
            return !(
              (email && deletedSet.has(email)) ||
              (phone && (deletedSet.has(phone) || (core && deletedSet.has(core)))) ||
              (bid && deletedSet.has(bid))
            );
          })
          .map(a => {
            // Repair main Habib Fabrics owner profile if an earlier staff login overwrote ownerName/mobile
            if (a.profile?.businessId === 'biz_habib_fabrics') {
              const mobCore = getPakistaniCoreNumber(a.profile?.mobile || '');
              if (mobCore && mobCore !== '3410004294' && mobCore !== '3022000685') {
                return {
                  ...a,
                  email: DEFAULT_WORKSHOP.email || 'contact@habibfabrics.pk',
                  profile: {
                    ...a.profile,
                    ownerName: DEFAULT_WORKSHOP.ownerName,
                    mobile: DEFAULT_WORKSHOP.mobile,
                    phone: DEFAULT_WORKSHOP.phone,
                    whatsapp: DEFAULT_WORKSHOP.whatsapp,
                    email: DEFAULT_WORKSHOP.email,
                  },
                };
              }
            }
            return a;
          });
        if (cleaned.length > 0) return cleaned;
      }
    }
  } catch (e) {
    console.error('Failed to load accounts:', e);
  }

  const initial = getInitialAccounts();
  try {
    localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(initial));
  } catch {}
  return initial;
};

const TAILOR_PINS_KEY = 'habib_fabrics_tailor_pins_map';

export const getStoredTailorPin = (identifier?: string | null): string | null => {
  if (!identifier) return null;
  try {
    const raw = localStorage.getItem(TAILOR_PINS_KEY);
    if (raw) {
      const map = JSON.parse(raw);
      if (typeof map === 'object' && map !== null) {
        const idStr = String(identifier).trim();
        const idLower = idStr.toLowerCase();
        const cleanDigits = getCleanDigits(idStr);
        const coreDigits = getPakistaniCoreNumber(idStr);

        if (map[idStr]) return String(map[idStr]);
        if (map[idLower]) return String(map[idLower]);
        if (cleanDigits && map[cleanDigits]) return String(map[cleanDigits]);
        if (coreDigits && map[coreDigits]) return String(map[coreDigits]);
      }
    }
  } catch {}
  return null;
};

export const setStoredTailorPin = (identifiers: (string | null | undefined)[], pin: string): void => {
  if (!pin) return;
  try {
    let map: Record<string, string> = {};
    const raw = localStorage.getItem(TAILOR_PINS_KEY);
    if (raw) {
      try { map = JSON.parse(raw) || {}; } catch {}
    }
    const cleanPin = String(pin).trim();
    for (const id of identifiers) {
      if (!id) continue;
      const idStr = String(id).trim();
      map[idStr] = cleanPin;
      map[idStr.toLowerCase()] = cleanPin;
      const cleanDigits = getCleanDigits(idStr);
      if (cleanDigits) map[cleanDigits] = cleanPin;
      const core = getPakistaniCoreNumber(idStr);
      if (core) map[core] = cleanPin;
    }
    localStorage.setItem(TAILOR_PINS_KEY, JSON.stringify(map));
  } catch {}
};

export const saveUserAccount = (account: UserAccount): void => {
  try {
    // Staff / Worker accounts must NEVER overwrite Owner accounts or workshop profiles
    if (account.role === 'staff' || (account.profile as any)?.staffId || (account.profile as any)?.currentStaffId) {
      return;
    }
    const accounts = loadStoredAccounts();
    const accEmail = (account.email || '').toLowerCase().trim();
    const accPhone = account.profile?.mobile || (account as any).phone || '';
    const accDigits = getCleanDigits(accPhone);
    const accCore = getPakistaniCoreNumber(accPhone);
    const accBizId = account.profile?.businessId || (account as any).businessId;
    const cleanPin = account.pin ? String(account.pin).trim() : '';

    // Find if account already exists by email OR phone OR businessId
    const existingIndex = accounts.findIndex((a) => {
      const aEmail = (a.email || '').toLowerCase().trim();
      if (accEmail && aEmail && aEmail === accEmail) return true;
      const aPhone = a.profile?.mobile || (a as any).phone || '';
      const aDigits = getCleanDigits(aPhone);
      const aCore = getPakistaniCoreNumber(aPhone);
      if (accDigits && aDigits && accDigits === aDigits) return true;
      if (accCore && aCore && accCore === aCore) return true;
      const aBizId = a.profile?.businessId || (a as any).businessId;
      if (accBizId && aBizId && accBizId === aBizId) return true;
      return false;
    });

    const finalPin = cleanPin || (existingIndex >= 0 ? accounts[existingIndex].pin : undefined);
    const finalPassword = account.password || (finalPin ? `dz${finalPin}00` : undefined);

    const mergedAccount: UserAccount = {
      ...account,
      email: account.email || (existingIndex >= 0 ? accounts[existingIndex].email : `${accDigits || 'user'}@darzzy.app`),
      password: finalPassword,
      pin: finalPin,
      role: account.role || (existingIndex >= 0 ? accounts[existingIndex].role : 'business_owner'),
      profile: {
        ...DEFAULT_WORKSHOP,
        ...(existingIndex >= 0 ? accounts[existingIndex].profile : {}),
        ...account.profile,
        pin: finalPin,
      }
    };

    if (existingIndex >= 0) {
      accounts[existingIndex] = mergedAccount;
    } else {
      accounts.push(mergedAccount);
    }
    localStorage.setItem(ACCOUNTS_STORAGE_KEY, JSON.stringify(accounts));

    if (finalPin) {
      setStoredTailorPin(
        [
          mergedAccount.email,
          accPhone,
          accDigits,
          accCore,
          accBizId,
          mergedAccount.profile?.shopName,
          mergedAccount.profile?.ownerName
        ],
        finalPin
      );
    }
  } catch (e) {
    console.error('Failed to save account:', e);
  }
};

export const getCurrentUserEmail = (): string | null => {
  try {
    return localStorage.getItem(CURRENT_USER_KEY);
  } catch {
    return null;
  }
};

export const setCurrentUserEmail = (email: string): void => {
  try {
    localStorage.setItem(CURRENT_USER_KEY, email);
  } catch (e) {
    console.error('Failed to set current user email:', e);
  }
};

export const clearCurrentUserEmail = (): void => {
  try {
    localStorage.removeItem(CURRENT_USER_KEY);
  } catch {}
};

export const loadStoredWorkshop = (): WorkshopProfile => {
  try {
    const currentEmail = getCurrentUserEmail();
    if (currentEmail && !currentEmail.toLowerCase().endsWith('@darzzy.app')) {
      const emailKey = `${STORAGE_KEY}_${currentEmail.toLowerCase().trim()}`;
      const emailSaved = localStorage.getItem(emailKey);
      if (emailSaved) {
        const parsed = JSON.parse(emailSaved);
        if (!parsed?.staffId && !parsed?.currentStaffId) {
          return { ...DEFAULT_WORKSHOP, ...parsed, isDemoAccount: false };
        }
      }
      const accounts = loadStoredAccounts();
      const matched = accounts.find((a) => a.email.toLowerCase() === currentEmail.toLowerCase());
      if (matched && !(matched.profile as any)?.staffId) {
        return matched.profile;
      }
    }
  } catch (e) {
    console.error('Failed to load workshop profile:', e);
  }
  return DEFAULT_WORKSHOP;
};

export const saveStoredWorkshop = (profile: WorkshopProfile): void => {
  try {
    // Never overwrite main workshop profile with a Worker session profile
    if ((profile as any)?.staffId || (profile as any)?.currentStaffId) {
      return;
    }
    const currentEmail = getCurrentUserEmail() || profile.email;
    if (currentEmail && !currentEmail.toLowerCase().endsWith('@darzzy.app')) {
      const emailKey = `${STORAGE_KEY}_${currentEmail.toLowerCase().trim()}`;
      localStorage.setItem(emailKey, JSON.stringify(profile));
      saveUserAccount({
        email: currentEmail,
        profile,
      });
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
  } catch (e) {
    console.error('Failed to save workshop profile:', e);
  }
};

export const verifyOwnerPassword = async (workshopEmail: string, passwordAttempt: string): Promise<boolean> => {
  const attempt = (passwordAttempt || '').trim();
  if (!attempt) return false;

  let emailLower = (workshopEmail || '').toLowerCase().trim();
  if (!emailLower) {
    const currentEmail = getCurrentUserEmail();
    if (currentEmail) emailLower = currentEmail.toLowerCase().trim();
  }

  // 1. Check in local stored accounts and PIN map
  const accounts = loadStoredAccounts();
  const matched = accounts.find((a) => a.email.toLowerCase().trim() === emailLower);
  if (matched) {
    if (matched.password === attempt || matched.pin === attempt || matched.password === `dz${attempt}00`) return true;
  }
  const storedPin = getStoredTailorPin(emailLower) || (matched ? getStoredTailorPin(matched.profile?.mobile) : null);
  if (storedPin && (storedPin === attempt || `dz${storedPin}00` === attempt)) return true;

  // 2. Fallback for demo accounts
  if (emailLower === 'demob@gmail.com' && (attempt === 'demo1234' || attempt === '786786')) return true;
  if (emailLower === 'contact@darzzy.com' && (attempt === 'bespoke2024' || attempt === 'demo1234' || attempt === '786786')) return true;
  if (emailLower === 'ahmed@darzzy.com' && (attempt === 'password123' || attempt === '786786')) return true;

  // 3. Check active session stored password
  try {
    const activeSessionRaw = localStorage.getItem('darzzy_active_session_v4');
    if (activeSessionRaw) {
      const activeSession = JSON.parse(activeSessionRaw);
      if (activeSession?.ownerPassword && activeSession.ownerPassword === attempt) {
        return true;
      }
      if (!emailLower && activeSession?.email) {
        emailLower = String(activeSession.email).toLowerCase().trim();
      }
    }
  } catch {}

  // 4. Real-time verification with Supabase Auth (for live workshop owners)
  if (isSupabaseConfigured && supabase) {
    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
      const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

      let targetAuthEmail = emailLower;
      try {
        const { data: sessionData } = await supabase.auth.getSession();
        if (sessionData?.session?.user?.email) {
          targetAuthEmail = sessionData.session.user.email.toLowerCase().trim();
        }
      } catch {}

      if (targetAuthEmail && supabaseUrl && supabaseAnonKey) {
        const tempClient = createClient(supabaseUrl, supabaseAnonKey, {
          auth: {
            persistSession: false,
            autoRefreshToken: false,
          },
        });

        const { data, error } = await tempClient.auth.signInWithPassword({
          email: targetAuthEmail,
          password: attempt,
        });

        if (!error && data?.user) {
          // Cache verified password into local accounts for faster future validation
          if (matched) {
            matched.password = attempt;
            saveUserAccount(matched);
          } else {
            saveUserAccount({
              email: targetAuthEmail,
              password: attempt,
              profile: {
                ...DEFAULT_WORKSHOP,
                email: targetAuthEmail,
                ownerName: data.user?.user_metadata?.display_name || 'Workshop Owner',
              },
            });
          }
          return true;
        }
      }
    } catch (err) {
      console.warn('Supabase password verification check error:', err);
    }
  }

  return false;
};
