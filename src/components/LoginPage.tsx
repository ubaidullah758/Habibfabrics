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
  Globe
} from 'lucide-react';
import { DEFAULT_WORKSHOP, loadStoredAccounts, saveUserAccount, getStoredTailorPin, setStoredTailorPin, getSuperAdminPin, getSuperAdminPassword, isBusinessDeleted, markBusinessDeleted, unmarkBusinessDeleted, syncDeletedBlacklistFromCloud } from '../data/workshopProfile';
import { WorkshopProfile } from '../types';
import { PAKISTAN_PROVINCES } from '../data/pakistanLocations';
import { getCleanDigits, getPakistaniCoreNumber } from '../utils/pakistanPhone';
import { findStaffByCredentials, loadStaffAccounts } from '../utils/inventoryCache';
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
}

type AuthScreen = 
  | 'phone_entry'           // Screen 1: Enter mobile number
  | 'login_pin'             // Returning user: Enter 6-digit PIN
  | 'super_admin_password'  // Super Admin 2-Step: Enter Secret Password
  | 'signup_step1'          // New user: Owner Name + Optional Email
  | 'signup_step2'          // New user: Shop Name + Province, City & Address
  | 'signup_step3'          // New user: Set 6-Digit PIN
  | 'signup_success';       // Account Created Success Screen

