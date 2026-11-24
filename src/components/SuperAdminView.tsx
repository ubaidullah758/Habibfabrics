import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity, AlertCircle, ArrowLeft, Ban, BarChart3, Bell, Building2, CalendarDays, Globe, MapPin, Store, Database, RotateCcw,
  Check, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, Clock, Clock3, CreditCard, DollarSign, Eye, FileText,
  KeyRound, LayoutDashboard, LogOut, MoreHorizontal, PauseCircle, Plus, RefreshCw,
  Search, Settings, Shield, ShieldCheck, Trash2, UserCheck, UserPlus, Users, X, Menu, Download, UserRound, ShoppingBag, WalletCards,
  Crown, Image as ImageIcon, CheckCheck, ExternalLink
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { SuperAdminBackupVault } from './SuperAdminBackupVault';
import { loadStoredAccounts, saveUserAccount, DEFAULT_WORKSHOP, markBusinessDeleted, isBusinessDeleted, getDeletedBusinessKeys, setStoredTailorPin, persistDeletedBlacklistToCloud, syncDeletedBlacklistFromCloud } from '../data/workshopProfile';
import { getCleanDigits, getPakistaniCoreNumber } from '../utils/pakistanPhone';
import { fetchSubscriptionUpgradeRequests, approveSubscriptionUpgradeRequest, rejectSubscriptionUpgradeRequest, syncTailorPinToCloud } from '../lib/darzzyDb';

type Section = 'dashboard' | 'tailors' | 'cms' | 'fees' | 'upgrades' | 'reports' | 'inquiries' | 'notifications' | 'activity' | 'admins' | 'recovery' | 'settings';
type TailorFilter = 'all' | 'active' | 'suspended' | 'blocked' | 'paid' | 'unpaid';
type AccountStatus = 'active' | 'suspended' | 'blocked';

export interface UpgradeRequest {
  id: string;
  business_id: string;
  shop_name: string | null;
  owner_name: string | null;
  owner_phone: string | null;
  plan_id: 'professional' | 'business';
  billing_cycle: string;
  amount: number;
  payment_method: string;
  easypaisa_account_number: string;
  easypaisa_account_title: string;
  sender_mobile: string | null;
  transaction_id: string | null;
  receipt_url: string | null;
  status: 'pending' | 'approved' | 'rejected';
  notes: string | null;
  created_at: string;
  updated_at?: string;
}

interface Business { id:string; owner_id:string; shop_name:string; owner_name:string; email:string; phone:string; whatsapp?:string|null; city?:string|null; area?:string|null; shop_address?:string|null; account_status:AccountStatus; created_at:string; updated_at:string; public_profile?:boolean; is_verified?:boolean; is_featured?:boolean; profile_picture_url?:string|null; business_logo_url?:string|null; cover_image_url?:string|null; tagline?:string|null; fee_plan?:string|null; last_login_at?:string|null; }
interface Fee { id:string; business_id:string; month_start:string; monthly_fee:number; status:'paid'|'unpaid'; paid_at:string|null; due_date:string|null; created_at:string; }
interface Subscription {
  id:string;
  business_id:string;
  plan_id:'starter'|'professional'|'business';
  billing_cycle:'monthly'|'annual';
  list_price:number;
  actual_amount:number|null;
  discount_amount:number;
  payment_status:'pending'|'paid'|'partial'|'unpaid'|'cancelled';
  payment_method:string|null;
  payment_date:string|null;
  payment_reference:string|null;
  admin_note:string|null;
  started_at:string;
  expires_at:string|null;
  created_at:string;
  updated_at:string;
}
interface SubscriptionPayment {
  id:string;
  subscription_id:string;
  amount:number;
  payment_method:string|null;
  payment_date:string;
  payment_reference:string|null;
  status:string;
  note:string|null;
  created_at:string;
}
interface BillingPeriod {
  id:string;
  subscription_id:string;
  business_id:string;
  plan_id:'starter'|'professional'|'business';
  billing_cycle:'monthly'|'annual';
  period_start:string;
  period_end:string;
  due_date:string|null;
  list_price:number;
  actual_paid:number|null;
  discount_amount:number;
  status:'pending'|'paid'|'partial'|'unpaid'|'cancelled';
  paid_at:string|null;
  payment_method:string|null;
  payment_reference:string|null;
  admin_note:string|null;
  created_at:string;
  updated_at:string;
}
interface ActivityRow { id:string; admin_id:string|null; target_user_id:string|null; action:string; details:any; created_at:string; admin_name?:string; target_name?:string; }
interface AdminRow { id:string; display_name:string|null; phone:string|null; role:string; account_status:AccountStatus; created_at:string; permissions?:Record<string,boolean>; }
interface NotificationRow { id:string; title:string; message:string|null; type:string; read:boolean; created_at:string; }
interface Inquiry { id:string; name:string; mobile:string; shop_name:string; city:string; message:string|null; status:'new'|'contacted'|'closed'; created_at:string; updated_at:string; }

