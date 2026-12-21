import React, { useEffect, useRef, useState } from 'react';
import { Settings, Save, CheckCircle2, Shield, Scissors, Building2, User, Upload, Ruler, Globe2, Users, Database, MessageSquare, Eye, EyeOff, KeyRound, Clock3, LockKeyhole, Download, Plus, Trash2, X, UserRound, Banknote, ArrowRightLeft, BriefcaseBusiness, Printer, Check, Crown, Sparkles, Loader2, Copy, CheckCheck, CreditCard, ArrowRight, Image as ImageIcon, Store, Share2, ExternalLink, GitBranch, MapPin, PhoneCall, Edit3, AlertCircle } from 'lucide-react';
import { WorkshopProfile, Customer, TailoringOrder, PaymentRecord, StaffMember, StaffAssignment, StaffPayment, StaffWorkType, Branch, InventoryItem, InventoryLog, POSSaleRecord, ExpenseRecord } from '../types';
import { supabase } from '../lib/supabase';
import { uploadBusinessImage } from '../lib/darzzyStorage';
import { getCurrentBusinessId, submitSubscriptionUpgradeRequest, syncTailorPinToCloud, fetchTailorPinFromCloud } from '../lib/darzzyDb';
import { useLanguage, Language } from '../context/LanguageContext';
import { getStoredTailorPin, setStoredTailorPin, loadStoredAccounts, saveUserAccount, verifyOwnerPassword, getCurrentUserEmail } from '../data/workshopProfile';

interface Props { 
  workshop: WorkshopProfile; 
  subscription?: { plan_id: string; customer_limit: number | null; monthly_order_limit: number | null; can_track_order?: boolean; can_print_slip?: boolean; can_advanced_reports?: boolean; can_manage_staff?: boolean; can_customer_email_details?: boolean; }; 
  initialSection?: string;
  teamOnly?: boolean;
  autoOpenUpgradePlan?: 'professional' | 'business' | null;
  onClearAutoOpenUpgrade?: () => void;
  onUpdateWorkshop:(updated:WorkshopProfile)=>void; 
  customers?:Customer[]; 
  orders?:TailoringOrder[]; 
  payments?:PaymentRecord[]; 
  staff:StaffMember[]; 
  assignments:StaffAssignment[]; 
  staffPayments:StaffPayment[]; 
  categories?: string[];
  units?: string[];
  inventory?: InventoryItem[];
  inventoryLogs?: InventoryLog[];
  posSales?: POSSaleRecord[];
  expenses?: ExpenseRecord[];
  onAddStaff:(staff:Omit<StaffMember,'id'|'businessId'>)=>Promise<void>; 
  canManageStaff?:boolean; 
  canUseDigitalShop?:boolean;
  onUpdateStaff:(id:string,changes:Partial<StaffMember>)=>Promise<void>; 
  onDeleteStaff:(id:string)=>Promise<void>; 
  onUpdateAssignment:(id:string,changes:Partial<StaffAssignment>)=>Promise<void>; 
  onHandover:(id:string,newStaffId:string,workType:StaffWorkType,note:string)=>Promise<void>; 
  onAddStaffPayment:(staffId:string,amount:number,type:StaffPayment['paymentType'],note:string)=>Promise<void>; 
  onConfirmOrderComplete:(orderId:string)=>Promise<void>; 
  onRestoreBackup:(file:File)=>Promise<void | { customers?: number; orders?: number; payments?: number; staff?: number }>; 
}

const Field:React.FC<{label:string;value:string;onChange:(v:string)=>void;placeholder?:string;type?:string}>=({label,value,onChange,placeholder,type='text'})=><div><label className="block text-xs font-semibold text-slate-700 mb-1.5">{label}</label><input type={type} value={value} onChange={e=>onChange(e.target.value)} placeholder={placeholder} className="w-full px-3.5 py-2.5 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/10"/></div>;
const Toggle:React.FC<{checked:boolean;onChange:(v:boolean)=>void}>=({checked,onChange})=>(
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={()=>onChange(!checked)}
    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#0B1F3A] focus:ring-offset-2 ${
      checked ? 'bg-[#0B1F3A]' : 'bg-slate-300'
    }`}
  >
    <span
      className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out ${
        checked ? 'translate-x-5' : 'translate-x-0'
      }`}
    />
  </button>
);
const SectionTitle:React.FC<{icon:React.ElementType;title:string;text:string}>=({icon:Icon,title,text})=><div className="pb-4 border-b border-slate-100"><div className="flex items-center gap-2 text-slate-900"><Icon className="w-4 h-4 text-[#0B1F3A]"/><h2 className="text-base font-semibold">{title}</h2></div><p className="text-xs text-slate-500 mt-1">{text}</p></div>;