export const LoginPage: React.FC<LoginPageProps> = ({ 
  onLogin, 
  onBackToLanding, 
  onDemoClick 
}) => {
  const [screen, setScreen] = useState<AuthScreen>('phone_entry');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  // Primary identifier: Mobile Number (supports Pakistani & International)
  const [mobileNumber, setMobileNumber] = useState('');
  const [matchedAccount, setMatchedAccount] = useState<any | null>(null);

  // Sign In PIN
  const [loginPin, setLoginPin] = useState(['', '', '', '', '', '']);
  const [showLoginPin, setShowLoginPin] = useState(false);
  const loginPinRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Super Admin 2-Step Password Verification
  const [superAdminPassword, setSuperAdminPassword] = useState('');
  const [showSuperAdminPassword, setShowSuperAdminPassword] = useState(false);

  // Sign Up Data
  const [ownerName, setOwnerName] = useState('');
  const [email, setEmail] = useState('');
  const [shopName, setShopName] = useState('');
  
  // Province selection & custom province support
  const [selectedProvinceId, setSelectedProvinceId] = useState('punjab');
  const [isCustomProvince, setIsCustomProvince] = useState(false);
  const [customProvinceText, setCustomProvinceText] = useState('');

  // City selection & custom city support
  const [selectedCity, setSelectedCity] = useState('Lahore');
  const [isCustomCity, setIsCustomCity] = useState(false);
  const [customCitySearch, setCustomCitySearch] = useState('');
  const [isCityDropdownOpen, setIsCityDropdownOpen] = useState(false);
  const [address, setAddress] = useState('');
  const [genderCategory, setGenderCategory] = useState<'Male' | 'Female' | 'Both'>('Male');

  // Sign Up PIN
  const [signupPin, setSignupPin] = useState(['', '', '', '', '', '']);
  const [showSignupPin, setShowSignupPin] = useState(false);
  const signupPinRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Created Account Profile for Success Screen
  const [createdProfile, setCreatedProfile] = useState<WorkshopProfile | null>(null);

  // Support / Forgot PIN Modal
  const [showSupportModal, setShowSupportModal] = useState(false);

  // Province helper
  const currentProvince = PAKISTAN_PROVINCES.find((p) => p.id === selectedProvinceId) || PAKISTAN_PROVINCES[0];
  const filteredCities = currentProvince?.cities
    ? currentProvince.cities.filter((c) => 
        c.nameEn.toLowerCase().includes(customCitySearch.toLowerCase())
      )
    : [];

  useEffect(() => {
    if (!isCustomProvince && currentProvince && currentProvince.cities.length > 0) {
      setSelectedCity(currentProvince.cities[0].nameEn);
      setCustomCitySearch('');
    }
  }, [selectedProvinceId, isCustomProvince]);

  // Clean phone input allowing international (+, spaces, digits)
  const handlePhoneInputChange = (val: string) => {
    // Keep plus at beginning if present, allow numbers and spaces
    let formatted = val.replace(/[^\d+ ]/g, '');
    if (formatted.indexOf('+') > 0) {
      formatted = formatted.replace(/\+/g, '');
    }
    setMobileNumber(formatted);
  };

  // Handle 6-Digit PIN Box Inputs
  const handlePinBoxChange = (
    index: number, 
    value: string, 
    pinArray: string[], 
    setPinArray: React.Dispatch<React.SetStateAction<string[]>>,
    refs: React.MutableRefObject<(HTMLInputElement | null)[]>
  ) => {
    const char = value.slice(-1).replace(/\D/g, '');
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

      // 0. Check in local stored accounts (Owner & Workshop accounts)
      const stored = loadStoredAccounts();
      const isCardOwnerPhone = coreDigits === '3410004294' || coreDigits === '3022000685';
      const localMatch = stored.find((acc) => {
        if (acc.role === 'super_admin') return false;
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
      });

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

      // 1.1 Check Local Staff Accounts
      const staffAccounts = loadStaffAccounts(DEFAULT_WORKSHOP.email);
      const localStaffMatch = staffAccounts.find((s) => {
        const sPhone = s.phone || '';
        const sDigits = getCleanDigits(sPhone);
        const sCore = getPakistaniCoreNumber(sPhone);
        return (
          (sDigits && cleanDigits && sDigits === cleanDigits) ||
          (sCore && coreDigits && sCore === coreDigits)
        );
      });

      if (localStaffMatch) {
        const staffPin = localStaffMatch.pin || '1234';
        const foundAcc = {
          id: localStaffMatch.id,
          email: localStaffMatch.email || `${cleanDigits}@darzzy.app`,
          pin: staffPin,
          password: staffPin,
          role: 'staff' as const,
          roleType: localStaffMatch.roleType || 'tailor',
          isStaff: true,
          profile: {
            ...DEFAULT_WORKSHOP,
            shopName: 'Tailoring Workshop',
            ownerName: localStaffMatch.name,
            mobile: localStaffMatch.phone || mobileNumber,
            phone: localStaffMatch.phone || mobileNumber,
            whatsapp: localStaffMatch.phone || mobileNumber,
            email: localStaffMatch.email || `${cleanDigits}@darzzy.app`,
            businessId: (localStaffMatch as any).businessId || 'biz-main',
            staffId: localStaffMatch.id,
            staffName: localStaffMatch.name,
            staffRole: localStaffMatch.role,
            roleType: localStaffMatch.roleType || 'tailor',
            directInventoryPos: localStaffMatch.directInventoryPos !== false,
            branchId: localStaffMatch.branchId,
            branchName: localStaffMatch.branchName,
            pin: staffPin,
          },
        };

        setMatchedAccount(foundAcc);
        setInfoMessage(`Welcome back, ${localStaffMatch.name}! Enter your PIN to login.`);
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

          // Strategy 0: Check Cloud Staff Settings & staff_members table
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
                  const staffPin = cloudMatch.pin || '1234';

                  let parentShop = 'Tailoring Workshop';
                  try {
                    const { data: bRow } = await supabase.from('businesses').select('shop_name').eq('id', cloudMatch.businessId || bizKey).maybeSingle();
                    if (bRow?.shop_name) parentShop = bRow.shop_name;
                  } catch {}

                  const staffAcc = {
                    id: cloudMatch.id,
                    email: cloudMatch.loginEmail || `${cleanDigits}@darzzy.app`,
                    pin: staffPin,
                    password: staffPin,
                    role: 'staff' as const,
                    roleType: cloudMatch.roleType || 'tailor',
                    isStaff: true,
                    profile: {
                      ...DEFAULT_WORKSHOP,
                      shopName: parentShop,
                      ownerName: cloudMatch.name,
                      mobile: cloudMatch.phone || mobileNumber,
                      phone: cloudMatch.phone || mobileNumber,
                      whatsapp: cloudMatch.phone || mobileNumber,
                      email: cloudMatch.loginEmail || `${cleanDigits}@darzzy.app`,
                      businessId: cloudMatch.businessId || bizKey,
                      staffId: cloudMatch.id,
                      staffName: cloudMatch.name,
                      staffRole: cloudMatch.role,
                      roleType: cloudMatch.roleType || 'tailor',
                      directInventoryPos: cloudMatch.directInventoryPos !== false,
                      branchId: cloudMatch.branchId,
                      branchName: cloudMatch.branchName,
                      pin: staffPin,
                    },
                  };

                  setMatchedAccount(staffAcc);
                  setInfoMessage(`Welcome back, ${cloudMatch.name}! Enter your PIN to login to ${parentShop}.`);
                  setScreen('login_pin');
                  setLoginPin(['', '', '', '', '', '']);
                  setIsLoading(false);
                  setTimeout(() => loginPinRefs.current[0]?.focus(), 100);
                  return;
                }
              }
            }
          } catch (staffErr) {
            console.warn('Cloud staff check notice:', staffErr);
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

          // Strategy 6: Check profiles table by phone then link to businesses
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

      // 3. New User -> Proceed to Step 1
      setMatchedAccount(null);
      setScreen('signup_step1');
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

      // 0. Staff Member Login Verification
      if (matchedAccount?.role === 'staff' || (matchedAccount as any)?.isStaff) {
        const staffValidPin = String(matchedAccount.pin || (matchedAccount.profile as any)?.pin || '1234').trim();
        const inputPin = fullPin;

        const isStaffMatch = (
          inputPin === staffValidPin ||
          (inputPin.length >= 4 && inputPin.slice(0, staffValidPin.length) === staffValidPin) ||
          (staffValidPin.length >= 4 && staffValidPin.slice(0, inputPin.length) === inputPin)
        );

        if (!isStaffMatch) {
          throw new Error('Incorrect Security PIN for Staff Member.');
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

      // 0.1 Super Admin Login: Strictly mobile 03004875992 AND configured Super Admin PIN
      const isSuperAdminPhone = coreDigits === '3004875992' || cleanDigits === '03004875992' || cleanDigits === '923004875992';
      if (isSuperAdminPhone) {
        let validSuperPin = getSuperAdminPin();

        // 1. Check local storage & tailor pins map first
        try {
          const localPin = localStorage.getItem('darzzy_super_admin_pin');
          if (localPin && localPin.trim()) validSuperPin = localPin.trim();
        } catch {}

        // 2. Check Supabase platform_settings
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
        }

        // 3. Live Cloud PIN lookup for Super Admin
        if (isSupabaseConfigured && supabase) {
          try {
            const cloudSuperPin = await fetchTailorPinFromCloud('03004875992', 'admin@darzzy.com', 'super_admin');
            if (cloudSuperPin) validSuperPin = cloudSuperPin;
          } catch {}
        }

        if (fullPin !== validSuperPin) {
          throw new Error('Incorrect Security PIN for Super Admin.');
        }

        try {
          localStorage.setItem('darzzy_super_admin_pin', fullPin);
          setStoredTailorPin(['03004875992', '3004875992', '923004875992', 'super_admin', 'admin@darzzy.com'], fullPin);
        } catch {}

        // Proceed to Step 2: Super Admin Secret Password
        setIsLoading(false);
        setScreen('super_admin_password');
        setInfoMessage('PIN verified! Step 2: Enter Super Admin Password.');
        setErrorMessage('');
        setSuperAdminPassword('');
        return;
      }

      // 1. Regular Tailor PIN Verification
      // Check stored PIN map first (fast, updated & offline-reliable)
      let candidatePin = getStoredTailorPin(cleanDigits) || 
                         getStoredTailorPin(coreDigits) || 
                         getStoredTailorPin(mobileNumber) || 
                         (matchedAccount?.email ? getStoredTailorPin(matchedAccount.email) : null) || 
                         (matchedAccount?.profile?.businessId ? getStoredTailorPin(matchedAccount.profile.businessId) : null) ||
                         matchedAccount?.pin || 
                         (matchedAccount?.profile as any)?.pin || '';

      // Live Cloud PIN Registry Lookup (bypasses cache/cookie clears, gets latest updated PIN)
      if (isSupabaseConfigured && supabase) {
        try {
          const cloudPin = await fetchTailorPinFromCloud(
            cleanDigits, 
            matchedAccount?.email, 
            matchedAccount?.profile?.businessId
          );
          if (cloudPin) {
            candidatePin = cloudPin;
          }
        } catch {}
      }

      // Check Supabase platform_settings for tailor_pins
      if (isSupabaseConfigured && supabase && !candidatePin) {
        try {
          const { data: sData } = await supabase.from('platform_settings').select('value').eq('key', 'tailor_pins').maybeSingle();
          if (sData?.value) {
            const pMap = typeof sData.value === 'string' ? JSON.parse(sData.value) : sData.value;
            const remotePin = pMap[cleanDigits] || pMap[coreDigits] || pMap[mobileNumber] || (matchedAccount?.email && pMap[matchedAccount.email.toLowerCase()]) || (matchedAccount?.profile?.businessId && pMap[matchedAccount.profile.businessId]);
            if (remotePin) candidatePin = remotePin;
          }
        } catch {}
      }

      const storedPwd = matchedAccount?.password;
      
      const isMatch = 
        (candidatePin && candidatePin === fullPin) ||
        (matchedAccount?.pin && matchedAccount.pin === fullPin) ||
        ((matchedAccount?.profile as any)?.pin && (matchedAccount.profile as any).pin === fullPin) ||
        (storedPwd && (storedPwd === fullPin || storedPwd === `dz${fullPin}00` || storedPwd === `hf${fullPin}00`));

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

      // 2. Check Direct Supabase Cloud Auth for registered tailors
      if (isSupabaseConfigured && supabase) {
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

  // ==========================================================
  // 3. NEW USER: COMPLETE 3-STEP SIGNUP WITH PIN
  // ==========================================================
  const handleCompleteSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    const cleanDigits = getCleanDigits(mobileNumber);
    const coreDigits = getPakistaniCoreNumber(mobileNumber);

    // Guard: Re-verify that mobile number is not already used
    const stored = loadStoredAccounts();
    const existing = stored.find((acc) => {
      const accPhone = acc.profile?.mobile || '';
      const accDigits = getCleanDigits(accPhone);
      const accCore = getPakistaniCoreNumber(accPhone);
      return (
        (accDigits && accDigits === cleanDigits) || 
        (accCore && coreDigits && accCore === coreDigits)
      );
    });

    if (existing) {
      setErrorMessage('An account with this mobile number already exists. Please login using your PIN.');
      setMatchedAccount(existing);
      setScreen('login_pin');
      return;
    }

    const fullPin = signupPin.join('');
    if (fullPin.length !== 6) {
      setErrorMessage('Please enter all 6 digits for your new PIN.');
      return;
    }

    setIsLoading(true);

    try {
      const finalProvince = isCustomProvince ? (customProvinceText.trim() || 'Custom Region') : currentProvince.nameEn;
      const finalCity = customCitySearch.trim() || selectedCity || 'General';
      const finalAddress = address.trim() || `${shopName.trim()}, ${finalCity}, ${finalProvince}`;
      
      // Email is 100% optional; if blank, synthesized phone identity is created for database
      const userEmail = email.trim() ? email.trim().toLowerCase() : `${cleanDigits}@darzzy.com`;
      const cloudPassword = `dz${fullPin}00`;
      const normalizedPhone = coreDigits ? `0${coreDigits}` : cleanDigits;

      const newProfile: WorkshopProfile = {
        ...DEFAULT_WORKSHOP,
        shopName: shopName.trim() || 'My Tailor Shop',
        ownerName: ownerName.trim() || 'Master Tailor',
        mobile: normalizedPhone,
        phone: normalizedPhone,
        whatsapp: normalizedPhone,
        email: userEmail,
        city: finalCity,
        address: finalAddress,
        isDemoAccount: false,
      };

      let ownerId: string = crypto.randomUUID();
      let bizId: string = crypto.randomUUID();

      // 1. Direct Supabase Cloud Provisioning (Profiles + Businesses + Settings + Subscriptions)
      if (isSupabaseConfigured && supabase) {
        // Attempt auth signUp
        try {
          const authSignUpRes = await supabase.auth.signUp({
            email: userEmail,
            password: cloudPassword,
            options: {
              data: {
                display_name: newProfile.ownerName,
                phone: normalizedPhone,
                role: 'business_owner',
              }
            }
          });
          if (authSignUpRes.data?.user?.id) {
            ownerId = authSignUpRes.data.user.id;
          }
        } catch {}

        // If user already exists in auth, attempt sign-in to get active user ID
        try {
          const authSignInRes = await supabase.auth.signInWithPassword({
            email: userEmail,
            password: cloudPassword,
          });
          if (authSignInRes.data?.user?.id) {
            ownerId = authSignInRes.data.user.id;
          }
        } catch {}

        // Insert / update into profiles table
        try {
          await supabase.from('profiles').upsert({
            id: ownerId,
            display_name: newProfile.ownerName,
            phone: normalizedPhone,
            role: 'business_owner',
            account_status: 'active',
            pin: fullPin,
          }, { onConflict: 'id' });
        } catch (profErr) {
          console.warn('Profiles upsert note:', profErr);
        }

        // Check if business already exists in business_applications or businesses (prevent duplicate orphaned business IDs)
        try {
          // Check business_applications first
          const { data: appMatch } = await supabase
            .from('business_applications')
            .select('*')
            .or(`phone.eq.${normalizedPhone},phone.eq.${cleanDigits},phone.eq.${coreDigits}`)
            .limit(1)
            .maybeSingle();

          if (appMatch) {
            let appMeta: any = {};
            if (appMatch.admin_notes) {
              try { appMeta = JSON.parse(appMatch.admin_notes); } catch {}
            }
            if (appMeta.businessId) {
              bizId = appMeta.businessId;
            } else if (appMatch.id) {
              bizId = appMatch.id;
            }
          }

          const { data: existingB } = await supabase
            .from('businesses')
            .select('id')
            .or(`owner_id.eq.${ownerId},phone.eq.${normalizedPhone},phone.eq.${cleanDigits}`)
            .limit(1)
            .maybeSingle();

          if (existingB?.id) {
            bizId = existingB.id;
            await supabase.from('businesses').update({
              shop_name: newProfile.shopName,
              owner_name: newProfile.ownerName,
              phone: normalizedPhone,
              email: userEmail,
              city: newProfile.city,
              shop_address: newProfile.address,
              account_status: 'active',
              public_profile: true,
              pin: fullPin,
            }).eq('id', bizId);
          } else {
            const { data: bData } = await supabase.from('businesses').insert({
              id: bizId,
              owner_id: ownerId,
              shop_name: newProfile.shopName,
              owner_name: newProfile.ownerName,
              phone: normalizedPhone,
              email: userEmail,
              city: newProfile.city,
              shop_address: newProfile.address,
              account_status: 'active',
              public_profile: true,
              pin: fullPin,
            }).select('id').maybeSingle();
            if (bData?.id) bizId = bData.id;
          }
        } catch (bizErr) {
          console.warn('Businesses insert note:', bizErr);
        }

        // Persist to business_applications for 100% guaranteed cloud recovery across cookie clears
        try {
          const appMeta = {
            pin: fullPin,
            businessId: bizId,
            ownerId: ownerId,
            shopName: newProfile.shopName,
            ownerName: newProfile.ownerName,
            email: userEmail,
            phone: normalizedPhone
          };

          const { data: existingApp } = await supabase
            .from('business_applications')
            .select('id')
            .or(`phone.eq.${normalizedPhone},phone.eq.${cleanDigits},phone.eq.${coreDigits}`)
            .limit(1)
            .maybeSingle();

          if (existingApp?.id) {
            await supabase.from('business_applications').update({
              shop_name: newProfile.shopName,
              owner_name: newProfile.ownerName,
              phone: normalizedPhone,
              email: userEmail,
              city: newProfile.city,
              shop_address: newProfile.address,
              status: 'approved',
              admin_notes: JSON.stringify(appMeta)
            }).eq('id', existingApp.id);
          } else {
            await supabase.from('business_applications').insert({
              shop_name: newProfile.shopName,
              owner_name: newProfile.ownerName,
              phone: normalizedPhone,
              email: userEmail,
              city: newProfile.city,
              shop_address: newProfile.address,
              status: 'approved',
              admin_notes: JSON.stringify(appMeta)
            });
          }
        } catch (appErr) {
          console.warn('business_applications save note:', appErr);
        }

        // Add to platform_settings (tailor_pins and tailor_accounts)
        try {
          const { data: currentSettings } = await supabase.from('platform_settings').select('value').eq('key', 'tailor_pins').maybeSingle();
          let pinMap: Record<string, string> = {};
          if (currentSettings?.value) {
            try { pinMap = typeof currentSettings.value === 'string' ? JSON.parse(currentSettings.value) : currentSettings.value; } catch {}
          }
          pinMap[newProfile.mobile] = fullPin;
          pinMap[normalizedPhone] = fullPin;
          pinMap[cleanDigits] = fullPin;
          if (coreDigits) {
            pinMap[coreDigits] = fullPin;
            pinMap[`0${coreDigits}`] = fullPin;
            pinMap[`+92${coreDigits}`] = fullPin;
            pinMap[`92${coreDigits}`] = fullPin;
          }
          pinMap[bizId] = fullPin;
          pinMap[ownerId] = fullPin;
          pinMap[userEmail.toLowerCase()] = fullPin;
          await supabase.from('platform_settings').upsert({ key: 'tailor_pins', value: JSON.stringify(pinMap) }, { onConflict: 'key' });

          // Also save full account profile to tailor_accounts map for persistent offline/cleared cache lookup
          const { data: accSettings } = await supabase.from('platform_settings').select('value').eq('key', 'tailor_accounts').maybeSingle();
          let accMap: Record<string, any> = {};
          if (accSettings?.value) {
            try { accMap = typeof accSettings.value === 'string' ? JSON.parse(accSettings.value) : accSettings.value; } catch {}
          }
          const accountSummary = {
            businessId: bizId,
            ownerId: ownerId,
            shopName: newProfile.shopName,
            ownerName: newProfile.ownerName,
            phone: normalizedPhone,
            mobile: newProfile.mobile,
            email: userEmail,
            city: newProfile.city,
            address: newProfile.address,
            pin: fullPin,
            role: 'business_owner',
            createdAt: new Date().toISOString()
          };
          accMap[cleanDigits] = accountSummary;
          accMap[normalizedPhone] = accountSummary;
          if (coreDigits) {
            accMap[coreDigits] = accountSummary;
            accMap[`0${coreDigits}`] = accountSummary;
          }
          accMap[userEmail.toLowerCase()] = accountSummary;
          accMap[bizId] = accountSummary;
          await supabase.from('platform_settings').upsert({ key: 'tailor_accounts', value: JSON.stringify(accMap) }, { onConflict: 'key' });
        } catch {}

        // Insert active Starter Free subscription
        try {
          await supabase.from('subscriptions').upsert({
            business_id: bizId,
            plan_id: 'starter',
            billing_cycle: 'monthly',
            list_price: 0,
            actual_amount: 0,
            payment_status: 'paid',
            payment_method: 'Free Starter Plan',
            admin_note: 'Free Starter Plan (30 Customers, 30 Orders/mo)',
            payment_date: new Date().toISOString(),
          }, { onConflict: 'business_id' });
        } catch {}

        // Ensure active Supabase auth session is stored for all future DB queries
        try {
          await supabase.auth.signInWithPassword({
            email: userEmail,
            password: cloudPassword,
          });
        } catch {}
      }

      newProfile.businessId = bizId;
      newProfile.pin = fullPin;

      // Unmark deleted blacklist for newly registered account
      unmarkBusinessDeleted({
        id: bizId,
        phone: newProfile.mobile,
        email: userEmail
      });

      // Save locally
      saveUserAccount({
        email: userEmail,
        password: cloudPassword,
        pin: fullPin,
        role: 'business_owner',
        profile: newProfile,
      });

      setStoredTailorPin([
        newProfile.mobile,
        cleanDigits,
        coreDigits,
        userEmail,
        bizId,
      ], fullPin);

      // Cloud PIN Registry Sync
      if (isSupabaseConfigured && supabase) {
        await syncTailorPinToCloud(newProfile.mobile, fullPin, {
          businessId: bizId,
          shopName: newProfile.shopName,
          ownerName: newProfile.ownerName,
          email: userEmail,
        });
      }

      setCreatedProfile(newProfile);
      setIsLoading(false);
      setScreen('signup_success');
    } catch (err: any) {
      setErrorMessage(err.message || 'Unable to create account. Please try again.');
      setIsLoading(false);
    }
  };

  const handleStartUsingApp = () => {
    if (createdProfile) {
      onLogin({
        email: createdProfile.email,
        rememberMe: true,
        customWorkshop: createdProfile,
        role: 'business_owner',
        businessId: createdProfile.businessId,
      });
    }
  };

  const whatsappSupportUrl = `https://wa.me/923410004294?text=${encodeURIComponent(
    `Assalam-o-Alaikum Shahid Khan,\n\nI need help resetting my 6-digit PIN for Mobile Number: ${mobileNumber || 'Habib Fabrics Account'}.`
  )}`;

  return (
    <div className="min-h-[100dvh] bg-[#F4F6FA] flex flex-col justify-center items-center px-3 py-4 sm:p-6 font-sans relative overflow-x-hidden select-none">
      
      {/* Background Subtle Gradient Mesh (Habib Fabrics Navy & Gold Theme) */}
      <div 
        className="absolute inset-0 pointer-events-none opacity-80"
        style={{
          backgroundImage: `
            radial-gradient(circle at 15% 20%, rgba(11, 31, 58, 0.10) 0%, transparent 45%),
            radial-gradient(circle at 85% 80%, rgba(200, 146, 20, 0.12) 0%, transparent 45%)
          `,
        }}
      />

      {/* Main Container Card */}
      <div className="relative z-10 w-full max-w-[440px] px-0.5 sm:px-0">
        
        {/* Brand Header */}
        <div className="flex flex-col items-center justify-center mb-4 sm:mb-6 text-center">
          <div className="flex items-center justify-center gap-3 bg-[#0B1F3A] px-4 sm:px-5 py-2.5 sm:py-3 rounded-2xl border border-[#C89214]/45 shadow-lg mb-2.5">
            <img
              src="/habib-fabrics-icon.svg"
              alt="HABIB FABRICS"
              className="w-9 h-9 sm:w-11 sm:h-11 rounded-xl object-cover shrink-0 shadow-xs"
              draggable={false}
            />
            <div className="text-left">
              <div
                className="font-black tracking-[0.05em] text-lg sm:text-xl text-white leading-none"
                style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
              >
                HABIB FABRICS
              </div>
              <div className="text-[10px] sm:text-[11px] font-bold tracking-[0.14em] text-[#E4B334] uppercase mt-1">
                &amp; TAILORING SHOP
              </div>
            </div>
          </div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0B1F3A]/8 border border-[#C89214]/40 text-[#0B1F3A] text-[10px] sm:text-[11px] font-extrabold tracking-wider uppercase shadow-2xs max-w-[95vw] truncate">
            <Sparkles className="w-3 h-3 text-[#C89214] shrink-0" />
            <span className="truncate">Gents Specialist • Naseerabad, Rawalpindi</span>
          </div>
        </div>

        {/* Card Shell */}
        <div className="bg-white rounded-2xl sm:rounded-3xl border-2 border-[#0B1F3A]/15 shadow-xl sm:shadow-2xl overflow-hidden p-4 sm:p-7 text-slate-900">
          
          {/* Information / Success Banner */}
          {infoMessage && screen === 'login_pin' && (
            <div className="mb-4 p-3 rounded-2xl bg-[#EEF3F9] border border-[#0B1F3A]/20 flex items-start gap-2.5 text-[#0B1F3A] text-xs font-bold animate-in fade-in">
              <CheckCircle2 className="w-4 h-4 text-[#C89214] shrink-0 mt-0.5" />
              <span>{infoMessage}</span>
            </div>
          )}

          {/* Error Banner */}
          {errorMessage && (
            <div className="mb-4 p-3.5 rounded-2xl bg-rose-50 border border-rose-300 flex items-start gap-2.5 text-rose-800 text-xs font-semibold animate-in fade-in">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* ========================================================== */}
          {/* SCREEN 1: PHONE NUMBER ENTRY */}
          {/* ========================================================== */}
          {screen === 'phone_entry' && (
            <form onSubmit={handlePhoneSubmit} className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-[#0B1F3A] tracking-tight">
                  Shop &amp; Staff Login
                </h2>
                <p className="text-xs text-slate-500 mt-1 font-medium">
                  Enter owner or staff mobile number to continue
                </p>
              </div>

              <div className="pt-1">
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Phone className="w-4 h-4 text-[#0B1F3A]" />
                  </div>
                  <input
                    type="tel"
                    required
                    autoFocus
                    value={mobileNumber}
                    onChange={(e) => handlePhoneInputChange(e.target.value)}
                    placeholder="0341 0004294 or 0302 2000685"
                    className="w-full pl-10 pr-4 py-3.5 rounded-2xl bg-slate-50 border-2 border-slate-300 focus:border-[#0B1F3A] focus:bg-white focus:ring-3 focus:ring-[#0B1F3A]/15 text-base font-mono font-bold text-slate-900 placeholder:text-slate-400 transition-all outline-hidden"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-3.5 px-4 rounded-2xl bg-[#0B1F3A] hover:bg-[#071529] disabled:bg-slate-400 text-white font-bold text-sm shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer mt-2 border border-[#C89214]/40"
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

              <div className="pt-2 border-t border-slate-100 space-y-2">
                <button
                  type="button"
                  onClick={() => {
                    setMobileNumber('0341 0004294');
                    setErrorMessage('');
                  }}
                  className="w-full py-2.5 px-3 rounded-xl bg-[#FDF8EB] hover:bg-[#FAF0D2] border border-[#C89214]/40 text-[#0B1F3A] text-xs font-bold transition flex items-center justify-between cursor-pointer"
                >
                  <span>CEO: Shahid Khan (0341 0004294)</span>
                  <span className="text-[11px] font-mono text-[#A6770C]">PIN: 123456</span>
                </button>

                {onDemoClick && (
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={onDemoClick}
                      className="text-xs font-bold text-[#A6770C] hover:text-[#0B1F3A] transition-colors cursor-pointer"
                    >
                      ⚡ Preview Interactive Demo
                    </button>
                  </div>
                )}
              </div>
            </form>
          )}

          {/* ========================================================== */}
          {/* SCREEN 2: LOGIN WITH 6-DIGIT PIN (Returning User) */}
          {/* ========================================================== */}
          {screen === 'login_pin' && (
            <form onSubmit={handleLoginWithPin} className="space-y-4">
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setScreen('phone_entry')}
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
                    Enter Security PIN
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    {matchedAccount?.profile?.shopName || 'Workshop Login'}
                  </p>
                </div>
              </div>

              {/* 6 Individual PIN Boxes */}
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
                    <span>Login to Workshop</span>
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

          {/* ========================================================== */}
          {/* SIGNUP STEP 1: OWNER NAME + OPTIONAL EMAIL */}
          {/* ========================================================== */}
          {screen === 'signup_step1' && (
            <form onSubmit={(e) => {
              e.preventDefault();
              if (!ownerName.trim()) {
                setErrorMessage('Please enter your name.');
                return;
              }
              setErrorMessage('');
              setScreen('signup_step2');
            }} className="space-y-4">
              
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setScreen('phone_entry')}
                  className="text-xs font-bold text-slate-500 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <span className="text-xs font-mono text-[#075B3A] font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  {mobileNumber}
                </span>
              </div>

              <div className="flex items-center gap-3 pt-1">
                <div className="w-11 h-11 rounded-2xl bg-emerald-50 border-2 border-emerald-200 flex items-center justify-center text-[#075B3A] shrink-0">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 leading-tight">
                    Your Name
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Owner / Master Tailor Name
                  </p>
                </div>
              </div>

              {/* Owner Name Input */}
              <div className="pt-1">
                <input
                  type="text"
                  required
                  autoFocus
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="e.g. Ahmed Khan"
                  className="w-full px-4 py-3.5 rounded-2xl bg-slate-50 border-2 border-slate-300 focus:border-[#075B3A] focus:bg-white focus:ring-3 focus:ring-[#075B3A]/20 text-sm font-bold text-slate-900 placeholder:text-slate-400 transition-all outline-hidden"
                />
              </div>

              {/* Gender / Workshop Category Selection */}
              <div className="space-y-1 pt-1">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  GENDER / TAILORING CATEGORY
                </label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => setGenderCategory('Male')}
                    className={`py-1.5 px-2 rounded-xl text-xs font-bold transition-all border cursor-pointer flex items-center justify-center gap-1 ${
                      genderCategory === 'Male'
                        ? 'bg-[#075B3A] border-[#075B3A] text-white shadow-xs'
                        : 'bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>👔 Gents</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGenderCategory('Female')}
                    className={`py-1.5 px-2 rounded-xl text-xs font-bold transition-all border cursor-pointer flex items-center justify-center gap-1 ${
                      genderCategory === 'Female'
                        ? 'bg-[#075B3A] border-[#075B3A] text-white shadow-xs'
                        : 'bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>👗 Ladies</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setGenderCategory('Both')}
                    className={`py-1.5 px-2 rounded-xl text-xs font-bold transition-all border cursor-pointer flex items-center justify-center gap-1 ${
                      genderCategory === 'Both'
                        ? 'bg-[#075B3A] border-[#075B3A] text-white shadow-xs'
                        : 'bg-slate-50 border-slate-300 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>None</span>
                  </button>
                </div>
              </div>

              {/* Optional Email Input */}
              <div className="space-y-1.5 pt-1">
                <label className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                  EMAIL ADDRESS (OPTIONAL)
                </label>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your@email.com (optional)"
                  className="w-full px-4 py-3.5 rounded-2xl bg-slate-50 border-2 border-slate-300 focus:border-[#075B3A] focus:bg-white focus:ring-3 focus:ring-[#075B3A]/20 text-sm font-medium text-slate-900 placeholder:text-slate-400 transition-all outline-hidden"
                />
              </div>

              <button
                type="submit"
                className="w-full py-3.5 px-4 rounded-2xl bg-[#075B3A] hover:bg-[#064E31] text-white font-bold text-sm shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer mt-2"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {/* Step Dots */}
              <div className="flex gap-1.5 justify-center pt-2">
                <div className="h-1.5 w-8 rounded-full bg-[#075B3A]"></div>
                <div className="h-1.5 w-8 rounded-full bg-slate-200"></div>
                <div className="h-1.5 w-8 rounded-full bg-slate-200"></div>
              </div>
            </form>
          )}

          {/* ========================================================== */}
          {/* SIGNUP STEP 2: SHOP NAME + PROVINCE, CITY & ADDRESS */}
          {/* ========================================================== */}
          {screen === 'signup_step2' && (
            <form onSubmit={(e) => {
              e.preventDefault();
              if (!shopName.trim()) {
                setErrorMessage('Please enter your shop name.');
                return;
              }
              setErrorMessage('');
              setScreen('signup_step3');
              setTimeout(() => signupPinRefs.current[0]?.focus(), 100);
            }} className="space-y-3.5">
              
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setScreen('signup_step1')}
                  className="text-xs font-bold text-slate-500 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <span className="text-xs text-slate-500 font-bold bg-slate-100 px-2.5 py-0.5 rounded-full">
                  Step 2 of 3
                </span>
              </div>

              <div className="flex items-center gap-3 pt-1">
                <div className="w-11 h-11 rounded-2xl bg-emerald-50 border-2 border-emerald-200 flex items-center justify-center text-[#075B3A] shrink-0">
                  <Store className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 leading-tight">
                    Shop Name & Location
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Appears on customer slips and invoices
                  </p>
                </div>
              </div>

              {/* Shop Name Input */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  SHOP NAME <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  autoFocus
                  value={shopName}
                  onChange={(e) => setShopName(e.target.value)}
                  placeholder="e.g. Royal Tailors & Fabrics"
                  className="w-full px-4 py-3 rounded-2xl bg-slate-50 border-2 border-slate-300 focus:border-[#075B3A] focus:bg-white text-sm font-bold text-slate-900 placeholder:text-slate-400 transition-all outline-hidden"
                />
              </div>

              {/* Province Dropdown */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  PROVINCE / STATE
                </label>
                <select
                  value={selectedProvinceId}
                  onChange={(e) => {
                    const val = e.target.value;
                    setSelectedProvinceId(val);
                    if (val === 'other') {
                      setIsCustomProvince(true);
                      setIsCustomCity(true);
                    } else {
                      setIsCustomProvince(false);
                      setIsCustomCity(false);
                      const matchedP = PAKISTAN_PROVINCES.find((p) => p.id === val);
                      if (matchedP && matchedP.cities.length > 0) {
                        setSelectedCity(matchedP.cities[0].nameEn);
                      }
                    }
                  }}
                  className="w-full px-4 py-3 rounded-2xl bg-slate-50 border-2 border-slate-300 focus:border-[#075B3A] focus:bg-white text-sm font-bold text-slate-900 outline-hidden cursor-pointer"
                >
                  {PAKISTAN_PROVINCES.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.nameEn}
                    </option>
                  ))}
                  <option value="other">+ Other / Custom Region</option>
                </select>

                {/* Custom Province Text Input */}
                {selectedProvinceId === 'other' && (
                  <input
                    type="text"
                    required
                    autoFocus
                    value={customProvinceText}
                    onChange={(e) => setCustomProvinceText(e.target.value)}
                    placeholder="Enter Custom Province / State (e.g. Dubai, Texas)"
                    className="w-full px-4 py-2.5 mt-1.5 rounded-2xl bg-white border-2 border-[#EA580C]/70 focus:border-[#075B3A] text-sm font-bold text-slate-900 outline-hidden animate-in fade-in"
                  />
                )}
              </div>

              {/* City Selection Dropdown */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  CITY
                </label>
                
                {selectedProvinceId !== 'other' && !isCustomCity ? (
                  <select
                    value={selectedCity}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val === 'other_city') {
                        setIsCustomCity(true);
                        setCustomCitySearch('');
                      } else {
                        setSelectedCity(val);
                      }
                    }}
                    className="w-full px-4 py-3 rounded-2xl bg-slate-50 border-2 border-slate-300 focus:border-[#075B3A] focus:bg-white text-sm font-bold text-slate-900 outline-hidden cursor-pointer"
                  >
                    {currentProvince?.cities?.map((city) => (
                      <option key={city.nameEn} value={city.nameEn}>
                        {city.nameEn}
                      </option>
                    ))}
                    <option value="other_city">+ Other / Type Custom City</option>
                  </select>
                ) : (
                  <div className="space-y-1.5">
                    <input
                      type="text"
                      required
                      autoFocus
                      value={customCitySearch}
                      onChange={(e) => {
                        setCustomCitySearch(e.target.value);
                        setSelectedCity(e.target.value);
                      }}
                      placeholder="Enter city / town name (e.g. Akora Khattak, Daska)"
                      className="w-full px-4 py-3 rounded-2xl bg-white border-2 border-slate-300 focus:border-[#075B3A] text-sm font-bold text-slate-900 outline-hidden"
                    />
                    {selectedProvinceId !== 'other' && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsCustomCity(false);
                          if (currentProvince && currentProvince.cities.length > 0) {
                            setSelectedCity(currentProvince.cities[0].nameEn);
                          }
                        }}
                        className="text-[11px] font-bold text-[#075B3A] hover:underline cursor-pointer"
                      >
                        ← Choose from {currentProvince.nameEn} cities list
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* Shop Address Input */}
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  SHOP ADDRESS <span className="text-slate-400 font-normal">(OPTIONAL)</span>
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <MapPin className="w-4 h-4 text-[#075B3A]" />
                  </div>
                  <input
                    type="text"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="e.g. Shop # 14, Main Bazar, G-9 Markaz"
                    className="w-full pl-10 pr-4 py-3 rounded-2xl bg-slate-50 border-2 border-slate-300 focus:border-[#075B3A] focus:bg-white text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-hidden"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 px-4 rounded-2xl bg-[#075B3A] hover:bg-[#064E31] text-white font-bold text-sm shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer mt-2"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {/* Step Dots */}
              <div className="flex gap-1.5 justify-center pt-2">
                <div className="h-1.5 w-8 rounded-full bg-[#075B3A]"></div>
                <div className="h-1.5 w-8 rounded-full bg-[#075B3A]"></div>
                <div className="h-1.5 w-8 rounded-full bg-slate-200"></div>
              </div>
            </form>
          )}

          {/* ========================================================== */}
          {/* SIGNUP STEP 3: SET 6-DIGIT PIN */}
          {/* ========================================================== */}
          {screen === 'signup_step3' && (
            <form onSubmit={handleCompleteSignUp} className="space-y-4">
              
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setScreen('signup_step2')}
                  className="text-xs font-bold text-slate-500 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
                <span className="text-xs text-slate-500 font-bold bg-slate-100 px-2.5 py-0.5 rounded-full">
                  Step 3 of 3
                </span>
              </div>

              <div className="flex items-center gap-3 pt-1">
                <div className="w-11 h-11 rounded-2xl bg-emerald-50 border-2 border-emerald-200 flex items-center justify-center text-[#075B3A] shrink-0">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-slate-900 leading-tight">
                    6-Digit PIN
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Will be used for login — keep it memorable
                  </p>
                </div>
              </div>

              {/* Hint Box */}
              <div className="p-3.5 rounded-2xl bg-emerald-50/60 border border-emerald-200 text-xs text-emerald-900 font-medium">
                <p className="leading-relaxed">
                  For security, choose a 6-digit PIN. Avoid simple patterns like 111111 or your birth year.
                </p>
              </div>

              {/* 6 PIN Input Boxes */}
              <div className="pt-1">
                <label className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 block">
                  NEW PIN
                </label>
                <div className="grid grid-cols-6 gap-1 xs:gap-1.5 sm:gap-2">
                  {signupPin.map((digit, idx) => (
                    <input
                      key={idx}
                      ref={(el) => { signupPinRefs.current[idx] = el; }}
                      type={showSignupPin ? 'text' : 'password'}
                      inputMode="numeric"
                      pattern="[0-9]*"
                      maxLength={1}
                      value={digit}
                      onChange={(e) => handlePinBoxChange(idx, e.target.value, signupPin, setSignupPin, signupPinRefs)}
                      onKeyDown={(e) => handlePinKeyDown(idx, e, signupPin, signupPinRefs)}
                      className="w-full h-11 xs:h-12 text-center text-lg sm:text-xl font-bold font-mono rounded-xl bg-slate-50 border-2 border-slate-300 focus:border-[#075B3A] focus:bg-white focus:ring-2 sm:focus:ring-3 focus:ring-[#075B3A]/20 text-slate-900 outline-hidden transition-all px-0"
                    />
                  ))}
                </div>

                <div className="flex justify-between items-center mt-3 text-xs text-slate-500">
                  <button
                    type="button"
                    onClick={() => setShowSignupPin(!showSignupPin)}
                    className="flex items-center gap-1.5 hover:text-slate-900 font-medium cursor-pointer"
                  >
                    {showSignupPin ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                    <span>{showSignupPin ? 'Hide PIN' : 'Show PIN'}</span>
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading || signupPin.join('').length !== 6}
                className="w-full py-3.5 px-4 rounded-2xl bg-[#075B3A] hover:bg-[#064E31] disabled:bg-slate-400 text-white font-bold text-sm shadow-md transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer mt-2"
              >
                {isLoading ? (
                  <span>Creating Account...</span>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4 text-amber-300" />
                    <span>Create Account & Start</span>
                  </>
                )}
              </button>

              {/* Step Dots */}
              <div className="flex gap-1.5 justify-center pt-2">
                <div className="h-1.5 w-8 rounded-full bg-[#075B3A]"></div>
                <div className="h-1.5 w-8 rounded-full bg-[#075B3A]"></div>
                <div className="h-1.5 w-8 rounded-full bg-[#075B3A]"></div>
              </div>
            </form>
          )}

          {/* ========================================================== */}
          {/* SCREEN: SIGNUP SUCCESS (Account Created!) */}
          {/* ========================================================== */}
          {screen === 'signup_success' && createdProfile && (
            <div className="space-y-4 text-center animate-in zoom-in-95 duration-300">
              
              {/* Success Shield Icon */}
              <div className="w-16 h-16 rounded-full bg-emerald-50 border-2 border-emerald-300 flex items-center justify-center mx-auto text-[#075B3A] shadow-sm">
                <ShieldCheck className="w-9 h-9" />
              </div>

              <div>
                <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
                  Account Created Successfully! 🎉
                </h2>
                <p className="text-xs text-slate-500 mt-1 font-medium">
                  Your workshop account is ready. Welcome to DARZZY.
                </p>
              </div>

              {/* Summary Box */}
              <div className="p-4 rounded-2xl bg-slate-50 border-2 border-slate-200 text-left space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-semibold">Shop</span>
                  <strong className="text-slate-900 font-bold">{createdProfile.shopName}</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-semibold">Owner</span>
                  <strong className="text-slate-900 font-bold">{createdProfile.ownerName}</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-semibold">Phone</span>
                  <strong className="text-[#075B3A] font-mono font-bold">{createdProfile.mobile}</strong>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-semibold">City</span>
                  <strong className="text-slate-900 font-bold">{createdProfile.city}</strong>
                </div>
                {createdProfile.email && !createdProfile.email.endsWith('@darzzy.app') && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 font-semibold">Email</span>
                    <strong className="text-slate-900 font-bold">{createdProfile.email}</strong>
                  </div>
                )}
              </div>

              {/* Green Active Alert */}
              <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-300 text-xs text-[#075B3A] font-bold">
                Your account is now active. You can start using DARZZY immediately.
              </div>

              {/* Action Button: Open Workshop App */}
              <button
                type="button"
                onClick={handleStartUsingApp}
                className="w-full py-4 px-4 rounded-2xl bg-[#075B3A] hover:bg-[#064E31] text-white font-bold text-sm shadow-lg transition-all active:scale-[0.98] flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>✓ Open Workshop App</span>
              </button>
            </div>
          )}

        </div>

        {/* Bottom Trust Tag */}
        <div className="mt-5 text-center text-xs text-slate-500 font-medium">
          HABIB FABRICS &amp; TAILORING SHOP • St # 16, Al-Noor Plaza, Naseerabad, Rawalpindi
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
              Owner default PIN is <strong className="font-mono text-[#0B1F3A]">123456</strong> (you can change it anytime in Settings). Staff members can ask the shop owner (Shahid Khan) to reset their PIN.
            </p>

            <div className="p-3.5 rounded-2xl bg-[#EEF3F9] border border-[#0B1F3A]/20 text-center space-y-1">
              <span className="text-[11px] font-bold text-slate-500 uppercase">Shahid Khan (CEO)</span>
              <div className="text-base font-bold font-mono text-[#0B1F3A]">+92 341 0004 294</div>
              <div className="text-sm font-bold font-mono text-[#A6770C]">+92 302 2000 685</div>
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
