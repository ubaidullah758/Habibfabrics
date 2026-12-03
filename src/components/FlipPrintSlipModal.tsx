import React, { useState, useEffect } from 'react';
import { 
  X, 
  Printer, 
  Phone, 
  RotateCw
} from 'lucide-react';
import { Customer, CustomerMeasurementRecord, WorkshopProfile, TailoringOrder } from '../types';
import {
  GARMENT_TEMPLATES,
  GarmentTemplate,
  GarmentSectionDef,
  MeasurementFieldDef,
  BAN_COLLAR_OPTIONS,
  SADA_AASTEEN_OPTIONS,
  SHALWAR_GHERA_OPTIONS,
  CUFF_TIP_OPTIONS,
  PATTI_STYLE_OPTIONS,
  SILAI_STYLE_OPTIONS,
} from '../data/garmentTemplates';
import { generateSlipWhatsAppMessage, openWhatsAppLink, getTrackOrderUrl } from '../utils/whatsapp';
import { 
  loadPrintFormat, 
  savePrintFormat,
  loadPrintLanguage, 
  savePrintLanguage,
  PrintSlipFormat, 
  PrintSlipLanguage 
} from '../utils/printSettings';
import { formatCustomerCode, formatOrderCode } from '../utils/idGenerators';
import { useLanguage } from '../context/LanguageContext';

interface FlipPrintSlipModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer: Customer;
  measurement?: CustomerMeasurementRecord | null;
  order?: TailoringOrder | null;
  workshop: WorkshopProfile;
  initialSlipType?: 'order' | 'measurement' | 'all';
}

function formatUrduDate(dateStr?: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  const monthsUrdu = [
    'جنوری', 'فروری', 'مارچ', 'اپریل', 'مئی', 'جون', 
    'جولائی', 'اگست', 'ستمبر', 'اکتوبر', 'نومبر', 'دسمبر'
  ];
  return `${d.getDate()} ${monthsUrdu[d.getMonth()]} ${d.getFullYear()}`;
}

