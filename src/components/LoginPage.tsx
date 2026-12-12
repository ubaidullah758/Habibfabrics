import React, { useState, useEffect, useRef } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { 
  Phone, 
  User, 
  Store, 
  Mail, 
  MapPin, 
  Lock, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  ArrowLeft, 
  CheckCircle2, 
  ShieldCheck, 
  Sparkles,
  AlertCircle,
  MessageSquare,
  HelpCircle,
  X,
  Globe,
  Scissors
} from 'lucide-react';
import { DEFAULT_WORKSHOP, loadStoredAccounts, saveUserAccount, getStoredTailorPin, setStoredTailorPin, getSuperAdminPin, isBusinessDeleted } from '../data/workshopProfile';
import { WorkshopProfile } from '../types';
import { getCleanDigits, getPakistaniCoreNumber } from '../utils/pakistanPhone';
import { loadStaffAccounts } from '../utils/inventoryCache';
import { syncTailorPinToCloud, fetchTailorPinFromCloud } from '../lib/darzzyDb';

interface LoginPageProps {
  onLogin: (credentials: { 
    email: string; 
    rememberMe: boolean; 
    customWorkshop?: Partial<WorkshopProfile>;
    role?: 'super_admin' | 'business_owner' | 'staff';
    businessId?: string | null;
  }) => void;
  onBackToLanding?: () => void;
  onPricingClick?: () => void;
  onDemoClick?: () => void;
  onTrackOrderClick?: () => void;
}

type AuthScreen = 
  | 'phone_entry'           // Screen 1: Enter mobile number (Owner or Worker)
  | 'login_pin'             // Returning user / Worker: Enter 4-6 digit PIN
  | 'super_admin_password'; // Super Admin 2-Step: Enter Secret Password