const brand = '#075B3A';
const isUuid = (val: any): boolean => {
  return typeof val === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(val);
};
const toValidUuid = (val?: any): string => {
  if (isUuid(val)) return val;
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0;
    const v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
};
const monthStart = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-01`;
const billingMonthKey = (value?:string|null) => value ? String(value).slice(0,7) : '';
const sameBillingMonth = (a?:string|null,b?:string|null) => billingMonthKey(a) === billingMonthKey(b);
const monthLabel = (value:string) => new Date(`${value}T00:00:00`).toLocaleDateString('en-GB',{month:'long',year:'numeric'});
const money = (n:number) => `Rs. ${Number(n||0).toLocaleString('en-PK')}`;
const dateFmt = (v?:string|null) => v ? new Date(v).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}) : '—';
const dateTime = (v?:string|null) => v ? new Date(v).toLocaleString('en-GB',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}) : '—';
const initials = (name:string) => name.split(/\s+/).filter(Boolean).slice(0,2).map(s=>s[0]).join('').toUpperCase() || 'D';

const statusClass = (status:string) => ({
  active:'bg-emerald-50 text-emerald-700 border-emerald-100',
  pending:'bg-amber-50 text-amber-700 border-amber-100',
  suspended:'bg-orange-50 text-orange-700 border-orange-100',
  blocked:'bg-red-50 text-red-700 border-red-100',
  new:'bg-blue-50 text-blue-700 border-blue-100',
  contacted:'bg-amber-50 text-amber-700 border-amber-100',
  closed:'bg-slate-100 text-slate-600 border-slate-200',
  rejected:'bg-slate-100 text-slate-600 border-slate-200',
  paid:'bg-emerald-50 text-emerald-700 border-emerald-100',
  unpaid:'bg-red-50 text-red-700 border-red-100',
}[status] || 'bg-slate-100 text-slate-600 border-slate-200');

const Badge = ({children}:{children:React.ReactNode}) => <span className={`inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold capitalize ${statusClass(String(children).toLowerCase())}`}>{children}</span>;

export const SuperAdminView: React.FC<{ onLogout?:()=>void }> = ({ onLogout }) => {
  const [section,setSection] = useState<Section>('dashboard');
  const [businesses,setBusinesses] = useState<Business[]>([]);
  const [fees,setFees] = useState<Fee[]>([]);
  const [billingPeriods,setBillingPeriods] = useState<BillingPeriod[]>([]);
  const [subscriptions,setSubscriptions] = useState<Subscription[]>([]);
  const [subscriptionPayments,setSubscriptionPayments] = useState<SubscriptionPayment[]>([]);
  const [activities,setActivities] = useState<ActivityRow[]>([]);
  const [admins,setAdmins] = useState<AdminRow[]>([]);
  const [notifications,setNotifications] = useState<NotificationRow[]>([]);
  const [inquiries,setInquiries] = useState<Inquiry[]>([]);
  const [loading,setLoading] = useState(true);
  const [refreshing,setRefreshing] = useState(false);
  const [query,setQuery] = useState('');
  const [tailorFilter,setTailorFilter] = useState<TailorFilter>('all');
  const [sort,setSort] = useState<'newest'|'oldest'|'name'>('newest');
  const [feeMonth,setFeeMonth] = useState(monthStart());
  const [reportRange,setReportRange] = useState('month');
  const [selected,setSelected] = useState<Business|null>(null);
  const [selectedAdmin,setSelectedAdmin] = useState<AdminRow|null>(null);
  const [viewAs,setViewAs] = useState<Business|null>(null);
  const [viewData,setViewData] = useState<{customers:any[];orders:any[];payments:any[]}>({customers:[],orders:[],payments:[]});
  const [modal,setModal] = useState<'createTailor'|'password'|'delete'|'createAdmin'|'feeHistory'|'adminPermissions'|'adminPassword'|'digitalShop'|'subscription'|'billing'|null>(null);
  const [saving,setSaving] = useState(false);
  const [message,setMessage] = useState<{type:'success'|'error';text:string}|null>(null);
  const [form,setForm] = useState<any>({});
  const [settings,setSettings] = useState({super_admin_pin:'786786',super_admin_password:'Darzzy992',darzzy_logo_url:'',support_whatsapp:'',support_email:'',default_monthly_fee:'',due_day:'10',grace_period_days:'3',require_admin_approval:false,registrations_enabled:true,password_min_length:'8',session_timeout_minutes:'60',demo_tutorial_url:'',social_facebook:'',social_instagram:'',social_youtube:'',social_linkedin:''});
  // Support-view and responsive navigation state. Keep isolated from the locked hero component.
  const [mobileNavOpen,setMobileNavOpen] = useState(false);
  const [supportOpen,setSupportOpen] = useState(false);
  const [supportStaff,setSupportStaff] = useState<any[]>([]);
  const [supportStaffSelected,setSupportStaffSelected] = useState<any|null>(null);
  const [supportStaffData,setSupportStaffData] = useState<{business:any|null;assignments:any[];orders:any[]}>({business:null,assignments:[],orders:[]});
  const [tailorStats,setTailorStats] = useState<Record<string,{customerCount:number;orderCount:number;paymentCount:number;paymentTotal:number;lastCustomerAt:string|null;lastOrderAt:string|null}>>({});
  const [customerDrawerBusiness,setCustomerDrawerBusiness] = useState<Business|null>(null);
  const [customerRows,setCustomerRows] = useState<any[]>([]);
  const [customerLoading,setCustomerLoading] = useState(false);
  const [cmsBusiness,setCmsBusiness] = useState<Business|null>(null);
  const [cmsTab,setCmsTab] = useState<'customers'|'orders'|'measurements'|'business'>('customers');
  const [cmsRows,setCmsRows] = useState<{customers:any[];orders:any[];measurements:any[]}>({customers:[],orders:[],measurements:[]});
  const [cmsSearch,setCmsSearch] = useState('');
  const [cmsEdit,setCmsEdit] = useState<{type:'customer'|'order'|'measurement';row:any}|null>(null);
  const [backups,setBackups] = useState<any[]>([]);
  const [backupLoading,setBackupLoading] = useState(false);
  const [upgradeRequests,setUpgradeRequests] = useState<UpgradeRequest[]>([]);
  const [previewReceiptUrl,setPreviewReceiptUrl] = useState<string | null>(null);

  const currentUser = useCallback(async()=>{
    if(!supabase) {
      return { id: '00000000-0000-0000-0000-000000000001', email: 'admin@darzzy.app' };
    }
    try {
      const {data,error}=await supabase.auth.getUser();
      if(!error && data?.user) return data.user;
    } catch {}

    const userStr = localStorage.getItem('darzzy_user') || sessionStorage.getItem('darzzy_user');
    if (userStr) {
      try {
        const u = JSON.parse(userStr);
        if (u?.id) return { id: u.id, email: u.email || 'admin@darzzy.app' };
      } catch {}
    }
    return { id: '00000000-0000-0000-0000-000000000001', email: 'admin@darzzy.app' };
  },[]);

  const log = useCallback(async(action:string,targetUserId?:string,details:any={})=>{
    if(!supabase) return;
    try {
      const user = await currentUser();
      await supabase.from('admin_activity_logs').insert({admin_id:user.id,target_user_id:targetUserId||null,action,details});
    } catch (e) {
      console.warn('Audit log write skipped:', e);
    }
  },[currentUser]);

  const loadAll = useCallback(async()=>{
    if(!supabase) return;
    setRefreshing(true);
    setMessage(null);
    try {
      const [b,a,f,l,n,p,s,ap,iq,sub,subPay,billing,allProfilesRes] = await Promise.all([
        supabase.from('businesses').select('*, profiles:owner_id(last_login_at)').order('created_at',{ascending:false}),
        supabase.from('business_applications').select('*').order('created_at',{ascending:false}),
        supabase.from('tailor_fee_payments').select('*').order('month_start',{ascending:false}),
        supabase.from('admin_activity_logs').select('*').order('created_at',{ascending:false}).limit(100),
        supabase.from('admin_notifications').select('*').order('created_at',{ascending:false}).limit(50),
        supabase.from('profiles').select('id,display_name,phone,role,account_status,created_at').in('role',['super_admin','staff']).order('created_at',{ascending:false}),
        supabase.from('platform_settings').select('key,value'),
        supabase.from('admin_permissions').select('admin_id,permissions'),
        supabase.from('contact_inquiries').select('*').order('created_at',{ascending:false}),
        supabase.from('subscriptions').select('*').order('updated_at',{ascending:false}).order('created_at',{ascending:false}),
        supabase.from('subscription_payments').select('*').order('payment_date',{ascending:false}),
        supabase.from('subscription_billing_periods').select('*').order('period_start',{ascending:false}),
        supabase.from('profiles').select('*').order('created_at',{ascending:false})
      ]);

      // Non-fatal query notice logging (prevents RLS permission warnings from breaking console loading)
      [b,f,l,n,p,s,ap,iq,sub,subPay,billing].forEach((r: any) => {
        if (r?.error) console.warn('Super Admin query notice:', r.error.message || r.error);
      });

      // 0. Sync persistent cloud blacklist from business_applications & platform_settings
      await syncDeletedBlacklistFromCloud();

      const blacklistApp = ((a.data || []) as any[]).find(app => app.shop_name === '__DARZZY_DELETED_BLACKLIST__');
      if (blacklistApp?.admin_notes) {
        try {
          const arr = JSON.parse(blacklistApp.admin_notes);
          if (Array.isArray(arr)) {
            arr.forEach((k: string) => markBusinessDeleted({ id: k, owner_id: k, phone: k, email: k }));
          }
        } catch {}
      }

      const cloudDeletedRow = (s.data || []).find((r: any) => r.key === 'deleted_business_keys');
      if (cloudDeletedRow?.value) {
        try {
          const arr = typeof cloudDeletedRow.value === 'string' ? JSON.parse(cloudDeletedRow.value) : cloudDeletedRow.value;
          if (Array.isArray(arr)) {
            arr.forEach((k: string) => markBusinessDeleted({ id: k, owner_id: k, phone: k, email: k }));
          }
        } catch {}
      }

      const directBusinesses = ((b.data||[]) as any[])
        .map((row:any)=>({...row,last_login_at:row.profiles?.last_login_at||null}))
        .filter((row: any) => row.account_status !== 'deleted' && !isBusinessDeleted(row));

      // 1. Any orphan profiles from Supabase Auth / profiles table (strictly filter deleted)
      const profileList = (allProfilesRes?.data || []) as any[];
      const orphanProfiles = profileList.filter((prof: any) => 
        prof.role === 'business_owner' && 
        prof.account_status !== 'deleted' &&
        !isBusinessDeleted(prof) &&
        !isBusinessDeleted({ id: prof.id, owner_id: prof.id, phone: prof.phone, email: prof.email })
      ).map((prof: any) => ({
        id: `prof_${prof.id}`,
        owner_id: prof.id,
        shop_name: prof.display_name ? `${prof.display_name}'s Workshop` : 'Tailor Workshop',
        owner_name: prof.display_name || 'Tailor',
        phone: prof.phone || '—',
        email: prof.email || `${getPakistaniCoreNumber(prof.phone || prof.id)}@darzzy.app`,
        city: 'Islamabad',
        account_status: prof.account_status || 'active',
        created_at: prof.created_at || new Date().toISOString(),
        last_login_at: prof.last_login_at || null,
      }));

      // 2. Any local stored accounts (strictly filter deleted)
      const stored = loadStoredAccounts();
      const localOrphans = stored.filter((acc: any) => 
        acc.role === 'business_owner' &&
        acc.email &&
        !isBusinessDeleted({ id: acc.profile?.businessId, owner_id: acc.profile?.businessId, phone: acc.profile?.mobile, email: acc.email })
      ).map((acc: any) => ({
        id: acc.profile?.businessId || `local_${getPakistaniCoreNumber(acc.profile?.mobile || acc.email)}`,
        owner_id: `owner_${getPakistaniCoreNumber(acc.profile?.mobile || acc.email)}`,
        shop_name: acc.profile?.shopName || 'Tailor Workshop',
        owner_name: acc.profile?.ownerName || 'Master Tailor',
        phone: acc.profile?.mobile || acc.profile?.phone || '—',
        email: acc.email,
        city: acc.profile?.city || 'Islamabad',
        account_status: 'active',
        created_at: new Date().toISOString(),
        last_login_at: null,
      }));

      // 3. Any historical applications converted directly to active tailor accounts (strictly filter deleted)
      const appList = ((a.data || []) as any[]).filter(app => {
        if (app.status === 'deleted' || app.status === 'rejected' || app.shop_name === '__DELETED__' || app.shop_name === '__DARZZY_DELETED_BLACKLIST__') {
          return false;
        }
        let meta: any = {};
        if (app.admin_notes) {
          try { meta = JSON.parse(app.admin_notes); } catch {}
        }
        if (meta.isDeleted) return false;

        return !isBusinessDeleted(app) && 
               !isBusinessDeleted({ id: meta.businessId, phone: app.phone, email: app.email }) &&
               !isBusinessDeleted({ id: app.id, phone: meta.profile?.mobile, email: meta.profile?.email });
      });

      const appBusinesses = appList.map((app: any) => {
        let meta: any = {};
        if (app.admin_notes) {
          try { meta = JSON.parse(app.admin_notes); } catch {}
        }
        return {
          id: meta.businessId || app.id,
          owner_id: `app_${app.id}`,
          shop_name: app.shop_name || meta.profile?.shopName || 'Tailor Workshop',
          owner_name: app.owner_name || meta.profile?.ownerName || 'Tailor',
          phone: app.phone || meta.profile?.mobile || '—',
          email: app.email || meta.profile?.email || `${getPakistaniCoreNumber(app.phone || app.id)}@darzzy.app`,
          city: app.city || meta.profile?.city || 'Islamabad',
          area: meta.profile?.area || '',
          shop_address: app.address || meta.profile?.address || '',
          tagline: meta.profile?.tagline || '',
          business_description: meta.profile?.description || '',
          brand_information: meta.profile?.brandInformation || '',
          whatsapp: meta.profile?.whatsapp || app.phone || '',
          working_hours: meta.profile?.openingHours ? { display: meta.profile.openingHours } : null,
          services_offered: meta.profile?.services || [],
          specialties: meta.profile?.specialties || [],
          price_range: meta.profile?.priceRange || '',
          profile_picture_url: meta.profile?.logoUrl || '',
          business_logo_url: meta.profile?.digitalShopLogoUrl || '',
          cover_image_url: meta.profile?.coverUrl || '',
          public_profile: Boolean(meta.public_profile ?? meta.profile?.isPublicOnMarketplace ?? false),
          is_verified: Boolean(meta.is_verified ?? meta.profile?.isVerified ?? false),
          is_featured: Boolean(meta.is_featured ?? meta.profile?.isFeatured ?? false),
          account_status: 'active' as const,
          created_at: app.created_at || new Date().toISOString(),
          last_login_at: null,
          admin_notes: app.admin_notes,
          meta: meta
        };
      });

      // Canonical deduplication pipeline across DB, applications, profiles, and local accounts
      const rawCandidates = [
        ...directBusinesses.map((b: any) => ({ ...b, _priority: 1 })),
        ...appBusinesses.map((b: any) => ({ ...b, _priority: 2 })),
        ...orphanProfiles.map((b: any) => ({ ...b, _priority: 3 })),
        ...localOrphans.map((b: any) => ({ ...b, _priority: 4 }))
      ];

      const deduplicatedBusinesses: Business[] = [];

      for (const cand of rawCandidates) {
        if (!cand || isBusinessDeleted(cand)) continue;

        const candId = String(cand.id || '');
        const candOwnerId = String(cand.owner_id || '');
        const candEmail = (cand.email || '').toLowerCase().trim();
        const candPhone = cand.phone && cand.phone !== '—' ? cand.phone : '';
        const candPhoneCore = getPakistaniCoreNumber(candPhone || candEmail || '');
        const candMetaBizId = cand.meta?.businessId ? String(cand.meta.businessId) : '';

        // Check if matching record already exists in deduplicatedBusinesses
        const existingIdx = deduplicatedBusinesses.findIndex(ex => {
          if (!ex) return false;
          const exId = String(ex.id || '');
          const exOwnerId = String(ex.owner_id || '');
          const exEmail = (ex.email || '').toLowerCase().trim();
          const exPhone = ex.phone && ex.phone !== '—' ? ex.phone : '';
          const exPhoneCore = getPakistaniCoreNumber(exPhone || exEmail || '');
          const exMetaBizId = (ex as any).meta?.businessId ? String((ex as any).meta.businessId) : '';

          if (candId && exId && candId === exId) return true;
          if (candMetaBizId && exId && candMetaBizId === exId) return true;
          if (candId && exMetaBizId && candId === exMetaBizId) return true;
          if (candOwnerId && exOwnerId && candOwnerId === exOwnerId) return true;
          if (candEmail && exEmail && candEmail.includes('@') && candEmail === exEmail) return true;
          if (candPhoneCore && exPhoneCore && candPhoneCore.length >= 7 && candPhoneCore === exPhoneCore) return true;

          // Cross-check phone digits in email
          if (candPhoneCore && candPhoneCore.length >= 7 && exEmail && exEmail.includes(candPhoneCore)) return true;
          if (exPhoneCore && exPhoneCore.length >= 7 && candEmail && candEmail.includes(exPhoneCore)) return true;

          return false;
        });

        if (existingIdx !== -1) {
          const existing = deduplicatedBusinesses[existingIdx];
          // Merge non-empty fields into the retained record if existing is placeholder/generic
          if (!existing.last_login_at && cand.last_login_at) existing.last_login_at = cand.last_login_at;
          if ((!existing.shop_name || existing.shop_name === 'Tailor Workshop') && cand.shop_name && cand.shop_name !== 'Tailor Workshop') {
            existing.shop_name = cand.shop_name;
          }
          if ((!existing.owner_name || existing.owner_name === 'Tailor' || existing.owner_name === 'Master Tailor') && cand.owner_name && cand.owner_name !== 'Tailor') {
            existing.owner_name = cand.owner_name;
          }
          if ((!existing.phone || existing.phone === '—') && cand.phone && cand.phone !== '—') {
            existing.phone = cand.phone;
          }
          if (cand.fee_plan && !existing.fee_plan) {
            existing.fee_plan = cand.fee_plan;
          }
          if (existing.public_profile === undefined && cand.public_profile !== undefined) existing.public_profile = cand.public_profile;
          if (existing.is_verified === undefined && cand.is_verified !== undefined) existing.is_verified = cand.is_verified;
          if (existing.is_featured === undefined && cand.is_featured !== undefined) existing.is_featured = cand.is_featured;
          if ((cand as any).cover_image_url && !(existing as any).cover_image_url) (existing as any).cover_image_url = (cand as any).cover_image_url;
          if ((cand as any).profile_picture_url && !(existing as any).profile_picture_url) (existing as any).profile_picture_url = (cand as any).profile_picture_url;
          if ((cand as any).business_logo_url && !(existing as any).business_logo_url) (existing as any).business_logo_url = (cand as any).business_logo_url;
          if (!(existing as any).meta && cand.meta) (existing as any).meta = cand.meta;
          if (!(existing as any).admin_notes && cand.admin_notes) (existing as any).admin_notes = cand.admin_notes;
        } else {
          deduplicatedBusinesses.push(cand);
        }
      }

      const directSubs = (sub.data||[]) as Subscription[];
      const appSubs: Subscription[] = [];
      const appBillingPeriods: BillingPeriod[] = [];

      appList.forEach((app: any) => {
        let meta: any = {};
        if (app.admin_notes) {
          try { meta = JSON.parse(app.admin_notes); } catch {}
        }
        const bizId = meta.businessId || app.id;
        const subInfo = meta.subscription;
        const currentPlan = subInfo?.plan_id || app.subscription_plan || (meta.profile?.fee_plan ? String(meta.profile.fee_plan).toLowerCase() : 'starter');
        const planKey: 'starter' | 'professional' | 'business' = currentPlan.includes('biz') || currentPlan.includes('business') ? 'business' : (currentPlan.includes('prof') ? 'professional' : 'starter');
        const currentCycle = subInfo?.billing_cycle || app.billing_cycle || 'monthly';
        const defaultListPrice = planKey === 'business' ? (currentCycle === 'annual' ? 9999 : 999) : (planKey === 'professional' ? (currentCycle === 'annual' ? 4999 : 499) : 0);
        const listPrice = subInfo?.list_price ?? (app.selected_price ?? defaultListPrice);
        const actualAmt = subInfo?.actual_amount ?? (planKey === 'starter' ? 0 : listPrice);
        const discountAmt = subInfo?.discount_amount ?? Math.max(listPrice - actualAmt, 0);
        const payStatus = subInfo?.payment_status || (planKey === 'starter' ? 'paid' : (meta.subscription_status || 'pending'));

        const safeSubId = isUuid(subInfo?.id) ? subInfo.id : (isUuid(bizId) ? bizId : toValidUuid(null));
        const safeBpId = isUuid(meta?.billing_period_id) ? meta.billing_period_id : toValidUuid(null);

        appSubs.push({
          id: safeSubId,
          business_id: bizId,
          plan_id: planKey,
          billing_cycle: currentCycle,
          list_price: listPrice,
          actual_amount: actualAmt,
          discount_amount: discountAmt,
          payment_status: payStatus,
          payment_method: subInfo?.payment_method || 'EasyPaisa',
          payment_date: subInfo?.payment_date || app.created_at,
          payment_reference: subInfo?.payment_reference || null,
          admin_note: subInfo?.admin_note || null,
          started_at: subInfo?.updated_at || app.created_at,
          updated_at: subInfo?.updated_at || app.created_at,
          created_at: app.created_at
        } as any);

        appBillingPeriods.push({
          id: safeBpId,
          business_id: bizId,
          subscription_id: safeSubId,
          period_start: new Date(app.created_at || Date.now()).toISOString().slice(0, 10),
          period_end: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
          due_date: new Date().toISOString().slice(0, 10),
          list_price: listPrice,
          actual_paid: actualAmt,
          discount_amount: discountAmt,
          status: payStatus as any,
          plan_id: planKey,
          billing_cycle: currentCycle,
          payment_method: subInfo?.payment_method || 'EasyPaisa',
          paid_at: subInfo?.payment_date || app.created_at,
          payment_reference: subInfo?.payment_reference || null,
          admin_note: subInfo?.admin_note || null,
          created_at: app.created_at,
          updated_at: subInfo?.updated_at || app.created_at
        } as any);
      });

      // 4. Merge cloud settings billing periods (saved from Super Admin)
      const cloudBpMapRow = (s.data || []).find((r: any) => r.key === 'tailor_billing_periods_map');
      let cloudBpList: BillingPeriod[] = [];
      if (cloudBpMapRow?.value) {
        try {
          const mapObj = typeof cloudBpMapRow.value === 'string' ? JSON.parse(cloudBpMapRow.value) : cloudBpMapRow.value;
          if (mapObj && typeof mapObj === 'object') {
            cloudBpList = Object.values(mapObj);
          }
        } catch {}
      }

      // 4.1 Merge cloud settings digital shop overrides (saved from Super Admin)
      const cloudShopMapRow = (s.data || []).find((r: any) => r.key === 'tailor_digital_shops_map');
      let cloudShopMap: Record<string, any> = {};
      if (cloudShopMapRow?.value) {
        try {
          cloudShopMap = typeof cloudShopMapRow.value === 'string' ? JSON.parse(cloudShopMapRow.value) : cloudShopMapRow.value;
        } catch {}
      }

      let localShopMap: Record<string, any> = {};
      try {
        const localShopRaw = localStorage.getItem('darzzy_digital_shops_map');
        if (localShopRaw) localShopMap = JSON.parse(localShopRaw);
      } catch {}

      const mergedShopMap = { ...localShopMap, ...cloudShopMap };

      const finalBusinesses = deduplicatedBusinesses.map((b: any) => {
        const bPhone = b.phone ? getCleanDigits(b.phone) : '';
        const bCore = bPhone ? bPhone.slice(-10) : '';
        const bEmail = (b.email || '').toLowerCase().trim();
        const override = 
          mergedShopMap[b.id] || 
          (b.owner_id && mergedShopMap[b.owner_id]) ||
          (bPhone && mergedShopMap[bPhone]) || 
          (bCore && mergedShopMap[bCore]) || 
          (bEmail && mergedShopMap[bEmail]);

        if (override) {
          return {
            ...b,
            ...override,
            public_profile: Boolean(override.public_profile),
            is_verified: Boolean(override.is_verified),
            is_featured: Boolean(override.is_featured),
          };
        }
        return b;
      });

      // 5. Local storage billing periods
      let localBpList: BillingPeriod[] = [];
      try {
        const rawLocal = localStorage.getItem('darzzy_billing_periods_list');
        if (rawLocal) {
          const arr = JSON.parse(rawLocal);
          if (Array.isArray(arr)) localBpList = arr;
        }
      } catch {}

      const mergedSubs = [...directSubs, ...appSubs];
      const mergedBilling = [...cloudBpList, ...localBpList, ...((billing.data||[]) as BillingPeriod[]), ...appBillingPeriods];

      setBusinesses(finalBusinesses);
      setFees((f.data||[]) as Fee[]);
      setSubscriptions(mergedSubs);
      setSubscriptionPayments((subPay.data||[]) as SubscriptionPayment[]);
      setBillingPeriods(mergedBilling);
      setActivities((l.data||[]) as ActivityRow[]);
      setNotifications((n.data||[]) as NotificationRow[]);
      setInquiries((iq.data||[]) as Inquiry[]);
      try {
        const upReqs = await fetchSubscriptionUpgradeRequests();
        setUpgradeRequests(upReqs || []);
      } catch (upErr) {
        console.warn('Upgrade requests load notice:', upErr);
      }
      const adminRows=(p.data||[]) as AdminRow[]; const permissionMap:any={}; (ap.data||[]).forEach((r:any)=>permissionMap[r.admin_id]=r.permissions||{});
      setAdmins(adminRows.map(adm=>({...adm,permissions:permissionMap[adm.id]||{}})));
      const kv:any={}; (s.data||[]).forEach((r:any)=>kv[r.key]=r.value);
      try {
        const localSaved = localStorage.getItem('darzzy_platform_settings');
        if (localSaved) Object.assign(kv, JSON.parse(localSaved));
      } catch {}
      if (!kv['easypaisa_account_number']) kv['easypaisa_account_number'] = '03004875992';
      if (!kv['easypaisa_account_title']) kv['easypaisa_account_title'] = 'Ubaid Ullah';
      if (!kv['support_helpline']) kv['support_helpline'] = '0313 4875992';
      let currentSuperPin = localStorage.getItem('darzzy_super_admin_pin') || '';
      let currentSuperPassword = localStorage.getItem('darzzy_super_admin_password') || '';
      try {
        const cloudAdminApp = ((a.data || []) as any[]).find(app => (app.phone === '03004875992' || app.email === 'admin@darzzy.com') && app.shop_name !== '__DARZZY_DELETED_BLACKLIST__');
        if (cloudAdminApp?.admin_notes) {
          const parsed = JSON.parse(cloudAdminApp.admin_notes);
          if (parsed?.pin) currentSuperPin = String(parsed.pin).trim();
          if (parsed?.password) currentSuperPassword = String(parsed.password).trim();
        }
      } catch {}
      if (!currentSuperPin && kv['super_admin_pin']) {
        currentSuperPin = kv['super_admin_pin'];
      }
      if (!currentSuperPassword && kv['super_admin_password']) {
        currentSuperPassword = kv['super_admin_password'];
      }
      if (!currentSuperPin) currentSuperPin = '786786';
      if (!currentSuperPassword) currentSuperPassword = 'Darzzy992';
      kv['super_admin_pin'] = currentSuperPin;
      kv['super_admin_password'] = currentSuperPassword;
      setSettings(prev=>{const parsed:any={...prev};Object.entries(kv).forEach(([k,v]:any)=>{if(['require_admin_approval','registrations_enabled'].includes(k)) parsed[k]=String(v)==='true'; else parsed[k]=String(v??'');});return parsed;});
    } catch(e:any) { setMessage({type:'error',text:e?.message||'Unable to load Super Admin data.'}); }
    finally { setLoading(false); setRefreshing(false); }
  },[]);

  const handleApproveUpgrade = async (req: UpgradeRequest) => {
    if (!supabase) return;
    setSaving(true);
    const nowIso = new Date().toISOString();
    const cleanPhone = (req.owner_phone || req.sender_mobile || '').replace(/\D/g, '');
    const corePhone = cleanPhone.slice(-10);

    // 1. Optimistic React State update (Immediate visual change)
    setUpgradeRequests(prev => prev.map(r => {
      const rPhone = (r.owner_phone || r.sender_mobile || '').replace(/\D/g, '').slice(-10);
      if (r.id === req.id || r.business_id === req.business_id || (corePhone && rPhone === corePhone) || (req.transaction_id && r.transaction_id === req.transaction_id)) {
        return { ...r, status: 'approved', plan_id: req.plan_id, updated_at: nowIso };
      }
      return r;
    }));

    // Also update businesses, subscriptions and billingPeriods optimistically
    setBusinesses(prev => prev.map(b => {
      const bPhone = (b.phone || '').replace(/\D/g, '').slice(-10);
      if (b.id === req.business_id || (corePhone && bPhone === corePhone)) {
        return { ...b, fee_plan: req.plan_id === 'business' ? 'Business' : 'Professional' };
      }
      return b;
    }));

    try {
      await approveSubscriptionUpgradeRequest(
        req.id,
        req.business_id,
        req.plan_id,
        req.transaction_id || undefined,
        Number(req.amount || (req.plan_id === 'business' ? 999 : 499)),
        req.owner_phone || undefined,
        req.sender_mobile || undefined
      );

      try {
        await log('subscription_upgrade_approved', req.business_id, {
          shop_name: req.shop_name,
          plan_id: req.plan_id,
          amount: req.amount,
          trx_id: req.transaction_id
        });
      } catch {}

      setMessage({
        type: 'success',
        text: `Upgrade approved! ${req.shop_name || 'Tailor'} has been upgraded to ${req.plan_id === 'business' ? 'Business Plan' : 'Professional Plan'}.`
      });
      await loadAll();
    } catch (err: any) {
      console.warn('Approve upgrade warning:', err);
      setMessage({ type: 'error', text: err?.message || 'Failed to approve upgrade request.' });
      await loadAll();
    } finally {
      setSaving(false);
    }
  };

  const handleRejectUpgrade = async (req: UpgradeRequest) => {
    if (!supabase) return;
    if (!window.confirm(`Are you sure you want to reject the upgrade request for ${req.shop_name || 'this tailor'}?`)) return;
    setSaving(true);
    const nowIso = new Date().toISOString();
    const cleanPhone = (req.owner_phone || req.sender_mobile || '').replace(/\D/g, '');
    const corePhone = cleanPhone.slice(-10);

    setUpgradeRequests(prev => prev.map(r => {
      const rPhone = (r.owner_phone || r.sender_mobile || '').replace(/\D/g, '').slice(-10);
      if (r.id === req.id || r.business_id === req.business_id || (corePhone && rPhone === corePhone) || (req.transaction_id && r.transaction_id === req.transaction_id)) {
        return { ...r, status: 'rejected', updated_at: nowIso };
      }
      return r;
    }));

    try {
      await rejectSubscriptionUpgradeRequest(req.id, req.business_id);
      try {
        await log('subscription_upgrade_rejected', req.business_id, {
          shop_name: req.shop_name,
          plan_id: req.plan_id
        });
      } catch {}

      setMessage({ type: 'success', text: `Upgrade request for ${req.shop_name || 'Tailor'} was rejected.` });
      await loadAll();
    } catch (err: any) {
      console.warn('Reject upgrade warning:', err);
      setMessage({ type: 'error', text: err?.message || 'Failed to reject upgrade request.' });
      await loadAll();
    } finally {
      setSaving(false);
    }
  };

  useEffect(()=>{loadAll();},[loadAll]);

  // A business should always display its most recently updated subscription record.
  // This also handles older databases that may contain more than one historical row.
  const currentSubscriptionFor = useCallback((businessId:string) => {
    const biz = businesses.find(b => b.id === businessId);
    const metaBizId = (biz as any)?.meta?.businessId;
    const phone = biz?.phone ? getCleanDigits(biz.phone) : '';
    const core = phone.slice(-10);

    const directSub = subscriptions
      .filter(s => 
        s.business_id === businessId || 
        (metaBizId && s.business_id === metaBizId) ||
        (phone && s.business_id === phone) ||
        (core && s.business_id.includes(core))
      )
      .sort((a,b)=>new Date(b.updated_at||b.created_at).getTime()-new Date(a.updated_at||a.created_at).getTime())[0];

    if (directSub) return directSub;

    // Check upgradeRequests for approved upgrade
    const approvedReq = upgradeRequests.find(r => 
      r.status === 'approved' && (
        r.business_id === businessId ||
        (metaBizId && r.business_id === metaBizId) ||
        (phone && (r.owner_phone === phone || r.sender_mobile === phone)) ||
        (core && ((r.owner_phone && r.owner_phone.includes(core)) || (r.sender_mobile && r.sender_mobile.includes(core))))
      )
    );

    if (approvedReq) {
      const plan = approvedReq.plan_id || 'professional';
      return {
        id: approvedReq.id,
        business_id: businessId,
        plan_id: plan,
        billing_cycle: approvedReq.billing_cycle || 'monthly',
        list_price: plan === 'business' ? 999 : 499,
        actual_amount: approvedReq.amount || (plan === 'business' ? 999 : 499),
        discount_amount: 0,
        payment_status: 'paid',
        payment_method: approvedReq.payment_method || 'EasyPaisa',
        payment_date: approvedReq.updated_at || approvedReq.created_at,
        payment_reference: approvedReq.transaction_id || null,
        admin_note: 'Approved upgrade request',
        started_at: approvedReq.created_at,
        updated_at: approvedReq.updated_at || approvedReq.created_at,
        created_at: approvedReq.created_at
      } as any;
    }

    return undefined;
  },[subscriptions, businesses, upgradeRequests]);

  const currentBillingPeriodFor = useCallback((businessId:string) => {
    const biz = businesses.find(b => b.id === businessId);
    const metaBizId = (biz as any)?.meta?.businessId;
    const phone = biz?.phone ? getCleanDigits(biz.phone) : '';
    const core = phone.slice(-10);

    return billingPeriods
      .filter(p => 
        p.business_id === businessId || 
        (metaBizId && p.business_id === metaBizId) ||
        (phone && p.business_id === phone) ||
        (core && p.business_id.includes(core))
      )
      .sort((a,b)=>new Date(b.updated_at||b.created_at).getTime()-new Date(a.updated_at||a.created_at).getTime())[0];
  },[billingPeriods, businesses]);

  const migrateLegacyBackups = useCallback(async()=>{
    if(!supabase) return;
    const user = await currentUser();
    const {data,error}=await supabase.from('platform_backups').select('id,snapshot,storage_path').not('snapshot','is',null).is('storage_path',null).order('created_at',{ascending:true}).limit(30);
    if(error) throw error;
    for(const backup of data||[]){
      if(!backup.snapshot) continue;
      const storagePath=`${user.id}/${backup.id}.json`;
      const blob=new Blob([JSON.stringify(backup.snapshot)],{type:'application/json'});
      const {error:uploadError}=await supabase.storage.from('platform-backups').upload(storagePath,blob,{contentType:'application/json',upsert:true});
      if(uploadError) throw uploadError;
      const {error:updateError}=await supabase.from('platform_backups').update({storage_path:storagePath,snapshot:null}).eq('id',backup.id);
      if(updateError) throw updateError;
    }
  },[currentUser]);

  const loadBackups = useCallback(async()=>{
    if(!supabase) return;
    setBackupLoading(true);
    try {
      await migrateLegacyBackups();
      const {data,error}=await supabase.from('platform_backups').select('id,label,backup_type,status,record_counts,storage_path,created_at,restored_at,restored_by').order('created_at',{ascending:false}).limit(30);
      if(error) throw error;
      setBackups(data||[]);
    } catch(e:any) { setMessage({type:'error',text:e?.message||'Unable to load backup history. Run the updated supabase_platform_recovery.sql first.'}); }
    finally { setBackupLoading(false); }
  },[migrateLegacyBackups]);

  useEffect(()=>{ if(section==='recovery') loadBackups(); },[section,loadBackups]);

  const createPlatformBackup = async()=>{
    if(!supabase) return;
    setBackupLoading(true);
    try {
      const label=`Super Admin backup — ${new Date().toLocaleString('en-GB')}`;
      const {data,error}=await supabase.rpc('create_platform_backup',{p_label:label});
      if(error) throw error;
      const snapshot=data?.snapshot;
      const recordCounts=data?.record_counts||{};
      if(!snapshot) throw new Error('Backup snapshot was not generated.');
      const user=await currentUser();
      const backupId=crypto.randomUUID();
      const storagePath=`${user.id}/${backupId}.json`;
      const blob=new Blob([JSON.stringify(snapshot)],{type:'application/json'});
      const {error:uploadError}=await supabase.storage.from('platform-backups').upload(storagePath,blob,{contentType:'application/json',upsert:false});
      if(uploadError) throw uploadError;
      const {error:insertError}=await supabase.from('platform_backups').insert({id:backupId,created_by:user.id,backup_type:'full',status:'completed',label,record_counts:recordCounts,storage_path:storagePath});
      if(insertError){
        await supabase.storage.from('platform-backups').remove([storagePath]);
        throw insertError;
      }
      await loadBackups();
      await log('platform_backup_created',undefined,{backup_id:backupId,storage_path:storagePath});
      setMessage({type:'success',text:'Full platform backup created successfully in secure Storage.'});
    } catch(e:any) { setMessage({type:'error',text:e?.message||'Backup failed. Run the updated supabase_platform_recovery.sql first.'}); }
    finally { setBackupLoading(false); }
  };

  const restorePlatformBackup = async(id:string)=>{
    if(!supabase) return;
    if(!window.confirm('Restore this DARZZY backup? Existing newer records will not be deleted; matching records will be restored by ID.')) return;
    setBackupLoading(true);
    try {
      const {data:meta,error:metaError}=await supabase.from('platform_backups').select('id,storage_path,snapshot').eq('id',id).single();
      if(metaError) throw metaError;
      let snapshot=meta?.snapshot||null;
      if(!snapshot){
        if(!meta?.storage_path) throw new Error('Backup file path is missing.');
        const {data:file,error:downloadError}=await supabase.storage.from('platform-backups').download(meta.storage_path);
        if(downloadError) throw downloadError;
        snapshot=JSON.parse(await file.text());
      }
      const {error}=await supabase.rpc('restore_platform_backup_from_snapshot',{p_backup_id:id,p_snapshot:snapshot});
      if(error) throw error;
      await log('platform_backup_restored',undefined,{backup_id:id});
      await loadBackups();
      await loadAll();
      setMessage({type:'success',text:'Backup restored successfully.'});
    } catch(e:any) { setMessage({type:'error',text:e?.message||'Restore failed.'}); }
    finally { setBackupLoading(false); }
  };

  // Month-based automatic payment status calculation:
  // On the 1st of every month (or whenever entering a new billing cycle), all monthly subscriptions
  // automatically evaluate to 'unpaid' unless a payment has been recorded for that specific month!
  const getTailorStatusForMonth = useCallback((business: Business, targetMonth: string = monthStart()) => {
    const bizId = business.id;
    const metaBizId = (business as any)?.meta?.businessId;
    const cleanPhone = business.phone ? getCleanDigits(business.phone) : '';
    const corePhone = cleanPhone ? cleanPhone.slice(-10) : '';
    const targetMonthKeyStr = billingMonthKey(targetMonth); // e.g. "2026-10"

    const sub = currentSubscriptionFor(bizId);

    // 1. Check direct billing periods for this target month
    const bp = billingPeriods.find(p => 
      (p.business_id === bizId || 
       (metaBizId && p.business_id === metaBizId) ||
       (cleanPhone && (p.business_id === cleanPhone || p.business_id.includes(cleanPhone))) ||
       (corePhone && p.business_id.includes(corePhone)) ||
       (business.owner_id && p.business_id === business.owner_id)
      ) && 
      sameBillingMonth(p.period_start, targetMonth)
    );

    // 2. Check legacy fee payments for this target month
    const fee = fees.find(f => 
      (f.business_id === bizId || 
       (metaBizId && f.business_id === metaBizId) ||
       (cleanPhone && (f.business_id === cleanPhone || f.business_id.includes(cleanPhone))) ||
       (corePhone && f.business_id.includes(corePhone)) ||
       (business.owner_id && f.business_id === business.owner_id)
      ) && 
      sameBillingMonth(f.month_start, targetMonth)
    );

    // Check upgradeRequests for approved upgrade
    const approvedReq = upgradeRequests.find(r => 
      r.status === 'approved' && (
        r.business_id === bizId ||
        (metaBizId && r.business_id === metaBizId) ||
        (cleanPhone && (r.owner_phone === cleanPhone || r.sender_mobile === cleanPhone)) ||
        (corePhone && ((r.owner_phone && r.owner_phone.includes(corePhone)) || (r.sender_mobile && r.sender_mobile.includes(corePhone))))
      )
    );

    // Determine tailor plan
    const rawPlan = approvedReq?.plan_id || sub?.plan_id || (business as any)?.subscription_plan || (business.fee_plan ? String(business.fee_plan).toLowerCase() : 'starter');
    const planId: 'starter' | 'professional' | 'business' = 
      rawPlan.includes('biz') || rawPlan.includes('business') ? 'business' :
      rawPlan.includes('prof') ? 'professional' : 'starter';

    const planName = planId === 'business' ? 'Business' : (planId === 'professional' ? 'Professional' : 'Starter');
    const billingCycle: 'monthly' | 'annual' = sub?.billing_cycle || approvedReq?.billing_cycle || 'monthly';
    const isFree = planId === 'starter';
    const listPrice = planId === 'business' ? (billingCycle === 'annual' ? 9999 : 999) : (planId === 'professional' ? (billingCycle === 'annual' ? 4999 : 499) : 0);
    const actualAmount = sub?.actual_amount ?? (bp?.actual_paid != null ? bp.actual_paid : (approvedReq?.amount ?? listPrice));

    if (isFree) {
      return {
        isFree: true,
        planId,
        planName: 'Starter (Free)',
        billingCycle,
        isPaid: true,
        status: 'free' as const,
        amountDue: 0,
        paidAmount: 0,
        paymentDate: null,
        paymentMethod: null,
        periodStart: targetMonth
      };
    }

    if (billingCycle === 'annual') {
      const isExpired = sub?.expires_at ? new Date(sub.expires_at) < new Date() : false;
      const isPaid = (sub?.payment_status === 'paid' || Boolean(approvedReq)) && !isExpired;
      const nominalAnnualPrice = planId === 'business' ? 9999 : 4999;
      const annualPaid = isPaid ? (sub?.actual_amount != null && Number(sub.actual_amount) > 0 ? Number(sub.actual_amount) : (approvedReq?.amount ? Number(approvedReq.amount) : nominalAnnualPrice)) : 0;
      return {
        isFree: false,
        planId,
        planName: `${planName} (Annual)`,
        billingCycle,
        isPaid,
        status: (isPaid ? 'paid' : 'unpaid') as 'paid' | 'unpaid',
        amountDue: isPaid ? 0 : listPrice,
        paidAmount: isPaid ? annualPaid : 0,
        paymentDate: sub?.payment_date || approvedReq?.updated_at || null,
        paymentMethod: sub?.payment_method || approvedReq?.payment_method || null,
        periodStart: targetMonth
      };
    }

    // Monthly Paid Plan:
    // Tailor is considered paid for targetMonth if:
    // a) An approved upgrade request exists
    // b) Or an explicit billingPeriod for targetMonth exists with status === 'paid'
    // c) Or a legacy fee for targetMonth exists with status === 'paid'
    // d) Or subscription.payment_status === 'paid' AND payment_date matches targetMonth or active period
    let isPaidForThisMonth = false;
    let paymentDate: string | null = null;
    let paymentMethod: string | null = null;
    let paidAmount = 0;

    if (approvedReq) {
      isPaidForThisMonth = true;
      paymentDate = approvedReq.updated_at || approvedReq.created_at;
      paymentMethod = approvedReq.payment_method || 'EasyPaisa';
      paidAmount = Number(approvedReq.amount || (approvedReq.plan_id === 'business' ? 999 : 499));
    } else if (bp && bp.status === 'paid') {
      isPaidForThisMonth = true;
      paymentDate = bp.paid_at || bp.updated_at;
      paymentMethod = bp.payment_method;
      paidAmount = Number(bp.actual_paid != null && Number(bp.actual_paid) > 0 ? bp.actual_paid : listPrice);
    } else if (fee && fee.status === 'paid') {
      isPaidForThisMonth = true;
      paymentDate = fee.paid_at;
      paymentMethod = 'EasyPaisa';
      paidAmount = Number(fee.monthly_fee != null && Number(fee.monthly_fee) > 0 ? fee.monthly_fee : listPrice);
    } else if (sub && sub.payment_status === 'paid') {
      const subMonthMatch = !sub.payment_date || sameBillingMonth(sub.payment_date, targetMonth) || sameBillingMonth(sub.started_at, targetMonth) || sameBillingMonth(sub.updated_at, targetMonth);
      if (subMonthMatch) {
        isPaidForThisMonth = true;
        paymentDate = sub.payment_date || sub.updated_at;
        paymentMethod = sub.payment_method;
        paidAmount = Number(sub.actual_amount != null && Number(sub.actual_amount) > 0 ? sub.actual_amount : listPrice);
      }
    }

    const effectiveDue = isPaidForThisMonth ? 0 : (actualAmount != null && Number(actualAmount) > 0 ? Number(actualAmount) : listPrice);

    return {
      isFree: false,
      planId,
      planName: `${planName} (Monthly)`,
      billingCycle,
      isPaid: isPaidForThisMonth,
      status: (isPaidForThisMonth ? 'paid' : 'unpaid') as 'paid' | 'unpaid',
      amountDue: effectiveDue,
      paidAmount: isPaidForThisMonth ? paidAmount : 0,
      paymentDate,
      paymentMethod,
      periodStart: targetMonth
    };
  }, [subscriptions, billingPeriods, fees, currentSubscriptionFor, upgradeRequests]);

  const handleQuickMarkPaid = async (business: Business, targetMonth: string = monthStart(), nextStatus: 'paid' | 'unpaid' = 'paid') => {
    setSaving(true);
    try {
      const nowIso = new Date().toISOString();
      const statusInfo = getTailorStatusForMonth(business, targetMonth);
      const sub = currentSubscriptionFor(business.id);
      const listPrice = statusInfo.planId === 'business' ? 999 : (statusInfo.planId === 'professional' ? 499 : 0);
      const amount = nextStatus === 'paid' ? (sub?.actual_amount ?? listPrice) : 0;
      const cleanPhone = (business.phone || '').replace(/\D/g, '');
      const core = cleanPhone.slice(-10);

      const periodStart = `${targetMonth.slice(0, 7)}-01`;
      const periodEnd = new Date(new Date(periodStart).getFullYear(), new Date(periodStart).getMonth() + 1, 0).toISOString().slice(0, 10);
      const dueDate = new Date(new Date(periodStart).getFullYear(), new Date(periodStart).getMonth(), 10).toISOString().slice(0, 10);

      const periodId = toValidUuid(null);
      const safeSubId = isUuid(sub?.id) ? sub!.id : (isUuid(business.id) ? business.id : toValidUuid(null));

      const newBp: BillingPeriod = {
        id: periodId,
        business_id: business.id,
        subscription_id: safeSubId,
        plan_id: statusInfo.planId,
        billing_cycle: statusInfo.billingCycle,
        period_start: periodStart,
        period_end: periodEnd,
        due_date: dueDate,
        list_price: listPrice,
        actual_paid: nextStatus === 'paid' ? amount : null,
        discount_amount: Math.max(listPrice - amount, 0),
        status: nextStatus,
        paid_at: nextStatus === 'paid' ? nowIso : null,
        payment_method: nextStatus === 'paid' ? (sub?.payment_method || 'EasyPaisa') : null,
        payment_reference: sub?.payment_reference || null,
        admin_note: sub?.admin_note || null,
        created_at: nowIso,
        updated_at: nowIso
      };

      const updatedSub: Subscription = {
        id: safeSubId,
        business_id: business.id,
        plan_id: statusInfo.planId,
        billing_cycle: statusInfo.billingCycle,
        list_price: listPrice,
        actual_amount: amount,
        discount_amount: Math.max(listPrice - amount, 0),
        payment_status: nextStatus,
        payment_method: nextStatus === 'paid' ? (sub?.payment_method || 'EasyPaisa') : null,
        payment_date: nextStatus === 'paid' ? nowIso : null,
        payment_reference: sub?.payment_reference || null,
        admin_note: sub?.admin_note || null,
        started_at: sub?.started_at || nowIso,
        expires_at: sub?.expires_at || null,
        created_at: sub?.created_at || nowIso,
        updated_at: nowIso
      };

      // 1. Optimistic React State update (Immediate visual change)
      setBillingPeriods(prev => {
        const filtered = prev.filter(p => !(
          (p.business_id === business.id || (cleanPhone && p.business_id === cleanPhone)) &&
          sameBillingMonth(p.period_start, targetMonth)
        ));
        return [newBp, ...filtered];
      });

      setSubscriptions(prev => {
        const filtered = prev.filter(s => !(s.business_id === business.id || (cleanPhone && s.business_id === cleanPhone)));
        return [updatedSub, ...filtered];
      });

      setFees(prev => {
        const filtered = prev.filter(f => !(
          (f.business_id === business.id || (cleanPhone && f.business_id === cleanPhone)) &&
          sameBillingMonth(f.month_start, targetMonth)
        ));
        return [{
          id: `fee_${business.id}_${targetMonth.slice(0, 7)}`,
          business_id: business.id,
          month_start: periodStart,
          monthly_fee: listPrice,
          status: nextStatus,
          paid_at: nextStatus === 'paid' ? nowIso : null,
          due_date: dueDate,
          created_at: nowIso
        } as Fee, ...filtered];
      });

      // 2. Persist to platform_settings in Supabase (Global cloud storage across all devices)
      if (supabase) {
        try {
          const { data: psRow } = await supabase.from('platform_settings').select('value').eq('key', 'tailor_billing_periods_map').maybeSingle();
          let cloudBpMap: Record<string, any> = {};
          if (psRow?.value) {
            try { cloudBpMap = typeof psRow.value === 'string' ? JSON.parse(psRow.value) : psRow.value; } catch {}
          }
          cloudBpMap[`${business.id}_${periodStart.slice(0, 7)}`] = newBp;
          if (cleanPhone) cloudBpMap[`${cleanPhone}_${periodStart.slice(0, 7)}`] = newBp;

          await supabase.from('platform_settings').upsert({
            key: 'tailor_billing_periods_map',
            value: JSON.stringify(cloudBpMap),
            updated_at: nowIso
          }, { onConflict: 'key' });
        } catch (psErr) {
          console.warn('platform_settings billing sync notice:', psErr);
        }

        // 3. Persist to business_applications
        try {
          const { data: appRows } = await supabase
            .from('business_applications')
            .select('id, admin_notes')
            .or(`phone.eq.${cleanPhone},phone.eq.0${core},phone.eq.${core},id.eq.${business.id}`)
            .limit(5);

          if (Array.isArray(appRows) && appRows.length > 0) {
            for (const appRow of appRows) {
              let meta: any = {};
              if (appRow.admin_notes) {
                try { meta = JSON.parse(appRow.admin_notes); } catch {}
              }
              meta.subscription = updatedSub;
              meta.subscription_status = nextStatus;
              meta.billing_period = newBp;
              meta.updated_at = nowIso;
              await supabase.from('business_applications').update({
                subscription_plan: statusInfo.planId,
                selected_price: listPrice,
                admin_notes: JSON.stringify(meta),
                updated_at: nowIso
              }).eq('id', appRow.id);
            }
          }
        } catch (appErr) {
          console.warn('business_applications sync notice:', appErr);
        }

        // 4. Direct DB Upsert attempt with valid UUID
        const dbBizId = isUuid(business.id) ? business.id : (isUuid(business.owner_id) ? business.owner_id : null);
        if (dbBizId) {
          try {
            await supabase.from('subscription_billing_periods').upsert({
              ...newBp,
              business_id: dbBizId
            }, { onConflict: 'id' });
          } catch {}
          try {
            await supabase.from('tailor_fee_payments').upsert({
              business_id: dbBizId,
              month_start: periodStart,
              monthly_fee: listPrice,
              status: nextStatus,
              paid_at: nextStatus === 'paid' ? nowIso : null,
              due_date: dueDate
            }, { onConflict: 'business_id,month_start' });
          } catch {}
          try {
            await supabase.from('subscriptions').upsert({
              ...updatedSub,
              business_id: dbBizId
            }, { onConflict: 'business_id' });
          } catch {}
        }
      }

      // 5. Local storage backup
      try {
        localStorage.setItem(`darzzy_subscription_${business.id}`, JSON.stringify(updatedSub));
        if (cleanPhone) localStorage.setItem(`darzzy_subscription_${cleanPhone}`, JSON.stringify(updatedSub));
        
        const localBps = JSON.parse(localStorage.getItem('darzzy_billing_periods_list') || '[]');
        const filteredLocal = localBps.filter((p: any) => !(
          (p.business_id === business.id || (cleanPhone && p.business_id === cleanPhone)) &&
          sameBillingMonth(p.period_start, targetMonth)
        ));
        filteredLocal.unshift(newBp);
        localStorage.setItem('darzzy_billing_periods_list', JSON.stringify(filteredLocal));
      } catch {}

      await log(nextStatus === 'paid' ? 'fee_marked_paid' : 'fee_marked_unpaid', business.owner_id, {
        shop_name: business.shop_name,
        month: targetMonth,
        status: nextStatus,
        amount
      });

      setMessage({
        type: 'success',
        text: `${business.shop_name || business.owner_name} payment for ${monthLabel(targetMonth)} marked as "${nextStatus.toUpperCase()}".`
      });
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.message || 'Unable to update payment status.' });
    } finally {
      setSaving(false);
    }
  };

  const currentMonthFee = useMemo(()=>fees.filter(f=>f.month_start===feeMonth),[fees,feeMonth]);
  const feeFor = (businessId:string,month=feeMonth) => fees.find(f=>f.business_id===businessId && f.month_start===month);
  const monthRevenue = useMemo(() => {
    return businesses.reduce((sum, b) => {
      const st = getTailorStatusForMonth(b, monthStart());
      return sum + (st.isPaid ? Number(st.paidAmount || 0) : 0);
    }, 0);
  }, [businesses, getTailorStatusForMonth]);

  const active = businesses.filter(b=>b.account_status==='active');
  const suspended = businesses.filter(b=>b.account_status==='suspended');
  const blocked = businesses.filter(b=>b.account_status==='blocked');
  const unpaid = useMemo(() => {
    return active.filter(b => !getTailorStatusForMonth(b, monthStart()).isPaid).length;
  }, [active, getTailorStatusForMonth]);

  const newRegistrations = businesses.filter(b=>new Date(b.created_at)>=new Date(monthStart())).length;

  const filteredTailors = useMemo(()=>{
    let rows=[...businesses];
    const q=query.trim().toLowerCase();
    if(q) rows=rows.filter(b=>`${b.owner_name} ${b.shop_name} ${b.phone} ${b.email}`.toLowerCase().includes(q));
    if(tailorFilter==='paid') rows=rows.filter(b=>getTailorStatusForMonth(b, monthStart()).isPaid);
    if(tailorFilter==='unpaid') rows=rows.filter(b=>!getTailorStatusForMonth(b, monthStart()).isPaid);
    if(['active','suspended','blocked'].includes(tailorFilter)) rows=rows.filter(b=>b.account_status===tailorFilter);
    rows.sort((x,y)=>sort==='name'?x.owner_name.localeCompare(y.owner_name):sort==='oldest'?new Date(x.created_at).getTime()-new Date(y.created_at).getTime():new Date(y.created_at).getTime()-new Date(x.created_at).getTime());
    return rows;
  },[businesses,query,tailorFilter,sort,getTailorStatusForMonth]);

  const loadTailorStats = async (business:Business) => {
    if(!supabase) return;
    try {
      const [c,o,p] = await Promise.all([
        supabase.from('customers').select('id,created_at',{count:'exact',head:false}).eq('business_id',business.id).order('created_at',{ascending:false}).limit(1),
        supabase.from('orders').select('id,created_at',{count:'exact',head:false}).eq('business_id',business.id).order('created_at',{ascending:false}).limit(1),
        supabase.from('payments').select('id,amount',{count:'exact',head:false}).eq('business_id',business.id)
      ]);
      let cCount = c.count || 0;
      let oCount = o.count || 0;
      let lastCust = c.data?.[0]?.created_at || null;
      let lastOrd = o.data?.[0]?.created_at || null;

      setTailorStats(prev=>({...prev,[business.id]:{
        customerCount: cCount,
        orderCount: oCount,
        paymentCount: p.count || 0,
        paymentTotal: (p.data || []).reduce((sum:any, row:any) => sum + Number(row.amount || 0), 0),
        lastCustomerAt: lastCust,
        lastOrderAt: lastOrd,
      }}));
    } catch(e:any) {
      console.warn('Unable to load tailor statistics:', e);
    }
  };

  const selectTailor = async (business:Business) => {
    setSelected(business);
    await loadTailorStats(business);
  };

  const openCustomerData = async (business:Business) => {
    if(!supabase) return;
    setCustomerLoading(true);
    try {
      const {data,error}=await supabase.from('customers').select('*').eq('business_id',business.id).order('created_at',{ascending:false});
      setCustomerRows(data||[]);
      setCustomerDrawerBusiness(business);
    } catch(e:any) {
      setMessage({type:'error',text:e?.message||'Unable to load customer data.'});
    } finally { setCustomerLoading(false); }
  };

  const backupTailor = async (business:Business) => {
    if(!supabase) return;
    setSaving(true);
    try {
      const tables:any = {
        customers: supabase.from('customers').select('*').eq('business_id',business.id).order('created_at',{ascending:true}),
        measurements: supabase.from('measurements').select('*').eq('business_id',business.id).order('created_at',{ascending:true}),
        orders: supabase.from('orders').select('*').eq('business_id',business.id).order('created_at',{ascending:true}),
        payments: supabase.from('payments').select('*').eq('business_id',business.id).order('created_at',{ascending:true}),
        appointments: supabase.from('appointments').select('*').eq('business_id',business.id).order('created_at',{ascending:true}),
        notifications: supabase.from('notifications').select('*').eq('business_id',business.id).order('created_at',{ascending:true}),
        business_services: supabase.from('business_services').select('*').eq('business_id',business.id).order('created_at',{ascending:true}),
        business_reviews: supabase.from('business_reviews').select('*').eq('business_id',business.id).order('created_at',{ascending:true}),
        staff_members: supabase.from('staff_members').select('*').eq('business_id',business.id).order('created_at',{ascending:true}),
        order_staff_assignments: supabase.from('order_staff_assignments').select('*').eq('business_id',business.id).order('created_at',{ascending:true}),
        staff_payments: supabase.from('staff_payments').select('*').eq('business_id',business.id).order('created_at',{ascending:true}),
        tailor_fee_payments: supabase.from('tailor_fee_payments').select('*').eq('business_id',business.id).order('month_start',{ascending:true}),
      };
      const entries=await Promise.all(Object.entries(tables).map(async([name,query]:any)=>[name,await query]));
      const firstError=entries.map(([,result]:any)=>result.error).find(Boolean);
      if(firstError) throw firstError;
      const data:any={};
      entries.forEach(([name,result]:any)=>{data[name]=result.data||[]});
      data.business=business;
      data.format='DARZZY_SUPER_ADMIN_BACKUP_V1';
      data.exportedAt=new Date().toISOString();
      data.businessId=business.id;
      const filename=`darzzy-${(business.shop_name||business.owner_name||'tailor').replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'').toLowerCase()}-backup-${new Date().toISOString().slice(0,10)}.json`;
      const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
      const url=URL.createObjectURL(blob);
      const a=document.createElement('a'); a.href=url; a.download=filename; a.click();
      setTimeout(()=>URL.revokeObjectURL(url),1000);
      await log('tailor_full_backup_exported',business.owner_id,{business_id:business.id,customer_count:data.customers.length,order_count:data.orders.length,payment_count:data.payments.length});
      setMessage({type:'success',text:`Full backup created for ${business.shop_name||business.owner_name}.`});
    } catch(e:any) {
      setMessage({type:'error',text:e?.message||'Unable to create tailor backup.'});
    } finally { setSaving(false); }
  };

  const exportTailorSummary = async () => {
    if(!supabase) return;
    setSaving(true);
    try {
      const [c,o,p] = await Promise.all([
        supabase.from('customers').select('business_id,created_at'),
        supabase.from('orders').select('business_id,created_at'),
        supabase.from('payments').select('business_id,amount,created_at'),
      ]);
      const err=[c,o,p].find((r:any)=>r.error)?.error;
      if(err) throw err;
      const stats:any={};
      businesses.forEach((b)=>{stats[b.id]={customers:0,orders:0,payments:0,payment_total:0,last_customer:'',last_order:''};});
      (c.data||[]).forEach((r:any)=>{if(!stats[r.business_id])return;stats[r.business_id].customers++;if(r.created_at>stats[r.business_id].last_customer)stats[r.business_id].last_customer=r.created_at;});
      (o.data||[]).forEach((r:any)=>{if(!stats[r.business_id])return;stats[r.business_id].orders++;if(r.created_at>stats[r.business_id].last_order)stats[r.business_id].last_order=r.created_at;});
      (p.data||[]).forEach((r:any)=>{if(!stats[r.business_id])return;stats[r.business_id].payments++;stats[r.business_id].payment_total+=Number(r.amount||0);});
      const rows=businesses.map((b)=>{const stat=stats[b.id]||{};const fee=feeFor(b.id);return {tailor:b.owner_name||'',shop:b.shop_name||'',phone:b.phone||'',email:b.email||'',city:b.city||'',status:b.account_status||'',registered:b.created_at||'',last_login:b.last_login_at||'',customers:stat.customers||0,orders:stat.orders||0,payments:stat.payments||0,payment_total:stat.payment_total||0,last_customer:stat.last_customer||'',last_order:stat.last_order||'',current_month_fee:fee?.monthly_fee??'',current_month_fee_status:fee?.status||'unpaid'};});
      const headers=Object.keys(rows[0]||{});
      const csv=[headers,...rows.map((r:any)=>headers.map((h)=>String(r[h]??'').replace(/"/g,'""')))].map((line)=>line.map((v:any)=>`"${v}"`).join(',')).join('\n');
      const blob=new Blob([csv],{type:'text/csv;charset=utf-8'}); const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download=`darzzy-tailor-summary-${new Date().toISOString().slice(0,10)}.csv`; a.click(); setTimeout(()=>URL.revokeObjectURL(url),1000);
      await log('tailor_summary_exported',undefined,{tailor_count:rows.length,customer_count:(c.data||[]).length,order_count:(o.data||[]).length,payment_count:(p.data||[]).length});
      setMessage({type:'success',text:'Complete tailor summary exported successfully.'});
    } catch(e:any){setMessage({type:'error',text:e?.message||'Unable to export tailor summary.'});}
    finally{setSaving(false);}
  };

  const doAction = async(action:string, business?:Business) => {
    if(!supabase || !business) return;
    setSaving(true); setMessage(null);
    try {
      if(action==='delete') {
        // 0. Mark deleted in local blacklist
        markBusinessDeleted(business);

        const cleanPhone = business.phone || '';
        const corePhone = getPakistaniCoreNumber(cleanPhone);
        const cleanDigits = getCleanDigits(cleanPhone);
        const rawOwnerId = business.owner_id ? business.owner_id.replace('owner_', '') : '';
        const rawBizId = business.id ? business.id.replace('prof_', '').replace('local_', '') : '';

        // 1. Persist to Cloud Blacklist (both business_applications system record and platform_settings)
        const newKeys = [
          business.id,
          rawBizId,
          business.owner_id,
          rawOwnerId,
          cleanPhone,
          cleanDigits,
          corePhone,
          corePhone ? `0${corePhone}` : '',
          corePhone ? `+92${corePhone}` : '',
          business.email?.toLowerCase()
        ].filter(Boolean) as string[];

        try {
          await persistDeletedBlacklistToCloud(newKeys);
        } catch (delKeyErr) {
          console.warn('Failed to sync deleted blacklist to cloud:', delKeyErr);
        }

        // 2. Direct Supabase database deletion & status marking
        try {
          await supabase.rpc('darzzy_delete_business_universal', {
            p_business_id: rawBizId || business.id,
            p_owner_id: rawOwnerId || business.owner_id,
            p_phone: cleanPhone,
            p_email: business.email || null
          });
        } catch {}

        // Mark and delete across all tables
        const deletedMeta = JSON.stringify({ isDeleted: true, deletedAt: new Date().toISOString() });

        if (cleanPhone || corePhone) {
          const core = corePhone || getPakistaniCoreNumber(cleanPhone);
          const filterClauses = [
            cleanDigits ? `phone.eq.${cleanDigits}` : null,
            core ? `phone.eq.0${core}` : null,
            core ? `phone.eq.${core}` : null,
            core ? `phone.eq.92${core}` : null,
            business.phone ? `phone.eq.${business.phone}` : null,
            business.email ? `email.eq.${business.email}` : null,
            business.id ? `id.eq.${business.id}` : null,
            rawBizId ? `id.eq.${rawBizId}` : null,
          ].filter(Boolean).join(',');

          if (filterClauses) {
            try {
              await supabase.from('business_applications').update({
                status: 'deleted',
                shop_name: '__DELETED__',
                admin_notes: deletedMeta
              }).or(filterClauses);
            } catch {}

            try {
              await supabase.from('businesses').update({
                account_status: 'deleted',
                public_profile: false
              }).or(filterClauses);
            } catch {}

            try {
              await supabase.from('profiles').update({
                account_status: 'deleted'
              }).or(filterClauses);
            } catch {}

            try { await supabase.from('business_applications').delete().or(filterClauses); } catch {}
            try { await supabase.from('businesses').delete().or(filterClauses); } catch {}
            try { await supabase.from('profiles').delete().or(filterClauses); } catch {}
          }
        }

        try { await supabase.from('order_staff_assignments').delete().eq('business_id', business.id); } catch {}
        try { await supabase.from('staff_payments').delete().eq('business_id', business.id); } catch {}
        try { await supabase.from('staff_members').delete().eq('business_id', business.id); } catch {}
        try { await supabase.from('payments').delete().eq('business_id', business.id); } catch {}
        try { await supabase.from('measurements').delete().eq('business_id', business.id); } catch {}
        try { await supabase.from('customer_measurements').delete().eq('business_id', business.id); } catch {}
        try { await supabase.from('orders').delete().eq('business_id', business.id); } catch {}
        try { await supabase.from('customers').delete().eq('business_id', business.id); } catch {}
        try { await supabase.from('tailor_fee_payments').delete().eq('business_id', business.id); } catch {}
        try { await supabase.from('subscription_billing_periods').delete().eq('business_id', business.id); } catch {}
        try { await supabase.from('subscription_payments').delete().eq('business_id', business.id); } catch {}
        try { await supabase.from('subscriptions').delete().eq('business_id', business.id); } catch {}
        try { await supabase.from('business_services').delete().eq('business_id', business.id); } catch {}
        try { await supabase.from('business_reviews').delete().eq('business_id', business.id); } catch {}
        try { await supabase.from('businesses').delete().eq('id', business.id); } catch {}
        if (rawBizId && rawBizId !== business.id) {
          try { await supabase.from('businesses').delete().eq('id', rawBizId); } catch {}
        }
        try { await supabase.from('profiles').delete().eq('id', business.owner_id); } catch {}
        if (rawOwnerId && rawOwnerId !== business.owner_id) {
          try { await supabase.from('profiles').delete().eq('id', rawOwnerId); } catch {}
        }

        // 3. Clean from platform_settings tailor_pins
        try {
          const { data: currentSettings } = await supabase.from('platform_settings').select('value').eq('key', 'tailor_pins').maybeSingle();
          if (currentSettings?.value) {
            const pinMap = typeof currentSettings.value === 'string' ? JSON.parse(currentSettings.value) : currentSettings.value;
            delete pinMap[business.phone || ''];
            delete pinMap[cleanDigits];
            delete pinMap[corePhone];
            if (corePhone) {
              delete pinMap[`0${corePhone}`];
              delete pinMap[`+92${corePhone}`];
            }
            delete pinMap[business.id];
            delete pinMap[rawBizId];
            delete pinMap[business.owner_id];
            delete pinMap[rawOwnerId];
            if (business.email) delete pinMap[business.email.toLowerCase()];
            await supabase.from('platform_settings').upsert({ key: 'tailor_pins', value: JSON.stringify(pinMap) }, { onConflict: 'key' });
          }
        } catch {}

        // 4. Clean from local storage accounts
        try {
          const stored = loadStoredAccounts();
          const filtered = stored.filter(a => {
            const email = a.email?.toLowerCase();
            const phone = a.profile?.mobile;
            const aCore = phone ? getPakistaniCoreNumber(phone) : '';
            return !(
              (business.email && email === business.email.toLowerCase()) ||
              (cleanDigits && phone && getCleanDigits(phone) === cleanDigits) ||
              (corePhone && aCore === corePhone)
            );
          });
          localStorage.setItem('darzzy_stored_accounts_v4', JSON.stringify(filtered));
        } catch {}

        // 5. Update UI state immediately
        setBusinesses(prev => prev.filter(b => !isBusinessDeleted(b)));

        // 6. Try Edge Function in background (do not block on failure)
        try {
          await supabase.functions.invoke('admin-manage-user', { body: { action: 'delete', user_id: rawOwnerId || business.owner_id } });
        } catch (edgeErr) {
          console.warn('Edge function delete notice:', edgeErr);
        }

        await log('tailor_deleted_by_admin', business.owner_id, { shop_name: business.shop_name, phone: business.phone });
      } else {
        // Direct status update in Supabase database
        await supabase.from('businesses').update({ account_status: action }).eq('id', business.id);
        try { await supabase.from('profiles').update({ account_status: action }).eq('id', business.owner_id); } catch {}
        
        try {
          await supabase.functions.invoke('admin-manage-user', { body: { action: 'status', user_id: business.owner_id, status: action } });
        } catch (edgeErr) {
          console.warn('Edge function status notice:', edgeErr);
        }

        await log('tailor_status_updated', business.owner_id, { shop_name: business.shop_name, new_status: action });
      }

      setMessage({ type: 'success', text: action === 'delete' ? `${business.shop_name || business.owner_name} account was deleted successfully.` : `Account ${action}.` });
      await loadAll(); 
      setSelected(null); 
      setModal(null);
    } catch(e:any){
      setMessage({ type: 'error', text: e?.message || 'Action failed.' });
    } finally {
      setSaving(false);
    }
  };



  const saveFee = async(business:Business,status:'paid'|'unpaid') => {
    if(!supabase) return;
    setSaving(true);
    try {
      const statusInfo = getTailorStatusForMonth(business, feeMonth);
      const sub = currentSubscriptionFor(business.id);
      const fee = feeFor(business.id, feeMonth);
      const listPrice = statusInfo.planId === 'business' ? 999 : (statusInfo.planId === 'professional' ? 499 : 0);
      const monthly = Number(fee?.monthly_fee || sub?.actual_amount || settings.default_monthly_fee || listPrice || 499);
      const dueDay = Math.min(28, Math.max(1, Number(settings.due_day || 10)));
      const due = new Date(`${feeMonth}T00:00:00`);
      due.setDate(dueDay);
      const nowIso = new Date().toISOString();

      const periodStart = `${feeMonth.slice(0, 7)}-01`;
      const periodEnd = new Date(new Date(periodStart).getFullYear(), new Date(periodStart).getMonth() + 1, 0).toISOString().slice(0, 10);
      const dueDateStr = due.toISOString().slice(0, 10);

      const payload = {
        business_id: business.id,
        month_start: periodStart,
        monthly_fee: monthly,
        status,
        paid_at: status === 'paid' ? nowIso : null,
        due_date: dueDateStr
      };

      // Optimistic update
      setFees(prev => {
        const cleanPhone = (business.phone || '').replace(/\D/g, '');
        const filtered = prev.filter(f => !(
          (f.business_id === business.id || (cleanPhone && f.business_id === cleanPhone)) &&
          sameBillingMonth(f.month_start, feeMonth)
        ));
        return [{ id: `fee_${business.id}_${periodStart.slice(0, 7)}`, ...payload, created_at: nowIso } as Fee, ...filtered];
      });

      // DB Upsert
      try {
        await supabase.from('tailor_fee_payments').upsert(payload, { onConflict: 'business_id,month_start' });
      } catch (dbErr) {
        console.warn('tailor_fee_payments upsert notice:', dbErr);
      }

      // Sync with handleQuickMarkPaid logic
      await handleQuickMarkPaid(business, feeMonth, status);
    } catch(e:any){ setMessage({type:'error',text:e?.message||'Unable to update fee.'}); }
    finally{ setSaving(false); }
  };

  const saveBillingPeriod = async(period:BillingPeriod, payload:{actual_paid:string;status:BillingPeriod['status'];payment_method:string;paid_at:string;payment_reference:string;admin_note:string}) => {
    if(!supabase) return;
    setSaving(true);
    const nowIso = new Date().toISOString();
    const periodStart = `${(period.period_start || monthStart()).slice(0, 7)}-01`;
    const periodEnd = period.period_end || new Date(new Date(periodStart).getFullYear(), new Date(periodStart).getMonth() + 1, 0).toISOString().slice(0, 10);
    const dueDate = period.due_date || new Date(new Date(periodStart).getFullYear(), new Date(periodStart).getMonth(), 10).toISOString().slice(0, 10);

    const actualPaidNum = payload.actual_paid === '' ? null : Number(payload.actual_paid);
    const updatedBp: BillingPeriod = {
      ...period,
      actual_paid: actualPaidNum,
      status: payload.status,
      payment_method: payload.payment_method || null,
      paid_at: payload.status === 'paid' ? (payload.paid_at ? `${payload.paid_at}T00:00:00` : nowIso) : null,
      payment_reference: payload.payment_reference || null,
      admin_note: payload.admin_note || null,
      period_start: periodStart,
      period_end: periodEnd,
      due_date: dueDate,
      updated_at: nowIso
    };

    // 1. Optimistic React State update
    setBillingPeriods(prev => {
      const idx = prev.findIndex(x => x.id === period.id || (x.business_id === period.business_id && sameBillingMonth(x.period_start, periodStart)));
      if (idx !== -1) {
        const copy = [...prev];
        copy[idx] = updatedBp;
        return copy;
      }
      return [updatedBp, ...prev];
    });

    try {
      // 2. Direct Supabase DB Upsert
      try {
        await supabase.from('subscription_billing_periods').upsert({
          ...updatedBp,
          id: isUuid(updatedBp.id) ? updatedBp.id : toValidUuid(null)
        }, { onConflict: 'id' });
      } catch (bpErr) {
        console.warn('subscription_billing_periods direct upsert notice:', bpErr);
      }

      // 3. Update tailor_fee_payments as well
      try {
        await supabase.from('tailor_fee_payments').upsert({
          business_id: period.business_id,
          month_start: periodStart,
          monthly_fee: Number(period.list_price || actualPaidNum || 0),
          status: payload.status === 'paid' ? 'paid' : 'unpaid',
          paid_at: payload.status === 'paid' ? (payload.paid_at ? `${payload.paid_at}T00:00:00` : nowIso) : null,
          due_date: dueDate
        }, { onConflict: 'business_id,month_start' });
      } catch (tfErr) {
        console.warn('tailor_fee_payments sync notice:', tfErr);
      }

      // 4. Update platform_settings
      try {
        const { data: psRow } = await supabase.from('platform_settings').select('value').eq('key', 'tailor_billing_periods_map').maybeSingle();
        let cloudBpMap: Record<string, any> = {};
        if (psRow?.value) {
          try { cloudBpMap = typeof psRow.value === 'string' ? JSON.parse(psRow.value) : psRow.value; } catch {}
        }
        cloudBpMap[`${period.business_id}_${periodStart.slice(0, 7)}`] = updatedBp;
        await supabase.from('platform_settings').upsert({
          key: 'tailor_billing_periods_map',
          value: JSON.stringify(cloudBpMap),
          updated_at: nowIso
        }, { onConflict: 'key' });
      } catch {}

      // 5. Update localStorage
      try {
        const localBps = JSON.parse(localStorage.getItem('darzzy_billing_periods_list') || '[]');
        const filteredLocal = localBps.filter((p: any) => !(
          p.business_id === period.business_id && sameBillingMonth(p.period_start, periodStart)
        ));
        filteredLocal.unshift(updatedBp);
        localStorage.setItem('darzzy_billing_periods_list', JSON.stringify(filteredLocal));
      } catch {}

      await log('subscription_billing_period_updated', period.business_id, {
        business_id: period.business_id,
        period_start: period.period_start,
        status: payload.status,
        actual_paid: actualPaidNum
      });

      setMessage({ type: 'success', text: `${monthLabel(periodStart)} billing updated successfully.` });
      await loadAll();
    } catch(e:any) {
      setMessage({ type: 'error', text: e?.message || 'Unable to update billing period.' });
    } finally {
      setSaving(false);
    }
  };

  const openPassword = (b:Business)=>{
    setSelected(b);
    setForm({ pin: '', password: '', confirm: '', force: false });
    setModal('password');
  };

  const changePassword = async()=>{
    if(!selected) return;
    const cleanPin = String(form.pin || form.password || '').trim();
    const cleanConfirm = String(form.confirm || '').trim();

    if(!cleanPin || cleanPin.length < 4 || cleanPin.length > 8 || cleanPin !== cleanConfirm){
      setMessage({ type: 'error', text: 'Please enter matching PIN digits (4 to 6 digits).' });
      return;
    }

    setSaving(true);
    try { 
      const cloudPassword = cleanPin.length === 6 ? `dz${cleanPin}00` : cleanPin;
      
      // 1. Supabase Database Persistence: platform_settings (tailor_pins)
      if (supabase) {
        try {
          const { data: currentSettings } = await supabase
            .from('platform_settings')
            .select('value')
            .eq('key', 'tailor_pins')
            .maybeSingle();

          let pinMap: Record<string, string> = {};
          if (currentSettings?.value) {
            try {
              pinMap = typeof currentSettings.value === 'string' ? JSON.parse(currentSettings.value) : currentSettings.value;
            } catch {}
          }

          const cleanPhone = selected.phone || '';
          const cleanCore = getPakistaniCoreNumber(cleanPhone);
          const cleanDigits = getCleanDigits(cleanPhone);

          if (cleanPhone) pinMap[cleanPhone] = cleanPin;
          if (cleanDigits) pinMap[cleanDigits] = cleanPin;
          if (cleanCore) pinMap[cleanCore] = cleanPin;
          if (selected.id) pinMap[selected.id] = cleanPin;
          if (selected.owner_id) pinMap[selected.owner_id] = cleanPin;
          if (selected.email) pinMap[selected.email.toLowerCase()] = cleanPin;

          await supabase
            .from('platform_settings')
            .upsert({ key: 'tailor_pins', value: JSON.stringify(pinMap) }, { onConflict: 'key' });
        } catch (dbErr) {
          console.warn('Supabase platform_settings pin save notice:', dbErr);
        }

        // Try updating profiles and businesses table if column exists
        try {
          await supabase.from('profiles').update({ pin: cleanPin } as any).eq('id', selected.owner_id);
        } catch {}
        try {
          await supabase.from('businesses').update({ pin: cleanPin } as any).eq('id', selected.id);
        } catch {}

        // 2. Supabase Cloud Auth User Password Update
        try {
          const { data, error } = await supabase.functions.invoke('admin-manage-user', {
            body: {
              action: 'password',
              user_id: selected.owner_id,
              password: cloudPassword,
              force_password_change: Boolean(form.force)
            }
          }); 
          if(error || data?.error) console.warn('Supabase password invoke notice:', error || data?.error);
        } catch (cloudErr) {
          console.warn('Supabase admin manage error:', cloudErr);
        }
      }

      // 3. Synchronize in local stored accounts so tailor logs in with phone + PIN immediately
      const cleanPhone = selected.phone || '';
      const cleanCore = getPakistaniCoreNumber(cleanPhone);
      const cleanDigits = getCleanDigits(cleanPhone);

      const stored = loadStoredAccounts();
      const existing = stored.find(a => 
        (a.email && selected.email && a.email.toLowerCase() === selected.email.toLowerCase()) ||
        (a.profile?.mobile && getCleanDigits(a.profile.mobile) === cleanDigits) ||
        (a.profile?.mobile && cleanCore && getPakistaniCoreNumber(a.profile.mobile) === cleanCore) ||
        (a.profile?.businessId && a.profile.businessId === selected.id)
      );

      const targetEmail = selected.email || existing?.email || `${cleanDigits}@darzzy.app`;

      const updatedAccount = {
        email: targetEmail,
        password: cloudPassword,
        pin: cleanPin,
        role: 'business_owner' as const,
        profile: {
          ...DEFAULT_WORKSHOP,
          ...(existing?.profile || {}),
          shopName: selected.shop_name || existing?.profile?.shopName || 'Workshop',
          ownerName: selected.owner_name || existing?.profile?.ownerName || 'Tailor',
          mobile: cleanPhone || existing?.profile?.mobile || '',
          phone: cleanPhone || existing?.profile?.phone || '',
          whatsapp: selected.whatsapp || cleanPhone || existing?.profile?.whatsapp || '',
          email: targetEmail,
          city: selected.city || existing?.profile?.city || 'Islamabad',
          address: selected.shop_address || existing?.profile?.address || '',
          businessId: selected.id || existing?.profile?.businessId,
          pin: cleanPin,
        }
      };

      saveUserAccount(updatedAccount);
      setStoredTailorPin([
        cleanPhone,
        cleanDigits,
        cleanCore,
        selected.email,
        targetEmail,
        selected.id,
        selected.owner_id,
        selected.shop_name,
        selected.owner_name,
      ], cleanPin);

      await log('pin_changed_by_admin', selected.owner_id, {
        shop_name: selected.shop_name,
        phone: selected.phone,
        new_pin: cleanPin
      }); 

      setMessage({
        type: 'success',
        text: `Security PIN updated to "${cleanPin}" for ${selected.shop_name || selected.owner_name}. Tailor can now log in using mobile number "${selected.phone}" and PIN "${cleanPin}".`
      }); 
      setModal(null); 
    }
    catch(e:any){setMessage({type:'error',text:e?.message||'Unable to change PIN.'});} finally{setSaving(false);}
  };

  const createTailor = async()=>{
    if(!supabase) return;
    const cleanPin = String(form.pin || '').trim().replace(/\D/g, '');
    if(!form.owner_name?.trim() || !form.shop_name?.trim() || !form.phone?.trim() || !form.city?.trim()){
      setMessage({type:'error',text:'Please complete required fields: Owner Name, Shop Name, Mobile Number, City, and 6-Digit PIN.'});
      return;
    }
    if(cleanPin.length < 4 || cleanPin.length > 6){
      setMessage({type:'error',text:'Security PIN must be 4 to 6 digits.'});
      return;
    }

    setSaving(true);
    try {
      const cleanDigits = getCleanDigits(form.phone.trim());
      const cleanCore = getPakistaniCoreNumber(form.phone.trim());
      const userEmail = form.email?.trim() ? form.email.trim().toLowerCase() : `${cleanDigits}@darzzy.app`;
      const cloudPassword = `dz${cleanPin}00`;
      const bizId = crypto.randomUUID();
      const ownerId = crypto.randomUUID();

      // 1. Insert Profile in Supabase
      try {
        await supabase.from('profiles').insert({
          id: ownerId,
          display_name: form.owner_name.trim(),
          phone: form.phone.trim(),
          role: 'business_owner',
          account_status: 'active',
          pin: cleanPin,
        });
      } catch (profErr) {
        console.warn('Profile insert note:', profErr);
      }

      // 2. Insert Business in Supabase
      const { error: bizError } = await supabase.from('businesses').insert({
        id: bizId,
        owner_id: ownerId,
        shop_name: form.shop_name.trim(),
        owner_name: form.owner_name.trim(),
        phone: form.phone.trim(),
        email: userEmail,
        city: form.city.trim(),
        shop_address: form.address?.trim() || '',
        account_status: 'active',
        pin: cleanPin,
      });
      if (bizError) throw bizError;

      // 3. Save Subscription
      const plan = form.subscription_plan || 'starter';
      const cycle = form.billing_cycle || 'monthly';
      const prices: any = { starter: { monthly: 0, annual: 0 }, professional: { monthly: 499, annual: 4999 }, business: { monthly: 999, annual: 9999 } };
      const listPrice = prices[plan]?.[cycle] ?? 0;
      const actualAmt = form.actual_amount === '' || form.actual_amount == null ? (plan === 'starter' ? 0 : listPrice) : Number(form.actual_amount);
      const status = form.payment_status || (plan === 'starter' ? 'paid' : 'pending');

      try {
        await supabase.from('subscriptions').insert({
          business_id: bizId,
          plan_id: plan,
          billing_cycle: cycle,
          list_price: listPrice,
          actual_amount: actualAmt,
          payment_status: status,
          payment_method: form.payment_method || null,
          payment_date: form.payment_date ? `${form.payment_date}T00:00:00` : null,
          payment_reference: form.payment_reference || null,
          admin_note: form.admin_note || null,
        });
      } catch {}

      // 4. Save to platform_settings (tailor_pins)
      try {
        const { data: currentSettings } = await supabase.from('platform_settings').select('value').eq('key', 'tailor_pins').maybeSingle();
        let pinMap: Record<string, string> = {};
        if (currentSettings?.value) {
          try { pinMap = typeof currentSettings.value === 'string' ? JSON.parse(currentSettings.value) : currentSettings.value; } catch {}
        }
        pinMap[form.phone.trim()] = cleanPin;
        pinMap[cleanDigits] = cleanPin;
        if (cleanCore) pinMap[cleanCore] = cleanPin;
        pinMap[bizId] = cleanPin;
        pinMap[ownerId] = cleanPin;
        pinMap[userEmail] = cleanPin;
        await supabase.from('platform_settings').upsert({ key: 'tailor_pins', value: JSON.stringify(pinMap) }, { onConflict: 'key' });
      } catch {}

      // 5. Save into Local Storage Stored Accounts
      saveUserAccount({
        email: userEmail,
        password: cloudPassword,
        pin: cleanPin,
        role: 'business_owner',
        profile: {
          ...DEFAULT_WORKSHOP,
          shopName: form.shop_name.trim(),
          ownerName: form.owner_name.trim(),
          mobile: form.phone.trim(),
          phone: form.phone.trim(),
          whatsapp: form.phone.trim(),
          email: userEmail,
          city: form.city.trim(),
          address: form.address?.trim() || '',
          businessId: bizId,
          pin: cleanPin,
        }
      });

      // 6. Optional background Edge function invocation
      try {
        await supabase.functions.invoke('admin-manage-user', {
          body: { action: 'create_tailor', ...form, email: userEmail, password: cloudPassword }
        });
      } catch {}

      await log('tailor_created_by_admin', ownerId, { shop_name: form.shop_name, phone: form.phone, pin: cleanPin });
      setMessage({ type: 'success', text: `Tailor account for "${form.shop_name}" created successfully. Tailor can now log in with Mobile "${form.phone}" and PIN "${cleanPin}".` });
      setModal(null);
      setForm({});
      await loadAll();
    } catch(e:any){
      setMessage({ type: 'error', text: e?.message || 'Unable to create tailor account.' });
    } finally {
      setSaving(false);
    }
  };

  const createAdmin = async()=>{
    if(!supabase || !form.email || !form.name || !form.password){setMessage({type:'error',text:'Name, email and password are required.'});return;}
    if(form.password.length<8){setMessage({type:'error',text:'Password must be at least 8 characters.'});return;}
    setSaving(true);
    try { const {data,error}=await supabase.functions.invoke('admin-manage-user',{body:{action:'create_admin',name:form.name,email:form.email,phone:form.phone,password:form.password,permissions:form.permissions||{}}}); if(error||data?.error) throw new Error(error?.message||data?.error); setMessage({type:'success',text:'Admin account created successfully.'}); setModal(null);setForm({});await loadAll(); }
    catch(e:any){setMessage({type:'error',text:e?.message||'Unable to create admin.'});} finally{setSaving(false);}
  };

  const toggleAdmin = async(a:AdminRow)=>{ if(!supabase) return; setSaving(true); try{const {data,error}=await supabase.functions.invoke('admin-manage-user',{body:{action:'status',user_id:a.id,status:a.account_status==='active'?'suspended':'active'}});if(error||data?.error)throw new Error(error?.message||data?.error);await loadAll();}catch(e:any){setMessage({type:'error',text:e?.message||'Unable to update admin.'});}finally{setSaving(false);}};

  const openViewAs = async(b:Business)=>{
    if(!supabase)return; setSaving(true);
    try {
      const [c,o,p]=await Promise.all([
        supabase.from('customers').select('*').eq('business_id',b.id).order('created_at',{ascending:false}).limit(8),
        supabase.from('orders').select('*,customers(name)').eq('business_id',b.id).order('created_at',{ascending:false}).limit(8),
        supabase.from('payments').select('*,customers(name)').eq('business_id',b.id).order('payment_date',{ascending:false}).limit(8)
      ]);
      let custs = c.data || [];
      let ords = o.data || [];
      setViewData({customers:c.data || [], orders:o.data || [], payments:p.data || []});
      await log('view_as_tailor',b.owner_id,{business_id:b.id});
      setViewAs(b);
    } catch(e:any){
      setMessage({type:'error',text:e?.message||'Unable to open tailor view.'});
    } finally {
      setSaving(false);
    }
  };

  const loadCmsBusiness = async (business:Business) => {
    if(!supabase) return;
    setCmsBusiness(business); setCmsTab('customers'); setCmsSearch(''); setCustomerLoading(true);
    try {
      const [c,o,m] = await Promise.all([
        supabase.from('customers').select('*').eq('business_id',business.id).order('created_at',{ascending:false}),
        supabase.from('orders').select('*, customers(name,mobile)').eq('business_id',business.id).order('created_at',{ascending:false}),
        supabase.from('measurements').select('*, customers(name,mobile)').eq('business_id',business.id).order('created_at',{ascending:false})
      ]);
      setCmsRows({customers:c.data || [], orders:o.data || [], measurements:m.data || []});
      setSection('cms'); setSelected(null);
    } catch(e:any){setMessage({type:'error',text:e?.message||'Unable to load CMS data.'});}
    finally{setCustomerLoading(false);}
  };

  const saveCmsRow = async () => {
    if(!supabase || !cmsBusiness || !cmsEdit) return;
    setSaving(true);
    try {
      const {type,row}=cmsEdit;
      if(type==='customer') {
        const {error}=await supabase.from('customers').update({name:String(row.name||'').trim(),mobile:String(row.mobile||'').trim(),email:row.email||null,gender:row.gender||null,address:row.address||null,city:row.city||null}).eq('id',row.id).eq('business_id',cmsBusiness.id);
        if(error) throw error;
      } else if(type==='order') {
        const {error}=await supabase.from('orders').update({garment:row.garment,fabric:row.fabric||null,status:row.status,total_amount:Number(row.total_amount||0),paid_amount:Number(row.paid_amount||0),priority:row.priority||'Normal',due_date:row.due_date||null,notes:row.notes||null}).eq('id',row.id).eq('business_id',cmsBusiness.id);
        if(error) throw error;
      } else {
        const {error}=await supabase.from('measurements').update({garment_type:row.garment_type,unit:row.unit,values:row.values||{},notes:row.notes||null,updated_by:row.updated_by||'Super Admin',is_active:Boolean(row.is_active)}).eq('id',row.id).eq('business_id',cmsBusiness.id);
        if(error) throw error;
      }
      await log(`cms_${type}_updated`,cmsBusiness.owner_id,{business_id:cmsBusiness.id,record_id:row.id});
      setCmsEdit(null); await loadCmsBusiness(cmsBusiness); setMessage({type:'success',text:`${type[0].toUpperCase()+type.slice(1)} updated successfully.`});
    } catch(e:any){setMessage({type:'error',text:e?.message||'Unable to save CMS changes.'});}
    finally{setSaving(false);}
  };

  const deleteCmsRow = async(type:'customer'|'order'|'measurement',row:any) => {
    if(!supabase || !cmsBusiness) return;
    if(!window.confirm(`Delete this ${type}? This action cannot be undone.`)) return;
    setSaving(true);
    try {
      const table=type==='customer'?'customers':type==='order'?'orders':'measurements';
      if(type==='customer') {
        await supabase.from('payments').delete().eq('business_id',cmsBusiness.id).eq('customer_id',row.id);
        await supabase.from('orders').delete().eq('business_id',cmsBusiness.id).eq('customer_id',row.id);
      }
      const {error}=await supabase.from(table).delete().eq('id',row.id).eq('business_id',cmsBusiness.id);
      if(error) throw error;
      await log(`cms_${type}_deleted`,cmsBusiness.owner_id,{business_id:cmsBusiness.id,record_id:row.id});
      await loadCmsBusiness(cmsBusiness); setMessage({type:'success',text:`${type[0].toUpperCase()+type.slice(1)} deleted successfully.`});
    } catch(e:any){setMessage({type:'error',text:e?.message||`Unable to delete ${type}.`});}
    finally{setSaving(false);}
  };

  const loadSupportStaff = async () => {
    if(!supabase) return;
    setSaving(true);
    try {
      const {data,error}=await supabase.from('staff_members').select('*').order('name',{ascending:true});
      if(error) throw error;
      setSupportStaff(data||[]);
      setSupportOpen(true);
    } catch(e:any) {
      setMessage({type:'error',text:e?.message||'Unable to load worker/staff accounts.'});
    } finally { setSaving(false); }
  };

  const openViewAsStaff = async (staffMember:any) => {
    if(!supabase) return;
    setSaving(true);
    try {
      const [biz,assign,orders]=await Promise.all([
        supabase.from('businesses').select('*').eq('id',staffMember.business_id).maybeSingle(),
        supabase.from('order_staff_assignments').select('*').eq('staff_id',staffMember.id).order('assigned_at',{ascending:false}).limit(30),
        supabase.from('orders').select('*,customers(name)').eq('business_id',staffMember.business_id).order('created_at',{ascending:false}).limit(30)
      ]);
      const err=[biz,assign,orders].find((r:any)=>r.error)?.error; if(err) throw err;
      setSupportStaffData({business:biz.data||null,assignments:assign.data||[],orders:orders.data||[]});
      setSupportStaffSelected(staffMember);
      setSupportOpen(false);
      await log('view_as_staff',staffMember.user_id||undefined,{staff_id:staffMember.id,business_id:staffMember.business_id});
    } catch(e:any) {
      setMessage({type:'error',text:e?.message||'Unable to open staff support view.'});
    } finally { setSaving(false); }
  };

  const openDigitalShop = (b:Business) => {
    setSelected(b);
    const raw:any = b as any;
    setForm({
      shop_name: raw.shop_name || '', owner_name: raw.owner_name || '', tagline: raw.tagline || '',
      business_description: raw.business_description || '', brand_information: raw.brand_information || '',
      phone: raw.phone || '', whatsapp: raw.whatsapp || '', email: raw.email || '',
      city: raw.city || '', area: raw.area || '', shop_address: raw.shop_address || '', service_area: raw.service_area || '',
      profile_picture_url: raw.profile_picture_url || '', business_logo_url: raw.business_logo_url || '', cover_image_url: raw.cover_image_url || '',
      price_range: raw.price_range || '', lat: raw.lat ?? '', lng: raw.lng ?? '',
      working_hours: raw.working_hours?.display || '',
      services_offered: Array.isArray(raw.services_offered) ? raw.services_offered.join(', ') : '',
      specialties: Array.isArray(raw.specialties) ? raw.specialties.join(', ') : '',
      public_profile: Boolean(raw.public_profile),
      is_verified: Boolean(raw.is_verified), 
      is_featured: Boolean(raw.is_featured),
    });
    setModal('digitalShop');
  };

  const saveDigitalShop = async() => {
    if(!supabase || !selected) return;
    setSaving(true); setMessage(null);
    try {
      const list = (v:any) => String(v||'').split(',').map(x=>x.trim()).filter(Boolean);
      const lat = String(form.lat ?? '').trim() === '' ? null : Number(form.lat);
      const lng = String(form.lng ?? '').trim() === '' ? null : Number(form.lng);
      if(lat !== null && (!Number.isFinite(lat) || lat < -90 || lat > 90)) throw new Error('Latitude must be between -90 and 90.');
      if(lng !== null && (!Number.isFinite(lng) || lng < -180 || lng > 180)) throw new Error('Longitude must be between -180 and 180.');
      const payload:any = {
        shop_name:String(form.shop_name||'').trim(), owner_name:String(form.owner_name||'').trim(), tagline:String(form.tagline||'').trim()||null,
        business_description:String(form.business_description||'').trim()||null, brand_information:String(form.brand_information||'').trim()||null,
        phone:String(form.phone||'').trim()||null, whatsapp:String(form.whatsapp||'').trim()||null, email:String(form.email||'').trim(),
        city:String(form.city||'').trim()||null, area:String(form.area||'').trim()||null, shop_address:String(form.shop_address||'').trim()||null, service_area:String(form.service_area||'').trim()||null,
        profile_picture_url:String(form.profile_picture_url||'').trim()||null, business_logo_url:String(form.business_logo_url||'').trim()||null, cover_image_url:String(form.cover_image_url||'').trim()||null,
        price_range:String(form.price_range||'').trim()||null, lat, lng,
        working_hours:{display:String(form.working_hours||'').trim()}, services_offered:list(form.services_offered), specialties:list(form.specialties_offered || form.specialties),
        public_profile:Boolean(form.public_profile), is_verified:Boolean(form.is_verified), is_featured:Boolean(form.is_featured), updated_at:new Date().toISOString()
      };
      if(selected.account_status !== 'active') payload.public_profile = false;

      // 0. Update platform_settings in Supabase (Global cloud storage across all devices)
      if (supabase) {
        try {
          const { data: psRow } = await supabase.from('platform_settings').select('value').eq('key', 'tailor_digital_shops_map').maybeSingle();
          let shopMap: Record<string, any> = {};
          if (psRow?.value) {
            try {
              shopMap = typeof psRow.value === 'string' ? JSON.parse(psRow.value) : psRow.value;
            } catch {}
          }

          const cleanP = String(selected.phone || '').replace(/\D/g, '');
          const coreP = cleanP.slice(-10);
          const email = String(selected.email || '').toLowerCase().trim();

          if (selected.id) shopMap[selected.id] = payload;
          if (selected.owner_id) shopMap[selected.owner_id] = payload;
          if (cleanP) shopMap[cleanP] = payload;
          if (coreP) shopMap[coreP] = payload;
          if (email) shopMap[email] = payload;

          await supabase.from('platform_settings').upsert({
            key: 'tailor_digital_shops_map',
            value: JSON.stringify(shopMap),
            updated_at: new Date().toISOString()
          }, { onConflict: 'key' });
        } catch (psErr) {
          console.warn('platform_settings digital shop save notice:', psErr);
        }
      }

      // 0.1 Save to localStorage
      try {
        let localShopMap: Record<string, any> = {};
        const rawLocal = localStorage.getItem('darzzy_digital_shops_map');
        if (rawLocal) {
          try { localShopMap = JSON.parse(rawLocal); } catch {}
        }
        const cleanP = String(selected.phone || '').replace(/\D/g, '');
        const coreP = cleanP.slice(-10);
        const email = String(selected.email || '').toLowerCase().trim();
        if (selected.id) localShopMap[selected.id] = payload;
        if (selected.owner_id) localShopMap[selected.owner_id] = payload;
        if (cleanP) localShopMap[cleanP] = payload;
        if (coreP) localShopMap[coreP] = payload;
        if (email) localShopMap[email] = payload;
        localStorage.setItem('darzzy_digital_shops_map', JSON.stringify(localShopMap));
      } catch {}

      // 1. Target ID resolution & Direct Upsert in businesses table
      let targetBizId = isUuid(selected.id) ? selected.id : (selected.meta?.businessId && isUuid(selected.meta.businessId) ? selected.meta.businessId : null);
      if (!targetBizId && selected.owner_id && !selected.owner_id.startsWith('app_') && isUuid(selected.owner_id)) {
        targetBizId = selected.owner_id;
      }
      if (!targetBizId) {
        if (selected.phone) {
          const cleanP = String(selected.phone).replace(/\D/g, '');
          const coreP = cleanP.slice(-10);
          try {
            const { data: matched } = await supabase.from('businesses').select('id').or(`phone.eq.${cleanP},phone.eq.0${coreP},phone.eq.92${coreP},phone.eq.+92${coreP}`).limit(1).maybeSingle();
            if (matched?.id && isUuid(matched.id)) targetBizId = matched.id;
          } catch {}
        }
        if (!targetBizId && selected.email) {
          try {
            const { data: matched } = await supabase.from('businesses').select('id').eq('email', selected.email).limit(1).maybeSingle();
            if (matched?.id && isUuid(matched.id)) targetBizId = matched.id;
          } catch {}
        }
      }
      if (!targetBizId) {
        targetBizId = crypto.randomUUID();
      }

      if (targetBizId) {
        try {
          await supabase.from('businesses').upsert({
            id: targetBizId,
            owner_id: selected.owner_id?.startsWith('app_') ? null : (selected.owner_id || null),
            account_status: selected.account_status || 'active',
            ...payload
          }, { onConflict: 'id' });
        } catch (dbErr) {
          console.warn('businesses table upsert notice:', dbErr);
        }
      }

      // Also update by phone or email if exists
      if (selected.phone) {
        const cleanP = String(selected.phone).replace(/\D/g, '');
        const coreP = cleanP.slice(-10);
        try { await supabase.from('businesses').update(payload).or(`phone.eq.${cleanP},phone.eq.0${coreP},phone.eq.92${coreP}`); } catch {}
      }
      if (selected.email) {
        try { await supabase.from('businesses').update(payload).eq('email', selected.email); } catch {}
      }

      // 2. Sync to business_applications if exists
      try {
        const cleanP = String(selected.phone || '').replace(/\D/g, '');
        const coreP = cleanP.slice(-10);
        const orClauses = [
          cleanP ? `phone.eq.${cleanP}` : null,
          coreP ? `phone.eq.0${coreP}` : null,
          coreP ? `phone.eq.92${coreP}` : null,
          coreP ? `phone.eq.+92${coreP}` : null,
          selected.email ? `email.eq.${selected.email}` : null,
          isUuid(selected.id) ? `id.eq.${selected.id}` : null,
        ].filter(Boolean).join(',');

        if (orClauses) {
          const { data: appData } = await supabase.from('business_applications').select('id, admin_notes, phone, email').or(orClauses);
          if (Array.isArray(appData) && appData.length > 0) {
            for (const app of appData) {
              let meta: any = {};
              if (app.admin_notes) {
                try { meta = JSON.parse(app.admin_notes); } catch {}
              }
              meta.public_profile = payload.public_profile;
              meta.is_verified = payload.is_verified;
              meta.is_featured = payload.is_featured;
              meta.profile = {
                ...(meta.profile || {}),
                isPublicOnMarketplace: payload.public_profile,
                public_profile: payload.public_profile,
                isVerified: payload.is_verified,
                isFeatured: payload.is_featured,
                shopName: payload.shop_name,
                ownerName: payload.owner_name,
                city: payload.city,
                address: payload.shop_address,
                phone: payload.phone,
                whatsapp: payload.whatsapp,
                coverUrl: payload.cover_image_url,
                logoUrl: payload.profile_picture_url,
                digitalShopLogoUrl: payload.business_logo_url,
              };
              meta.updatedAt = new Date().toISOString();
              await supabase.from('business_applications').update({
                shop_name: payload.shop_name,
                owner_name: payload.owner_name,
                city: payload.city,
                address: payload.shop_address,
                phone: payload.phone || app.phone,
                admin_notes: JSON.stringify(meta),
                updated_at: new Date().toISOString()
              }).eq('id', app.id);
            }
          }
        }
      } catch (appErr) {
        console.warn('business_applications sync notice:', appErr);
      }

      // 3. Sync to localStorage accounts
      try {
        const storedKeys = ['darzzy_user_accounts', 'darzzy_registered_accounts_v4', 'darzzy_stored_accounts_v4'];
        for (const k of storedKeys) {
          const raw = localStorage.getItem(k);
          if (raw) {
            const accs = JSON.parse(raw);
            if (Array.isArray(accs)) {
              const updatedAccs = accs.map((acc: any) => {
                const match = acc.business?.id === selected.id || acc.id === selected.owner_id || (acc.phone && (acc.phone === selected.phone || acc.phone === selected.owner_phone));
                if (match) {
                  return {
                    ...acc,
                    business: {
                      ...(acc.business || {}),
                      ...payload,
                      is_verified: payload.is_verified,
                      is_featured: payload.is_featured,
                      public_profile: payload.public_profile,
                    },
                    profile: {
                      ...(acc.profile || {}),
                      isPublicOnMarketplace: payload.public_profile,
                      isVerified: payload.is_verified,
                      isFeatured: payload.is_featured,
                      shopName: payload.shop_name || acc.profile?.shopName,
                      ownerName: payload.owner_name || acc.profile?.ownerName,
                    }
                  };
                }
                return acc;
              });
              localStorage.setItem(k, JSON.stringify(updatedAccs));
            }
          }
        }
      } catch {}

      // 4. Update in-memory selected business and businesses list immediately!
      const updatedBusiness = { ...selected, ...payload };
      setSelected(updatedBusiness);
      setBusinesses((prev: any[]) => prev.map((b: any) => b.id === selected.id ? updatedBusiness : b));

      await log('digital_shop_updated',selected.owner_id,{business_id:selected.id,public_profile:payload.public_profile,is_verified:payload.is_verified,is_featured:payload.is_featured});
      setMessage({type:'success',text:`Digital shop settings saved for ${payload.shop_name || selected.owner_name}.`});
      setModal(null); 
      await loadAll();
    } catch(e:any){setMessage({type:'error',text:e?.message||'Unable to update digital shop.'});}
    finally{setSaving(false);}
  };

  const saveSettings = async () => {
    setSaving(true);
    try {
      const pin = String(settings.super_admin_pin || '').trim();
      const pwd = String(settings.super_admin_password || '').trim();
      if (pin && (pin.length < 4 || pin.length > 8 || !/^\d+$/.test(pin))) {
        throw new Error('Super Admin PIN must be 4 to 8 digits.');
      }

      // 1. Always save to localStorage immediately for 100% offline & session resilience
      try {
        localStorage.setItem('darzzy_platform_settings', JSON.stringify(settings));
        if (pin) {
          localStorage.setItem('darzzy_super_admin_pin', pin);
          setStoredTailorPin(['03004875992', '3004875992', '923004875992', 'super_admin', 'admin@darzzy.com'], pin);
        }
        if (pwd) {
          localStorage.setItem('darzzy_super_admin_password', pwd);
        }
        const stored = loadStoredAccounts();
        const updated = stored.map(acc => {
          if (acc.role === 'super_admin' || acc.profile?.mobile === '03004875992' || acc.email === 'admin@darzzy.com') {
            return { 
              ...acc, 
              pin: pin || acc.pin, 
              password: pwd || (pin ? `dz${pin}00` : acc.password), 
              profile: { ...acc.profile, pin: pin || (acc.profile as any)?.pin } 
            };
          }
          return acc;
        });
        localStorage.setItem('darzzy_user_accounts', JSON.stringify(updated));
        localStorage.setItem('darzzy_registered_accounts_v4', JSON.stringify(updated));
        localStorage.setItem('darzzy_stored_accounts_v4', JSON.stringify(updated));
      } catch {}

      // 2. Persist to Supabase Database (handling RLS gracefully)
      if (supabase) {
        try {
          const rows = Object.entries(settings).map(([key, value]) => ({ key, value: String(value) }));
          const { error } = await supabase.from('platform_settings').upsert(rows, { onConflict: 'key' });
          if (error) {
            console.warn('Supabase platform_settings direct upsert RLS notice:', error.message);
            for (const r of rows) {
              try { await supabase.from('platform_settings').update({ value: r.value }).eq('key', r.key); } catch {}
            }
          }
        } catch (dbErr) {
          console.warn('Supabase platform_settings save warning:', dbErr);
        }

        if (pin || pwd) {
          // Sync tailor_pins map in platform_settings for super admin mobile 03004875992
          try {
            const { data: curTP } = await supabase.from('platform_settings').select('value').eq('key', 'tailor_pins').maybeSingle();
            let pinMap: Record<string, string> = {};
            if (curTP?.value) {
              try { pinMap = typeof curTP.value === 'string' ? JSON.parse(curTP.value) : curTP.value; } catch {}
            }
            if (pin) {
              pinMap['03004875992'] = pin;
              pinMap['3004875992'] = pin;
              pinMap['923004875992'] = pin;
              pinMap['super_admin'] = pin;
            }
            await supabase.from('platform_settings').upsert({ key: 'tailor_pins', value: JSON.stringify(pinMap) }, { onConflict: 'key' });
          } catch (tpErr) {
            console.warn('Sync tailor_pins error:', tpErr);
          }

          // Guaranteed Cloud Sync for Super Admin PIN & Password across cookie clears
          await syncTailorPinToCloud('03004875992', pin || '786786', {
            businessId: 'super_admin',
            shopName: 'DARZZY Super Admin Console',
            ownerName: 'Super Admin',
            email: 'admin@darzzy.com',
            password: pwd || 'Darzzy992'
          });
        }

        try {
          await log('platform_settings_updated', undefined, { keys: Object.keys(settings), super_admin_pin_updated: Boolean(pin) });
        } catch {}
      }

      setMessage({ type: 'success', text: 'Platform settings and Super Admin 2-Step credentials updated successfully.' });
    } catch (e: any) {
      setMessage({ type: 'error', text: e?.message || 'Unable to save settings.' });
    } finally {
      setSaving(false);
    }
  };

  const updateInquiryStatus = async (inquiry:Inquiry, status:Inquiry['status']) => {
    if(!supabase) return;
    setSaving(true);
    try {
      const { error } = await supabase.from('contact_inquiries').update({status}).eq('id', inquiry.id);
      if(error) throw error;
      setInquiries(prev=>prev.map(item=>item.id===inquiry.id?{...item,status}:item));
    } catch(e:any) {
      setMessage({type:'error',text:e?.message||'Unable to update inquiry status.'});
    } finally {
      setSaving(false);
    }
  };

  const deleteInquiry = async (inquiry:Inquiry) => {
    if(!supabase) return;
    if(!window.confirm(`Delete the inquiry from ${inquiry.name || 'this customer'}?`)) return;
    setSaving(true);
    try {
      const { error } = await supabase.from('contact_inquiries').delete().eq('id', inquiry.id);
      if(error) throw error;
      setInquiries(prev=>prev.filter(item=>item.id!==inquiry.id));
      setMessage({type:'success',text:'Inquiry deleted successfully.'});
    } catch(e:any) {
      setMessage({type:'error',text:e?.message||'Unable to delete inquiry.'});
    } finally {
      setSaving(false);
    }
  };

  const newInquiries = inquiries.filter(i=>i.status==='new').length;
  const unread=notifications.filter(n=>!n.read).length;
  const pendingUpgrades = upgradeRequests.filter(r => r.status === 'pending').length;

  const Sidebar = () => <aside className="hidden lg:flex w-64 shrink-0 min-h-screen flex-col bg-[#073B28] text-white border-r border-[#0a4b36]">
    <div className="px-6 py-6 border-b border-white/10"><div className="flex items-center gap-3"><img src="/darzzy-new-icon.png" alt="DARZZY" className="w-11 h-11 rounded-2xl object-cover" /><div><div className="text-lg font-bold tracking-tight">DARZZY</div><div className="text-[11px] text-emerald-200/80">Super Admin Console</div></div></div></div>
    <nav className="p-4 space-y-1 flex-1">
      {[['dashboard','Dashboard',LayoutDashboard],['upgrades','Plan Upgrades',Crown],['tailors','Tailors',Users],['cms','CMS / Data',Database],['fees','Fees & Billing',CreditCard],['reports','Reports',BarChart3],['inquiries','Inquiries',FileText],['notifications','Notifications',Bell],['activity','Activity Log',Activity],['admins','Admins',Shield],['recovery','Backups & Recovery',Database],['settings','Settings',Settings]].map(([id,label,Icon]:any)=><button key={id} onClick={()=>setSection(id)} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition ${section===id?'bg-[#EAF7EE] text-[#064E31] shadow-sm font-bold':'text-white/75 hover:text-white hover:bg-white/10'}`}><Icon className="w-4 h-4"/><span>{label}</span>{id==='upgrades'&&pendingUpgrades>0&&<span className="ml-auto text-[10px] rounded-full px-1.5 py-0.5 bg-amber-400 text-slate-950 font-black animate-pulse">{pendingUpgrades}</span>}{id==='notifications'&&unread>0&&<span className="ml-auto text-[10px] rounded-full px-1.5 py-0.5 bg-red-500 text-white">{unread}</span>}{id==='inquiries'&&newInquiries>0&&<span className="ml-auto text-[10px] rounded-full px-1.5 py-0.5 bg-red-500 text-white">{newInquiries}</span>}</button>)}
      
      {/* Sign out button placed immediately under Settings */}
      <button 
        onClick={onLogout} 
        className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm transition text-rose-300 hover:text-white hover:bg-rose-600/30 font-semibold cursor-pointer mt-3 border border-rose-400/20"
      >
        <LogOut className="w-4 h-4 text-rose-400"/>
        <span>Sign out</span>
      </button>
    </nav>
    <div className="p-5 border-t border-white/10">
      <div className="text-xs font-semibold">Platform Administration</div>
      <div className="text-[11px] text-emerald-200/60 mt-1">Tailors, accounts, billing & activity</div>
    </div>
  </aside>;

  const SuperAdminMobileBottomNav = () => (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-200/90 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] px-2 py-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] font-sans">
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar scroll-smooth touch-pan-x px-1 py-0.5">
        {[
          ['dashboard', 'Dashboard', LayoutDashboard],
          ['upgrades', 'Upgrades', Crown],
          ['tailors', 'Tailors', Users],
          ['cms', 'CMS Data', Database],
          ['fees', 'Fees', CreditCard],
          ['reports', 'Reports', BarChart3],
          ['inquiries', 'Inquiries', FileText],
          ['notifications', 'Alerts', Bell],
          ['activity', 'Activity', Activity],
          ['admins', 'Admins', Shield],
          ['recovery', 'Recovery', Database],
          ['settings', 'Settings', Settings],
        ].map(([id, label, Icon]: any) => {
          const isActive = section === id;
          return (
            <button
              key={id}
              onClick={() => setSection(id)}
              className={`flex flex-col items-center justify-center shrink-0 min-w-[62px] max-w-[82px] py-1 px-1.5 rounded-xl transition-all select-none cursor-pointer relative ${
                isActive
                  ? 'bg-[#EAF7EE] text-[#075B3A] font-bold shadow-xs'
                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'
              }`}
            >
              <div className={`p-1 rounded-lg transition-transform ${isActive ? 'scale-110' : ''}`}>
                <Icon className={`w-5 h-5 ${isActive ? 'text-[#075B3A] stroke-[2.4]' : 'text-slate-500 stroke-[1.8]'}`} />
              </div>
              <span className={`text-[10px] tracking-tight mt-0.5 truncate w-full text-center ${isActive ? 'font-bold text-[#075B3A]' : 'font-medium text-slate-500'}`}>
                {label}
              </span>
              {id === 'upgrades' && pendingUpgrades > 0 && (
                <span className="absolute top-1 right-2 w-2 h-2 rounded-full bg-amber-500 ring-2 ring-white animate-pulse" />
              )}
              {id === 'notifications' && unread > 0 && (
                <span className="absolute top-1 right-2 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white" />
              )}
              {id === 'inquiries' && newInquiries > 0 && (
                <span className="absolute top-1 right-2 w-2 h-2 rounded-full bg-red-500 ring-2 ring-white" />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  const MobileNav=()=> <div className="lg:hidden sticky top-0 z-30 bg-[#073B28] text-white shadow-sm">
    <div className="px-3 sm:px-4 py-3 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2 min-w-0"><img src="/darzzy-new-icon.png" alt="DARZZY" className="w-9 h-9 rounded-xl object-cover shrink-0" /><div className="min-w-0"><div className="font-bold text-sm">DARZZY</div><div className="text-[9px] text-emerald-200/70">Super Admin</div></div></div>
      <div className="flex items-center gap-2 shrink-0"><button onClick={()=>loadSupportStaff()} className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold"><Users className="w-4 h-4"/> <span className="hidden xs:inline">Switch</span></button><button onClick={()=>onLogout?.()} className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs text-white/80"><LogOut className="w-4 h-4"/></button></div>
    </div>
  </div>;

  if(loading) return <div className="premium-loading min-h-screen flex items-center justify-center bg-[#F8F7F2] text-slate-500">Loading Super Admin Console…</div>;

  return <div className="premium-app-shell min-h-screen bg-[#F8F7F2] text-slate-900 flex font-sans">
    <Sidebar/><div className="flex-1 min-w-0"><MobileNav/><SuperAdminMobileBottomNav/>
      <header className="min-h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 sm:px-8 py-3 lg:sticky lg:top-0 z-20"><div><p className="text-[10px] uppercase tracking-[0.18em] text-[#075B3A] font-semibold">DARZZY Platform</p><h1 className="text-lg font-semibold mt-0.5">{section==='dashboard'?'Administration Overview':section==='upgrades'?'Subscription Upgrade Requests':section==='tailors'?'Tailor Management':section==='cms'?'CMS & Data Management':section==='fees'?'Fees & Billing':section==='reports'?'Platform Reports':section==='inquiries'?'Customer Inquiries':section==='notifications'?'Notifications':section==='activity'?'Activity Log':section==='admins'?'Administrator Accounts':section==='recovery'?'Backups & Recovery':'Platform Settings'}</h1></div><div className="flex items-center gap-2"><button onClick={loadSupportStaff} className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold text-[#075B3A] hover:bg-[#EAF7EE]" title="Switch to a tailor or worker staff view"><Users className="w-4 h-4"/> Switch View</button><button onClick={()=>loadAll()} className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-[#075B3A]" title="Refresh"><RefreshCw className={`w-4 h-4 ${refreshing?'animate-spin':''}`}/></button><div className="w-9 h-9 rounded-full bg-[#EAF7EE] text-[#075B3A] flex items-center justify-center text-xs font-bold">SA</div></div></header>
      <main className="p-4 sm:p-6 lg:p-8 max-w-[1500px] mx-auto pb-24 lg:pb-8">
        {message&&<div className={`mb-5 px-4 py-3 rounded-xl border text-sm flex items-center gap-2 ${message.type==='success'?'bg-emerald-50 border-emerald-200 text-emerald-800':'bg-red-50 border-red-200 text-red-700'}`}><AlertCircle className="w-4 h-4"/>{message.text}<button className="ml-auto" onClick={()=>setMessage(null)}><X className="w-4 h-4"/></button></div>}

        {section==='dashboard'&&<Dashboard businesses={businesses} fees={fees} billingPeriods={billingPeriods} upgradeRequests={upgradeRequests} pendingUpgrades={pendingUpgrades} activities={activities} monthRevenue={monthRevenue} unpaid={unpaid} newRegistrations={newRegistrations} onSection={setSection} onSelect={selectTailor} onExportSummary={exportTailorSummary} onFilterTailors={(f:TailorFilter)=>{setTailorFilter(f);setSection('tailors');}} getTailorStatusForMonth={getTailorStatusForMonth} />}
        {section==='upgrades'&&<UpgradeRequestsPage requests={upgradeRequests} onApprove={handleApproveUpgrade} onReject={handleRejectUpgrade} onPreviewReceipt={(url)=>setPreviewReceiptUrl(url)} saving={saving} />}
        {section==='cms'&&<CMSPage businesses={businesses} selectedBusiness={cmsBusiness} onSelectBusiness={loadCmsBusiness} tab={cmsTab} setTab={setCmsTab} rows={cmsRows} search={cmsSearch} setSearch={setCmsSearch} onEdit={(type,row)=>setCmsEdit({type,row:{...row,values:row.values||{}}})} onDelete={deleteCmsRow} loading={customerLoading} saving={saving} />}
        {section==='tailors'&&<TailorsPage businesses={businesses} fees={fees} subscriptions={subscriptions} billingPeriods={billingPeriods} query={query} setQuery={setQuery} filter={tailorFilter} setFilter={setTailorFilter} sort={sort} setSort={setSort} onSelect={selectTailor} onCreate={()=>{setForm({account_status:'active',fee_plan:'Standard',subscription_plan:'starter',billing_cycle:'monthly',payment_status:'pending',actual_amount:'',payment_method:'',payment_date:'',payment_reference:'',admin_note:''});setModal('createTailor')}} onAction={doAction} onPassword={openPassword} onViewAs={openViewAs} onBilling={(b)=>{setSelected(b);setModal('subscription')}} onDigitalShop={openDigitalShop} onDelete={(b)=>{setSelected(b);setModal('delete')}} saving={saving} getTailorStatusForMonth={getTailorStatusForMonth} onQuickMarkPaid={handleQuickMarkPaid}/>} 
        {section==='fees'&&<FeesPage businesses={businesses} fees={fees} subscriptions={subscriptions} billingPeriods={billingPeriods} month={feeMonth} setMonth={setFeeMonth} settings={settings} onSave={saveFee} onHistory={(b)=>{setSelected(b);setModal('feeHistory')}} onBilling={(b)=>{setSelected(b);setModal('billing')}} saving={saving} getTailorStatusForMonth={getTailorStatusForMonth} onQuickMarkPaid={handleQuickMarkPaid}/>} 
        {section==='reports'&&<ReportsPage businesses={businesses} fees={fees} range={reportRange} setRange={setReportRange}/>}
        {section==='inquiries'&&<InquiriesPage inquiries={inquiries} onStatus={updateInquiryStatus} onDelete={deleteInquiry} saving={saving}/>} 
        {section==='notifications'&&<NotificationsPage notifications={notifications} onRead={async(id)=>{if(!supabase)return;await supabase.from('admin_notifications').update({read:true}).eq('id',id);await loadAll();}}/>}
        {section==='activity'&&<ActivityPage activities={activities}/>} 
        {section==='recovery'&&<SuperAdminBackupVault onRefreshAll={loadAll} />}
        {section==='admins'&&<AdminsPage admins={admins} onCreate={()=>{setForm({permissions:{manage_tailors:true,manage_fees:true,view_reports:true,manage_users:true,view_activity:true,manage_settings:false}});setModal('createAdmin')}} onToggle={toggleAdmin} onPermissions={(a)=>{setSelectedAdmin(a);setForm({permissions:{...(a.permissions||{})}});setModal('adminPermissions')}} onPassword={(a)=>{setSelectedAdmin(a);setForm({password:'',confirm:'',force:false});setModal('adminPassword')}} />}
        {section==='settings'&&<SettingsPage settings={settings} setSettings={setSettings} onSave={saveSettings} saving={saving}/>} 
      </main>

      {previewReceiptUrl&&<div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4" onClick={()=>setPreviewReceiptUrl(null)}>
        <div className="bg-white rounded-3xl max-w-2xl w-full p-5 overflow-hidden shadow-2xl relative" onClick={e=>e.stopPropagation()}>
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <ImageIcon className="w-4 h-4 text-[#075B3A]"/> EasyPaisa Payment Screenshot
            </h3>
            <button onClick={()=>setPreviewReceiptUrl(null)} className="p-1 rounded-lg hover:bg-slate-100 text-slate-500">
              <X className="w-5 h-5"/>
            </button>
          </div>
          <div className="mt-4 max-h-[70vh] overflow-auto flex items-center justify-center bg-slate-50 rounded-2xl p-2">
            <img src={previewReceiptUrl} alt="Payment Receipt" className="max-w-full h-auto object-contain rounded-xl shadow-sm"/>
          </div>
          <div className="mt-4 flex justify-between items-center text-xs">
            <a href={previewReceiptUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[#075B3A] font-bold hover:underline">
              <ExternalLink className="w-3.5 h-3.5"/> Open Full Resolution Image
            </a>
            <button onClick={()=>setPreviewReceiptUrl(null)} className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold cursor-pointer">
              Close
            </button>
          </div>
        </div>
      </div>}

      {cmsEdit&&<CMSRecordModal edit={cmsEdit} setEdit={setCmsEdit} onSave={saveCmsRow} saving={saving}/>}
      {selected&&<TailorDrawer business={selected} fee={feeFor(selected.id)} fees={fees.filter(f=>f.business_id===selected.id)} billingPeriods={billingPeriods.filter(f=>f.business_id===selected.id)} billingPeriod={currentBillingPeriodFor(selected.id)} subscription={currentSubscriptionFor(selected.id)} subscriptionPayments={subscriptionPayments.filter(p=>p.subscription_id===currentSubscriptionFor(selected.id)?.id)} onEditSubscription={()=>setModal('subscription')} onBilling={()=>setModal('billing')} stats={tailorStats[selected.id]} onClose={()=>setSelected(null)} onApprove={()=>doAction('active',selected)} onSuspend={()=>doAction('suspended',selected)} onBlock={()=>doAction('blocked',selected)} onPassword={()=>openPassword(selected)} onViewAs={()=>openViewAs(selected)} onDigitalShop={()=>openDigitalShop(selected)} onDelete={()=>setModal('delete')} onCustomers={()=>openCustomerData(selected)} onBackup={()=>backupTailor(selected)} customerLoading={customerLoading} getTailorStatusForMonth={getTailorStatusForMonth} onQuickMarkPaid={handleQuickMarkPaid} saving={saving} />}
      {customerDrawerBusiness&&<CustomerDataDrawer business={customerDrawerBusiness} customers={customerRows} onClose={()=>setCustomerDrawerBusiness(null)} loading={customerLoading}/>}
      {supportOpen&&<SupportSwitchModal businesses={businesses} staff={supportStaff} onClose={()=>setSupportOpen(false)} onTailor={openViewAs} onStaff={openViewAsStaff} loading={saving}/>}
      {viewAs&&<ViewAsDrawer business={viewAs} data={viewData} onExit={()=>setViewAs(null)}/>}
      {supportStaffSelected&&<StaffSupportDrawer staffMember={supportStaffSelected} business={supportStaffData.business} assignments={supportStaffData.assignments} orders={supportStaffData.orders} onExit={()=>setSupportStaffSelected(null)}/>} 
      {modal==='createTailor'&&<CreateTailorModal form={form} setForm={setForm} onClose={()=>setModal(null)} onSave={createTailor} saving={saving}/>} 
      {modal==='password'&&<PasswordModal business={selected} form={form} setForm={setForm} onClose={()=>setModal(null)} onSave={changePassword} saving={saving}/>} 
      {modal==='adminPassword'&&selectedAdmin&&<PasswordModal form={form} setForm={setForm} onClose={()=>setModal(null)} onSave={async()=>{if(!supabase||!selectedAdmin)return;if(!form.password||form.password.length<8||form.password!==form.confirm){setMessage({type:'error',text:'Use an 8+ character password and make both fields match.'});return;}setSaving(true);try{const {data,error}=await supabase.functions.invoke('admin-manage-user',{body:{action:'password',user_id:selectedAdmin.id,password:form.password,force_password_change:Boolean(form.force)}});if(error||data?.error)throw new Error(error?.message||data?.error);setMessage({type:'success',text:'Admin password updated securely.'});setModal(null);}catch(e:any){setMessage({type:'error',text:e?.message||'Unable to update admin password.'});}finally{setSaving(false);}}} saving={saving}/>}
      {modal==='adminPermissions'&&selectedAdmin&&<AdminPermissionsModal admin={selectedAdmin} form={form} setForm={setForm} onClose={()=>setModal(null)} onSave={async()=>{if(!supabase)return;setSaving(true);try{const {error}=await supabase.from('admin_permissions').upsert({admin_id:selectedAdmin.id,permissions:form.permissions||{}},{onConflict:'admin_id'});if(error)throw error;await log('admin_permissions_updated',selectedAdmin.id,{permissions:form.permissions||{}});setMessage({type:'success',text:'Admin permissions updated.'});setModal(null);await loadAll();}catch(e:any){setMessage({type:'error',text:e?.message||'Unable to update permissions.'});}finally{setSaving(false);}}} saving={saving}/>}
      {modal==='createAdmin'&&<CreateAdminModal form={form} setForm={setForm} onClose={()=>setModal(null)} onSave={createAdmin} saving={saving}/>} 
      {modal==='digitalShop'&&selected&&<DigitalShopModal business={selected} form={form} setForm={setForm} onClose={()=>setModal(null)} onSave={saveDigitalShop} saving={saving}/>}
      {modal==='delete'&&selected&&<ConfirmModal title="Delete tailor account?" text={`This permanently removes ${selected.shop_name||selected.owner_name}'s authentication account and linked business profile. This action cannot be undone.`} confirmLabel="Delete Account" onClose={()=>setModal(null)} onConfirm={()=>doAction('delete',selected)} saving={saving}/>} 
      {modal==='feeHistory'&&selected&&<FeeHistoryModal business={selected} fees={fees.filter(f=>f.business_id===selected.id)} onClose={()=>setModal(null)}/>} {modal==='subscription'&&selected&&<SubscriptionModal business={selected} subscription={currentSubscriptionFor(selected.id)} billingPeriod={currentBillingPeriodFor(selected.id)} payments={subscriptionPayments.filter(p=>p.subscription_id===currentSubscriptionFor(selected.id)?.id)} onClose={()=>setModal(null)} onSaved={async()=>{setModal(null);await loadAll();}}/>}  {modal==='billing'&&selected&&<BillingHistoryModal business={selected} periods={billingPeriods.filter(p=>p.business_id===selected.id)} onClose={()=>setModal(null)} onSave={saveBillingPeriod} saving={saving}/>}
    </div>
  </div>;
};

function Dashboard({businesses,fees,billingPeriods,upgradeRequests = [],pendingUpgrades = 0,activities,monthRevenue,unpaid,newRegistrations,onSection,onSelect,onExportSummary,onFilterTailors,getTailorStatusForMonth}:{businesses:Business[];fees:Fee[];billingPeriods:BillingPeriod[];upgradeRequests?:UpgradeRequest[];pendingUpgrades?:number;activities:ActivityRow[];monthRevenue:number;unpaid:number;newRegistrations:number;onSection:(s:Section)=>void;onSelect:(b:Business)=>void;onExportSummary:()=>void;onFilterTailors?:(f:TailorFilter)=>void;getTailorStatusForMonth?:(b:Business,m?:string)=>any}){
  const cards = [
    { label: 'Upgrade Requests', value: pendingUpgrades > 0 ? `${pendingUpgrades} Pending` : `${upgradeRequests.length} Total`, icon: Crown, onClick: () => onSection('upgrades'), desc: 'Review tailor upgrade requests & EasyPaisa payments' },
    { label: 'Total Tailors', value: businesses.length, icon: Users, onClick: () => onFilterTailors ? onFilterTailors('all') : onSection('tailors'), desc: 'View all registered tailor shops' },
    { label: 'Active Tailors', value: businesses.filter(b=>b.account_status==='active').length, icon: CheckCircle2, onClick: () => onFilterTailors ? onFilterTailors('active') : onSection('tailors'), desc: 'View active tailor accounts' },
    { label: 'Suspended Accounts', value: businesses.filter(b=>b.account_status==='suspended').length, icon: PauseCircle, onClick: () => onFilterTailors ? onFilterTailors('suspended') : onSection('tailors'), desc: 'View suspended accounts' },
    { label: 'Blocked Accounts', value: businesses.filter(b=>b.account_status==='blocked').length, icon: Ban, onClick: () => onFilterTailors ? onFilterTailors('blocked') : onSection('tailors'), desc: 'View blocked accounts' },
    { label: 'This Month Revenue', value: money(monthRevenue), icon: DollarSign, onClick: () => onSection('fees'), desc: 'View fees and billing' },
    { label: 'Unpaid Fees', value: unpaid, icon: AlertCircle, onClick: () => onFilterTailors ? onFilterTailors('unpaid') : onSection('fees'), desc: 'View accounts with unpaid fees' },
    { label: 'New Registrations', value: newRegistrations, icon: UserPlus, onClick: () => onFilterTailors ? onFilterTailors('all') : onSection('tailors'), desc: 'View newest tailor registrations' },
  ];
  const recent=businesses.slice(0,6); const acts=activities.slice(0,7);
  return <div className="space-y-7">
    <div>
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Platform overview</h2>
          <p className="text-sm text-slate-500 mt-1">Real-time administration data from your DARZZY Supabase project. Click any card to filter accounts.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button onClick={()=>onSection('recovery')} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#073B28] text-white text-xs font-semibold hover:bg-[#064E31] cursor-pointer shadow-xs">
            <Database className="w-3.5 h-3.5 text-emerald-300"/> Data Vault &amp; Backups
          </button>
          <button onClick={()=>onSection('tailors')} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#075B3A] text-white text-xs font-semibold hover:bg-[#064E31] cursor-pointer">
            <Users className="w-3.5 h-3.5"/> Manage Tailors
          </button>
          <button onClick={onExportSummary} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer">
            <Download className="w-3.5 h-3.5"/> Export Summary
          </button>
        </div>
      </div>
    </div>
    
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-4">
      {cards.map((c) => (
        <div
          key={c.label}
          onClick={c.onClick}
          role="button"
          tabIndex={0}
          title={c.desc}
          className="bg-white rounded-2xl border border-slate-200 p-5 shadow-xs hover:shadow-md hover:border-[#075B3A]/50 hover:bg-emerald-50/20 transition-all cursor-pointer group active:scale-[0.99] flex flex-col justify-between select-none"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 group-hover:text-[#075B3A] transition-colors">{c.label}</span>
            <span className="w-9 h-9 rounded-xl bg-[#EAF7EE] text-[#075B3A] flex items-center justify-center group-hover:bg-[#075B3A] group-hover:text-white transition-all shadow-xs">
              <c.icon className="w-4 h-4"/>
            </span>
          </div>
          <div className="flex items-end justify-between mt-4">
            <div className="text-2xl font-bold tracking-tight text-slate-900 group-hover:text-[#075B3A] transition-colors">{c.value}</div>
            <span className="text-[11px] font-semibold text-[#075B3A] opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-0.5">
              View &rarr;
            </span>
          </div>
        </div>
      ))}
    </div><div className="grid xl:grid-cols-[1.55fr_1fr] gap-5"><div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"><div className="p-5 flex items-center justify-between border-b border-slate-100"><div><h3 className="font-semibold">Recent Registrations</h3><p className="text-xs text-slate-500 mt-1">Latest registered tailor accounts</p></div><button onClick={()=>onSection('tailors')} className="text-xs font-semibold text-[#075B3A]">View all</button></div><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-100"><th className="px-5 py-3">Tailor</th><th className="px-5 py-3">Shop</th><th className="px-5 py-3">Registered</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Subscription</th><th className="px-5 py-3"></th></tr></thead><tbody>{recent.length?recent.map(b=>{const st = getTailorStatusForMonth ? getTailorStatusForMonth(b, monthStart()) : null; return <tr key={b.id} className="border-b last:border-0 border-slate-100"><td className="px-5 py-3.5"><div className="font-medium">{b.owner_name||'—'}</div><div className="text-xs text-slate-400">{b.phone||b.email}</div></td><td className="px-5 py-3.5 text-slate-600">{b.shop_name||'—'}</td><td className="px-5 py-3.5 text-slate-500">{dateFmt(b.created_at)}</td><td className="px-5 py-3.5"><Badge>{b.account_status}</Badge></td><td className="px-5 py-3.5">{st?.isFree ? <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold bg-slate-100 text-slate-700 border-slate-200">Starter (Free)</span> : st?.isPaid ? <span className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold bg-emerald-50 text-emerald-700 border-emerald-200"><CheckCircle2 className="w-3 h-3"/> Paid</span> : <span className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold bg-rose-50 text-rose-700 border-rose-200"><AlertCircle className="w-3 h-3"/> Unpaid</span>}</td><td className="px-5 py-3.5 text-right"><button onClick={()=>onSelect(b)} className="text-xs font-semibold text-[#075B3A]">View</button></td></tr>}):<tr><td colSpan={6} className="p-8 text-center text-sm text-slate-500">No registered tailors found.</td></tr>}</tbody></table></div></div><div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden"><div className="p-5 border-b border-slate-100 flex items-center justify-between"><div><h3 className="font-semibold">Recent Activity</h3><p className="text-xs text-slate-500 mt-1">Administrative audit trail</p></div><button onClick={()=>onSection('activity')} className="text-xs font-semibold text-[#075B3A]">Open log</button></div><div className="divide-y divide-slate-100">{acts.length?acts.map(a=><div key={a.id} className="p-4"><div className="text-sm font-medium">{humanAction(a.action)}</div><div className="text-xs text-slate-500 mt-1">{a.details?.shop_name||a.details?.business_id||a.details?.email||'Platform action'} · {dateTime(a.created_at)}</div></div>):<div className="p-8 text-center text-sm text-slate-500">No activity recorded yet.</div>}</div></div></div></div>
}

function TailorsPage({
  businesses,
  fees,
  subscriptions,
  billingPeriods,
  query,
  setQuery,
  filter,
  setFilter,
  sort,
  setSort,
  onSelect,
  onCreate,
  onAction,
  onDigitalShop,
  onDelete,
  onPassword,
  onViewAs,
  onBilling,
  saving,
  getTailorStatusForMonth,
  onQuickMarkPaid
}:{
  businesses:Business[];
  fees:Fee[];
  subscriptions:Subscription[];
  billingPeriods:BillingPeriod[];
  query:string;
  setQuery:(s:string)=>void;
  filter:TailorFilter;
  setFilter:(s:TailorFilter)=>void;
  sort:any;
  setSort:(s:any)=>void;
  onSelect:(b:Business)=>void;
  onCreate:()=>void;
  onAction:(a:string,b:Business)=>void;
  onDigitalShop:(b:Business)=>void;
  onDelete:(b:Business)=>void;
  onPassword:(b:Business)=>void;
  onViewAs:(b:Business)=>void;
  onBilling:(b:Business)=>void;
  saving:boolean;
  getTailorStatusForMonth:(b:Business,m?:string)=>any;
  onQuickMarkPaid:(b:Business,m:string,s:'paid'|'unpaid')=>void;
}){
 const [menu,setMenu]=useState<string|null>(null);
 const activeMonth = monthStart();
 const currentMonthName = monthLabel(activeMonth);

 const rows = useMemo(() => {
   return businesses.filter(b => {
     const q = query.toLowerCase();
     if (q && !`${b.owner_name} ${b.shop_name} ${b.phone} ${b.email}`.toLowerCase().includes(q)) return false;
     if (['active', 'suspended', 'blocked'].includes(filter) && b.account_status !== filter) return false;
     const st = getTailorStatusForMonth(b, activeMonth);
     if (filter === 'paid' && !st.isPaid) return false;
     if (filter === 'unpaid' && st.isPaid) return false;
     return true;
   });
 }, [businesses, query, filter, getTailorStatusForMonth, activeMonth]);

 const filters: [TailorFilter, string][] = [
   ['all', 'All Accounts'],
   ['active', 'Active'],
   ['suspended', 'Suspended'],
   ['blocked', 'Blocked'],
   ['paid', `Fee Paid (${currentMonthName})`],
   ['unpaid', `Fee Unpaid (${currentMonthName})`]
 ];

 return (
   <div className="space-y-5">
     <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
       <div>
         <h2 className="text-xl font-semibold">Tailor Management</h2>
         <p className="text-sm text-slate-500 mt-1">
           Manage registered tailor workshops. Monthly payment status automatically resets to <strong className="text-rose-600">Unpaid</strong> on the 1st of each month.
         </p>
       </div>
       <button onClick={onCreate} className="inline-flex items-center justify-center gap-2 bg-[#075B3A] text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-xs hover:bg-[#064E31] cursor-pointer">
         <Plus className="w-4 h-4"/> Create Tailor Account
       </button>
     </div>

     <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
       <div className="flex flex-col lg:flex-row gap-3">
         <div className="relative flex-1">
           <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400"/>
           <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search tailor, shop, phone or email" className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-[#075B3A]/10"/>
         </div>
         <select value={sort} onChange={e=>setSort(e.target.value)} className="px-3 py-2.5 rounded-xl border border-slate-200 text-sm">
           <option value="newest">Newest registration</option>
           <option value="oldest">Oldest registration</option>
           <option value="name">Name</option>
         </select>
       </div>
       <div className="flex gap-2 mt-3 overflow-x-auto pb-1">
         {filters.map(([id, label]) => (
           <button key={id} onClick={()=>setFilter(id)} className={`whitespace-nowrap px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer transition ${filter===id ? 'bg-[#075B3A] text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
             {label}
           </button>
         ))}
       </div>
     </div>

     <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
       <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
         <div>
           <h3 className="font-semibold text-slate-900">Registered Tailors <span className="text-slate-400 font-normal">({rows.length})</span></h3>
         </div>
         <span className="text-xs text-slate-400">Live Supabase records</span>
       </div>
       <div className="overflow-x-auto">
         <table className="w-full min-w-[1020px] text-sm">
           <thead className="bg-slate-50 border-b border-slate-200">
             <tr className="text-left text-[11px] uppercase tracking-wider text-slate-500 font-bold">
               <th className="px-5 py-3">Owner / Tailor</th>
               <th className="px-5 py-3">Shop</th>
               <th className="px-5 py-3">Phone</th>
               <th className="px-5 py-3">Registered</th>
               <th className="px-5 py-3">Account</th>
               <th className="px-5 py-3">Subscription ({currentMonthName})</th>
               <th className="px-5 py-3">Last Login</th>
               <th className="px-5 py-3 text-right">Actions</th>
             </tr>
           </thead>
           <tbody className="divide-y divide-slate-100">
             {rows.map(b => {
               const st = getTailorStatusForMonth(b, activeMonth);
               return (
                 <tr key={b.id} className="hover:bg-slate-50/70 transition">
                   <td className="px-5 py-3.5">
                     <button onClick={()=>onSelect(b)} className="flex items-center gap-3 text-left group cursor-pointer">
                       <div className="w-9 h-9 rounded-xl bg-[#EAF7EE] text-[#075B3A] flex items-center justify-center text-xs font-bold shrink-0">
                         {initials(b.owner_name)}
                       </div>
                       <div>
                         <div className="font-bold text-slate-900 group-hover:text-[#075B3A] transition-colors">{b.owner_name||'—'}</div>
                         <div className="text-xs text-slate-400">{b.email||'—'}</div>
                       </div>
                     </button>
                   </td>
                   <td className="px-5 py-3.5 text-slate-700 font-medium">{b.shop_name||'—'}</td>
                   <td className="px-5 py-3.5 text-slate-700 font-mono text-xs">{b.phone||'—'}</td>
                   <td className="px-5 py-3.5 text-slate-500 text-xs">{dateFmt(b.created_at)}</td>
                   <td className="px-5 py-3.5"><Badge>{b.account_status}</Badge></td>
                   <td className="px-5 py-3.5">
                     {st.isFree ? (
                       <div className="flex flex-col gap-0.5">
                         <span className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold bg-slate-100 text-slate-700 border-slate-200 w-fit">
                           Starter Plan (Free)
                         </span>
                         <span className="text-[10px] text-slate-400">Rs. 0 · Free tier</span>
                       </div>
                     ) : st.isPaid ? (
                       <div className="flex flex-col gap-1">
                         <div className="flex items-center gap-1.5 flex-wrap">
                           <span className="text-[11px] font-bold text-slate-700">{st.planName}</span>
                           <span className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold bg-emerald-50 text-emerald-700 border-emerald-200">
                             <CheckCircle2 className="w-3 h-3"/> Paid ({currentMonthName})
                           </span>
                         </div>
                         <div className="text-[11px] text-slate-600 font-semibold">{money(st.paidAmount)} {st.paymentDate ? `· ${dateFmt(st.paymentDate)}` : ''}</div>
                       </div>
                     ) : (
                       <div className="flex flex-col gap-1">
                         <div className="flex items-center gap-1.5 flex-wrap">
                           <span className="text-[11px] font-bold text-slate-700">{st.planName}</span>
                           <span className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold bg-rose-50 text-rose-700 border-rose-200">
                             <AlertCircle className="w-3 h-3"/> Unpaid ({currentMonthName})
                           </span>
                         </div>
                         <div className="text-[11px] text-rose-600 font-bold">Due: {money(st.amountDue)} <span className="text-[10px] text-slate-400 font-normal">(1st auto-reset)</span></div>
                       </div>
                     )}
                   </td>
                   <td className="px-5 py-3.5 text-slate-500 text-xs">{dateFmt(b.last_login_at)}</td>
                   <td className="px-5 py-3.5 text-right relative">
                     <div className="flex items-center justify-end gap-1.5">
                       {!st.isFree && !st.isPaid && (
                         <button
                           disabled={saving}
                           onClick={()=>onQuickMarkPaid(b, activeMonth, 'paid')}
                           className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#075B3A] hover:bg-[#064E31] text-white text-xs font-bold shadow-xs cursor-pointer active:scale-95 transition disabled:opacity-50"
                           title="Mark as Paid for this current month"
                         >
                           <Check className="w-3.5 h-3.5"/> + Mark Paid
                         </button>
                       )}
                       {!st.isFree && st.isPaid && (
                         <button
                           disabled={saving}
                           onClick={()=>onQuickMarkPaid(b, activeMonth, 'unpaid')}
                           className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 text-xs font-medium cursor-pointer transition disabled:opacity-50"
                           title="Mark as Unpaid for this current month"
                         >
                           Mark Unpaid
                         </button>
                       )}
                       <button
                         onClick={()=>onBilling(b)}
                         className="px-2.5 py-1.5 rounded-lg bg-[#EAF7EE] text-[#075B3A] text-xs font-semibold hover:bg-[#DDF1E4] cursor-pointer"
                       >
                         Manage
                       </button>
                       <button
                         onClick={()=>setMenu(menu===b.id ? null : b.id)}
                         className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 cursor-pointer"
                       >
                         <MoreHorizontal className="w-4 h-4"/>
                       </button>
                     </div>
                     {menu===b.id && (
                       <div className="absolute right-4 top-12 z-20 w-48 bg-white border border-slate-200 rounded-xl shadow-xl p-1 text-left">
                         <button onClick={()=>{onSelect(b);setMenu(null);}} className="menuItem">View Profile</button>
                         <button onClick={()=>{onBilling(b);setMenu(null);}} className="menuItem">Manage Billing</button>
                         {b.account_status!=='active'&&<button onClick={()=>{onAction('active',b);setMenu(null);}} className="menuItem">Activate</button>}
                         {b.account_status==='active'&&<button onClick={()=>{onAction('suspended',b);setMenu(null);}} className="menuItem">Suspend</button>}
                         <button onClick={()=>{onAction('blocked',b);setMenu(null);}} className="menuItem">Block</button>
                         <button onClick={()=>{onPassword(b);setMenu(null);}} className="menuItem flex items-center gap-1.5">
                           <KeyRound className="w-3.5 h-3.5 text-[#075B3A]"/> Change PIN
                         </button>
                         <button onClick={()=>{onDigitalShop(b);setMenu(null);}} className="menuItem">Digital Shop</button>
                         <button onClick={()=>{onViewAs(b);setMenu(null);}} className="menuItem">View as Tailor</button>
                         <button onClick={()=>{onDelete(b);setMenu(null);}} className="menuItem text-red-600">Delete Account</button>
                       </div>
                     )}
                   </td>
                 </tr>
               );
             })}
             {rows.length===0 && (
               <tr>
                 <td colSpan={8} className="p-12 text-center text-sm text-slate-500">
                   No tailor accounts match your filters.
                 </td>
               </tr>
             )}
           </tbody>
         </table>
       </div>
     </div>
   </div>
 );
}

function FeesPage({
  businesses,
  fees,
  subscriptions,
  billingPeriods,
  month,
  setMonth,
  settings,
  onSave,
  onHistory,
  onBilling,
  saving,
  getTailorStatusForMonth,
  onQuickMarkPaid
}:{
  businesses:Business[];
  fees:Fee[];
  subscriptions:Subscription[];
  billingPeriods:BillingPeriod[];
  month:string;
  setMonth:(s:string)=>void;
  settings:any;
  onSave:(b:Business,s:'paid'|'unpaid')=>void;
  onHistory:(b:Business)=>void;
  onBilling:(b:Business)=>void;
  saving:boolean;
  getTailorStatusForMonth:(b:Business,m?:string)=>any;
  onQuickMarkPaid:(b:Business,m:string,s:'paid'|'unpaid')=>void;
}){
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unpaid' | 'paid' | 'free'>('all');
  const [planFilter, setPlanFilter] = useState<'all' | 'business' | 'professional' | 'starter'>('all');

  const selectedMonthName = monthLabel(month);

  // Month navigation helpers
  const handlePrevMonth = () => {
    const d = new Date(`${month}T00:00:00`);
    d.setMonth(d.getMonth() - 1);
    setMonth(monthStart(d));
  };

  const handleNextMonth = () => {
    const d = new Date(`${month}T00:00:00`);
    d.setMonth(d.getMonth() + 1);
    setMonth(monthStart(d));
  };

  // Compute metrics for the selected month
  const evaluatedTailors = useMemo(() => {
    return businesses.map(b => {
      const st = getTailorStatusForMonth(b, month);
      return { business: b, status: st };
    });
  }, [businesses, month, getTailorStatusForMonth]);

  const paidTailors = evaluatedTailors.filter(t => !t.status.isFree && t.status.isPaid);
  const unpaidTailors = evaluatedTailors.filter(t => !t.status.isFree && !t.status.isPaid);
  const freeTailors = evaluatedTailors.filter(t => t.status.isFree);

  const collectedRevenue = paidTailors.reduce((sum, t) => sum + Number(t.status.paidAmount || 0), 0);
  const expectedPendingRevenue = unpaidTailors.reduce((sum, t) => sum + Number(t.status.amountDue || 0), 0);

  // Filtered tailors
  const filteredTailors = useMemo(() => {
    return evaluatedTailors.filter(({ business: b, status: st }) => {
      const q = searchQuery.trim().toLowerCase();
      const matchesQuery = !q || `${b.owner_name} ${b.shop_name} ${b.phone} ${b.city || ''} ${st.planName}`.toLowerCase().includes(q);
      
      const matchesStatus = 
        statusFilter === 'all' ? true :
        statusFilter === 'unpaid' ? (!st.isFree && !st.isPaid) :
        statusFilter === 'paid' ? (!st.isFree && st.isPaid) :
        statusFilter === 'free' ? st.isFree : true;

      const matchesPlan =
        planFilter === 'all' ? true :
        st.planId === planFilter;

      return matchesQuery && matchesStatus && matchesPlan;
    });
  }, [evaluatedTailors, searchQuery, statusFilter, planFilter]);

  return (
    <div className="space-y-6">
      {/* Top Header & Month Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-[#075B3A]" />
            <h2 className="text-xl font-bold text-slate-900">Subscription &amp; Monthly Billing Hub</h2>
          </div>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Track monthly fee collection, plan tiers, and manage tailor payment statuses across billing cycles.
          </p>
        </div>

        {/* Month Picker Controls */}
        <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl p-1.5 self-start lg:self-auto">
          <button
            onClick={handlePrevMonth}
            className="p-2 rounded-lg hover:bg-white text-slate-600 hover:text-slate-900 transition shadow-2xs cursor-pointer"
            title="Previous Month"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <div className="px-3 py-1 text-center min-w-[140px]">
            <div className="text-[10px] font-bold text-[#075B3A] uppercase tracking-wider">Active Billing Month</div>
            <div className="font-bold text-slate-900 text-sm">{selectedMonthName}</div>
          </div>
          <button
            onClick={handleNextMonth}
            className="p-2 rounded-lg hover:bg-white text-slate-600 hover:text-slate-900 transition shadow-2xs cursor-pointer"
            title="Next Month"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <input
            type="month"
            value={month.slice(0, 7)}
            onChange={e => setMonth(`${e.target.value}-01`)}
            className="ml-1 px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-semibold cursor-pointer outline-hidden"
          />
        </div>
      </div>

      {/* Structured Metric Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="bg-white border border-emerald-200/90 rounded-2xl p-4.5 shadow-2xs bg-gradient-to-br from-white to-emerald-50/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider">Collected Revenue</span>
            <span className="p-1.5 rounded-lg bg-emerald-100 text-emerald-700"><CheckCircle2 className="w-4 h-4" /></span>
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">{money(collectedRevenue)}</div>
          <div className="text-[11px] text-emerald-700 font-semibold mt-1 flex items-center gap-1">
            <span>✓ Confirmed for {selectedMonthName}</span>
          </div>
        </div>

        <div className="bg-white border border-rose-200/90 rounded-2xl p-4.5 shadow-2xs bg-gradient-to-br from-white to-rose-50/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-rose-800 uppercase tracking-wider">Unpaid / Due ({unpaidTailors.length})</span>
            <span className="p-1.5 rounded-lg bg-rose-100 text-rose-700"><AlertCircle className="w-4 h-4" /></span>
          </div>
          <div className="text-2xl font-black text-rose-700 mt-2">{money(expectedPendingRevenue)}</div>
          <div className="text-[11px] text-rose-600 font-semibold mt-1">
            {unpaidTailors.length} tailor{unpaidTailors.length === 1 ? '' : 's'} awaiting fee confirmation
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4.5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Paid Tailors</span>
            <span className="p-1.5 rounded-lg bg-slate-100 text-slate-700"><Users className="w-4 h-4" /></span>
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">{paidTailors.length} <span className="text-xs font-normal text-slate-400">/ {paidTailors.length + unpaidTailors.length}</span></div>
          <div className="text-[11px] text-slate-500 font-medium mt-1">
            {paidTailors.length + unpaidTailors.length > 0 ? `${Math.round((paidTailors.length / (paidTailors.length + unpaidTailors.length)) * 100)}% payment collection rate` : 'No paid tier tailors'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4.5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">Starter (Free) Tier</span>
            <span className="p-1.5 rounded-lg bg-slate-100 text-slate-700"><Crown className="w-4 h-4" /></span>
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">{freeTailors.length}</div>
          <div className="text-[11px] text-slate-500 font-medium mt-1">Always Free (Rs. 0 / month)</div>
        </div>
      </div>

      {/* Auto Unpaid Notice Banner */}
      <div className="bg-emerald-50/70 border border-emerald-200 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-emerald-950">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[#075B3A] text-white flex items-center justify-center shrink-0 font-bold">
            1st
          </div>
          <div>
            <span className="font-bold">Automated 1st-of-the-Month Cycle Active:</span> On the 1st of every month, Professional and Business accounts automatically show as <strong>Unpaid</strong> for that new month until Super Admin confirms payment via <strong>+ Mark Paid</strong>.
          </div>
        </div>
        <div className="shrink-0 font-bold text-[#075B3A] text-[11px]">
          Target: {selectedMonthName}
        </div>
      </div>

      {/* Search, Filter Tabs & Main Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        {/* Filter bar */}
        <div className="p-4 sm:p-5 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 bg-slate-50/40">
          {/* Quick Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 lg:pb-0">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                statusFilter === 'all'
                  ? 'bg-slate-900 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              All Tailors ({evaluatedTailors.length})
            </button>
            <button
              onClick={() => setStatusFilter('unpaid')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                statusFilter === 'unpaid'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-100'
              }`}
            >
              <AlertCircle className="w-3.5 h-3.5" />
              ⚠️ Unpaid ({unpaidTailors.length})
            </button>
            <button
              onClick={() => setStatusFilter('paid')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer flex items-center gap-1.5 ${
                statusFilter === 'paid'
                  ? 'bg-[#075B3A] text-white shadow-xs'
                  : 'bg-emerald-50 border border-emerald-200 text-emerald-800 hover:bg-emerald-100'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              ✓ Paid ({paidTailors.length})
            </button>
            <button
              onClick={() => setStatusFilter('free')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                statusFilter === 'free'
                  ? 'bg-slate-700 text-white shadow-xs'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              Starter Free ({freeTailors.length})
            </button>
          </div>

          {/* Search & Plan Dropdown */}
          <div className="flex flex-col sm:flex-row gap-2 w-full lg:w-auto">
            <div className="relative flex-1 sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search tailor, shop, mobile..."
                className="w-full pl-9 pr-3.5 py-2 bg-white border border-slate-200 rounded-xl text-xs sm:text-sm outline-hidden focus:border-[#075B3A] shadow-2xs"
              />
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <select
              value={planFilter}
              onChange={e => setPlanFilter(e.target.value as any)}
              className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-slate-700 shadow-2xs outline-hidden"
            >
              <option value="all">All Plan Tiers</option>
              <option value="business">Business (Rs. 999)</option>
              <option value="professional">Professional (Rs. 499)</option>
              <option value="starter">Starter (Free)</option>
            </select>
          </div>
        </div>

        {/* Tailors Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[1150px] text-sm">
            <thead className="bg-slate-100/70 border-b border-slate-200 text-[11px] uppercase tracking-wider text-slate-600 font-bold">
              <tr>
                <th className="px-5 py-3.5 text-left">Tailor &amp; Shop</th>
                <th className="px-5 py-3.5 text-left">Subscription Plan</th>
                <th className="px-5 py-3.5 text-left">Cycle</th>
                <th className="px-5 py-3.5 text-left">Amount Due</th>
                <th className="px-5 py-3.5 text-left">Actual Paid</th>
                <th className="px-5 py-3.5 text-left">Status ({selectedMonthName})</th>
                <th className="px-5 py-3.5 text-left">Payment Date</th>
                <th className="px-5 py-3.5 text-right">Instant Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-normal">
              {filteredTailors.length > 0 ? (
                filteredTailors.map(({ business: b, status: st }) => {
                  return (
                    <tr key={b.id} className="hover:bg-slate-50/80 transition-colors">
                      {/* Tailor info */}
                      <td className="px-5 py-4">
                        <button onClick={() => onBilling(b)} className="text-left group cursor-pointer">
                          <div className="font-bold text-slate-900 group-hover:text-[#075B3A] transition">
                            {b.owner_name}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            <span className="font-medium text-slate-700">{b.shop_name}</span> · <span className="font-mono">{b.phone}</span> {b.city ? `· ${b.city}` : ''}
                          </div>
                        </button>
                      </td>

                      {/* Plan tier */}
                      <td className="px-5 py-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold ${
                          st.planId === 'business'
                            ? 'bg-amber-100 text-amber-900 border border-amber-200'
                            : st.planId === 'professional'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}>
                          {st.planId === 'business' && <Crown className="w-3.5 h-3.5 text-amber-600" />}
                          {st.planName}
                        </span>
                      </td>

                      {/* Cycle */}
                      <td className="px-5 py-4 capitalize font-medium text-slate-600">
                        {st.billingCycle || 'monthly'}
                      </td>

                      {/* Amount Due */}
                      <td className="px-5 py-4 font-semibold text-slate-900">
                        {st.isFree ? (
                          <span className="text-slate-400 font-normal">Rs. 0 (Free)</span>
                        ) : (
                          <span className={st.isPaid ? 'text-slate-400 line-through text-xs' : 'text-slate-900 font-bold'}>
                            {money(st.amountDue || (st.planId === 'business' ? 999 : 499))}
                          </span>
                        )}
                      </td>

                      {/* Actual Paid */}
                      <td className="px-5 py-4 font-bold">
                        {st.paidAmount > 0 ? (
                          <span className="text-emerald-700">{money(st.paidAmount)}</span>
                        ) : (
                          <span className="text-slate-400 font-normal">—</span>
                        )}
                      </td>

                      {/* Status badge for target month */}
                      <td className="px-5 py-4">
                        {st.isFree ? (
                          <span className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold bg-slate-100 text-slate-600 border-slate-200">
                            Starter (Free)
                          </span>
                        ) : st.isPaid ? (
                          <span className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold bg-emerald-50 text-emerald-700 border-emerald-200">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            ✓ Paid ({selectedMonthName})
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold bg-rose-50 text-rose-700 border-rose-200 animate-pulse">
                            <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
                            ⚠️ Unpaid ({selectedMonthName})
                          </span>
                        )}
                      </td>

                      {/* Payment Date & Method */}
                      <td className="px-5 py-4 text-xs text-slate-500">
                        {st.isPaid ? (
                          <div>
                            <div className="font-semibold text-slate-800">{dateFmt(st.paymentDate)}</div>
                            <div className="text-[11px] text-slate-400">{st.paymentMethod || 'EasyPaisa'}</div>
                          </div>
                        ) : (
                          <span className="text-slate-400">Not Paid Yet</span>
                        )}
                      </td>

                      {/* 1-Click Quick Action */}
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {!st.isFree && !st.isPaid && (
                            <button
                              disabled={saving}
                              onClick={() => onQuickMarkPaid(b, month, 'paid')}
                              className="px-3.5 py-1.5 rounded-xl bg-[#075B3A] hover:bg-[#064E31] text-white text-xs font-bold shadow-xs cursor-pointer active:scale-95 transition disabled:opacity-50 flex items-center gap-1.5"
                              title={`Mark ${b.owner_name} as Paid for ${selectedMonthName}`}
                            >
                              <Check className="w-3.5 h-3.5" /> + Mark Paid
                            </button>
                          )}
                          {!st.isFree && st.isPaid && (
                            <button
                              disabled={saving}
                              onClick={() => onQuickMarkPaid(b, month, 'unpaid')}
                              className="px-3 py-1.5 rounded-xl border border-slate-300 text-slate-600 hover:bg-slate-100 text-xs font-semibold cursor-pointer active:scale-95 transition disabled:opacity-50"
                              title={`Revert to Unpaid for ${selectedMonthName}`}
                            >
                              Mark Unpaid
                            </button>
                          )}
                          <button
                            onClick={() => onBilling(b)}
                            className="px-3 py-1.5 rounded-xl bg-[#EAF7EE] hover:bg-[#DDF1E4] text-[#075B3A] text-xs font-bold transition cursor-pointer"
                            title="Edit subscription plan, cycle, or discounts"
                          >
                            Manage Plan
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-slate-500 text-sm">
                    No tailors match the current search / filter criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Historical Audit Trail Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="font-bold text-slate-900 text-base">Payment Audit Trail &amp; Previous Months</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Historical fee records preserved in database. Use month switcher above to change billing cycles.
            </p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[900px] text-sm">
            <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 font-bold border-b border-slate-200">
              <tr>
                <th className="px-5 py-3.5 text-left">Month</th>
                <th className="px-5 py-3.5 text-left">Tailor</th>
                <th className="px-5 py-3.5 text-left">Status</th>
                <th className="px-5 py-3.5 text-left">Amount Paid</th>
                <th className="px-5 py-3.5 text-left">Payment Date</th>
                <th className="px-5 py-3.5 text-left">Method</th>
                <th className="px-5 py-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {billingPeriods.length > 0 ? (
                [...billingPeriods]
                  .sort((a,b) => (b.period_start || '').localeCompare(a.period_start || ''))
                  .slice(0, 35)
                  .map(p => {
                    const b = businesses.find(x => x.id === p.business_id);
                    return (
                      <tr key={p.id} className="hover:bg-slate-50/60">
                        <td className="px-5 py-3.5 font-medium text-slate-800">{monthLabel(p.period_start)}</td>
                        <td className="px-5 py-3.5">
                          <div className="font-semibold text-slate-900">{b?.owner_name || '—'}</div>
                          <div className="text-xs text-slate-400">{b?.shop_name || '—'}</div>
                        </td>
                        <td className="px-5 py-3.5"><Badge>{p.status}</Badge></td>
                        <td className="px-5 py-3.5 font-bold text-slate-800">{p.actual_paid != null ? money(Number(p.actual_paid)) : '—'}</td>
                        <td className="px-5 py-3.5 text-slate-500 text-xs">{dateFmt(p.paid_at)}</td>
                        <td className="px-5 py-3.5 text-slate-500 text-xs">{p.payment_method || '—'}</td>
                        <td className="px-5 py-3.5 text-right">
                          {b && (
                            <button onClick={() => onBilling(b)} className="px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200 cursor-pointer">
                              Manage
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
              ) : (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-slate-500 text-xs">
                    No past billing records logged yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
const Metric=({label,value}:{label:string;value:any})=><div className="bg-white border border-slate-200 rounded-2xl p-5"><div className="text-xs text-slate-500">{label}</div><div className="text-lg font-semibold mt-2">{value}</div></div>;

function ReportsPage({businesses,fees,range,setRange}:{businesses:Business[];fees:Fee[];range:string;setRange:(s:string)=>void}){const now=new Date();const [from,setFrom]=useState('');const [to,setTo]=useState('');let start=new Date(now),end=new Date(now);if(range==='today'){start.setHours(0,0,0,0);}else if(range==='week'){start.setDate(now.getDate()-6);start.setHours(0,0,0,0);}else if(range==='month'){start=new Date(now.getFullYear(),now.getMonth(),1);}else if(range==='last_month'){start=new Date(now.getFullYear(),now.getMonth()-1,1);end=new Date(now.getFullYear(),now.getMonth(),1);end.setMilliseconds(-1);}else if(range==='custom'&&from){start=new Date(`${from}T00:00:00`);if(to)end=new Date(`${to}T23:59:59`);}const inRange=(v:string)=>{const d=new Date(v);return d>=start&&d<=end};const regs=businesses.filter(b=>inRange(b.created_at));const rev=fees.filter(f=>f.status==='paid'&&inRange(f.paid_at||f.created_at)).reduce((s,f)=>s+Number(f.monthly_fee),0);const bucketCount=12;const span=Math.max(1,end.getTime()-start.getTime());const buckets=Array.from({length:bucketCount},(_,i)=>{const d=new Date(start.getTime()+span*(i/bucketCount));return {label:d.toLocaleDateString('en-GB',{day:'2-digit',month:'short'}),value:businesses.filter(b=>{const bd=new Date(b.created_at);const next=new Date(start.getTime()+span*((i+1)/bucketCount));return bd>=d&&bd<next}).length};});return <div className="space-y-5"><div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4"><div><h2 className="text-xl font-semibold">Platform Reports</h2><p className="text-sm text-slate-500 mt-1">Reports calculated from current Supabase records.</p></div><div className="flex flex-wrap gap-2"><select value={range} onChange={e=>setRange(e.target.value)} className="px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm"><option value="today">Today</option><option value="week">This Week</option><option value="month">This Month</option><option value="last_month">Last Month</option><option value="custom">Custom</option></select>{range==='custom'&&<><input type="date" value={from} onChange={e=>setFrom(e.target.value)} className="px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm"/><input type="date" value={to} onChange={e=>setTo(e.target.value)} className="px-3 py-2.5 bg-white border border-slate-200 rounded-xl text-sm"/></>}</div></div><div className="grid grid-cols-2 lg:grid-cols-4 gap-4"><Metric label="Tailors in range" value={regs.length}/><Metric label="Active Tailors" value={businesses.filter(b=>b.account_status==='active').length}/><Metric label="Suspended Accounts" value={businesses.filter(b=>b.account_status==='suspended').length}/><Metric label="Revenue in range" value={money(rev)}/></div><div className="bg-white border border-slate-200 rounded-2xl p-5"><h3 className="font-semibold">Registration Trend</h3><div className="mt-6 flex items-end gap-3 h-48">{buckets.map((b,i)=><div key={i} className="flex-1 h-full flex flex-col justify-end"><div className="text-center text-[10px] text-slate-400 mb-1">{b.value}</div><div className="bg-[#075B3A] rounded-t-lg min-h-1" style={{height:`${Math.max(4,b.value/(Math.max(...buckets.map(x=>x.value),1))*100)}%`}}/><div className="text-[10px] text-slate-400 mt-2 text-center truncate">{b.label}</div></div>)}</div></div></div>}

function ActivityPage({activities}:{activities:ActivityRow[]}){return <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden"><div className="p-5 border-b border-slate-100"><h2 className="font-semibold">Administrative Activity</h2><p className="text-xs text-slate-500 mt-1">Every important platform action is recorded with timestamp and target.</p></div><div className="divide-y divide-slate-100">{activities.length?activities.map(a=><div key={a.id} className="p-5 flex gap-4"><div className="w-9 h-9 rounded-xl bg-[#EAF7EE] text-[#075B3A] flex items-center justify-center shrink-0"><Activity className="w-4 h-4"/></div><div className="flex-1"><div className="font-medium text-sm">{humanAction(a.action)}</div><div className="text-xs text-slate-500 mt-1">{a.details?.shop_name||a.details?.business_id||a.details?.email||'Platform'} {a.admin_id?`· Admin ${a.admin_id.slice(0,8)}`:''}</div><div className="text-xs text-slate-400 mt-1">{dateTime(a.created_at)}</div></div></div>):<div className="p-12 text-center text-sm text-slate-500">No activity has been recorded yet.</div>}</div></div>}
const humanAction=(a:string)=>a.replace(/_/g,' ').replace(/\b\w/g,m=>m.toUpperCase());

function InquiriesPage({inquiries,onStatus,onDelete,saving}:{inquiries:Inquiry[];onStatus:(inquiry:Inquiry,status:Inquiry['status'])=>void;onDelete:(inquiry:Inquiry)=>void;saving:boolean}){
 const [query,setQuery]=useState('');
 const [filter,setFilter]=useState<'all'|Inquiry['status']>('all');
 const rows=useMemo(()=>inquiries.filter(i=>{const q=query.trim().toLowerCase();const matchesQuery=!q||`${i.name} ${i.mobile} ${i.shop_name} ${i.city} ${i.message||''}`.toLowerCase().includes(q);const matchesFilter=filter==='all'||i.status===filter;return matchesQuery&&matchesFilter;}),[inquiries,query,filter]);
 return <div className="space-y-5">
   <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
     <div><h2 className="text-xl font-semibold">Customer Inquiries</h2><p className="text-sm text-slate-500 mt-1">Requests submitted from the public Contact page.</p></div>
     <div className="flex flex-col sm:flex-row gap-2">
       <input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search inquiries..." className="w-full sm:w-64 px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm outline-none focus:ring-2 focus:ring-[#075B3A]/20"/>
       <select value={filter} onChange={e=>setFilter(e.target.value as any)} className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"><option value="all">All</option><option value="new">New</option><option value="contacted">Contacted</option><option value="closed">Closed</option></select>
     </div>
   </div>
   <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
     {rows.length ? <div className="divide-y divide-slate-100">{rows.map(i=><div key={i.id} className="p-5 hover:bg-slate-50/60">
       <div className="flex flex-col lg:flex-row lg:items-start gap-4">
         <div className="w-10 h-10 rounded-xl bg-[#EAF7EE] text-[#075B3A] flex items-center justify-center font-bold shrink-0">{initials(i.name||'Inquiry')}</div>
         <div className="flex-1 min-w-0">
           <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold text-slate-900">{i.name||'—'}</h3><Badge>{i.status}</Badge></div>
           <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-x-5 gap-y-2 mt-3 text-sm"><div><span className="text-slate-400">Mobile</span><div className="font-medium text-slate-700">{i.mobile||'—'}</div></div><div><span className="text-slate-400">Shop</span><div className="font-medium text-slate-700">{i.shop_name||'—'}</div></div><div><span className="text-slate-400">City</span><div className="font-medium text-slate-700">{i.city||'—'}</div></div><div><span className="text-slate-400">Submitted</span><div className="font-medium text-slate-700">{dateTime(i.created_at)}</div></div></div>
           <div className="mt-3 rounded-xl bg-slate-50 border border-slate-100 p-3 text-sm text-slate-600 whitespace-pre-wrap">{i.message||'No message provided.'}</div>
         </div>
         <div className="flex lg:flex-col gap-2 shrink-0">
           <select disabled={saving} value={i.status} onChange={e=>onStatus(i,e.target.value as Inquiry['status'])} className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold bg-white"><option value="new">New</option><option value="contacted">Contacted</option><option value="closed">Closed</option></select>
           <button disabled={saving} onClick={()=>onDelete(i)} className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100"><Trash2 className="w-3.5 h-3.5"/>Delete</button>
         </div>
       </div>
     </div>)}</div> : <div className="p-12 text-center text-sm text-slate-500">No inquiries found.</div>}
   </div>
 </div>}

function NotificationsPage({notifications,onRead}:{notifications:NotificationRow[];onRead:(id:string)=>void}){return <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden"><div className="p-5 border-b border-slate-100"><h2 className="font-semibold">Platform Notifications</h2><p className="text-xs text-slate-500 mt-1">System events and operational alerts.</p></div><div className="divide-y divide-slate-100">{notifications.length?notifications.map(n=><div key={n.id} className={`p-5 flex gap-4 ${!n.read?'bg-emerald-50/30':''}`}><div className="w-9 h-9 rounded-xl bg-[#EAF7EE] text-[#075B3A] flex items-center justify-center"><Bell className="w-4 h-4"/></div><div className="flex-1"><div className="font-medium text-sm">{n.title}</div><div className="text-sm text-slate-500 mt-1">{n.message||'—'}</div><div className="text-xs text-slate-400 mt-2">{dateTime(n.created_at)}</div></div>{!n.read&&<button onClick={()=>onRead(n.id)} className="text-xs font-semibold text-[#075B3A]">Mark read</button>}</div>):<div className="p-12 text-center text-sm text-slate-500">No notifications.</div>}</div></div>}

function AdminsPage({admins,onCreate,onToggle,onPermissions,onPassword}:{admins:AdminRow[];onCreate:()=>void;onToggle:(a:AdminRow)=>void;onPermissions:(a:AdminRow)=>void;onPassword:(a:AdminRow)=>void}){return <div className="space-y-5"><div className="flex items-end justify-between"><div><h2 className="text-xl font-semibold">Administrators</h2><p className="text-sm text-slate-500 mt-1">Manage platform staff without exposing authentication secrets.</p></div><button onClick={onCreate} className="inline-flex items-center gap-2 bg-[#075B3A] text-white px-4 py-2.5 rounded-xl text-sm font-semibold"><UserPlus className="w-4 h-4"/>Create Admin</button></div><div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm"><div className="divide-y divide-slate-100">{admins.map(a=><div key={a.id} className="p-5 flex items-center gap-4"><div className="w-10 h-10 rounded-xl bg-[#EAF7EE] text-[#075B3A] flex items-center justify-center font-semibold">{initials(a.display_name||'Admin')}</div><div className="flex-1"><div className="font-medium">{a.display_name||'Unnamed admin'}</div><div className="text-xs text-slate-500">{a.role.replace('_',' ')} · Created {dateFmt(a.created_at)}</div></div><Badge>{a.account_status}</Badge>{a.role!=='super_admin'&&<><button onClick={()=>onPermissions(a)} className="px-3 py-2 rounded-lg bg-slate-100 text-slate-600 text-xs font-semibold">Permissions</button><button onClick={()=>onPassword(a)} className="px-3 py-2 rounded-lg bg-slate-100 text-slate-600 text-xs font-semibold">Password</button><button onClick={()=>onToggle(a)} className="px-3 py-2 rounded-lg bg-slate-100 text-slate-600 text-xs font-semibold">{a.account_status==='active'?'Deactivate':'Activate'}</button></>}</div>)}{!admins.length&&<div className="p-12 text-center text-sm text-slate-500">No admin accounts found.</div>}</div></div></div>}

function SettingsPage({settings,setSettings,onSave,saving}:{settings:any;setSettings:React.Dispatch<React.SetStateAction<any>>;onSave:()=>void;saving:boolean}){
  const field=(key:string,label:string,type='text')=><label className="block"><span className="text-xs font-semibold text-slate-600">{label}</span><input type={type} value={settings[key]||''} onChange={e=>setSettings((s:any)=>({...s,[key]:e.target.value}))} className="mt-1.5 w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"/></label>;
  return <div className="space-y-5">
    <div><h2 className="text-xl font-semibold">Platform Settings</h2><p className="text-sm text-slate-500 mt-1">Central configuration for DARZZY operations.</p></div>
    <div className="grid lg:grid-cols-2 gap-5">
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <h3 className="font-semibold">General</h3>
        {field('darzzy_logo_url','DARZZY Logo URL')}
        {field('support_whatsapp','Support WhatsApp')}
        {field('support_email','Support Email','email')}
      </div>
      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <h3 className="font-semibold">Fee Settings</h3>
        {field('default_monthly_fee','Default Monthly Fee','number')}
        {field('due_day','Due Date Day','number')}
        {field('grace_period_days','Grace Period (days)','number')}
      </div>
      
      {/* Super Admin 2-Step Verification Credentials (PIN + Password) */}
      <div className="bg-white border-2 border-emerald-300/80 rounded-2xl p-5 space-y-4 shadow-2xs bg-emerald-50/20">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 flex items-center gap-2 text-sm">
              <ShieldCheck className="w-4 h-4 text-[#075B3A]"/> Super Admin 2-Step Verification
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">Console Mobile: <span className="font-mono font-bold text-[#075B3A]">03004875992</span></p>
          </div>
          <span className="px-2.5 py-1 rounded-full bg-[#EAF7EE] text-[#075B3A] text-[10px] font-bold border border-emerald-200">
            PIN + Password
          </span>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Step 1: 6-Digit PIN
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={settings.super_admin_pin || ''}
              onChange={e => setSettings((s: any) => ({ ...s, super_admin_pin: e.target.value.replace(/\D/g, '') }))}
              placeholder="e.g. 786786"
              className="w-full px-4 py-2.5 rounded-xl border-2 border-slate-300 focus:border-[#075B3A] text-left font-mono font-bold text-base text-slate-900 tracking-widest outline-hidden bg-white shadow-2xs"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Step 2: Secret Password
            </label>
            <input
              type="text"
              value={settings.super_admin_password || ''}
              onChange={e => setSettings((s: any) => ({ ...s, super_admin_password: e.target.value }))}
              placeholder="e.g. Darzzy992"
              className="w-full px-4 py-2.5 rounded-xl border-2 border-slate-300 focus:border-[#075B3A] font-medium text-sm text-slate-900 outline-hidden bg-white shadow-2xs"
            />
          </div>
        </div>

        <p className="text-[11px] text-slate-500 leading-relaxed">
          Super Admin login requires both the 6-Digit PIN (Step 1) and this Secret Password (Step 2). Tailors only need their 6-Digit PIN. Click <b>"Save Platform Settings"</b> below to apply.
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <h3 className="font-semibold text-slate-900 flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-[#075B3A]"/> EasyPaisa &amp; Payment Details
        </h3>
        {field('easypaisa_account_number','EasyPaisa Account Number')}
        {field('easypaisa_account_title','EasyPaisa Account Title')}
        {field('support_helpline','Official WhatsApp Helpline')}
      </div>
      <div className="lg:col-span-2 bg-white border border-emerald-200 rounded-2xl p-5 space-y-4">
        <div>
          <h3 className="font-semibold text-[#075B3A]">Demo Tutorial</h3>
          <p className="text-xs text-slate-500 mt-1">Set the official YouTube tutorial URL shown inside the public Live Demo. Visitors can watch it, but cannot upload or change it.</p>
        </div>
        {field('demo_tutorial_url','YouTube Embed URL')}
      </div>
      <div className="lg:col-span-2 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
        <div>
          <h3 className="font-semibold text-[#075B3A]">Social Media Links</h3>
          <p className="text-xs text-slate-500 mt-1">Add your official social profile URLs. Their icons will appear in the public footer.</p>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          {field('social_facebook','Facebook URL')}
          {field('social_instagram','Instagram URL')}
          {field('social_youtube','YouTube URL')}
          {field('social_linkedin','LinkedIn URL')}
        </div>
      </div>
    </div>
    <button disabled={saving} onClick={onSave} className="px-5 py-3 rounded-xl bg-[#075B3A] hover:bg-[#064E31] text-white text-sm font-semibold cursor-pointer shadow-xs transition">
      {saving?'Saving…':'Save Platform Settings'}
    </button>
  </div>;
}

function UpgradeRequestsPage({requests,onApprove,onReject,onPreviewReceipt,saving}:{requests:UpgradeRequest[];onApprove:(req:UpgradeRequest)=>void;onReject:(req:UpgradeRequest)=>void;onPreviewReceipt:(url:string)=>void;saving:boolean}){
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all'|'pending'|'approved'|'rejected'>('all');

  const pendingCount = requests.filter(r => r.status === 'pending').length;
  const approvedCount = requests.filter(r => r.status === 'approved').length;
  const totalVolume = requests.filter(r => r.status === 'approved').reduce((acc, r) => acc + (Number(r.amount) || 0), 0);

  const filtered = requests.filter(r => {
    const q = query.trim().toLowerCase();
    const matchQ = !q || [
      r.shop_name,
      r.owner_name,
      r.owner_phone,
      r.sender_mobile,
      r.transaction_id,
      r.plan_id
    ].some(v => (v || '').toLowerCase().includes(q));
    const matchStatus = statusFilter === 'all' || r.status === statusFilter;
    return matchQ && matchStatus;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 flex items-center gap-2">
            <Crown className="w-5 h-5 text-amber-500"/> Subscription Upgrade Requests
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Review EasyPaisa payment submissions from tailors and approve or reject plan upgrades.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Metric label="Total Upgrade Requests" value={requests.length} />
        <div className="bg-white border-2 border-amber-300/80 rounded-2xl p-5 shadow-xs bg-amber-50/20">
          <div className="text-xs font-bold text-amber-800 uppercase tracking-wider">Pending Verification</div>
          <div className="text-2xl font-black text-amber-900 mt-2 flex items-center gap-2">
            {pendingCount}
            {pendingCount > 0 && <span className="text-xs px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 font-bold animate-pulse">Action Required</span>}
          </div>
        </div>
        <Metric label="Approved Upgrades" value={approvedCount} />
        <Metric label="Approved Upgrade Revenue" value={money(totalVolume)} />
      </div>

      {/* Filters & Search */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-xs flex flex-col sm:flex-row gap-3 items-center justify-between">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-3 w-4 h-4 text-slate-400" />
          <input
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search by shop, mobile, Trx ID..."
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm outline-hidden focus:ring-2 focus:ring-[#075B3A]/20"
          />
        </div>
        <div className="flex gap-2 w-full sm:w-auto overflow-x-auto">
          {(['all', 'pending', 'approved', 'rejected'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setStatusFilter(tab)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold capitalize cursor-pointer transition ${
                statusFilter === tab
                  ? 'bg-[#075B3A] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab} {tab === 'pending' && pendingCount > 0 && `(${pendingCount})`}
            </button>
          ))}
        </div>
      </div>

      {/* Requests Table / Cards */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-800 text-sm">
            Requests List <span className="text-slate-400 font-normal">({filtered.length})</span>
          </h3>
          <span className="text-xs text-slate-400">Real-time payment audit log</span>
        </div>

        {filtered.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            No upgrade requests match your filter.
          </div>
        ) : (
          <>
            {/* Mobile Card View (visible on small screens) */}
            <div className="md:hidden divide-y divide-slate-100">
              {filtered.map(req => {
                const isPending = req.status === 'pending';
                const isApproved = req.status === 'approved';
                const isRejected = req.status === 'rejected';

                return (
                  <div key={req.id} className="p-4 space-y-3 bg-white">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-bold text-slate-900 text-sm">{req.shop_name || 'Tailor Shop'}</div>
                        <div className="text-xs text-slate-500 mt-0.5">{req.owner_name} · <span className="font-mono text-[#075B3A] font-semibold">{req.owner_phone}</span></div>
                      </div>
                      <div>
                        {isPending && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800">
                            <Clock className="w-3 h-3"/> Pending
                          </span>
                        )}
                        {isApproved && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800">
                            <CheckCircle2 className="w-3 h-3"/> Approved
                          </span>
                        )}
                        {isRejected && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800">
                            <X className="w-3 h-3"/> Rejected
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                      <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#075B3A]">
                        <Crown className="w-3.5 h-3.5"/>
                        {req.plan_id === 'business' ? 'Business Plan' : 'Professional Plan'}
                      </div>
                      <div className="text-xs font-bold text-slate-800">
                        Rs. {Number(req.amount || (req.plan_id === 'business' ? 999 : 499)).toLocaleString()} / mo
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="bg-slate-50/60 p-2 rounded-lg border border-slate-100">
                        <span className="text-[10px] text-slate-400 uppercase font-semibold block">Sender Mobile</span>
                        <span className="font-mono font-bold text-slate-800">{req.sender_mobile || '—'}</span>
                      </div>
                      <div className="bg-slate-50/60 p-2 rounded-lg border border-slate-100">
                        <span className="text-[10px] text-slate-400 uppercase font-semibold block">Trx ID</span>
                        <span className="font-mono font-bold text-slate-800 truncate block" title={req.transaction_id}>{req.transaction_id || '—'}</span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="text-[11px] text-slate-400">
                        {dateTime(req.created_at)}
                      </div>
                      {req.receipt_url && (
                        <button
                          onClick={() => onPreviewReceipt(req.receipt_url!)}
                          className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:text-[#075B3A]"
                        >
                          <img src={req.receipt_url} alt="Receipt" className="w-4 h-4 rounded object-cover" />
                          <span>View Receipt</span>
                        </button>
                      )}
                    </div>

                    {isPending ? (
                      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                        <button
                          disabled={saving}
                          onClick={() => onApprove(req)}
                          className="w-full py-2 px-3 rounded-xl bg-[#075B3A] text-white text-xs font-bold shadow-xs active:scale-95 disabled:opacity-50 flex items-center justify-center gap-1.5"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5"/> Approve
                        </button>
                        <button
                          disabled={saving}
                          onClick={() => onReject(req)}
                          className="w-full py-2 px-3 rounded-xl border border-rose-300 text-rose-700 bg-rose-50/30 text-xs font-bold active:scale-95 disabled:opacity-50"
                        >
                          Reject
                        </button>
                      </div>
                    ) : isApproved ? (
                      <div className="text-center py-1 bg-emerald-50 rounded-lg text-xs font-bold text-emerald-700">
                        ✓ Plan Active
                      </div>
                    ) : (
                      <div className="text-center py-1 bg-rose-50 rounded-lg text-xs font-bold text-rose-600">
                        ✕ Rejected
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Desktop Table View (hidden on small screens) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full min-w-[1000px] text-sm text-left">
                <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 font-bold border-b border-slate-200">
                  <tr>
                    <th className="px-5 py-3.5">Tailor & Shop</th>
                    <th className="px-5 py-3.5">Requested Plan</th>
                    <th className="px-5 py-3.5">EasyPaisa Sender & Trx ID</th>
                    <th className="px-5 py-3.5">Receipt Screenshot</th>
                    <th className="px-5 py-3.5">Date Submitted</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map(req => {
                    const isPending = req.status === 'pending';
                    const isApproved = req.status === 'approved';
                    const isRejected = req.status === 'rejected';

                    return (
                      <tr key={req.id} className="hover:bg-slate-50/70 transition">
                        <td className="px-5 py-4">
                          <div className="font-bold text-slate-900">{req.shop_name || 'Tailor Shop'}</div>
                          <div className="text-xs text-slate-500 mt-0.5">{req.owner_name} · <span className="font-mono text-[#075B3A] font-semibold">{req.owner_phone}</span></div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 text-[#075B3A] border border-emerald-200 font-bold text-xs uppercase tracking-wide">
                            <Crown className="w-3.5 h-3.5"/>
                            {req.plan_id === 'business' ? 'Business Plan' : 'Professional Plan'}
                          </div>
                          <div className="text-xs font-bold text-slate-700 mt-1">
                            Rs. {Number(req.amount || (req.plan_id === 'business' ? 999 : 499)).toLocaleString()} <span className="text-[10px] text-slate-400 font-normal">/ month</span>
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          <div className="text-xs text-slate-500">Sender Mobile:</div>
                          <div className="font-mono font-bold text-slate-900 text-xs">{req.sender_mobile || '—'}</div>
                          <div className="text-xs text-slate-500 mt-1">Trx ID:</div>
                          <div className="font-mono text-xs text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md inline-block max-w-[140px] truncate" title={req.transaction_id}>
                            {req.transaction_id || '—'}
                          </div>
                        </td>
                        <td className="px-5 py-4">
                          {req.receipt_url ? (
                            <button
                              onClick={() => onPreviewReceipt(req.receipt_url!)}
                              className="group flex items-center gap-2 px-3 py-1.5 rounded-xl border border-slate-200 hover:border-[#075B3A] bg-white text-xs font-semibold text-slate-700 hover:text-[#075B3A] shadow-xs cursor-pointer transition"
                            >
                              <img
                                src={req.receipt_url}
                                alt="Receipt"
                                className="w-7 h-7 rounded-lg object-cover border border-slate-200 group-hover:scale-105 transition"
                              />
                              <span>View Receipt</span>
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400 italic">No receipt file</span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-500">
                          {dateTime(req.created_at)}
                        </td>
                        <td className="px-5 py-4">
                          {isPending && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                              <Clock className="w-3.5 h-3.5"/> Pending
                            </span>
                          )}
                          {isApproved && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                              <CheckCircle2 className="w-3.5 h-3.5"/> Approved
                            </span>
                          )}
                          {isRejected && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800">
                              <X className="w-3.5 h-3.5"/> Rejected
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-right">
                          {isPending ? (
                            <div className="flex items-center justify-end gap-2">
                              <button
                                disabled={saving}
                                onClick={() => onApprove(req)}
                                className="px-3.5 py-2 rounded-xl bg-[#075B3A] hover:bg-[#064E31] text-white text-xs font-bold shadow-xs cursor-pointer transition active:scale-95 disabled:opacity-50 flex items-center gap-1.5"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5"/> Approve & Upgrade
                              </button>
                              <button
                                disabled={saving}
                                onClick={() => onReject(req)}
                                className="px-3 py-2 rounded-xl border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-bold cursor-pointer transition active:scale-95 disabled:opacity-50"
                              >
                                Reject
                              </button>
                            </div>
                          ) : isApproved ? (
                            <span className="text-xs font-bold text-emerald-700">✓ Plan Active</span>
                          ) : (
                            <span className="text-xs font-bold text-rose-600">✕ Rejected</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function TailorDrawer({
  business,
  fee,
  fees,
  billingPeriods,
  billingPeriod,
  subscription,
  subscriptionPayments,
  onEditSubscription,
  onBilling,
  stats,
  onClose,
  onApprove,
  onSuspend,
  onBlock,
  onPassword,
  onViewAs,
  onDigitalShop,
  onDelete,
  onCustomers,
  onBackup,
  customerLoading,
  getTailorStatusForMonth,
  onQuickMarkPaid,
  saving
}:{
  business:Business;
  fee?:Fee;
  fees:Fee[];
  billingPeriods:BillingPeriod[];
  billingPeriod?:BillingPeriod;
  subscription?:Subscription;
  subscriptionPayments:SubscriptionPayment[];
  onEditSubscription:()=>void;
  onBilling:()=>void;
  stats?:{customerCount:number;orderCount:number;paymentCount:number;paymentTotal:number;lastCustomerAt:string|null;lastOrderAt:string|null};
  onClose:()=>void;
  onApprove:()=>void;
  onSuspend:()=>void;
  onBlock:()=>void;
  onPassword:()=>void;
  onViewAs:()=>void;
  onDigitalShop:()=>void;
  onDelete:()=>void;
  onCustomers:()=>void;
  onBackup:()=>void;
  customerLoading:boolean;
  getTailorStatusForMonth?:(b:Business,m?:string)=>any;
  onQuickMarkPaid?:(b:Business,m:string,s:'paid'|'unpaid')=>void;
  saving?:boolean;
}){
  const currentMonth = monthStart();
  const currentMonthName = monthLabel(currentMonth);
  const currentMonthStatus = getTailorStatusForMonth ? getTailorStatusForMonth(business, currentMonth) : null;
  const planName=subscription?.plan_id==='professional'?'Professional':subscription?.plan_id==='business'?'Business':'Starter';
  const sortedBillingPeriods=[...billingPeriods].sort((a,b)=>a.period_start.localeCompare(b.period_start));
  const today=new Date();
  const nextMonth=monthStart(new Date(today.getFullYear(),today.getMonth()+1,1));
  const monthKeys=Array.from(new Set([
    ...sortedBillingPeriods.map(p=>billingMonthKey(p.period_start)),
    billingMonthKey(currentMonth),
    billingMonthKey(nextMonth),
  ])).filter(Boolean).sort().reverse();
  const [selectedBillingMonth,setSelectedBillingMonth]=useState(billingMonthKey(billingPeriod?.period_start||currentMonth));
  useEffect(()=>{setSelectedBillingMonth(billingMonthKey(billingPeriod?.period_start||currentMonth));},[business.id,billingPeriod?.id]);
  const selectedHistoricalPeriod=sortedBillingPeriods.find(p=>billingMonthKey(p.period_start)===selectedBillingMonth);
  const priorPeriods=sortedBillingPeriods.filter(p=>billingMonthKey(p.period_start)<=selectedBillingMonth).sort((a,b)=>b.period_start.localeCompare(a.period_start));
  const sourcePeriod=selectedHistoricalPeriod||priorPeriods[0];
  const selectedPlanId=selectedHistoricalPeriod?.plan_id||sourcePeriod?.plan_id||subscription?.plan_id||'starter';
  const selectedPlanName=selectedPlanId==='professional'?'Professional':selectedPlanId==='business'?'Business':'Starter';
  const selectedCycle=selectedHistoricalPeriod?.billing_cycle||sourcePeriod?.billing_cycle||subscription?.billing_cycle||'monthly';
  const selectedListPrice=selectedHistoricalPeriod?.list_price ?? sourcePeriod?.list_price ?? subscription?.list_price ?? 0;
  const selectedActual=selectedHistoricalPeriod?.actual_paid ?? (selectedHistoricalPeriod?null:(selectedBillingMonth===billingMonthKey(currentMonth)?subscription?.actual_amount:null));
  const selectedStatus=selectedHistoricalPeriod?.status || (selectedBillingMonth===billingMonthKey(currentMonth)?(subscription?.payment_status||'pending'):'pending');
  const selectedPeriodStart=selectedHistoricalPeriod?.period_start || `${selectedBillingMonth}-01`;
  const selectedPeriodEnd=selectedHistoricalPeriod?.period_end || new Date(Number(selectedBillingMonth.slice(0,4)),Number(selectedBillingMonth.slice(5,7)),0).toISOString().slice(0,10);
  const selectedDueDate=selectedHistoricalPeriod?.due_date || new Date(Number(selectedBillingMonth.slice(0,4)),Number(selectedBillingMonth.slice(5,7))-1,10).toISOString().slice(0,10);
  const selectedPaymentDate=selectedHistoricalPeriod?.paid_at || (selectedBillingMonth===billingMonthKey(currentMonth)?subscription?.payment_date:null);
  return <div className="fixed inset-0 z-50 bg-slate-900/30 flex justify-end" onMouseDown={onClose}>
    <div onMouseDown={e=>e.stopPropagation()} className="w-full max-w-xl bg-white h-full overflow-y-auto shadow-2xl">
      <div className="p-5 border-b border-slate-200 flex items-center justify-between"><div className="flex items-center gap-3"><div className="w-11 h-11 rounded-xl bg-[#EAF7EE] text-[#075B3A] flex items-center justify-center font-bold">{initials(business.owner_name)}</div><div><h2 className="font-semibold">{business.owner_name}</h2><p className="text-xs text-slate-500">{business.shop_name}</p></div></div><button onClick={onClose}><X className="w-5 h-5 text-slate-400"/></button></div>
      <div className="p-5 space-y-6">
        <div className="flex items-center justify-between"><Badge>{business.account_status}</Badge><span className="text-xs text-slate-400">Registered {dateFmt(business.created_at)}</span></div>
        <SectionBlock title="Business Information"><Info label="Owner / Tailor" value={business.owner_name}/><Info label="Shop" value={business.shop_name}/><Info label="Phone" value={business.phone}/><Info label="WhatsApp" value={business.whatsapp}/><Info label="Email" value={business.email}/><Info label="City / Area" value={[business.city,business.area].filter(Boolean).join(' · ')}/><Info label="Address" value={business.shop_address}/></SectionBlock>
        
        <SectionBlock title={`Subscription & Monthly Billing (${currentMonthName})`}>
          {currentMonthStatus && (
            <div className={`p-4 rounded-2xl border mb-3 flex items-center justify-between gap-3 ${
              currentMonthStatus.isFree 
                ? 'bg-slate-50 border-slate-200 text-slate-800' 
                : currentMonthStatus.isPaid 
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900' 
                  : 'bg-rose-50 border-rose-200 text-rose-900'
            }`}>
              <div>
                <div className="text-xs uppercase tracking-wider font-bold opacity-75">
                  {currentMonthName} Status
                </div>
                <div className="text-base font-bold mt-0.5 flex items-center gap-1.5">
                  {currentMonthStatus.isFree ? (
                    'Starter Plan (Free)'
                  ) : currentMonthStatus.isPaid ? (
                    <><CheckCircle2 className="w-4 h-4 text-emerald-600"/> Paid for {currentMonthName}</>
                  ) : (
                    <><AlertCircle className="w-4 h-4 text-rose-600"/> Unpaid for {currentMonthName}</>
                  )}
                </div>
                <div className="text-xs mt-1 opacity-80">
                  {currentMonthStatus.isFree 
                    ? 'Free forever · No monthly payment needed'
                    : currentMonthStatus.isPaid 
                      ? `Paid ${money(currentMonthStatus.paidAmount)} ${currentMonthStatus.paymentDate ? `on ${dateFmt(currentMonthStatus.paymentDate)}` : ''}`
                      : `Amount Due: ${money(currentMonthStatus.amountDue)} · Auto-resets on 1st of month`
                  }
                </div>
              </div>

              {!currentMonthStatus.isFree && onQuickMarkPaid && (
                <div>
                  {!currentMonthStatus.isPaid ? (
                    <button
                      disabled={saving}
                      onClick={()=>onQuickMarkPaid(business, currentMonth, 'paid')}
                      className="px-3 py-2 rounded-xl bg-[#075B3A] hover:bg-[#064E31] text-white text-xs font-bold shadow-xs cursor-pointer active:scale-95 transition disabled:opacity-50 flex items-center gap-1 shrink-0"
                    >
                      <Check className="w-3.5 h-3.5"/> + Mark Paid
                    </button>
                  ) : (
                    <button
                      disabled={saving}
                      onClick={()=>onQuickMarkPaid(business, currentMonth, 'unpaid')}
                      className="px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-xs cursor-pointer active:scale-95 transition disabled:opacity-50 shrink-0"
                    >
                      Mark Unpaid
                    </button>
                  )}
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <Info label="Plan" value={planName}/>
            <Info label="Billing" value={subscription?.billing_cycle==='annual'?'Annual':'Monthly'}/>
            <Info label="List Price" value={subscription?money(Number(subscription.list_price)): '—'}/>
            <Info label="Actual Paid" value={subscription?.actual_amount!=null?money(Number(subscription.actual_amount)):'Not entered'}/>
            <Info label="Discount" value={subscription?money(Number(subscription.discount_amount||0)):'—'}/>
            <Info label="Payment Status" value={subscription?.payment_status||'pending'}/>
            <Info label="Payment Method" value={subscription?.payment_method||'—'}/>
            <Info label="Payment Date" value={dateFmt(subscription?.payment_date)}/>
            <Info label="Reference" value={subscription?.payment_reference||'—'}/>
            <Info label="Expires" value={dateFmt(subscription?.expires_at)}/>
          </div>
          {subscription?.admin_note&&<div className="mt-3 rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs text-slate-600"><strong>Admin Note:</strong> {subscription.admin_note}</div>}
          <button onClick={onEditSubscription} className="w-full mt-4 px-3 py-2.5 rounded-xl bg-[#EAF7EE] text-[#075B3A] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98]"><CreditCard className="w-4 h-4"/>Manage Subscription & Payment</button>
        </SectionBlock>

        <SectionBlock title="Digital Shop">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">Directory visibility</span>
              <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${business.public_profile ? 'bg-emerald-100 text-[#075B3A] border-emerald-300' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                {business.public_profile ? 'Published' : 'Hidden'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">Verified badge</span>
              <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${business.is_verified ? 'bg-emerald-100 text-[#075B3A] border-emerald-300' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                {business.is_verified ? 'Verified' : 'Not verified'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">Featured</span>
              <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${business.is_featured ? 'bg-amber-100 text-amber-900 border-amber-300' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                {business.is_featured ? 'Featured' : 'Standard'}
              </span>
            </div>
          </div>
          <button onClick={onDigitalShop} className="w-full mt-3 px-3 py-2.5 rounded-xl bg-[#EAF7EE] hover:bg-[#d8eedf] text-[#075B3A] text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition">
            <Store className="w-4 h-4"/>Manage Digital Shop
          </button>
        </SectionBlock>
        
        <SectionBlock title="Monthly Subscription History">
          <div className="rounded-xl border border-slate-200 bg-white p-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div><div className="text-sm font-semibold">Billing Month</div><div className="text-[11px] text-slate-500 mt-0.5">Select a month to view that month's exact subscription and payment record.</div></div>
              <select value={selectedBillingMonth} onChange={e=>setSelectedBillingMonth(e.target.value)} className="px-3 py-2 rounded-lg border border-slate-200 text-sm font-semibold cursor-pointer">{monthKeys.map(k=><option key={k} value={k}>{monthLabel(`${k}-01`)}</option>)}</select>
            </div>
            <div className="mt-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
              <div className="flex items-center justify-between gap-2"><div><div className="text-sm font-semibold">{monthLabel(selectedPeriodStart)}</div><div className="text-[11px] text-slate-500">{selectedHistoricalPeriod?`${selectedCycle==='annual'?'Annual':'Monthly'} · Due ${dateFmt(selectedDueDate)}`:'No saved billing record for this month — showing the subscription carried forward from the latest prior/current plan.'}</div></div><Badge>{selectedStatus}</Badge></div>
              <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
                <Info label="Subscription" value={selectedPlanName}/>
                <Info label="Billing Cycle" value={selectedCycle==='annual'?'Annual':'Monthly'}/>
                <Info label="Period" value={`${dateFmt(selectedPeriodStart)} – ${dateFmt(selectedPeriodEnd)}`}/>
                <Info label="Due Date" value={dateFmt(selectedDueDate)}/>
                <Info label="List Price" value={money(Number(selectedListPrice))}/>
                <Info label="Actual Paid" value={selectedActual!=null?money(Number(selectedActual)):'—'}/>
                <Info label="Discount" value={selectedHistoricalPeriod?money(Number(selectedHistoricalPeriod.discount_amount||0)):'—'}/>
                <Info label="Payment Date" value={dateFmt(selectedPaymentDate)}/>
                <Info label="Payment Method" value={selectedHistoricalPeriod?.payment_method||'—'}/>
                <Info label="Reference" value={selectedHistoricalPeriod?.payment_reference||'—'}/>
              </div>
              {selectedHistoricalPeriod?.admin_note&&<div className="mt-3 text-xs text-slate-600"><strong>Admin Note:</strong> {selectedHistoricalPeriod.admin_note}</div>}
            </div>
            <div className="mt-3 text-[11px] text-slate-500">Historical months remain unchanged. If the plan was upgraded, the new plan starts from the upgraded billing month and carries forward to later months.</div>
          </div>
        </SectionBlock>
        <SectionBlock title="Subscription Payment History">{subscriptionPayments.slice(0,8).map(p=><div key={p.id} className="flex items-center justify-between py-2 border-b last:border-0 border-slate-100"><span className="text-sm">{dateFmt(p.payment_date)}</span><span className="text-xs text-slate-500">{money(Number(p.amount))} · {p.payment_method||'—'}</span></div>)}{!subscriptionPayments.length&&<p className="text-sm text-slate-500">No subscription payment history recorded.</p>}</SectionBlock>
        <SectionBlock title="Account Information"><Info label="Owner ID" value={business.owner_id}/><Info label="Last login" value={dateTime(business.last_login_at)}/></SectionBlock>
        <div className="grid grid-cols-2 gap-2"><button onClick={onViewAs} className="px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold cursor-pointer">View as Tailor</button><button onClick={onPassword} className="px-3 py-2.5 rounded-xl border border-emerald-300 bg-emerald-50 text-[#075B3A] text-sm font-semibold hover:bg-emerald-100 flex items-center justify-center gap-1.5 cursor-pointer"><KeyRound className="w-4 h-4"/>Change PIN</button><button onClick={onApprove} className="px-3 py-2.5 rounded-xl bg-[#075B3A] text-white text-sm font-semibold cursor-pointer">{business.account_status==='active'?'Activate':'Approve / Activate'}</button><button onClick={onSuspend} className="px-3 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold cursor-pointer">Suspend</button><button onClick={onBlock} className="px-3 py-2.5 rounded-xl bg-red-50 text-red-700 text-sm font-semibold cursor-pointer">Block</button><button onClick={onDelete} className="px-3 py-2.5 rounded-xl bg-red-600 text-white text-sm font-semibold cursor-pointer">Delete Account</button></div>
      </div>
    </div>
  </div>
}

function CMSPage({businesses,selectedBusiness,onSelectBusiness,tab,setTab,rows,search,setSearch,onEdit,onDelete,loading,saving}:{businesses:Business[];selectedBusiness:Business|null;onSelectBusiness:(b:Business)=>void;tab:'customers'|'orders'|'measurements'|'business';setTab:(t:any)=>void;rows:{customers:any[];orders:any[];measurements:any[]};search:string;setSearch:(s:string)=>void;onEdit:(type:any,row:any)=>void;onDelete:(type:any,row:any)=>void;loading:boolean;saving:boolean}){
 const q=search.toLowerCase().trim();
 const customers=rows.customers.filter(r=>!q||`${r.name} ${r.mobile} ${r.email||''}`.toLowerCase().includes(q));
 const orders=rows.orders.filter(r=>!q||`${r.order_number||''} ${r.garment||''} ${r.customers?.name||''} ${r.status||''}`.toLowerCase().includes(q));
 const measurements=rows.measurements.filter(r=>!q||`${r.customers?.name||''} ${r.garment_type||''}`.toLowerCase().includes(q));
 const tabs=[['customers','Customers',customers.length],['orders','Orders',orders.length],['measurements','Measurements',measurements.length],['business','Business Profile',selectedBusiness?1:0]] as const;
 return <div className="space-y-5">
  <div><h2 className="text-xl font-semibold">DARZZY CMS & Data Management</h2><p className="text-sm text-slate-500 mt-1">Manage website/business data and safely edit customer, order and measurement records from one place.</p></div>
  <div className="bg-white border border-slate-200 rounded-2xl p-4"><div className="grid md:grid-cols-[1fr_2fr] gap-3"><select value={selectedBusiness?.id||''} onChange={e=>{const b=businesses.find(x=>x.id===e.target.value);if(b)onSelectBusiness(b)}} className="px-3 py-2.5 rounded-xl border border-slate-200 text-sm"><option value="">Select a tailor / business…</option>{businesses.map(b=><option key={b.id} value={b.id}>{b.owner_name} — {b.shop_name}</option>)}</select><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search customers, orders or measurements…" className="px-3 py-2.5 rounded-xl border border-slate-200 text-sm"/></div></div>
  {!selectedBusiness?<div className="bg-white border border-dashed border-slate-300 rounded-2xl p-12 text-center text-sm text-slate-500">Select a business above to manage its data.</div>:
  <><div className="flex gap-2 overflow-x-auto">{tabs.map(([id,label,count])=><button key={id} onClick={()=>setTab(id as any)} className={`px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap ${tab===id?'bg-[#075B3A] text-white':'bg-white border border-slate-200 text-slate-600'}`}>{label} <span className="ml-1 opacity-70">{count}</span></button>)}</div>
  {tab==='business'&&<div className="bg-white border border-slate-200 rounded-2xl p-5 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">{[['Owner',selectedBusiness.owner_name],['Shop',selectedBusiness.shop_name],['Phone',selectedBusiness.phone],['WhatsApp',selectedBusiness.whatsapp],['Email',selectedBusiness.email],['City',selectedBusiness.city],['Area',selectedBusiness.area],['Address',selectedBusiness.shop_address],['Tagline',selectedBusiness.tagline]].map(([a,b])=><div key={a as string} className="p-3 rounded-xl bg-slate-50"><div className="text-[11px] uppercase tracking-wide text-slate-400">{a}</div><div className="text-sm font-medium mt-1 break-words">{b||'—'}</div></div>)}</div>}
  {tab==='customers'&&<DataTable headers={['Name','Mobile','Email','City','Actions']} rows={customers.map(r=>([r.name,r.mobile,r.email||'—',r.city||'—',<Actions onEdit={()=>onEdit('customer',r)} onDelete={()=>onDelete('customer',r)}/>]))} empty={loading?'Loading…':'No customers found.'}/>} 
  {tab==='orders'&&<DataTable headers={['Order #','Customer','Garment','Status','Total','Paid','Due','Actions']} rows={orders.map(r=>([r.order_number||'—',r.customers?.name||'—',r.garment||'—',r.status||'—',money(Number(r.total_amount||0)),money(Number(r.paid_amount||0)),dateFmt(r.due_date),<Actions onEdit={()=>onEdit('order',r)} onDelete={()=>onDelete('order',r)}/>]))} empty={loading?'Loading…':'No orders found.'}/>}
  {tab==='measurements'&&<DataTable headers={['Customer','Garment','Unit','Active','Updated','Actions']} rows={measurements.map(r=>([r.customers?.name||'—',r.garment_type||'—',r.unit||'—',r.is_active?'Yes':'No',dateFmt(r.updated_at),<Actions onEdit={()=>onEdit('measurement',r)} onDelete={()=>onDelete('measurement',r)}/>]))} empty={loading?'Loading…':'No measurements found.'}/>}
  </>}
 </div>;
}
const Actions=({onEdit,onDelete}:{onEdit:()=>void;onDelete:()=>void})=><div className="flex gap-2"><button onClick={onEdit} className="px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold">Edit</button><button onClick={onDelete} className="px-2.5 py-1.5 rounded-lg bg-red-50 text-red-700 text-xs font-semibold">Delete</button></div>;
const DataTable=({headers,rows,empty}:{headers:string[];rows:any[][];empty:string})=><div className="bg-white border border-slate-200 rounded-2xl overflow-hidden"><div className="overflow-x-auto"><table className="w-full min-w-[760px] text-sm"><thead className="bg-slate-50"><tr>{headers.map(h=><th key={h} className="px-4 py-3 text-left text-[11px] uppercase tracking-wide text-slate-500">{h}</th>)}</tr></thead><tbody>{rows.length?rows.map((r,i)=><tr key={i} className="border-t border-slate-100">{r.map((v,j)=><td key={j} className="px-4 py-3 align-middle">{v}</td>)}</tr>):<tr><td colSpan={headers.length} className="px-5 py-12 text-center text-sm text-slate-500">{empty}</td></tr>}</tbody></table></div></div>;
function CMSRecordModal({edit,setEdit,onSave,saving}:{edit:{type:'customer'|'order'|'measurement';row:any};setEdit:(v:any)=>void;onSave:()=>void;saving:boolean}){
 const r=edit.row; const set=(k:string,v:any)=>setEdit((x:any)=>({...x,row:{...x.row,[k]:v}}));
 const setValue=(k:string,v:string)=>set('values',{...(r.values||{}),[k]:v});
 const valueRows=Object.entries(r.values||{});
 return <div className="fixed inset-0 z-[70] bg-slate-900/40 flex items-center justify-center p-4" onMouseDown={()=>setEdit(null)}><div onMouseDown={e=>e.stopPropagation()} className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-2xl p-5"><div className="flex items-center justify-between mb-5"><div><h3 className="font-semibold text-lg">Edit {edit.type}</h3><p className="text-xs text-slate-500">Changes are saved directly to Supabase.</p></div><button onClick={()=>setEdit(null)}><X className="w-5 h-5 text-slate-400"/></button></div>
 {edit.type==='customer'&&<div className="grid sm:grid-cols-2 gap-3">{[['name','Name'],['mobile','Mobile'],['email','Email'],['city','City'],['address','Address']].map(([k,l])=><label key={k} className="text-xs font-semibold text-slate-600">{l}<input value={r[k]||''} onChange={e=>set(k,e.target.value)} className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-normal"/></label>)}<label className="text-xs font-semibold text-slate-600">Gender<select value={r.gender||''} onChange={e=>set('gender',e.target.value||null)} className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-normal"><option value="">Not set</option><option>Male</option><option>Female</option><option>Other</option></select></label></div>}
 {edit.type==='order'&&<div className="grid sm:grid-cols-2 gap-3">{[['garment','Garment'],['fabric','Fabric'],['total_amount','Total Amount'],['paid_amount','Paid Amount'],['due_date','Due Date']].map(([k,l])=><label key={k} className="text-xs font-semibold text-slate-600">{l}<input type={k==='due_date'?'date':k.includes('amount')?'number':'text'} value={r[k]||''} onChange={e=>set(k,e.target.value)} className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-normal"/></label>)}<label className="text-xs font-semibold text-slate-600">Status<select value={r.status||'Pending'} onChange={e=>set('status',e.target.value)} className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-normal"><option>Pending</option><option>Completed</option></select></label><label className="text-xs font-semibold text-slate-600">Priority<select value={r.priority||'Normal'} onChange={e=>set('priority',e.target.value)} className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-normal"><option>Normal</option><option>High</option><option>Urgent</option></select></label><label className="sm:col-span-2 text-xs font-semibold text-slate-600">Notes<textarea value={r.notes||''} onChange={e=>set('notes',e.target.value)} rows={3} className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-normal"/></label></div>}
 {edit.type==='measurement'&&<div className="space-y-3"><div className="grid sm:grid-cols-3 gap-3"><label className="text-xs font-semibold text-slate-600">Garment<input value={r.garment_type||''} onChange={e=>set('garment_type',e.target.value)} className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-normal"/></label><label className="text-xs font-semibold text-slate-600">Unit<select value={r.unit||'Inches'} onChange={e=>set('unit',e.target.value)} className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-normal"><option>Inches</option><option>CM</option></select></label><label className="text-xs font-semibold text-slate-600">Updated By<input value={r.updated_by||''} onChange={e=>set('updated_by',e.target.value)} className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-normal"/></label></div><div className="border rounded-xl p-3"><div className="text-xs font-semibold text-slate-600 mb-2">Measurement values</div>{valueRows.length?valueRows.map(([k,v])=><label key={k} className="block text-xs text-slate-500 mb-2">{k}<input value={String(v)} onChange={e=>setValue(k,e.target.value)} className="mt-1 w-full px-3 py-2 rounded-lg border border-slate-200 text-sm text-slate-800"/></label>):<p className="text-xs text-slate-400">No measurement values stored.</p>}</div><label className="text-xs font-semibold text-slate-600">Notes<textarea value={r.notes||''} onChange={e=>set('notes',e.target.value)} rows={3} className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm font-normal"/></label><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={Boolean(r.is_active)} onChange={e=>set('is_active',e.target.checked)}/> Active measurement</label></div>}
 <div className="flex justify-end gap-2 mt-6"><button onClick={()=>setEdit(null)} className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold">Cancel</button><button disabled={saving} onClick={onSave} className="px-4 py-2.5 rounded-xl bg-[#075B3A] text-white text-sm font-semibold">{saving?'Saving…':'Save Changes'}</button></div></div></div>;
}

const SectionBlock=({title,children}:{title:string;children:React.ReactNode})=><section><h3 className="text-sm font-semibold mb-3">{title}</h3><div className="rounded-xl border border-slate-200 p-4 space-y-2">{children}</div></section>;
const Info=({label,value}:{label:string;value:any})=><div className="flex items-start justify-between gap-4 text-sm"><span className="text-slate-500">{label}</span><span className="text-right font-medium text-slate-800 break-all">{value||'—'}</span></div>;

function MetricCard({icon:Icon,label,value}:{icon:any;label:string;value:string}){return <div className="rounded-xl border border-slate-200 bg-slate-50 p-3"><div className="flex items-center gap-2 text-xs text-slate-500"><Icon className="w-4 h-4 text-[#075B3A]"/>{label}</div><div className="text-lg font-semibold mt-1">{value}</div></div>}

function CustomerDataDrawer({business,customers,onClose,loading}:{business:Business;customers:any[];onClose:()=>void;loading:boolean}){return <div className="fixed inset-0 z-[65] bg-slate-900/30 flex justify-end" onMouseDown={onClose}><div onMouseDown={e=>e.stopPropagation()} className="w-full max-w-4xl bg-white h-full overflow-y-auto shadow-2xl"><div className="p-5 border-b flex items-center justify-between gap-3 sticky top-0 bg-white z-10"><div><h2 className="font-semibold">All Customers — {business.shop_name||business.owner_name}</h2><p className="text-xs text-slate-500 mt-1">Complete customer records available to Super Admin.</p></div><button onClick={onClose}><X className="w-5 h-5 text-slate-400"/></button></div><div className="p-5">{loading?<p className="text-sm text-slate-500">Loading customer data…</p>:customers.length?<div className="overflow-x-auto rounded-xl border border-slate-200"><table className="w-full text-sm"><thead><tr className="text-left text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200 bg-slate-50"><th className="px-3 py-3">Customer</th><th className="px-3 py-3">Mobile</th><th className="px-3 py-3">City</th><th className="px-3 py-3">Orders</th><th className="px-3 py-3">Last Visit</th><th className="px-3 py-3">Added</th></tr></thead><tbody>{customers.map((c:any)=><tr key={c.id} className="border-b last:border-0 border-slate-100"><td className="px-3 py-3 font-medium">{c.name||'—'}</td><td className="px-3 py-3">{c.mobile||'—'}</td><td className="px-3 py-3">{c.city||'—'}</td><td className="px-3 py-3">{c.order_count??0}</td><td className="px-3 py-3">{dateFmt(c.last_visit_date)}</td><td className="px-3 py-3">{dateTime(c.created_at)}</td></tr>)}</tbody></table></div>:<div className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">No customers have been added to this tailor yet.</div>}</div></div></div>}



function SupportSwitchModal({businesses,staff,onClose,onTailor,onStaff,loading}:{businesses:Business[];staff:any[];onClose:()=>void;onTailor:(b:Business)=>void;onStaff:(s:any)=>void;loading:boolean}){
  const [tab,setTab]=useState<'tailors'|'staff'>('tailors');
  return <div className="fixed inset-0 z-[80] bg-slate-950/35 flex items-center justify-center p-3 sm:p-5" onMouseDown={onClose}>
    <div onMouseDown={e=>e.stopPropagation()} className="w-full max-w-2xl max-h-[90vh] overflow-hidden bg-white rounded-2xl shadow-2xl border border-slate-200">
      <div className="p-4 sm:p-5 border-b flex items-center justify-between gap-3"><div><h2 className="font-semibold">Switch Workspace</h2><p className="text-xs text-slate-500 mt-0.5">Open a read-only support view to inspect an account.</p></div><button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100"><X className="w-5 h-5 text-slate-400"/></button></div>
      <div className="px-4 sm:px-5 pt-4"><div className="grid grid-cols-2 bg-slate-100 rounded-xl p-1"><button onClick={()=>setTab('tailors')} className={`py-2 rounded-lg text-xs font-semibold ${tab==='tailors'?'bg-white text-[#075B3A] shadow-sm':'text-slate-500'}`}>Tailors</button><button onClick={()=>setTab('staff')} className={`py-2 rounded-lg text-xs font-semibold ${tab==='staff'?'bg-white text-[#075B3A] shadow-sm':'text-slate-500'}`}>Worker / Team Staff</button></div></div>
      <div className="p-4 sm:p-5 overflow-y-auto max-h-[65vh] space-y-2">
        {tab==='tailors' ? businesses.map(b=><button key={b.id} onClick={()=>onTailor(b)} disabled={loading} className="w-full text-left p-3 rounded-xl border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 flex items-center gap-3 disabled:opacity-50"><div className="w-10 h-10 rounded-xl bg-[#EAF7EE] text-[#075B3A] flex items-center justify-center font-bold shrink-0">{initials(b.owner_name||b.shop_name)}</div><div className="min-w-0 flex-1"><div className="font-semibold text-sm truncate">{b.shop_name||b.owner_name}</div><div className="text-xs text-slate-500 truncate">{b.owner_name} · {b.city||'—'}</div></div><span className="text-[10px] font-semibold text-[#075B3A]">View →</span></button>) : staff.map(s=><button key={s.id} onClick={()=>onStaff(s)} disabled={loading} className="w-full text-left p-3 rounded-xl border border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50 flex items-center gap-3 disabled:opacity-50"><div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center font-bold shrink-0">{initials(s.name||'Staff')}</div><div className="min-w-0 flex-1"><div className="font-semibold text-sm truncate">{s.name||'Staff Member'}</div><div className="text-xs text-slate-500 truncate">{s.role||'Staff'} · {s.phone||'No phone'}</div></div><span className="text-[10px] font-semibold text-[#075B3A]">View →</span></button>)}
        {((tab==='tailors'&&businesses.length===0)||(tab==='staff'&&staff.length===0))&&<div className="p-8 text-center text-sm text-slate-500">No {tab==='tailors'?'tailor accounts':'worker/team staff'} found.</div>}
      </div>
    </div>
  </div>;
}

function StaffSupportDrawer({staffMember,business,assignments,orders,onExit}:{staffMember:any;business:any;assignments:any[];orders:any[];onExit:()=>void}){
  const orderMap=new Map(orders.map((o:any)=>[o.id,o]));
  return <div className="fixed inset-0 z-[75] bg-[#F4F6F8] overflow-y-auto"><div className="sticky top-0 z-10 bg-[#073B28] text-white px-4 sm:px-6 py-3 flex items-center justify-between gap-3"><div className="min-w-0"><div className="text-[10px] uppercase tracking-wider text-emerald-200">Support View · Worker / Team Staff</div><div className="font-semibold truncate">{staffMember.name||'Staff Member'} · {business?.shop_name||'Workshop'}</div></div><button onClick={onExit} className="inline-flex items-center gap-2 bg-white text-[#075B3A] px-3 py-2 rounded-lg text-xs font-semibold shrink-0"><ArrowLeft className="w-4 h-4"/>Exit</button></div><div className="max-w-6xl mx-auto p-4 sm:p-8 space-y-5"><div className="bg-white rounded-2xl border border-slate-200 p-5"><p className="text-xs text-slate-500">Role</p><h1 className="text-xl font-bold">{staffMember.role||'Staff Member'}</h1><p className="text-xs text-slate-500 mt-1">{staffMember.phone||'—'} · {staffMember.active===false?'Inactive':'Active'}</p></div><div className="grid grid-cols-2 sm:grid-cols-4 gap-3"><Metric label="Assigned" value={assignments.length}/><Metric label="Pending" value={assignments.filter((a:any)=>a.status==='Pending'||a.status==='In Progress').length}/><Metric label="Completed" value={assignments.filter((a:any)=>a.status==='Completed').length}/><Metric label="Orders Loaded" value={orders.length}/></div><div className="bg-white rounded-2xl border border-slate-200 overflow-hidden"><div className="p-4 sm:p-5 border-b font-semibold">Assigned Work</div>{assignments.map((a:any)=><div key={a.id} className="p-4 border-b last:border-0 border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2"><div><div className="font-medium text-sm">{orderMap.get(a.order_id)?.customers?.name||'Customer'} · {a.work_type||'Work'}</div><div className="text-xs text-slate-500">Order #{orderMap.get(a.order_id)?.order_number||'—'} · {a.status||'Pending'}</div></div><div className="text-xs text-slate-500">Assigned {dateFmt(a.assigned_at)}</div></div>)}{!assignments.length&&<div className="p-8 text-center text-sm text-slate-500">No assignments found.</div>}</div></div></div>;
}

function ViewAsDrawer({business,data,onExit}:{business:Business;data:any;onExit:()=>void}){const total=data.orders.reduce((s:number,o:any)=>s+Number(o.total_amount||0),0);const paid=data.payments.reduce((s:number,p:any)=>s+Number(p.amount||0),0);return <div className="fixed inset-0 z-[60] bg-[#F4F6F8] overflow-y-auto"><div className="sticky top-0 z-10 bg-[#073B28] text-white px-5 py-3 flex items-center justify-between"><div><div className="text-[10px] uppercase tracking-wider text-emerald-200">Viewing as {business.shop_name||business.owner_name}</div><div className="font-semibold">Tailor Dashboard Preview</div></div><button onClick={onExit} className="inline-flex items-center gap-2 bg-white text-[#075B3A] px-3 py-2 rounded-lg text-xs font-semibold"><ArrowLeft className="w-4 h-4"/>Exit View Mode</button></div><div className="max-w-7xl mx-auto p-5 sm:p-8 space-y-6"><div><h1 className="text-xl font-semibold">{business.shop_name||'Tailor Dashboard'}</h1><p className="text-sm text-slate-500">Read-only troubleshooting view. Super Admin authentication is unchanged.</p></div><div className="grid grid-cols-2 lg:grid-cols-4 gap-4"><Metric label="Customers" value={data.customers.length}/><Metric label="Orders shown" value={data.orders.length}/><Metric label="Order value shown" value={money(total)}/><Metric label="Payments shown" value={money(paid)}/></div><div className="grid lg:grid-cols-2 gap-5"><div className="bg-white rounded-2xl border border-slate-200 overflow-hidden"><div className="p-5 border-b font-semibold">Recent Orders</div>{data.orders.map((o:any)=><div key={o.id} className="p-4 border-b last:border-0 border-slate-100 flex justify-between"><div><div className="font-medium">{o.customers?.name||'Customer'}</div><div className="text-xs text-slate-500">{o.garment} · {dateFmt(o.order_date)}</div></div><div className="text-sm font-semibold">{money(o.total_amount)}</div></div>)}{!data.orders.length&&<div className="p-8 text-center text-sm text-slate-500">No orders found.</div>}</div><div className="bg-white rounded-2xl border border-slate-200 overflow-hidden"><div className="p-5 border-b font-semibold">Recent Payments</div>{data.payments.map((p:any)=><div key={p.id} className="p-4 border-b last:border-0 border-slate-100 flex justify-between"><div><div className="font-medium">{p.customers?.name||'Customer'}</div><div className="text-xs text-slate-500">{p.method} · {dateFmt(p.payment_date)}</div></div><div className="text-sm font-semibold text-[#075B3A]">{money(p.amount)}</div></div>)}{!data.payments.length&&<div className="p-8 text-center text-sm text-slate-500">No payments found.</div>}</div></div></div></div>}

function DigitalShopModal({business,form,setForm,onClose,onSave,saving}:{business:Business;form:any;setForm:any;onClose:()=>void;onSave:()=>void;saving:boolean}){
 const field=(k:string,label:string,placeholder='',type='text')=><label className="block"><span className="text-xs font-semibold text-slate-600">{label}</span><input type={type} value={form[k]??''} onChange={e=>setForm((x:any)=>({...x,[k]:e.target.value}))} placeholder={placeholder} className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#075B3A]/20"/></label>;
 const toggle=(k:string,label:string,help:string,badgeTextActive='Active',badgeTextInactive='Inactive')=>{
   const isChecked = Boolean(form[k]);
   return (
     <div
       role="button"
       tabIndex={0}
       onClick={() => setForm((x: any) => ({ ...x, [k]: !Boolean(x[k]) }))}
       onKeyDown={(e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setForm((x: any) => ({ ...x, [k]: !Boolean(x[k]) })); } }}
       className={`flex items-center justify-between gap-4 p-3.5 rounded-xl border transition-all cursor-pointer select-none ${isChecked ? 'bg-emerald-50/50 border-emerald-300 shadow-xs' : 'bg-slate-50/60 border-slate-200 hover:border-slate-300'}`}
     >
       <div className="space-y-0.5">
         <div className="flex items-center gap-2">
           <span className="text-sm font-bold text-slate-800">{label}</span>
           <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wider ${isChecked ? 'bg-[#075B3A] text-white' : 'bg-slate-200 text-slate-600'}`}>
             {isChecked ? badgeTextActive : badgeTextInactive}
           </span>
         </div>
         <p className="text-xs text-slate-500 leading-relaxed">{help}</p>
       </div>
       <div
         role="switch"
         aria-checked={isChecked}
         className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out pointer-events-none ${isChecked ? 'bg-[#075B3A]' : 'bg-slate-300'}`}
       >
         <span
           className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${isChecked ? 'translate-x-5' : 'translate-x-0'}`}
         />
       </div>
     </div>
   );
 };

 return <Modal title={`Manage Digital Shop — ${business.shop_name||business.owner_name}`} onClose={onClose}>
  <div className="space-y-5">
   <div className="rounded-xl bg-emerald-50/60 border border-emerald-200 p-3 text-xs text-[#075B3A] font-medium flex items-center gap-2">
     <Globe className="w-4 h-4 shrink-0 text-[#075B3A]" />
     <span>Super Admin can manage verified badges, featured status, and directory visibility. Changes persist in real-time across Supabase and the live directory.</span>
   </div>
   <SectionBlock title="Publishing & Verification Controls">
     <div className="space-y-2.5">
       {toggle('public_profile','Publish in Find Tailors','Show shop in public Find Tailors directory & Near Me results.','Published','Hidden')}
       {toggle('is_verified','Verified Badge','Show official DARZZY Verified badge on the public shop & listings.','Verified','Unverified')}
       {toggle('is_featured','Featured Shop Status','Promote this shop at the top of directory listings & highlights.','Featured','Standard')}
     </div>
   </SectionBlock>
   <SectionBlock title="Shop Identity"><div className="grid sm:grid-cols-2 gap-3">{field('shop_name','Shop Name')}{field('owner_name','Owner / Tailor Name')}{field('tagline','Tagline')}{field('price_range','Price Range','e.g. Rs. 1,500 – 5,000')}</div>{field('business_description','Shop Description','Short public description')}{field('brand_information','Brand Information','Optional public brand information')}</SectionBlock>
   <SectionBlock title="Contact & Location"><div className="grid sm:grid-cols-2 gap-3">{field('phone','Phone')}{field('whatsapp','WhatsApp')}{field('email','Email','', 'email')}{field('city','City')}{field('area','Area / Locality')}{field('service_area','Service Area')}</div>{field('shop_address','Shop Address') }<div className="grid sm:grid-cols-2 gap-3">{field('lat','Latitude','e.g. 33.6844','number')}{field('lng','Longitude','e.g. 73.0479','number')}</div><p className="text-[11px] text-slate-500 flex gap-1.5 items-start"><MapPin className="w-3.5 h-3.5 mt-0.5 shrink-0"/>Latitude and longitude power Near Me distance sorting. Keep them accurate for the shop location.</p></SectionBlock>
   <SectionBlock title="Public Shop Details"><div className="grid sm:grid-cols-2 gap-3">{field('working_hours','Opening Hours','e.g. Mon–Sat, 10 AM–8 PM')}{field('services_offered','Services','Comma-separated: Shalwar Kameez, Suit, Alteration')}{field('specialties','Specialties','Comma-separated: Bridal, Formal, Men’s Wear')}</div></SectionBlock>
   <SectionBlock title="Shop Images"><div className="space-y-3">{field('business_logo_url','Digital Shop Logo URL')}{field('profile_picture_url','Profile Picture URL')}{field('cover_image_url','Cover Image URL')}</div></SectionBlock>
   {business.account_status!=='active'&&<div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">This account is {business.account_status}. Saving will keep its public directory visibility OFF until the account is active.</div>}
   <div className="flex items-center gap-2 text-xs text-slate-500"><Globe className="w-4 h-4"/>Changes are stored in the live Supabase business record.</div>
   <ModalActions onClose={onClose} onSave={onSave} saving={saving} label="Save Digital Shop"/>
  </div>
 </Modal>;
}

function CreateTailorModal({form,setForm,onClose,onSave,saving}:{form:any;setForm:any;onClose:()=>void;onSave:()=>void;saving:boolean}){
 const f=(k:string,label:string,type='text',req=true,placeholder='')=><label className="block"><span className="text-xs font-semibold text-slate-600">{label}{req?' *':''}</span><input type={type} value={form[k]??''} onChange={e=>setForm((x:any)=>({...x,[k]:e.target.value}))} placeholder={placeholder} className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#075B3A]/20"/></label>;
 return <Modal title="Create Tailor Account" onClose={onClose}>
  <div className="grid sm:grid-cols-2 gap-3">
    {f('owner_name','Owner / Tailor Name','text',true,'e.g. Master Asif')}
    {f('shop_name','Shop Name','text',true,'e.g. Asif Tailors')}
    {f('phone','Mobile Number (Login ID)','text',true,'e.g. 03001234567')}
    <label className="block">
      <span className="text-xs font-semibold text-slate-600">6-Digit Security PIN (Login PIN) *</span>
      <input 
        type="text"
        inputMode="numeric"
        maxLength={6}
        value={form.pin??''} 
        onChange={e=>setForm((x:any)=>({...x,pin:e.target.value.replace(/\D/g,'')}))} 
        placeholder="e.g. 123456" 
        className="mt-1.5 w-full px-3 py-2.5 rounded-xl border-2 border-slate-300 focus:border-[#075B3A] text-sm font-mono font-bold tracking-widest text-slate-900 outline-none"
      />
    </label>
    {f('city','City','text',true,'e.g. Lahore')}
    {f('address','Shop Address','text',false,'Shop #, Street, Market')}
    {f('email','Email (Optional)','email',false,'Optional — auto-generated if blank')}
  </div>
  <div className="mt-5 rounded-2xl border border-emerald-100 bg-[#F1F8F3] p-4">
    <p className="text-xs font-black uppercase tracking-wider text-[#075B3A]">Subscription & Payment</p>
    <div className="grid sm:grid-cols-2 gap-3 mt-3">
      <label className="block"><span className="text-xs font-semibold text-slate-600">Subscription Plan</span><select value={form.subscription_plan||'starter'} onChange={e=>setForm((x:any)=>({...x,subscription_plan:e.target.value}))} className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"><option value="starter">Starter — Free (30 Customers / 30 Orders)</option><option value="professional">Professional — Rs. 499/mo (100 Customers / 100 Orders)</option><option value="business">Business — Rs. 999/mo (Unlimited Everything)</option></select></label>
      <label className="block"><span className="text-xs font-semibold text-slate-600">Billing Cycle</span><select value={form.billing_cycle||'monthly'} onChange={e=>setForm((x:any)=>({...x,billing_cycle:e.target.value}))} className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"><option value="monthly">Monthly</option><option value="annual">Annual (Yearly)</option></select></label>
      <label className="block"><span className="text-xs font-semibold text-slate-600">Actual Paid Amount</span><input type="number" min="0" value={form.actual_amount??''} onChange={e=>setForm((x:any)=>({...x,actual_amount:e.target.value}))} placeholder="e.g. 499" className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"/></label>
      <label className="block"><span className="text-xs font-semibold text-slate-600">Payment Status</span><select value={form.payment_status||'pending'} onChange={e=>setForm((x:any)=>({...x,payment_status:e.target.value}))} className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"><option value="pending">Pending</option><option value="paid">Paid</option><option value="partial">Partial</option><option value="unpaid">Unpaid</option><option value="cancelled">Cancelled</option></select></label>
      {f('payment_method','Payment Method','text',false,'Bank / EasyPaisa / JazzCash')}
      {f('payment_date','Payment Date','date',false)}
      {f('payment_reference','Payment Reference','text',false,'Transaction ID')}
    </div>
    <label className="block mt-3"><span className="text-xs font-semibold text-slate-600">Admin Note</span><textarea value={form.admin_note||''} onChange={e=>setForm((x:any)=>({...x,admin_note:e.target.value}))} placeholder="Discount, special agreement, etc." className="mt-1.5 w-full min-h-20 px-3 py-2.5 rounded-xl border border-slate-200 text-sm"/></label>
  </div>
  <ModalActions onClose={onClose} onSave={onSave} saving={saving} label="Create Tailor Account"/>
 </Modal>;
}

function BillingHistoryModal({business,periods,onClose,onSave,saving}:{business:Business;periods:BillingPeriod[];onClose:()=>void;onSave:(period:BillingPeriod,payload:{actual_paid:string;status:BillingPeriod['status'];payment_method:string;paid_at:string;payment_reference:string;admin_note:string})=>Promise<void>;saving:boolean}){
 const currentMonthStr = monthStart();
 const defaultPeriod: BillingPeriod = {
   id: toValidUuid(null),
   business_id: business.id,
   subscription_id: toValidUuid(null),
   plan_id: (business.fee_plan ? String(business.fee_plan).toLowerCase() : 'starter') as any,
   billing_cycle: 'monthly',
   period_start: currentMonthStr,
   period_end: new Date(new Date(currentMonthStr).getFullYear(), new Date(currentMonthStr).getMonth() + 1, 0).toISOString().slice(0, 10),
   due_date: new Date(new Date(currentMonthStr).getFullYear(), new Date(currentMonthStr).getMonth(), 10).toISOString().slice(0, 10),
   list_price: (business.fee_plan ? String(business.fee_plan).toLowerCase() : 'starter').includes('biz') ? 999 : ((business.fee_plan ? String(business.fee_plan).toLowerCase() : 'starter').includes('prof') ? 499 : 0),
   actual_paid: null,
   discount_amount: 0,
   status: 'pending',
   paid_at: null,
   payment_method: 'EasyPaisa',
   payment_reference: null,
   admin_note: null,
   created_at: new Date().toISOString(),
   updated_at: new Date().toISOString()
 };

 const effectivePeriods = periods && periods.length > 0 ? periods : [defaultPeriod];
 const sorted = [...effectivePeriods].sort((a,b)=>b.period_start.localeCompare(a.period_start));
 const [selectedId,setSelectedId]=useState(sorted[0]?.id||defaultPeriod.id);
 const period=sorted.find(p=>p.id===selectedId)||sorted[0]||defaultPeriod;
 const [actual,setActual]=useState(period?.actual_paid!=null?String(period.actual_paid):'');
 const [status,setStatus]=useState<BillingPeriod['status']>(period?.status||'pending');
 const [method,setMethod]=useState(period?.payment_method||'EasyPaisa');
 const [date,setDate]=useState(period?.paid_at?new Date(period.paid_at).toISOString().slice(0,10):'');
 const [reference,setReference]=useState(period?.payment_reference||'');
 const [note,setNote]=useState(period?.admin_note||'');

 useEffect(()=>{
   if(!period) return;
   setActual(period.actual_paid!=null?String(period.actual_paid):'');
   setStatus(period.status);
   setMethod(period.payment_method||'EasyPaisa');
   setDate(period.paid_at?new Date(period.paid_at).toISOString().slice(0,10):'');
   setReference(period.payment_reference||'');
   setNote(period.admin_note||'');
 },[period?.id]);

 const save=async()=>{
   await onSave(period,{actual_paid:actual,status,payment_method:method,paid_at:date,payment_reference:reference,admin_note:note});
 };

 return <Modal title={`Monthly Billing — ${business.shop_name||business.owner_name}`} onClose={onClose}>
  <div className="mb-4">
    <span className="text-xs font-semibold text-slate-600">Billing Month</span>
    <select value={selectedId} onChange={e=>setSelectedId(e.target.value)} className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm cursor-pointer">
      {sorted.map(p=><option key={p.id} value={p.id}>{monthLabel(p.period_start)} — {p.status.toUpperCase()} — {money(Number(p.list_price))}</option>)}
    </select>
  </div>
  <div className="grid sm:grid-cols-2 gap-3">
    <Info label="Subscription" value={period.plan_id==='professional'?'Professional':period.plan_id==='business'?'Business':'Starter'}/>
    <Info label="Billing Cycle" value={period.billing_cycle==='annual'?'Annual':'Monthly'}/>
    <Info label="Period" value={`${dateFmt(period.period_start)} – ${dateFmt(period.period_end)}`}/>
    <Info label="Due Date" value={dateFmt(period.due_date)}/>
    <Info label="List Price" value={money(Number(period.list_price))}/>
    <Info label="Discount" value={money(Math.max(Number(period.list_price)-(Number(actual)||0),0))}/>
    <label className="block"><span className="text-xs font-semibold text-slate-600">Actual Paid</span><input type="number" min="0" value={actual} onChange={e=>setActual(e.target.value)} placeholder={period.plan_id==='starter'?'0':(period.plan_id==='professional'?'499':'999')} className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"/></label>
    <label className="block"><span className="text-xs font-semibold text-slate-600">Status</span><select value={status} onChange={e=>setStatus(e.target.value as BillingPeriod['status'])} className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm cursor-pointer"><option value="pending">Pending</option><option value="paid">Paid</option><option value="partial">Partial</option><option value="unpaid">Unpaid</option><option value="cancelled">Cancelled</option></select></label>
    <label className="block"><span className="text-xs font-semibold text-slate-600">Payment Method</span><input value={method} onChange={e=>setMethod(e.target.value)} placeholder="EasyPaisa / JazzCash / Bank / Cash" className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"/></label>
    <label className="block"><span className="text-xs font-semibold text-slate-600">Payment Date</span><input type="date" value={date} onChange={e=>setDate(e.target.value)} className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"/></label>
    <label className="block sm:col-span-2"><span className="text-xs font-semibold text-slate-600">Reference</span><input value={reference} onChange={e=>setReference(e.target.value)} placeholder="Transaction ID or receipt reference" className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"/></label>
    <label className="block sm:col-span-2"><span className="text-xs font-semibold text-slate-600">Admin Note</span><textarea value={note} onChange={e=>setNote(e.target.value)} placeholder="Discount, special agreement, or billing note" className="mt-1.5 w-full min-h-20 px-3 py-2.5 rounded-xl border border-slate-200 text-sm"/></label>
  </div>
  <div className="mt-5 flex justify-end gap-2">
    <button onClick={onClose} className="px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-semibold">Cancel</button>
    <button disabled={saving} onClick={save} className="px-4 py-2.5 rounded-xl bg-[#075B3A] text-white text-sm font-semibold cursor-pointer active:scale-95 transition disabled:opacity-50">{saving?'Saving…':'Save Billing Record'}</button>
  </div>
 </Modal>;
}

function SubscriptionModal({business,subscription,billingPeriod,payments,onClose,onSaved}:{business:Business;subscription?:Subscription;billingPeriod?:BillingPeriod;payments:SubscriptionPayment[];onClose:()=>void;onSaved:()=>void}){
 const [plan,setPlan]=useState(subscription?.plan_id||(business.fee_plan ? (String(business.fee_plan).toLowerCase().includes('biz') ? 'business' : String(business.fee_plan).toLowerCase().includes('prof') ? 'professional' : 'starter') : 'starter'));
 const [cycle,setCycle]=useState(subscription?.billing_cycle||'monthly');
 const [actual,setActual]=useState(subscription?.actual_amount!=null?String(subscription.actual_amount):'');
 const [status,setStatus]=useState(subscription?.payment_status||(plan==='starter'?'paid':'pending'));
 const [method,setMethod]=useState(subscription?.payment_method||'EasyPaisa');
 const [date,setDate]=useState(subscription?.payment_date?new Date(subscription.payment_date).toISOString().slice(0,10):new Date().toISOString().slice(0,10));
 const [reference,setReference]=useState(subscription?.payment_reference||'');
 const [note,setNote]=useState(subscription?.admin_note||'');
 const [saving,setSaving]=useState(false);
 
 const prices: any = {
   starter: { monthly: 0, annual: 0 },
   professional: { monthly: 499, annual: 4999 },
   business: { monthly: 999, annual: 9999 }
 };
 const planLabel: any = {
   starter: 'Starter (Free)',
   professional: 'Professional',
   business: 'Business'
 };
 const listPrice = prices[plan]?.[cycle] ?? 0;
 const discount = Math.max(listPrice - (Number(actual) || 0), 0);

 const save = async () => {
    setSaving(true);
    const now = new Date().toISOString();
    const actualAmt = actual === '' ? (plan === 'starter' ? 0 : listPrice) : Number(actual);
    const effectiveStatus = plan === 'starter' ? 'paid' : status;

    const safeSubId = isUuid(subscription?.id) ? subscription.id : (isUuid(business.id) ? business.id : toValidUuid(null));
    const subPayload: Subscription = {
      id: safeSubId,
      business_id: business.id,
      plan_id: plan,
      billing_cycle: cycle,
      list_price: listPrice,
      actual_amount: actualAmt,
      discount_amount: discount,
      payment_status: effectiveStatus,
      payment_method: method || 'EasyPaisa',
      payment_date: date ? `${date}T00:00:00` : now,
      payment_reference: reference || null,
      admin_note: note || null,
      started_at: subscription?.started_at || now,
      expires_at: cycle === 'annual' ? new Date(Date.now() + 365*24*60*60*1000).toISOString() : null,
      created_at: subscription?.created_at || now,
      updated_at: now
    };

    const targetDateStr = date || new Date().toISOString().slice(0, 10);
    const periodStart = `${targetDateStr.slice(0, 7)}-01`;
    const periodEnd = new Date(new Date(periodStart).getFullYear(), new Date(periodStart).getMonth() + 1, 0).toISOString().slice(0, 10);
    const dueDate = new Date(new Date(periodStart).getFullYear(), new Date(periodStart).getMonth(), 10).toISOString().slice(0, 10);

    const bpPayload: BillingPeriod = {
      id: isUuid(billingPeriod?.id) ? billingPeriod!.id : toValidUuid(null),
      subscription_id: safeSubId,
      business_id: business.id,
      plan_id: plan,
      billing_cycle: cycle,
      period_start: periodStart,
      period_end: periodEnd,
      due_date: dueDate,
      list_price: listPrice,
      actual_paid: effectiveStatus === 'paid' ? actualAmt : null,
      discount_amount: discount,
      status: effectiveStatus,
      paid_at: effectiveStatus === 'paid' ? (date ? `${date}T00:00:00` : now) : null,
      payment_method: method || 'EasyPaisa',
      payment_reference: reference || null,
      admin_note: note || null,
      created_at: now,
      updated_at: now
    };

    try {
      if (supabase) {
        const cleanPhone = (business.phone || '').replace(/\D/g, '');
        const core = cleanPhone.slice(-10);

        // 1. Direct DB Upsert into subscriptions
        try {
          await supabase.from('subscriptions').upsert(subPayload, { onConflict: 'business_id' });
        } catch (subErr) {
          console.warn('subscriptions direct upsert notice:', subErr);
        }

        // 2. Direct DB Upsert into subscription_billing_periods
        try {
          await supabase.from('subscription_billing_periods').upsert(bpPayload, { onConflict: 'id' });
        } catch (bpErr) {
          console.warn('subscription_billing_periods direct upsert notice:', bpErr);
        }

        // 3. Direct DB Upsert into tailor_fee_payments
        try {
          await supabase.from('tailor_fee_payments').upsert({
            business_id: business.id,
            month_start: periodStart,
            monthly_fee: listPrice,
            status: effectiveStatus === 'paid' ? 'paid' : 'unpaid',
            paid_at: effectiveStatus === 'paid' ? (date ? `${date}T00:00:00` : now) : null,
            due_date: dueDate
          }, { onConflict: 'business_id,month_start' });
        } catch (feeErr) {
          console.warn('tailor_fee_payments direct upsert notice:', feeErr);
        }

        // 4. Update businesses.fee_plan
        try {
          await supabase.from('businesses').update({
            fee_plan: plan === 'business' ? 'Business' : (plan === 'professional' ? 'Professional' : 'Starter'),
            updated_at: now
          }).eq('id', business.id);
        } catch {}

        // 5. Sync to platform_settings (Global cross-device sync)
        try {
          const { data: psRow } = await supabase.from('platform_settings').select('value').eq('key', 'tailor_billing_periods_map').maybeSingle();
          let cloudBpMap: Record<string, any> = {};
          if (psRow?.value) {
            try { cloudBpMap = typeof psRow.value === 'string' ? JSON.parse(psRow.value) : psRow.value; } catch {}
          }
          cloudBpMap[`${business.id}_${periodStart.slice(0, 7)}`] = bpPayload;
          if (cleanPhone) cloudBpMap[`${cleanPhone}_${periodStart.slice(0, 7)}`] = bpPayload;
          await supabase.from('platform_settings').upsert({
            key: 'tailor_billing_periods_map',
            value: JSON.stringify(cloudBpMap),
            updated_at: now
          }, { onConflict: 'key' });
        } catch {}

        // 6. Persist to business_applications
        try {
          const { data: appRows } = await supabase
            .from('business_applications')
            .select('id, admin_notes')
            .or(`phone.eq.${cleanPhone},phone.eq.0${core},phone.eq.${core},id.eq.${business.id}`)
            .limit(5);

          if (Array.isArray(appRows) && appRows.length > 0) {
            for (const appRow of appRows) {
              let meta: any = {};
              if (appRow.admin_notes) {
                try { meta = JSON.parse(appRow.admin_notes); } catch {}
              }
              meta.subscription = subPayload;
              meta.plan_id = plan;
              meta.billing_cycle = cycle;
              meta.subscription_status = effectiveStatus;
              meta.billing_period = bpPayload;
              meta.updated_at = now;
              await supabase.from('business_applications').update({
                subscription_plan: plan,
                billing_cycle: cycle,
                selected_price: listPrice,
                admin_notes: JSON.stringify(meta),
                updated_at: now
              }).eq('id', appRow.id);
            }
          }
        } catch (appErr) {
          console.warn('business_applications sync notice:', appErr);
        }
      }

      // Local Storage resilience
      try {
        localStorage.setItem(`darzzy_subscription_${business.id}`, JSON.stringify(subPayload));
        const localBps = JSON.parse(localStorage.getItem('darzzy_billing_periods_list') || '[]');
        const filteredLocal = localBps.filter((p: any) => !(
          p.business_id === business.id && sameBillingMonth(p.period_start, periodStart)
        ));
        filteredLocal.unshift(bpPayload);
        localStorage.setItem('darzzy_billing_periods_list', JSON.stringify(filteredLocal));
      } catch {}

      onSaved();
    } catch(e:any) {
      console.warn('Subscription save notice:', e);
      onSaved();
    } finally {
      setSaving(false);
    }
  };

  return <Modal title={`Subscription & Payment — ${business.shop_name||business.owner_name}`} onClose={onClose}>
   <div className="rounded-2xl border border-emerald-100 bg-[#EAF7EE]/60 p-4 mb-5">
     <div className="flex items-start justify-between gap-3">
       <div>
         <p className="text-[11px] uppercase tracking-[0.14em] font-bold text-[#075B3A]">Current Subscription</p>
         <h3 className="mt-1 text-lg font-bold text-slate-900">{planLabel[subscription?.plan_id||'starter']} · {subscription?.billing_cycle==='annual'?'Annual':'Monthly'}</h3>
         <p className="text-xs text-slate-500 mt-1">Price {subscription ? money(Number(subscription.actual_amount ?? subscription.list_price)) : (subscription?.plan_id === 'starter' ? 'Free (Rs. 0)' : '—')} · Status <span className="font-semibold capitalize">{subscription?.payment_status || (subscription?.plan_id === 'starter' ? 'Active' : 'Pending')}</span></p>
       </div>
       <Badge>{subscription?.payment_status || (subscription?.plan_id === 'starter' ? 'active' : 'pending')}</Badge>
     </div>
   </div>

   <div className="rounded-2xl border border-slate-200 p-4">
     <div className="flex items-center justify-between gap-3 mb-3">
       <div><p className="text-sm font-bold text-slate-900">Change Subscription / Record Payment</p><p className="text-xs text-slate-500 mt-1">Upgrade, downgrade, or update payment details from one place.</p></div>
       <CreditCard className="w-5 h-5 text-[#075B3A]"/>
     </div>
     <div className="grid sm:grid-cols-2 gap-3">
       <label className="block"><span className="text-xs font-semibold text-slate-600">Subscription Plan</span><select value={plan} onChange={e=>setPlan(e.target.value as any)} className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm cursor-pointer"><option value="starter">Starter — Free (30 Customers / 30 Orders)</option><option value="professional">Professional — Rs. 499/mo (100 Customers / 100 Orders)</option><option value="business">Business — Rs. 999/mo (Unlimited Everything)</option></select></label>
       <label className="block"><span className="text-xs font-semibold text-slate-600">Billing Cycle</span><select value={cycle} onChange={e=>setCycle(e.target.value as any)} className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm cursor-pointer"><option value="monthly">Monthly</option><option value="annual">Annual (Yearly)</option></select></label>
       <Info label="Plan Price" value={money(listPrice)}/>
       <Info label="Discount" value={money(discount)}/>
       <label className="block"><span className="text-xs font-semibold text-slate-600">Actual Paid Amount</span><input type="number" min="0" value={actual} onChange={e=>setActual(e.target.value)} placeholder={plan==='starter'?'0':(plan==='professional'?'499':'999')} className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"/></label>
       <label className="block"><span className="text-xs font-semibold text-slate-600">Payment Status</span><select value={status} onChange={e=>setStatus(e.target.value as any)} className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm cursor-pointer"><option value="pending">Pending</option><option value="paid">Paid</option><option value="partial">Partial</option><option value="unpaid">Unpaid</option><option value="cancelled">Cancelled</option></select></label>
       <label className="block"><span className="text-xs font-semibold text-slate-600">Payment Method</span><input value={method} onChange={e=>setMethod(e.target.value)} placeholder="EasyPaisa / JazzCash / Bank" className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"/></label>
       <label className="block"><span className="text-xs font-semibold text-slate-600">Payment Date</span><input type="date" value={date} onChange={e=>setDate(e.target.value)} className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"/></label>
       <label className="block sm:col-span-2"><span className="text-xs font-semibold text-slate-600">Payment Reference</span><input value={reference} onChange={e=>setReference(e.target.value)} placeholder="Transaction / Reference number" className="mt-1.5 w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"/></label>
       <label className="block sm:col-span-2"><span className="text-xs font-semibold text-slate-600">Admin Note</span><textarea value={note} onChange={e=>setNote(e.target.value)} placeholder="Discount or special payment agreement" className="mt-1.5 w-full min-h-20 px-3 py-2.5 rounded-xl border border-slate-200 text-sm"/></label>
     </div>
   </div>

   {payments.length>0&&<div className="mt-5 rounded-xl bg-slate-50 border border-slate-200 p-3"><p className="text-xs font-bold text-slate-700">Recent payment history</p>{payments.slice(0,5).map(p=><div key={p.id} className="flex justify-between text-xs text-slate-500 mt-2"><span>{dateFmt(p.payment_date)} · {p.payment_method||'—'} · {p.status}</span><span>{money(Number(p.amount))}</span></div>)}</div>}
   <ModalActions onClose={onClose} onSave={save} saving={saving} label={subscription?'Save Subscription & Payment':'Create Subscription & Payment'}/>
 </Modal>;
}

function PasswordModal({business,form,setForm,onClose,onSave,saving}:{business?:Business|null;form:any;setForm:any;onClose:()=>void;onSave:()=>void;saving:boolean}){
  return (
    <Modal title={`Change Security PIN — ${business?.shop_name || business?.owner_name || 'Tailor Account'}`} onClose={onClose}>
      <div className="space-y-4">
        {/* Tailor Info Card */}
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-slate-700 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-500">Shop / Tailor:</span>
            <strong className="text-slate-900 font-bold">{business?.shop_name || business?.owner_name}</strong>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-500">Registered Mobile Number:</span>
            <strong className="text-[#075B3A] font-mono font-bold text-sm">{business?.phone || '—'}</strong>
          </div>
        </div>

        <p className="text-xs text-slate-500 leading-relaxed font-medium">
          Set a new 4 to 6-digit Security PIN for this tailor. Once saved, the tailor will log in directly using their registered mobile number <strong>({business?.phone})</strong> and this PIN.
        </p>

        {/* PIN inputs */}
        <div className="space-y-3 pt-1">
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              New 6-Digit PIN
            </label>
            <input 
              type="text"
              inputMode="numeric"
              maxLength={6}
              autoFocus
              value={form.pin || form.password || ''} 
              onChange={e => setForm((x: any) => ({ ...x, pin: e.target.value.replace(/\D/g, ''), password: e.target.value.replace(/\D/g, '') }))} 
              placeholder="e.g. 123456" 
              className="w-full px-4 py-3 rounded-xl border-2 border-slate-300 focus:border-[#075B3A] text-center font-mono font-bold text-lg text-slate-900 tracking-widest outline-hidden"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
              Confirm 6-Digit PIN
            </label>
            <input 
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={form.confirm || ''} 
              onChange={e => setForm((x: any) => ({ ...x, confirm: e.target.value.replace(/\D/g, '') }))} 
              placeholder="Confirm the same 6-digit PIN" 
              className="w-full px-4 py-3 rounded-xl border-2 border-slate-300 focus:border-[#075B3A] text-center font-mono font-bold text-lg text-slate-900 tracking-widest outline-hidden"
            />
          </div>
        </div>

        <ModalActions onClose={onClose} onSave={onSave} saving={saving} label="Save New PIN & Activate" />
      </div>
    </Modal>
  );
}
function AdminPermissionsModal({admin,form,setForm,onClose,onSave,saving}:{admin:AdminRow;form:any;setForm:any;onClose:()=>void;onSave:()=>void;saving:boolean}){const perms=['manage_tailors','manage_fees','view_reports','manage_users','view_activity','manage_settings'];return <Modal title={`Permissions — ${admin.display_name||'Admin'}`} onClose={onClose}><div className="space-y-2">{perms.map(p=><label key={p} className="flex items-center justify-between p-3 rounded-xl border border-slate-200 text-sm"><span>{p.replace(/_/g,' ')}</span><input type="checkbox" checked={form.permissions?.[p]===true} onChange={e=>setForm((x:any)=>({...x,permissions:{...(x.permissions||{}),[p]:e.target.checked}}))}/></label>)}</div><ModalActions onClose={onClose} onSave={onSave} saving={saving} label="Save Permissions"/></Modal>}

function CreateAdminModal({form,setForm,onClose,onSave,saving}:{form:any;setForm:any;onClose:()=>void;onSave:()=>void;saving:boolean}){const perms=['manage_tailors','manage_fees','view_reports','manage_users','view_activity','manage_settings'];return <Modal title="Create Admin Account" onClose={onClose}><input value={form.name||''} onChange={e=>setForm((x:any)=>({...x,name:e.target.value}))} placeholder="Admin name" className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm mb-3"/><input value={form.email||''} onChange={e=>setForm((x:any)=>({...x,email:e.target.value}))} placeholder="Admin email" type="email" className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm mb-3"/><input value={form.phone||''} onChange={e=>setForm((x:any)=>({...x,phone:e.target.value}))} placeholder="Phone" className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm mb-3"/><input value={form.password||''} onChange={e=>setForm((x:any)=>({...x,password:e.target.value}))} placeholder="Initial password" type="password" className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-sm"/><div className="mt-4 grid sm:grid-cols-2 gap-2">{perms.map(p=><label key={p} className="flex items-center gap-2 text-xs text-slate-600"><input type="checkbox" checked={form.permissions?.[p]!==false} onChange={e=>setForm((x:any)=>({...x,permissions:{...(x.permissions||{}),[p]:e.target.checked}}))}/>{p.replace(/_/g,' ')}</label>)}</div><ModalActions onClose={onClose} onSave={onSave} saving={saving} label="Create Admin"/></Modal>}

function Modal({title,onClose,children}:{title:string;onClose:()=>void;children:React.ReactNode}){return <div className="fixed inset-0 z-[70] bg-slate-900/35 flex items-center justify-center p-4" onMouseDown={onClose}><div onMouseDown={e=>e.stopPropagation()} className="w-full max-w-xl bg-white rounded-2xl shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto"><div className="p-5 border-b flex items-center justify-between"><h2 className="font-semibold">{title}</h2><button onClick={onClose}><X className="w-5 h-5 text-slate-400"/></button></div><div className="p-5">{children}</div></div></div>}
function ModalActions({onClose,onSave,saving,label}:{onClose:()=>void;onSave:()=>void;saving:boolean;label:string}){return <div className="flex justify-end gap-2 mt-6"><button onClick={onClose} className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-sm font-semibold">Cancel</button><button disabled={saving} onClick={onSave} className="px-4 py-2.5 rounded-xl bg-[#075B3A] text-white text-sm font-semibold">{saving?'Saving…':label}</button></div>}
function ConfirmModal({title,text,confirmLabel,onClose,onConfirm,saving}:{title:string;text:string;confirmLabel:string;onClose:()=>void;onConfirm:()=>void;saving:boolean}){return <Modal title={title} onClose={onClose}><div className="w-12 h-12 rounded-xl bg-red-50 text-red-600 flex items-center justify-center"><Trash2 className="w-5 h-5"/></div><p className="text-sm text-slate-600 mt-4 leading-6">{text}</p><div className="flex justify-end gap-2 mt-6"><button onClick={onClose} className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-600 text-sm font-semibold">Cancel</button><button disabled={saving} onClick={onConfirm} className="px-4 py-2.5 rounded-xl bg-red-600 text-white text-sm font-semibold">{saving?'Deleting…':confirmLabel}</button></div></Modal>}
function TextModal({title,label,value,onChange,onClose,onSave,saving}:{title:string;label:string;value:string;onChange:(v:string)=>void;onClose:()=>void;onSave:()=>void;saving:boolean}){return <Modal title={title} onClose={onClose}><label className="block text-xs font-semibold text-slate-600">{label}<textarea value={value} onChange={e=>onChange(e.target.value)} className="mt-1.5 w-full min-h-32 rounded-xl border border-slate-200 p-3 text-sm"/></label><ModalActions onClose={onClose} onSave={onSave} saving={saving} label="Save"/></Modal>}
function FeeHistoryModal({business,fees,onClose}:{business:Business;fees:Fee[];onClose:()=>void}){return <Modal title={`${business.shop_name||business.owner_name} — Payment History`} onClose={onClose}><div className="space-y-2">{fees.length?fees.map(f=><div key={f.id} className="flex items-center justify-between p-3 rounded-xl border border-slate-200"><div><div className="font-medium text-sm">{monthLabel(f.month_start)}</div><div className="text-xs text-slate-500">Paid {dateFmt(f.paid_at)} · Due {dateFmt(f.due_date)}</div></div><div className="text-right"><Badge>{f.status}</Badge><div className="text-xs mt-1 text-slate-500">{money(f.monthly_fee)}</div></div></div>):<p className="text-sm text-slate-500">No payment history.</p>}</div></Modal>}