function formatEngDate(dateStr?: string): string {
  if (!dateStr) return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

// Clean Vector Garment Icons
const KameezIcon = () => (
  <svg className="w-6 h-8 text-slate-900 shrink-0 stroke-[1.4]" viewBox="0 0 48 54" fill="none" stroke="currentColor">
    <path d="M16 6 L8 12 L8 48 L40 48 L40 12 L32 6 Z" />
    <path d="M16 6 Q24 11 32 6" />
    <path d="M24 6 L24 28" />
    <circle cx="24" cy="14" r="1.2" fill="currentColor" />
    <circle cx="24" cy="20" r="1.2" fill="currentColor" />
    <circle cx="24" cy="26" r="1.2" fill="currentColor" />
    <path d="M8 13 L2 18 L6 22 L11 17" />
    <path d="M40 12 L46 18 L42 22 L37 17" />
  </svg>
);

const ShalwarIcon = () => (
  <svg className="w-6 h-8 text-slate-900 shrink-0 stroke-[1.4]" viewBox="0 0 48 54" fill="none" stroke="currentColor">
    <path d="M10 8 L38 8 L44 48 L28 48 L24 24 L20 48 L4 48 Z" />
    <path d="M10 8 Q24 12 38 8" strokeDasharray="2 2" />
  </svg>
);

const ShalwarKameezCombinedIcon = () => (
  <div className="flex items-center gap-1 shrink-0">
    <KameezIcon />
    <ShalwarIcon />
  </div>
);

const WaistcoatIcon = () => (
  <svg className="w-6 h-8 text-slate-900 shrink-0 stroke-[1.4]" viewBox="0 0 48 54" fill="none" stroke="currentColor">
    <path d="M14 6 L8 12 L8 46 L24 50 L40 46 L40 12 L34 6 L24 16 Z" />
    <path d="M24 16 L24 50" />
    <circle cx="24" cy="22" r="1.2" fill="currentColor" />
    <circle cx="24" cy="28" r="1.2" fill="currentColor" />
    <circle cx="24" cy="34" r="1.2" fill="currentColor" />
    <circle cx="24" cy="40" r="1.2" fill="currentColor" />
    <path d="M14 30 L18 30" />
    <path d="M30 30 L34 30" />
  </svg>
);

const CoatIcon = () => (
  <svg className="w-6 h-8 text-slate-900 shrink-0 stroke-[1.4]" viewBox="0 0 48 54" fill="none" stroke="currentColor">
    <path d="M14 6 L6 14 L8 48 L40 48 L42 14 L34 6 L24 18 Z" />
    <path d="M24 18 L24 48" />
    <path d="M14 6 L24 18 L34 6" />
    <circle cx="21" cy="28" r="1.2" fill="currentColor" />
    <circle cx="21" cy="36" r="1.2" fill="currentColor" />
  </svg>
);

const ShirtIcon = () => (
  <svg className="w-6 h-8 text-slate-900 shrink-0 stroke-[1.4]" viewBox="0 0 48 54" fill="none" stroke="currentColor">
    <path d="M15 8 L8 14 L12 48 L36 48 L40 14 L33 8 Z" />
    <path d="M15 8 L24 14 L33 8" />
    <path d="M24 14 L24 48" />
    <circle cx="24" cy="22" r="1.2" fill="currentColor" />
    <circle cx="24" cy="30" r="1.2" fill="currentColor" />
    <circle cx="24" cy="38" r="1.2" fill="currentColor" />
  </svg>
);

const TailorMannequinLogo = () => (
  <div className="w-10 h-10 rounded-full border-2 border-[#0B1F3A] bg-[#EEF3F9] flex items-center justify-center shrink-0">
    <svg className="w-5 h-5 text-[#0B1F3A] stroke-[1.5]" viewBox="0 0 48 48" fill="none" stroke="currentColor">
      <circle cx="24" cy="8" r="4" />
      <path d="M16 16 L32 16 L29 32 L26 34 L26 44 L22 44 L22 34 L19 32 Z" />
      <path d="M19 44 L29 44" />
    </svg>
  </div>
);

// Map garment names to proper Urdu & English representations
export function getGarmentName(raw: string, isUrdu: boolean): string {
  const lower = (raw || '').toLowerCase();
  if (lower.includes('waistcoat') || lower.includes('vaste') || lower.includes('ویسٹ')) {
    return isUrdu ? 'ویسٹ کوٹ' : 'Waistcoat';
  }
  if (lower.includes('kurta') || lower.includes('کُرتا')) {
    return isUrdu ? 'کُرتا پاجامہ' : 'Kurta Pajama';
  }
  if (lower.includes('sherwani') || lower.includes('شیروانی')) {
    return isUrdu ? 'شیروانی' : 'Sherwani';
  }
  if (lower.includes('prince') || lower.includes('پرنس')) {
    return isUrdu ? 'پرنس کوٹ' : 'Prince Coat';
  }
  if (lower.includes('coat') || lower.includes('suit') || lower.includes('کوٹ')) {
    return isUrdu ? 'کوٹ سوٹ' : 'Coat Suit';
  }
  if (lower.includes('shirt') || lower.includes('شرٹ')) {
    return isUrdu ? 'فارمل شرٹ' : 'Formal Shirt';
  }
  if (lower.includes('pant') || lower.includes('trouser') || lower.includes('پینٹ')) {
    return isUrdu ? 'پینٹ / ٹراؤزر' : 'Trouser / Pant';
  }
  if (lower.includes('ladies') || lower.includes('لیڈیز')) {
    return isUrdu ? 'لیڈیز سوٹ' : 'Ladies Suit';
  }
  if (lower.includes('alter') || lower.includes('مرمت') || lower.includes('آلٹریشن')) {
    return isUrdu ? 'آلٹریشن / فٹنگ' : 'Alteration';
  }
  return isUrdu ? 'شلوار قمیض' : 'Shalwar Kameez';
}

export function findMatchingTemplate(garmentName: string): GarmentTemplate {
  const lower = (garmentName || '').toLowerCase().trim();
  const found = GARMENT_TEMPLATES.find(t => {
    const tName = t.name.toLowerCase();
    const tId = t.id.toLowerCase();
    if (lower === tName || lower === tId) return true;
    if ((lower.includes('waistcoat') || lower.includes('vaste') || lower.includes('ویسٹ')) && tId === 'waistcoat') return true;
    if ((lower.includes('sherwani') || lower.includes('شیروانی')) && tId === 'sherwani') return true;
    if ((lower.includes('prince') || lower.includes('پرنس')) && tId === 'prince-coat') return true;
    if ((lower.includes('ladies') || lower.includes('لیڈیز')) && tId === 'ladies-suit') return true;
    if ((lower.includes('coat') || lower.includes('suit') || lower.includes('کوٹ') || lower.includes('blazer')) && tId === 'coat-suit') return true;
    if ((lower.includes('shirt') || lower.includes('شرٹ')) && tId === 'shirt') return true;
    if ((lower.includes('pant') || lower.includes('trouser') || lower.includes('پینٹ') || lower.includes('پتلون')) && tId === 'trouser') return true;
    if ((lower.includes('kurta') || lower.includes('کُرتا') || lower.includes('pajama') || lower.includes('پاجامہ')) && tId === 'kurta-pajama') return true;
    if ((lower.includes('shalwar') || lower.includes('kameez') || lower.includes('شلوار') || lower.includes('قمیض')) && tId === 'shalwar-kameez') return true;
    return false;
  });
  return found || GARMENT_TEMPLATES[0];
}

export function getSectionDisplayTitle(section: GarmentSectionDef, isUrdu: boolean): string {
  const title = section.title;
  const urduMatch = title.match(/\((.*?)\)/);
  if (isUrdu && urduMatch) {
    return urduMatch[1].trim();
  }
  if (!isUrdu && urduMatch) {
    return title.replace(/\s*\(.*?\)/, '').trim();
  }
  return title;
}

const STYLE_TRANSLATION_MAP: Record<string, { en: string; ur: string }> = (() => {
  const map: Record<string, { en: string; ur: string }> = {
    'Cut Ban': { en: 'Cut Ban', ur: 'کٹ بین' },
    'Sada Ban': { en: 'Sada Ban', ur: 'سادہ بین' },
    'Seedha': { en: 'Straight', ur: 'سیدھا' },
    'Gol': { en: 'Round', ur: 'گول' },
    'Choras Cuff': { en: 'Choras Cuff', ur: 'کف چورس' },
    'Chamak Silai': { en: 'Chamak Wali Silai', ur: 'چمک والی سلائی' },
    'Sada Silai': { en: 'Sada Silai', ur: 'سادہ سلائی' },
    'Gol Daman': { en: 'Gol Daman', ur: 'دامن گول' },
    'Choras Daman': { en: 'Choras Daman', ur: 'دامن چورس' },
    'Front Pocket': { en: 'Front Pocket', ur: 'سامنے پاکٹ' },
    'Side Pocket': { en: 'Side Pocket', ur: 'سائیڈ پاکٹ' },
    'Shalwar Pocket': { en: 'Shalwar Pocket', ur: 'شلوار پاکٹ' },
  };
  for (const list of [
    BAN_COLLAR_OPTIONS,
    SADA_AASTEEN_OPTIONS,
    SHALWAR_GHERA_OPTIONS,
    CUFF_TIP_OPTIONS,
    PATTI_STYLE_OPTIONS,
    SILAI_STYLE_OPTIONS,
  ]) {
    for (const opt of list) {
      map[opt.value] = { en: opt.label, ur: opt.urdu };
    }
  }
  return map;
})();

export function translateStyleValue(raw: string | undefined, isUrdu: boolean): string {
  if (!raw) return '';
  const found = STYLE_TRANSLATION_MAP[raw];
  return found ? (isUrdu ? found.ur : found.en) : raw;
}

export function formatSlipFieldValue(
  vals: Record<string, string> | undefined,
  field: MeasurementFieldDef,
  isUrdu: boolean
): string {
  const raw = getFieldValue(vals, field.key);
  if (!raw) return '';
  return field.fieldType === 'select' ? translateStyleValue(raw, isUrdu) : raw;
}

export function getSlipUpperStyleSpecs(vals: Record<string, string> | undefined, isUrdu: boolean) {
  if (!vals) return { sleeveSub: '', neckSub: '', pattiValue: '' };

  const sleeveParts = [
    translateStyleValue(vals.chakPattiCuffType, isUrdu),
    translateStyleValue(vals.cuffStyle, isUrdu),
    translateStyleValue(vals.cuffTip, isUrdu),
    vals.cuff || vals.cuffWidth ? `${vals.cuff || '—'}${vals.cuffWidth ? ` × ${vals.cuffWidth}` : ''}` : '',
  ].filter(Boolean);

  let neckSub = '';
  if (vals.neckType === 'ban' || vals.banType || vals.banCorner) {
    neckSub = [
      translateStyleValue(vals.banType, isUrdu) || (isUrdu ? 'بین' : 'Ban'),
      translateStyleValue(vals.banCorner, isUrdu),
    ]
      .filter(Boolean)
      .join(' • ');
  } else if (vals.neckType === 'collar' || vals.collarSize || vals.collarStyle) {
    const cLabel = isUrdu ? 'کالر' : 'Collar';
    const cVal = vals.collarSize || translateStyleValue(vals.collarStyle, isUrdu);
    neckSub = cVal && cVal !== cLabel ? `${cLabel}: ${cVal}` : cLabel;
  }

  const pattiParts = [
    translateStyleValue(vals.pattiStyle, isUrdu),
    vals.pattiSize ? `${isUrdu ? 'سائز' : 'Size'} ${vals.pattiSize}` : '',
    vals.pattiTayyar ? `${isUrdu ? 'تیار' : 'Length'} ${vals.pattiTayyar}` : '',
  ].filter(Boolean);

  return {
    sleeveSub: sleeveParts.join(' • '),
    neckSub,
    pattiValue: pattiParts.join(' • '),
  };
}

export function getSlipBottomDesignEntries(vals: Record<string, string> | undefined, isUrdu: boolean): { label: string; value: string }[] {
  if (!vals) return [];
  const entries: { label: string; value: string }[] = [];

  if (vals.damanStyle) {
    entries.push({ label: isUrdu ? 'دامن' : 'Daman', value: translateStyleValue(vals.damanStyle, isUrdu) });
  }

  if (vals.pockets) {
    const pList = vals.pockets
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((p) => {
        const label = translateStyleValue(p, isUrdu);
        if (p === 'Side Pocket' && vals.sidePocketCount) {
          return `${label} (${vals.sidePocketCount})`;
        }
        return label;
      });
    if (pList.length > 0) {
      entries.push({ label: isUrdu ? 'پاکٹ' : 'Pockets', value: pList.join('، ') });
    }
  }

  if (vals.silaiStyle) {
    entries.push({ label: isUrdu ? 'سلائی' : 'Silai', value: translateStyleValue(vals.silaiStyle, isUrdu) });
  }

  if (vals.moza) {
    entries.push({ label: isUrdu ? 'موزه' : 'Moza', value: vals.moza });
  }

  return entries;
}

export function getSlipStyleChecklist(
  tmpl: GarmentTemplate,
  vals: Record<string, string> | undefined,
  isUrdu: boolean
): { key: string; label: string; checked: boolean }[] {
  if (!tmpl.styleCheckboxes?.length || !vals) return [];
  const anyChecked = tmpl.styleCheckboxes.some((c) => vals[c.key] === 'Y');
  if (!anyChecked) return [];
  return tmpl.styleCheckboxes.map((c) => ({
    key: c.key,
    label: isUrdu ? c.urdu : c.label,
    checked: vals[c.key] === 'Y',
  }));
}

export function getFieldValue(vals: Record<string, string> | undefined, fieldKey: string): string {
  if (!vals) return '';
  if (vals[fieldKey] !== undefined && String(vals[fieldKey]).trim() !== '') {
    return String(vals[fieldKey]);
  }
  const lowerKey = fieldKey.toLowerCase();
  // Length variations
  if (lowerKey.includes('length')) {
    const direct = vals[fieldKey] || vals.shirtLength || vals.kameezLength || vals.kurtaLength || vals.coatLength || vals.waistcoatLength || vals.trouserLength || vals.pajamaLength || vals.bottomLength || vals.sherwaniLength || vals.length;
    if (direct !== undefined && String(direct).trim() !== '') return String(direct);
  }
  // Collar / neck variations
  if (lowerKey === 'collar' || lowerKey === 'neck' || lowerKey === 'collarban' || lowerKey === 'ban') {
    const direct = vals.collar || vals.neck || vals.collarBan || vals.ban;
    if (direct !== undefined && String(direct).trim() !== '') return String(direct);
  }
  // Bottom / paincha variations
  if (lowerKey === 'bottom' || lowerKey === 'bottomwidth' || lowerKey === 'pancha' || lowerKey === 'paincha') {
    const direct = vals.bottom || vals.bottomWidth || vals.paincha || vals.pancha || vals.mori;
    if (direct !== undefined && String(direct).trim() !== '') return String(direct);
  }
  // Cuff variations
  if (lowerKey === 'cuff') {
    const direct = vals.cuff || vals.mori || vals.cuffSize;
    if (direct !== undefined && String(direct).trim() !== '') return String(direct);
  }
  // Waist / Asan / Inseam variations
  if (lowerKey === 'shalwarwaist' || lowerKey === 'pajamainseam' || lowerKey === 'inseam') {
    const direct = vals.shalwarWaist || vals.pajamaInseam || vals.inseam || vals.asan || vals.waist;
    if (direct !== undefined && String(direct).trim() !== '') return String(direct);
  }
  // Ghera variations
  if (lowerKey === 'shalwarhip') {
    const direct = vals.shalwarHip || vals.ghera || vals.hip;
    if (direct !== undefined && String(direct).trim() !== '') return String(direct);
  }
  return vals[fieldKey] ? String(vals[fieldKey]) : '';
}

export function getSectionIcon(sectionId: string, templateId: string) {
  const sId = (sectionId || '').toLowerCase();
  const tId = (templateId || '').toLowerCase();
  if (sId.includes('waistcoat') || tId.includes('waistcoat')) return <WaistcoatIcon />;
  if (sId.includes('coat') || sId.includes('sherwani') || sId.includes('prince') || tId.includes('coat') || tId.includes('sherwani') || tId.includes('prince')) return <CoatIcon />;
  if (sId.includes('shirt') || tId.includes('shirt')) return <ShirtIcon />;
  if (sId.includes('shalwar') || sId.includes('pajama') || sId.includes('trouser') || sId.includes('bottom') || sId.includes('pant') || sId.includes('churidar')) return <ShalwarIcon />;
  return <KameezIcon />;
}

function getIconForGarment(garmentName: string) {
  const lower = (garmentName || '').toLowerCase();
  if (lower.includes('waistcoat') || lower.includes('ویسٹ')) return <WaistcoatIcon />;
  if (lower.includes('coat') || lower.includes('sherwani') || lower.includes('کوٹ') || lower.includes('شیروانی') || lower.includes('prince')) return <CoatIcon />;
  if (lower.includes('shirt') || lower.includes('شرٹ')) return <ShirtIcon />;
  if (lower.includes('shalwar') && !lower.includes('kameez')) return <ShalwarIcon />;
  if (lower.includes('kameez') && !lower.includes('shalwar')) return <KameezIcon />;
  return <ShalwarKameezCombinedIcon />;
}

export const FlipPrintSlipModal: React.FC<FlipPrintSlipModalProps> = ({
  isOpen,
  onClose,
  customer,
  measurement,
  order,
  workshop,
  initialSlipType = 'order',
}) => {
  const { language: appLanguage, tr } = useLanguage();
  const [format, setFormat] = useState<PrintSlipFormat>(() => loadPrintFormat());
  const [lang, setLang] = useState<PrintSlipLanguage>(() => {
    if (appLanguage === 'ur') return 'urdu';
    if (appLanguage === 'en' || appLanguage === 'roman' || appLanguage === 'bilingual') return 'english';
    const l = loadPrintLanguage();
    return l === 'english' ? 'english' : 'urdu';
  });

  const [slipType, setSlipType] = useState<'order' | 'measurement'>(() => {
    if (initialSlipType === 'measurement') return 'measurement';
    return 'order';
  });
  const [isFlipping, setIsFlipping] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setSlipType(initialSlipType === 'measurement' ? 'measurement' : 'order');
      setFormat(loadPrintFormat());
      setLang(appLanguage === 'ur' ? 'urdu' : 'english');
    }
  }, [isOpen, initialSlipType, appLanguage]);

  const toggleFlip = () => {
    if (isFlipping) return;
    setIsFlipping(true);
    setTimeout(() => {
      setSlipType(prev => prev === 'order' ? 'measurement' : 'order');
      setIsFlipping(false);
    }, 180);
  };

  const handleLanguageChange = (newLang: PrintSlipLanguage) => {
    setLang(newLang);
    savePrintLanguage(newLang);
  };

  const handleFormatChange = (newFormat: PrintSlipFormat) => {
    setFormat(newFormat);
    savePrintFormat(newFormat);
  };

  const isUrdu = lang === 'urdu';

  const extractIdDigits = (val: any): string => {
    if (!val) return '';
    const str = String(val);
    const digits = str.replace(/\D/g, '');
    return digits ? digits.slice(-3).padStart(3, '0') : '';
  };

  const orderNoFormatted = formatOrderCode(order?.orderNumber || order?.id || customer?.customerNumber || customer?.id);
  const customerIdFormatted = formatCustomerCode(customer?.customerNumber || customer?.id);

  const orderDateFormatted = isUrdu 
    ? formatUrduDate(order?.date || new Date().toISOString()) 
    : formatEngDate(order?.date || new Date().toISOString());

  const defaultFutureDate = new Date(Date.now() + 5 * 86400000).toISOString();
  const rawDeliveryDate = order?.dueDate || defaultFutureDate;
  const deliveryDateFormatted = isUrdu 
    ? formatUrduDate(rawDeliveryDate) 
    : formatEngDate(rawDeliveryDate);

  // Workshop branding
  const shopName = workshop.shopName?.trim() || 'MYLIBAAS';
  const shopTagline = workshop.tagline?.trim() || 'AAPKI SILAI AB DIGITAL • COMPLETE TAILORING SOLUTION';
  const shopPhone1 = workshop.mobile || workshop.phone || '03154545001';
  const shopPhone2 = workshop.whatsapp || '03154545001';
  const shopAddress = workshop.address?.trim() || (isUrdu ? 'پیرس مال برما پل، اسلام آباد' : 'Paris mall near Burma pull Islamabad');

  // Multi-item parsing
  let orderItems: { id: string; garment: string; qty: number; unitPrice: number; fabricDetails?: string }[] = [];
  if (order?.items && Array.isArray(order.items) && order.items.length > 0) {
    orderItems = order.items;
  } else if (order?.garment) {
    const parts = order.garment.split(',');
    orderItems = parts.map((p, idx) => {
      const match = p.match(/(.*?)\s*\(x(\d+)\)/i);
      const garment = match ? match[1].trim() : p.trim();
      const qty = match ? parseInt(match[2]) || 1 : 1;
      const unitPrice = idx === 0 ? (order.totalAmount || 1200) : 800;
      return { id: `item-${idx}`, garment, qty, unitPrice };
    });
  } else if (order) {
    orderItems = [{ id: 'item-1', garment: 'Shalwar Kameez', qty: 1, unitPrice: order.totalAmount || 1200 }];
  } else {
    // When printing directly from Measurement section with no order
    orderItems = [{ id: 'meas-item-1', garment: measurement?.garmentType || 'Shalwar Kameez', qty: 1, unitPrice: 0 }];
  }

  // Pricing calculation
  const totalAmount = order?.totalAmount ?? orderItems.reduce((acc, i) => acc + (i.qty * i.unitPrice), 0);
  const paidAmount = order?.paidAmount ?? 0;
  const discountAmount = 0;
  const netTotal = Math.max(0, totalAmount - discountAmount);
  const balanceAmount = Math.max(0, netTotal - paidAmount);

  // Extract family member/recipient name if order or measurement is for family (plain calculation, no conditional hook)
  let familyRecipient: string | null = null;
  if (order?.notes) {
    const match = order.notes.match(/\[Order For:\s*([^\]]+)\]/i);
    if (match && match[1] && match[1].toLowerCase() !== 'self') {
      familyRecipient = match[1].trim();
    }
  }
  if (!familyRecipient && order?.items) {
    const itemWithRel = order.items.find((i: any) => i.forRelation && i.forRelation !== 'Self');
    if (itemWithRel) {
      familyRecipient = (itemWithRel as any).forRelation;
    }
  }
  if (!familyRecipient && measurement?.profileName && measurement.profileName.toLowerCase() !== 'self') {
    familyRecipient = `${measurement.personRelation ? `${measurement.personRelation}: ` : ''}${measurement.personName || measurement.profileName}`;
  }

  // Helper to extract measurement values specifically matching the exact garment item
  const getValuesForGarmentItem = (garmentName: string) => {
    const lower = garmentName.toLowerCase().trim();
    
    // If active measurement passed directly matches this item, prioritize it
    if (measurement) {
      const mType = (measurement.garmentType || '').toLowerCase().trim();
      if (
        mType === lower ||
        (lower.includes('waistcoat') && (mType.includes('waistcoat') || mType.includes('ویسٹ'))) ||
        (lower.includes('sherwani') && (mType.includes('sherwani') || mType.includes('شیروانی'))) ||
        (lower.includes('prince') && (mType.includes('prince') || mType.includes('پرنس'))) ||
        (lower.includes('ladies') && (mType.includes('ladies') || mType.includes('لیڈیز'))) ||
        ((lower.includes('coat') || lower.includes('suit')) && (mType.includes('coat') || mType.includes('suit') || mType.includes('کوٹ'))) ||
        (lower.includes('shirt') && (mType.includes('shirt') || mType.includes('شرٹ'))) ||
        ((lower.includes('pant') || lower.includes('trouser')) && (mType.includes('pant') || mType.includes('trouser') || mType.includes('پینٹ') || mType.includes('پتلون'))) ||
        (lower.includes('kurta') && (mType.includes('kurta') || mType.includes('کُرتا'))) ||
        (lower.includes('shalwar') && (mType.includes('shalwar') || mType.includes('kameez') || mType.includes('شلوار') || mType.includes('قمیض')))
      ) {
        return measurement.values || {};
      }
    }

    // Look in customer's saved measurements for the best match
    const matched = customer.measurements?.find(m => {
      const mType = (m.garmentType || '').toLowerCase().trim();
      const pName = (m.profileName || '').toLowerCase().trim();
      if (mType === lower || pName === lower) return true;
      if (lower.includes('waistcoat') || lower.includes('ویسٹ')) {
        return mType.includes('waistcoat') || pName.includes('waistcoat') || mType.includes('ویسٹ');
      }
      if (lower.includes('sherwani') || lower.includes('شیروانی')) {
        return mType.includes('sherwani') || pName.includes('sherwani') || mType.includes('شیروانی');
      }
      if (lower.includes('prince') || lower.includes('پرنس')) {
        return mType.includes('prince') || pName.includes('prince') || mType.includes('پرنس');
      }
      if (lower.includes('ladies') || lower.includes('لیڈیز')) {
        return mType.includes('ladies') || pName.includes('ladies') || mType.includes('لیڈیز');
      }
      if (lower.includes('coat') || lower.includes('suit') || lower.includes('کوٹ')) {
        return mType.includes('coat') || pName.includes('coat') || mType.includes('suit') || mType.includes('کوٹ');
      }
      if (lower.includes('shirt') || lower.includes('شرٹ')) {
        return mType.includes('shirt') || pName.includes('shirt') || mType.includes('شرٹ');
      }
      if (lower.includes('pant') || lower.includes('trouser') || lower.includes('پینٹ') || lower.includes('پتلون')) {
        return mType.includes('pant') || pName.includes('pant') || mType.includes('trouser') || mType.includes('پینٹ') || mType.includes('پتلون');
      }
      if (lower.includes('kurta') || lower.includes('کُرتا')) {
        return mType.includes('kurta') || pName.includes('kurta') || mType.includes('کُرتا');
      }
      return mType.includes('shalwar') || mType.includes('kameez') || pName.includes('shalwar');
    });

    return matched?.values || measurement?.values || customer.measurements?.[0]?.values || {};
  };

  // Helper to extract measurement style notes specifically matching the exact garment item
  const getNotesForGarmentItem = (garmentName: string): string => {
    const cleanNote = (str?: string | null): string => {
      if (!str) return '';
      return str
        .replace(/\[Order For:[^\]]*\]/gi, '')
        .replace(/\[Attached Measurements[^\]]*\][^\n]*/gi, '')
        .replace(/\[Attached[^\]]*\][^\n]*/gi, '')
        .trim();
    };

    const lower = garmentName.toLowerCase().trim();
    
    // If active measurement passed directly matches this item, prioritize it
    if (measurement) {
      const mType = (measurement.garmentType || '').toLowerCase().trim();
      if (
        mType === lower ||
        (lower.includes('waistcoat') && (mType.includes('waistcoat') || mType.includes('ویسٹ'))) ||
        (lower.includes('sherwani') && (mType.includes('sherwani') || mType.includes('شیروانی'))) ||
        (lower.includes('prince') && (mType.includes('prince') || mType.includes('پرنس'))) ||
        (lower.includes('ladies') && (mType.includes('ladies') || mType.includes('لیڈیز'))) ||
        ((lower.includes('coat') || lower.includes('suit')) && (mType.includes('coat') || mType.includes('suit') || mType.includes('کوٹ'))) ||
        (lower.includes('shirt') && (mType.includes('shirt') || mType.includes('شرٹ'))) ||
        ((lower.includes('pant') || lower.includes('trouser')) && (mType.includes('pant') || mType.includes('trouser') || mType.includes('پینٹ') || mType.includes('پتلون'))) ||
        (lower.includes('kurta') && (mType.includes('kurta') || mType.includes('کُرتا'))) ||
        (lower.includes('shalwar') && (mType.includes('shalwar') || mType.includes('kameez') || mType.includes('شلوار') || mType.includes('قمیض')))
      ) {
        const cn = cleanNote(measurement.notes);
        if (cn) return cn;
      }
    }

    // Look in customer's saved measurements for the best match
    const matched = customer.measurements?.find(m => {
      const mType = (m.garmentType || '').toLowerCase().trim();
      const pName = (m.profileName || '').toLowerCase().trim();
      if (mType === lower || pName === lower) return true;
      if (lower.includes('waistcoat') || lower.includes('ویسٹ')) {
        return mType.includes('waistcoat') || pName.includes('waistcoat') || mType.includes('ویسٹ');
      }
      if (lower.includes('sherwani') || lower.includes('شیروانی')) {
        return mType.includes('sherwani') || pName.includes('sherwani') || mType.includes('شیروانی');
      }
      if (lower.includes('prince') || lower.includes('پرنس')) {
        return mType.includes('prince') || pName.includes('prince') || mType.includes('پرنس');
      }
      if (lower.includes('ladies') || lower.includes('لیڈیز')) {
        return mType.includes('ladies') || pName.includes('ladies') || mType.includes('لیڈیز');
      }
      if (lower.includes('coat') || lower.includes('suit') || lower.includes('کوٹ')) {
        return mType.includes('coat') || pName.includes('coat') || mType.includes('suit') || mType.includes('کوٹ');
      }
      if (lower.includes('shirt') || lower.includes('شرٹ')) {
        return mType.includes('shirt') || pName.includes('shirt') || mType.includes('شرٹ');
      }
      if (lower.includes('pant') || lower.includes('trouser') || lower.includes('پینٹ') || lower.includes('پتلون')) {
        return mType.includes('pant') || pName.includes('pant') || mType.includes('trouser') || mType.includes('پینٹ') || mType.includes('پتلون');
      }
      if (lower.includes('kurta') || lower.includes('کُرتا')) {
        return mType.includes('kurta') || pName.includes('kurta') || mType.includes('کُرتا');
      }
      return mType.includes('shalwar') || mType.includes('kameez') || pName.includes('shalwar');
    });

    if (matched?.notes && cleanNote(matched.notes)) return cleanNote(matched.notes);
    if (measurement?.notes && cleanNote(measurement.notes)) return cleanNote(measurement.notes);
    if (order?.notes && cleanNote(order.notes)) return cleanNote(order.notes);
    return '';
  };

  const handlePrint = () => {
    setTimeout(() => {
      window.print();
    }, 100);
  };

  const handleSendWhatsApp = () => {
    const text = generateSlipWhatsAppMessage(order, customer, workshop, measurement);
    openWhatsAppLink(customer.mobile || '', text);
  };

  const trackingNum = order?.orderNumber ? String(order.orderNumber) : (order?.id ? order.id : '');
  const trackingUrl = getTrackOrderUrl(trackingNum || orderNoFormatted, workshop);

  // Helper row component for centered measurement values
  const MeasurementRow = ({
    labelUrdu,
    labelEng,
    value,
    subNote,
  }: {
    labelUrdu: string;
    labelEng: string;
    value?: string;
    subNote?: string;
    key?: React.Key;
  }) => {
    const label = isUrdu ? labelUrdu : labelEng;
    const displayVal = value && value.trim() ? value : '—';
    return (
      <div className="border-b border-slate-200 py-0.5 sm:py-1 px-0.5 sm:px-1 min-w-0">
        <div className="flex items-center justify-between text-[11px] sm:text-xs md:text-sm gap-1 min-w-0">
          <span className="text-slate-700 font-bold shrink-0 whitespace-nowrap leading-tight text-[10.5px] sm:text-xs md:text-sm">
            {label} :
          </span>
          <span className="font-mono font-bold text-slate-950 text-center px-0.5 shrink-0 leading-tight text-[11px] sm:text-xs md:text-sm">
            {displayVal}
          </span>
        </div>
        {subNote && (
          <div className="text-[10px] sm:text-[11px] font-bold text-[#0B1F3A] leading-snug pt-0.5 break-words">
            {subNote}
          </div>
        )}
      </div>
    );
  };

  if (!isOpen) return null;

  return (
    <div 
      id="flip-print-slip-modal-container"
      className="fixed inset-0 z-[120] bg-slate-900/80 backdrop-blur-xs overflow-y-auto overflow-x-hidden p-2 sm:p-4 md:p-6"
    >
      <div className="min-h-full w-full max-w-2xl mx-auto flex flex-col items-center justify-start py-1 pb-16">
        
        {/* Strict Industry Standard Print Styles */}
        <style>{`
          .urdu-font {
            font-family: 'Noto Sans Arabic', 'Segoe UI', Tahoma, sans-serif !important;
            line-height: 1.55 !important;
          }
          .urdu-font * {
            overflow: visible !important;
          }
          @media print {
            @page {
              size: ${format === 'thermal' ? '80mm auto' : 'A4 portrait'};
              margin: 0mm !important;
            }
            *, *::before, *::after {
              box-sizing: border-box !important;
            }
            html, body {
              margin: 0 !important;
              padding: 0 !important;
              width: 100% !important;
              height: 100% !important;
              max-height: 100vh !important;
              overflow: hidden !important;
              background: #ffffff !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            body * {
              visibility: hidden !important;
            }
            #printable-slip-target, #printable-slip-target * {
              visibility: visible !important;
            }
            #printable-slip-target {
              visibility: visible !important;
              position: absolute !important;
              left: 0 !important;
              top: 0 !important;
              right: 0 !important;
              width: ${format === 'thermal' ? '76mm' : '100%'} !important;
              max-width: ${format === 'thermal' ? '76mm' : '195mm'} !important;
              max-height: ${format === 'thermal' ? 'none' : '282mm'} !important;
              height: auto !important;
              box-sizing: border-box !important;
              margin: 0 auto !important;
              padding: ${format === 'thermal' ? '2mm 2.5mm' : '3.5mm 5mm'} !important;
              border: ${format === 'thermal' ? '1px dashed #000000' : '1.5px solid #1e293b'} !important;
              border-radius: ${format === 'thermal' ? '0px' : '6px'} !important;
              background: #ffffff !important;
              color: #000000 !important;
              box-shadow: none !important;
              page-break-inside: avoid !important;
              break-inside: avoid !important;
              page-break-after: avoid !important;
              break-after: avoid !important;
              page-break-before: avoid !important;
              break-before: avoid !important;
            }
            #printable-slip-target .urdu-font {
              line-height: 1.25 !important;
            }
            #printable-slip-target h1 {
              font-size: 1.35rem !important;
            }
            #printable-slip-target h2 {
              font-size: 0.95rem !important;
            }
            #printable-slip-target table {
              page-break-inside: avoid !important;
              break-inside: avoid !important;
            }
            #printable-slip-target tr {
              page-break-inside: avoid !important;
              break-inside: avoid !important;
              height: auto !important;
            }
            #printable-slip-target th, #printable-slip-target td {
              padding-top: 2px !important;
              padding-bottom: 2px !important;
              page-break-inside: avoid !important;
              break-inside: avoid !important;
            }
            .no-print {
              display: none !important;
            }
          }
        `}</style>

        {/* Brand Navy Cohesive Floating Bar */}
        <div className="no-print w-full max-w-2xl bg-[#0B1F3A] border border-[#C89214]/50 shadow-2xl rounded-2xl p-2 sm:px-4 sm:py-2 mb-3 text-white font-sans shrink-0 backdrop-blur-md">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            
            {/* Top Row on Mobile / Left on Desktop: Switches + Close on Mobile */}
            <div className="flex items-center justify-between sm:justify-start gap-2">
              <div className="flex items-center gap-1.5">
                {/* Language Switch */}
                <div className="inline-flex items-center bg-[#071529] rounded-lg p-0.5 border border-white/15 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => handleLanguageChange('urdu')}
                    className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                      lang === 'urdu' ? 'bg-[#C89214] text-[#071529] font-bold shadow-xs' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    اردو
                  </button>
                  <button
                    type="button"
                    onClick={() => handleLanguageChange('english')}
                    className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                      lang === 'english' ? 'bg-[#C89214] text-[#071529] font-bold shadow-xs' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Eng
                  </button>
                </div>

                {/* Format Switch */}
                <div className="inline-flex items-center bg-[#071529] rounded-lg p-0.5 border border-white/15 text-[11px] font-semibold">
                  <button
                    type="button"
                    onClick={() => handleFormatChange('a4')}
                    className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                      format === 'a4' ? 'bg-[#C89214] text-[#071529] font-bold shadow-xs' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    A4
                  </button>
                  <button
                    type="button"
                    onClick={() => handleFormatChange('thermal')}
                    className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                      format === 'thermal' ? 'bg-[#C89214] text-[#071529] font-bold shadow-xs' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Thermal
                  </button>
                </div>
              </div>

              {/* Close Button on Mobile */}
              <button
                type="button"
                onClick={onClose}
                className="sm:hidden w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition cursor-pointer shrink-0 border border-white/15"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Bottom Row on Mobile / Right on Desktop: Action Buttons */}
            <div className="grid grid-cols-3 sm:flex sm:items-center gap-1.5 sm:gap-2">
              
              {/* Flip Button */}
              <button
                type="button"
                onClick={toggleFlip}
                className="inline-flex items-center justify-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg bg-[#132F54] hover:bg-[#1B3E6E] text-white font-bold text-xs border border-[#C89214]/40 shadow-xs transition active:scale-95 cursor-pointer"
                title={tr('Flip between Order & Measurement Slip', 'آرڈر اور ناپ کی پرچی تبدیل کریں', 'Order aur Naap ki slip badlein')}
              >
                <RotateCw className={`w-3.5 h-3.5 shrink-0 ${isFlipping ? 'animate-spin' : ''}`} />
                <span className="truncate">
                  {slipType === 'order'
                    ? tr('Measurement Slip', 'ناپ کی پرچی', 'Naap Slip')
                    : tr('Order Slip', 'آرڈر کی پرچی', 'Order Slip')}
                </span>
              </button>

              {/* WhatsApp Button */}
              <button
                type="button"
                onClick={handleSendWhatsApp}
                className="inline-flex items-center justify-center gap-1.5 px-2 sm:px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs border border-emerald-400/40 shadow-xs transition active:scale-95 cursor-pointer"
              >
                <Phone className="w-3.5 h-3.5 text-emerald-100 shrink-0" />
                <span>{tr('WhatsApp', 'واٹس ایپ', 'WhatsApp')}</span>
              </button>

              {/* Print Slip Button */}
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center justify-center gap-1.5 px-2.5 sm:px-4 py-1.5 rounded-lg bg-[#C89214] hover:bg-[#E4B334] text-[#071529] font-bold text-xs border border-[#E4B334]/60 shadow-xs transition active:scale-95 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5 text-[#071529] shrink-0" />
                <span>{tr('Print Slip', 'پرنٹ سلپ', 'Slip Print')}</span>
              </button>

              {/* Close Button on Desktop */}
              <button
                type="button"
                onClick={onClose}
                className="hidden sm:flex w-7 h-7 rounded-lg bg-white/10 hover:bg-white/20 text-white items-center justify-center transition cursor-pointer shrink-0"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>

            </div>

          </div>
        </div>

        {/* ----------------------------------------------------
            PRINTABLE SLIP CONTAINER (Clean Full Card, Swipeable/Responsive on Mobile)
           ---------------------------------------------------- */}
        <div className="w-full max-w-2xl mx-auto">
          <div 
            id="printable-slip-target" 
            className={`bg-white text-slate-900 border border-slate-300 shadow-2xl transition-all duration-200 relative mb-4 w-full ${
              isFlipping ? 'scale-95 opacity-50' : 'scale-100 opacity-100'
            } ${
              isUrdu ? 'urdu-font' : 'font-sans'
            } ${
              format === 'thermal' 
                ? 'max-w-[380px] mx-auto p-2.5 sm:p-3 text-xs rounded-xl' 
                : 'max-w-2xl mx-auto p-2 sm:p-5 text-xs sm:text-sm rounded-2xl'
            }`}
          >

          {/* ====================================================
              A4 FORMAT
             ==================================================== */}
          {format === 'a4' ? (
            <div className="space-y-2 text-slate-950">
              
              {/* Header: Logo & Shop on Left, Contact on Right */}
              <div dir="ltr" className="flex items-center justify-between pb-1.5 border-b border-slate-300">
                
                {/* Left Side: Logo & Shop Name */}
                <div className="flex items-center gap-2">
                  {workshop.logoUrl ? (
                    <img src={workshop.logoUrl} alt={shopName} className="w-9 h-9 sm:w-10 sm:h-10 object-contain" />
                  ) : (
                    <TailorMannequinLogo />
                  )}
                  <div className="text-left">
                    <h1 className="text-xl sm:text-3xl font-black tracking-tight text-slate-950 font-serif leading-none flex items-baseline gap-1.5 flex-wrap">
                      <span>{shopName}</span>
                    </h1>
                    <p className="text-[8.5px] sm:text-[9px] uppercase tracking-[0.15em] sm:tracking-[0.2em] text-slate-600 font-semibold mt-0.5 font-sans">
                      — {shopTagline} —
                    </p>
                  </div>
                </div>

                {/* Right Side: Contact & Address */}
                <div className="text-xs space-y-0.5 text-slate-800 text-right">
                  {shopPhone1 && (
                    <div className="flex items-center gap-1 justify-end">
                      <span className="font-mono font-bold text-xs sm:text-sm">{shopPhone1}</span>
                      <span className="text-slate-900 text-xs">📞</span>
                    </div>
                  )}
                  {shopAddress && (
                    <div className="flex items-center gap-1 justify-end text-[9.5px] sm:text-[11px] text-slate-700 font-medium">
                      <span className={isUrdu ? 'urdu-font font-semibold' : ''}>{shopAddress}</span>
                      <span className="text-slate-900 text-xs">📍</span>
                    </div>
                  )}
                </div>

              </div>

              {/* Center Title Badge */}
              <div className="flex justify-center my-1 sm:my-1.5 overflow-visible">
                <div className="inline-flex items-center justify-center bg-[#0B1F3A] text-white px-8 sm:px-14 py-1 sm:pt-2 sm:pb-1.5 rounded-xl shadow-xs text-center min-h-[36px] sm:min-h-[42px] overflow-visible border border-[#C89214]/40">
                  <h2 className="text-sm sm:text-lg font-bold tracking-wide leading-relaxed whitespace-nowrap overflow-visible">
                    {slipType === 'order' 
                      ? (isUrdu ? 'آرڈر سلپ' : 'ORDER SLIP')
                      : (isUrdu ? 'پیمائش سلپ' : 'MEASUREMENT SLIP')
                    }
                  </h2>
                </div>
              </div>

              {/* Customer & Order Details Meta Box */}
              <div 
                dir={isUrdu ? 'rtl' : 'ltr'}
                className="border border-slate-300 rounded-xl p-2 sm:p-4 text-xs sm:text-sm font-semibold grid grid-cols-1 sm:grid-cols-2 gap-1.5 sm:gap-5 bg-white overflow-visible"
              >
                {/* Customer Meta */}
                <div className="space-y-1 sm:space-y-1.5 overflow-visible">
                  <div className="flex items-center justify-between border-b border-dotted border-slate-300 py-1 sm:py-1.5 min-h-[28px] sm:min-h-[34px] overflow-visible">
                    <span className="text-slate-700 font-bold whitespace-nowrap shrink-0 leading-relaxed">
                      {isUrdu ? 'کسٹمر کا نام :' : 'Customer Name :'}
                    </span>
                    <span className="font-bold text-slate-950 text-xs sm:text-sm px-1.5 leading-normal flex items-center justify-end gap-1 flex-wrap">
                      <span>{customer.name}</span>
                      {familyRecipient && (
                        <span className="text-slate-600 font-medium text-[11px] sm:text-xs">
                          ({familyRecipient})
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-b border-dotted border-slate-300 py-1 sm:py-1.5 min-h-[28px] sm:min-h-[34px] overflow-visible">
                    <span className="text-slate-700 font-bold whitespace-nowrap shrink-0 leading-relaxed">
                      {isUrdu ? 'فون نمبر :' : 'Phone Number :'}
                    </span>
                    <span className="font-mono font-bold text-slate-900 px-1.5 leading-normal">{customer.mobile || shopPhone1}</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-dotted border-slate-300 py-1 sm:py-1.5 min-h-[28px] sm:min-h-[34px] overflow-visible">
                    <span className="text-slate-700 font-bold whitespace-nowrap shrink-0 leading-relaxed">
                      {isUrdu ? 'کسٹمر آئی ڈی :' : 'Customer ID :'}
                    </span>
                    <span className="font-mono font-bold text-slate-900 px-1.5 leading-normal">{customerIdFormatted}</span>
                  </div>
                </div>

                {/* Order Meta */}
                <div className="space-y-1 sm:space-y-1.5 overflow-visible">
                  <div className="flex items-center justify-between border-b border-dotted border-slate-300 py-1 sm:py-1.5 min-h-[28px] sm:min-h-[34px] overflow-visible">
                    <span className="text-slate-700 font-bold whitespace-nowrap shrink-0 leading-relaxed">
                      {isUrdu ? 'آرڈر نمبر :' : 'Order No :'}
                    </span>
                    <span className="font-mono font-bold text-slate-950 px-1.5 leading-normal">{orderNoFormatted}</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-dotted border-slate-300 py-1 sm:py-1.5 min-h-[28px] sm:min-h-[34px] overflow-visible">
                    <span className="text-slate-700 font-bold whitespace-nowrap shrink-0 leading-relaxed">
                      {isUrdu ? 'آرڈر تاریخ :' : 'Order Date :'}
                    </span>
                    <span className="font-semibold text-slate-900 px-1.5 leading-relaxed">{orderDateFormatted}</span>
                  </div>
                  <div className="flex items-center justify-between border-b border-dotted border-slate-300 py-1 sm:py-1.5 min-h-[28px] sm:min-h-[34px] overflow-visible">
                    <span className="text-slate-700 font-bold whitespace-nowrap shrink-0 leading-relaxed">
                      {isUrdu ? 'ڈلیوری تاریخ :' : 'Delivery Date :'}
                    </span>
                    <span className="font-bold text-slate-950 px-1.5 leading-relaxed">{deliveryDateFormatted}</span>
                  </div>
                </div>
              </div>

              {/* --------------------------------------------------------
                  ORDER SLIP VIEW (Displays Exact Ordered Garments)
                 -------------------------------------------------------- */}
              {slipType === 'order' && (
                <div dir={isUrdu ? 'rtl' : 'ltr'}>
                  {/* Items Table */}
                  <div className="border border-slate-300 rounded-xl overflow-x-auto mt-2 w-full">
                    <table className="w-full text-center border-collapse table-fixed min-w-[290px] sm:min-w-full">
                      <thead>
                        <tr className="bg-[#0B1F3A] text-white text-[11px] sm:text-sm font-bold">
                          <th className="py-2 sm:py-3 px-1 w-[10%] border-l border-[#17335A] align-middle">{isUrdu ? 'نمبر' : 'No.'}</th>
                          <th className="py-2 sm:py-3 px-1.5 sm:px-3 w-[42%] border-l border-[#17335A] leading-relaxed align-middle">{isUrdu ? 'آئٹم / تفصیل' : 'Item / Description'}</th>
                          <th className="py-2 sm:py-3 px-1 w-[14%] border-l border-[#17335A] align-middle">{isUrdu ? 'تعداد' : 'Qty'}</th>
                          <th className="py-2 sm:py-3 px-1 w-[17%] border-l border-[#17335A] align-middle">{isUrdu ? 'قیمت' : 'Price'}</th>
                          <th className="py-2 sm:py-3 px-1 w-[17%] align-middle">{isUrdu ? 'کل رقم' : 'Total'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-300 text-[11px] sm:text-sm font-medium">
                        {orderItems.map((item, idx) => {
                          const itemTotal = (item.qty || 1) * (item.unitPrice || 0);
                          const garmentLabel = getGarmentName(item.garment, isUrdu);
                          return (
                            <tr key={item.id || idx} className="h-9 sm:h-10">
                              <td className="py-1.5 px-1 font-bold border-l border-slate-300">{idx + 1}</td>
                              <td className="py-1.5 px-1.5 sm:px-3 border-l border-slate-300">
                                <div className="flex items-center justify-center gap-1.5">
                                  <p className="font-bold text-slate-950 text-xs sm:text-sm leading-relaxed">{garmentLabel}</p>
                                  {getIconForGarment(item.garment)}
                                </div>
                              </td>
                              <td className="py-1.5 px-1 font-mono font-bold border-l border-slate-300">{item.qty || 1}</td>
                              <td className="py-1.5 px-1 font-mono font-bold border-l border-slate-300">{(item.unitPrice || 0).toLocaleString()}</td>
                              <td className="py-1.5 px-1 font-mono font-bold text-slate-950">{itemTotal.toLocaleString()}</td>
                            </tr>
                          );
                        })}
                        {orderItems.length < 2 && (
                          <tr className="h-5 sm:h-6">
                            <td className="border-l border-slate-300"></td>
                            <td className="border-l border-slate-300"></td>
                            <td className="border-l border-slate-300"></td>
                            <td className="border-l border-slate-300"></td>
                            <td></td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Bottom Tagline & Totals */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-3 pt-2 items-center">
                    {/* Left Side: Tagline Centered */}
                    <div className="flex flex-col items-center justify-center text-center py-2 sm:py-2.5 px-3 bg-slate-50/80 rounded-xl border border-slate-200">
                      <p className="text-xs sm:text-base md:text-lg font-black text-slate-950 tracking-wide leading-relaxed">
                        {isUrdu ? 'آپ کا اعتماد ہمارا سرمایہ ہے۔' : 'Your Trust Is Our Greatest Asset.'}
                      </p>
                      <p className="text-[10px] sm:text-xs text-slate-600 mt-0.5 font-semibold">
                        {shopName} — {shopTagline}
                      </p>
                      <div className="w-16 sm:w-20 h-[2px] bg-[#C89214] mt-1.5 rounded-full"></div>
                    </div>

                    {/* Right Side: Totals Box */}
                    <div className="border border-slate-300 rounded-xl overflow-hidden text-xs sm:text-sm bg-white shadow-2xs">
                      <div className="flex justify-between items-center px-3 py-1 border-b border-slate-200">
                        <span className="text-slate-700 font-bold leading-relaxed">{isUrdu ? 'کل رقم :' : 'Total Amount :'}</span>
                        <span className="font-mono font-bold">{totalAmount.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center px-3 py-1 border-b border-slate-200">
                        <span className="text-slate-700 font-bold leading-relaxed">{isUrdu ? 'رعایت :' : 'Discount :'}</span>
                        <span className="font-mono font-bold">{discountAmount > 0 ? discountAmount.toLocaleString() : '0'}</span>
                      </div>
                      <div className="flex justify-between items-center px-3 py-1 bg-[#FDF8EB] border-b border-slate-300">
                        <span className="text-slate-950 font-black leading-relaxed">{isUrdu ? 'حتمی رقم :' : 'Net Total :'}</span>
                        <span className="font-mono font-black text-xs sm:text-base text-slate-950">{netTotal.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center px-3 py-1 border-b border-slate-200">
                        <span className="text-slate-700 font-bold leading-relaxed">{isUrdu ? 'ادا شدہ رقم :' : 'Paid Advance :'}</span>
                        <span className="font-mono font-bold">{paidAmount.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center px-3 py-1 bg-slate-50">
                        <span className="text-slate-950 font-black leading-relaxed">{isUrdu ? 'باقی رقم :' : 'Balance Due :'}</span>
                        <span className="font-mono font-black text-xs sm:text-base text-slate-950">{balanceAmount.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  {/* Online Tracking & Scannable QR Code (Order Slip Only) */}
                  <div className="border border-slate-300 rounded-xl p-2 sm:p-3 bg-slate-50/90 flex items-center justify-between gap-3 mt-2 overflow-visible">
                    <div className="space-y-1 text-left flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 font-extrabold text-[#0B1F3A] text-xs sm:text-sm">
                        <span>📱 {isUrdu ? 'آن لائن آرڈر ٹریکنگ اور لائیو اپ ڈیٹس' : 'Online Order Tracking & Live Updates'}</span>
                      </div>
                      <p className="text-[10px] sm:text-xs text-slate-700 leading-relaxed">
                        {isUrdu 
                          ? 'اپنے اسمارٹ فون کیمرے سے کیو آر کوڈ اسکین کریں اور کٹنگ، سلائی اور ڈلیوری کی معلومات حاصل کریں۔' 
                          : 'Scan QR code with your smartphone camera to track live cutting, stitching, and ready status.'}
                      </p>
                      <p className="text-[9px] sm:text-[10.5px] font-mono text-[#0B1F3A] font-bold truncate">
                        {trackingUrl}
                      </p>
                    </div>
                    <div className="bg-white p-1.5 rounded-xl border border-slate-300 shadow-2xs shrink-0 text-center">
                      <img 
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=100x100&data=${encodeURIComponent(trackingUrl)}`}
                        alt="Scan to Track Order"
                        className="w-16 h-16 sm:w-20 sm:h-20 object-contain mx-auto"
                        loading="eager"
                      />
                      <span className="text-[8px] font-sans font-extrabold uppercase text-slate-600 block mt-0.5">
                        SCAN TO TRACK
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* --------------------------------------------------------
                  MEASUREMENT SLIP VIEW (Mirrors EXACT Order Garments)
                 -------------------------------------------------------- */}
              {slipType === 'measurement' && (
                <div dir={isUrdu ? 'rtl' : 'ltr'} className="space-y-1.5 mt-1 overflow-visible">
                  
                  {/* Table with responsive layout and guaranteed fitting */}
                  <div className="border border-slate-300 rounded-xl overflow-x-auto w-full">
                    <table className="w-full text-center border-collapse table-fixed min-w-[290px] sm:min-w-full">
                      <thead>
                        <tr className="bg-[#0B1F3A] text-white text-[11px] sm:text-sm font-bold">
                          <th className="py-2 sm:py-2.5 px-0.5 sm:px-1 w-[8%] sm:w-[6%] border-l border-[#17335A] align-middle">{isUrdu ? 'نمبر' : 'No.'}</th>
                          <th className="py-2 sm:py-2.5 px-1 sm:px-2 w-[24%] sm:w-[22%] border-l border-[#17335A] leading-relaxed align-middle text-[10.5px] sm:text-xs md:text-sm">{isUrdu ? 'لباس' : 'Garment'}</th>
                          <th className="py-2 sm:py-2.5 px-1 sm:px-3 w-[68%] sm:w-[72%] leading-relaxed align-middle text-[11px] sm:text-xs md:text-sm">{isUrdu ? 'پیمائش (انچ)' : 'Measurements (Inches)'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-300 text-xs sm:text-sm font-medium">
                        
                        {orderItems.map((item, idx) => {
                          const tmpl = findMatchingTemplate(item.garment);
                          const vals = getValuesForGarmentItem(item.garment);
                          const upperSpecs = getSlipUpperStyleSpecs(vals, isUrdu);
                          const bottomDesignEntries = getSlipBottomDesignEntries(vals, isUrdu);
                          const styleChecklist = getSlipStyleChecklist(tmpl, vals, isUrdu);
                          const totalRows =
                            tmpl.sections.length +
                            (bottomDesignEntries.length > 0 ? 1 : 0) +
                            (styleChecklist.length > 0 ? 1 : 0);

                          const getSubNoteForField = (key: string): string => {
                            if (key === 'sleeveLength') return upperSpecs.sleeveSub;
                            if (key === 'neck' || key === 'collar' || key === 'collarBan') return upperSpecs.neckSub;
                            return '';
                          };

                          return (
                            <React.Fragment key={item.id || idx}>
                              {tmpl.sections.map((section, sIdx) => {
                                const leftFields = section.fields.slice(0, Math.ceil(section.fields.length / 2));
                                const rightFields = section.fields.slice(Math.ceil(section.fields.length / 2));
                                const sectionTitle = getSectionDisplayTitle(section, isUrdu);
                                const SectionIcon = getSectionIcon(section.id, tmpl.id);

                                return (
                                  <tr key={`${item.id || idx}-sec-${section.id}`} className={sIdx > 0 ? 'bg-slate-50/50' : ''}>
                                    {sIdx === 0 && (
                                      <td 
                                        className="py-1 px-0.5 font-bold border-l border-slate-300 align-middle text-[11px] sm:text-sm" 
                                        rowSpan={totalRows}
                                      >
                                        {idx + 1}
                                      </td>
                                    )}
                                    <td className="py-1 px-1 sm:px-1.5 border-l border-slate-300 align-middle">
                                      <div className="flex flex-col items-center justify-center gap-0.5">
                                        <p className="font-bold text-slate-950 text-[10.5px] sm:text-xs md:text-sm leading-tight">
                                          {sectionTitle}
                                        </p>
                                        <div className="scale-75 sm:scale-90 md:scale-100">
                                          {SectionIcon}
                                        </div>
                                      </div>
                                    </td>
                                    <td className="py-1 px-1 sm:px-2">
                                      <div className="grid grid-cols-2 gap-x-2 sm:gap-x-4 md:gap-x-8">
                                        <div>
                                          {leftFields.map(f => (
                                            <MeasurementRow 
                                              key={f.key} 
                                              labelUrdu={f.urduScript} 
                                              labelEng={f.label} 
                                              value={formatSlipFieldValue(vals, f, isUrdu)}
                                              subNote={getSubNoteForField(f.key)}
                                            />
                                          ))}
                                        </div>
                                        <div>
                                          {rightFields.map(f => (
                                            <MeasurementRow 
                                              key={f.key} 
                                              labelUrdu={f.urduScript} 
                                              labelEng={f.label} 
                                              value={formatSlipFieldValue(vals, f, isUrdu)}
                                              subNote={getSubNoteForField(f.key)}
                                            />
                                          ))}
                                          {sIdx === 0 && upperSpecs.pattiValue && !tmpl.sections.some(s => s.fields.some(f => f.key === 'pattiStyle')) && (
                                            <MeasurementRow
                                              key="patti-row"
                                              labelUrdu="پٹی"
                                              labelEng="Patti"
                                              value={upperSpecs.pattiValue}
                                            />
                                          )}
                                        </div>
                                      </div>
                                    </td>
                                  </tr>
                                );
                              })}

                              {bottomDesignEntries.length > 0 && (
                                <tr className="bg-slate-50/40">
                                  <td className="py-1.5 px-1 sm:px-1.5 border-l border-slate-300 align-middle font-bold text-[#0B1F3A] text-[10.5px] sm:text-xs">
                                    {isUrdu ? 'ڈیزائن / سلائی' : 'Design'}
                                  </td>
                                  <td className="py-1.5 px-2">
                                    <div className="flex flex-col divide-y divide-dotted divide-slate-300 text-[10.5px] sm:text-xs">
                                      {bottomDesignEntries.map((entry) => (
                                        <div key={entry.label} className="flex items-center justify-between py-1 gap-3 min-w-0">
                                          <span className="font-bold text-slate-700 shrink-0">{entry.label} :</span>
                                          <span className="font-bold text-slate-950 text-left break-words">{entry.value}</span>
                                        </div>
                                      ))}
                                    </div>
                                  </td>
                                </tr>
                              )}

                              {styleChecklist.length > 0 && (
                                <tr className="bg-slate-50/30">
                                  <td className="py-1.5 px-1 sm:px-1.5 border-l border-slate-300 align-middle font-bold text-[#0B1F3A] text-[10.5px] sm:text-xs">
                                    {isUrdu ? 'سٹائل چیک لسٹ' : 'Style Checklist'}
                                  </td>
                                  <td className="py-1.5 px-2">
                                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-1 text-[10px] sm:text-[11px]">
                                      {styleChecklist.map((chk) => (
                                        <div key={chk.key} className="flex items-center justify-between gap-1.5 border-b border-dotted border-slate-200 pb-0.5">
                                          <span className={chk.checked ? 'font-bold text-slate-950' : 'text-slate-500'}>
                                            {chk.label}
                                          </span>
                                          <span
                                            className={`font-mono font-black px-1 rounded ${
                                              chk.checked ? 'bg-[#0B1F3A] text-[#E4B334]' : 'text-slate-400'
                                            }`}
                                          >
                                            {chk.checked ? 'Y' : 'N'}
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  </td>
                                </tr>
                              )}
                            </React.Fragment>
                          );
                        })}

                      </tbody>
                    </table>
                  </div>

                  {/* Extra Written Details Only (hidden when empty) */}
                  {orderItems.some(i => Boolean(getNotesForGarmentItem(i.garment)?.trim())) && (
                    <div className="border border-slate-300 rounded-xl p-2 sm:p-2.5 bg-slate-50/90 text-xs sm:text-sm text-slate-950 mt-1.5 space-y-1.5">
                      <div className="flex items-center gap-1 font-bold text-[#0B1F3A] text-[11px] sm:text-xs uppercase tracking-wider">
                        <span>{isUrdu ? 'دیگر تفصیل :' : 'Other Details :'}</span>
                      </div>
                      <div className="flex flex-wrap gap-2 text-slate-900 font-semibold text-[11px] sm:text-xs">
                        {orderItems.map((item, idx) => {
                          const n = getNotesForGarmentItem(item.garment)?.trim();
                          if (!n) return null;
                          return (
                            <div key={item.id || idx} className="bg-white border border-slate-200 px-2.5 py-1 rounded-lg">
                              <span className="font-bold text-slate-900">{getGarmentName(item.garment, isUrdu)}: </span>
                              <span className={isUrdu ? 'urdu-font font-bold text-[#0B1F3A]' : 'text-slate-800'}>{n}</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Footer Tagline */}
                  <div className="pt-1 sm:pt-2 text-center overflow-visible">
                    <div className="w-full flex items-center justify-center gap-2">
                      <div className="h-[1px] bg-slate-300 flex-1"></div>
                      <div className="text-center">
                        <p className="text-xs sm:text-sm md:text-base font-extrabold text-slate-950 tracking-wide leading-relaxed">
                          {isUrdu ? 'آپ کا اعتماد ہمارا سرمایہ ہے۔' : 'Your Trust Is Our Greatest Asset.'}
                        </p>
                        <p className="text-[9px] sm:text-xs text-slate-600 font-semibold mt-0.5">
                          {shopName} — {shopTagline}
                        </p>
                      </div>
                      <div className="h-[1px] bg-slate-300 flex-1"></div>
                    </div>
                  </div>

                </div>
              )}

            </div>
          ) : (

            /* ====================================================
                THERMAL FORMAT (80mm Roll)
               ==================================================== */
            <div dir={isUrdu ? 'rtl' : 'ltr'} className="space-y-2 leading-tight text-slate-950 font-mono overflow-visible">
              
              {/* Header */}
              <div className="text-center pb-1 border-b-2 border-dashed border-[#0B1F3A] overflow-visible">
                <h1 className="text-base sm:text-lg font-black tracking-tight uppercase font-sans text-[#0B1F3A] flex items-center justify-center gap-1.5 flex-wrap">
                  <span>{shopName}</span>
                </h1>
                <p className="text-[9.5px] sm:text-[10px] text-[#A6770C] font-bold mt-0.5 leading-relaxed">{shopTagline}</p>
                {shopPhone1 && (
                  <p className="text-xs font-bold mt-0.5">📞 {shopPhone1}</p>
                )}
                {shopAddress && (
                  <p className="text-[8.5px] sm:text-[9px] text-slate-600 mt-0.5 leading-relaxed">{shopAddress}</p>
                )}
              </div>

              {/* Title Badge */}
              <div className="text-center py-1 px-2 bg-[#0B1F3A] text-white rounded-md font-bold text-xs uppercase tracking-wider overflow-visible min-h-[26px] flex items-center justify-center">
                <span className="leading-relaxed">
                  {slipType === 'order' 
                    ? (isUrdu ? 'آرڈر سلپ' : 'ORDER SLIP')
                    : (isUrdu ? 'پیمائش سلپ' : 'MEASUREMENT SLIP')
                  }
                </span>
              </div>

              {/* Meta */}
              <div className="border-b border-dashed border-slate-900 pb-1.5 text-[10.5px] sm:text-[11px] space-y-1 overflow-visible">
                <div className="flex justify-between font-bold py-0.5 min-h-[20px] items-center">
                  <span className="whitespace-nowrap leading-relaxed">{isUrdu ? 'آرڈر نمبر :' : 'Order No :'}</span>
                  <span className="font-mono">{orderNoFormatted}</span>
                </div>
                <div className="flex justify-between py-0.5 min-h-[20px] items-center">
                  <span className="whitespace-nowrap leading-relaxed">{isUrdu ? 'کسٹمر کا نام :' : 'Customer :'}</span>
                  <span className="font-bold flex items-center gap-1">
                    <span>{customer.name}</span>
                    {familyRecipient && (
                      <span className="text-slate-600 font-normal text-[9.5px]">
                        ({familyRecipient})
                      </span>
                    )}
                  </span>
                </div>
                <div className="flex justify-between py-0.5 min-h-[20px] items-center">
                  <span className="whitespace-nowrap leading-relaxed">{isUrdu ? 'فون نمبر :' : 'Phone :'}</span>
                  <span className="font-mono">{customer.mobile || shopPhone1}</span>
                </div>
                <div className="flex justify-between py-0.5 min-h-[20px] items-center">
                  <span className="whitespace-nowrap leading-relaxed">{isUrdu ? 'کسٹمر آئی ڈی :' : 'Customer ID :'}</span>
                  <span className="font-mono">{customerIdFormatted}</span>
                </div>
                <div className="flex justify-between py-0.5 min-h-[20px] items-center">
                  <span className="whitespace-nowrap leading-relaxed">{isUrdu ? 'تاریخ آرڈر :' : 'Date :'}</span>
                  <span className="leading-relaxed">{orderDateFormatted}</span>
                </div>
                <div className="flex justify-between font-bold text-[#0B1F3A] py-0.5 min-h-[20px] items-center">
                  <span className="whitespace-nowrap leading-relaxed">{isUrdu ? 'ڈلیوری تاریخ :' : 'Due Date :'}</span>
                  <span className="leading-relaxed">{deliveryDateFormatted}</span>
                </div>
              </div>

              {/* Order Slip Details (Thermal) */}
              {slipType === 'order' && (
                <div className="border-b border-dashed border-slate-900 pb-1.5 text-xs space-y-1.5 overflow-visible">
                  <div className="space-y-1">
                    {orderItems.map((item, idx) => {
                      const garmentLabel = getGarmentName(item.garment, isUrdu);
                      const itemTotal = (item.qty || 1) * (item.unitPrice || 0);
                      return (
                        <div key={item.id || idx} className="border-b border-dotted border-slate-200 pb-0.5">
                          <div className="flex justify-between font-bold">
                            <span className="leading-relaxed">{garmentLabel}</span>
                            <span>{itemTotal.toLocaleString()}</span>
                          </div>
                          <div className="flex justify-between text-[9.5px] text-slate-600">
                            <span className="leading-relaxed">{isUrdu ? `تعداد: ${item.qty || 1}` : `Qty: ${item.qty || 1}`}</span>
                            <span className="leading-relaxed">{isUrdu ? `ریٹ: ${(item.unitPrice || 0).toLocaleString()}` : `Rate: ${(item.unitPrice || 0).toLocaleString()}`}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex justify-between pt-0.5 min-h-[20px] items-center">
                    <span className="leading-relaxed">{isUrdu ? 'کل رقم :' : 'Total :'}</span>
                    <span className="font-bold">{totalAmount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between min-h-[20px] items-center">
                    <span className="leading-relaxed">{isUrdu ? 'رعایت :' : 'Discount :'}</span>
                    <span className="font-bold">0</span>
                  </div>
                  <div className="flex justify-between bg-[#FDF8EB] px-1 py-0.5 rounded font-black text-slate-950 min-h-[24px] items-center border border-[#C89214]/40">
                    <span className="leading-relaxed">{isUrdu ? 'حتمی رقم :' : 'Net Total :'}</span>
                    <span className="font-bold">{netTotal.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-slate-700 min-h-[20px] items-center">
                    <span className="leading-relaxed">{isUrdu ? 'ادا شدہ رقم :' : 'Paid :'}</span>
                    <span className="font-bold">{paidAmount.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-xs sm:text-sm font-black pt-0.5 border-t border-dotted border-slate-400 min-h-[22px] items-center">
                    <span className="leading-relaxed">{isUrdu ? 'باقی رقم :' : 'Balance :'}</span>
                    <span>{balanceAmount.toLocaleString()}</span>
                  </div>

                  {/* Thermal QR Code for Live Tracking (Order Slip Only) */}
                  <div className="text-center pt-2 pb-0.5 border-t border-dashed border-slate-900 space-y-1 overflow-visible">
                    <div className="flex flex-col items-center justify-center">
                      <img 
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=140x140&data=${encodeURIComponent(trackingUrl)}`}
                        alt="Scan to Track"
                        className="w-20 h-20 sm:w-24 sm:h-24 object-contain p-1 bg-white border border-slate-400 rounded-md mx-auto"
                        loading="eager"
                      />
                      <span className="text-[8.5px] sm:text-[9px] font-sans font-black uppercase tracking-wider mt-1 text-slate-800">
                        {isUrdu ? 'اسکین کر کے آن لائن ٹریک کریں' : 'SCAN WITH CAMERA TO TRACK'}
                      </span>
                      <span className="text-[7.5px] font-mono text-slate-500 truncate max-w-[200px] block">
                        {trackingUrl}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* Measurement Details (Thermal) */}
              {slipType === 'measurement' && (
                <div className="border-b border-dashed border-slate-900 pb-1.5 text-[10.5px] sm:text-[11px] space-y-1.5 overflow-visible">
                  {orderItems.map((item, idx) => {
                    const tmpl = findMatchingTemplate(item.garment);
                    const vals = getValuesForGarmentItem(item.garment);
                    const upperSpecs = getSlipUpperStyleSpecs(vals, isUrdu);
                    const bottomDesignEntries = getSlipBottomDesignEntries(vals, isUrdu);
                    const styleChecklist = getSlipStyleChecklist(tmpl, vals, isUrdu);
                    const garmentNotes = getNotesForGarmentItem(item.garment)?.trim();

                    return (
                      <div key={item.id || idx} className="space-y-1.5 overflow-visible">
                        {tmpl.sections.map((section, sIdx) => {
                          const sectionTitle = getSectionDisplayTitle(section, isUrdu);
                          return (
                            <div key={section.id} className="space-y-0.5 overflow-visible">
                              <div className="font-bold text-center bg-[#0B1F3A] text-white py-1 px-1.5 rounded text-[11px] min-h-[24px] flex items-center justify-center overflow-visible">
                                <span className="leading-relaxed">
                                  {sectionTitle} ({isUrdu ? 'انچ' : 'Inches'})
                                </span>
                              </div>
                              <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 overflow-visible">
                                {section.fields.map(f => (
                                  <MeasurementRow 
                                    key={f.key} 
                                    labelUrdu={f.urduScript} 
                                    labelEng={f.label} 
                                    value={formatSlipFieldValue(vals, f, isUrdu)}
                                    subNote={
                                      f.key === 'sleeveLength'
                                        ? upperSpecs.sleeveSub
                                        : f.key === 'neck' || f.key === 'collar' || f.key === 'collarBan'
                                          ? upperSpecs.neckSub
                                          : ''
                                    }
                                  />
                                ))}
                                {sIdx === 0 && upperSpecs.pattiValue && !tmpl.sections.some(s => s.fields.some(f => f.key === 'pattiStyle')) && (
                                  <MeasurementRow
                                    key="patti-row-thermal"
                                    labelUrdu="پٹی"
                                    labelEng="Patti"
                                    value={upperSpecs.pattiValue}
                                  />
                                )}
                              </div>
                            </div>
                          );
                        })}

                        {bottomDesignEntries.length > 0 && (
                          <div className="flex flex-col divide-y divide-dotted divide-slate-300 pt-1 border-t border-dotted border-slate-300">
                            {bottomDesignEntries.map((entry) => (
                              <div key={entry.label} className="flex justify-between gap-2 py-0.5 text-[10px]">
                                <span className="font-bold text-slate-700 shrink-0">{entry.label}:</span>
                                <span className="font-bold text-slate-950 break-words">{entry.value}</span>
                              </div>
                            ))}
                          </div>
                        )}

                        {styleChecklist.length > 0 && (
                          <div className="grid grid-cols-2 gap-x-2 gap-y-0.5 pt-1 border-t border-dotted border-slate-400 text-[9.5px]">
                            {styleChecklist.map((chk) => (
                              <div key={chk.key} className="flex items-center justify-between gap-1 border-b border-dotted border-slate-200 py-0.5">
                                <span className={chk.checked ? 'font-bold text-slate-950' : 'text-slate-500'}>
                                  {chk.label}
                                </span>
                                <span className={`font-mono font-black ${chk.checked ? 'text-[#0B1F3A]' : 'text-slate-400'}`}>
                                  {chk.checked ? 'Y' : 'N'}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        {garmentNotes && (
                          <div className="p-1.5 rounded-md bg-slate-100 border border-dashed border-slate-400 mt-1 text-[10.5px] overflow-visible">
                            <span className="font-bold text-slate-900 block leading-tight">
                              {isUrdu ? 'دیگر تفصیل :' : 'Other Details:'}
                            </span>
                            <span className={`font-bold text-slate-950 block mt-0.5 ${isUrdu ? 'urdu-font text-[11px] leading-relaxed' : ''}`}>
                              {garmentNotes}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Thermal Tagline Footer */}
              <div className="text-center pt-0.5 text-[10.5px] font-bold">
                <p>{isUrdu ? 'آپ کا اعتماد ہمارا سرمایہ ہے۔' : 'Your Trust Is Our Asset.'}</p>
                <p className="text-[9.5px] text-slate-600 font-normal mt-0.5">{shopName}</p>
              </div>

            </div>
          )}

          </div>
        </div>

      </div>
    </div>
  );
};
