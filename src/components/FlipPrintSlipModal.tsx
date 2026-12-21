import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { 
  X, 
  Printer, 
  Phone, 
  MapPin,
  RotateCw,
  Check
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
  CUFF_FIT_OPTIONS,
  CUFF_TIP_OPTIONS,
  PATTI_STYLE_OPTIONS,
  SILAI_STYLE_OPTIONS,
  BUTTON_STYLE_OPTIONS,
  STUD_CHECKBOX_OPTIONS,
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
import { formatNameForSlip, formatFamilyBadgeForSlip } from '../utils/nameTransliteration';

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
    'Chak Patti Fit Cuff': { en: 'Chak Patti Fit Cuff', ur: 'چک پٹی فٹ کف' },
    'Chak Patti Dabota Cuff': { en: 'Chak Patti Dabota Cuff', ur: 'چک پٹی ڈبوٹا کف' },
    'Kaf Aasteen': { en: 'Cuff Sleeve', ur: 'کف آستین' },
    'Gol Bazo': { en: 'Gol Bazo', ur: 'گول بازو' },
    'Kuni Bazo Gol': { en: 'Kuni Bazo Gol', ur: 'کنی بازو گول' },
    'Ban Gol': { en: 'Ban Round', ur: 'بین گول' },
    'Half Ban Gol': { en: 'Half Ban Round', ur: 'ہاف بین گول' },
    'Collar 2(1/2)': { en: 'Collar 2(1/2)', ur: 'کالر 2(1/2)' },
    'Collar 2(3/4)': { en: 'Collar 2(3/4)', ur: 'کالر 2(3/4)' },
    'Collar 2 Button': { en: 'Collar 2 Button', ur: 'کالر 2 بٹن' },
    'Collar 1.5 Button': { en: 'Collar 1.5 Button', ur: 'کالر 1.5 بٹن' },
    'Collar 3': { en: 'Collar 3', ur: 'کالر 3' },
    'Chamak Tar Silai': { en: 'Chamak Tar Stitch', ur: 'چمک تار سلائی' },
    'Chamak Tar Double Tanka': { en: 'Chamak Tar Double Tanka', ur: 'چمک تار ڈبل ٹانکہ' },
    'Seedha Cuff': { en: 'Straight Cuff', ur: 'سیدھا کف' },
    'Gol Cuff': { en: 'Round Cuff', ur: 'گول کف' },
    'Cuff Double Cut': { en: 'Double Cut Cuff', ur: 'کف ڈبل کٹ' },
    'Cuff Double Cut Gol': { en: 'Double Cut Round Cuff', ur: 'کف ڈبل کٹ گول' },
    'Cuff Nokdar': { en: 'Pointed Cuff', ur: 'کف نوکدار' },
  };
  for (const list of [
    BAN_COLLAR_OPTIONS,
    SADA_AASTEEN_OPTIONS,
    SHALWAR_GHERA_OPTIONS,
    CUFF_FIT_OPTIONS,
  CUFF_TIP_OPTIONS,
    PATTI_STYLE_OPTIONS,
    SILAI_STYLE_OPTIONS,
    BUTTON_STYLE_OPTIONS,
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

export interface InlineSlipSegment {
  prefix?: string;
  text: string;
  mono?: boolean;
}

export function getInlineSegments(
  vals: Record<string, string> | undefined,
  field: MeasurementFieldDef,
  isUrdu: boolean
): InlineSlipSegment[] | null {
  if (field.fieldType === 'gala-inline') {
    const rawBan = vals?.banType?.trim() || '';
    if (!rawBan || !BAN_COLLAR_OPTIONS.some((o) => o.value === rawBan)) return null;
    const banLabel = translateStyleValue(rawBan, isUrdu);
    const nokSize = rawBan === 'Collar' ? (vals?.collarNokSize?.trim() || '') : '';
    if (!nokSize) return null;
    return [
      { text: banLabel },
      { prefix: isUrdu ? 'نوک سائز' : 'Nok Size', text: nokSize, mono: true },
    ];
  }
  if (field.fieldType === 'button-inline') {
    const rawBtn = vals?.buttonCount?.trim() || '';
    const isValidBtn = BUTTON_STYLE_OPTIONS.some((o) => o.value === rawBtn);
    const btnCustom = vals?.buttonCustom?.trim() || '';
    const design = !isValidBtn
      ? ''
      : rawBtn === 'Other'
        ? (btnCustom || translateStyleValue('Other', isUrdu))
        : translateStyleValue(rawBtn, isUrdu);
    const qty = vals?.buttonQty?.trim() || '';
    if (!design || !qty) return null;
    return [
      { text: design },
      { prefix: isUrdu ? 'تعداد' : 'Qty', text: qty, mono: true },
    ];
  }
  if (field.fieldType === 'cuff-inline') {
    const rawFit = vals?.cuffFit?.trim() || '';
    const fit = CUFF_FIT_OPTIONS.some((o) => o.value === rawFit) ? translateStyleValue(rawFit, isUrdu) : '';
    const rawTip = vals?.cuffTip?.trim() || '';
    const tip = CUFF_TIP_OPTIONS.some((o) => o.value === rawTip) ? translateStyleValue(rawTip, isUrdu) : '';
    const width = vals?.cuffWidth?.trim() || '';
    const segments: InlineSlipSegment[] = [];
    if (fit) segments.push({ text: fit });
    if (tip) segments.push({ text: tip });
    if (width) segments.push({ text: width, mono: true });
    return segments.length >= 2 ? segments : null;
  }
  if (field.fieldType === 'stud-inline') {
    const selectedStuds = STUD_CHECKBOX_OPTIONS.filter((o) => vals?.[o.key] === 'Y');
    if (selectedStuds.length === 0) return null;
    return selectedStuds.map((o) => ({ text: isUrdu ? o.urdu : o.label }));
  }
  if (field.fieldType === 'patti-inline') {
    const { size, ready, design } = getPattiParts(vals, isUrdu);
    const segments: InlineSlipSegment[] = [];
    if (size) segments.push({ text: size, mono: true });
    if (ready) segments.push({ prefix: isUrdu ? 'تیار' : 'Ready', text: ready, mono: true });
    if (design) segments.push({ text: design });
    return segments.length >= 2 ? segments : null;
  }
  return null;
}

export function getPattiParts(vals: Record<string, string> | undefined, isUrdu: boolean) {
  const size = vals?.pattiSize?.trim() || '';
  const ready = (vals?.pattiReady || vals?.pattiTayyar || '').trim();
  const styleRaw = vals?.pattiStyle?.trim() || '';
  const isValidPatti = PATTI_STYLE_OPTIONS.some((o) => o.value === styleRaw);
  const custom = vals?.pattiCustom?.trim() || '';
  const design = !isValidPatti
    ? ''
    : styleRaw === 'Other'
      ? (custom || translateStyleValue('Other', isUrdu))
      : translateStyleValue(styleRaw, isUrdu);
  return { size, ready, design };
}

const STRICT_STYLE_OPTION_KEYS = new Set([
  'sadaAasteen',
  'banType',
  'silaiStyle',
  'buttonCount',
  'cuffTip',
  'pattiStyle',
]);

export function formatSlipFieldValue(
  vals: Record<string, string> | undefined,
  field: MeasurementFieldDef,
  isUrdu: boolean
): string {
  if (field.fieldType === 'gala-inline') {
    const rawBan = vals?.banType?.trim() || '';
    if (!rawBan || !BAN_COLLAR_OPTIONS.some((o) => o.value === rawBan)) return '';
    const banLabel = translateStyleValue(rawBan, isUrdu);
    if (rawBan === 'Collar') {
      const nokSize = vals?.collarNokSize?.trim() || '';
      return nokSize ? `${banLabel}   ${isUrdu ? 'نوک سائز' : 'Nok Size'} ${nokSize}` : banLabel;
    }
    return banLabel;
  }
  if (field.fieldType === 'button-inline') {
    const rawBtn = vals?.buttonCount?.trim() || '';
    const isValidBtn = BUTTON_STYLE_OPTIONS.some((o) => o.value === rawBtn);
    const btnCustom = vals?.buttonCustom?.trim() || '';
    const design = !isValidBtn
      ? ''
      : rawBtn === 'Other'
        ? (btnCustom || translateStyleValue('Other', isUrdu))
        : translateStyleValue(rawBtn, isUrdu);
    const qty = vals?.buttonQty?.trim() || '';
    return [design, qty ? `${isUrdu ? 'تعداد' : 'Qty'} ${qty}` : ''].filter(Boolean).join('   ');
  }
  if (field.fieldType === 'cuff-inline') {
    const rawFit = vals?.cuffFit?.trim() || '';
    const isValidFit = CUFF_FIT_OPTIONS.some((o) => o.value === rawFit);
    const fit = isValidFit ? translateStyleValue(rawFit, isUrdu) : '';
    const rawTip = vals?.cuffTip?.trim() || '';
    const isValidTip = CUFF_TIP_OPTIONS.some((o) => o.value === rawTip);
    const tip = isValidTip ? translateStyleValue(rawTip, isUrdu) : '';
    const width = vals?.cuffWidth?.trim() || '';
    return [fit, tip, width].filter(Boolean).join(' ');
  }
  if (field.fieldType === 'stud-inline') {
    const selectedStuds = STUD_CHECKBOX_OPTIONS.filter((o) => vals?.[o.key] === 'Y');
    return selectedStuds.map((o) => (isUrdu ? o.urdu : o.label)).join(' · ');
  }
  if (field.fieldType === 'patti-inline') {
    const { size, ready, design } = getPattiParts(vals, isUrdu);
    return [size, ready ? `${isUrdu ? 'تیار' : 'Ready'} ${ready}` : '', design].filter(Boolean).join('   ');
  }
  const raw = getFieldValue(vals, field.key);
  if (
    STRICT_STYLE_OPTION_KEYS.has(field.key) &&
    field.selectOptions &&
    raw &&
    !field.selectOptions.some((o) => o.value === raw)
  ) {
    return '';
  }
  const extra = field.customInputKey ? (vals?.[field.customInputKey] || '').trim() : '';
  if (!raw && !extra) return '';
  if (field.customInputShowWhen && raw === field.customInputShowWhen) {
    return extra || translateStyleValue(raw, isUrdu);
  }
  const base = raw ? (field.fieldType === 'select' ? translateStyleValue(raw, isUrdu) : raw) : '';
  if (base && extra && !field.customInputShowWhen) return `${base} (${extra})`;
  return base || extra;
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
  if (vals.neckType === 'ban' || vals.banType || vals.banSize || vals.banCorner) {
    neckSub = [
      translateStyleValue(vals.banType, isUrdu) || (isUrdu ? 'بین' : 'Ban'),
      vals.banSize?.trim(),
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

export function getSlipStyleBadges(
  tmpl: GarmentTemplate,
  vals: Record<string, string> | undefined,
  isUrdu: boolean
): { key: string; label: string }[] {
  if (!vals) return [];
  const badges: { key: string; label: string }[] = [];
  const seenLabels = new Set<string>();

  const pushBadge = (key: string, label: string) => {
    const norm = label.trim().toLowerCase();
    if (!norm || seenLabels.has(norm)) return;
    seenLabels.add(norm);
    badges.push({ key, label: label.trim() });
  };

  if (tmpl.styleCheckboxes?.length) {
    for (const c of tmpl.styleCheckboxes) {
      if (vals[c.key] === 'Y') {
        pushBadge(c.key, isUrdu ? c.urdu : c.label);
      }
    }
  }

  // Only include legacy damanStyle / pockets if no matching styleCheckbox was already checked
  const hasDamanChk = vals.chkRoundDaman === 'Y' || vals.chkStraightDaman === 'Y';
  if (!hasDamanChk && vals.damanStyle) {
    pushBadge('legacy-daman', translateStyleValue(vals.damanStyle, isUrdu));
  }

  const hasPocketChk =
    vals.chkFrontPocket === 'Y' ||
    vals.chkSidePocket1 === 'Y' ||
    vals.chkSidePocket2 === 'Y' ||
    vals.chkShalwarPocket === 'Y';
  if (!hasPocketChk && vals.pockets) {
    vals.pockets
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .forEach((p, idx) => {
        const label = translateStyleValue(p, isUrdu);
        const finalLabel = p === 'Side Pocket' && vals.sidePocketCount ? `${label} (${vals.sidePocketCount})` : label;
        pushBadge(`legacy-pocket-${idx}`, finalLabel);
      });
  }

  return badges;
}

export function getFieldValue(vals: Record<string, string> | undefined, fieldKey: string): string {
  if (!vals) return '';
  if (vals[fieldKey] !== undefined && String(vals[fieldKey]).trim() !== '') {
    return String(vals[fieldKey]);
  }
  const lowerKey = fieldKey.toLowerCase();
  // Upper-body vs lower-body length variations (never mix sleeveLength or upper/lower lengths)
  const lowerBodyLengthKeys = new Set(['shalwarlength', 'pajamalength', 'bottomlength', 'trouserlength']);
  const upperBodyLengthKeys = new Set(['kameezlength', 'kurtalength', 'shirtlength', 'coatlength', 'waistcoatlength', 'sherwanilength']);
  if (lowerBodyLengthKeys.has(lowerKey)) {
    const direct = vals.shalwarLength || vals.pajamaLength || vals.bottomLength || vals.trouserLength;
    if (direct !== undefined && String(direct).trim() !== '') return String(direct);
  }
  if (upperBodyLengthKeys.has(lowerKey)) {
    const direct = vals.kameezLength || vals.kurtaLength || vals.shirtLength || vals.coatLength || vals.waistcoatLength || vals.sherwaniLength || vals.length;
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
  // Asan / Inseam variations (never pull Kameez waist)
  if (lowerKey === 'shalwarwaist' || lowerKey === 'pajamainseam' || lowerKey === 'inseam') {
    const direct = vals.shalwarWaist || vals.pajamaInseam || vals.inseam || vals.asan;
    if (direct !== undefined && String(direct).trim() !== '') return String(direct);
  }
  // Ghera variations
  if (lowerKey === 'shalwarhip') {
    const direct = vals.shalwarHip || vals.ghera;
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
  const shopAddress =
    workshop.address?.trim() ||
    (isUrdu
      ? 'اسٹریٹ نمبر 16، النور پلازہ، نصیرآباد، راولپنڈی'
      : 'St # 16, Al-Noor Plaza, Naseerabad, Rawalpindi');

  const formatDisplayPhone = (raw?: string): string => {
    const cleaned = String(raw || '').trim();
    if (!cleaned) return '';
    const digits = cleaned.replace(/\D/g, '');
    if (digits.length === 11 && digits.startsWith('03')) {
      return `${digits.slice(0, 4)}-${digits.slice(4)}`;
    }
    if (digits.length === 12 && digits.startsWith('92')) {
      return `0${digits.slice(2, 5)}-${digits.slice(5)}`;
    }
    return cleaned;
  };
  const displayShopPhone = formatDisplayPhone(shopPhone1);
  const displayCustomerPhone = formatDisplayPhone(customer.mobile || shopPhone1);
  const displayCustomerName = formatNameForSlip(customer.name, isUrdu);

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

  // Extract family member/recipient name cleanly (deduplicated, relation shown once in brackets)
  let familyRecipient: string | null = null;
  if (order?.notes) {
    const match = order.notes.match(/\[Order For:\s*([^\]]+)\]/i);
    if (match && match[1] && match[1].toLowerCase() !== 'self') {
      const cleaned = formatFamilyBadgeForSlip(undefined, match[1].trim(), undefined, isUrdu);
      if (cleaned) familyRecipient = cleaned;
    }
  }
  if (!familyRecipient && order?.items) {
    const itemWithRel = order.items.find((i: any) => i.forRelation && i.forRelation !== 'Self');
    if (itemWithRel) {
      const cleaned = formatFamilyBadgeForSlip(
        undefined,
        String((itemWithRel as any).forRelation),
        undefined,
        isUrdu
      );
      if (cleaned) familyRecipient = cleaned;
    }
  }
  if (!familyRecipient && measurement?.profileName && measurement.profileName.toLowerCase() !== 'self') {
    const cleaned = formatFamilyBadgeForSlip(
      measurement.personRelation,
      measurement.personName,
      measurement.profileName,
      isUrdu
    );
    if (cleaned) familyRecipient = cleaned;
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
  const trackingUrl = getTrackOrderUrl(trackingNum || orderNoFormatted, workshop, order?.id);

  // Helper row component for centered measurement values
  const MeasurementRow = ({
    labelUrdu,
    labelEng,
    value,
    subNote,
    wideValue = false,
  }: {
    labelUrdu: string;
    labelEng: string;
    value?: string;
    subNote?: string;
    wideValue?: boolean;
    key?: React.Key;
  }) => {
    const label = isUrdu ? labelUrdu : labelEng;
    const displayVal = value && value.trim() ? value : '—';
    const isNumericOrLatin = /^[A-Za-z0-9.\s/+×–—-]+$/.test(displayVal);
    return (
      <div className="flip-print-row border-b border-slate-300 py-0.5 px-0.5 sm:px-1 min-w-0">
        <div className={`grid ${wideValue ? 'grid-cols-[32%_68%]' : 'grid-cols-[44%_56%]'} items-center gap-1 min-w-0`}>
          <span
            className={`text-black text-start min-w-0 whitespace-nowrap overflow-visible ${
              isUrdu ? 'font-normal text-[20px] sm:text-[21px] leading-[1.32]' : 'font-semibold text-xs sm:text-[13px] leading-tight'
            }`}
          >
            {label} :
          </span>
          <span
            dir="auto"
            className={`text-center text-black px-1 min-w-0 break-words ${
              isNumericOrLatin
                ? 'font-mono font-bold text-[16px] sm:text-[17px] leading-snug'
                : isUrdu
                  ? 'font-normal text-[20px] sm:text-[21px] leading-[1.32]'
                  : 'font-bold text-[13px] sm:text-sm leading-snug'
            }`}
          >
            {displayVal}
          </span>
        </div>
        {subNote && (
          <div className="text-[13px] sm:text-[14px] font-medium text-[#0B1F3A] leading-snug pt-0.5 text-center break-words">
            {subNote}
          </div>
        )}
      </div>
    );
  };

  const SegmentedSlipRow = ({
    labelUrdu,
    labelEng,
    segments,
    compact = false,
  }: {
    labelUrdu: string;
    labelEng: string;
    segments: InlineSlipSegment[];
    compact?: boolean;
    key?: React.Key;
  }) => {
    const label = isUrdu ? labelUrdu : labelEng;
    return (
      <div className={compact ? 'py-0.5 px-0.5 min-w-0' : 'flip-print-row border-b border-slate-300 py-0.5 px-0.5 sm:px-1 min-w-0'}>
        <div className="flex items-center justify-between gap-2 min-w-0">
          <span
            className={`text-black text-start shrink-0 whitespace-nowrap overflow-visible ${
              isUrdu ? 'font-normal text-[20px] sm:text-[21px] leading-[1.32]' : 'font-semibold text-xs sm:text-[13px] leading-tight'
            }`}
          >
            {label} :
          </span>
          <div
            className={`flex items-center justify-end flex-wrap md:flex-nowrap print:flex-nowrap gap-x-1.5 gap-y-0.5 md:gap-x-2 px-0.5 min-w-0 ${
              isUrdu ? 'text-[19px] sm:text-[20.5px]' : 'text-[13px]'
            }`}
          >
            {segments.map((seg, idx) => (
              <React.Fragment key={`${seg.prefix || ''}-${seg.text}-${idx}`}>
                {idx > 0 && (
                  <span className="h-3.5 w-px bg-slate-400 shrink-0" aria-hidden="true" />
                )}
                <span className="inline-flex items-baseline gap-1 whitespace-nowrap">
                  {seg.prefix && (
                    <span className={`text-slate-800 ${isUrdu ? 'font-normal text-[18px] sm:text-[19px]' : 'font-semibold text-xs'}`}>
                      {seg.prefix}
                    </span>
                  )}
                  <span
                    dir="auto"
                    className={
                      seg.mono
                        ? 'font-mono font-bold text-black text-[16px] sm:text-[17px]'
                        : `text-black ${isUrdu ? 'font-normal text-[19.5px] sm:text-[20.5px] leading-[1.3]' : 'font-semibold text-[13px]'}`
                    }
                  >
                    {seg.text}
                  </span>
                </span>
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
    );
  };

  if (!isOpen) return null;

  const slipUnitLabel =
    measurement?.unit === 'CM'
      ? isUrdu
        ? 'سینٹی میٹر'
        : 'CM'
      : isUrdu
      ? 'انچ'
      : 'Inches';

  const modalContent = (
    <div id="flip-print-slip-portal">
    <div 
      id="flip-print-slip-modal-container"
      className="fixed inset-0 z-[120] bg-slate-900/80 backdrop-blur-xs overflow-y-auto overflow-x-hidden p-2 sm:p-4"
    >
      <div className="min-h-full w-full max-w-2xl mx-auto flex flex-col items-center justify-start pt-1 pb-10">
        
        {/* Clean Print Styles: Portal isolates printable slip so nothing crops or hides on desktop or mobile */}
        <style>{`
          .urdu-font,
          .urdu-font h2,
          .urdu-font h3,
          .urdu-font p,
          .urdu-font span,
          .urdu-font div,
          .urdu-font td,
          .urdu-font th {
            font-family: 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', 'Noto Sans Arabic', 'Segoe UI', Tahoma, sans-serif !important;
          }
          .urdu-font {
            line-height: 1.45 !important;
          }
          .urdu-font .font-mono,
          .urdu-font .font-sans,
          .urdu-font .font-mono span {
            font-family: 'Plus Jakarta Sans', ui-monospace, SFMono-Regular, monospace !important;
            line-height: 1.3 !important;
          }
          @page {
            size: ${format === 'thermal' ? '80mm 210mm' : 'A5 portrait'};
            margin: ${format === 'thermal' ? '2mm' : '2.5mm'};
          }
          @media print {
            *, *::before, *::after {
              box-sizing: border-box !important;
            }
            html, body {
              margin: 0 !important;
              padding: 0 !important;
              width: 100% !important;
              height: auto !important;
              max-height: none !important;
              overflow: visible !important;
              background: #ffffff !important;
              -webkit-print-color-adjust: exact !important;
              print-color-adjust: exact !important;
            }
            body > *:not(#flip-print-slip-portal) {
              display: none !important;
            }
            #flip-print-slip-portal,
            #flip-print-slip-modal-container {
              display: block !important;
              position: static !important;
              inset: auto !important;
              width: 100% !important;
              height: auto !important;
              overflow: visible !important;
              background: #ffffff !important;
              padding: 0 !important;
              margin: 0 !important;
            }
            #flip-print-slip-modal-container > div,
            #flip-print-slip-wrapper {
              display: block !important;
              min-height: 0 !important;
              padding: 0 !important;
              margin: 0 auto !important;
              width: 100% !important;
              max-width: ${format === 'thermal' ? '76mm' : '100%'} !important;
              overflow: visible !important;
            }
            #printable-slip-target {
              position: static !important;
              width: ${format === 'thermal' ? '76mm' : '100%'} !important;
              max-width: ${format === 'thermal' ? '76mm' : '100%'} !important;
              height: auto !important;
              max-height: none !important;
              overflow: visible !important;
              margin: 0 auto !important;
              padding: ${format === 'thermal' ? '1.5mm 2mm' : '0.8mm 1.8mm'} !important;
              border: ${format === 'thermal' ? '1px dashed #000000' : '1.5px solid #000000'} !important;
              border-radius: ${format === 'thermal' ? '0px' : '6px'} !important;
              background: #ffffff !important;
              color: #000000 !important;
              box-shadow: none !important;
              transform: none !important;
              ${format !== 'thermal' ? 'zoom: 0.92 !important;' : ''}
              opacity: 1 !important;
              page-break-inside: avoid !important;
              break-inside: avoid !important;
            }
            #printable-slip-target .flip-thermal-slip {
              width: 100% !important;
              max-width: 100% !important;
              font-size: 11px !important;
            }
            #printable-slip-target .flip-thermal-slip.urdu-font,
            #printable-slip-target .flip-thermal-slip span:not(.font-mono):not(.font-sans) {
              line-height: 1.2 !important;
            }
            #printable-slip-target [class*="text-slate-"] {
              color: #000000 !important;
            }
            #printable-slip-target [class*="border-slate-200"],
            #printable-slip-target [class*="border-slate-300"] {
              border-color: #475569 !important;
            }
            #printable-slip-target [class*="border-slate-400"] {
              border-color: #000000 !important;
            }
            #printable-slip-target .urdu-font,
            #printable-slip-target .urdu-font span:not(.font-mono):not(.font-sans) {
              font-family: 'Jameel Noori Nastaleeq', 'Noto Nastaliq Urdu', 'Noto Sans Arabic', 'Segoe UI', Tahoma, sans-serif !important;
              line-height: 1.09 !important;
              font-weight: 400 !important;
            }
            #printable-slip-target .urdu-font .font-mono,
            #printable-slip-target .urdu-font .font-sans,
            #printable-slip-target .urdu-font .font-mono span {
              font-family: 'Plus Jakarta Sans', ui-monospace, SFMono-Regular, monospace !important;
              line-height: 1.12 !important;
            }
            #printable-slip-target .flip-print-a5-stack > * + * {
              margin-top: 1px !important;
            }
            #printable-slip-target .flip-print-measurement-wrap {
              margin-top: 1px !important;
            }
            #printable-slip-target .flip-print-measurement-wrap > * + * {
              margin-top: 1px !important;
            }
            #printable-slip-target .flip-print-a4-header {
              padding-bottom: 1px !important;
            }
            #printable-slip-target .flip-print-title-wrap {
              margin-top: 1px !important;
              margin-bottom: 1px !important;
            }
            #printable-slip-target .flip-print-title-pill {
              min-height: 0 !important;
              padding: 1px 16px !important;
            }
            #printable-slip-target .flip-print-meta-grid {
              padding: 2px 6px !important;
            }
            #printable-slip-target .flip-print-meta-row {
              min-height: 17px !important;
              padding-top: 0px !important;
              padding-bottom: 0px !important;
            }
            #printable-slip-target .flip-print-meta-row span:not(.font-mono):not(.font-sans) {
              line-height: 1.26 !important;
            }
            #printable-slip-target .flip-print-garment-bar {
              padding-top: 1px !important;
              padding-bottom: 1px !important;
            }
            #printable-slip-target .flip-print-col {
              padding: 2px 5px !important;
              gap: 2px !important;
            }
            #printable-slip-target .flip-print-col > * + * {
              margin-top: 1px !important;
            }
            #printable-slip-target .flip-print-compact-list > * + * {
              margin-top: 0px !important;
            }
            #printable-slip-target .flip-print-section-head {
              padding-bottom: 0px !important;
            }
            #printable-slip-target .flip-print-section-divider {
              padding-top: 2px !important;
              margin-top: 1px !important;
            }
            #printable-slip-target .flip-print-row {
              padding-top: 0px !important;
              padding-bottom: 0px !important;
            }
            #printable-slip-target .flip-print-badges {
              gap: 2px !important;
              padding-top: 2px !important;
            }
            #printable-slip-target .flip-print-badge {
              padding: 0px 5px !important;
              font-size: 15.5px !important;
              line-height: 1.12 !important;
              font-weight: 400 !important;
            }
            #printable-slip-target .flip-print-notes-box {
              margin-top: 1px !important;
              min-height: 36px !important;
              padding: 2px 6px !important;
            }
            #printable-slip-target .flip-print-footer {
              padding-top: 0px !important;
              margin-top: 1px !important;
            }
            #printable-slip-target .flip-print-footer p {
              font-size: 14.5px !important;
              line-height: 1.14 !important;
              font-weight: 400 !important;
            }
            #printable-slip-target h1 {
              font-size: 12px !important;
            }
            #printable-slip-target .flip-print-a4-brand h1 {
              font-size: 12px !important;
              white-space: nowrap !important;
            }
            #printable-slip-target h2 {
              font-size: 14.5px !important;
              line-height: 1.15 !important;
            }
            #printable-slip-target tr {
              page-break-inside: avoid !important;
              break-inside: avoid !important;
            }
            .no-print {
              display: none !important;
            }
            #printable-slip-target .flip-print-mobile-only {
              display: none !important;
            }
            #printable-slip-target .flip-print-desktop-table {
              display: block !important;
            }
            #printable-slip-target .flip-print-meta-grid {
              display: grid !important;
              grid-template-columns: 1fr 1fr !important;
              gap: ${format === 'a5' ? '10px' : '16px'} !important;
            }
            #printable-slip-target .flip-print-a4-header {
              display: flex !important;
              flex-direction: row !important;
              align-items: center !important;
              justify-content: space-between !important;
            }
            #printable-slip-target .flip-print-a4-brand {
              flex-direction: row !important;
              text-align: left !important;
              flex: 1 1 0% !important;
            }
            #printable-slip-target .flip-print-a4-contact {
              display: flex !important;
              flex-direction: column !important;
              align-items: flex-end !important;
              width: auto !important;
              border-top: 0 !important;
              padding-top: 0 !important;
            }
          }
        `}</style>

        {/* Brand Navy Cohesive Floating Bar */}
        <div className="no-print sticky top-0 z-20 w-full max-w-2xl bg-[#0B1F3A] border border-[#C89214]/50 shadow-2xl rounded-2xl p-2 sm:px-4 sm:py-2 mb-3 text-white font-sans shrink-0 backdrop-blur-md">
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
                    onClick={() => handleFormatChange('a5')}
                    className={`px-2.5 py-1 rounded-md transition cursor-pointer ${
                      format === 'a5' ? 'bg-[#C89214] text-[#071529] font-bold shadow-xs' : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    A5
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
        <div id="flip-print-slip-wrapper" className={`w-full mx-auto overflow-x-hidden ${format === 'thermal' ? 'max-w-[310px]' : 'max-w-[580px]'}`}>
          <div 
            id="printable-slip-target" 
            className={`bg-white text-slate-900 border border-slate-400 shadow-2xl transition-all duration-200 relative mb-4 w-full max-w-full overflow-x-hidden ${
              isFlipping ? 'scale-95 opacity-50' : 'scale-100 opacity-100'
            } ${
              isUrdu ? 'urdu-font' : 'font-sans'
            } ${
              format === 'thermal' 
                ? 'max-w-[310px] mx-auto p-2.5 text-xs rounded-xl' 
                : format === 'a5'
                  ? 'max-w-[580px] mx-auto p-2.5 sm:p-3.5 text-xs sm:text-sm rounded-2xl'
                  : 'max-w-2xl mx-auto p-2 sm:p-5 text-xs sm:text-sm rounded-2xl'
            }`}
          >

          {/* ====================================================
              A5 / A4 PAGE FORMAT
             ==================================================== */}
          {format !== 'thermal' ? (
            <div className="flip-print-a5-stack space-y-1.5 text-black">
              
              {/* Header: Centered Boutique Stack on Mobile, Balanced Two-Column Letterhead on Desktop/Print */}
              <div dir="ltr" className="flip-print-a4-header border-b border-slate-400 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 pb-1.5 sm:pb-1 sm:gap-2">
                {/* Brand Block: Centered Logo + Title + Tagline on Mobile; Left-Aligned on Desktop */}
                <div className="flip-print-a4-brand flex flex-col sm:flex-row items-center gap-1.5 sm:gap-2 min-w-0 sm:flex-1 text-center sm:text-left">
                  {workshop.logoUrl ? (
                    <img src={workshop.logoUrl} alt={shopName} className="w-8 h-8 rounded-lg object-cover border border-[#C89214] shrink-0" />
                  ) : (
                    <img src="/habib-fabrics-icon.svg" alt={shopName} className="w-8 h-8 rounded-lg object-cover border border-[#C89214] shrink-0" />
                  )}
                  <div className="min-w-0 flex-1">
                    <h1 className="text-[13.5px] sm:text-[13px] sm:whitespace-nowrap print:whitespace-nowrap font-extrabold tracking-tight text-[#0B1F3A] leading-tight">
                      {shopName}
                    </h1>
                    <p className="text-[9px] sm:text-[8px] sm:whitespace-nowrap print:whitespace-nowrap uppercase tracking-[0.05em] text-[#B8860B] font-bold mt-0.5 font-sans leading-snug">
                      {shopTagline}
                    </p>
                  </div>
                </div>

                {/* Contact Block: Centered Phone Pill + Full Address Directly Below on Mobile; Right-Aligned on Desktop */}
                <div className="flip-print-a4-contact flex flex-col items-center sm:items-end justify-center gap-0.5 min-w-0 w-full sm:w-auto sm:max-w-[46%] print:max-w-[46%] shrink-0 pt-1.5 sm:pt-0 border-t border-slate-100 sm:border-t-0">
                  {displayShopPhone && (
                    <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-[#FDF9EE] border border-[#E5D39E]">
                      <Phone className="w-3 h-3 sm:w-2.5 sm:h-2.5 text-[#C89214] shrink-0" />
                      <span dir="ltr" className="font-mono font-bold text-[11.5px] sm:text-[10.5px] text-[#0B1F3A] tracking-wide whitespace-nowrap">
                        {displayShopPhone}
                      </span>
                    </div>
                  )}
                  {shopAddress && (
                    <p className="text-center sm:text-right text-[10.5px] sm:text-[8.5px] text-slate-800 font-medium leading-snug sm:leading-tight break-words min-w-0">
                      <MapPin className="inline-block w-2.5 h-2.5 text-[#B8860B] -mt-0.5 mr-0.5 align-middle" />
                      <span className={isUrdu ? 'urdu-font font-semibold' : ''}>
                        {shopAddress}
                      </span>
                    </p>
                  )}
                </div>
              </div>

              {/* Center Title Badge */}
              <div className="flip-print-title-wrap flex justify-center my-0.5 overflow-visible">
                <div className="flip-print-title-pill inline-flex items-center justify-center bg-[#0B1F3A] text-white rounded-lg shadow-xs text-center overflow-visible border border-[#C89214]/40 px-6 py-0.5 min-h-[24px]">
                  <h2 className={`${isUrdu ? 'text-[17px] sm:text-[19px]' : 'text-xs sm:text-sm'} font-bold tracking-wide leading-tight whitespace-nowrap overflow-visible`}>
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
                className={`flip-print-meta-grid border border-slate-400 rounded-xl grid grid-cols-1 sm:grid-cols-2 bg-white overflow-visible p-1.5 sm:p-2 gap-1 sm:gap-3 ${
                  isUrdu ? 'font-normal text-[18.5px] sm:text-[19.5px]' : 'font-semibold text-xs sm:text-[13px]'
                }`}
              >
                {/* Customer Meta */}
                <div className="flip-print-compact-list space-y-0.5 overflow-visible">
                  <div className="flip-print-meta-row flex items-center justify-between gap-2 border-b border-dotted border-slate-400 overflow-visible py-0.5 min-h-[24px]">
                    <span className={`text-black whitespace-nowrap shrink-0 leading-[1.38] ${isUrdu ? 'font-normal' : 'font-semibold'}`}>
                      {isUrdu ? 'کسٹمر کا نام :' : 'Customer Name :'}
                    </span>
                    <span className={`font-semibold text-black px-1 leading-tight flex items-center justify-end gap-1.5 flex-wrap ${isUrdu ? 'text-[16px] sm:text-[17px]' : 'text-[14px] sm:text-[15px] font-sans'}`}>
                      <span>{displayCustomerName}</span>
                      {familyRecipient && (
                        <span className={`text-slate-700 font-medium ${isUrdu ? 'text-[12.5px]' : 'text-[11px]'}`}>
                          ({familyRecipient})
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="flip-print-meta-row flex items-center justify-between gap-2 border-b border-dotted border-slate-400 overflow-visible py-0.5 min-h-[24px]">
                    <span className={`text-black whitespace-nowrap shrink-0 leading-[1.38] ${isUrdu ? 'font-normal' : 'font-semibold'}`}>
                      {isUrdu ? 'فون نمبر :' : 'Phone Number :'}
                    </span>
                    <span dir="ltr" className="font-mono font-bold text-black px-1 leading-tight text-[14px] sm:text-[15px]">{displayCustomerPhone}</span>
                  </div>
                  <div className="flip-print-meta-row flex items-center justify-between gap-2 border-b border-dotted border-slate-400 overflow-visible py-0.5 min-h-[24px]">
                    <span className={`text-black whitespace-nowrap shrink-0 leading-[1.38] ${isUrdu ? 'font-normal' : 'font-semibold'}`}>
                      {isUrdu ? 'کسٹمر آئی ڈی :' : 'Customer ID :'}
                    </span>
                    <span className="font-mono font-bold text-black px-1 leading-tight text-[14px] sm:text-[15px]">{customerIdFormatted}</span>
                  </div>
                </div>

                {/* Order Meta */}
                <div className="flip-print-compact-list space-y-0.5 overflow-visible">
                  <div className="flip-print-meta-row flex items-center justify-between gap-2 border-b border-dotted border-slate-400 overflow-visible py-0.5 min-h-[24px]">
                    <span className={`text-black whitespace-nowrap shrink-0 leading-[1.38] ${isUrdu ? 'font-normal' : 'font-semibold'}`}>
                      {isUrdu ? 'آرڈر نمبر :' : 'Order No :'}
                    </span>
                    <span className="font-mono font-bold text-black px-1 leading-tight text-[14px] sm:text-[15px]">{orderNoFormatted}</span>
                  </div>
                  <div className="flip-print-meta-row flex items-center justify-between gap-2 border-b border-dotted border-slate-400 overflow-visible py-0.5 min-h-[24px]">
                    <span className={`text-black whitespace-nowrap shrink-0 leading-[1.38] ${isUrdu ? 'font-normal' : 'font-semibold'}`}>
                      {isUrdu ? 'تاریخ بکنگ :' : 'Booking Date :'}
                    </span>
                    <span dir="auto" className={`text-black px-1 whitespace-nowrap leading-[1.38] ${isUrdu ? 'font-normal text-[18px] sm:text-[19px]' : 'font-semibold'}`}>{orderDateFormatted}</span>
                  </div>
                  <div className="flip-print-meta-row flex items-center justify-between gap-2 border-b border-dotted border-slate-400 overflow-visible py-0.5 min-h-[24px]">
                    <span className={`text-black whitespace-nowrap shrink-0 leading-[1.38] ${isUrdu ? 'font-normal' : 'font-semibold'}`}>
                      {isUrdu ? 'تاریخ واپسی :' : 'Return Date :'}
                    </span>
                    <span dir="auto" className={`text-black px-1 whitespace-nowrap leading-[1.38] ${isUrdu ? 'font-normal text-[18px] sm:text-[19px]' : 'font-semibold'}`}>{deliveryDateFormatted}</span>
                  </div>
                </div>
              </div>

              {/* --------------------------------------------------------
                  ORDER SLIP VIEW (Displays Exact Ordered Garments)
                 -------------------------------------------------------- */}
              {slipType === 'order' && (
                <div dir={isUrdu ? 'rtl' : 'ltr'} className="space-y-2.5">
                  {/* Items Table */}
                  <div className="border border-slate-400 rounded-xl overflow-hidden mt-1.5 w-full bg-white">
                    <table className="w-full text-center border-collapse table-fixed">
                      <thead>
                        <tr className={`bg-[#0B1F3A] text-white ${isUrdu ? 'text-[19px] sm:text-[20px] font-normal' : 'text-xs sm:text-sm font-bold'}`}>
                          <th className="py-1.5 sm:py-2 px-1 w-[10%] border-l border-[#17335A] align-middle leading-[1.3]">{isUrdu ? 'نمبر' : 'No.'}</th>
                          <th className="py-1.5 sm:py-2 px-2 sm:px-3 w-[42%] border-l border-[#17335A] align-middle leading-[1.3]">{isUrdu ? 'آئٹم / تفصیل' : 'Item / Description'}</th>
                          <th className="py-1.5 sm:py-2 px-1 w-[14%] border-l border-[#17335A] align-middle leading-[1.3]">{isUrdu ? 'تعداد' : 'Qty'}</th>
                          <th className="py-1.5 sm:py-2 px-1 w-[17%] border-l border-[#17335A] align-middle leading-[1.3]">{isUrdu ? 'قیمت' : 'Price'}</th>
                          <th className="py-1.5 sm:py-2 px-1 w-[17%] align-middle leading-[1.3]">{isUrdu ? 'کل رقم' : 'Total'}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-300">
                        {orderItems.map((item, idx) => {
                          const itemTotal = (item.qty || 1) * (item.unitPrice || 0);
                          const garmentLabel = getGarmentName(item.garment, isUrdu);
                          return (
                            <tr key={item.id || idx} className="h-10 sm:h-11">
                              <td className="py-1.5 px-1 font-mono font-bold text-black text-[15px] sm:text-[16px] border-l border-slate-300">{idx + 1}</td>
                              <td className="py-1.5 px-2 sm:px-3 border-l border-slate-300">
                                <div className="flex items-center justify-center gap-1.5">
                                  <p className={`text-black ${isUrdu ? 'font-normal text-[20px] sm:text-[21px] leading-[1.35]' : 'font-bold text-xs sm:text-sm leading-relaxed'}`}>{garmentLabel}</p>
                                  {getIconForGarment(item.garment)}
                                </div>
                              </td>
                              <td className="py-1.5 px-1 font-mono font-bold text-black text-[15px] sm:text-[16px] border-l border-slate-300">{item.qty || 1}</td>
                              <td className="py-1.5 px-1 font-mono font-bold text-black text-[15px] sm:text-[16px] border-l border-slate-300">{(item.unitPrice || 0).toLocaleString()}</td>
                              <td className="py-1.5 px-1 font-mono font-bold text-black text-[15px] sm:text-[16px]">{itemTotal.toLocaleString()}</td>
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
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 items-stretch">
                    {/* Left Side: Tagline Centered */}
                    <div className="flex flex-col items-center justify-center text-center py-2.5 px-3 bg-slate-50/90 rounded-xl border border-slate-400">
                      <p className={`text-black tracking-wide ${isUrdu ? 'font-normal text-[21px] sm:text-[23px] leading-[1.35]' : 'font-bold text-sm sm:text-base leading-relaxed'}`}>
                        {isUrdu ? 'آپ کا اعتماد ہمارا سرمایہ ہے۔' : 'Your Trust Is Our Greatest Asset.'}
                      </p>
                      <p className="font-sans text-[11px] sm:text-xs text-[#0B1F3A] mt-1 font-semibold">
                        {shopName} — {shopTagline}
                      </p>
                      <div className="w-20 h-[2px] bg-[#C89214] mt-1.5 rounded-full"></div>
                    </div>

                    {/* Right Side: Totals Box */}
                    <div className="border border-slate-400 rounded-xl overflow-hidden bg-white">
                      <div className="flex justify-between items-center px-3 py-1 border-b border-slate-300">
                        <span className={`text-black ${isUrdu ? 'font-normal text-[19px] sm:text-[20px] leading-[1.32]' : 'text-xs sm:text-sm font-bold'}`}>{isUrdu ? 'کل رقم :' : 'Total Amount :'}</span>
                        <span className="font-mono font-bold text-black text-[15px] sm:text-[16px]">{totalAmount.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center px-3 py-1 border-b border-slate-300">
                        <span className={`text-black ${isUrdu ? 'font-normal text-[19px] sm:text-[20px] leading-[1.32]' : 'text-xs sm:text-sm font-bold'}`}>{isUrdu ? 'رعایت :' : 'Discount :'}</span>
                        <span className="font-mono font-bold text-black text-[15px] sm:text-[16px]">{discountAmount > 0 ? discountAmount.toLocaleString() : '0'}</span>
                      </div>
                      <div className="flex justify-between items-center px-3 py-1 bg-[#FDF8EB] border-b border-slate-400">
                        <span className={`text-[#0B1F3A] ${isUrdu ? 'font-normal text-[20px] sm:text-[21px] leading-[1.32]' : 'text-xs sm:text-sm font-black'}`}>{isUrdu ? 'حتمی رقم :' : 'Net Total :'}</span>
                        <span className="font-mono font-bold text-[16px] sm:text-[17px] text-[#0B1F3A]">{netTotal.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center px-3 py-1 border-b border-slate-300">
                        <span className={`text-black ${isUrdu ? 'font-normal text-[19px] sm:text-[20px] leading-[1.32]' : 'text-xs sm:text-sm font-bold'}`}>{isUrdu ? 'ادا شدہ رقم :' : 'Paid Advance :'}</span>
                        <span className="font-mono font-bold text-black text-[15px] sm:text-[16px]">{paidAmount.toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between items-center px-3 py-1 bg-slate-50">
                        <span className={`text-black ${isUrdu ? 'font-normal text-[20px] sm:text-[21px] leading-[1.32]' : 'text-xs sm:text-sm font-black'}`}>{isUrdu ? 'باقی رقم :' : 'Balance Due :'}</span>
                        <span className="font-mono font-bold text-[16px] sm:text-[17px] text-black">{balanceAmount.toLocaleString()}</span>
                      </div>
                    </div>
                  </div>

                  {/* Online Tracking & Scannable QR Code (Order Slip Only) */}
                  <div className="border border-slate-400 rounded-xl p-2 sm:p-2.5 bg-slate-50/90 flex items-center justify-between gap-3 overflow-visible">
                    <div className="space-y-0.5 text-start flex-1 min-w-0">
                      <div className={`flex items-center gap-1.5 text-[#0B1F3A] ${isUrdu ? 'font-normal text-[19px] sm:text-[20px] leading-[1.3]' : 'font-bold text-xs sm:text-sm'}`}>
                        <span>📱 {isUrdu ? 'آن لائن آرڈر ٹریکنگ اور لائیو اپ ڈیٹس' : 'Online Order Tracking & Live Updates'}</span>
                      </div>
                      <p className={`text-black ${isUrdu ? 'font-normal text-[16px] sm:text-[17px] leading-[1.38]' : 'text-[11px] sm:text-xs leading-relaxed'}`}>
                        {isUrdu 
                          ? 'اپنے اسمارٹ فون کیمرے سے کیو آر کوڈ اسکین کریں اور کٹنگ، سلائی اور واپسی کی معلومات حاصل کریں۔' 
                          : 'Scan QR code with your smartphone camera to track live cutting, stitching, and ready status.'}
                      </p>
                      <p dir="ltr" className="text-[10px] sm:text-[11px] font-mono text-[#0B1F3A] font-semibold truncate text-start">
                        {trackingUrl}
                      </p>
                    </div>
                    <div className="bg-white p-1.5 rounded-xl border border-slate-400 shadow-2xs shrink-0 text-center">
                      <img 
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(trackingUrl)}`}
                        alt="Scan to Track Order"
                        className="w-16 h-16 sm:w-20 sm:h-20 object-contain mx-auto"
                        loading="eager"
                      />
                      <span className="text-[8px] font-sans font-extrabold uppercase text-slate-700 block mt-0.5">
                        SCAN TO TRACK
                      </span>
                    </div>
                  </div>
                </div>
              )}

              {/* --------------------------------------------------------
                  MEASUREMENT SLIP VIEW (Mobile Responsive Cards + Print/Desktop Table, Zero Duplicates)
                 -------------------------------------------------------- */}
              {slipType === 'measurement' && (
                <div dir={isUrdu ? 'rtl' : 'ltr'} className="flip-print-measurement-wrap space-y-2.5 mt-1.5 overflow-visible">

                  {orderItems.map((item, idx) => {
                    const tmpl = findMatchingTemplate(item.garment);
                    const vals = getValuesForGarmentItem(item.garment);
                    const sectionFieldKeys = new Set([
                      ...tmpl.sections.flatMap((s) => s.fields.map((f) => f.key)),
                      ...(tmpl.styleFields || []).map((f) => f.key),
                    ]);
                    const upperSpecs = getSlipUpperStyleSpecs(vals, isUrdu);
                    const styleBadges = getSlipStyleBadges(tmpl, vals, isUrdu);

                    // Avoid repeating fields already displayed directly inside tmpl.sections or tmpl.styleFields
                    const getSubNoteForField = (key: string): string => {
                      if (key === 'sleeveLength' && !sectionFieldKeys.has('cuff') && !sectionFieldKeys.has('cuffTip')) {
                        return upperSpecs.sleeveSub;
                      }
                      if ((key === 'neck' || key === 'collar' || key === 'collarBan') && !sectionFieldKeys.has('banType')) {
                        return upperSpecs.neckSub;
                      }
                      return '';
                    };

                    const getDisplayFields = (section: GarmentSectionDef) =>
                      section.fields.filter((f) => {
                        const v = formatSlipFieldValue(vals, f, isUrdu);
                        return Boolean(v && v.trim()) || Boolean(getSubNoteForField(f.key));
                      });

                    const visibleStyleFields = (tmpl.styleFields || []).filter((f) => {
                      const v = formatSlipFieldValue(vals, f, isUrdu);
                      return Boolean(v && v.trim());
                    });
                    const hasStyleSection = styleBadges.length > 0 || visibleStyleFields.length > 0;
                    const garmentNotes = getNotesForGarmentItem(item.garment)?.trim();

                    return (
                      <div key={item.id || idx} className="space-y-2.5">
                        {/* MOBILE VIEW (< md, hidden during print): Matches Final Print Order & Readable Large Typography */}
                        <div className="flip-print-mobile-only md:hidden print:hidden border border-slate-400 rounded-xl overflow-hidden w-full bg-white">
                          <div className="bg-[#0B1F3A] text-white px-3 py-1.5 flex items-center justify-start gap-2">
                            <span className={isUrdu ? 'font-normal text-[20px] leading-[1.35]' : 'font-bold text-sm'}>
                              {orderItems.length > 1 ? `${idx + 1}. ` : ''}
                              {getGarmentName(item.garment, isUrdu)} {isUrdu ? 'پیمائش' : 'Measurements'}
                            </span>
                          </div>

                          <div className="p-2.5 space-y-3">
                            {/* Section Order Same as Final Print: Qameez Top -> Shalwar Below */}
                            {(() => {
                              const nonEmptySections = tmpl.sections
                                .map((section, sIdx) => ({
                                  section,
                                  sIdx,
                                  visibleFields: getDisplayFields(section),
                                }))
                                .filter(
                                  (entry) =>
                                    entry.visibleFields.length > 0 ||
                                    (entry.sIdx === 0 && Boolean(upperSpecs.pattiValue) && !sectionFieldKeys.has('pattiStyle'))
                                );
                              if (nonEmptySections.length === 0) return null;
                              return nonEmptySections.map(({ section, sIdx, visibleFields }, renderIdx) => {
                                const sectionTitle = getSectionDisplayTitle(section, isUrdu);
                                return (
                                  <div
                                    key={`mob-${item.id || idx}-sec-${section.id}`}
                                    className={renderIdx > 0 ? 'pt-2.5 border-t-2 border-slate-400 space-y-1' : 'space-y-1'}
                                  >
                                    <div className="flex items-center justify-between pb-1 border-b border-slate-300">
                                      <span className={`text-[#0B1F3A] ${isUrdu ? 'font-normal text-[21px] leading-[1.35]' : 'font-bold text-sm'}`}>
                                        {sectionTitle}
                                      </span>
                                      <span className={`text-slate-600 ${isUrdu ? 'font-normal text-[17px]' : 'font-semibold text-xs'}`}>
                                        {slipUnitLabel}
                                      </span>
                                    </div>
                                    <div className="space-y-0.5">
                                      {visibleFields.map((f) => (
                                        <MeasurementRow
                                          key={`mob-${f.key}`}
                                          labelUrdu={f.urduScript}
                                          labelEng={f.label}
                                          value={formatSlipFieldValue(vals, f, isUrdu)}
                                          subNote={getSubNoteForField(f.key)}
                                        />
                                      ))}
                                      {sIdx === 0 && upperSpecs.pattiValue && !sectionFieldKeys.has('pattiStyle') && (
                                        <MeasurementRow
                                          key="mob-patti-row"
                                          labelUrdu="پٹی"
                                          labelEng="Patti"
                                          value={upperSpecs.pattiValue}
                                        />
                                      )}
                                    </div>
                                  </div>
                                );
                              });
                            })()}

                            {/* Design Section Below Measurements (Exact Final Print Order) */}
                            {hasStyleSection && (
                              <div className="pt-2.5 border-t-2 border-slate-400 space-y-1.5">
                                <div className="flex items-center justify-between pb-1 border-b border-slate-300">
                                  <span className={`text-[#0B1F3A] ${isUrdu ? 'font-normal text-[21px] leading-[1.35]' : 'font-bold text-sm'}`}>
                                    {isUrdu ? 'ڈیزائن' : 'Design'}
                                  </span>
                                </div>

                                {visibleStyleFields.length > 0 && (
                                  <div className="space-y-0.5">
                                    {visibleStyleFields.map((f) => {
                                      const segments = getInlineSegments(vals, f, isUrdu);
                                      return segments ? (
                                        <SegmentedSlipRow
                                          key={`mob-${f.key}`}
                                          labelUrdu={f.urduScript}
                                          labelEng={f.label}
                                          segments={segments}
                                        />
                                      ) : (
                                        <MeasurementRow
                                          key={`mob-${f.key}`}
                                          labelUrdu={f.urduScript}
                                          labelEng={f.label}
                                          value={formatSlipFieldValue(vals, f, isUrdu)}
                                          wideValue
                                        />
                                      );
                                    })}
                                  </div>
                                )}

                                {styleBadges.length > 0 && (
                                  <div className="flex flex-wrap gap-1.5 pt-1.5">
                                    {styleBadges.map((b) => (
                                      <span
                                        key={`mob-${b.key}`}
                                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-50 border border-slate-400 text-black ${
                                          isUrdu ? 'font-normal text-[18px] leading-[1.32]' : 'font-semibold text-xs'
                                        }`}
                                      >
                                        <Check className="w-3.5 h-3.5 text-[#B8860B] stroke-[2.5] shrink-0" />
                                        <span>{b.label}</span>
                                      </span>
                                    ))}
                                  </div>
                                )}
                              </div>
                            )}

                            {garmentNotes && (
                              <div className="mt-2 border-2 border-slate-600 rounded-lg p-2.5 bg-slate-50/80 text-start">
                                <div className={`text-[#0B1F3A] border-b border-slate-400 pb-0.5 mb-1.5 ${isUrdu ? 'font-normal text-[20px] leading-[1.3]' : 'font-bold text-xs'}`}>
                                  {isUrdu ? 'دیگر تفصیل' : 'Other Details'}
                                </div>
                                <p className={`text-black whitespace-pre-wrap break-words ${isUrdu ? 'urdu-font font-normal text-[19px] leading-[1.45]' : 'font-semibold text-sm'}`}>
                                  {garmentNotes}
                                </p>
                              </div>
                            )}
                          </div>
                        </div>

                        {/* DESKTOP & PRINT VIEW: 2-Column Slip (Right/First: Qameez on top + Shalwar below; Left/Second: Designs + Other Details) */}
                        <div className="flip-print-desktop-table hidden md:block print:block border border-slate-400 rounded-xl overflow-hidden w-full bg-white">
                          <div className="flip-print-garment-bar bg-[#0B1F3A] text-white px-3 py-0.5 flex items-center justify-start gap-2">
                            <span className={isUrdu ? 'font-normal text-[19px] sm:text-[20px] leading-[1.35]' : 'font-bold text-xs sm:text-sm'}>
                              {orderItems.length > 1 ? `${idx + 1}. ` : ''}
                              {getGarmentName(item.garment, isUrdu)} {isUrdu ? 'پیمائش' : 'Measurements'}
                            </span>
                          </div>

                          <div className="grid grid-cols-2 items-stretch text-xs sm:text-sm">
                            {/* Column 1 (Right in RTL / Left in LTR): Upper Garment on top, Lower Garment (Shalwar) below */}
                            <div className="flip-print-col p-2 sm:p-2.5 border-e border-slate-400 space-y-1.5 min-w-0">
                              {(() => {
                                const nonEmptySections = tmpl.sections
                                  .map((section, sIdx) => ({
                                    section,
                                    sIdx,
                                    visibleFields: getDisplayFields(section),
                                  }))
                                  .filter(
                                    (entry) =>
                                      entry.visibleFields.length > 0 ||
                                      (entry.sIdx === 0 && Boolean(upperSpecs.pattiValue) && !sectionFieldKeys.has('pattiStyle'))
                                  );
                                if (nonEmptySections.length === 0) {
                                  return <p className="text-xs text-slate-400 text-center py-4">—</p>;
                                }
                                return nonEmptySections.map(({ section, sIdx, visibleFields }, renderIdx) => {
                                  const sectionTitle = getSectionDisplayTitle(section, isUrdu);
                                  return (
                                    <div
                                      key={`${item.id || idx}-sec-${section.id}`}
                                      className={renderIdx > 0 ? 'flip-print-section-divider pt-2 border-t-2 border-slate-400 space-y-1' : 'space-y-1'}
                                    >
                                      <div className="flip-print-section-head flex items-center justify-between pb-0.5 border-b border-slate-300">
                                        <span className={`text-[#0B1F3A] ${isUrdu ? 'font-normal text-[20px] sm:text-[21px] leading-[1.3]' : 'font-bold text-xs sm:text-[13px]'}`}>
                                          {sectionTitle}
                                        </span>
                                      </div>
                                      <div className="flip-print-compact-list space-y-0.5">
                                        {visibleFields.map((f) => (
                                          <MeasurementRow
                                            key={f.key}
                                            labelUrdu={f.urduScript}
                                            labelEng={f.label}
                                            value={formatSlipFieldValue(vals, f, isUrdu)}
                                            subNote={getSubNoteForField(f.key)}
                                          />
                                        ))}
                                        {sIdx === 0 && upperSpecs.pattiValue && !sectionFieldKeys.has('pattiStyle') && (
                                          <MeasurementRow
                                            key="patti-row"
                                            labelUrdu="پٹی"
                                            labelEng="Patti"
                                            value={upperSpecs.pattiValue}
                                          />
                                        )}
                                      </div>
                                    </div>
                                  );
                                });
                              })()}
                            </div>

                            {/* Column 2 (Left in RTL / Right in LTR): Designs + Other Details */}
                            <div className="flip-print-col p-2 sm:p-2.5 flex flex-col justify-between gap-2 min-w-0">
                              <div className="flip-print-compact-list space-y-1.5">
                                <div className="flip-print-section-head flex items-center justify-between pb-0.5 border-b border-slate-300">
                                  <span className={`text-[#0B1F3A] ${isUrdu ? 'font-normal text-[20px] sm:text-[21px] leading-[1.3]' : 'font-bold text-xs sm:text-[13px]'}`}>
                                    {isUrdu ? 'ڈیزائن' : 'Design'}
                                  </span>
                                </div>

                                {visibleStyleFields.length > 0 && (
                                  <div className="flip-print-compact-list space-y-0.5">
                                    {visibleStyleFields.map((f) => {
                                      const segments = getInlineSegments(vals, f, isUrdu);
                                      return segments ? (
                                        <SegmentedSlipRow
                                          key={f.key}
                                          labelUrdu={f.urduScript}
                                          labelEng={f.label}
                                          segments={segments}
                                        />
                                      ) : (
                                        <MeasurementRow
                                          key={f.key}
                                          labelUrdu={f.urduScript}
                                          labelEng={f.label}
                                          value={formatSlipFieldValue(vals, f, isUrdu)}
                                          wideValue
                                        />
                                      );
                                    })}
                                  </div>
                                )}

                                {styleBadges.length > 0 && (
                                  <div className="flip-print-badges flex flex-wrap gap-1.5 pt-1">
                                    {styleBadges.map((b) => (
                                      <span
                                        key={b.key}
                                        className={`flip-print-badge inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-white border border-slate-400 text-black ${
                                          isUrdu ? 'font-normal text-[18px] sm:text-[19px] leading-[1.28]' : 'font-semibold text-xs'
                                        }`}
                                      >
                                        <Check className="w-3 h-3 text-[#B8860B] stroke-[2.5] shrink-0" />
                                        <span>{b.label}</span>
                                      </span>
                                    ))}
                                  </div>
                                )}

                                {!hasStyleSection && !garmentNotes && (
                                  <p className="text-xs text-slate-400 text-center py-4">—</p>
                                )}
                              </div>

                              {garmentNotes && (
                                <div className="flip-print-notes-box mt-1.5 flex-1 border-2 border-slate-600 rounded-lg p-2.5 bg-slate-50/70 text-start min-h-[95px] sm:min-h-[115px] flex flex-col">
                                  <div className={`text-[#0B1F3A] border-b border-slate-400 pb-0.5 mb-1.5 ${isUrdu ? 'font-normal text-[20px] sm:text-[21px] leading-[1.28]' : 'font-bold text-[13px]'}`}>
                                    {isUrdu ? 'دیگر تفصیل' : 'Other Details'}
                                  </div>
                                  <p className={`text-black whitespace-pre-wrap break-words ${isUrdu ? 'urdu-font font-normal text-[20px] sm:text-[21px] leading-[1.4]' : 'font-semibold text-sm'}`}>
                                    {garmentNotes}
                                  </p>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}

                  {/* Footer Tagline */}
                  <div className="flip-print-footer pt-0.5 text-center overflow-visible">
                    <div className="w-full flex items-center justify-center gap-2">
                      <div className="h-[1px] bg-slate-400 flex-1"></div>
                      <div className="text-center">
                        <p className={`${isUrdu ? 'text-[16px] sm:text-[17px] leading-[1.3]' : 'text-xs sm:text-sm'} font-bold text-black tracking-wide`}>
                          {isUrdu ? 'آپ کا اعتماد ہمارا سرمایہ ہے۔' : 'Your Trust Is Our Greatest Asset.'}
                        </p>
                      </div>
                      <div className="h-[1px] bg-slate-400 flex-1"></div>
                    </div>
                  </div>

                </div>
              )}

            </div>
          ) : (

            /* ====================================================
                THERMAL FORMAT (80mm Roll)
               ==================================================== */
            <div dir={isUrdu ? 'rtl' : 'ltr'} className={`flip-thermal-slip space-y-2 leading-tight text-slate-950 overflow-visible ${isUrdu ? 'urdu-font' : 'font-mono'}`}>
              
              {/* Header */}
              <div className="text-center pb-1.5 border-b-2 border-dashed border-[#0B1F3A] overflow-visible">
                <h1 className="text-sm font-extrabold tracking-tight uppercase font-sans text-[#0B1F3A]">
                  {shopName}
                </h1>
                <p className="text-[8.5px] text-[#A6770C] font-bold mt-0.5 leading-snug">{shopTagline}</p>
                {displayShopPhone && (
                  <div className="inline-flex items-center justify-center gap-1 mt-1 px-2 py-0.5 rounded bg-[#FDF9EE] border border-[#E5D39E]">
                    <Phone className="w-2.5 h-2.5 text-[#C89214] shrink-0" />
                    <span dir="ltr" className="text-[11px] font-mono font-extrabold text-[#0B1F3A] tracking-wide">
                      {displayShopPhone}
                    </span>
                  </div>
                )}
                {shopAddress && (
                  <p className="text-[8.5px] text-slate-600 mt-0.5 leading-relaxed">{shopAddress}</p>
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
              <div className={`border-b border-dashed border-slate-900 pb-1.5 space-y-0.5 overflow-visible ${isUrdu ? 'text-[14.5px]' : 'text-[11px]'}`}>
                <div className="flex justify-between font-bold py-0.5 min-h-[20px] items-center">
                  <span className="whitespace-nowrap leading-relaxed">{isUrdu ? 'آرڈر نمبر :' : 'Order No :'}</span>
                  <span className="font-mono">{orderNoFormatted}</span>
                </div>
                <div className="flex justify-between py-0.5 min-h-[20px] items-center">
                  <span className="whitespace-nowrap leading-relaxed">{isUrdu ? 'کسٹمر کا نام :' : 'Customer :'}</span>
                  <span className="font-bold flex items-center gap-1 flex-wrap justify-end">
                    <span>{displayCustomerName}</span>
                    {familyRecipient && (
                      <span className="text-slate-600 font-normal text-[9.5px]">
                        ({familyRecipient})
                      </span>
                    )}
                  </span>
                </div>
                <div className="flex justify-between py-0.5 min-h-[20px] items-center">
                  <span className="whitespace-nowrap leading-relaxed">{isUrdu ? 'فون نمبر :' : 'Phone :'}</span>
                  <span dir="ltr" className="font-mono font-bold">{displayCustomerPhone}</span>
                </div>
                <div className="flex justify-between py-0.5 min-h-[20px] items-center">
                  <span className="whitespace-nowrap leading-relaxed">{isUrdu ? 'کسٹمر آئی ڈی :' : 'Customer ID :'}</span>
                  <span className="font-mono">{customerIdFormatted}</span>
                </div>
                <div className="flex justify-between py-0.5 min-h-[20px] items-center">
                  <span className="whitespace-nowrap leading-relaxed">{isUrdu ? 'تاریخ بکنگ :' : 'Booking Date :'}</span>
                  <span className="leading-relaxed">{orderDateFormatted}</span>
                </div>
                <div className="flex justify-between font-bold text-[#0B1F3A] py-0.5 min-h-[20px] items-center">
                  <span className="whitespace-nowrap leading-relaxed">{isUrdu ? 'تاریخ واپسی :' : 'Return Date :'}</span>
                  <span className="leading-relaxed">{deliveryDateFormatted}</span>
                </div>
              </div>

              {/* Order Slip Details (Thermal) */}
              {slipType === 'order' && (
                <div className={`border-b border-dashed border-slate-900 pb-1.5 space-y-1 overflow-visible ${isUrdu ? 'text-[14.5px]' : 'text-xs'}`}>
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
                    const sectionFieldKeys = new Set([
                      ...tmpl.sections.flatMap((s) => s.fields.map((f) => f.key)),
                      ...(tmpl.styleFields || []).map((f) => f.key),
                    ]);
                    const upperSpecs = getSlipUpperStyleSpecs(vals, isUrdu);
                    const styleBadges = getSlipStyleBadges(tmpl, vals, isUrdu);
                    const visibleStyleFields = (tmpl.styleFields || []).filter((f) => {
                      const v = formatSlipFieldValue(vals, f, isUrdu);
                      return Boolean(v && v.trim());
                    });
                    const hasStyleSection = styleBadges.length > 0 || visibleStyleFields.length > 0;
                    const garmentNotes = getNotesForGarmentItem(item.garment)?.trim();

                    const getThermalSubNote = (key: string): string => {
                      if (key === 'sleeveLength' && !sectionFieldKeys.has('cuff') && !sectionFieldKeys.has('cuffTip')) {
                        return upperSpecs.sleeveSub;
                      }
                      if ((key === 'neck' || key === 'collar' || key === 'collarBan') && !sectionFieldKeys.has('banType')) {
                        return upperSpecs.neckSub;
                      }
                      return '';
                    };

                    return (
                      <div key={item.id || idx} className="space-y-1.5 overflow-visible">
                        {tmpl.sections.map((section, sIdx) => {
                          const visibleFields = section.fields.filter((f) => {
                            const v = formatSlipFieldValue(vals, f, isUrdu);
                            return Boolean(v && v.trim()) || Boolean(getThermalSubNote(f.key));
                          });
                          if (visibleFields.length === 0 && !(sIdx === 0 && upperSpecs.pattiValue && !sectionFieldKeys.has('pattiStyle'))) {
                            return null;
                          }
                          const sectionTitle = getSectionDisplayTitle(section, isUrdu);
                          return (
                            <div key={section.id} className="space-y-0.5 overflow-visible">
                              <div className="font-bold text-center bg-[#0B1F3A] text-white py-1 px-1.5 rounded text-[12px] min-h-[24px] flex items-center justify-center overflow-visible">
                                <span className={isUrdu ? 'text-[15px] font-normal leading-[1.3]' : 'leading-tight'}>
                                  {sectionTitle} ({slipUnitLabel})
                                </span>
                              </div>
                              <div className="divide-y divide-dotted divide-slate-300 overflow-visible">
                                {visibleFields.map((f) => {
                                  const fVal = formatSlipFieldValue(vals, f, isUrdu) || '—';
                                  const fSub = getThermalSubNote(f.key);
                                  const fLabel = isUrdu ? f.urduScript : f.label;
                                  const isNum = /^[A-Za-z0-9.\s/+×–—-]+$/.test(fVal);
                                  return (
                                    <div key={f.key} className="py-0.5 px-0.5">
                                      <div className="flex items-center justify-between gap-2">
                                        <span className={`text-black shrink-0 ${isUrdu ? 'font-normal text-[15.5px] leading-[1.32]' : 'font-semibold text-[11.5px]'}`}>
                                          {fLabel} :
                                        </span>
                                        <span dir="auto" className={`text-end text-black break-words ${isNum ? 'font-mono font-bold text-[13px]' : isUrdu ? 'font-normal text-[15px] leading-[1.3]' : 'font-bold text-[11.5px]'}`}>
                                          {fVal}
                                        </span>
                                      </div>
                                      {fSub && (
                                        <p className="text-[11px] font-semibold text-[#0B1F3A] text-end">{fSub}</p>
                                      )}
                                    </div>
                                  );
                                })}
                                {sIdx === 0 && upperSpecs.pattiValue && !sectionFieldKeys.has('pattiStyle') && (
                                  <div className="py-0.5 px-0.5 flex items-center justify-between gap-2">
                                    <span className={`text-black shrink-0 ${isUrdu ? 'font-normal text-[15.5px] leading-[1.32]' : 'font-semibold text-[11.5px]'}`}>
                                      {isUrdu ? 'پٹی' : 'Patti'} :
                                    </span>
                                    <span dir="auto" className="text-end font-semibold text-black text-[12px]">
                                      {upperSpecs.pattiValue}
                                    </span>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}

                        {hasStyleSection && (
                          <div className="pt-1 border-t border-dashed border-slate-400 space-y-1">
                            <span className={`font-bold text-[#0B1F3A] block ${isUrdu ? 'text-[15.5px] font-normal' : 'text-[11px]'}`}>
                              {isUrdu ? 'ڈیزائن :' : 'Design:'}
                            </span>
                            {visibleStyleFields.length > 0 && (
                              <div className="divide-y divide-dotted divide-slate-300 overflow-visible">
                                {visibleStyleFields.map((f) => {
                                  const segments = getInlineSegments(vals, f, isUrdu);
                                  const fVal = formatSlipFieldValue(vals, f, isUrdu) || '—';
                                  const fLabel = isUrdu ? f.urduScript : f.label;
                                  const isNum = /^[A-Za-z0-9.\s/+×–—-]+$/.test(fVal);
                                  return (
                                    <div key={f.key} className="py-0.5 px-0.5 flex items-center justify-between gap-2">
                                      <span className={`text-black shrink-0 ${isUrdu ? 'font-normal text-[15.5px] leading-[1.32]' : 'font-semibold text-[11.5px]'}`}>
                                        {fLabel} :
                                      </span>
                                      {segments ? (
                                        <span className="flex items-center justify-end flex-wrap gap-x-1.5 text-end">
                                          {segments.map((seg, sI) => (
                                            <React.Fragment key={`${seg.prefix || ''}-${seg.text}-${sI}`}>
                                              {sI > 0 && <span className="text-slate-400">|</span>}
                                              <span className="inline-flex items-baseline gap-0.5">
                                                {seg.prefix && <span className={isUrdu ? 'text-[13.5px] text-slate-700' : 'text-[10.5px] text-slate-700'}>{seg.prefix}</span>}
                                                <span className={seg.mono ? 'font-mono font-bold text-[12.5px] text-black' : isUrdu ? 'text-[15px] text-black' : 'font-bold text-[11.5px] text-black'}>
                                                  {seg.text}
                                                </span>
                                              </span>
                                            </React.Fragment>
                                          ))}
                                        </span>
                                      ) : (
                                        <span dir="auto" className={`text-end text-black break-words ${isNum ? 'font-mono font-bold text-[13px]' : isUrdu ? 'font-normal text-[15px] leading-[1.3]' : 'font-bold text-[11.5px]'}`}>
                                          {fVal}
                                        </span>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                            {styleBadges.length > 0 && (
                              <div className="flex flex-wrap gap-1 pt-0.5">
                                {styleBadges.map((b) => (
                                  <span
                                    key={b.key}
                                    className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-white border border-slate-400 text-black ${isUrdu ? 'text-[14px] font-normal leading-[1.25]' : 'text-[10.5px] font-bold'}`}
                                  >
                                    ✓ {b.label}
                                  </span>
                                ))}
                              </div>
                            )}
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
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : modalContent;
};
