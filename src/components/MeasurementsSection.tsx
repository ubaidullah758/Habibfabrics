import React, { useState, useEffect } from 'react';
import {
  Edit3,
  Trash2,
  CheckCircle2,
  RotateCcw,
  Scissors,
  User,
  History,
  Printer,
  X,
  Check,
  Loader2,
  Plus,
} from 'lucide-react';
import { Customer, CustomerMeasurementRecord, MeasurementUnit, WorkshopProfile } from '../types';
import {
  BAN_COLLAR_OPTIONS,
  BUTTON_STYLE_OPTIONS,
  CUFF_FIT_OPTIONS,
  CUFF_TIP_OPTIONS,
  GARMENT_TEMPLATES,
  MeasurementFieldDef,
  PATTI_STYLE_OPTIONS,
  SADA_AASTEEN_OPTIONS,
  SILAI_STYLE_OPTIONS,
  STUD_CHECKBOX_OPTIONS,
  StyleCheckboxDef,
} from '../data/garmentTemplates';
import { FlipPrintSlipModal } from './FlipPrintSlipModal';
import { DEFAULT_WORKSHOP } from '../data/workshopProfile';
import { useLanguage } from '../context/LanguageContext';

interface MeasurementsSectionProps {
  customer: Customer;
  workshop?: WorkshopProfile;
  onSaveMeasurement: (
    customerId: string,
    garmentType: string,
    unit: MeasurementUnit,
    values: Record<string, string>,
    notes: string,
    updatedBy: string,
    profileName?: string,
    personRelation?: string,
    personName?: string
  ) => Promise<any> | void;
  onDeleteMeasurement: (customerId: string, measurementId: string) => void;
  onQuickOrder?: (customer: Customer) => void;
  canPrintSlip?: boolean;
}

const FAMILY_RELATIONS_LIST = [
  { id: 'Son', en: 'Son', ur: 'بیٹا', roman: 'Beta' },
  { id: 'Brother', en: 'Brother', ur: 'بھائی', roman: 'Bhai' },
  { id: 'Father', en: 'Father', ur: 'والد', roman: 'Walid' },
  { id: 'Other', en: 'Other', ur: 'دیگر', roman: 'Deegar' },
];

const isValidBanOption = (val?: string) =>
  Boolean(val && BAN_COLLAR_OPTIONS.some((opt) => opt.value === val));

const VALID_SELECT_OPTIONS_BY_KEY: Record<string, { value: string }[]> = {
  sadaAasteen: SADA_AASTEEN_OPTIONS,
  banType: BAN_COLLAR_OPTIONS,
  silaiStyle: SILAI_STYLE_OPTIONS,
  buttonCount: BUTTON_STYLE_OPTIONS,
  cuffTip: CUFF_TIP_OPTIONS,
  cuffFit: CUFF_FIT_OPTIONS,
  pattiStyle: PATTI_STYLE_OPTIONS,
};

function normalizeLoadedValues(rawValues?: Record<string, string>): Record<string, string> {
  const loaded = { ...(rawValues || {}) };
  if (!loaded.banType && isValidBanOption(loaded.collarStyle)) {
    loaded.banType = loaded.collarStyle;
  }
  for (const [fieldKey, validOpts] of Object.entries(VALID_SELECT_OPTIONS_BY_KEY)) {
    const cur = loaded[fieldKey];
    if (cur && !validOpts.some((opt) => opt.value === cur)) {
      loaded[fieldKey] = '';
    }
  }
  if (loaded.collarStyle && !isValidBanOption(loaded.collarStyle)) {
    loaded.collarStyle = '';
  }
  if (!loaded.banType && loaded.neckType === 'collar') {
    loaded.neckType = '';
  }
  if (!loaded.cuffTip && loaded.cuffStyle) {
    const mappedCuff = loaded.cuffStyle === 'Choras Cuff' ? 'Cuff Choras' : loaded.cuffStyle;
    if (CUFF_TIP_OPTIONS.some((opt) => opt.value === mappedCuff)) {
      loaded.cuffTip = mappedCuff;
    }
  }
  if (!loaded.pattiReady && loaded.pattiTayyar) {
    loaded.pattiReady = loaded.pattiTayyar;
  }
  const legacyPockets = (loaded.pockets || '').split(',').map((s) => s.trim()).filter(Boolean);
  if (!loaded.chkFrontPocket && legacyPockets.includes('Front Pocket')) loaded.chkFrontPocket = 'Y';
  if (!loaded.chkShalwarPocket && legacyPockets.includes('Shalwar Pocket')) loaded.chkShalwarPocket = 'Y';
  if (!loaded.chkSidePocket1 && !loaded.chkSidePocket2 && legacyPockets.includes('Side Pocket')) {
    if (loaded.sidePocketCount === '2') loaded.chkSidePocket2 = 'Y';
    else loaded.chkSidePocket1 = 'Y';
  }
  if (!loaded.chkRoundDaman && loaded.damanStyle === 'Gol Daman') loaded.chkRoundDaman = 'Y';
  if (!loaded.chkStraightDaman && loaded.damanStyle === 'Choras Daman') loaded.chkStraightDaman = 'Y';
  return loaded;
}