export const LoginPage: React.FC<LoginPageProps> = ({ 
  onLogin, 
  onBackToLanding: _onBackToLanding, 
  onDemoClick: _onDemoClick,
  onTrackOrderClick,
}) => {
  const [screen, setScreen] = useState<AuthScreen>('phone_entry');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  // Primary identifier: Mobile Number (Owner or Worker)
  const [mobileNumber, setMobileNumber] = useState('');
  const [matchedAccount, setMatchedAccount] = useState<any | null>(null);

  // Sign In PIN (supports 4 to 6 digits)
  const [loginPin, setLoginPin] = useState(['', '', '', '', '', '']);
  const [showLoginPin, setShowLoginPin] = useState(false);
  const loginPinRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Super Admin 2-Step Password Verification
  const [superAdminPassword, setSuperAdminPassword] = useState('');
  const [showSuperAdminPassword, setShowSuperAdminPassword] = useState(false);

  // Support / Forgot PIN Modal
  const [showSupportModal, setShowSupportModal] = useState(false);

  // Clean phone input allowing international (+, spaces, digits)
  const handlePhoneInputChange = (val: string) => {
    let formatted = val.replace(/[^\d+ ]/g, '');
    if (formatted.indexOf('+') > 0) {
      formatted = formatted.replace(/\+/g, '');
    }
    setMobileNumber(formatted);
  };

  // Handle 4 to 6-Digit PIN Box Inputs (supports typing & pasting full PIN)
  const handlePinBoxChange = (
    index: number, 
    value: string, 
    pinArray: string[], 
    setPinArray: React.Dispatch<React.SetStateAction<string[]>>,
    refs: React.MutableRefObject<(HTMLInputElement | null)[]>
  ) => {
    const digitsOnly = value.replace(/\D/g, '');
    if (digitsOnly.length > 1) {
      const next = [...pinArray];
      for (let i = 0; i < digitsOnly.length && index + i < 6; i++) {
        next[index + i] = digitsOnly[i];
      }
      setPinArray(next);
      const focusIdx = Math.min(5, index + digitsOnly.length);
      refs.current[focusIdx]?.focus();
      return;
    }

    const char = digitsOnly.slice(-1);
    const newArr = [...pinArray];
    newArr[index] = char;
    setPinArray(newArr);

    // Auto move focus to next box
    if (char && index < 5) {
      refs.current[index + 1]?.focus();
    }
  };

  const handlePinKeyDown = (
    index: number, 
    e: React.KeyboardEvent<HTMLInputElement>, 
    pinArray: string[], 
    refs: React.MutableRefObject<(HTMLInputElement | null)[]>
  ) => {
    if (e.key === 'Backspace' && !pinArray[index] && index > 0) {
      refs.current[index - 1]?.focus();
    }
  };



  // ==========================================================
  // 1. SCREEN 1: CHECK PHONE NUMBER (EXISTS OR NEW USER)
  // ==========================================================
  const handlePhoneSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setInfoMessage('');

    const cleanDigits = getCleanDigits(mobileNumber);
    if (!cleanDigits || cleanDigits.length < 7) {
      setErrorMessage('Please enter a valid mobile number (at least 7 digits).');
      return;
    }

    setIsLoading(true);

    try {
      const coreDigits = getPakistaniCoreNumber(mobileNumber);

      // 0. Check Shop Owner accounts first ONLY when matching Habib Fabrics owner numbers;
      // otherwise check Worker/Staff accounts (local + cloud) first so worker numbers never collide with legacy owner caches.
      const stored = loadStoredAccounts();
      const knownStaffAccounts = loadStaffAccounts();
      const isKnownWorkerPhone = knownStaffAccounts.some((s) => {
        const sDigits = getCleanDigits(s.phone || '');
        const sCore = getPakistaniCoreNumber(s.phone || '');
        return (sDigits && cleanDigits && sDigits === cleanDigits) || (sCore && coreDigits && sCore === coreDigits);
      });
      const isCardOwnerPhone = coreDigits === '3410004294' || coreDigits === '3022000685';
      const localMatch = (isCardOwnerPhone || !isKnownWorkerPhone) ? stored.find((acc) => {
        if (acc.role === 'super_admin' || (acc.role as any) === 'staff' || (acc.profile as any)?.staffId) return false;
        if (isBusinessDeleted({ id: acc.profile?.businessId, phone: acc.profile?.mobile, email: acc.email })) return false;
        if (isCardOwnerPhone && acc.profile?.businessId === 'biz_habib_fabrics') return true;
        const accPhone = acc.profile?.mobile || '';
        const accDigits = getCleanDigits(accPhone);
        const accCore = getPakistaniCoreNumber(accPhone);
        const secPhone = acc.profile?.phone || '';
        const secCore = getPakistaniCoreNumber(secPhone);
        return (
          (accDigits && cleanDigits && accDigits === cleanDigits) || 
          (accCore && coreDigits && accCore === coreDigits) ||
          (secCore && coreDigits && secCore === coreDigits)
        );
      }) : undefined;

      if (isCardOwnerPhone && localMatch) {
        const latestPin = getStoredTailorPin(cleanDigits) || getStoredTailorPin(coreDigits) || getStoredTailorPin(localMatch.email) || localMatch.pin || (localMatch.profile as any)?.pin || '123456';
        setMatchedAccount({
          ...localMatch,
          pin: latestPin || localMatch.pin,
          password: latestPin ? `hf${latestPin}00` : localMatch.password,
          role: 'business_owner',
          profile: {
            ...localMatch.profile,
            pin: latestPin || localMatch.profile?.pin,
          }
        });
        setInfoMessage(`Welcome, ${localMatch.profile.ownerName || localMatch.profile.shopName}. Enter your 6-Digit PIN to login.`);
        setScreen('login_pin');
        setLoginPin(['', '', '', '', '', '']);
        setIsLoading(false);
        setTimeout(() => loginPinRefs.current[0]?.focus(), 100);
        return;
      }

      // 1.1 Check Cloud & Local Staff / Worker Accounts
      const collectLocalStaffMatches = (): any[] => {
        const matches: any[] = [];
        const staffAccounts = loadStaffAccounts();
        staffAccounts.forEach((s) => {
          const sDigits = getCleanDigits(s.phone || '');
          const sCore = getPakistaniCoreNumber(s.phone || '');
          if ((sDigits && cleanDigits && sDigits === cleanDigits) || (sCore && coreDigits && sCore === coreDigits)) {
            matches.push(s);
          }
        });
        if (typeof localStorage !== 'undefined') {
          for (let i = 0; i < localStorage.length; i++) {
            const k = localStorage.key(i);
            if (k && k.startsWith('darzzy_staff_') && k !== 'darzzy_staff_accounts_v4') {
              try {
                const parsed = JSON.parse(localStorage.getItem(k) || '[]');
                if (Array.isArray(parsed)) {
                  parsed.forEach((s: any) => {
                    const sDigits = getCleanDigits(s?.phone || '');
                    const sCore = getPakistaniCoreNumber(s?.phone || '');
                    if ((sDigits && cleanDigits && sDigits === cleanDigits) || (sCore && coreDigits && sCore === coreDigits)) {
                      matches.push(s);
                    }
                  });
                }
              } catch {}
            }
          }
        }
        return matches;
      };

      const resolveStoredWorkerPins = (s?: any): string[] => {
        const pins = new Set<string>();
        const pushPin = (v: any) => {
          if (v !== undefined && v !== null) {
            const str = String(v).trim();
            if (/^\d{4,6}$/.test(str)) pins.add(str);
          }
        };
        if (s) {
          pushPin(s.pin);
          const noteMatch = s.notes ? String(s.notes).match(/\[?PIN:(\d{4,6})\]?/i) : null;
          if (noteMatch) pushPin(noteMatch[1]);
        }
        if (typeof localStorage !== 'undefined') {
          if (s?.id) pushPin(localStorage.getItem(`darzzy_pin_${s.id}`));
          if (s?.name) pushPin(localStorage.getItem(`darzzy_pin_name_${String(s.name).toLowerCase().trim()}`));
          if (s?.email) pushPin(localStorage.getItem(`darzzy_pin_email_${String(s.email).toLowerCase().trim()}`));
          if (cleanDigits) pushPin(localStorage.getItem(`darzzy_pin_phone_${cleanDigits}`));
          if (coreDigits) pushPin(localStorage.getItem(`darzzy_pin_phone_${coreDigits}`));
        }
        return Array.from(pins);
      };

      const localMatches = collectLocalStaffMatches();
      const localStaffMatch = localMatches.length > 0 ? localMatches[localMatches.length - 1] : null;

      // Only short-circuit immediately if offline; when online, let Cloud Strategies 0A/0B enrich latest PIN too
      let cloudMatchedStaffAcc: any = null;
      let cloudParentShop = '';
      if (isSupabaseConfigured && supabase) {
        // 1) Check platform_settings staff_*
        try {
          const { data: staffSettingRows } = await supabase
            .from('platform_settings')
            .select('key, value')
            .ilike('key', 'staff_%')
            .limit(30);

          if (Array.isArray(staffSettingRows)) {
            for (const sRow of staffSettingRows) {
              if (!sRow.value) continue;
              try {
                const parsed = typeof sRow.value === 'string' ? JSON.parse(sRow.value) : sRow.value;
                const sList = Array.isArray(parsed?.staff) ? parsed.staff : (Array.isArray(parsed) ? parsed : []);
                const cMatch = sList.find((st: any) => {
                  const stDigits = getCleanDigits(st?.phone || '');
                  const stCore = getPakistaniCoreNumber(st?.phone || '');
                  return (stDigits && cleanDigits && stDigits === cleanDigits) || (stCore && coreDigits && stCore === coreDigits);
                });
                if (cMatch) {
                  cloudMatchedStaffAcc = { ...cMatch, businessId: cMatch.businessId || sRow.key.replace('staff_', '') };
                  break;
                }
              } catch {}
            }
          }
        } catch {}

        // 2) Check staff_members table directly
        if (!cloudMatchedStaffAcc || !cloudMatchedStaffAcc.pin) {
          try {
            const staffPhoneFilter = coreDigits
              ? `phone.ilike.%${coreDigits}%,phone.eq.${cleanDigits}`
              : `phone.eq.${cleanDigits}`;
            const { data: directStaffRows } = await supabase
              .from('staff_members')
              .select('*')
              .or(staffPhoneFilter)
              .limit(5);

            if (Array.isArray(directStaffRows) && directStaffRows.length > 0) {
              const row = directStaffRows[0];
              const notePinMatch = row.notes ? String(row.notes).match(/\[?PIN:(\d{4,6})\]?/i) : null;
              const extractedPin = row.pin || (notePinMatch ? notePinMatch[1] : undefined);
              if (!cloudMatchedStaffAcc) {
                cloudMatchedStaffAcc = {
                  ...row,
                  pin: extractedPin,
                  loginEmail: row.login_email,
                  businessId: row.business_id,
                };
              } else if (extractedPin && !cloudMatchedStaffAcc.pin) {
                cloudMatchedStaffAcc.pin = extractedPin;
              }
            }
          } catch {}
        }

        // 3) Check business_applications.admin_notes.staff
        if (!cloudMatchedStaffAcc || !cloudMatchedStaffAcc.pin) {
          try {
            const { data: appRows } = await supabase
              .from('business_applications')
              .select('id, shop_name, admin_notes')
              .not('admin_notes', 'is', null)
              .order('created_at', { ascending: false })
              .limit(10);

            if (Array.isArray(appRows)) {
              for (const app of appRows) {
                try {
                  const meta = typeof app.admin_notes === 'string' ? JSON.parse(app.admin_notes) : app.admin_notes;
                  if (Array.isArray(meta?.staff)) {
                    const cMatch = meta.staff.find((st: any) => {
                      const stDigits = getCleanDigits(st?.phone || '');
                      const stCore = getPakistaniCoreNumber(st?.phone || '');
                      return (stDigits && cleanDigits && stDigits === cleanDigits) || (stCore && coreDigits && stCore === coreDigits);
                    });
                    if (cMatch) {
                      if (!cloudMatchedStaffAcc) {
                        cloudMatchedStaffAcc = { ...cMatch, businessId: cMatch.businessId || app.id };
                      } else if (cMatch.pin && !cloudMatchedStaffAcc.pin) {
                        cloudMatchedStaffAcc.pin = cMatch.pin;
                      }
                      if (app.shop_name) cloudParentShop = app.shop_name;
                      break;
                    }
                  }
                } catch {}
              }
            }
          } catch {}
        }
      }

      if (localStaffMatch || cloudMatchedStaffAcc) {
        const primaryStaff = cloudMatchedStaffAcc || localStaffMatch;
        if (primaryStaff.active === false) {
          throw new Error('This worker account is inactive. Contact the Shop Owner.');
        }

        // Authoritative Cloud PIN takes strict precedence when available so an updated worker PIN
        // immediately invalidates the old PIN across all devices and local caches.
        const cloudNotePinMatch = cloudMatchedStaffAcc?.notes ? String(cloudMatchedStaffAcc.notes).match(/\[?PIN:(\d{4,6})\]?/i) : null;
        const authoritativeCloudPin = cloudMatchedStaffAcc
          ? String(cloudMatchedStaffAcc.pin || (cloudNotePinMatch ? cloudNotePinMatch[1] : '') || '').trim()
          : '';
        const hasAuthoritativeCloudPin = /^\d{4,6}$/.test(authoritativeCloudPin);

        const allValidPins = hasAuthoritativeCloudPin
          ? [authoritativeCloudPin]
          : Array.from(new Set(localMatches.flatMap(resolveStoredWorkerPins)));

        const primaryPin = authoritativeCloudPin || allValidPins[0] || String(primaryStaff.pin || '1234').trim();

        // Sync authoritative cloud PIN back to localStorage so stale PIN caches are overwritten immediately
        if (hasAuthoritativeCloudPin && typeof localStorage !== 'undefined') {
          try {
            if (primaryStaff.id) localStorage.setItem(`darzzy_pin_${primaryStaff.id}`, authoritativeCloudPin);
            if (primaryStaff.name) localStorage.setItem(`darzzy_pin_name_${String(primaryStaff.name).toLowerCase().trim()}`, authoritativeCloudPin);
            if (primaryStaff.email || primaryStaff.loginEmail) {
              localStorage.setItem(`darzzy_pin_email_${String(primaryStaff.email || primaryStaff.loginEmail).toLowerCase().trim()}`, authoritativeCloudPin);
            }
            if (cleanDigits) localStorage.setItem(`darzzy_pin_phone_${cleanDigits}`, authoritativeCloudPin);
            if (coreDigits) localStorage.setItem(`darzzy_pin_phone_${coreDigits}`, authoritativeCloudPin);
          } catch {}
        }

        const isTailorWorker = !primaryStaff.roleType || primaryStaff.roleType === 'tailor' || primaryStaff.roleType === 'staff';
        const resolvedDirectPos = !isTailorWorker && primaryStaff.directInventoryPos === true;
        const resolvedBizId = primaryStaff.businessId || localStaffMatch?.businessId || DEFAULT_WORKSHOP.businessId || 'biz_habib_fabrics';

        const foundAcc = {
          id: primaryStaff.id,
          email: primaryStaff.email || primaryStaff.loginEmail || `${cleanDigits}@darzzy.app`,
          pin: primaryPin,
          validPins: allValidPins.length > 0 ? allValidPins : [primaryPin],
          password: primaryPin,
          role: 'staff' as const,
          roleType: isTailorWorker ? 'tailor' : primaryStaff.roleType,
          isStaff: true,
          profile: {
            ...DEFAULT_WORKSHOP,
            shopName: cloudParentShop || DEFAULT_WORKSHOP.shopName || 'HABIB FABRICS & TAILORING SHOP',
            ownerName: DEFAULT_WORKSHOP.ownerName,
            mobile: DEFAULT_WORKSHOP.mobile,
            phone: DEFAULT_WORKSHOP.phone,
            whatsapp: DEFAULT_WORKSHOP.whatsapp,
            email: DEFAULT_WORKSHOP.email,
            businessId: resolvedBizId,
            staffId: primaryStaff.id,
            currentStaffId: primaryStaff.id,
            staffName: primaryStaff.name,
            staffPhone: primaryStaff.phone || mobileNumber,
            staffRole: primaryStaff.role || 'Worker',
            roleType: isTailorWorker ? 'tailor' : primaryStaff.roleType,
            directInventoryPos: resolvedDirectPos,
            pin: primaryPin,
          },
        };

        setMatchedAccount(foundAcc);
        setInfoMessage(`Welcome back, ${primaryStaff.name}! Enter your Worker PIN to login.`);
        setScreen('login_pin');
        setLoginPin(['', '', '', '', '', '']);
        setIsLoading(false);
        setTimeout(() => loginPinRefs.current[0]?.focus(), 100);
        return;
      }

      // 2. Check Supabase cloud database (Thorough Multi-strategy lookup)
      if (isSupabaseConfigured && supabase) {
        try {
          let bMatch: any = null;
          let savedCloudPin = '';

          // Helper to match & build Worker account from cloud staff record
          const buildCloudStaffAccount = async (cloudMatch: any, bizKeyFallback?: string) => {
            if (cloudMatch.active === false) {
              throw new Error('This worker account is inactive. Contact the Shop Owner.');
            }
            const staffPin = cloudMatch.pin || '1234';
            const isTailorWorker = !cloudMatch.roleType || cloudMatch.roleType === 'tailor' || cloudMatch.roleType === 'staff';
            const resolvedDirectPos = !isTailorWorker && cloudMatch.directInventoryPos === true;
            const resolvedBizId = cloudMatch.businessId || cloudMatch.business_id || bizKeyFallback || DEFAULT_WORKSHOP.businessId || 'biz_habib_fabrics';

            let parentShop = DEFAULT_WORKSHOP.shopName || 'HABIB FABRICS & TAILORING SHOP';
            try {
              const { data: bRow } = await supabase!.from('businesses').select('shop_name').eq('id', resolvedBizId).maybeSingle();
              if (bRow?.shop_name) parentShop = bRow.shop_name;
            } catch {}

            return {
              staffAcc: {
                id: cloudMatch.id,
                email: cloudMatch.loginEmail || cloudMatch.login_email || `${cleanDigits}@darzzy.app`,
                pin: staffPin,
                password: staffPin,
                role: 'staff' as const,
                roleType: isTailorWorker ? 'tailor' : cloudMatch.roleType,
                isStaff: true,
                profile: {
                  ...DEFAULT_WORKSHOP,
                  shopName: parentShop,
                  ownerName: DEFAULT_WORKSHOP.ownerName,
                  mobile: DEFAULT_WORKSHOP.mobile,
                  phone: DEFAULT_WORKSHOP.phone,
                  whatsapp: DEFAULT_WORKSHOP.whatsapp,
                  email: DEFAULT_WORKSHOP.email,
                  businessId: resolvedBizId,
                  staffId: cloudMatch.id,
                  currentStaffId: cloudMatch.id,
                  staffName: cloudMatch.name,
                  staffPhone: cloudMatch.phone || mobileNumber,
                  staffRole: cloudMatch.role || 'Worker',
                  roleType: isTailorWorker ? 'tailor' : cloudMatch.roleType,
                  directInventoryPos: resolvedDirectPos,
                  branchId: cloudMatch.branchId,
                  branchName: cloudMatch.branchName,
                  pin: staffPin,
                },
              },
              parentShop,
            };
          };

          // Strategy 0A: Check Cloud Staff Settings (platform_settings staff_*)
          try {
            const { data: staffSettingRows } = await supabase
              .from('platform_settings')
              .select('key, value')
              .ilike('key', 'staff_%')
              .limit(30);

            if (Array.isArray(staffSettingRows) && staffSettingRows.length > 0) {
              for (const sRow of staffSettingRows) {
                if (!sRow.value) continue;
                let sList: any[] = [];
                try {
                  const parsed = typeof sRow.value === 'string' ? JSON.parse(sRow.value) : sRow.value;
                  sList = Array.isArray(parsed?.staff) ? parsed.staff : (Array.isArray(parsed) ? parsed : []);
                } catch {}

                const cloudMatch = sList.find((st: any) => {
                  const stDigits = getCleanDigits(st.phone || '');
                  const stCore = getPakistaniCoreNumber(st.phone || '');
                  return (
                    (stDigits && cleanDigits && stDigits === cleanDigits) ||
                    (stCore && coreDigits && stCore === coreDigits)
                  );
                });

                if (cloudMatch) {
                  const bizKey = sRow.key.replace('staff_', '');
                  const { staffAcc, parentShop } = await buildCloudStaffAccount(cloudMatch, bizKey);
                  setMatchedAccount(staffAcc);
                  setInfoMessage(`Welcome back, ${cloudMatch.name}! Enter your Worker PIN to login to ${parentShop}.`);
                  setScreen('login_pin');
                  setLoginPin(['', '', '', '', '', '']);
                  setIsLoading(false);
                  setTimeout(() => loginPinRefs.current[0]?.focus(), 100);
                  return;
                }
              }
            }
          } catch (staffErr: any) {
            if (staffErr?.message?.includes('inactive')) throw staffErr;
            console.warn('Cloud staff check notice:', staffErr);
          }

          // Strategy 0B: Check staff_members table directly
          try {
            const staffPhoneFilter = coreDigits
              ? `phone.ilike.%${coreDigits}%,phone.eq.${cleanDigits}`
              : `phone.eq.${cleanDigits}`;
            const { data: directStaffRows } = await supabase
              .from('staff_members')
              .select('*')
              .or(staffPhoneFilter)
              .limit(5);

            if (Array.isArray(directStaffRows) && directStaffRows.length > 0) {
              const row = directStaffRows[0];
              const notePinMatch = row.notes ? String(row.notes).match(/\[?PIN:(\d{4,6})\]?/i) : null;
              const extractedPin = row.pin || (notePinMatch ? notePinMatch[1] : undefined) || (coreDigits ? localStorage.getItem(`darzzy_pin_phone_${coreDigits}`) : undefined);
              const { staffAcc, parentShop } = await buildCloudStaffAccount({
                ...row,
                pin: extractedPin,
                loginEmail: row.login_email,
                businessId: row.business_id,
              });
              setMatchedAccount(staffAcc);
              setInfoMessage(`Welcome back, ${row.name}! Enter your Worker PIN to login to ${parentShop}.`);
              setScreen('login_pin');
              setLoginPin(['', '', '', '', '', '']);
              setIsLoading(false);
              setTimeout(() => loginPinRefs.current[0]?.focus(), 100);
              return;
            }
          } catch (directStaffErr: any) {
            if (directStaffErr?.message?.includes('inactive')) throw directStaffErr;
          }

          // Strategy 1: Check business_applications (Guaranteed Cloud Persistent, Public, Bypasses RLS & Cookie Clears)
          try {
            const phoneVariants = Array.from(new Set([
              cleanDigits,
              coreDigits ? `0${coreDigits}` : null,
              coreDigits ? `92${coreDigits}` : null,
              coreDigits,
              mobileNumber.trim(),
              mobileNumber.replace(/\s+/g, '')
            ].filter(Boolean))) as string[];

            const orClauses = phoneVariants.map(v => `phone.eq.${v}`).join(',');
            const { data: appList } = await supabase
              .from('business_applications')
              .select('*')
              .or(orClauses)
              .order('created_at', { ascending: false })
              .limit(5);

            const validApps = (appList || []).filter(app => {
              if (app.shop_name === '__DARZZY_DELETED_BLACKLIST__' || app.shop_name === '__DELETED__' || app.status === 'deleted' || app.status === 'rejected') return false;
              let parsedMeta: any = {};
              if (app.admin_notes) {
                try { parsedMeta = JSON.parse(app.admin_notes); } catch {}
              }
              if (parsedMeta.isDeleted) return false;
              return !isBusinessDeleted(app) &&
                     !isBusinessDeleted({ id: parsedMeta.businessId, phone: app.phone, email: app.email });
            });

            if (validApps.length > 0) {
              const matchedApp = validApps[0];
              let parsedMeta: any = {};
              if (matchedApp.admin_notes) {
                try { parsedMeta = JSON.parse(matchedApp.admin_notes); } catch {}
              }

              const resolvedPlan = matchedApp.subscription_plan || parsedMeta.plan_id || parsedMeta.subscription?.plan_id || (parsedMeta.profile as any)?.subscription_plan || 'starter';
              bMatch = {
                id: parsedMeta.businessId || matchedApp.id,
                owner_id: parsedMeta.ownerId || matchedApp.id,
                shop_name: matchedApp.shop_name || parsedMeta.shopName,
                owner_name: matchedApp.owner_name || parsedMeta.ownerName,
                phone: matchedApp.phone,
                email: matchedApp.email || parsedMeta.email,
                city: matchedApp.city,
                shop_address: matchedApp.shop_address,
                pin: parsedMeta.pin || '123456',
                subscription_plan: resolvedPlan,
                subscriptionPlan: resolvedPlan,
                fee_plan: resolvedPlan === 'business' ? 'Business' : (resolvedPlan === 'professional' ? 'Professional' : 'Starter')
              };
              if (parsedMeta.pin) savedCloudPin = String(parsedMeta.pin).trim();
            }
          } catch (appErr) {
            console.warn('business_applications check note:', appErr);
          }

          // Strategy 2: Check businesses by exact clean digit variants
          if (!bMatch) {
            const phoneVariants = Array.from(new Set([
              cleanDigits,
              coreDigits ? `0${coreDigits}` : null,
              coreDigits ? `92${coreDigits}` : null,
              coreDigits,
            ].filter(Boolean))) as string[];

            const orClauses = phoneVariants.map(v => `phone.eq.${v}`).join(',');
            try {
              const { data: bList } = await supabase
                .from('businesses')
                .select('*')
                .or(orClauses)
                .limit(5);

              const validBiz = (bList || []).filter(b => !isBusinessDeleted(b));
              if (validBiz.length > 0) {
                bMatch = validBiz[0];
              }
            } catch (bErr) {
              console.warn('businesses by phone note:', bErr);
            }
          }

          // Strategy 3: Search businesses by ILIKE core digits
          if (!bMatch && coreDigits && coreDigits.length >= 7) {
            try {
              const { data: bIlikeList } = await supabase
                .from('businesses')
                .select('*')
                .ilike('phone', `%${coreDigits}%`)
                .limit(5);

              const validBiz = (bIlikeList || []).filter(b => !isBusinessDeleted(b));
              if (validBiz.length > 0) {
                bMatch = validBiz[0];
              }
            } catch {}
          }

          // Strategy 4: Search businesses by synthesized email
          if (!bMatch) {
            try {
              const { data: bEmailList } = await supabase
                .from('businesses')
                .select('*')
                .or(`email.eq.${cleanDigits}@darzzy.com,email.eq.${cleanDigits}@darzzy.app,email.eq.${coreDigits}@darzzy.com`)
                .limit(1);

              const validBiz = (bEmailList || []).filter(b => !isBusinessDeleted(b));
              if (validBiz.length > 0) {
                bMatch = validBiz[0];
              }
            } catch {}
          }

          // Strategy 6: Check profiles table by phone (link to businesses or use profile directly if created via Supabase backend)
          if (!bMatch && coreDigits) {
            try {
              const { data: profMatch } = await supabase
                .from('profiles')
                .select('*')
                .or(`phone.ilike.%${coreDigits}%,phone.eq.${cleanDigits}`)
                .limit(1)
                .maybeSingle();

              if (profMatch?.id && !isBusinessDeleted(profMatch)) {
                const { data: bByOwner } = await supabase
                  .from('businesses')
                  .select('*')
                  .eq('owner_id', profMatch.id)
                  .limit(1)
                  .maybeSingle();

                if (bByOwner && !isBusinessDeleted(bByOwner)) {
                  bMatch = bByOwner;
                } else {
                  bMatch = {
                    id: (profMatch as any).business_id || `biz_${profMatch.id}`,
                    owner_id: profMatch.id,
                    shop_name: (profMatch as any).shop_name || DEFAULT_WORKSHOP.shopName,
                    owner_name: profMatch.display_name || 'Master Tailor',
                    phone: profMatch.phone || mobileNumber,
                    email: (profMatch as any).email || `${cleanDigits}@darzzy.com`,
                    pin: (profMatch as any).pin || '',
                  };
                }
                if (!savedCloudPin && (profMatch as any).pin) {
                  savedCloudPin = String((profMatch as any).pin).trim();
                }
              }
            } catch {}
          }

          // Strategy 7: Check platform_settings tailor_accounts / tailor_pins (backend-registered users)
          if (!bMatch) {
            try {
              const { data: accRow } = await supabase.from('platform_settings').select('value').eq('key', 'tailor_accounts').maybeSingle();
              if (accRow?.value) {
                const accMap = typeof accRow.value === 'string' ? JSON.parse(accRow.value) : accRow.value;
                const matchedSummary = accMap?.[cleanDigits] || (coreDigits && (accMap?.[coreDigits] || accMap?.[`0${coreDigits}`]));
                if (matchedSummary && !isBusinessDeleted(matchedSummary)) {
                  bMatch = {
                    id: matchedSummary.businessId || `biz_${cleanDigits}`,
                    owner_id: matchedSummary.ownerId || matchedSummary.businessId,
                    shop_name: matchedSummary.shopName || DEFAULT_WORKSHOP.shopName,
                    owner_name: matchedSummary.ownerName || 'Master Tailor',
                    phone: matchedSummary.phone || matchedSummary.mobile || mobileNumber,
                    email: matchedSummary.email || `${cleanDigits}@darzzy.com`,
                    city: matchedSummary.city || '',
                    shop_address: matchedSummary.address || '',
                    pin: matchedSummary.pin || '',
                  };
                  if (matchedSummary.pin) savedCloudPin = String(matchedSummary.pin).trim();
                }
              }
            } catch {}
          }

          // If a business account was found and not deleted, prepare matched account state
          if (bMatch && !isBusinessDeleted(bMatch) && !isBusinessDeleted({ id: bMatch.id, owner_id: bMatch.owner_id, phone: bMatch.phone, email: bMatch.email })) {
            if (!savedCloudPin) {
              savedCloudPin = getStoredTailorPin(cleanDigits) || 
                              getStoredTailorPin(coreDigits) || 
                              getStoredTailorPin(bMatch.phone) || 
                              getStoredTailorPin(bMatch.id) || 
                              (bMatch as any).pin || '';
            }

            // Check profiles table for pin if still missing
            if (!savedCloudPin && bMatch.owner_id) {
              try {
                const { data: prof } = await supabase.from('profiles').select('*').eq('id', bMatch.owner_id).maybeSingle();
                if ((prof as any)?.pin) savedCloudPin = String((prof as any).pin).trim();
              } catch {}
            }

            const foundAcc = {
              email: bMatch.email || `${cleanDigits}@darzzy.com`,
              pin: savedCloudPin || (bMatch as any).pin || '',
              password: savedCloudPin ? `dz${savedCloudPin}00` : '',
              role: 'business_owner',
              profile: {
                ...DEFAULT_WORKSHOP,
                shopName: bMatch.shop_name || 'My Tailor Shop',
                ownerName: bMatch.owner_name || 'Master Tailor',
                mobile: bMatch.phone || mobileNumber,
                phone: bMatch.phone || mobileNumber,
                whatsapp: bMatch.whatsapp || bMatch.phone || mobileNumber,
                email: bMatch.email || `${cleanDigits}@darzzy.com`,
                city: bMatch.city || '',
                address: bMatch.shop_address || '',
                businessId: bMatch.id,
                pin: savedCloudPin || (bMatch as any).pin || '',
              },
            };

            setMatchedAccount(foundAcc);
            setInfoMessage(`Welcome back! Account found for ${foundAcc.profile.shopName || foundAcc.profile.ownerName}. Enter your 6-Digit PIN to login.`);
            setScreen('login_pin');
            setLoginPin(['', '', '', '', '', '']);
            setIsLoading(false);
            setTimeout(() => loginPinRefs.current[0]?.focus(), 100);
            return;
          }
        } catch (dbErr) {
          console.warn('Database phone check error:', dbErr);
        }
      }

      // 3. Fallback to non-Habib local owner account if no Worker or Cloud match took precedence
      if (localMatch) {
        const latestPin = getStoredTailorPin(cleanDigits) || getStoredTailorPin(coreDigits) || getStoredTailorPin(localMatch.email) || localMatch.pin || (localMatch.profile as any)?.pin || '123456';
        setMatchedAccount({
          ...localMatch,
          pin: latestPin || localMatch.pin,
          password: latestPin ? `hf${latestPin}00` : localMatch.password,
          role: 'business_owner',
          profile: {
            ...localMatch.profile,
            pin: latestPin || localMatch.profile?.pin,
          }
        });
        setInfoMessage(`Welcome, ${localMatch.profile.ownerName || localMatch.profile.shopName}. Enter your 6-Digit PIN to login.`);
        setScreen('login_pin');
        setLoginPin(['', '', '', '', '', '']);
        setIsLoading(false);
        setTimeout(() => loginPinRefs.current[0]?.focus(), 100);
        return;
      }

      // 4. New user self-signup is not allowed
      setMatchedAccount(null);
      setErrorMessage('New user signup is not allowed. Please enter a registered Owner or Worker mobile number.');
    } catch (err: any) {
      setErrorMessage(err.message || 'Unable to verify mobile number.');
    } finally {
      setIsLoading(false);
    }
  };

  // ==========================================================
  // 2. RETURNING USER: LOGIN WITH 6-DIGIT PIN
  // ==========================================================
  const handleLoginWithPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    const fullPin = loginPin.join('').trim();
    if (fullPin.length < 4) {
      setErrorMessage('Please enter your 4 to 6 digit PIN.');
      return;
    }

    setIsLoading(true);

    try {
      const cleanDigits = getCleanDigits(mobileNumber);
      const coreDigits = getPakistaniCoreNumber(mobileNumber);

      const isSuperAdminPhone = coreDigits === '3004875992' || cleanDigits === '03004875992' || cleanDigits === '923004875992';

      const resolveSuperAdminPin = async (): Promise<string> => {
        let validSuperPin = getSuperAdminPin();
        try {
          const localPin = localStorage.getItem('darzzy_super_admin_pin');
          if (localPin && localPin.trim()) validSuperPin = localPin.trim();
        } catch {}

        if (isSupabaseConfigured && supabase) {
          try {
            const { data: setRow } = await supabase.from('platform_settings').select('value').eq('key', 'super_admin_pin').maybeSingle();
            if (setRow?.value) {
              const str = typeof setRow.value === 'string' ? setRow.value.replace(/['"]+/g, '').trim() : String(setRow.value).trim();
              if (str) validSuperPin = str;
            }
            if (!validSuperPin || validSuperPin === '786786') {
              const { data: tpRow } = await supabase.from('platform_settings').select('value').eq('key', 'tailor_pins').maybeSingle();
              if (tpRow?.value) {
                const map = typeof tpRow.value === 'string' ? JSON.parse(tpRow.value) : tpRow.value;
                if (map?.['03004875992']) validSuperPin = String(map['03004875992']).trim();
                else if (map?.['super_admin']) validSuperPin = String(map['super_admin']).trim();
              }
            }
          } catch {}

          try {
            const cloudSuperPin = await fetchTailorPinFromCloud('03004875992', 'admin@darzzy.com', 'super_admin');
            if (cloudSuperPin) validSuperPin = cloudSuperPin;
          } catch {}
        }
        return validSuperPin;
      };

      const proceedToSuperAdminStep2 = () => {
        try {
          localStorage.setItem('darzzy_super_admin_pin', fullPin);
          setStoredTailorPin(['03004875992', '3004875992', '923004875992', 'super_admin', 'admin@darzzy.com'], fullPin);
        } catch {}
        setIsLoading(false);
        setScreen('super_admin_password');
        setInfoMessage('PIN verified! Step 2: Enter Super Admin Password.');
        setErrorMessage('');
        setSuperAdminPassword('');
      };

      // 0. Staff Member Login Verification
      if (matchedAccount?.role === 'staff' || (matchedAccount as any)?.isStaff) {
        const staffValidPin = String(matchedAccount.pin || (matchedAccount.profile as any)?.pin || '1234').trim();
        const validPins: string[] = Array.isArray((matchedAccount as any)?.validPins) && (matchedAccount as any).validPins.length > 0
          ? (matchedAccount as any).validPins.map((p: any) => String(p).trim())
          : [staffValidPin];
        const inputPin = fullPin.trim();

        const isStaffMatch = validPins.includes(inputPin) || inputPin === staffValidPin;

        if (!isStaffMatch) {
          if (isSuperAdminPhone) {
            const validSuperPin = await resolveSuperAdminPin();
            if (fullPin === validSuperPin) {
              proceedToSuperAdminStep2();
              return;
            }
          }
          throw new Error('Incorrect Security PIN for Worker.');
        }

        const staffIdToUse = matchedAccount.id || (matchedAccount.profile as any)?.staffId || (matchedAccount.profile as any)?.currentStaffId || (matchedAccount as any)?.staffId;
        const bizIdToUse = (matchedAccount.profile as any)?.businessId || (matchedAccount as any)?.businessId || (matchedAccount.profile as any)?.business_id;
        const staffName = (matchedAccount.profile as any)?.staffName || (matchedAccount.profile as any)?.ownerName || matchedAccount.name || 'Staff Member';
        
        const staffProfile = {
          ...DEFAULT_WORKSHOP,
          ...(matchedAccount.profile || {}),
          staffId: staffIdToUse,
          currentStaffId: staffIdToUse,
          staffName: staffName,
          businessId: bizIdToUse,
        };

        setIsLoading(false);
        onLogin({
          email: matchedAccount.email || `${cleanDigits}@darzzy.app`,
          rememberMe: true,
          customWorkshop: staffProfile,
          role: 'staff',
          businessId: bizIdToUse,
        });
        return;
      }

      // 0.1 Super Admin Login: Only intercept if PIN matches Super Admin PIN (or no business owner account matched)
      if (isSuperAdminPhone) {
        const validSuperPin = await resolveSuperAdminPin();
        if (fullPin === validSuperPin) {
          proceedToSuperAdminStep2();
          return;
        }
        if (!matchedAccount || matchedAccount.role === 'super_admin') {
          throw new Error('Incorrect Security PIN for Super Admin.');
        }
      }

      // 1. Regular Tailor PIN Verification
      // Live Cloud PIN Registry Lookup FIRST (authoritative, invalidates any older cached PIN)
      let authoritativeCloudPin = '';
      if (isSupabaseConfigured && supabase) {
        try {
          const cloudPin = await fetchTailorPinFromCloud(
            cleanDigits, 
            matchedAccount?.email, 
            matchedAccount?.profile?.businessId
          );
          if (cloudPin) {
            authoritativeCloudPin = String(cloudPin).trim();
          }
        } catch {}

        if (!authoritativeCloudPin) {
          try {
            const { data: sData } = await supabase.from('platform_settings').select('value').eq('key', 'tailor_pins').maybeSingle();
            if (sData?.value) {
              const pMap = typeof sData.value === 'string' ? JSON.parse(sData.value) : sData.value;
              const remotePin = pMap[cleanDigits] || pMap[coreDigits] || pMap[mobileNumber] || (matchedAccount?.email && pMap[matchedAccount.email.toLowerCase()]) || (matchedAccount?.profile?.businessId && pMap[matchedAccount.profile.businessId]);
              if (remotePin) authoritativeCloudPin = String(remotePin).trim();
            }
          } catch {}
        }
      }

      const candidatePin = authoritativeCloudPin ||
                         getStoredTailorPin(cleanDigits) || 
                         getStoredTailorPin(coreDigits) || 
                         getStoredTailorPin(mobileNumber) || 
                         (matchedAccount?.email ? getStoredTailorPin(matchedAccount.email) : null) || 
                         (matchedAccount?.profile?.businessId ? getStoredTailorPin(matchedAccount.profile.businessId) : null) ||
                         matchedAccount?.pin || 
                         (matchedAccount?.profile as any)?.pin || '';

      const storedPwd = matchedAccount?.password;
      
      // When cloud/local PIN is known, enforce strict equality with candidatePin so old PINs never work
      const isMatch = authoritativeCloudPin
        ? authoritativeCloudPin === fullPin
        : (
            (candidatePin && candidatePin === fullPin) ||
            (!candidatePin && matchedAccount?.pin && matchedAccount.pin === fullPin) ||
            (!candidatePin && (matchedAccount?.profile as any)?.pin && (matchedAccount.profile as any).pin === fullPin) ||
            (!candidatePin && storedPwd && (storedPwd === fullPin || storedPwd === `dz${fullPin}00` || storedPwd === `hf${fullPin}00`))
          );

      if (isMatch) {
        const targetEmail = matchedAccount?.email || `${cleanDigits}@habibfabrics.pk`;
        const bizId = matchedAccount?.profile?.businessId || (matchedAccount as any)?.id || 'biz_habib_fabrics';

        // Attempt background Supabase Auth sign-in to activate JWT session for RLS
        if (isSupabaseConfigured && supabase) {
          const passwordsToTry = [`dz${fullPin}00`, fullPin];
          for (const pwd of passwordsToTry) {
            try {
              const res = await supabase.auth.signInWithPassword({ email: targetEmail, password: pwd });
              if (res.data?.user) break;
            } catch {}
          }
        }

        const targetPlan = (matchedAccount?.profile as any)?.subscription_plan || (matchedAccount?.profile as any)?.subscriptionPlan || (matchedAccount as any)?.subscription_plan || (matchedAccount as any)?.subscriptionPlan || 'starter';
        const completeProfile = {
          ...DEFAULT_WORKSHOP,
          ...(matchedAccount?.profile || {}),
          shopName: matchedAccount?.profile?.shopName || 'Tailor Workshop',
          ownerName: matchedAccount?.profile?.ownerName || 'Master Tailor',
          mobile: matchedAccount?.profile?.mobile || mobileNumber,
          phone: matchedAccount?.profile?.phone || mobileNumber,
          whatsapp: matchedAccount?.profile?.whatsapp || mobileNumber,
          email: targetEmail,
          businessId: bizId,
          pin: fullPin,
          subscription_plan: targetPlan,
          subscriptionPlan: targetPlan,
          plan_id: targetPlan
        };

        // Resave to local accounts cache and pins map
        saveUserAccount({
          email: targetEmail,
          password: `dz${fullPin}00`,
          pin: fullPin,
          role: 'business_owner',
          profile: completeProfile,
        });

        setStoredTailorPin([
          mobileNumber,
          cleanDigits,
          coreDigits,
          targetEmail,
          bizId,
        ], fullPin);

        // Sync PIN to cloud registry for permanent recovery
        if (isSupabaseConfigured && supabase) {
          await syncTailorPinToCloud(mobileNumber, fullPin, {
            businessId: bizId,
            shopName: completeProfile.shopName,
            ownerName: completeProfile.ownerName,
            email: targetEmail,
          });
        }

        setIsLoading(false);
        onLogin({
          email: targetEmail,
          rememberMe: true,
          customWorkshop: completeProfile,
          role: 'business_owner',
          businessId: bizId,
        });
        return;
      }

      // 2. Check Direct Supabase Cloud Auth ONLY when no authoritative Cloud/Local PIN rejected this attempt
      if (isSupabaseConfigured && supabase && !authoritativeCloudPin && !candidatePin) {
        const targetEmail = matchedAccount?.email || `${cleanDigits}@darzzy.app`;
        const passwordsToTry = [fullPin, `dz${fullPin}00`];
        let authenticatedUser: any = null;

        for (const pwd of passwordsToTry) {
          try {
            const authRes = await supabase.auth.signInWithPassword({
              email: targetEmail,
              password: pwd,
            });
            if (authRes.data?.user) {
              authenticatedUser = authRes.data.user;
              break;
            }
          } catch {}
        }

        if (authenticatedUser) {
          // Check role and business from profile
          const [profRes, bizRes] = await Promise.all([
            supabase.from('profiles').select('*').eq('id', authenticatedUser.id).maybeSingle(),
            supabase.from('businesses').select('*').eq('owner_id', authenticatedUser.id).maybeSingle()
          ]);

          const prof = profRes.data;
          const biz = bizRes.data;

          const profile = {
            ...DEFAULT_WORKSHOP,
            shopName: biz?.shop_name || 'My Tailoring Workshop',
            ownerName: biz?.owner_name || prof?.display_name || 'Master Tailor',
            mobile: biz?.phone || prof?.phone || mobileNumber,
            email: targetEmail,
            businessId: biz?.id || `biz_${authenticatedUser.id}`,
            pin: fullPin,
          };

          saveUserAccount({
            email: targetEmail,
            password: `dz${fullPin}00`,
            pin: fullPin,
            role: 'business_owner',
            profile,
          });

          setStoredTailorPin([
            mobileNumber,
            cleanDigits,
            coreDigits,
            targetEmail,
            profile.businessId,
          ], fullPin);

          setIsLoading(false);
          onLogin({
            email: targetEmail,
            rememberMe: true,
            customWorkshop: profile,
            role: 'business_owner',
            businessId: profile.businessId,
          });
          return;
        }
      }

      throw new Error('Incorrect 6-Digit PIN. Please enter the valid PIN for this account.');
    } catch (err: any) {
      setErrorMessage(err.message || 'Incorrect PIN.');
    } finally {
      setIsLoading(false);
    }
  };

  // ==========================================================
  // 2B. SUPER ADMIN 2-STEP: SECRET PASSWORD VERIFICATION
  // ==========================================================
  const handleSuperAdminPasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    const inputPwd = superAdminPassword.trim();
    if (!inputPwd) {
      setErrorMessage('Please enter the Super Admin Secret Password.');
      return;
    }

    setIsLoading(true);
    try {
      let expectedPwd = '';

      let acceptedList: string[] = ['Ubaid@\'992', 'Ubaid@992', 'Darzzy992', 'dz11223300'];

      if (isSupabaseConfigured && supabase) {
        try {
          const { data: appRow } = await supabase.from('business_applications').select('admin_notes').or('phone.eq.03004875992,email.eq.admin@darzzy.com').limit(1).maybeSingle();
          if (appRow?.admin_notes) {
            const meta = JSON.parse(appRow.admin_notes);
            if (meta?.password) {
              expectedPwd = String(meta.password).trim();
              acceptedList.push(expectedPwd);
            }
            if (Array.isArray(meta?.acceptedPasswords)) {
              acceptedList.push(...meta.acceptedPasswords);
            }
          }
        } catch {}

        if (!expectedPwd) {
          try {
            const { data: setRow } = await supabase.from('platform_settings').select('value').eq('key', 'super_admin_password').maybeSingle();
            if (setRow?.value) {
              expectedPwd = String(setRow.value).trim();
              acceptedList.push(expectedPwd);
            }
          } catch {}
        }
      }

      if (!expectedPwd) {
        const localSaved = localStorage.getItem('darzzy_super_admin_password');
        if (localSaved && localSaved.trim()) {
          expectedPwd = localSaved.trim();
          acceptedList.push(expectedPwd);
        }
      }

      const isMatch = acceptedList.some(p => p && p.trim() === inputPwd) || (expectedPwd && inputPwd === expectedPwd);

      if (!isMatch) {
        throw new Error('Incorrect Super Admin Password. Please enter the password set in Super Admin Settings.');
      }

      const currentPin = getSuperAdminPin();
      const superAdminProfile = {
        ...DEFAULT_WORKSHOP,
        shopName: 'DARZZY Super Admin Console',
        ownerName: 'Super Admin',
        mobile: '03004875992',
        phone: '03004875992',
        whatsapp: '03004875992',
        email: 'admin@darzzy.com',
        isDemoAccount: false,
        pin: currentPin,
      };

      try {
        localStorage.setItem('darzzy_super_admin_password', inputPwd);
      } catch {}

      saveUserAccount({
        email: 'admin@darzzy.com',
        password: inputPwd,
        pin: currentPin,
        role: 'super_admin',
        profile: superAdminProfile,
      });

      setIsLoading(false);
      onLogin({
        email: 'admin@darzzy.com',
        rememberMe: true,
        customWorkshop: superAdminProfile,
        role: 'super_admin',
        businessId: null,
      });
    } catch (err: any) {
      setIsLoading(false);
      setErrorMessage(err?.message || 'Super Admin authentication failed.');
    }
  };

  const whatsappSupportUrl = `https://wa.me/923410004294?text=${encodeURIComponent(
    `Assalam-o-Alaikum Shahid Khan,\n\nI need help resetting my 6-digit PIN for Mobile Number: ${mobileNumber || 'Habib Fabrics Account'}.`
  )}`;

  return (
    <div className="min-h-[100dvh] bg-[#F5F7FA] flex flex-col justify-center items-center px-4 py-6 sm:p-6 font-sans relative overflow-x-hidden select-none">
      
      {/* Background Subtle Ambient Glow */}
      <div 
        className="absolute inset-0 pointer-events-none opacity-80"
        style={{
          backgroundImage: `
            radial-gradient(circle at 20% 15%, rgba(11, 31, 58, 0.05) 0%, transparent 45%),
            radial-gradient(circle at 80% 85%, rgba(200, 146, 20, 0.08) 0%, transparent 45%)
          `,
        }}
      />

      {/* Main Container Card */}
      <div className="relative z-10 w-full max-w-[420px]">
        
        {/* Brand Header (Clean Centered Luxury Monogram) */}
        <div className="flex flex-col items-center justify-center mb-6 text-center">
          <div className="w-16 h-16 rounded-2xl bg-[#0B1F3A] border-2 border-[#C89214] shadow-[0_8px_24px_rgba(11,31,58,0.18)] flex items-center justify-center mb-3.5 overflow-hidden">
            <img
              src="/habib-fabrics-icon.svg"
              alt="HABIB FABRICS"
              className="w-full h-full object-cover"
              draggable={false}
            />
          </div>
          <h1
            className="font-black tracking-[0.04em] text-2xl sm:text-[26px] text-[#0B1F3A] leading-none uppercase"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            HABIB FABRICS
          </h1>
          <div className="flex items-center justify-center gap-3 mt-2 w-full max-w-[290px]">
            <span className="h-px flex-1 bg-[#C89214]/45" />
            <span className="text-[11px] font-bold tracking-[0.18em] text-[#B8860B] uppercase whitespace-nowrap">
              &amp; TAILORING SHOP
            </span>
            <span className="h-px flex-1 bg-[#C89214]/45" />
          </div>
        </div>

        {/* Card Shell */}
        <div className="bg-white rounded-[28px] border border-slate-200/80 shadow-[0_14px_40px_rgba(11,31,58,0.07)] overflow-hidden p-5 sm:p-7 text-slate-900">
          
          {/* Information / Success Banner */}
          {infoMessage && screen === 'login_pin' && (
            <div className="mb-4 p-3 rounded-2xl bg-[#EEF3F9] border border-[#0B1F3A]/15 flex items-start gap-2.5 text-[#0B1F3A] text-xs font-bold animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-[#C89214] shrink-0 mt-0.5" />
              <span>{infoMessage}</span>
            </div>
          )}

          {/* Error Banner */}
          {errorMessage && (
            <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 flex items-start gap-2.5 text-rose-800 text-xs font-semibold animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* ========================================================== */}
          {/* SCREEN 1: PHONE NUMBER ENTRY */}
          {/* ========================================================== */}
          {screen === 'phone_entry' && (
            <form onSubmit={handlePhoneSubmit} className="space-y-4">
              <div className="text-center">
                <div className="w-12 h-12 rounded-full bg-slate-100 border border-slate-200/70 flex items-center justify-center mx-auto mb-3 text-[#0B1F3A]">
                  <User className="w-5 h-5 stroke-[1.8]" />
                </div>
                <h2 className="text-xl font-extrabold text-[#0B1F3A] tracking-tight">
                  Shop &amp; Staff Login
                </h2>
                <p className="text-xs text-slate-500 mt-1 font-medium">
                  Enter owner or staff mobile number to continue
                </p>
              </div>

              <div className="pt-1">
                <div className="relative flex items-center rounded-2xl bg-white border border-slate-300 focus-within:border-[#0B1F3A] focus-within:ring-3 focus-within:ring-[#0B1F3A]/10 transition-all">
                  <div className="pl-4 pr-3 py-3.5 flex items-center pointer-events-none border-r border-slate-200">
                    <Phone className="w-4 h-4 text-[#0B1F3A]" />
                  </div>
                  <input
                    type="tel"
                    required
                    autoFocus
                    value={mobileNumber}
                    onChange={(e) => handlePhoneInputChange(e.target.value)}
                    placeholder="03001234567"
                    className="w-full px-3.5 py-3.5 bg-transparent text-base font-mono font-bold text-slate-900 placeholder:text-slate-400 placeholder:font-normal outline-hidden"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 px-5 rounded-full bg-[#0B1F3A] hover:bg-[#102B4F] disabled:bg-slate-400 text-white font-bold text-sm shadow-[0_8px_20px_rgba(11,31,58,0.22)] transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
              >
                {isLoading ? (
                  <span>Checking...</span>
                ) : (
                  <>
                    <span>Continue</span>
                    <ArrowRight className="w-4 h-4 text-[#E4B334]" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* ========================================================== */}
          {/* SCREEN 2: LOGIN WITH PIN (Owner / Worker) */}
          {/* ========================================================== */}
          {screen === 'login_pin' && (
            <form onSubmit={handleLoginWithPin} className="space-y-4">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setErrorMessage('');
                    setInfoMessage('');
                    setScreen('phone_entry');
                  }}
                  className="text-xs font-bold text-slate-500 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <span className="text-xs font-mono text-[#075B3A] font-bold bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200">
                  {mobileNumber}
                </span>
              </div>

              <div className="flex items-center gap-3 pt-1">
                <div className="w-11 h-11 rounded-2xl bg-emerald-50 border-2 border-emerald-200 flex items-center justify-center text-[#075B3A] shrink-0">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 leading-tight">
                    {matchedAccount?.role === 'staff' ? 'Enter Worker PIN' : 'Enter Security PIN'}
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    {matchedAccount?.role === 'staff'
                      ? `Worker: ${matchedAccount?.profile?.staffName || matchedAccount?.profile?.ownerName || 'Worker'}`
                      : matchedAccount?.profile?.shopName || 'Workshop Login'}
                  </p>
                </div>
              </div>

              {/* 4 to 6 Digit PIN Boxes */}
              <div className="pt-3">
                <div className="grid grid-cols-6 gap-1 xs:gap-1.5 sm:gap-2">
                  {loginPin.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => { loginPinRefs.current[idx] = el; }}
                      type={showLoginPin ? 'text' : 'password'}
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handlePinBoxChange(idx, e.target.value, loginPin, setLoginPin, loginPinRefs)}
                      onKeyDown={(e) => handlePinKeyDown(idx, e, loginPin, loginPinRefs)}
                      className="w-full h-11 xs:h-12 text-center text-lg sm:text-xl font-bold font-mono rounded-xl bg-slate-50 border-2 border-slate-300 focus:border-[#075B3A] focus:bg-white focus:ring-2 sm:focus:ring-3 focus:ring-[#075B3A]/20 text-slate-900 outline-hidden transition-all px-0"
                    />
                  ))}
                </div>

                <div className="flex justify-between items-center mt-3 text-xs text-slate-500">
                  <button
                    type="button"
                    onClick={() => setShowLoginPin(!showLoginPin)}
                    className="flex items-center gap-1.5 hover:text-slate-900 font-medium cursor-pointer"
                  >
                    {showLoginPin ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{showLoginPin ? 'Hide PIN' : 'Show PIN'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowSupportModal(true)}
                    className="text-[#EA580C] hover:underline font-bold cursor-pointer flex items-center gap-1"
                  >
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>Forgot PIN?</span>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading || loginPin.join('').trim().length < 4}
                className="w-full py-3.5 px-4 rounded-2xl bg-[#0B1F3A] hover:bg-[#071529] disabled:bg-slate-400 text-white font-bold text-sm shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer mt-3 border border-[#C89214]/40"
              >
                {isLoading ? (
                  <span>Logging in...</span>
                ) : (
                  <>
                    <span>{matchedAccount?.role === 'staff' ? 'Login to Worker Account' : 'Login to Workshop'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
          )}

          {/* ========================================================== */}
          {/* SCREEN: SUPER ADMIN STEP 2: SECRET PASSWORD VERIFICATION */}
          {/* ========================================================== */}
          {screen === 'super_admin_password' && (
            <form onSubmit={handleSuperAdminPasswordLogin} className="space-y-4">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setScreen('login_pin')}
                  className="text-xs font-bold text-slate-500 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back to PIN</span>
                </button>
                <span className="text-[11px] font-bold text-[#075B3A] bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 uppercase tracking-wider">
                  Step 2 of 2
                </span>
              </div>

              <div className="flex items-center gap-3 pt-1">
                <div className="w-11 h-11 rounded-2xl bg-emerald-50 border-2 border-emerald-200 flex items-center justify-center text-[#075B3A] shrink-0">
                  <ShieldCheck className="w-6 h-6 text-[#075B3A]" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 leading-tight">
                    Super Admin Password
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    2-Step Verification for Console Access
                  </p>
                </div>
              </div>

              <div className="pt-2">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Enter Secret Password
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4 text-[#075B3A]" />
                  </div>
                  <input
                    type={showSuperAdminPassword ? 'text' : 'password'}
                    required
                    autoFocus
                    value={superAdminPassword}
                    onChange={(e) => setSuperAdminPassword(e.target.value)}
                    placeholder="Enter password set in Settings"
                    className="w-full pl-10 pr-11 py-3.5 rounded-2xl bg-slate-50 border-2 border-slate-300 focus:border-[#075B3A] focus:bg-white focus:ring-3 focus:ring-[#075B3A]/20 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition-all outline-hidden"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSuperAdminPassword(!showSuperAdminPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showSuperAdminPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading || !superAdminPassword.trim()}
                className="w-full py-3.5 px-4 rounded-2xl bg-[#075B3A] hover:bg-[#064E31] disabled:bg-slate-400 text-white font-bold text-sm shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer mt-3"
              >
                {isLoading ? (
                  <span>Verifying Password...</span>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>Authenticate &amp; Open Console</span>
                  </>
                )}
              </button>
            </form>
          )}

        </div>

        {/* Bottom Trust Tag with Gold Scissors Divider */}
        <div className="mt-6 text-center space-y-2">
          <div className="flex items-center justify-center gap-3 px-4">
            <span className="h-px flex-1 bg-slate-300/80" />
            <Scissors className="w-4 h-4 text-[#C89214]" />
            <span className="h-px flex-1 bg-slate-300/80" />
          </div>
          <p className="text-[11px] text-slate-500 font-medium">
            St # 16, Al-Noor Plaza, Naseerabad, Rawalpindi
          </p>
        </div>

      </div>

      {/* ========================================================== */}
      {/* FORGOT PIN / SUPPORT CONTACT MODAL */}
      {/* ========================================================== */}
      {showSupportModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 max-w-sm w-full border-2 border-slate-200 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-[#0B1F3A]">
                <HelpCircle className="w-5 h-5" />
                <h3 className="text-base font-bold text-slate-900">PIN Reset &amp; Shop Support</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowSupportModal(false)}
                className="text-slate-400 hover:text-slate-700 p-1 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600 leading-relaxed font-medium">
              To reset your PIN or password, please contact CEO Shahid Khan using the contact details or WhatsApp below.
            </p>

            <div className="p-4 rounded-2xl bg-[#EEF3F9] border border-[#0B1F3A]/15 text-center space-y-1.5">
              <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">Shahid Khan (CEO)</span>
              <a
                href="tel:+923410004294"
                className="block text-lg font-sans font-bold text-[#0B1F3A] tracking-normal tabular-nums no-underline hover:opacity-80"
                style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif", textDecoration: 'none' }}
              >
                +92 341 0004 294
              </a>
              <a
                href="tel:+923022000685"
                className="block text-base font-sans font-bold text-[#A6770C] tracking-normal tabular-nums no-underline hover:opacity-80"
                style={{ fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif", textDecoration: 'none' }}
              >
                +92 302 2000 685
              </a>
            </div>

            <a
              href={whatsappSupportUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3.5 px-4 rounded-2xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold text-sm shadow-md flex items-center justify-center gap-2 transition-all"
            >
              <MessageSquare className="w-4 h-4 fill-white" />
              <span>Chat on WhatsApp for Reset</span>
            </a>
          </div>
        </div>
      )}

    </div>
  );
};