export const SettingsView:React.FC<Props>=({workshop,subscription,initialSection,teamOnly=false,autoOpenUpgradePlan,onClearAutoOpenUpgrade,onUpdateWorkshop,customers=[],orders=[],payments=[],staff,assignments,staffPayments,categories=[],units=[],inventory=[],inventoryLogs=[],posSales=[],expenses=[],onAddStaff,canManageStaff: canManageStaffProp,canUseDigitalShop: canUseDigitalShopProp,onUpdateStaff,onDeleteStaff,onUpdateAssignment,onHandover,onAddStaffPayment,onConfirmOrderComplete,onRestoreBackup})=>{
  // Dedicated single-client mode: all features permanently unlocked
  const canManageStaff = true;
  const canUseDigitalShop = true;
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [isUploadingLogo, setIsUploadingLogo] = useState(false);
  const { language, setLanguage, t, tr, isRTL } = useLanguage();
 const sanitizeSection = (s?: string) => (!s || s === 'team' || s === 'notifications' || s === 'plan' ? 'business' : s);
 const groups = [
   ['business', t('settings.businessProfile', 'Business Profile'), Building2],
   ['account', t('settings.accountSettings', 'Account Settings'), Shield],
   ['tailoring', t('settings.tailoringPref', 'Tailoring Preferences'), Ruler],
   ['backup', t('settings.backupData', 'Data & Backup'), Database],
   ['language', t('settings.languageDisplay', 'Language & Display'), MessageSquare]
 ] as const;
 const [open,setOpen]=useState(teamOnly ? 'team' : sanitizeSection(initialSection)); const [saved,setSaved]=useState(false); const [error,setError]=useState('');
 const [shopName,setShopName]=useState(workshop.shopName||''),[tagline,setTagline]=useState(workshop.tagline||'Tailoring Ka Smart Saathi'),[ownerName,setOwnerName]=useState(workshop.ownerName||''),[mobile,setMobile]=useState(workshop.mobile||''),[email,setEmail]=useState(workshop.email||''),[city,setCity]=useState(workshop.city||''),[area,setArea]=useState(workshop.area||''),[address,setAddress]=useState(workshop.address||'');
 const [logoUrl,setLogoUrl]=useState(workshop.logoUrl||''),[digitalShopLogoUrl,setDigitalShopLogoUrl]=useState(workshop.digitalShopLogoUrl||''),[coverUrl,setCoverUrl]=useState(workshop.coverUrl||''),[whatsapp,setWhatsapp]=useState(workshop.whatsapp||workshop.mobile||''),[priceRange,setPriceRange]=useState(workshop.priceRange||''),[servicesText,setServicesText]=useState((workshop.services||[]).join(', ')),[specialtiesText,setSpecialtiesText]=useState((workshop.specialties||[]).join(', ')),[description,setDescription]=useState(workshop.description||''),[workingHours,setWorkingHours]=useState(workshop.openingHours||'10:00 AM - 10:00 PM (Mon - Sat)'),[defaultUnit,setDefaultUnit]=useState<'Inches'|'CM'>(workshop.defaultUnit||'Inches'),[publicShop,setPublicShop]=useState(workshop.isPublicOnMarketplace!==false);
 const [pinModalOpen, setPinModalOpen] = useState(false);
 const [oldPin, setOldPin] = useState('');
 const [newPin, setNewPin] = useState('');
 const [confirmPin, setConfirmPin] = useState('');
 const [showOldPin, setShowOldPin] = useState(false);
 const [showNewPin, setShowNewPin] = useState(false);
 const [showConfirmPin, setShowConfirmPin] = useState(false);
 const [pinBusy, setPinBusy] = useState(false);
 const [pinError, setPinError] = useState('');
 const [pinSuccess, setPinSuccess] = useState('');
 const [currency,setCurrency]=useState('PKR');
 const [lastBackupAt, setLastBackupAt] = useState<string>(() => {
   try { return localStorage.getItem('habib_last_backup_at') || ''; } catch { return ''; }
 });
 const [isBackingUp, setIsBackingUp] = useState(false);
 const [isRestoring, setIsRestoring] = useState(false);
 const [backupNotice, setBackupNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
 const [pendingRestore, setPendingRestore] = useState<{ file: File; customers: number; orders: number; payments: number; staff: number; exportedAt?: string } | null>(null);
 const [staffModal,setStaffModal]=useState(false),[selectedStaff,setSelectedStaff]=useState<StaffMember|null>(null),[staffName,setStaffName]=useState(''),[staffPhone,setStaffPhone]=useState(''),[staffRole,setStaffRole]=useState('Worker'),[staffRoleType,setStaffRoleType]=useState('tailor'),[staffDirectPos,setStaffDirectPos]=useState(false),[staffSkills,setStaffSkills]=useState(''),[joiningDate,setJoiningDate]=useState(new Date().toISOString().slice(0,10)),[payType,setPayType]=useState<StaffMember['payType']>('Monthly Salary'),[payRate,setPayRate]=useState(''),[staffNotes,setStaffNotes]=useState(''),[loginEmail,setLoginEmail]=useState(''),[loginPassword,setLoginPassword]=useState(''),[staffPin,setStaffPin]=useState('');
 const [showStaffPin, setShowStaffPin] = useState(true);
 const [showSelectedStaffPin, setShowSelectedStaffPin] = useState(false);
 const [staffCategory, setStaffCategory] = useState<'tailor' | 'inventory'>('tailor');
 const [permDirectPos, setPermDirectPos] = useState(true);
 const [permManageStock, setPermManageStock] = useState(true);
 const [permRecordExpenses, setPermRecordExpenses] = useState(true);
 const [teamFilter,setTeamFilter]=useState<'all'|'tailors'|'inventory'>('tailors');
 const [teamPeriod, setTeamPeriod] = useState<'monthly' | 'annual' | 'all'>('monthly');
 const [teamMonth, setTeamMonth] = useState(new Date().getMonth());
 const [teamYear, setTeamYear] = useState(new Date().getFullYear());
 const [backendPassword, setBackendPassword] = useState('');
 const [showBackendPassword, setShowBackendPassword] = useState(false);
 const [handoverId,setHandoverId]=useState<string|null>(null),[handoverStaff,setHandoverStaff]=useState(''),[handoverNote,setHandoverNote]=useState(''); const [paymentStaff,setPaymentStaff]=useState<StaffMember|null>(null),[paymentAmount,setPaymentAmount]=useState(''),[paymentType,setPaymentType]=useState<StaffPayment['paymentType']>('Salary'),[paymentNote,setPaymentNote]=useState('');
 const logoRef=useRef<HTMLInputElement>(null),coverRef=useRef<HTMLInputElement>(null),digitalRef=useRef<HTMLInputElement>(null),backupRef=useRef<HTMLInputElement>(null);

 // Plan Upgrade State & Handlers
 const [upgradeModalOpen, setUpgradeModalOpen] = useState(false);
 const [upgradePlan, setUpgradePlan] = useState<'professional' | 'business'>('professional');
 const [upgradeCycle, setUpgradeCycle] = useState<'monthly' | 'yearly'>('monthly');
 const [upgradeSenderMobile, setUpgradeSenderMobile] = useState(workshop.mobile || '');
 const [upgradeTrxId, setUpgradeTrxId] = useState('');
 const [upgradeReceiptUrl, setUpgradeReceiptUrl] = useState('');
 const [upgradeReceiptFile, setUpgradeReceiptFile] = useState<File | null>(null);
 const [upgradeReceiptPreview, setUpgradeReceiptPreview] = useState('');
 const [isSubmittingUpgrade, setIsSubmittingUpgrade] = useState(false);
 const [upgradeSubmitted, setUpgradeSubmitted] = useState(false);
 const [copiedEasyPaisa, setCopiedEasyPaisa] = useState(false);
 const upgradeReceiptRef = useRef<HTMLInputElement>(null);

 const handleOpenUpgrade = (plan: 'professional' | 'business' = 'professional') => {
   setUpgradePlan(plan);
   setUpgradeCycle('monthly');
   setUpgradeSenderMobile(workshop.mobile || '');
   setUpgradeTrxId('');
   setUpgradeReceiptUrl('');
   setUpgradeReceiptFile(null);
   setUpgradeReceiptPreview('');
   setUpgradeSubmitted(false);
   setUpgradeModalOpen(true);
 };

   useEffect(() => {
   if (teamOnly) {
     setOpen('team');
   } else if (initialSection) {
     setOpen(sanitizeSection(initialSection));
   }
 }, [initialSection, teamOnly]);

 useEffect(() => {
   if (autoOpenUpgradePlan) {
     setOpen('plan');
     handleOpenUpgrade(autoOpenUpgradePlan);
     onClearAutoOpenUpgrade?.();
   }
 }, [autoOpenUpgradePlan]);

 const handleReceiptFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
   const file = e.target.files?.[0];
   if (!file) return;
   setUpgradeReceiptFile(file);
   const reader = new FileReader();
   reader.onload = () => {
     setUpgradeReceiptPreview(reader.result as string);
   };
   reader.readAsDataURL(file);
 };

 const handleCopyEasyPaisa = () => {
   navigator.clipboard.writeText('03004875992');
   setCopiedEasyPaisa(true);
   setTimeout(() => setCopiedEasyPaisa(false), 2000);
 };

 const handleSubmitUpgrade = async () => {
   if (!upgradeSenderMobile.trim()) {
     setError('Please enter your EasyPaisa sender mobile number.');
     return;
   }
   setIsSubmittingUpgrade(true);
   try {
     const businessId = await getCurrentBusinessId();
     let uploadedUrl = upgradeReceiptUrl;
     if (upgradeReceiptFile && businessId) {
       try {
         uploadedUrl = await uploadBusinessImage(businessId, upgradeReceiptFile, 'receipt', 1600);
       } catch (uploadErr) {
         console.warn('Storage upload notice, falling back:', uploadErr);
         if (upgradeReceiptPreview) uploadedUrl = upgradeReceiptPreview;
       }
     }
     const amount = upgradePlan === 'professional' 
       ? (upgradeCycle === 'yearly' ? 4999 : 499) 
       : (upgradeCycle === 'yearly' ? 9999 : 999);

     await submitSubscriptionUpgradeRequest({
       businessId: businessId || `local_${Date.now()}`,
       shopName: workshop.shopName,
       ownerName: workshop.ownerName,
       ownerPhone: workshop.mobile,
       planId: upgradePlan,
       billingCycle: upgradeCycle,
       amount,
       paymentMethod: 'EasyPaisa',
       senderMobile: upgradeSenderMobile.trim(),
       transactionId: upgradeTrxId.trim(),
       receiptUrl: uploadedUrl || undefined,
       notes: `Upgrade request to ${upgradePlan} (${upgradeCycle}) via EasyPaisa 03004875992`
     });

     setUpgradeSubmitted(true);
   } catch (err: any) {
     setError(err.message || 'Could not submit upgrade request');
   } finally {
     setIsSubmittingUpgrade(false);
   }
 };
 useEffect(()=>{setShopName(workshop.shopName||'');setTagline(workshop.tagline||'Gents Specialist • Bespoke Tailoring & Fabrics');setOwnerName(workshop.ownerName||'');setMobile(workshop.mobile||'');setEmail(workshop.email||'');setCity(workshop.city||'');setArea(workshop.area||'');setAddress(workshop.address||'');setLogoUrl(workshop.logoUrl||'');setDigitalShopLogoUrl(workshop.digitalShopLogoUrl||'');setCoverUrl(workshop.coverUrl||'');setWhatsapp(workshop.whatsapp||workshop.mobile||'');setPriceRange(workshop.priceRange||'');setServicesText((workshop.services||[]).join(', '));setSpecialtiesText((workshop.specialties||[]).join(', '));setDescription(workshop.description||'');setWorkingHours(workshop.openingHours||'10:00 AM - 10:00 PM (Mon - Sat)');setDefaultUnit(workshop.defaultUnit||'Inches');setPublicShop(workshop.isPublicOnMarketplace!==false)},[workshop]);
 const imageUpload=(setter:(v:string)=>void,type:'profile'|'logo'|'cover',maxDimension:number)=>(e:React.ChangeEvent<HTMLInputElement>)=>{const f=e.target.files?.[0];if(f)(async()=>{try{setError('');if(!supabase){const r=new FileReader();r.onload=()=>{if(typeof r.result==='string')setter(r.result)};r.readAsDataURL(f);return;}const businessId=await getCurrentBusinessId();if(!businessId)throw new Error('No active business account was found.');const url=await uploadBusinessImage(businessId,f,type,maxDimension);setter(url)}catch(x){setError(x instanceof Error?x.message:String(x))}finally{e.target.value=''}})()};
 const save=()=>{onUpdateWorkshop({...workshop,shopName:shopName.trim(),tagline:tagline.trim(),ownerName:ownerName.trim()||'Master Tailor',mobile:mobile.trim(),phone:mobile.trim(),email:email.trim(),city:city.trim(),area:area.trim(),address:address.trim(),whatsapp:whatsapp.trim(),logoUrl,digitalShopLogoUrl,coverUrl,priceRange:priceRange.trim(),services:servicesText.split(',').map(x=>x.trim()).filter(Boolean),specialties:specialtiesText.split(',').map(x=>x.trim()).filter(Boolean),description:description.trim(),openingHours:workingHours,defaultUnit,isPublicOnMarketplace:publicShop});setSaved(true);setTimeout(()=>setSaved(false),2200)};
 const handleChangePin = async (e?: React.FormEvent) => {
   if (e) e.preventDefault();
   setPinError('');
   setPinSuccess('');
   const cleanOld = oldPin.trim();
   const cleanNew = newPin.trim();
   const cleanConfirm = confirmPin.trim();

   if (!cleanOld) {
     setPinError('Please enter your current PIN.');
     return;
   }
   if (!cleanNew) {
     setPinError('Please enter a new PIN.');
     return;
   }
   if (cleanNew.length < 4 || cleanNew.length > 6 || !/^\d+$/.test(cleanNew)) {
     setPinError('New PIN must be 4 to 6 numeric digits (e.g. 123456).');
     return;
   }
   if (cleanNew !== cleanConfirm) {
     setPinError('New PIN and Confirm PIN do not match.');
     return;
   }

   setPinBusy(true);
   try {
     const email = (workshop.email || getCurrentUserEmail() || '').toLowerCase().trim();
     const phone = workshop.mobile || '';

     // Check current PIN (authoritative Cloud PIN first so an old PIN cannot reuse Settings after a change)
     let cloudCurrentPin: string | null = null;
     if (supabase) {
       try {
         cloudCurrentPin = await fetchTailorPinFromCloud(phone, email, workshop.businessId);
       } catch {}
     }

     let currentStoredPin = cloudCurrentPin
       || getStoredTailorPin(email) 
       || getStoredTailorPin(phone) 
       || getStoredTailorPin(workshop.businessId)
       || getStoredTailorPin(workshop.shopName) 
       || workshop.pin;

     let isOldValid = false;
     if (cloudCurrentPin) {
       isOldValid = String(cloudCurrentPin).trim() === cleanOld;
     } else if (currentStoredPin && String(currentStoredPin).trim() === cleanOld) {
       isOldValid = true;
     }

     if (!cloudCurrentPin && !isOldValid) {
       const accounts = loadStoredAccounts();
       const matchedAcc = accounts.find(a => 
         (a.email && a.email.toLowerCase().trim() === email) || 
         (a.profile?.mobile && a.profile.mobile.replace(/\D/g, '') === phone.replace(/\D/g, '')) ||
         (a.profile?.shopName && a.profile.shopName === workshop.shopName)
       );
       if (matchedAcc) {
         if (matchedAcc.pin === cleanOld || matchedAcc.password === cleanOld || matchedAcc.password === `dz${cleanOld}00` || matchedAcc.password === `hf${cleanOld}00`) {
           isOldValid = true;
         }
       }
     }

     if (!cloudCurrentPin && !isOldValid) {
       const passCheck = await verifyOwnerPassword(email, cleanOld);
       if (passCheck) {
         isOldValid = true;
       }
     }

     if (!cloudCurrentPin && !currentStoredPin && !isOldValid && cleanOld === '123456') {
       isOldValid = true;
     }

     if (!isOldValid) {
       throw new Error('Current Old PIN is incorrect. Please enter your valid current PIN.');
     }

     // Update stored PIN mapping for all identifiers
     const identifiers = [
       workshop.email,
       workshop.mobile,
       workshop.phone,
       workshop.shopName,
       workshop.ownerName,
       workshop.businessId,
       email,
       ...(workshop.businessId === 'biz_habib_fabrics'
         ? ['03410004294', '3410004294', '03022000685', '3022000685', 'contact@habibfabrics.pk', '03004875990@darzzy.app']
         : [])
     ];
     setStoredTailorPin(identifiers, cleanNew);

     // Save user account
     const targetAuthPassword = backendPassword.trim().length >= 6 ? backendPassword.trim() : `dz${cleanNew}00`;
     saveUserAccount({
       email: workshop.email || email || `${phone}@darzzy.app`,
       pin: cleanNew,
       password: targetAuthPassword,
       profile: {
         ...workshop,
         pin: cleanNew,
       }
     });

     // Update active session
     try {
       const sessRaw = localStorage.getItem('darzzy_active_session_v4');
       if (sessRaw) {
         const sess = JSON.parse(sessRaw);
         sess.pin = cleanNew;
         sess.ownerPassword = targetAuthPassword;
         localStorage.setItem('darzzy_active_session_v4', JSON.stringify(sess));
       }
     } catch {}

     // Real Supabase Auth password update (re-authenticates silently if needed so password really changes in backend)
     let backendAuthUpdated = false;
     if (supabase) {
       try {
         const { data: userData } = await supabase.auth.getUser();
         if (!userData?.user && email) {
           const candidateOldPwds = [`dz${cleanOld}00`, cleanOld, `hf${cleanOld}00`];
           for (const oldP of candidateOldPwds) {
             try {
               const res = await supabase.auth.signInWithPassword({ email, password: oldP });
               if (res.data?.user) break;
             } catch {}
           }
         }
         const { error: updErr } = await supabase.auth.updateUser({ password: targetAuthPassword });
         if (!updErr) backendAuthUpdated = true;
       } catch {}
     }

     // Update workshop profile state in parent app
     const updatedProfile: WorkshopProfile = {
       ...workshop,
       pin: cleanNew,
     };

     // Guaranteed Cloud Sync: Save new PIN & password to cloud registry
     await syncTailorPinToCloud(phone, cleanNew, {
       businessId: workshop.businessId,
       shopName: workshop.shopName,
       ownerName: workshop.ownerName,
       email: workshop.email || email,
       password: targetAuthPassword,
     });

     onUpdateWorkshop(updatedProfile);

     setPinSuccess(
       backendAuthUpdated
         ? tr('Security PIN & Supabase backend password updated successfully!', 'پن اور بیک اینڈ پاس ورڈ کامیابی سے تبدیل ہو گیا!', 'PIN aur backend password kamyabi se tabdeel ho gaya!')
         : tr('Security PIN & cloud password updated successfully!', 'پن اور کلاؤڈ پاس ورڈ کامیابی سے تبدیل ہو گیا!', 'PIN aur cloud password kamyabi se tabdeel ho gaya!')
     );
     setTimeout(() => {
       setPinModalOpen(false);
       setOldPin('');
       setNewPin('');
       setConfirmPin('');
       setBackendPassword('');
       setPinSuccess('');
       setPinError('');
     }, 1500);
   } catch (err: any) {
     setPinError(err.message || 'Failed to update PIN.');
   } finally {
     setPinBusy(false);
   }
 };
 const openAddStaff = () => {
    setError('');
    setSelectedStaff(null);
    setStaffName('');
    setStaffPhone('');
    const cat = teamFilter === 'inventory' ? 'inventory' : 'tailor';
    setStaffCategory(cat);
    if (cat === 'inventory') {
      setStaffRole('POS Cashier');
      setStaffRoleType('cashier');
      setStaffDirectPos(true);
      setPermDirectPos(true);
      setPermManageStock(true);
      setPermRecordExpenses(true);
    } else {
      setStaffRole('Worker');
      setStaffRoleType('tailor');
      setStaffDirectPos(false);
      setPermDirectPos(false);
    }
    setStaffSkills('');
    setJoiningDate(new Date().toISOString().slice(0, 10));
    setPayType('Monthly Salary');
    setPayRate('');
    setStaffNotes('');
    setLoginEmail('');
    setLoginPassword('');
    setStaffPin('');
    setShowStaffPin(true);
    setStaffModal(true);
  };

  const openEditStaff = (s: StaffMember) => {
    setSelectedStaff(s);
    setStaffName(s.name);
    setStaffPhone(s.phone);
    setStaffRole(s.role);
    const isTailor = s.roleType === 'tailor' || (!['cashier', 'inventory_staff', 'manager', 'admin'].includes(s.roleType || '') && !['POS Cashier', 'Inventory Staff', 'Manager', 'Store Manager'].includes(s.role || ''));
    setStaffCategory(isTailor ? 'tailor' : 'inventory');
    setStaffRoleType(s.roleType || (isTailor ? 'tailor' : 'cashier'));
    setStaffDirectPos(!!s.directInventoryPos);
    setPermDirectPos(s.directInventoryPos !== false);
    setPermManageStock(true);
    setPermRecordExpenses(true);
    setStaffSkills(s.skills.join(', '));
    setJoiningDate(s.joiningDate.slice(0, 10));
    setPayType(s.payType);
    setPayRate(String(s.payRate || ''));
    setStaffNotes(s.notes || '');
    setLoginEmail(s.loginEmail || '');
    setLoginPassword('');
    setStaffPin(s.pin || '');
    setStaffModal(true);
  };

  const confirmAssignmentOrder = async (orderId: string) => {
    try { await onConfirmOrderComplete(orderId); } catch (e: any) { setError(e.message || 'Could not confirm order'); }
  };

  const toggleSelectedStaff = async () => {
    if (!selectedStaff) return;
    try {
      const active = !selectedStaff.active;
      await onUpdateStaff(selectedStaff.id, { active });
      setSelectedStaff({ ...selectedStaff, active });
    } catch (e: any) {
      setError(e.message || 'Could not update staff status');
    }
  };

  const deleteSelectedStaff = async () => {
    if (!selectedStaff) return;
    if (!confirm(`Delete ${selectedStaff.name}? This will remove their assignments and payment records.`)) return;
    try {
      await onDeleteStaff(selectedStaff.id);
      setSelectedStaff(null);
    } catch (e: any) {
      setError(e.message || 'Could not delete staff');
    }
  };

  const [isSubmittingStaff, setIsSubmittingStaff] = useState(false);
  const submitStaff = async () => {
    if (isSubmittingStaff) return;
    setError('');
    if (!staffName.trim()) {
      setError('Worker name is required.');
      return;
    }
    const cleanDigits = staffPhone.replace(/\D/g, '');
    if (!cleanDigits || cleanDigits.length < 7) {
      setError('Valid mobile number (at least 7 digits) is required for Worker login.');
      return;
    }
    const cleanPin = staffPin.trim();
    if (!cleanPin && !selectedStaff?.pin) {
      setError(tr('A 6-digit PIN code is required for Worker login.', 'ورکر لاگ ان کے لیے 6 ہندسوں کا پن کوڈ ضروری ہے۔', 'Worker login ke liye 6 digit PIN zaroori hai.'));
      return;
    }
    if (cleanPin && !/^\d{6}$/.test(cleanPin)) {
      setError(tr('Worker PIN code must be exactly 6 numeric digits (e.g. 123456).', 'ورکر پن کوڈ پورے 6 ہندسوں کا ہونا ضروری ہے (مثلاً 123456)۔', 'Worker PIN pooray 6 digits ka hona zaroori hai (maslan 123456).'));
      return;
    }

    const ownerDigits = (workshop.mobile || '').replace(/\D/g, '').slice(-10);
    const workerCore = cleanDigits.slice(-10);
    if (ownerDigits && workerCore && ownerDigits === workerCore) {
      setError('Worker mobile number cannot be the same as the Shop Owner mobile number.');
      return;
    }
    const dupWorker = staff.find(
      (s) => s.id !== selectedStaff?.id && (s.phone || '').replace(/\D/g, '').slice(-10) === workerCore
    );
    if (dupWorker) {
      setError(`This mobile number is already assigned to worker "${dupWorker.name}".`);
      return;
    }

    const effectiveRoleType = staffCategory === 'tailor' ? 'tailor' : staffRoleType;
    const effectiveDirectPos = staffCategory === 'tailor' ? false : (permDirectPos || staffRoleType === 'cashier');
    const pinToSave = cleanPin || selectedStaff?.pin || '123456';

    const data: any = {
      name: staffName.trim(),
      phone: staffPhone.trim(),
      role: staffRole || 'Worker',
      roleType: effectiveRoleType,
      directInventoryPos: effectiveDirectPos,
      skills: staffSkills.split(',').map(x => x.trim()).filter(Boolean),
      joiningDate,
      payType: staffCategory === 'tailor' ? payType : 'Monthly Salary',
      payRate: Number(payRate) || 0,
      active: selectedStaff ? selectedStaff.active : true,
      notes: staffNotes.trim(),
      pin: pinToSave,
      loginPassword: pinToSave,
      loginEmail: (loginEmail.trim() || `${cleanDigits || 'worker'}@darzzy.app`).toLowerCase(),
    };

    try {
      setIsSubmittingStaff(true);
      if (selectedStaff) await onUpdateStaff(selectedStaff.id, data);
      else await onAddStaff(data);
      setStaffModal(false);
    } catch (e: any) {
      setError(e.message || 'Could not save worker');
    } finally {
      setIsSubmittingStaff(false);
    }
  };
 const download = (name: string, data: any) => {
   const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
   const url = URL.createObjectURL(blob);
   const a = document.createElement('a');
   a.href = url;
   a.download = name;
   document.body.appendChild(a);
   a.click();
   document.body.removeChild(a);
   setTimeout(() => URL.revokeObjectURL(url), 1500);
 };
 const formatBackupTime = (iso?: string) => {
   if (!iso) return '';
   const d = new Date(iso);
   if (Number.isNaN(d.getTime())) return iso;
   return d.toLocaleString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
 };
 const backupAll = () => {
   try {
     setIsBackingUp(true);
     setBackupNotice(null);
     const exportedAt = new Date().toISOString();
     const payload = {
       format: 'HABIB_FABRICS_BACKUP_V1',
       version: '3.0',
       exportedAt,
       workshop,
       customers,
       orders,
       payments,
       staff,
       assignments,
       staffPayments,
       categories,
       units,
       inventory,
       inventoryLogs,
       posSales,
       expenses,
     };
     download(`habib-fabrics-backup-${exportedAt.slice(0, 10)}.json`, payload);
     try { localStorage.setItem('habib_last_backup_at', exportedAt); } catch {}
     setLastBackupAt(exportedAt);
     setBackupNotice({
       type: 'success',
       text: tr(
         `Backup downloaded (${customers.length} customers, ${orders.length} orders).`,
         `بیک اپ ڈاؤن لوڈ ہو گیا (${customers.length} کسٹمرز، ${orders.length} آرڈرز)۔`,
         `Backup download ho gaya (${customers.length} customers, ${orders.length} orders).`
       ),
     });
   } catch (err: any) {
     setBackupNotice({
       type: 'error',
       text: err?.message || tr('Could not create backup file.', 'بیک اپ فائل نہیں بن سکی۔', 'Backup file nahi ban saki.'),
     });
   } finally {
     setIsBackingUp(false);
   }
 };
 const handlePickBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
   const file = e.target.files?.[0];
   e.target.value = '';
   if (!file) return;
   setBackupNotice(null);
   setError('');
   try {
     const text = await file.text();
     const parsed = JSON.parse(text);
     if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.customers) || !Array.isArray(parsed.orders)) {
       setPendingRestore(null);
       setBackupNotice({
         type: 'error',
         text: tr('Invalid backup file. Choose a Habib Fabrics .json backup.', 'غلط بیک اپ فائل۔ درست .json فائل منتخب کریں۔', 'Ghalat backup file. Durust .json file muntakhib karein.'),
       });
       return;
     }
     setPendingRestore({
       file,
       customers: parsed.customers.length,
       orders: parsed.orders.length,
       payments: Array.isArray(parsed.payments) ? parsed.payments.length : 0,
       staff: Array.isArray(parsed.staff) ? parsed.staff.length : 0,
       exportedAt: parsed.exportedAt,
     });
   } catch {
     setPendingRestore(null);
     setBackupNotice({
       type: 'error',
       text: tr('Could not read file. Make sure it is a valid .json backup.', 'فائل پڑھی نہیں جا سکی۔ درست .json بیک اپ منتخب کریں۔', 'File parhi nahi ja saki. Valid .json backup muntakhib karein.'),
     });
   }
 };
 const confirmRestoreBackup = async () => {
   if (!pendingRestore || isRestoring) return;
   setIsRestoring(true);
   setBackupNotice(null);
   setError('');
   try {
     const result = await onRestoreBackup(pendingRestore.file);
     const cCount = result?.customers ?? pendingRestore.customers;
     const oCount = result?.orders ?? pendingRestore.orders;
     const pCount = result?.payments ?? pendingRestore.payments;
     setPendingRestore(null);
     setBackupNotice({
       type: 'success',
       text: tr(
         `Data restored (${cCount} customers, ${oCount} orders, ${pCount} payments).`,
         `ڈیٹا بحال ہو گیا (${cCount} کسٹمرز، ${oCount} آرڈرز، ${pCount} ادائیگیاں)۔`,
         `Data restore ho gaya (${cCount} customers, ${oCount} orders, ${pCount} payments).`
       ),
     });
   } catch (err: any) {
     setBackupNotice({
       type: 'error',
       text: err?.message || tr('Restore failed. Please check the backup file.', 'ڈیٹا بحال نہیں ہو سکا۔ بیک اپ فائل چیک کریں۔', 'Restore fail ho gaya. Backup file check karein.'),
     });
   } finally {
     setIsRestoring(false);
   }
 };
 const teamMonthNames = Array.from({ length: 12 }, (_, i) =>
   new Intl.DateTimeFormat('en-PK', { month: 'long' }).format(new Date(2020, i, 1))
 );
 const inTeamPeriod = (value?: string) => {
   if (teamPeriod === 'all') return true;
   if (!value) return false;
   const d = new Date(value);
   if (Number.isNaN(d.getTime())) return false;
   if (teamPeriod === 'annual') return d.getFullYear() === teamYear;
   return d.getFullYear() === teamYear && d.getMonth() === teamMonth;
 };
 const profileStats = (s: StaffMember) => {
   const allA = assignments.filter(x => x.staffId === s.id);
   const assignedOrderIds = new Set(allA.map(a => a.orderId));
   const synA: StaffAssignment[] = [];
   orders.forEach(o => {
     const oAssignedId = (o as any).assignedStaffId;
     const oAssignedName = (o as any).assignedStaffName;
     if (!assignedOrderIds.has(o.id) && (oAssignedId === s.id || (oAssignedName && oAssignedName.toLowerCase().trim() === s.name.toLowerCase().trim()))) {
       synA.push({
         id: `syn_${o.id}`,
         orderId: o.id,
         staffId: s.id,
         staffName: s.name,
         workType: (o as any).workType || 'Full Order',
         status: o.status === 'Completed' ? 'Completed' : 'Pending',
         assignedAt: o.date || new Date().toISOString(),
         completedAt: o.status === 'Completed' ? (o.date || new Date().toISOString()) : undefined,
       });
     }
   });
   const combinedA = [...allA.filter(x => x.status !== 'Handed Over'), ...synA];
   const periodA = combinedA.filter(x => inTeamPeriod(x.completedAt || x.assignedAt));
   const isAssignDone = (x: StaffAssignment) => {
     if (x.status === 'Completed') return true;
     const ord = orders.find(o => o.id === x.orderId);
     return ord?.status === 'Completed';
   };
   const completedList = periodA.filter(isAssignDone);
   const pendingList = periodA.filter(x => !isAssignDone(x));
   const getSuitQty = (orderId: string) => {
     const ord = orders.find(o => o.id === orderId);
     if (ord?.items && ord.items.length > 0) return ord.items.reduce((sum, i) => sum + (Number(i.qty) || 1), 0);
     return 1;
   };
   const suitsCompleted = completedList.reduce((sum, x) => sum + getSuitQty(x.orderId), 0);
   const pendingSuits = pendingList.reduce((sum, x) => sum + getSuitQty(x.orderId), 0);
   const periodPays = staffPayments.filter(p => p.staffId === s.id && inTeamPeriod(p.paymentDate));
   const paid = periodPays.reduce((n, p) => n + (Number(p.amount) || 0), 0);
   const rate = Number(s.payRate || 0);
   const payType = s.payType || 'Monthly Salary';
   let estimated = 0;
   if (payType === 'Monthly Salary') {
     if (teamPeriod === 'monthly') estimated = rate;
     else {
       const monthsSet = new Set<string>();
       completedList.forEach(x => { const d = new Date(x.completedAt || x.assignedAt || ''); if (!Number.isNaN(d.getTime())) monthsSet.add(`${d.getFullYear()}-${d.getMonth()}`); });
       periodPays.forEach(p => { const d = new Date(p.paymentDate || ''); if (!Number.isNaN(d.getTime())) monthsSet.add(`${d.getFullYear()}-${d.getMonth()}`); });
       estimated = monthsSet.size * rate;
     }
   } else {
     estimated = suitsCompleted * rate;
   }
   return { a: periodA, completed: completedList.length, pending: pendingList.length, suitsCompleted, pendingSuits, rate, payType, estimated, paid, balance: Math.max(0, estimated - paid), getSuitQty, isAssignDone };
 };
 return <div dir={isRTL ? 'rtl' : 'ltr'} className="w-full max-w-6xl min-w-0 space-y-5 animate-in fade-in duration-200 font-sans overflow-x-hidden">
 {!teamOnly && (
   <div><div className="flex items-center gap-2 text-[#0B1F3A] mb-1"><Settings className="w-4 h-4 text-[#C89214]"/><span className="text-xs font-semibold uppercase tracking-wider">{tr('HABIB FABRICS Control Center', 'حبیب فیبرکس کنٹرول سینٹر', 'HABIB FABRICS Control Center')}</span></div><h1 className="text-xl font-semibold text-slate-900">{t('settings.title', 'Settings')}</h1><p className="text-sm text-slate-500 mt-1">{tr('Manage your shop profile, account PIN, tailoring preferences and backups.', 'اپنی دکان کی پروفائل، پاس ورڈ/پن، سلائی کی ترجیحات اور بیک اپ منظم کریں۔', 'Apni dukan ki profile, PIN/password, silai ki tarjeehat aur backup manage karein.')}</p></div>
 )}
 {saved&&<div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2"><CheckCircle2 className="w-4 h-4 shrink-0"/><span className="break-words min-w-0">{tr('Changes saved successfully.', 'تبدیلیاں کامیابی سے محفوظ ہو گئیں۔', 'Tabdeeliyan kamyabi se mehfooz ho gayin.')}</span></div>}{error&&<div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs font-semibold flex justify-between gap-2"><span className="break-words min-w-0">{error}</span><button onClick={()=>setError('')} className="shrink-0"><X className="w-4 h-4"/></button></div>}
 <div className={teamOnly ? 'space-y-5 min-w-0' : 'grid grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)] gap-5 items-start min-w-0'}>
 {!teamOnly && (
   <aside className="bg-white rounded-2xl border border-slate-200 p-2 shadow-sm lg:sticky lg:top-4 flex lg:flex-col gap-1 overflow-x-auto no-scrollbar min-w-0">{groups.map(([id,label,I])=><button key={id} onClick={()=>setOpen(id)} className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-start text-xs font-semibold shrink-0 lg:w-full ${open===id?'bg-[#EEF3F9] text-[#0B1F3A] font-bold':'text-slate-600 hover:bg-slate-50'}`}><I className="w-4 h-4 shrink-0"/><span>{label}</span></button>)}</aside>
 )}
 <div className="min-w-0 bg-white rounded-2xl border border-slate-200 p-4 sm:p-6 shadow-sm overflow-hidden">
 {open==='business'&&<><SectionTitle icon={Building2} title={t('settings.businessProfile', 'Business Profile')} text={tr('Your private business and owner identity.', 'آپ کی دکان اور مالک کی تفصیلات۔', 'Aapki dukan aur malik ki tafseelat.')}/><div className="grid sm:grid-cols-2 gap-4 mt-5"><Field label={tr('Owner Name', 'مالک کا نام', 'Malik Ka Naam')} value={ownerName} onChange={setOwnerName}/><Field label={tr('Business Phone', 'دکان کا فون نمبر', 'Dukan Ka Phone')} value={mobile} onChange={setMobile}/><Field label={tr('Email', 'ای میل', 'Email')} value={email} onChange={setEmail}/><Field label={tr('Business Logo / Profile Picture', 'دکان کا لوگو / تصویر', 'Dukan Ka Logo / Tasveer')} value={logoUrl} onChange={setLogoUrl}/></div><input ref={logoRef} type="file" accept="image/*" onChange={imageUpload(setLogoUrl,'profile',700)} className="hidden"/><button onClick={()=>logoRef.current?.click()} className="mt-4 px-3 py-2 rounded-xl border text-xs font-semibold"><Upload className="w-3.5 h-3.5 inline mr-1"/>{tr('Upload Logo (auto-compressed to WebP ≤ 500 KB)', 'لوگو اپلوڈ کریں', 'Logo Upload Karein')}</button></>}
 {open==='plan'&&(() => {
    const planId = subscription?.plan_id || 'starter';
    const planName = planId === 'business' ? 'Business Plan' : planId === 'professional' ? 'Professional Plan' : 'Starter Plan (Free)';
    const customerLimitStr = planId === 'starter' 
      ? '30 Customers' 
      : planId === 'professional' 
      ? '100 Customers' 
      : 'Unlimited';
    const orderLimitStr = planId === 'starter' 
      ? '30 Orders / Month' 
      : planId === 'professional' 
      ? '100 Orders / Month' 
      : 'Unlimited';

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <div className="flex items-center gap-2 text-slate-900">
              <Crown className="w-4 h-4 text-[#0B1F3A]"/>
              <h2 className="text-base font-semibold">Subscription &amp; Plans</h2>
            </div>
            <p className="text-xs text-slate-500 mt-1">View your current usage quotas, feature access, or upgrade your plan anytime.</p>
          </div>
          <button
            type="button"
            onClick={() => handleOpenUpgrade(planId === 'professional' ? 'business' : 'professional')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#0B1F3A] to-[#163661] hover:opacity-95 text-white text-xs font-bold shadow-sm transition shrink-0 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" />
            Upgrade Plan
          </button>
        </div>

        {/* ACTIVE PLAN HERO CARD */}
        <div className="p-6 rounded-2xl bg-gradient-to-br from-[#0B1F3A] to-[#0B1F3A] text-white shadow-md relative overflow-hidden">
          <div className="absolute right-0 top-0 translate-x-4 -translate-y-4 w-48 h-48 bg-emerald-400/10 rounded-full blur-2xl pointer-events-none" />
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm border border-white/20 text-emerald-100 text-xs font-bold mb-2.5">
                <Crown className="w-3.5 h-3.5 text-amber-300" />
                <span>Current Active Plan</span>
              </div>
              <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight">{planName}</h3>
              <p className="text-xs sm:text-sm text-emerald-100/90 mt-1 max-w-xl leading-relaxed">
                {planId === 'business'
                  ? 'All-inclusive tailoring business suite with full multi-staff team management, retail POS inventory, and cloud sync.'
                  : planId === 'professional'
                  ? 'High-capacity workspace with advanced analytics, custom POS, and full order processing.'
                  : 'Starter free tier for tailoring workshops. Includes up to 30 customers and 30 orders per month.'}
              </p>
            </div>
            <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
              <span className="px-3.5 py-1.5 rounded-xl bg-emerald-400/20 text-emerald-200 border border-emerald-400/30 text-xs font-bold">
                ✓ Active &amp; Verified
              </span>
            </div>
          </div>

          {/* Quota Highlights Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-6 pt-5 border-t border-white/15">
            <div className="bg-black/20 backdrop-blur-sm rounded-xl p-3.5 border border-white/10">
              <p className="text-[11px] font-medium text-emerald-200">Customer Capacity</p>
              <p className="text-lg font-bold text-white mt-0.5">{customerLimitStr}</p>
              <p className="text-[10px] text-emerald-300/80 mt-0.5">{customers.length} currently saved</p>
            </div>
            <div className="bg-black/20 backdrop-blur-sm rounded-xl p-3.5 border border-white/10">
              <p className="text-[11px] font-medium text-emerald-200">Monthly Orders</p>
              <p className="text-lg font-bold text-white mt-0.5">{orderLimitStr}</p>
              <p className="text-[10px] text-emerald-300/80 mt-0.5">{orders.length} orders recorded</p>
            </div>
            <div className="col-span-2 sm:col-span-1 bg-black/20 backdrop-blur-sm rounded-xl p-3.5 border border-white/10">
              <p className="text-[11px] font-medium text-emerald-200">Staff &amp; Multi-User</p>
              <p className="text-lg font-bold text-white mt-0.5">{subscription?.can_manage_staff ? 'Multi-User Enabled' : 'Single User'}</p>
              <p className="text-[10px] text-emerald-300/80 mt-0.5">{staff.length} staff accounts</p>
            </div>
          </div>
        </div>

        {/* UPGRADE PLANS GRID */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#0B1F3A]" />
              Available Upgrade Options
            </h4>
            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
              25% OFF Discount Applied
            </span>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {/* Professional Plan Card */}
            <div className={`p-5 rounded-2xl border-2 transition relative flex flex-col justify-between ${planId === 'professional' ? 'border-[#0B1F3A] bg-emerald-50/30' : 'border-slate-200 hover:border-emerald-300 bg-white'}`}>
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#0B1F3A] bg-[#FDF9EE] px-2.5 py-1 rounded-lg">Professional</span>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-md">Save 25%</span>
                </div>
                <div className="flex items-baseline gap-2 mt-2">
                  <span className="text-2xl font-black text-slate-900">Rs. 499</span>
                  <span className="text-xs text-slate-400 line-through">Rs. 665</span>
                  <span className="text-xs text-slate-500 font-medium">/ month</span>
                </div>
                <p className="text-xs text-slate-600 mt-2">Best for established single tailor shops needing high order volume and customer base.</p>
                
                <ul className="mt-4 space-y-2 text-xs text-slate-700">
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#0B1F3A] shrink-0" />
                    <span><b>100</b> Customers &amp; Measurements</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#0B1F3A] shrink-0" />
                    <span><b>100</b> Orders per month</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#0B1F3A] shrink-0" />
                    <span>WhatsApp Order Details Sharing (1-Click)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#0B1F3A] shrink-0" />
                    <span>Automated Email Notifications (On Order Create)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#0B1F3A] shrink-0" />
                    <span>Live Customer Portal (Track Order)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#0B1F3A] shrink-0" />
                    <span>Advanced Business &amp; Revenue Reports</span>
                  </li>
                </ul>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100">
                {planId === 'professional' ? (
                  <div className="w-full py-2.5 text-center text-xs font-bold text-emerald-800 bg-emerald-100/80 rounded-xl">
                    ✓ Your Current Plan
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleOpenUpgrade('professional')}
                    className="w-full py-2.5 px-4 rounded-xl bg-[#0B1F3A] hover:bg-[#102B4F] text-white text-xs font-bold transition flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                  >
                    Upgrade to Professional (Rs. 499)
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Business Plan Card */}
            <div className={`p-5 rounded-2xl border-2 transition relative flex flex-col justify-between ${planId === 'business' ? 'border-[#0B1F3A] bg-emerald-50/30' : 'border-amber-400 hover:border-[#0B1F3A] bg-gradient-to-b from-amber-50/40 via-white to-white ring-1 ring-amber-300/50'}`}>
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold uppercase tracking-wider text-amber-900 bg-amber-100 px-2.5 py-1 rounded-lg">Business &amp; Team</span>
                    <span className="text-[10px] font-black text-amber-950 bg-amber-300 px-2 py-0.5 rounded-md shadow-2xs">★ Most Popular</span>
                  </div>
                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-md">Save 25%</span>
                </div>
                <div className="flex items-baseline gap-2 mt-2">
                  <span className="text-2xl font-black text-slate-900">Rs. 999</span>
                  <span className="text-xs text-slate-400 line-through">Rs. 1,332</span>
                  <span className="text-xs text-slate-500 font-medium">/ month</span>
                </div>
                <p className="text-xs text-slate-600 mt-2">Complete multi-staff workshop suite with team delegation and full retail POS stock management.</p>
                
                <ul className="mt-4 space-y-2 text-xs text-slate-700">
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#0B1F3A] shrink-0" />
                    <span><b>Everything in Professional</b></span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#0B1F3A] shrink-0" />
                    <span><b>Multi-Staff &amp; Team Accounts</b> (Karigar / Master)</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#0B1F3A] shrink-0" />
                    <span><b>Full Retail POS &amp; Fabric Inventory</b></span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check className="w-3.5 h-3.5 text-[#0B1F3A] shrink-0" />
                    <span>Staff Wage &amp; Commission Ledger</span>
                  </li>
                </ul>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100">
                {planId === 'business' ? (
                  <div className="w-full py-2.5 text-center text-xs font-bold text-emerald-800 bg-emerald-100/80 rounded-xl">
                    ✓ Your Current Plan
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleOpenUpgrade('business')}
                    className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#0B1F3A] to-[#163661] hover:opacity-95 text-white text-xs font-bold transition flex items-center justify-center gap-2 shadow-xs cursor-pointer"
                  >
                    Upgrade to Business (Rs. 999)
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* INCLUDED FEATURES MATRIX */}
        <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-2xs space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-[#0B1F3A]" />
            <h4 className="text-sm font-bold text-slate-900">Subscription Capabilities &amp; Features</h4>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            {[
              { title: 'Customer & Measurement Records', desc: 'Custom suit body specs and saved customer profiles', included: true },
              { title: 'Thermal & A4 Invoice Printing', desc: 'Customizable receipt slips with QR codes and workshop branding', included: true },
              { title: 'Retail POS & Inventory System', desc: 'Sell unstitched fabric, ready-made clothing, and track item stock', included: planId === 'business' },
              { title: 'Order Tracking & Status Updates', desc: 'Track pending, cutting, stitching, and ready-to-deliver orders', included: true },
              { title: 'Offline-First Cloud Sync', desc: 'Work offline anytime with auto-sync when internet reconnects', included: true },
              { title: 'Data Snapshot & Backup', desc: 'Export full JSON backup and restore anytime', included: true },
              { title: 'Staff & Team Delegation', desc: 'Role-based access, work assignment tracking, and wage calculation', included: planId === 'business' },
              { title: 'Advanced Business Analytics', desc: 'Revenue breakdowns, profit reports, and customer loyalty trends', included: planId !== 'starter' }
            ].map((f, i) => (
              <div key={i} className={`p-3.5 rounded-xl border flex items-start gap-3 transition ${f.included ? 'bg-emerald-50/40 border-emerald-200/80' : 'bg-slate-50 border-slate-200 opacity-60'}`}>
                <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${f.included ? 'bg-emerald-100 text-[#0B1F3A]' : 'bg-slate-200 text-slate-400'}`}>
                  {f.included ? <Check className="w-3.5 h-3.5" /> : <LockKeyhole className="w-3 h-3" />}
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-900">{f.title}</p>
                  <p className="text-[11px] text-slate-600 mt-0.5">{f.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* EASYPAISA UPGRADE NOTICE */}
        <div className="p-5 rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
          <div>
            <h4 className="text-sm font-bold text-slate-900">Need direct payment assistance or custom workshop package?</h4>
            <p className="text-xs text-slate-600 mt-1">
              EasyPaisa Account: <b className="text-slate-900 font-mono">03004875992</b> (Ubaid Ullah). You can also contact support on WhatsApp directly.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleOpenUpgrade('professional')}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0B1F3A] hover:bg-[#064c30] text-white text-xs font-bold shadow-xs transition shrink-0 cursor-pointer"
          >
            <CreditCard className="w-4 h-4" />
            Pay &amp; Upgrade Now
          </button>
        </div>
      </div>
    );
  })()}

  {open === 'account' && (
    <div className="space-y-6">
      <SectionTitle 
        icon={Shield} 
        title={t('settings.accountSettings', 'Account Settings')} 
        text={tr('Manage owner information and security login PIN.', 'مالک کی معلومات اور سیکیورٹی لاگ ان پن منظم کریں۔', 'Malik ki maloomat aur security login PIN manage karein.')}
      />

      <div className="space-y-4">
        {/* Profile Card */}
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-2xs space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-[#FDF9EE] text-[#0B1F3A] border border-[#E5D39E] flex items-center justify-center font-bold text-lg">
              {ownerName.charAt(0).toUpperCase() || 'T'}
            </div>
            <div>
              <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">{tr('Workshop Owner', 'ورکشاپ مالک', 'Workshop Malik')}</span>
              <h3 className="text-base font-bold text-slate-900">{ownerName || 'Shahid Khan'}</h3>
              <p className="text-xs text-slate-500">{workshop.shopName || 'HABIB FABRICS & TAILORING SHOP'}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
              <span className="text-[10px] text-slate-400 font-bold uppercase block">{tr('Login Mobile Number', 'لاگ ان موبائل نمبر', 'Login Mobile Number')}</span>
              <span dir="ltr" className="text-xs font-mono font-bold text-slate-900 mt-0.5 block">{mobile || tr('Not set', 'درج نہیں', 'Darj nahi')}</span>
            </div>
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80">
              <span className="text-[10px] text-slate-400 font-bold uppercase block">{tr('Account Email', 'اکاؤنٹ ای میل', 'Account Email')}</span>
              <span dir="ltr" className="text-xs font-mono font-semibold text-slate-700 mt-0.5 block truncate">{email || tr('Not configured', 'درج نہیں', 'Darj nahi')}</span>
            </div>
          </div>
        </div>

        {/* Security PIN Card */}
        <div className="p-5 rounded-2xl bg-gradient-to-br from-[#FDF9EE] to-white border border-[#E5D39E]/70 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-[#0B1F3A] text-white flex items-center justify-center shrink-0 shadow-xs">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-900">{tr('Security Login PIN', 'سیکیورٹی لاگ ان پن', 'Security Login PIN')}</h4>
              <p className="text-xs text-slate-600 mt-0.5">
                {tr('Used by the tailor/owner to quickly log in to the dashboard.', 'ڈیش بورڈ میں فوری لاگ ان کے لیے استعمال ہوتا ہے۔', 'Dashboard mein fauri login ke liye istemal hota hai.')}
              </p>
              <div className="flex items-center gap-2 mt-2">
                <span className="text-xs font-mono font-black tracking-widest text-[#0B1F3A] bg-white px-2.5 py-1 rounded-md border border-[#E5D39E]">
                  ● ● ● ● ● ●
                </span>
                <span className="text-[11px] font-semibold text-emerald-700">{tr('Active & Protected', 'محفوظ اور فعال', 'Mehfooz aur Active')}</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              setPinError('');
              setPinSuccess('');
              setOldPin('');
              setNewPin('');
              setConfirmPin('');
              setBackendPassword('');
              setShowOldPin(false);
              setShowNewPin(false);
              setShowConfirmPin(false);
              setShowBackendPassword(false);
              setPinModalOpen(true);
            }}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B1F3A] hover:bg-[#102B4F] text-white text-xs font-bold shadow-xs transition shrink-0 active:scale-95 cursor-pointer"
          >
            <KeyRound className="w-4 h-4" />
            {tr('Change Password & PIN', 'پاس ورڈ اور پن تبدیل کریں', 'Password aur PIN Badlein')}
          </button>
        </div>
      </div>
    </div>
  )}
 {open==='tailoring'&&<><SectionTitle icon={Ruler} title={t('settings.tailoringPref', 'Tailoring Preferences')} text={tr('Set defaults used by your workshop.', 'ورکشاپ کی بنیادی ترتیبات منتخب کریں۔', 'Workshop ki bunyadi tarjeehat muntakhib karein.')}/><div className="mt-5 max-w-sm"><label className="block text-xs font-semibold mb-1.5">{tr('Default Measurement Unit', 'ناپ کا بنیادی یونٹ', 'Naap Ka Bunyadi Unit')}</label><select value={defaultUnit} onChange={e=>setDefaultUnit(e.target.value as any)} className="w-full px-3.5 py-2.5 border rounded-xl text-sm"><option value="Inches">{tr('Inches', 'انچ', 'Inches')}</option><option value="CM">{tr('CM', 'سینٹی میٹر', 'CM')}</option></select></div></>}
 
  {open==='backup'&&<div className="space-y-5">
    <SectionTitle
      icon={Database}
      title={t('settings.backupData', 'Data & Backup')}
      text={tr('Download or restore your shop data.', 'اپنی دکان کا ڈیٹا ڈاؤن لوڈ یا بحال کریں۔', 'Apni dukan ka data download ya restore karein.')}
    />

    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {[
        { label: tr('Customers', 'کسٹمرز', 'Customers'), count: customers.length },
        { label: tr('Orders', 'آرڈرز', 'Orders'), count: orders.length },
        { label: tr('Payments', 'ادائیگیاں', 'Payments'), count: payments.length },
        { label: tr('Workers', 'ورکرز', 'Workers'), count: staff.length },
      ].map((item) => (
        <div key={item.label} className="px-4 py-3.5 rounded-2xl bg-[#F6F7FA] border border-slate-200/80">
          <p className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">{item.label}</p>
          <p dir="ltr" className="text-2xl font-extrabold text-[#0B1F3A] tabular-nums mt-1 text-start">{item.count}</p>
        </div>
      ))}
    </div>

    {backupNotice && (
      <div className={`px-4 py-3 rounded-xl border text-xs font-semibold flex items-start justify-between gap-2 min-w-0 ${
        backupNotice.type === 'success'
          ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
          : 'bg-rose-50 border-rose-200 text-rose-700'
      }`}>
        <div className="flex items-start gap-2 min-w-0 flex-1">
          {backupNotice.type === 'success'
            ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
            : <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />}
          <span className="break-words min-w-0 leading-relaxed">{backupNotice.text}</span>
        </div>
        <button type="button" onClick={() => setBackupNotice(null)} className="shrink-0 mt-0.5 opacity-70 hover:opacity-100 cursor-pointer">
          <X className="w-4 h-4" />
        </button>
      </div>
    )}

    <div className="grid sm:grid-cols-2 gap-4 min-w-0">
      <div className="min-w-0 p-5 rounded-2xl border border-slate-200 bg-white flex flex-col justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EEF3F9] text-[#0B1F3A] flex items-center justify-center shrink-0">
              <Download className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-[#0B1F3A]">{tr('Backup Data', 'ڈیٹا بیک اپ', 'Backup Data')}</h3>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed pt-1">
            {tr('Save all records as a .json file.', 'تمام ریکارڈز .json فائل میں محفوظ کریں۔', 'Tamam records .json file mein mehfooz karein.')}
          </p>
          {lastBackupAt && (
            <p className="text-[11px] text-slate-400 font-medium pt-1">
              {tr('Last backup:', 'آخری بیک اپ:', 'Aakhri backup:')}{' '}
              <span dir="ltr" className="tabular-nums text-slate-600 font-semibold">{formatBackupTime(lastBackupAt)}</span>
            </p>
          )}
        </div>
        <button
          type="button"
          disabled={isBackingUp || isRestoring}
          onClick={backupAll}
          className="w-full py-2.5 px-4 rounded-xl bg-[#0B1F3A] hover:bg-[#102B4F] disabled:opacity-60 text-white text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
        >
          {isBackingUp ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
          {tr('Download Backup', 'بیک اپ ڈاؤن لوڈ کریں', 'Download Backup')}
        </button>
      </div>

      <div className="min-w-0 p-5 rounded-2xl border border-slate-200 bg-white flex flex-col justify-between gap-4">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-[#C89214] flex items-center justify-center shrink-0">
              <Upload className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-[#0B1F3A]">{tr('Restore Data', 'ڈیٹا بحال کریں', 'Restore Data')}</h3>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed pt-1">
            {tr('Upload a saved .json backup file.', 'محفوظ کی گئی .json بیک اپ فائل اپلوڈ کریں۔', 'Mehfooz .json backup file upload karein.')}
          </p>
          {pendingRestore && (
            <div className="mt-2 p-3 rounded-xl bg-[#F6F7FA] border border-slate-200 text-[11px] space-y-1 min-w-0">
              <p className="font-bold text-[#0B1F3A] break-all">{pendingRestore.file.name}</p>
              <p className="text-slate-500 tabular-nums">
                {pendingRestore.customers} {tr('Customers', 'کسٹمرز', 'Customers')} · {pendingRestore.orders} {tr('Orders', 'آرڈرز', 'Orders')} · {pendingRestore.payments} {tr('Payments', 'ادائیگیاں', 'Payments')}
              </p>
              {pendingRestore.exportedAt && (
                <p dir="ltr" className="text-slate-400 tabular-nums text-start">{formatBackupTime(pendingRestore.exportedAt)}</p>
              )}
            </div>
          )}
        </div>

        <div>
          <input
            ref={backupRef}
            type="file"
            accept=".json,application/json"
            onChange={handlePickBackupFile}
            className="hidden"
          />
          {pendingRestore ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={isRestoring}
                onClick={confirmRestoreBackup}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#0B1F3A] hover:bg-[#102B4F] disabled:opacity-60 text-white text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
              >
                {isRestoring ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
                {isRestoring ? tr('Restoring...', 'بحال ہو رہا ہے...', 'Restore ho raha hai...') : tr('Restore Now', 'اب بحال کریں', 'Restore Now')}
              </button>
              <button
                type="button"
                disabled={isRestoring}
                onClick={() => setPendingRestore(null)}
                className="py-2.5 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-bold transition cursor-pointer disabled:opacity-50"
              >
                {tr('Cancel', 'منسوخ', 'Cancel')}
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={isRestoring}
              onClick={() => backupRef.current?.click()}
              className="w-full py-2.5 px-4 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 disabled:opacity-60 text-[#0B1F3A] text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              {tr('Choose Backup File', 'بیک اپ فائل منتخب کریں', 'Choose Backup File')}
            </button>
          )}
        </div>
      </div>
    </div>
  </div>}
  {open==='digital'&&(!canUseDigitalShop ? (
    <div className="min-h-[360px] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-emerald-200 bg-emerald-50/60 p-7 text-center shadow-sm">
        <div className="mx-auto w-12 h-12 rounded-2xl bg-white border border-emerald-200 text-[#0B1F3A] flex items-center justify-center">
          <Globe2 className="w-6 h-6"/>
        </div>
        <h2 className="mt-4 text-lg font-bold text-slate-900">Digital Shop is a Paid Feature</h2>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          Your current <strong>Starter (Free)</strong> plan does not include Digital Shop publishing on Find Tailors. Upgrade to <strong>Professional (Rs. 499)</strong> or <strong>Business (Rs. 999)</strong> to publish your shop, upload cover/profile pictures, and get discovered by customers across Pakistan.
        </p>
        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => handleOpenUpgrade('professional')}
            className="w-full py-3 rounded-xl bg-[#0B1F3A] hover:bg-[#102B4F] text-white font-bold text-xs shadow-md transition cursor-pointer flex items-center justify-center gap-1.5"
          >
            <span>Upgrade to Professional (Rs. 499 / mo)</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setOpen('plan')}
            className="w-full py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-[#0B1F3A] transition cursor-pointer"
          >
            View all plans &amp; pricing →
          </button>
        </div>
      </div>
    </div>
  ) : (
    <>
      <SectionTitle icon={Globe2} title="Digital Shop" text="Your public profile in Find Tailors."/>
      <div className="mt-4 p-4 sm:p-5 rounded-2xl border-2 border-emerald-200 bg-gradient-to-r from-emerald-50/90 via-emerald-50/40 to-white flex items-center justify-between gap-4 shadow-2xs">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-sm font-bold text-slate-900">Publish on Find Tailors</p>
            <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${publicShop ? 'bg-emerald-100 text-[#0B1F3A] border-emerald-300' : 'bg-slate-200 text-slate-600 border-slate-300'}`}>
              {publicShop ? '✓ Active & Published' : 'Hidden / Offline'}
            </span>
          </div>
          <p className="text-xs text-slate-600 mt-1">
            {publicShop ? 'Your workshop is visible to customers in Find Tailors & Near Me directory.' : 'Turn this toggle ON to make your workshop visible to customers searching in Find Tailors.'}
          </p>
        </div>
        <div className="shrink-0">
          <Toggle checked={publicShop} onChange={setPublicShop}/>
        </div>
      </div>
      {/* Shareable Digital Shop Link */}
      {(() => {
        const rawSlug = (shopName || workshop.shopName || '').toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
        const shopUrl = `https://www.darzzy.com/shop/${rawSlug || 'my-shop'}`;
        return (
          <div className="mt-3 p-4 rounded-2xl border border-emerald-200 bg-white shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <Store className="w-4 h-4 text-[#0B1F3A]" />
                <p className="text-xs font-bold text-slate-900">Your Direct Digital Shop Link</p>
              </div>
              <p className="text-xs text-slate-500 font-mono mt-0.5 truncate select-all">{shopUrl}</p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  if (navigator.clipboard) {
                    navigator.clipboard.writeText(shopUrl);
                    setSaved(true);
                    setTimeout(() => setSaved(false), 2000);
                  }
                }}
                className="px-3 py-1.5 rounded-xl bg-[#FDF9EE] hover:bg-emerald-100 text-[#0B1F3A] text-xs font-bold transition flex items-center gap-1.5 cursor-pointer"
              >
                <Share2 className="w-3.5 h-3.5" />
                <span>Copy Link</span>
              </button>
              <a
                href={shopUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition flex items-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Visit Shop</span>
              </a>
            </div>
          </div>
        );
      })()}
      <div className="grid sm:grid-cols-2 gap-5 mt-5">
        <div className="rounded-2xl border p-4 bg-slate-50/60">
          <div className="h-36 rounded-xl overflow-hidden bg-slate-900 mb-3 flex items-center justify-center border border-slate-200">
            {coverUrl ? <img src={coverUrl} className="w-full h-full object-contain select-none"/> : <div className="h-full flex items-center justify-center text-xs text-slate-400">Shop Cover Image</div>}
          </div>
          <input ref={coverRef} type="file" accept="image/*" onChange={imageUpload(setCoverUrl,'cover',1400)} className="hidden"/>
          <button onClick={()=>coverRef.current?.click()} className="px-3 py-2 rounded-xl border bg-white text-xs font-semibold hover:bg-slate-50 cursor-pointer">
            <Upload className="w-3.5 h-3.5 inline mr-1"/>Upload Cover (auto-compressed to WebP ≤ 500 KB)
          </button>
          <p className="text-[10px] text-slate-500 mt-2">This large cover photo appears behind your shop in Find Tailors.</p>
        </div>
        <div className="rounded-2xl border p-4 bg-slate-50/60">
          <div className="flex items-center gap-3 mb-4">
            <div className="relative shrink-0">
              {logoUrl ? <img src={logoUrl} className="w-20 h-20 rounded-full object-cover border-2 border-[#0B1F3A]"/> : <div className="w-20 h-20 rounded-full bg-white border flex items-center justify-center text-[11px] text-slate-400">Master Tailor</div>}
            </div>
            <div>
              <input ref={logoRef} type="file" accept="image/*" onChange={imageUpload(setLogoUrl,'profile',700)} className="hidden"/>
              <button onClick={()=>logoRef.current?.click()} className="px-3 py-2 rounded-xl border bg-white text-xs font-semibold hover:bg-slate-50 cursor-pointer">
                <Upload className="w-3.5 h-3.5 inline mr-1"/>Upload Tailor Profile Photo
              </button>
              <p className="text-[10px] text-slate-500 mt-2">This photo appears as the small Master Tailor picture with your shop in Find Tailors.</p>
            </div>
          </div>
          <Field label="Shop Name" value={shopName} onChange={setShopName}/>
          <div className="mt-3"><Field label="Shop Tagline" value={tagline} onChange={setTagline}/></div>
          <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3">
            <div className="flex items-center gap-3">
              <div className="relative h-16 w-28 rounded-lg overflow-hidden bg-slate-200 shrink-0">
                {coverUrl ? <img src={coverUrl} className="w-full h-full object-cover"/> : null}
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent"/>
                <span className="absolute bottom-2 left-2 text-white text-[10px] font-bold truncate max-w-20">{shopName||'Shop Name'}</span>
                {logoUrl ? <img src={logoUrl} className="absolute bottom-1.5 right-1.5 w-7 h-7 rounded-full object-cover border-2 border-white"/> : <div className="absolute bottom-1.5 right-1.5 w-7 h-7 rounded-full bg-white/80"/>}
              </div>
              <div>
                <p className="text-[11px] font-bold text-[#0B1F3A]">Find Tailors Preview</p>
                <p className="text-[10px] text-slate-600">Cover photo + shop name + Master Tailor profile photo.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="grid sm:grid-cols-2 gap-4 mt-4">
        <Field label="WhatsApp" value={whatsapp} onChange={setWhatsapp}/>
        <Field label="City" value={city} onChange={setCity}/>
        <Field label="Area / Locality" value={area} onChange={setArea}/>
        <Field label="Shop Address" value={address} onChange={setAddress}/>
        <Field label="Working Hours" value={workingHours} onChange={setWorkingHours}/>
        <Field label="Price Range" value={priceRange} onChange={setPriceRange}/>
        <Field label="Services" value={servicesText} onChange={setServicesText}/>
        <Field label="Specialties" value={specialtiesText} onChange={setSpecialtiesText}/>
      </div>
      <div className="mt-4">
        <label className="text-xs font-semibold">Shop Description</label>
        <textarea value={description} onChange={e=>setDescription(e.target.value)} className="w-full mt-1 min-h-24 px-3.5 py-2.5 bg-slate-50 border rounded-xl text-sm"/>
      </div>
    </>
  ))}
  {open==='team'&&(!canManageStaff ? (
    <div className="min-h-[360px] flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-amber-200 bg-amber-50/60 p-7 text-center shadow-sm">
        <div className="mx-auto w-12 h-12 rounded-2xl bg-white border border-amber-200 text-amber-600 flex items-center justify-center">
          <LockKeyhole className="w-5 h-5"/>
        </div>
        <h2 className="mt-4 text-lg font-bold text-slate-900">Staff &amp; Team is a Business feature</h2>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          Your current plan does not include Staff &amp; Team management. Upgrade your subscription to unlock this feature.
        </p>
        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => handleOpenUpgrade('business')}
            className="w-full py-3 rounded-xl bg-[#0B1F3A] hover:bg-[#102B4F] text-white font-bold text-xs shadow-md transition cursor-pointer flex items-center justify-center gap-1.5"
          >
            <span>Upgrade to Business Plan (Rs. 999 / mo)</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setOpen('plan')}
            className="w-full py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-[#0B1F3A] transition cursor-pointer"
          >
            View all plans &amp; pricing →
          </button>
        </div>
      </div>
    </div>
  ) : (() => {
    const isTailorMember = (s: StaffMember) => s.roleType === 'tailor' || (!['cashier', 'inventory_staff', 'manager'].includes(s.roleType || '') && !['POS Cashier', 'Inventory Staff', 'Manager', 'Store Manager'].includes(s.role || ''));
    const tailoringStaff = staff.filter(isTailorMember);
    const inventoryStaff = staff.filter(s => !isTailorMember(s));
    const currentList = teamFilter === 'tailors' ? tailoringStaff : teamFilter === 'inventory' ? inventoryStaff : staff;

    return (
      <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#0B1F3A] tracking-tight">
            {tr('Workers Accounts', 'ورکرز اکاؤنٹس', 'Workers Accounts')}
          </h1>

          <button
            type="button"
            onClick={openAddStaff}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full bg-[#0B1F3A] hover:bg-[#102B4F] text-white text-xs sm:text-sm font-bold shadow-xs transition-colors cursor-pointer shrink-0 self-start sm:self-auto"
          >
            <Plus className="w-4 h-4 text-[#E4B334] stroke-[2.5]" />
            <span>{tr('Add Worker', 'نیا ورکر', 'Add Worker')}</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 pb-1">
          <div className="inline-flex rounded-full bg-white border border-slate-200/80 p-1 shadow-[0_2px_8px_rgba(11,31,58,0.03)]">
            {(['monthly', 'annual', 'all'] as const).map(mode => (
              <button
                key={mode}
                type="button"
                onClick={() => setTeamPeriod(mode)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                  teamPeriod === mode ? 'bg-[#0B1F3A] text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {mode === 'monthly'
                  ? tr('Monthly', 'ماہانہ', 'Mahana')
                  : mode === 'annual'
                    ? tr('Annual', 'سالانہ', 'Salana')
                    : tr('All Time', 'مکمل', 'All Time')}
              </button>
            ))}
          </div>
          {teamPeriod === 'monthly' && (
            <select
              value={teamMonth}
              onChange={e => setTeamMonth(Number(e.target.value))}
              className="bg-white border border-slate-200/80 rounded-full px-3.5 py-2 text-xs font-bold text-[#0B1F3A] cursor-pointer shadow-[0_2px_8px_rgba(11,31,58,0.03)] focus:outline-none"
            >
              {teamMonthNames.map((m, idx) => <option key={m} value={idx}>{m}</option>)}
            </select>
          )}
          {teamPeriod !== 'all' && (
            <select
              value={teamYear}
              onChange={e => setTeamYear(Number(e.target.value))}
              className="bg-white border border-slate-200/80 rounded-full px-3.5 py-2 text-xs font-bold text-[#0B1F3A] cursor-pointer shadow-[0_2px_8px_rgba(11,31,58,0.03)] focus:outline-none"
            >
              {[new Date().getFullYear(), new Date().getFullYear() - 1].map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          )}
        </div>

        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {currentList.map(s => {
            const st = profileStats(s);
            const isTailor = isTailorMember(s);
            const rateUnit =
              st.payType === 'Monthly Salary'
                ? tr('Monthly', 'ماہانہ', 'Monthly')
                : st.payType === 'Per Piece'
                  ? tr('Per Piece', 'فی پیس', 'Per Piece')
                  : tr('Per Suit', 'فی سوٹ', 'Per Suit');
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => { setShowSelectedStaffPin(false); setSelectedStaff(s); }}
                className="text-start p-4 rounded-2xl border border-slate-200/75 hover:border-[#0B1F3A]/30 hover:shadow-md shadow-[0_2px_10px_rgba(11,31,58,0.03)] transition-all cursor-pointer bg-white space-y-3.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-full bg-[#0B1F3A] text-white flex items-center justify-center font-bold text-sm shrink-0">
                      {isTailor ? (s.name?.trim().charAt(0).toUpperCase() || <UserRound className="w-5 h-5"/>) : <BriefcaseBusiness className="w-5 h-5"/>}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm sm:text-[15px] font-bold text-[#0B1F3A] truncate">{s.name}</p>
                      <p dir="ltr" className="text-xs font-medium text-slate-400 tabular-nums text-start truncate">{s.phone || s.role}</p>
                      <p className="text-[11px] font-semibold text-slate-500 mt-0.5 tabular-nums">
                        {rateUnit}: <strong className="text-[#0B1F3A]">{st.rate.toLocaleString()}</strong>
                      </p>
                    </div>
                  </div>
                  <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full shrink-0 ${s.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                    {s.active && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                    {s.active ? tr('Active', 'فعال', 'Active') : tr('Inactive', 'معطل', 'Inactive')}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="bg-[#F6F7FA] rounded-xl p-2.5">
                    <b className="text-base font-extrabold text-[#0B1F3A] tabular-nums block leading-none">{st.suitsCompleted}</b>
                    <p className="text-[10px] font-semibold text-slate-500 mt-1">{tr('Suits', 'سوٹ', 'Suits')}</p>
                  </div>
                  <div className="bg-amber-50/70 rounded-xl p-2.5">
                    <b className="text-base font-extrabold text-amber-700 tabular-nums block leading-none">{st.pending}</b>
                    <p className="text-[10px] font-semibold text-slate-500 mt-1">{tr('Pending', 'جاری', 'Pending')}</p>
                  </div>
                  <div className="bg-emerald-50/70 rounded-xl p-2.5">
                    <b className="text-base font-extrabold text-emerald-700 tabular-nums block leading-none">{st.completed}</b>
                    <p className="text-[10px] font-semibold text-slate-500 mt-1">{tr('Done', 'مکمل', 'Done')}</p>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center pt-2.5 border-t border-slate-100">
                  <div>
                    <p className="text-[10px] font-semibold text-slate-400 uppercase">{tr('Earned', 'بنی رقم', 'Earned')}</p>
                    <b dir="ltr" className="text-sm font-extrabold text-[#0B1F3A] tabular-nums">{st.estimated.toLocaleString()}</b>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold text-slate-400 uppercase">{tr('Paid', 'وصول', 'Paid')}</p>
                    <b dir="ltr" className="text-sm font-extrabold text-emerald-700 tabular-nums">{st.paid.toLocaleString()}</b>
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold text-slate-400 uppercase">{tr('Balance', 'باقی', 'Balance')}</p>
                    <b dir="ltr" className="text-sm font-extrabold text-rose-600 tabular-nums">{st.balance.toLocaleString()}</b>
                  </div>
                </div>
              </button>
            );
          })}
          {!currentList.length && (
            <div className="sm:col-span-2 xl:col-span-3 p-10 text-center bg-white border border-dashed border-slate-200 rounded-2xl text-xs text-slate-400 font-medium">
              {tr('No workers added yet.', 'ابھی کوئی ورکر شامل نہیں کیا گیا۔', 'Abhi koi worker add nahi kiya gaya.')}
            </div>
          )}
        </div>
      </div>
    );
  })())}
 {open==='language'&&<div className="space-y-6">
   <SectionTitle icon={MessageSquare} title={t('settings.languageDisplay', 'Language & Display')} text={tr('Choose interface language and system preferences.', 'ایپ کی زبان اور ڈسپلے کی ترتیبات منتخب کریں۔', 'App ki zuban aur display ki tarjeehat muntakhib karein.')}/>
   <div className="grid sm:grid-cols-2 gap-5 mt-5">
     <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
       <label className="text-xs font-bold text-slate-900 block">{t('settings.interfaceLanguage', 'Interface Language')}</label>
       <div className="space-y-2">
         {[
           { id: 'en' as Language, title: 'English', desc: tr('Standard English interface', 'انگریزی انٹرفیس', 'Standard English interface') },
            { id: 'roman' as Language, title: 'Roman Urdu', desc: tr('Roman Urdu interface (Customer, Silai, Naap, Khata)', 'رومن اردو انٹرفیس', 'Roman Urdu interface (Gahak, Silai, Naap, Khata)') },
            { id: 'ur' as Language, title: 'اردو', desc: 'مکمل اردو انٹرفیس' },
         ].map((opt) => (
           <div
             key={opt.id}
             onClick={() => setLanguage(opt.id)}
             className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition ${
               language === opt.id
                 ? 'border-[#0B1F3A] bg-emerald-50 text-[#0B1F3A] font-bold ring-2 ring-[#0B1F3A]/20'
                 : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
             }`}
           >
             <div>
               <p className={`text-sm ${opt.id === 'ur' ? 'font-urdu font-bold text-base' : 'font-bold'}`}>{opt.title}</p>
               <p className="text-[11px] text-slate-500 mt-0.5">{opt.desc}</p>
             </div>
             <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 ${language === opt.id ? 'border-[#0B1F3A] bg-[#0B1F3A] text-white' : 'border-slate-300'}`}>
               {language === opt.id && <Check className="w-3 h-3" />}
             </div>
           </div>
         ))}
       </div>
     </div>
     <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-3">
       <label className="text-xs font-bold text-slate-900 block">{t('settings.currency', 'Currency')}</label>
       <select value={currency} onChange={e=>setCurrency(e.target.value)} className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-sm font-bold">
         <option value="PKR">PKR (Rs. Pakistani Rupee)</option>
         <option value="SAR">SAR (Saudi Riyal)</option>
         <option value="AED">AED (UAE Dirham)</option>
         <option value="USD">USD ($ US Dollar)</option>
       </select>
       <div className="p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200 text-xs text-emerald-900">
         <CheckCircle2 className="w-4 h-4 text-[#0B1F3A] inline mr-1" />
         <span>
           {tr(
             'Changing language instantly updates all menus, measurements, orders, customers, payments, and print slips across the entire app.',
             'زبان تبدیل کرنے پر پوری ایپ، ناپ، آرڈرز، کسٹمرز، ادائیگیاں اور پرنٹ سلپس فوراً منتخب زبان میں تبدیل ہو جاتے ہیں۔',
             'Zuban badalne par poori app, naap, orders, customers, payments aur print slips fauran tabdeel ho jate hain.'
           )}
         </span>
       </div>
     </div>
   </div>
 </div>}
 {!teamOnly && open !== 'backup' && <div className="pt-5 mt-5 border-t flex justify-end"><button onClick={save} className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B1F3A] text-white text-xs font-semibold cursor-pointer"><Save className="w-4 h-4"/>{tr('Save Settings', 'سیٹنگز محفوظ کریں', 'Settings Mehfooz Karein')}</button></div>}</div></div>
  {staffModal && (
    <div
      dir={isRTL ? 'rtl' : 'ltr'}
      onClick={() => setStaffModal(false)}
      className="fixed inset-0 z-50 bg-[#0B1F3A]/55 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-3xl w-full max-w-lg shadow-2xl border border-slate-200/80 overflow-hidden my-auto max-h-[calc(100vh-2rem)] flex flex-col"
      >
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#0B1F3A] text-[#E4B334] flex items-center justify-center shrink-0">
              <UserRound className="w-5 h-5" />
            </div>
            <h2 className="text-lg font-extrabold text-[#0B1F3A]">
              {selectedStaff
                ? tr('Edit Worker', 'ورکر ترمیم کریں', 'Edit Worker')
                : tr('Add Worker', 'نیا ورکر شامل کریں', 'Add Worker')}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setStaffModal(false)}
            className="w-8 h-8 rounded-full text-slate-400 hover:text-[#0B1F3A] hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <div className="px-6 py-5 overflow-y-auto space-y-4 flex-1">
          {staffCategory === 'tailor' ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#0B1F3A] mb-1">
                    {tr('Full Name', 'ورکر کا نام', 'Full Name')} *
                  </label>
                  <input
                    type="text"
                    value={staffName}
                    onChange={e => setStaffName(e.target.value)}
                    placeholder={tr('e.g. Aslam Khan', 'مثلاً: اسلم خان', 'e.g. Aslam Khan')}
                    className="w-full px-3.5 py-2.5 bg-[#F6F7FA] focus:bg-white border border-slate-200 focus:border-[#0B1F3A] rounded-xl text-sm font-medium text-[#0B1F3A] outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0B1F3A] mb-1">
                    {tr('Mobile (Login)', 'موبائل نمبر (لاگ ان)', 'Mobile (Login)')} *
                  </label>
                  <input
                    type="tel"
                    dir="ltr"
                    value={staffPhone}
                    onChange={e => setStaffPhone(e.target.value)}
                    placeholder="0300 1234567"
                    className="w-full px-3.5 py-2.5 bg-[#F6F7FA] focus:bg-white border border-slate-200 focus:border-[#0B1F3A] rounded-xl text-sm font-medium text-[#0B1F3A] tabular-nums text-start outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#0B1F3A] mb-1">
                    {tr('Login PIN (6 digits)', 'پن کوڈ (6 ہندسے)', 'Login PIN (6 digits)')} *
                  </label>
                  <div className="relative">
                    <input
                      type={showStaffPin ? 'text' : 'password'}
                      inputMode="numeric"
                      dir="ltr"
                      minLength={6}
                      maxLength={6}
                      value={staffPin}
                      onChange={e => setStaffPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="123456"
                      className="w-full px-3.5 py-2.5 pe-10 bg-[#F6F7FA] focus:bg-white border border-slate-200 focus:border-[#0B1F3A] rounded-xl text-sm font-bold text-[#0B1F3A] tabular-nums text-start outline-hidden"
                    />
                    <button
                      type="button"
                      onClick={() => setShowStaffPin(!showStaffPin)}
                      className="absolute end-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0B1F3A] cursor-pointer"
                    >
                      {showStaffPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0B1F3A] mb-1">
                    {tr('Role', 'کام / عہدہ', 'Role')}
                  </label>
                  <select
                    value={staffRole}
                    onChange={e => setStaffRole(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#F6F7FA] focus:bg-white border border-slate-200 focus:border-[#0B1F3A] rounded-xl text-sm font-semibold text-[#0B1F3A] outline-hidden"
                  >
                    <option value="Worker">{tr('Worker / Karigar', 'ورکر / کاریگر', 'Worker')}</option>
                    <option value="Master Tailor">{tr('Master Tailor', 'ماسٹر درزی', 'Master Tailor')}</option>
                    <option value="Master Cutter">{tr('Master Cutter', 'ماسٹر کٹر', 'Master Cutter')}</option>
                    <option value="Stitching Specialist">{tr('Stitching Specialist', 'سلائی کاریگر', 'Stitching Specialist')}</option>
                    <option value="Presser & Finisher">{tr('Presser & Finisher', 'پریس اور فنشنگ', 'Presser & Finisher')}</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#0B1F3A] mb-1">
                    {tr('Pay Type', 'اجرت کا طریقہ', 'Pay Type')}
                  </label>
                  <select
                    value={payType}
                    onChange={e => setPayType(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 bg-[#F6F7FA] focus:bg-white border border-slate-200 focus:border-[#0B1F3A] rounded-xl text-sm font-semibold text-[#0B1F3A] outline-hidden"
                  >
                    <option value="Per Suit">{tr('Per Suit', 'فی سوٹ', 'Per Suit')}</option>
                    <option value="Monthly Salary">{tr('Monthly Salary', 'ماہانہ تنخواہ', 'Monthly Salary')}</option>
                    <option value="Per Piece">{tr('Per Piece', 'فی پیس', 'Per Piece')}</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#0B1F3A] mb-1">
                    {payType === 'Monthly Salary'
                      ? tr('Monthly Salary', 'ماہانہ تنخواہ', 'Monthly Salary')
                      : tr('Rate Per Suit', 'فی سوٹ ریٹ', 'Rate Per Suit')}
                  </label>
                  <input
                    type="number"
                    dir="ltr"
                    value={payRate}
                    onChange={e => setPayRate(e.target.value)}
                    placeholder={payType === 'Monthly Salary' ? '25000' : '600'}
                    className="w-full px-3.5 py-2.5 bg-[#F6F7FA] focus:bg-white border border-slate-200 focus:border-[#0B1F3A] rounded-xl text-sm font-bold text-[#0B1F3A] tabular-nums text-start outline-hidden"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-bold text-[#0B1F3A] mb-1">
                    {tr('Joining Date', 'شمولیت کی تاریخ', 'Joining Date')}
                  </label>
                  <input
                    type="date"
                    dir="ltr"
                    value={joiningDate}
                    onChange={e => setJoiningDate(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#F6F7FA] focus:bg-white border border-slate-200 focus:border-[#0B1F3A] rounded-xl text-sm font-medium text-[#0B1F3A] outline-hidden"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#0B1F3A] mb-1">
                    {tr('Note (Optional)', 'نوٹ (اختیاری)', 'Note')}
                  </label>
                  <input
                    type="text"
                    value={staffNotes}
                    onChange={e => setStaffNotes(e.target.value)}
                    placeholder={tr('Optional note...', 'کوئی نوٹ...', 'Optional note...')}
                    className="w-full px-3.5 py-2.5 bg-[#F6F7FA] focus:bg-white border border-slate-200 focus:border-[#0B1F3A] rounded-xl text-sm text-[#0B1F3A] outline-hidden"
                  />
                </div>
              </div>
            </>
          ) : (
            <div className="grid sm:grid-cols-2 gap-3.5">
              <Field label="Full Name *" value={staffName} onChange={setStaffName} placeholder="e.g. Asim Raza" />
              <Field label="Mobile (Login) *" value={staffPhone} onChange={setStaffPhone} placeholder="03001234567" />
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-[#0B1F3A] mb-1 block">Role *</label>
                <select
                  value={staffRoleType}
                  onChange={e => {
                    const val = e.target.value;
                    setStaffRoleType(val);
                    setStaffRole(val === 'cashier' ? 'POS Cashier' : val === 'manager' ? 'Store Manager' : val === 'admin' ? 'System Admin' : 'Inventory Staff');
                  }}
                  className="w-full px-3.5 py-2.5 bg-[#F6F7FA] border border-slate-200 rounded-xl text-sm font-semibold text-[#0B1F3A]"
                >
                  <option value="cashier">POS Cashier</option>
                  <option value="inventory_staff">Stock Incharge</option>
                  <option value="manager">Store Manager</option>
                  <option value="admin">System Admin</option>
                </select>
              </div>
              <Field label="Login PIN (4–6 digits) *" value={staffPin} onChange={setStaffPin} type="password" placeholder="1234" />
              <Field label="Email (Optional)" value={loginEmail} onChange={setLoginEmail} type="email" placeholder="name@example.com" />
            </div>
          )}
        </div>

        {/* Clean White Footer */}
        <div className="px-6 py-4 bg-white border-t border-slate-100 flex items-center justify-between gap-2 shrink-0">
          <div>
            {selectedStaff && (
              <button
                type="button"
                onClick={async () => {
                  const ok = confirm(
                    tr(
                      `Delete ${selectedStaff.name}?`,
                      `کیا آپ ${selectedStaff.name} کو حذف کرنا چاہتے ہیں؟`,
                      `Delete ${selectedStaff.name}?`
                    )
                  );
                  if (ok) {
                    await onDeleteStaff(selectedStaff.id);
                    setStaffModal(false);
                  }
                }}
                className="px-3 py-2 rounded-xl text-rose-600 bg-rose-50 hover:bg-rose-100 text-xs font-bold transition-colors cursor-pointer inline-flex items-center gap-1"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{tr('Delete', 'حذف کریں', 'Delete')}</span>
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStaffModal(false)}
              className="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              {tr('Cancel', 'منسوخ', 'Cancel')}
            </button>
            <button
              type="button"
              disabled={isSubmittingStaff}
              onClick={submitStaff}
              className="px-5 py-2 rounded-xl bg-[#0B1F3A] hover:bg-[#102B4F] disabled:opacity-50 text-white text-xs sm:text-sm font-bold transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              {isSubmittingStaff ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin text-[#E4B334]" />
                  <span>{tr('Saving...', 'محفوظ ہو رہا ہے...', 'Saving...')}</span>
                </>
              ) : (
                <span>
                  {selectedStaff
                    ? tr('Save Changes', 'محفوظ کریں', 'Save Changes')
                    : tr('Save Worker', 'ورکر محفوظ کریں', 'Save Worker')}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  )}
 {(() => { const activeStaff = selectedStaff ? (staff.find(x => x.id === selectedStaff.id) || selectedStaff) : null; if (!activeStaff) return null; const st = profileStats(activeStaff); return <div dir={isRTL ? 'rtl' : 'ltr'} className="fixed inset-0 z-50 bg-[#0B1F3A]/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto" onClick={()=>setSelectedStaff(null)}>
  <div className="bg-white rounded-3xl w-full max-w-3xl p-5 sm:p-6 shadow-2xl border border-slate-200/80 max-h-[calc(100vh-2rem)] overflow-y-auto space-y-5" onClick={e=>e.stopPropagation()}>
   <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 pb-4 border-b border-slate-100">
    <div>
      <h2 className="text-xl font-extrabold text-[#0B1F3A]">{activeStaff.name}</h2>
      <p dir="ltr" className="text-xs text-slate-500 font-medium tabular-nums text-start mt-0.5">{activeStaff.phone || '—'} · {st.payType === 'Monthly Salary' ? tr('Monthly Salary', 'ماہانہ تنخواہ', 'Monthly') : st.payType === 'Per Piece' ? tr('Per Piece', 'فی پیس', 'Per Piece') : tr('Per Suit', 'فی سوٹ', 'Per Suit')} · {st.rate.toLocaleString()}</p>
      <div className="flex items-center gap-2 mt-2 flex-wrap">
        <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${activeStaff.active?'bg-emerald-50 text-emerald-700':'bg-slate-100 text-slate-500'}`}>{activeStaff.active && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}{activeStaff.active?tr('Active','فعال','Active'):tr('Inactive','معطل','Inactive')}</span>
        {activeStaff.pin && (
          <button type="button" onClick={() => setShowSelectedStaffPin(!showSelectedStaffPin)} className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#F4F5F7] text-[#0B1F3A] tabular-nums cursor-pointer">
            <KeyRound className="w-3 h-3" />
            <span>PIN: {showSelectedStaffPin ? activeStaff.pin : '••••'}</span>
            {showSelectedStaffPin ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
          </button>
        )}
      </div>
    </div>
    <div className="flex items-center gap-1.5 flex-wrap">
      <button type="button" onClick={()=>{setSelectedStaff(null);openEditStaff(activeStaff)}} className="px-3 py-1.5 rounded-xl bg-[#F4F5F7] hover:bg-slate-200 text-[#0B1F3A] text-xs font-bold cursor-pointer">{tr('Edit', 'ترمیم', 'Edit')}</button>
      <button type="button" onClick={toggleSelectedStaff} className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer ${activeStaff.active?'bg-amber-50 text-amber-700':'bg-emerald-50 text-emerald-700'}`}>{activeStaff.active?tr('Deactivate','معطل کریں','Deactivate'):tr('Activate','فعال کریں','Activate')}</button>
      <button type="button" onClick={deleteSelectedStaff} className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-600 text-xs font-bold cursor-pointer inline-flex items-center gap-1"><Trash2 className="w-3.5 h-3.5"/>{tr('Delete','حذف','Delete')}</button>
      <button type="button" onClick={()=>setSelectedStaff(null)} className="w-8 h-8 rounded-full hover:bg-slate-100 text-slate-400 flex items-center justify-center cursor-pointer"><X className="w-4.5 h-4.5"/></button>
    </div>
   </div>
   <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
     {[
       [tr('Suits', 'مکمل سوٹ', 'Suits'), st.suitsCompleted, 'text-[#0B1F3A]', 'bg-[#F6F7FA]'],
       [tr('Pending', 'جاری آرڈر', 'Pending'), st.pending, 'text-amber-700', 'bg-amber-50/70'],
       [tr('Done', 'مکمل آرڈر', 'Done'), st.completed, 'text-emerald-700', 'bg-emerald-50/70'],
       [tr('Earned', 'بنی رقم', 'Earned'), st.estimated.toLocaleString(), 'text-[#0B1F3A]', 'bg-[#F6F7FA]'],
       [tr('Paid', 'وصول', 'Paid'), st.paid.toLocaleString(), 'text-emerald-700', 'bg-emerald-50/70'],
       [tr('Balance', 'باقی', 'Balance'), st.balance.toLocaleString(), 'text-rose-600', 'bg-rose-50/70'],
     ].map(([label, val, txt, bg])=><div className={`p-3 rounded-xl text-center ${bg}`} key={String(label)}><b dir="ltr" className={`text-base font-extrabold tabular-nums block ${txt}`}>{val}</b><p className="text-[10px] font-semibold text-slate-500 mt-0.5">{label}</p></div>)}
   </div>
   <div>
     <h3 className="text-sm font-extrabold text-[#0B1F3A] mb-2.5">{tr('Assigned Orders', 'آرڈرز کی تفصیل', 'Assigned Orders')}</h3>
     <div className="space-y-2">{st.a.map(a=>{const o=orders.find(x=>x.id===a.orderId);const done=st.isAssignDone(a);const qty=st.getSuitQty(a.orderId);const ordAmt=st.payType==='Monthly Salary'?0:(qty*st.rate);const dateLabel=(a.completedAt||a.assignedAt)?new Date(a.completedAt||a.assignedAt).toLocaleDateString('en-GB'):'';return <div key={a.id} className="p-3.5 rounded-2xl border border-slate-200/75 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 bg-[#FAFBFD]"><div className="flex-1 min-w-0"><div className="flex flex-wrap items-center gap-2"><span dir="ltr" className="px-2 py-0.5 rounded-md bg-[#0B1F3A] text-white text-[11px] font-bold tabular-nums">{o?.orderNumber?`HF-${String(o.orderNumber).padStart(3,'0')}`:tr('Order','آرڈر','Order')}</span><span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${done?'bg-emerald-50 text-emerald-700':'bg-amber-50 text-amber-700'}`}>{done?tr('Done','مکمل','Done'):tr('Pending','جاری','Pending')}</span><span className="text-[11px] font-semibold text-slate-500">{qty} {tr('Suit','سوٹ','Suit')}</span>{dateLabel&&<span dir="ltr" className="text-[11px] text-slate-400 tabular-nums">{dateLabel}</span>}</div><p className="text-xs font-semibold text-[#0B1F3A] mt-1">{o?.customerName||''} · {o?.garment || a.workType}</p></div><div className="flex items-center gap-2.5 shrink-0">{st.payType !== 'Monthly Salary' ? <div className="text-end"><p dir="ltr" className={`text-sm font-extrabold tabular-nums ${done ? 'text-emerald-700' : 'text-amber-700'}`}>{ordAmt.toLocaleString()}</p><p dir="ltr" className="text-[10px] text-slate-400 tabular-nums">{qty} × {st.rate.toLocaleString()}</p></div> : <span className="text-[11px] text-slate-500">{tr('Salary','تنخواہ','Salary')}</span>}{!done&&<button type="button" onClick={()=>onUpdateAssignment(a.id,{status:'Completed',completedAt:new Date().toISOString()})} className="px-3 py-1.5 bg-emerald-600 text-white rounded-xl text-xs font-bold cursor-pointer">{tr('Complete','مکمل کریں','Complete')}</button>}{done&&o?.status!=='Completed'&&<button type="button" onClick={()=>confirmAssignmentOrder(a.orderId)} className="px-3 py-1.5 bg-[#0B1F3A] text-white rounded-xl text-xs font-bold cursor-pointer">{tr('Confirm','کنفرم','Confirm')}</button>}</div></div>})}{!st.a.length&&<div className="p-6 text-center text-xs text-slate-400 border border-dashed rounded-xl">{tr('No orders in this period.','اس مدت میں کوئی آرڈر نہیں۔','No orders in this period.')}</div>}</div>
   </div>
   <div className="p-4 rounded-2xl border border-slate-200/75 space-y-3">
     <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
       <h3 className="text-sm font-extrabold text-[#0B1F3A]">{tr('Payments', 'ادائیگیوں کا ریکارڈ', 'Payments')}</h3>
       <button type="button" onClick={()=>{setPaymentStaff(activeStaff);setPaymentAmount('');setPaymentNote('')}} className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0B1F3A] text-white rounded-xl text-xs font-bold cursor-pointer self-start sm:self-auto"><Banknote className="w-3.5 h-3.5 text-[#E4B334]"/>{tr('Record Payment','ادائیگی درج کریں','Record Payment')}</button>
     </div>
     <div className="space-y-1.5">{staffPayments.filter(p=>p.staffId===activeStaff.id).slice(0,10).map(p=><div key={p.id} className="flex justify-between items-center text-xs p-2.5 rounded-xl bg-[#F6F7FA]"><span className="font-semibold text-[#0B1F3A]">{p.paymentType} · <span dir="ltr" className="text-slate-400 tabular-nums">{new Date(p.paymentDate).toLocaleDateString('en-GB')}</span></span><b dir="ltr" className="text-sm font-extrabold text-emerald-700 tabular-nums">{p.amount.toLocaleString()}</b></div>)}</div>
   </div>
  </div>
 </div>; })()}
 {handoverId&&<div className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"><div className="bg-white rounded-2xl w-full max-w-md p-4 sm:p-6 max-h-[calc(100vh-2rem)] overflow-y-auto"><h2 className="font-semibold">Handover Work</h2><p className="text-xs text-slate-500 mt-1">Choose another active staff member for this work.</p><select value={handoverStaff} onChange={e=>setHandoverStaff(e.target.value)} className="w-full mt-4 px-3 py-2.5 border rounded-xl text-sm"><option value="">Select staff member</option>{staff.filter(s=>s.active&&s.id!==selectedStaff?.id).map(s=><option key={s.id} value={s.id}>{s.name} · {s.role}</option>)}</select><Field label="Handover Note" value={handoverNote} onChange={setHandoverNote} placeholder="Optional reason / note"/><div className="flex justify-end gap-2 mt-5"><button onClick={()=>setHandoverId(null)} className="px-4 py-2 bg-slate-100 rounded-xl text-xs">Cancel</button><button disabled={!handoverStaff} onClick={async()=>{try{const a=assignments.find(x=>x.id===handoverId);if(a&&selectedStaff)await onHandover(handoverId,handoverStaff,a.workType,handoverNote);setHandoverId(null)}catch(e:any){setError(e.message||'Handover failed')}}} className="px-4 py-2 bg-[#0B1F3A] text-white rounded-xl text-xs disabled:opacity-50">Confirm Handover</button></div></div></div>}
 {paymentStaff&&<div className="fixed inset-0 z-[60] bg-black/50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto"><div className="bg-white rounded-2xl w-full max-w-md p-4 sm:p-6 max-h-[calc(100vh-2rem)] overflow-y-auto"><h2 className="font-semibold">Record Payment — {paymentStaff.name}</h2><div className="space-y-3 mt-5"><Field label="Amount (Rs.)" value={paymentAmount} onChange={setPaymentAmount} type="number"/><div><label className="text-xs font-semibold">Payment Type</label><select value={paymentType} onChange={e=>setPaymentType(e.target.value as any)} className="w-full mt-1 px-3 py-2.5 border rounded-xl text-sm"><option>Salary</option><option>Work Payment</option><option>Advance</option><option>Adjustment</option></select></div><Field label="Note" value={paymentNote} onChange={setPaymentNote}/></div><div className="flex justify-end gap-2 mt-5"><button onClick={()=>setPaymentStaff(null)} className="px-4 py-2 bg-slate-100 rounded-xl text-xs">Cancel</button><button onClick={async()=>{try{await onAddStaffPayment(paymentStaff.id,Number(paymentAmount)||0,paymentType,paymentNote);setPaymentStaff(null)}catch(e:any){setError(e.message||'Payment failed')}}} className="px-4 py-2 bg-[#0B1F3A] text-white rounded-xl text-xs">Save Payment</button></div></div></div>}
   {/* UPGRADE PLAN & EASYPAISA PAYMENT MODAL */}
  {upgradeModalOpen && (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl w-full max-w-xl shadow-2xl border border-slate-100 overflow-hidden my-auto max-h-[calc(100vh-2rem)] flex flex-col">
        
        {/* Modal Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-[#0B1F3A] to-[#0B1F3A] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
              <Crown className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">Upgrade DARZZY Subscription</h3>
              <p className="text-xs text-emerald-100/80">Instant unlock with EasyPaisa verification</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setUpgradeModalOpen(false)}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition text-white/90 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1 text-slate-800">
          {upgradeSubmitted ? (
            /* SUBMITTED SUCCESS STATE */
            <div className="py-6 px-4 text-center space-y-4 animate-in zoom-in-95 duration-200">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-[#0B1F3A] flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <div className="space-y-1.5">
                <h4 className="text-lg font-bold text-slate-900">Upgrade Request Submitted Successfully!</h4>
                <p className="text-xs text-slate-600 max-w-md mx-auto leading-relaxed">
                  Thank you! Your payment proof has been submitted. Our team will verify your payment and upgrade your plan shortly.
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-left space-y-2 text-xs text-slate-700 max-w-md mx-auto">
                <div className="flex justify-between">
                  <span className="text-slate-500">Selected Plan:</span>
                  <span className="font-bold capitalize text-slate-900">{upgradePlan} ({upgradeCycle})</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Amount:</span>
                  <span className="font-bold text-[#0B1F3A]">Rs. {upgradePlan === 'professional' ? (upgradeCycle === 'yearly' ? '4,999' : '499') : (upgradeCycle === 'yearly' ? '9,999' : '999')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Payment Account:</span>
                  <span className="font-mono font-semibold text-slate-900">03004875992 (EasyPaisa)</span>
                </div>
                {upgradeTrxId && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Transaction ID:</span>
                    <span className="font-mono font-bold text-slate-900">{upgradeTrxId}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-500">Sender Mobile:</span>
                  <span className="font-medium text-slate-900">{upgradeSenderMobile}</span>
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => setUpgradeModalOpen(false)}
                  className="w-full max-w-md mx-auto py-3 rounded-xl bg-[#0B1F3A] hover:bg-[#102B4F] text-white text-xs font-bold shadow-md transition cursor-pointer"
                >
                  Done / Close
                </button>
              </div>
            </div>
          ) : (
            /* STEP BY STEP UPGRADE FORM */
            <>
              {/* Step 1: Select Plan */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                    1. Choose Plan &amp; Billing
                  </label>
                  <div className="inline-flex p-0.5 bg-slate-100 rounded-lg border border-slate-200 text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => setUpgradeCycle('monthly')}
                      className={`px-2.5 py-1 rounded-md transition ${upgradeCycle === 'monthly' ? 'bg-white text-slate-900 shadow-2xs font-bold' : 'text-slate-500'}`}
                    >
                      Monthly
                    </button>
                    <button
                      type="button"
                      onClick={() => setUpgradeCycle('yearly')}
                      className={`px-2.5 py-1 rounded-md transition flex items-center gap-1 ${upgradeCycle === 'yearly' ? 'bg-[#0B1F3A] text-white shadow-2xs font-bold' : 'text-slate-500'}`}
                    >
                      Annual <span className="text-[9px] text-amber-300 font-black">2 Mo Free</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {/* Pro Choice */}
                  <div
                    onClick={() => setUpgradePlan('professional')}
                    className={`p-3.5 rounded-2xl border-2 cursor-pointer transition relative ${upgradePlan === 'professional' ? 'border-[#0B1F3A] bg-emerald-50/40 ring-2 ring-[#0B1F3A]/20' : 'border-slate-200 hover:border-slate-300 bg-white'}`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-xs font-bold text-slate-900">Professional</span>
                      <span className="text-[9px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">25% OFF</span>
                    </div>
                    <div className="text-base font-black text-slate-900">
                      {upgradeCycle === 'yearly' ? 'Rs. 4,999 / yr' : 'Rs. 499 / mo'}
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1 line-clamp-2">100 monthly orders, 100 customers, reports &amp; tracking.</p>
                  </div>

                  {/* Business Choice */}
                  <div
                    onClick={() => setUpgradePlan('business')}
                    className={`p-3.5 rounded-2xl border-2 cursor-pointer transition relative ${upgradePlan === 'business' ? 'border-[#0B1F3A] bg-emerald-50/40 ring-2 ring-[#0B1F3A]/20' : 'border-amber-300 hover:border-amber-400 bg-white'}`}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <div className="flex items-center gap-1">
                        <span className="text-xs font-bold text-slate-900">Business</span>
                        <span className="text-[8px] font-bold text-amber-900 bg-amber-200 px-1 py-0.2 rounded">★ Popular</span>
                      </div>
                      <span className="text-[9px] font-bold text-amber-800 bg-amber-100 px-1.5 py-0.5 rounded">25% OFF</span>
                    </div>
                    <div className="text-base font-black text-slate-900">
                      {upgradeCycle === 'yearly' ? 'Rs. 9,999 / yr' : 'Rs. 999 / mo'}
                    </div>
                    <p className="text-[10px] text-slate-500 mt-1 line-clamp-2">Unlimited orders &amp; clients, Multi-staff Karigar, retail POS &amp; inventory.</p>
                  </div>
                </div>
              </div>

              {/* Step 2: EasyPaisa Box */}
              <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CreditCard className="w-4 h-4 text-[#0B1F3A]" />
                    <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">2. Send Payment via EasyPaisa</span>
                  </div>
                  <span className="text-xs font-black text-[#0B1F3A] bg-emerald-100/80 px-2.5 py-1 rounded-lg">
                    Pay: Rs. {upgradePlan === 'professional' ? (upgradeCycle === 'yearly' ? '4,999' : '499') : (upgradeCycle === 'yearly' ? '9,999' : '999')}
                  </span>
                </div>

                <div className="p-3 bg-white rounded-xl border border-emerald-200/80 flex items-center justify-between gap-3 shadow-2xs">
                  <div>
                    <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">EasyPaisa Account Number</p>
                    <p className="text-base font-black font-mono text-slate-900 tracking-wide mt-0.5">03004875992</p>
                    <p className="text-[11px] font-medium text-slate-600 mt-0.5">Account Title: <b className="text-slate-900">Ubaid Ullah</b></p>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyEasyPaisa}
                    className="px-3 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-[#0B1F3A] text-xs font-bold transition flex items-center gap-1.5 shrink-0 border border-emerald-200 cursor-pointer"
                  >
                    {copiedEasyPaisa ? (
                      <>
                        <CheckCheck className="w-3.5 h-3.5 text-emerald-600" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Number</span>
                      </>
                    )}
                  </button>
                </div>
                <p className="text-[11px] text-emerald-800/90 leading-relaxed">
                  Please transfer the amount from your EasyPaisa app to the account above, then enter your details below.
                </p>
              </div>

              {/* Step 3: Verification Details */}
              <div className="space-y-3.5">
                <label className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  3. Payment Verification &amp; Proof
                </label>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Your Sender Mobile Number <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      value={upgradeSenderMobile}
                      onChange={e => setUpgradeSenderMobile(e.target.value)}
                      placeholder="03001234567"
                      className="w-full px-3.5 py-2.5 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/20"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      EasyPaisa TRX ID (Optional)
                    </label>
                    <input
                      type="text"
                      value={upgradeTrxId}
                      onChange={e => setUpgradeTrxId(e.target.value)}
                      placeholder="e.g. TRX-1837492"
                      className="w-full px-3.5 py-2.5 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/20"
                    />
                  </div>
                </div>

                {/* Receipt Screenshot Upload */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Payment Screenshot / Receipt (Recommended)
                  </label>
                  
                  {upgradeReceiptPreview ? (
                    <div className="p-3 bg-slate-50 border border-slate-200 rounded-2xl flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 overflow-hidden">
                        <img
                          src={upgradeReceiptPreview}
                          alt="Payment Receipt"
                          className="w-14 h-14 object-cover rounded-xl border border-slate-200 shrink-0 bg-white"
                        />
                        <div className="truncate">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {upgradeReceiptFile?.name || 'Receipt Screenshot'}
                          </p>
                          <p className="text-[10px] text-emerald-600 font-semibold mt-0.5">✓ Screenshot attached</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setUpgradeReceiptFile(null);
                          setUpgradeReceiptPreview('');
                          setUpgradeReceiptUrl('');
                        }}
                        className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-xs font-bold transition shrink-0 cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <div>
                      <input
                        ref={upgradeReceiptRef}
                        type="file"
                        accept="image/*"
                        onChange={handleReceiptFileChange}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => upgradeReceiptRef.current?.click()}
                        className="w-full py-3.5 px-4 border-2 border-dashed border-slate-200 hover:border-[#0B1F3A] rounded-2xl bg-slate-50/50 hover:bg-emerald-50/30 text-slate-600 hover:text-[#0B1F3A] transition flex flex-col items-center justify-center gap-1.5 cursor-pointer text-center"
                      >
                        <Upload className="w-5 h-5 text-slate-400 group-hover:text-[#0B1F3A]" />
                        <span className="text-xs font-bold">Click to upload EasyPaisa screenshot / receipt</span>
                        <span className="text-[10px] text-slate-400">Supports JPG, PNG, WebP (auto compressed)</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-2">
                <button
                  type="button"
                  disabled={isSubmittingUpgrade}
                  onClick={handleSubmitUpgrade}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-[#0B1F3A] to-[#163661] hover:opacity-95 disabled:opacity-50 text-white text-xs font-bold shadow-md transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  {isSubmittingUpgrade ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-white" />
                      <span>Submitting Upgrade Request...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4 text-amber-300" />
                      <span>Submit Payment Proof for Verification</span>
                    </>
                  )}
                </button>
                <p className="text-[11px] text-slate-400 text-center mt-2">
                  Our team will verify your payment and upgrade your plan shortly.
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )}

  {/* CHANGE SECURITY PIN MODAL */}
  {pinModalOpen && (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-slate-100 overflow-hidden my-auto flex flex-col">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-[#0B1F3A] to-[#0B1F3A] text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center border border-white/20">
              <KeyRound className="w-5 h-5 text-emerald-300" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">{tr('Change Password & PIN', 'پاس ورڈ اور پن تبدیل کریں', 'Password aur PIN Badlein')}</h3>
              <p className="text-xs text-emerald-100/80">{tr('Updates login PIN & Supabase backend password', 'لاگ ان پن اور سپابیس بیک اینڈ پاس ورڈ اپڈیٹ کریں', 'Login PIN aur Supabase backend password update karein')}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setPinModalOpen(false)}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition text-white/90 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleChangePin} className="p-6 space-y-4">
          {pinError && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-semibold flex items-center gap-2">
              <X className="w-4 h-4 shrink-0 text-red-500" />
              <span>{pinError}</span>
            </div>
          )}

          {pinSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-[#0B1F3A] font-bold flex items-center gap-2 animate-in zoom-in-95">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[#0B1F3A]" />
              <span>{pinSuccess}</span>
            </div>
          )}

          {/* Old PIN */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {tr('Current / Old PIN *', 'موجودہ پن کوڈ *', 'Maujooda PIN *')}
            </label>
            <div className="relative">
              <input
                required
                type={showOldPin ? 'text' : 'password'}
                maxLength={8}
                value={oldPin}
                onChange={e => setOldPin(e.target.value)}
                placeholder="موجودہ پن لکھیں"
                className="w-full pl-3.5 pr-10 py-2.5 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-sm font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/20"
              />
              <button
                type="button"
                onClick={() => setShowOldPin(!showOldPin)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
              >
                {showOldPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* New PIN */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {tr('New PIN (4 to 6 Digits) *', 'نیا پن کوڈ (4 سے 6 ہندسے) *', 'Naya PIN (4-6 digits) *')}
            </label>
            <div className="relative">
              <input
                required
                type={showNewPin ? 'text' : 'password'}
                maxLength={6}
                value={newPin}
                onChange={e => setNewPin(e.target.value.replace(/\D/g, ''))}
                placeholder="نیا پن لکھیں"
                className="w-full pl-3.5 pr-10 py-2.5 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-sm font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/20"
              />
              <button
                type="button"
                onClick={() => setShowNewPin(!showNewPin)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
              >
                {showNewPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Confirm New PIN */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {tr('Confirm New PIN *', 'نئے پن کی تصدیق *', 'Confirm New PIN *')}
            </label>
            <div className="relative">
              <input
                required
                type={showConfirmPin ? 'text' : 'password'}
                maxLength={6}
                value={confirmPin}
                onChange={e => setConfirmPin(e.target.value.replace(/\D/g, ''))}
                placeholder="دوبارہ نیا پن لکھیں"
                className="w-full pl-3.5 pr-10 py-2.5 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-sm font-mono font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/20"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPin(!showConfirmPin)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
              >
                {showConfirmPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Optional Custom Supabase Backend Password */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {tr('Supabase Account Password (Optional)', 'سپابیس بیک اینڈ پاس ورڈ (اختیاری)', 'Supabase Password (Optional)')}
            </label>
            <div className="relative">
              <input
                type={showBackendPassword ? 'text' : 'password'}
                value={backendPassword}
                onChange={e => setBackendPassword(e.target.value)}
                placeholder={tr('Leave blank to sync automatically with PIN', 'خالی چھوڑنے پر پن کے مطابق اپڈیٹ ہوگا', 'Khali chhorne par PIN se sync hoga')}
                className="w-full pl-3.5 pr-10 py-2.5 bg-slate-50 focus:bg-white border border-slate-200 rounded-xl text-sm font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/20"
              />
              <button
                type="button"
                onClick={() => setShowBackendPassword(!showBackendPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
              >
                {showBackendPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={() => setPinModalOpen(false)}
              className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={pinBusy || !oldPin || !newPin || !confirmPin}
              className="px-6 py-2.5 rounded-xl bg-[#0B1F3A] hover:bg-[#102B4F] disabled:opacity-50 text-white text-xs font-bold transition flex items-center gap-2 shadow-xs cursor-pointer"
            >
              {pinBusy ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Updating PIN...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Update PIN</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )}

  </div>;
};