export const MeasurementsSection: React.FC<MeasurementsSectionProps> = ({
  customer,
  workshop = DEFAULT_WORKSHOP,
  onSaveMeasurement,
  onDeleteMeasurement,
  onQuickOrder,
  canPrintSlip = true,
}) => {
  const { isUrdu, isRoman, isRTL, tr, t } = useLanguage();
  const [activeProfile, setActiveProfile] = useState<string>('Self');
  const [showAddFamilyModal, setShowAddFamilyModal] = useState(false);
  const [newFamilyRelation, setNewFamilyRelation] = useState('Son');
  const [newFamilyName, setNewFamilyName] = useState('');

  const [selectedGarmentId, setSelectedGarmentId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem('habib_fabrics_last_selected_garment_id');
      if (saved && GARMENT_TEMPLATES.some((tm) => tm.id === saved)) {
        return saved;
      }
    } catch {}
    return 'shalwar-kameez';
  });
  const [selectedUnit, setSelectedUnit] = useState<MeasurementUnit>('Inches');
  const [updatedByName, setUpdatedByName] = useState(workshop.ownerName || 'Shahid Khan');
  const [measurementNotes, setMeasurementNotes] = useState('');
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [isEditMode, setIsEditMode] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isSlipModalOpen, setIsSlipModalOpen] = useState(false);

  const normalizeProfileStr = (str?: string): string =>
    (str || '').toLowerCase().replace(/[^a-z0-9]/g, '');

  const isSameFamilyProfile = (
    a: { key?: string; label?: string; relation?: string; name?: string },
    b: { key?: string; label?: string; relation?: string; name?: string }
  ): boolean => {
    if (!a || !b) return false;
    const keyA = normalizeProfileStr(a.key);
    const keyB = normalizeProfileStr(b.key);
    if (keyA && keyB && keyA === keyB) return true;
    const relA = normalizeProfileStr(a.relation);
    const relB = normalizeProfileStr(b.relation);
    const nameA = normalizeProfileStr(a.name || a.key);
    const nameB = normalizeProfileStr(b.name || b.key);
    if (relA && relB && nameA && nameB && relA === relB && nameA === nameB) return true;
    return false;
  };

  const translateRelation = (rel?: string): string => {
    const found = FAMILY_RELATIONS_LIST.find((r) => r.id.toLowerCase() === (rel || '').toLowerCase());
    if (!found) return rel || tr('Family', 'فیملی', 'Family');
    return isUrdu ? found.ur : isRoman ? found.roman : found.en;
  };

  const formatCleanLabel = (relation?: string, name?: string, fallbackKey?: string): string => {
    const rel = translateRelation(relation);
    let nm = (name || fallbackKey || '').trim();
    if (relation && nm.toLowerCase().startsWith(relation.toLowerCase())) {
      const stripped = nm.slice(relation.length).replace(/^[:\s\-()]+/, '').replace(/[)]+$/, '').trim();
      if (stripped) nm = stripped;
    }
    return nm ? `${rel}: ${nm}` : rel;
  };

  const allFamilyProfiles = React.useMemo(() => {
    const list: { key: string; label: string; relation?: string; name?: string }[] = [];
    (customer.familyMembers || []).forEach((f) => {
      const rawName = (f.name || '').trim();
      const rawRel = (f.relation || 'Family').trim();
      const key = rawName ? `${rawRel} (${rawName})` : rawRel;
      const itemObj = { key, label: formatCleanLabel(rawRel, rawName, key), relation: rawRel, name: rawName };
      if (!list.some((ex) => isSameFamilyProfile(ex, itemObj))) list.push(itemObj);
    });
    (customer.measurements || []).forEach((m) => {
      if (m.profileName && m.profileName.toLowerCase() !== 'self') {
        const rawKey = m.profileName.trim();
        const rawRel = m.personRelation || 'Family';
        const rawName = m.personName || rawKey;
        const itemObj = { key: rawKey, label: formatCleanLabel(rawRel, rawName, rawKey), relation: rawRel, name: rawName };
        if (!list.some((ex) => isSameFamilyProfile(ex, itemObj))) list.push(itemObj);
      }
    });
    return list;
  }, [customer.familyMembers, customer.measurements, isUrdu, isRoman]);

  const currentProfileInfo = allFamilyProfiles.find(
    (p) => p.key.toLowerCase() === activeProfile.toLowerCase() || isSameFamilyProfile(p, { key: activeProfile })
  );

  const selectedTemplate = GARMENT_TEMPLATES.find((tm) => tm.id === selectedGarmentId) || GARMENT_TEMPLATES[0];

  const activeRecord = customer.measurements?.find((m) => {
    if (!selectedTemplate) return false;
    if (String(m?.garmentType || '').toLowerCase() !== selectedTemplate.name.toLowerCase()) return false;
    const mProfile = (m?.profileName || 'Self').trim();
    if (activeProfile.toLowerCase() === 'self') return mProfile.toLowerCase() === 'self';
    return isSameFamilyProfile(
      { key: mProfile, relation: m.personRelation, name: m.personName },
      { key: activeProfile, relation: currentProfileInfo?.relation, name: currentProfileInfo?.name }
    );
  });

  const lastKeyRef = React.useRef<string>('');
  const currentKey = `${customer.id}::${activeProfile}::${selectedGarmentId}::${activeRecord?.id || 'none'}::${activeRecord?.updatedAt || 'none'}`;

  useEffect(() => {
    if (lastKeyRef.current !== currentKey) {
      lastKeyRef.current = currentKey;
      if (activeRecord) {
        setFormValues(normalizeLoadedValues(activeRecord.values));
        setSelectedUnit(activeRecord.unit || 'Inches');
        setMeasurementNotes(activeRecord.notes || '');
        setUpdatedByName(activeRecord.updatedBy || workshop.ownerName || 'Shahid Khan');
        setIsEditMode(false);
      } else {
        setFormValues({});
        setMeasurementNotes('');
        setIsEditMode(true);
      }
    }
  }, [customer.id, activeProfile, selectedGarmentId, activeRecord?.id, activeRecord?.updatedAt, currentKey, workshop.ownerName]);

  if (!selectedTemplate) return null;

  const enterEdit = () => {
    if (!isEditMode && Boolean(activeRecord)) setIsEditMode(true);
  };

  const handleFieldChange = (key: string, val: string) => {
    enterEdit();
    setFormValues((prev) => {
      const next: Record<string, string> = { ...prev, [key]: val };
      if (key === 'banType') {
        const lower = val.toLowerCase();
        next.neckType = lower.includes('collar') || val.includes('کالر') ? 'collar' : val ? 'ban' : '';
        next.collarStyle = val;
        if (val !== 'Collar') {
          next.collarNokSize = '';
        }
      }
      if (key === 'silaiStyle' && val !== 'Other') {
        next.silaiCustom = '';
      }
      if (key === 'buttonCount' && val !== 'Other') {
        next.buttonCustom = '';
      }
      if (key === 'pattiStyle' && val !== 'Other') {
        next.pattiCustom = '';
      }
      return next;
    });
  };

  const syncLegacyPockets = (next: Record<string, string>) => {
    const list: string[] = [];
    if (next.chkFrontPocket === 'Y') list.push('Front Pocket');
    if (next.chkSidePocket1 === 'Y' || next.chkSidePocket2 === 'Y') list.push('Side Pocket');
    if (next.chkShalwarPocket === 'Y') list.push('Shalwar Pocket');
    next.pockets = list.join(', ');
    next.sidePocketCount = next.chkSidePocket2 === 'Y' ? '2' : next.chkSidePocket1 === 'Y' ? '1' : '';
  };

  const toggleStyleCheckbox = (chkKey: string) => {
    enterEdit();
    setFormValues((prev) => {
      const turningOn = prev[chkKey] !== 'Y';
      const next: Record<string, string> = { ...prev, [chkKey]: turningOn ? 'Y' : '' };

      if (chkKey === 'chkSidePocket1' && turningOn) next.chkSidePocket2 = '';
      if (chkKey === 'chkSidePocket2' && turningOn) next.chkSidePocket1 = '';
      if (
        chkKey === 'chkFrontPocket' ||
        chkKey === 'chkSidePocket1' ||
        chkKey === 'chkSidePocket2' ||
        chkKey === 'chkShalwarPocket'
      ) {
        syncLegacyPockets(next);
      }
      if (chkKey === 'chkStraightDaman') {
        if (turningOn) next.chkRoundDaman = '';
        next.damanStyle = turningOn ? 'Choras Daman' : prev.chkRoundDaman === 'Y' ? 'Gol Daman' : '';
      }
      if (chkKey === 'chkRoundDaman') {
        if (turningOn) next.chkStraightDaman = '';
        next.damanStyle = turningOn ? 'Gol Daman' : prev.chkStraightDaman === 'Y' ? 'Choras Daman' : '';
      }
      return next;
    });
  };

  const handleSave = async (e?: React.SyntheticEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (isSaving) return;
    try {
      setIsSaving(true);
      const isSelf = activeProfile.toLowerCase() === 'self';
      await onSaveMeasurement(
        customer.id,
        selectedTemplate.name,
        selectedUnit,
        formValues,
        measurementNotes,
        updatedByName.trim() || workshop.ownerName || 'Shahid Khan',
        activeProfile,
        isSelf ? undefined : currentProfileInfo?.relation || newFamilyRelation,
        isSelf ? undefined : currentProfileInfo?.name || activeProfile
      );
      setIsEditMode(false);
    } catch (err) {
      console.error('Save measurement error:', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleApplyHistory = (historyRecord: CustomerMeasurementRecord) => {
    setFormValues(normalizeLoadedValues(historyRecord.values));
    setSelectedUnit(historyRecord.unit);
    setMeasurementNotes(historyRecord.notes || '');
    setIsEditMode(true);
  };

  const handleCreateFamilyProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFamilyName.trim()) return;
    setActiveProfile(`${newFamilyRelation} (${newFamilyName.trim()})`);
    setIsEditMode(true);
    setShowAddFamilyModal(false);
    setNewFamilyName('');
  };

  const garmentHistory =
    customer.measurementHistory?.filter((h) => {
      if (String(h?.garmentType || '').toLowerCase() !== selectedTemplate.name.toLowerCase()) return false;
      const hProfile = (h?.profileName || 'Self').trim();
      if (activeProfile.toLowerCase() === 'self') return hProfile.toLowerCase() === 'self';
      return isSameFamilyProfile(
        { key: hProfile, relation: h.personRelation, name: h.personName },
        { key: activeProfile, relation: currentProfileInfo?.relation, name: currentProfileInfo?.name }
      );
    }) || [];

  const styleCheckboxes = selectedTemplate.styleCheckboxes || [];
  const innerCheckboxes = styleCheckboxes.filter((c) => c.columnGroup === 'inner');
  const outerCheckboxes = styleCheckboxes.filter((c) => c.columnGroup !== 'inner');
  const hasCheckboxGroups = innerCheckboxes.length > 0 && outerCheckboxes.length > 0;
  const hasTwoSections = selectedTemplate.sections.length >= 2;

  const renderFieldRow = (field: MeasurementFieldDef) => {
    const fieldLabel = isUrdu ? field.urduScript : isRoman ? (field.roman || field.label) : field.label;

    if (field.fieldType === 'gala-inline') {
      const banVal = formValues.banType || '';
      const isInOptions = Boolean(field.selectOptions?.some((o) => o.value === banVal));
      const cleanBanVal = isInOptions ? banVal : '';
      const nokSizeVal = formValues.collarNokSize || '';
      const isCollar = cleanBanVal === 'Collar';
      return (
        <div key={field.key} className="flex items-center justify-between gap-1.5 min-w-0">
          <label
            htmlFor="meas-banType"
            className="text-[15px] sm:text-base font-bold text-[#0B1F3A] leading-snug shrink-0"
          >
            {fieldLabel}
          </label>
          {isCollar ? (
            <div className="flex items-center gap-1 flex-1 min-w-0 justify-end">
              <select
                id="meas-banType"
                value={cleanBanVal}
                onChange={(e) => handleFieldChange('banType', e.target.value)}
                className="min-w-0 flex-1 max-w-[105px] px-1.5 py-1.5 rounded-lg text-sm sm:text-[15px] font-bold text-slate-900 bg-slate-50 focus:bg-white border border-slate-300 focus:border-[#0B1F3A] outline-hidden cursor-pointer"
              >
                <option value="">{tr('Select...', 'منتخب کریں...', 'Muntakhib karein...')}</option>
                {field.selectOptions?.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {isUrdu ? opt.urdu : isRoman ? (opt.roman || opt.label) : opt.label}
                  </option>
                ))}
              </select>
              <span className="text-xs sm:text-sm font-bold text-[#0B1F3A] shrink-0 whitespace-nowrap">
                {tr('Nok Size', 'نوک سائز', 'Nok Size')}
              </span>
              <input
                id="meas-collarNokSize"
                type="text"
                dir="auto"
                value={nokSizeVal}
                onChange={(e) => handleFieldChange('collarNokSize', e.target.value)}
                placeholder={tr('Size', 'سائز', 'Size')}
                className="w-14 sm:w-16 shrink-0 px-1.5 py-1.5 rounded-lg font-mono text-sm sm:text-[15px] font-bold text-slate-900 bg-slate-50 focus:bg-white border border-slate-300 focus:border-[#0B1F3A] outline-hidden text-center"
              />
            </div>
          ) : (
            <select
              id="meas-banType"
              value={cleanBanVal}
              onChange={(e) => handleFieldChange('banType', e.target.value)}
              className="w-36 sm:w-44 shrink-0 px-2.5 py-1.5 rounded-lg text-sm sm:text-[15px] font-bold text-slate-900 bg-slate-50 focus:bg-white border border-slate-300 focus:border-[#0B1F3A] outline-hidden cursor-pointer"
            >
              <option value="">{tr('Select...', 'منتخب کریں...', 'Muntakhib karein...')}</option>
              {field.selectOptions?.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {isUrdu ? opt.urdu : isRoman ? (opt.roman || opt.label) : opt.label}
                </option>
              ))}
            </select>
          )}
        </div>
      );
    }

    if (field.fieldType === 'stud-inline') {
      return (
        <div key={field.key} className="flex items-center justify-between gap-1 min-w-0 py-0.5">
          <span className="text-[14px] sm:text-[15px] font-bold text-[#0B1F3A] leading-snug shrink-0">
            {fieldLabel}
          </span>
          <div className="flex flex-nowrap items-center justify-end gap-0.5 sm:gap-1 flex-1 min-w-0">
            {STUD_CHECKBOX_OPTIONS.map((opt) => {
              const checked = formValues[opt.key] === 'Y';
              const optLabel = isUrdu ? opt.urdu : isRoman ? opt.roman : opt.label;
              return (
                <button
                  key={opt.key}
                  id={`style-chk-${opt.key}`}
                  type="button"
                  onClick={() => toggleStyleCheckbox(opt.key)}
                  className={`px-1 sm:px-1.5 py-1 rounded-lg text-[10.5px] sm:text-[11.5px] font-bold flex items-center justify-center gap-0.5 sm:gap-1 cursor-pointer transition border whitespace-nowrap ${
                    checked
                      ? 'bg-white text-[#0B1F3A] border-[#C89214] shadow-2xs ring-1 ring-[#C89214]/40'
                      : 'bg-slate-50 text-slate-800 border-slate-300 hover:bg-white'
                  }`}
                >
                  <span className="leading-snug whitespace-nowrap">{optLabel}</span>
                  <span
                    className={`w-3 h-3 rounded flex items-center justify-center shrink-0 border ${
                      checked ? 'bg-[#E4B334] border-[#C89214] text-[#071529]' : 'bg-white border-slate-400 text-transparent'
                    }`}
                  >
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      );
    }

    if (field.fieldType === 'button-inline') {
      const btnVal = formValues.buttonCount || '';
      const isInOptions = Boolean(field.selectOptions?.some((o) => o.value === btnVal));
      const cleanBtnVal = isInOptions ? btnVal : '';
      const btnQtyVal = formValues.buttonQty || '';
      const btnCustomVal = formValues.buttonCustom || '';
      return (
        <div key={field.key} className="space-y-1.5">
          <div className="flex items-center justify-between gap-1.5 min-w-0">
            <label
              htmlFor="meas-buttonCount"
              className="text-[15px] sm:text-base font-bold text-[#0B1F3A] leading-snug shrink-0"
            >
              {fieldLabel}
            </label>
            <div className="flex items-center gap-1.5 flex-1 min-w-0 justify-end">
              <select
                id="meas-buttonCount"
                value={cleanBtnVal}
                onChange={(e) => handleFieldChange('buttonCount', e.target.value)}
                className="min-w-0 flex-1 max-w-[155px] px-2 py-1.5 rounded-lg text-sm sm:text-[15px] font-bold text-slate-900 bg-slate-50 focus:bg-white border border-slate-300 focus:border-[#0B1F3A] outline-hidden cursor-pointer"
              >
                <option value="">{tr('Select...', 'منتخب کریں...', 'Muntakhib karein...')}</option>
                {field.selectOptions?.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {isUrdu ? opt.urdu : isRoman ? (opt.roman || opt.label) : opt.label}
                  </option>
                ))}
              </select>
              <input
                id="meas-buttonQty"
                type="text"
                dir="auto"
                value={btnQtyVal}
                onChange={(e) => handleFieldChange('buttonQty', e.target.value)}
                placeholder={tr('Qty', 'تعداد', 'Tadad')}
                className="w-16 sm:w-20 shrink-0 px-2 py-1.5 rounded-lg font-mono text-sm sm:text-[15px] font-bold text-slate-900 bg-slate-50 focus:bg-white border border-slate-300 focus:border-[#0B1F3A] outline-hidden text-center"
              />
            </div>
          </div>
          {cleanBtnVal === 'Other' && (
            <input
              id="meas-buttonCustom"
              type="text"
              dir="auto"
              value={btnCustomVal}
              onChange={(e) => handleFieldChange('buttonCustom', e.target.value)}
              placeholder={tr('Write button details...', 'بٹن کی تفصیل لکھیں...', 'Button ki tafseel likhein...')}
              className="w-full px-2.5 py-1.5 rounded-lg text-sm sm:text-[15px] font-bold text-slate-900 bg-slate-50 focus:bg-white border border-slate-300 focus:border-[#0B1F3A] outline-hidden text-center"
            />
          )}
        </div>
      );
    }

    if (field.fieldType === 'cuff-inline') {
      const cuffVal = formValues.cuffTip || '';
      const cuffFitVal = formValues.cuffFit || '';
      const cuffWidthVal = formValues.cuffWidth || '';
      const isInOptions = Boolean(field.selectOptions?.some((o) => o.value === cuffVal));
      const isInFitOptions = CUFF_FIT_OPTIONS.some((o) => o.value === cuffFitVal);
      return (
        <div key={field.key} className="flex items-center justify-between gap-1.5 min-w-0">
          <label
            htmlFor="meas-cuffFit"
            className="text-[15px] sm:text-base font-bold text-[#0B1F3A] leading-snug shrink-0"
          >
            {fieldLabel}
          </label>
          <div className="flex items-center gap-1 flex-1 min-w-0 justify-end">
            <select
              id="meas-cuffFit"
              value={isInFitOptions ? cuffFitVal : ''}
              onChange={(e) => handleFieldChange('cuffFit', e.target.value)}
              className="w-[82px] sm:w-[92px] shrink-0 px-1.5 py-1.5 rounded-lg text-sm sm:text-[15px] font-bold text-slate-900 bg-slate-50 focus:bg-white border border-slate-300 focus:border-[#0B1F3A] outline-hidden cursor-pointer"
            >
              <option value="">{tr('Fit/Dabota', 'فٹ/ڈبوٹا', 'Fit/Dabota')}</option>
              {CUFF_FIT_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {isUrdu ? opt.urdu : isRoman ? (opt.roman || opt.label) : opt.label}
                </option>
              ))}
            </select>
            <select
              id="meas-cuffTip"
              value={isInOptions ? cuffVal : ''}
              onChange={(e) => handleFieldChange('cuffTip', e.target.value)}
              className="min-w-0 flex-1 px-1.5 py-1.5 rounded-lg text-sm sm:text-[15px] font-bold text-slate-900 bg-slate-50 focus:bg-white border border-slate-300 focus:border-[#0B1F3A] outline-hidden cursor-pointer"
            >
              <option value="">{tr('Select...', 'منتخب کریں...', 'Muntakhib karein...')}</option>
              {field.selectOptions?.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {isUrdu ? opt.urdu : isRoman ? (opt.roman || opt.label) : opt.label}
                </option>
              ))}
            </select>
            <input
              id="meas-cuffWidth"
              type="text"
              dir="auto"
              value={cuffWidthVal}
              onChange={(e) => handleFieldChange('cuffWidth', e.target.value)}
              placeholder={tr('Size', 'سائز', 'Size')}
              className="w-12 sm:w-14 shrink-0 px-1.5 py-1.5 rounded-lg font-mono text-sm sm:text-[15px] font-bold text-slate-900 bg-slate-50 focus:bg-white border border-slate-300 focus:border-[#0B1F3A] outline-hidden text-center"
            />
          </div>
        </div>
      );
    }

    if (field.fieldType === 'patti-inline') {
      const pattiSizeVal = formValues.pattiSize || '';
      const pattiReadyVal = formValues.pattiReady || '';
      const pattiStyleVal = formValues.pattiStyle || '';
      const isInOptions = Boolean(field.selectOptions?.some((o) => o.value === pattiStyleVal));
      const cleanPattiStyle = isInOptions ? pattiStyleVal : '';
      return (
        <div key={field.key} className="flex items-center gap-1.5 min-w-0">
          <label
            htmlFor="meas-pattiSize"
            className="text-[15px] sm:text-base font-bold text-[#0B1F3A] leading-snug shrink-0"
          >
            {fieldLabel}
          </label>
          <input
            id="meas-pattiSize"
            type="text"
            dir="auto"
            value={pattiSizeVal}
            onChange={(e) => handleFieldChange('pattiSize', e.target.value)}
            placeholder={tr('Size', 'سائز', 'Size')}
            className="w-12 sm:w-14 shrink-0 px-1.5 py-1.5 rounded-lg font-mono text-sm sm:text-[15px] font-bold text-slate-900 bg-slate-50 focus:bg-white border border-slate-300 focus:border-[#0B1F3A] outline-hidden text-center"
          />
          <span className="text-sm sm:text-[15px] font-bold text-[#0B1F3A] shrink-0">
            {tr('Ready', 'تیار', 'Tayyar')}
          </span>
          <input
            id="meas-pattiReady"
            type="text"
            dir="auto"
            value={pattiReadyVal}
            onChange={(e) => handleFieldChange('pattiReady', e.target.value)}
            placeholder={tr('Size', 'سائز', 'Size')}
            className="w-12 sm:w-14 shrink-0 px-1.5 py-1.5 rounded-lg font-mono text-sm sm:text-[15px] font-bold text-slate-900 bg-slate-50 focus:bg-white border border-slate-300 focus:border-[#0B1F3A] outline-hidden text-center"
          />
          <select
            id="meas-pattiStyle"
            value={cleanPattiStyle}
            onChange={(e) => handleFieldChange('pattiStyle', e.target.value)}
            className="min-w-0 flex-1 px-1.5 py-1.5 rounded-lg text-sm sm:text-[15px] font-bold text-slate-900 bg-slate-50 focus:bg-white border border-slate-300 focus:border-[#0B1F3A] outline-hidden cursor-pointer"
          >
            <option value="">{tr('Design...', 'ڈیزائن...', 'Design...')}</option>
            {field.selectOptions?.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {isUrdu ? opt.urdu : isRoman ? (opt.roman || opt.label) : opt.label}
              </option>
            ))}
          </select>
        </div>
      );
    }

    const val = formValues[field.key] || '';
    const isSelect = field.fieldType === 'select' && field.selectOptions && field.selectOptions.length > 0;
    const isInSelectOptions = isSelect && field.selectOptions!.some((o) => o.value === val);
    const selectVal = isSelect && !isInSelectOptions ? '' : val;
    const customInputVal = field.customInputKey ? (formValues[field.customInputKey] || '') : '';
    const showCustomInput = Boolean(
      isSelect &&
        field.customInputKey &&
        (field.customInputShowWhen ? selectVal === field.customInputShowWhen : selectVal || customInputVal)
    );

    return (
      <div key={field.key} className={`flex justify-between gap-2.5 ${showCustomInput ? 'items-start' : 'items-center'}`}>
        <label
          htmlFor={`meas-${field.key}`}
          className={`text-[15px] sm:text-base font-bold text-[#0B1F3A] leading-snug min-w-0 ${showCustomInput ? 'pt-1.5' : ''}`}
        >
          {fieldLabel}
        </label>

        {isSelect ? (
          <div className="w-36 sm:w-44 shrink-0 space-y-1.5">
            <select
              id={`meas-${field.key}`}
              value={selectVal}
              onChange={(e) => handleFieldChange(field.key, e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg text-sm sm:text-[15px] font-bold text-slate-900 bg-slate-50 focus:bg-white border border-slate-300 focus:border-[#0B1F3A] outline-hidden cursor-pointer"
            >
              <option value="">{tr('Select...', 'منتخب کریں...', 'Muntakhib karein...')}</option>
              {field.selectOptions!.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {isUrdu ? opt.urdu : isRoman ? (opt.roman || opt.label) : opt.label}
                </option>
              ))}
            </select>

            {showCustomInput && field.customInputKey && (
              <input
                id={`meas-${field.customInputKey}`}
                type="text"
                dir="auto"
                value={customInputVal}
                onChange={(e) => handleFieldChange(field.customInputKey!, e.target.value)}
                placeholder={
                  isUrdu
                    ? (field.customInputPlaceholderUrdu || 'سائز وغیرہ لکھیں...')
                    : isRoman
                      ? (field.customInputPlaceholderRoman || 'Size waghera likhein...')
                      : (field.customInputPlaceholder || 'Size / details...')
                }
                className="w-full px-2.5 py-1.5 rounded-lg text-sm sm:text-[15px] font-bold text-slate-900 bg-slate-50 focus:bg-white border border-slate-300 focus:border-[#0B1F3A] outline-hidden text-center"
              />
            )}
          </div>
        ) : (
          <input
            id={`meas-${field.key}`}
            type="text"
            dir="ltr"
            value={val}
            onChange={(e) => handleFieldChange(field.key, e.target.value)}
            placeholder={field.placeholder || ''}
            className="w-36 sm:w-44 shrink-0 px-2.5 py-1.5 rounded-lg font-mono text-[15px] sm:text-base font-bold text-slate-900 bg-slate-50 focus:bg-white border border-slate-300 focus:border-[#0B1F3A] outline-hidden text-center"
          />
        )}
      </div>
    );
  };

  const renderCheckboxButton = (chk: StyleCheckboxDef) => {
    const checked = formValues[chk.key] === 'Y';
    const chkLabel = isUrdu ? chk.urdu : isRoman ? (chk.roman || chk.label) : chk.label;
    return (
      <button
        key={chk.key}
        id={`style-chk-${chk.key}`}
        type="button"
        onClick={() => toggleStyleCheckbox(chk.key)}
        className={`w-full px-2.5 py-2 rounded-xl text-sm sm:text-[15px] font-bold flex items-center justify-between gap-2 cursor-pointer transition text-start ${
          checked
            ? 'bg-white text-[#0B1F3A] border border-[#C89214] shadow-2xs'
            : 'bg-white text-[#0B1F3A] border border-slate-200 hover:border-slate-300 hover:bg-slate-100/70'
        }`}
      >
        <span className="leading-snug">{chkLabel}</span>
        <span
          className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
            checked ? 'bg-[#E4B334] border-[#C89214] text-[#071529]' : 'bg-white border-slate-400 text-transparent'
          }`}
        >
          <Check className="w-3 h-3 stroke-[3]" />
        </span>
      </button>
    );
  };

  const garmentDisplayName = isUrdu
    ? selectedTemplate.urduName
    : isRoman
      ? (selectedTemplate.romanName || selectedTemplate.name)
      : selectedTemplate.name;

  const entryTitle = isUrdu
    ? (selectedTemplate.entryTitleUrdu || `${selectedTemplate.urduName} اندراج`)
    : isRoman
      ? (selectedTemplate.entryTitleRoman || `${selectedTemplate.romanName || selectedTemplate.name} Naap Indraj`)
      : (selectedTemplate.entryTitleEng || `${selectedTemplate.name} Measurements`);

  const unitLabel = selectedUnit === 'CM'
    ? tr('CM', 'سینٹی میٹر', 'CM')
    : tr('Inches', 'انچ', 'Inches');

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-4 pb-24 lg:pb-6 animate-in fade-in duration-200 max-w-5xl mx-auto">
      {/* Compact Header Card: Profile Chips, Garment & Unit, Actions */}
      <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setActiveProfile('Self')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeProfile.toLowerCase() === 'self'
                  ? 'bg-[#0B1F3A] text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {customer.name}
            </button>
            {allFamilyProfiles.map((prof) => (
              <button
                key={prof.key}
                type="button"
                onClick={() => setActiveProfile(prof.key)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  activeProfile.toLowerCase() === prof.key.toLowerCase()
                    ? 'bg-[#0B1F3A] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {prof.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowAddFamilyModal(true)}
              className="px-2.5 py-1.5 rounded-xl text-xs font-bold bg-[#EEF3F9] text-[#0B1F3A] hover:bg-[#DDE7F3] cursor-pointer inline-flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{tr('Family Member', 'فیملی ممبر', 'Family Member')}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {activeRecord && !isEditMode && (
              <button
                id="edit-measurement-btn"
                type="button"
                onClick={() => setIsEditMode(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0B1F3A] text-white font-bold text-xs cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5 text-[#E4B334]" />
                <span>{t('action.edit', 'Edit')}</span>
              </button>
            )}
            {canPrintSlip && (
              <button
                id="print-tailor-slip-btn"
                type="button"
                onClick={() => setIsSlipModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#0B1F3A] text-[#0B1F3A] hover:bg-[#EEF3F9] font-bold text-xs cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>{t('measure.printSlip', 'Print Slip')}</span>
              </button>
            )}
            {onQuickOrder && (
              <button
                id="order-with-measurements-btn"
                type="button"
                onClick={() => onQuickOrder(customer)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#C89214] text-[#071529] font-bold text-xs cursor-pointer"
              >
                <Scissors className="w-3.5 h-3.5" />
                <span>{t('orders.newOrder', 'New Order')}</span>
              </button>
            )}
            {activeRecord && (
              <button
                type="button"
                onClick={() => {
                  const msg = tr(
                    `Are you sure you want to delete ${garmentDisplayName} measurements?`,
                    `کیا آپ ${garmentDisplayName} کا ناپ حذف کرنا چاہتے ہیں؟`,
                    `Kya aap ${garmentDisplayName} ka naap delete karna chahte hain?`
                  );
                  if (window.confirm(msg)) {
                    onDeleteMeasurement(customer.id, activeRecord.id);
                    setFormValues({});
                    setIsEditMode(true);
                  }
                }}
                className="p-1.5 rounded-lg text-red-600 hover:bg-red-50 cursor-pointer"
                title={t('action.delete', 'Delete')}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
          <select
            id="garment-type-select"
            value={selectedGarmentId}
            onChange={(e) => {
              const nextId = e.target.value;
              setSelectedGarmentId(nextId);
              try {
                localStorage.setItem('habib_fabrics_last_selected_garment_id', nextId);
              } catch {}
            }}
            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold text-[#0B1F3A] focus:border-[#0B1F3A] outline-hidden"
          >
            {GARMENT_TEMPLATES.map((tmpl) => (
              <option key={tmpl.id} value={tmpl.id}>
                {isUrdu ? tmpl.urduName : isRoman ? (tmpl.romanName || tmpl.name) : tmpl.name}
              </option>
            ))}
          </select>

          <select
            id="measurement-unit-select"
            value={selectedUnit}
            onChange={(e) => {
              enterEdit();
              setSelectedUnit(e.target.value as MeasurementUnit);
            }}
            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold text-[#0B1F3A] focus:border-[#0B1F3A] outline-hidden"
          >
            <option value="Inches">{tr('Inches', 'انچ', 'Inches')}</option>
            <option value="CM">{tr('CM', 'سینٹی میٹر', 'CM')}</option>
          </select>
        </div>
      </div>

      {/* MULTI-COLUMN MEASUREMENT ENTRY FORM */}
      <form onSubmit={handleSave} className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
        <div className="px-4 sm:px-6 py-3 bg-[#F4F6FA] border-b border-slate-200 flex items-center justify-between gap-3">
          <h2 className="text-base sm:text-lg font-extrabold text-[#0B1F3A]">{entryTitle}</h2>
          <span className="text-xs font-bold text-slate-600 bg-white px-2.5 py-1 rounded-lg border border-slate-200">
            {unitLabel}
          </span>
        </div>

        <div className="p-4 sm:p-5 space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {selectedTemplate.sections.map((section, sIdx) => {
              const sectionTitle = isUrdu
                ? (section.title.match(/\((.*?)\)/)?.[1]?.trim() || section.title)
                : isRoman
                  ? (section.titleRoman || section.title.replace(/\s*\(.*?\)/, '').trim())
                  : section.title.replace(/\s*\(.*?\)/, '').trim();
              const isLastSection = sIdx === selectedTemplate.sections.length - 1;

              return (
                <div
                  key={section.id}
                  className={`${
                    hasTwoSections ? 'lg:col-span-4' : 'lg:col-span-6'
                  } bg-slate-50/60 border border-slate-200/80 rounded-xl p-3.5 space-y-2.5`}
                >
                  <div className="flex items-center justify-center pb-1.5 border-b border-slate-200">
                    <span className="px-3 py-0.5 rounded-md bg-[#0B1F3A] text-white text-xs sm:text-sm font-extrabold tracking-wide">
                      {sectionTitle}
                    </span>
                  </div>

                  <div className="space-y-2">
                    {section.fields.map((field) => renderFieldRow(field))}
                  </div>

                  {isLastSection && selectedTemplate.hasExtra !== false && (
                    <div className="pt-2 border-t border-slate-200 flex items-start justify-between gap-2.5">
                      <label
                        htmlFor="measurement-notes-input"
                        className="text-sm font-bold text-[#0B1F3A] pt-1.5 shrink-0"
                      >
                        {tr('Extra / Notes', 'ایکسٹرا', 'Extra / Notes')}
                      </label>
                      <textarea
                        id="measurement-notes-input"
                        rows={2}
                        value={measurementNotes}
                        onChange={(e) => {
                          enterEdit();
                          setMeasurementNotes(e.target.value);
                        }}
                        placeholder={tr('Write details...', 'تفصیل لکھیں...', 'Tafseel likhein...')}
                        className="w-36 sm:w-44 px-2.5 py-1.5 rounded-lg text-xs sm:text-sm font-medium bg-white border border-slate-300 focus:border-[#0B1F3A] outline-hidden resize-none"
                      />
                    </div>
                  )}
                </div>
              );
            })}

            {/* Checkboxes Panel */}
            {styleCheckboxes.length > 0 && (
              <div
                id="garment-style-checkboxes-card"
                className={`${
                  hasTwoSections ? 'lg:col-span-4' : 'lg:col-span-6'
                } bg-slate-50/60 border border-slate-200/80 rounded-xl p-3.5 space-y-3`}
              >
                <div className="relative flex items-center justify-center pb-1.5 border-b border-slate-200">
                  <span className="px-3 py-0.5 rounded-md bg-[#0B1F3A] text-white text-xs sm:text-sm font-extrabold tracking-wide">
                    {tr('Design', 'ڈیزائن', 'Design')}
                  </span>
                  <span className="absolute end-0 text-[11px] font-bold text-slate-500">
                    {styleCheckboxes.filter((c) => formValues[c.key] === 'Y').length}/{styleCheckboxes.length}
                  </span>
                </div>

                {hasCheckboxGroups ? (
                  <div className="grid grid-cols-2 gap-2.5 items-start">
                    <div className="space-y-2">
                      {innerCheckboxes.map((chk) => renderCheckboxButton(chk))}
                    </div>
                    <div className="space-y-2">
                      {outerCheckboxes.map((chk) => renderCheckboxButton(chk))}
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {styleCheckboxes.map((chk) => renderCheckboxButton(chk))}
                  </div>
                )}

                {selectedTemplate.styleFields && selectedTemplate.styleFields.length > 0 && (
                  <div className="pt-2.5 border-t border-slate-200 space-y-2">
                    {selectedTemplate.styleFields.map((field) => renderFieldRow(field))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Bottom Action Bar */}
          <div className="pt-3 border-t border-slate-200 flex flex-wrap items-center justify-center gap-2.5">
            {(isEditMode || !activeRecord) && (
              <>
                <button
                  id="save-measurement-header-btn"
                  type="submit"
                  disabled={isSaving}
                  className="min-w-[140px] py-2.5 px-6 rounded-xl bg-[#0B1F3A] hover:bg-[#071529] disabled:bg-slate-400 text-white font-bold text-sm shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer border border-[#C89214]/40"
                >
                  {isSaving ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-[#E4B334]" />
                      <span>{tr('Saving...', 'محفوظ ہو رہا ہے...', 'Save ho raha hai...')}</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4 text-[#E4B334]" />
                      <span>{t('action.save', 'Save')}</span>
                    </>
                  )}
                </button>
                {activeRecord && (
                  <button
                    type="button"
                    onClick={() => {
                      setFormValues(normalizeLoadedValues(activeRecord.values));
                      setMeasurementNotes(activeRecord.notes || '');
                      setIsEditMode(false);
                    }}
                    className="min-w-[110px] py-2.5 px-5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 font-bold text-sm cursor-pointer"
                  >
                    {t('action.cancel', 'Cancel')}
                  </button>
                )}
              </>
            )}

            {canPrintSlip && (
              <button
                type="button"
                onClick={() => setIsSlipModalOpen(true)}
                className="min-w-[130px] py-2.5 px-5 rounded-xl border border-[#0B1F3A] text-[#0B1F3A] hover:bg-[#EEF3F9] font-bold text-sm inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>{t('measure.printSlip', 'Print Slip')}</span>
              </button>
            )}
          </div>
        </div>
      </form>

      {/* Measurement History */}
      {garmentHistory.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-2xs space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0B1F3A]">
            <History className="w-4 h-4" />
            <span>{t('measure.history', 'Measurement History')}</span>
          </div>
          <div className="divide-y divide-slate-100">
            {garmentHistory.map((rec) => (
              <div key={rec.id} className="py-2 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">
                  {new Date(rec.updatedAt).toLocaleDateString()} • {rec.unit === 'CM' ? tr('CM', 'سینٹی میٹر', 'CM') : tr('Inches', 'انچ', 'Inches')}
                </span>
                <button
                  type="button"
                  onClick={() => handleApplyHistory(rec)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EEF3F9] text-[#0B1F3A] font-bold cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{t('measure.restore', 'Restore')}</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ADD FAMILY MEMBER MODAL */}
      {showAddFamilyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <User className="w-5 h-5 text-[#0B1F3A]" />
                <h3 className="text-base font-bold text-slate-900">
                  {tr('Add Family Member', 'فیملی ممبر شامل کریں', 'Family Member Shamil Karein')}
                </h3>
              </div>
              <button type="button" onClick={() => setShowAddFamilyModal(false)} className="p-1 text-slate-400">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateFamilyProfile} className="space-y-4">
              <div className="grid grid-cols-2 gap-1.5 text-xs font-bold">
                {FAMILY_RELATIONS_LIST.map((rel) => (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={() => setNewFamilyRelation(rel.id)}
                    className={`py-2 px-2 rounded-xl cursor-pointer ${
                      newFamilyRelation === rel.id ? 'bg-[#0B1F3A] text-white' : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {isUrdu ? rel.ur : isRoman ? rel.roman : rel.en}
                  </button>
                ))}
              </div>
              <input
                type="text"
                required
                value={newFamilyName}
                onChange={(e) => setNewFamilyName(e.target.value)}
                placeholder={tr('Enter name', 'نام درج کریں', 'Naam darj karein')}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-sm font-semibold outline-hidden"
                autoFocus
              />
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddFamilyModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-300 text-xs font-bold cursor-pointer"
                >
                  {t('action.cancel', 'Cancel')}
                </button>
                <button type="submit" className="flex-1 py-2.5 rounded-xl bg-[#0B1F3A] text-white text-xs font-bold cursor-pointer">
                  {t('action.save', 'Save')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <FlipPrintSlipModal
        isOpen={isSlipModalOpen}
        onClose={() => setIsSlipModalOpen(false)}
        customer={customer}
        measurement={
          activeRecord
            ? {
                ...activeRecord,
                garmentType: selectedTemplate.name,
                unit: selectedUnit,
                values: Object.keys(formValues).length > 0 ? formValues : activeRecord.values,
                notes: measurementNotes !== undefined ? measurementNotes : activeRecord.notes,
                profileName: activeRecord.profileName || activeProfile,
                personRelation: activeRecord.personRelation || currentProfileInfo?.relation,
                personName: activeRecord.personName || currentProfileInfo?.name,
              }
            : {
                id: 'current-form',
                garmentType: selectedTemplate.name,
                unit: selectedUnit,
                values: formValues,
                notes: measurementNotes,
                profileName: activeProfile,
                personRelation: activeProfile.toLowerCase() === 'self' ? undefined : (currentProfileInfo?.relation || newFamilyRelation),
                personName: activeProfile.toLowerCase() === 'self' ? undefined : (currentProfileInfo?.name || activeProfile),
                updatedAt: new Date().toISOString(),
                updatedBy: updatedByName,
              }
        }
        order={null}
        workshop={workshop}
        initialSlipType="measurement"
      />
    </div>
  );
};
