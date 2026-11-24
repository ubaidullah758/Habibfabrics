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
  ChevronDown,
  ChevronUp,
  SlidersHorizontal,
} from 'lucide-react';
import { Customer, CustomerMeasurementRecord, MeasurementUnit, WorkshopProfile } from '../types';
import { GARMENT_TEMPLATES } from '../data/garmentTemplates';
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

const STYLE_OPTIONS = {
  neckTypes: [
    { id: 'collar', en: 'Collar', ur: 'کالر' },
    { id: 'ban', en: 'Ban', ur: 'بین' },
  ],
  banTypes: [
    { id: 'Cut Ban', en: 'Cut Ban', ur: 'کٹ بین' },
    { id: 'Sada Ban', en: 'Sada Ban', ur: 'سادہ بین' },
  ],
  banCorners: [
    { id: 'Seedha', en: 'Straight (Seedha)', ur: 'سیدھا' },
    { id: 'Gol', en: 'Round (Gol)', ur: 'گول' },
  ],
  sleeveCuff: [
    { id: 'Choras Cuff', en: 'Choras Cuff', ur: 'کف چورس' },
    { id: 'Gol Cuff', en: 'Gol Cuff', ur: 'کف گول' },
  ],
  chakPattiCuff: [
    { id: 'Chak Patti Fit Cuff', en: 'Chak Patti Fit Cuff', ur: 'چک پٹی فٹ کف' },
    { id: 'Chak Patti Dabota Cuff', en: 'Chak Patti Dabota Cuff', ur: 'چک پٹی ڈبوٹا کف' },
  ],
  pockets: [
    { id: 'Front Pocket', en: 'Front Pocket', ur: 'سامنے پاکٹ' },
    { id: 'Side Pocket', en: 'Side Pocket', ur: 'سائیڈ پاکٹ' },
    { id: 'Shalwar Pocket', en: 'Shalwar Pocket', ur: 'شلوار پاکٹ' },
  ],
  silai: [
    { id: 'Chamak Silai', en: 'Chamak Wali Silai', ur: 'چمک والی سلائی' },
    { id: 'Sada Silai', en: 'Sada Silai', ur: 'سادہ سلائی' },
  ],
  daman: [
    { id: 'Gol Daman', en: 'Gol Daman', ur: 'دامن گول' },
    { id: 'Choras Daman', en: 'Choras Daman', ur: 'دامن چورس' },
  ],
};

const FAMILY_RELATIONS_LIST = [
  { id: 'Son', en: 'Son', ur: 'بیٹا' },
  { id: 'Brother', en: 'Brother', ur: 'بھائی' },
  { id: 'Father', en: 'Father', ur: 'والد' },
  { id: 'Other', en: 'Other', ur: 'دیگر' },
];

const NECK_FIELD_KEYS = new Set(['neck', 'collar', 'collarBan']);
const SLEEVE_FIELD_KEYS = new Set(['sleeveLength']);

export const MeasurementsSection: React.FC<MeasurementsSectionProps> = ({
  customer,
  workshop = DEFAULT_WORKSHOP,
  onSaveMeasurement,
  onDeleteMeasurement,
  onQuickOrder,
}) => {
  const { t, isUrdu } = useLanguage();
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

  // Interactive expandable sections: 'gala' (neck), 'aasteen' (sleeve), 'patti', 'silai'
  const [expandedCard, setExpandedCard] = useState<'gala' | 'aasteen' | 'patti' | 'silai' | null>(null);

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
    if (!found) return rel || (isUrdu ? 'فیملی' : 'Family');
    return isUrdu ? found.ur : found.en;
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
  }, [customer.familyMembers, customer.measurements, isUrdu]);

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
        const loaded = { ...(activeRecord.values || {}) };
        // Backfill neckType from legacy saved records if present
        if (!loaded.neckType) {
          if (loaded.banType || loaded.banCorner || (loaded.collarStyle || '').toLowerCase().includes('ban')) {
            loaded.neckType = 'ban';
          } else if (loaded.collarStyle || loaded.collarSize) {
            loaded.neckType = 'collar';
          }
        }
        setFormValues(loaded);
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
    setFormValues((prev) => ({ ...prev, [key]: val }));
  };

  const toggleSingleOption = (key: string, value: string) => {
    enterEdit();
    setFormValues((prev) => ({ ...prev, [key]: prev[key] === value ? '' : value }));
  };

  const selectNeckType = (nextType: 'collar' | 'ban') => {
    enterEdit();
    setFormValues((prev) => ({
      ...prev,
      neckType: nextType,
      collarStyle: nextType === 'collar' ? 'Collar' : prev.banType || 'Ban',
    }));
  };

  const selectBanType = (banId: string) => {
    enterEdit();
    setFormValues((prev) => ({
      ...prev,
      neckType: 'ban',
      banType: prev.banType === banId ? '' : banId,
      collarStyle: prev.banType === banId ? 'Ban' : banId,
    }));
  };

  const selectedPockets: string[] = React.useMemo(() => {
    const raw = formValues.pockets || '';
    return raw ? raw.split(',').map((s) => s.trim()).filter(Boolean) : [];
  }, [formValues.pockets]);

  const togglePocket = (pocketId: string) => {
    enterEdit();
    const exists = selectedPockets.includes(pocketId);
    const next = exists ? selectedPockets.filter((p) => p !== pocketId) : [...selectedPockets, pocketId];
    setFormValues((prev) => ({
      ...prev,
      pockets: next.join(', '),
      ...(pocketId === 'Side Pocket'
        ? { sidePocketCount: exists ? '' : prev.sidePocketCount || '1' }
        : {}),
    }));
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
    setFormValues({ ...historyRecord.values });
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

  const allFields = selectedTemplate.sections.flatMap((s) => s.fields);
  const canEditFields = isEditMode || !activeRecord;

  const toggleCard = (card: 'gala' | 'aasteen' | 'patti' | 'silai') => {
    setExpandedCard((prev) => (prev === card ? null : card));
  };

  const hasNeckSelection = Boolean(formValues.neckType || formValues.collarSize || formValues.banType || formValues.banCorner);
  const hasSleeveSelection = Boolean(formValues.chakPattiCuffType || formValues.cuffStyle || formValues.cuff || formValues.cuffWidth);
  const hasPattiSelection = Boolean(formValues.pattiSize || formValues.pattiTayyar);
  const hasSilaiSelection = Boolean(formValues.silaiStyle || formValues.damanStyle || selectedPockets.length > 0);

  return (
    <div dir={isUrdu ? 'rtl' : 'ltr'} className="space-y-3.5 animate-in fade-in duration-200 max-w-xl mx-auto">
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
              {isUrdu ? `${customer.name}` : `Self (${customer.name})`}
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
              <span>{isUrdu ? 'فیملی ممبر' : 'Family'}</span>
            </button>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {activeRecord && !isEditMode && (
              <>
                <button
                  id="edit-measurement-btn"
                  type="button"
                  onClick={() => setIsEditMode(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0B1F3A] text-white font-bold text-xs cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[#E4B334]" />
                  <span>{t('action.edit', 'Edit')}</span>
                </button>
                <button
                  id="print-tailor-slip-btn"
                  type="button"
                  onClick={() => setIsSlipModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#0B1F3A] text-[#0B1F3A] hover:bg-[#EEF3F9] font-bold text-xs cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{t('measure.printSlip', 'Print Slip')}</span>
                </button>
                {onQuickOrder && (
                  <button
                    id="order-with-measurements-btn"
                    type="button"
                    onClick={() => onQuickOrder(customer)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#C89214] text-[#071529] font-bold text-xs cursor-pointer"
                  >
                    <Scissors className="w-3.5 h-3.5" />
                    <span>{t('cust.newOrder', 'New Order')}</span>
                  </button>
                )}
              </>
            )}
            {activeRecord && (
              <button
                type="button"
                onClick={() => {
                  const msg = isUrdu
                    ? `کیا آپ ${selectedTemplate.urduName} کا ناپ حذف کرنا چاہتے ہیں؟`
                    : `Delete ${selectedTemplate.name} measurement?`;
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
                {isUrdu ? tmpl.urduName : tmpl.name}
              </option>
            ))}
          </select>

          <select
            id="measurement-unit-select"
            value={selectedUnit}
            onChange={(e) => setSelectedUnit(e.target.value as MeasurementUnit)}
            className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-2 text-sm font-bold text-[#0B1F3A] focus:border-[#0B1F3A] outline-hidden"
          >
            <option value="Inches">{isUrdu ? 'انچ (Inches)' : 'Inches'}</option>
            <option value="CM">{isUrdu ? 'سینٹی میٹر (CM)' : 'CM'}</option>
          </select>
        </div>
      </div>

      {/* MOBILE-APP STYLE SINGLE-COLUMN CLEAN STACKED CARDS */}
      <form onSubmit={handleSave} className="space-y-2.5">
        {allFields.map((field) => {
          const val = formValues[field.key] || '';
          const isNeckField = NECK_FIELD_KEYS.has(field.key);
          const isSleeveField = SLEEVE_FIELD_KEYS.has(field.key);
          const isExpandable = isNeckField || isSleeveField;
          const isExpanded =
            (isNeckField && expandedCard === 'gala') || (isSleeveField && expandedCard === 'aasteen');

          return (
            <div
              key={field.key}
              className={`bg-white rounded-2xl border transition shadow-2xs overflow-hidden ${
                isExpanded ? 'border-[#0B1F3A] ring-1 ring-[#0B1F3A]/10' : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              {/* Main Pill Row (matches mobile app UI screenshot) */}
              <div
                onClick={() => {
                  if (isNeckField) {
                    toggleCard('gala');
                  } else if (isSleeveField) {
                    toggleCard('aasteen');
                  } else if (!canEditFields) {
                    setIsEditMode(true);
                  }
                }}
                className={`px-4 py-3 flex items-center justify-between gap-3 ${
                  isExpandable ? 'cursor-pointer select-none' : ''
                }`}
              >
                <div className="flex flex-col gap-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-base font-bold text-[#0B1F3A]">
                      {isUrdu ? field.urduScript : `${field.label} (${field.urduScript})`}
                    </span>
                    {isExpandable && (
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-xl border transition ${
                          (isNeckField ? hasNeckSelection : hasSleeveSelection)
                            ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                            : 'bg-[#EEF3F9] text-[#0B1F3A] border-slate-200'
                        }`}
                      >
                        <SlidersHorizontal className="w-3.5 h-3.5" />
                        {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </span>
                    )}
                  </div>
                </div>

                {/* Numeric Input or Saved Value */}
                <div className="shrink-0" onClick={(e) => e.stopPropagation()}>
                  {canEditFields ? (
                    <div className="w-28 sm:w-32" dir="ltr">
                      <input
                        id={`meas-${field.key}`}
                        type="text"
                        value={val}
                        onChange={(e) => handleFieldChange(field.key, e.target.value)}
                        onFocus={() => {
                          if (isNeckField && expandedCard !== 'gala') setExpandedCard('gala');
                          if (isSleeveField && expandedCard !== 'aasteen') setExpandedCard('aasteen');
                        }}
                        placeholder={field.placeholder || '0.0'}
                        className="w-full px-3 py-2 rounded-xl font-mono text-base font-bold text-slate-900 bg-slate-50 focus:bg-white border border-slate-300 focus:border-[#0B1F3A] outline-hidden text-center"
                      />
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        if (isNeckField) toggleCard('gala');
                        else if (isSleeveField) toggleCard('aasteen');
                        else setIsEditMode(true);
                      }}
                      dir="ltr"
                      className="px-3 py-1.5 rounded-xl bg-slate-50 text-lg font-mono font-bold text-slate-900 cursor-pointer"
                    >
                      {val || <span className="text-xs text-slate-400 font-sans">{t('measure.notSet', 'Not Set')}</span>}
                    </button>
                  )}
                </div>
              </div>

              {/* Quick size pills (Shalwar Ghera: فل / 24 / 26 / 28) */}
              {canEditFields && field.quickOptions && field.quickOptions.length > 0 && (
                <div className="px-4 pb-3 pt-2 border-t border-slate-100 flex flex-wrap gap-1.5 bg-slate-50/50">
                  {field.quickOptions.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => handleFieldChange(field.key, opt.value)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer transition ${
                        val === opt.value
                          ? 'bg-[#0B1F3A] text-white'
                          : 'bg-white border border-slate-300 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {isUrdu ? opt.urdu : opt.label}
                    </button>
                  ))}
                </div>
              )}

              {/* EXPANDED DRAWER FOR گلا (Collar vs Ban -> Cut/Sada + Seedha/Gol) */}
              {isNeckField && isExpanded && (
                <div
                  id="gala-options-panel"
                  className="px-4 pb-4 pt-3 border-t border-slate-200 bg-slate-50/70 space-y-3"
                >
                  {/* Step 1: کالر یا بین */}
                  <div className="grid grid-cols-2 gap-2">
                    {STYLE_OPTIONS.neckTypes.map((nt) => {
                      const active = formValues.neckType === nt.id;
                      return (
                        <button
                          key={nt.id}
                          id={`neck-type-${nt.id}`}
                          type="button"
                          onClick={() => selectNeckType(nt.id as 'collar' | 'ban')}
                          className={`py-2.5 px-4 rounded-xl text-sm font-bold flex items-center justify-center gap-2 cursor-pointer transition ${
                            active
                              ? 'bg-[#0B1F3A] text-white shadow-xs ring-1 ring-[#C89214]'
                              : 'bg-white text-slate-800 border border-slate-300 hover:bg-slate-100'
                          }`}
                        >
                          <span>{isUrdu ? nt.ur : nt.en}</span>
                          {active && <Check className="w-4 h-4 text-[#E4B334]" />}
                        </button>
                      );
                    })}
                  </div>

                  {/* Step 2A: اگر کالر منتخب ہو -> کالر سائز */}
                  {formValues.neckType === 'collar' && (
                    <div id="collar-size-box" className="bg-white rounded-xl border border-slate-200 p-3 flex items-center justify-between gap-3">
                      <span className="text-sm font-bold text-[#0B1F3A]">
                        {isUrdu ? 'کالر سائز' : 'Collar Size'}
                      </span>
                      <input
                        id="meas-collarSize"
                        type="text"
                        dir="ltr"
                        value={formValues.collarSize || ''}
                        onChange={(e) => handleFieldChange('collarSize', e.target.value)}
                        placeholder={isUrdu ? 'مثلاً 15.5' : 'e.g. 15.5'}
                        className="w-32 px-3 py-2 bg-slate-50 focus:bg-white border border-slate-300 focus:border-[#0B1F3A] rounded-xl text-sm font-mono font-bold text-slate-900 text-center outline-hidden"
                      />
                    </div>
                  )}

                  {/* Step 2B: اگر بین منتخب ہو -> کٹ بین / سادہ بین + بین کونا (سیدھا / گول) */}
                  {formValues.neckType === 'ban' && (
                    <div id="ban-options-box" className="bg-white rounded-xl border border-slate-200 p-3 space-y-3">
                      <div className="space-y-1.5">
                        <div className="text-xs font-bold text-slate-600">
                          {isUrdu ? 'بین کی قسم' : 'Ban Type'}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {STYLE_OPTIONS.banTypes.map((bt) => {
                            const active = formValues.banType === bt.id || formValues.banType === bt.ur;
                            return (
                              <button
                                key={bt.id}
                                type="button"
                                onClick={() => selectBanType(bt.id)}
                                className={`py-2 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                                  active
                                    ? 'bg-[#0B1F3A] text-white'
                                    : 'bg-slate-50 text-slate-800 border border-slate-300'
                                }`}
                              >
                                <span>{isUrdu ? bt.ur : bt.en}</span>
                                {active && <Check className="w-3.5 h-3.5 text-[#E4B334]" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-2 border-t border-slate-100">
                        <div className="text-xs font-bold text-slate-600">
                          {isUrdu ? 'بین کونا' : 'Ban Corner'}
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          {STYLE_OPTIONS.banCorners.map((bc) => {
                            const active = formValues.banCorner === bc.id || formValues.banCorner === bc.ur;
                            return (
                              <button
                                key={bc.id}
                                type="button"
                                onClick={() => toggleSingleOption('banCorner', bc.id)}
                                className={`py-2 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                                  active
                                    ? 'bg-[#0B1F3A] text-white'
                                    : 'bg-slate-50 text-slate-800 border border-slate-300'
                                }`}
                              >
                                <span>{isUrdu ? bc.ur : bc.en}</span>
                                {active && <Check className="w-3.5 h-3.5 text-[#E4B334]" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* EXPANDED DRAWER FOR آستین (چک پٹی فٹ کف / چک پٹی ڈبوٹا کف + گول آستین / کف) */}
              {isSleeveField && isExpanded && (
                <div
                  id="aasteen-options-panel"
                  className="px-4 pb-4 pt-3 border-t border-slate-200 bg-slate-50/70 space-y-3"
                >
                  {/* چک پٹی فٹ کف / چک پٹی ڈبوٹا کف */}
                  <div className="grid grid-cols-2 gap-2">
                    {STYLE_OPTIONS.chakPattiCuff.map((item) => {
                      const active = formValues.chakPattiCuffType === item.id || formValues.chakPattiCuffType === item.ur;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => toggleSingleOption('chakPattiCuffType', item.id)}
                          className={`py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                            active
                              ? 'bg-[#0B1F3A] text-white ring-1 ring-[#C89214]'
                              : 'bg-white text-slate-800 border border-slate-300'
                          }`}
                        >
                          <span>{isUrdu ? item.ur : item.en}</span>
                          {active && <Check className="w-3.5 h-3.5 text-[#E4B334]" />}
                        </button>
                      );
                    })}
                  </div>

                  {/* گول آستین / کف چورس / کف گول */}
                  <div className="flex flex-wrap gap-2">
                    {STYLE_OPTIONS.sleeveCuff.map((item) => {
                      const active = formValues.cuffStyle === item.id || formValues.cuffStyle === item.ur;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => toggleSingleOption('cuffStyle', item.id)}
                          className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold cursor-pointer transition ${
                            active
                              ? 'bg-[#0B1F3A] text-white'
                              : 'bg-white text-slate-800 border border-slate-300'
                          }`}
                        >
                          {isUrdu ? item.ur : item.en}
                        </button>
                      );
                    })}
                  </div>

                  {/* کف لمبائی / کف چوڑائی */}
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      id="meas-cuff"
                      type="text"
                      dir="ltr"
                      value={formValues.cuff || ''}
                      onChange={(e) => handleFieldChange('cuff', e.target.value)}
                      placeholder={isUrdu ? 'کف لمبائی (مثلاً 9)' : 'Cuff Size'}
                      className="w-full px-3 py-2 bg-white border border-slate-300 focus:border-[#0B1F3A] rounded-xl text-sm font-bold text-slate-900 text-center outline-hidden"
                    />
                    <input
                      id="meas-cuffWidth"
                      type="text"
                      dir="ltr"
                      value={formValues.cuffWidth || ''}
                      onChange={(e) => handleFieldChange('cuffWidth', e.target.value)}
                      placeholder={isUrdu ? 'کف چوڑائی (مثلاً 2.5)' : 'Cuff Width'}
                      className="w-full px-3 py-2 bg-white border border-slate-300 focus:border-[#0B1F3A] rounded-xl text-sm font-bold text-slate-900 text-center outline-hidden"
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}

        {/* پٹی ACCORDION CARD (1. پٹی سائز  2. تیار + سائز) */}
        <div
          className={`bg-white rounded-2xl border transition shadow-2xs overflow-hidden ${
            expandedCard === 'patti' ? 'border-[#0B1F3A] ring-1 ring-[#0B1F3A]/10' : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <button
            id="patti-toggle-btn"
            type="button"
            onClick={() => toggleCard('patti')}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 cursor-pointer"
          >
            <span className="text-base font-bold text-[#0B1F3A]">
              {isUrdu ? 'پٹی' : 'Patti'}
            </span>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border transition ${
                hasPattiSelection
                  ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                  : 'bg-[#EEF3F9] text-[#0B1F3A] border-slate-200'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {expandedCard === 'patti' ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </span>
          </button>

          {expandedCard === 'patti' && (
            <div id="patti-options-panel" className="px-4 pb-4 pt-3 border-t border-slate-200 bg-slate-50/70 space-y-3">
              {/* Quick Patti Size chips */}
              <div className="flex flex-wrap gap-1.5">
                {['1"', '1.25"', '1.5"'].map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => handleFieldChange('pattiSize', sz)}
                    className={`px-3 py-1 rounded-lg font-mono text-xs font-bold cursor-pointer transition ${
                      formValues.pattiSize === sz
                        ? 'bg-[#0B1F3A] text-white'
                        : 'bg-white border border-slate-300 text-slate-800'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>

              {/* 1. پٹی کا سائز  |  2. تیار + سائز */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="bg-white rounded-xl border border-slate-200 p-2.5 flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-bold text-[#0B1F3A]">
                    {isUrdu ? 'پٹی سائز' : 'Patti Size'}
                  </span>
                  <input
                    id="meas-pattiSize"
                    type="text"
                    dir="ltr"
                    value={formValues.pattiSize || ''}
                    onChange={(e) => handleFieldChange('pattiSize', e.target.value)}
                    placeholder='1.25"'
                    className="w-24 px-2.5 py-1.5 bg-slate-50 focus:bg-white border border-slate-300 focus:border-[#0B1F3A] rounded-lg text-sm font-mono font-bold text-center outline-hidden"
                  />
                </div>

                <div className="bg-white rounded-xl border border-slate-200 p-2.5 flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-bold text-[#0B1F3A]">
                    {isUrdu ? 'تیار' : 'Tayyar'}
                  </span>
                  <input
                    id="meas-pattiTayyar"
                    type="text"
                    dir="ltr"
                    value={formValues.pattiTayyar || ''}
                    onChange={(e) => handleFieldChange('pattiTayyar', e.target.value)}
                    placeholder="12.5"
                    className="w-24 px-2.5 py-1.5 bg-slate-50 focus:bg-white border border-slate-300 focus:border-[#0B1F3A] rounded-lg text-sm font-mono font-bold text-center outline-hidden"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* سلائی (چمک والی سلائی)، پاکٹ اور دامن CARD */}
        <div
          className={`bg-white rounded-2xl border transition shadow-2xs overflow-hidden ${
            expandedCard === 'silai' ? 'border-[#0B1F3A] ring-1 ring-[#0B1F3A]/10' : 'border-slate-200 hover:border-slate-300'
          }`}
        >
          <button
            id="silai-toggle-btn"
            type="button"
            onClick={() => toggleCard('silai')}
            className="w-full px-4 py-3.5 flex items-center justify-between gap-3 cursor-pointer"
          >
            <span className="text-base font-bold text-[#0B1F3A]">
              {isUrdu ? 'سلائی، پاکٹ اور دامن' : 'Stitching, Pockets & Daman'}
            </span>
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl border transition ${
                hasSilaiSelection
                  ? 'bg-[#0B1F3A] text-white border-[#0B1F3A]'
                  : 'bg-[#EEF3F9] text-[#0B1F3A] border-slate-200'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {expandedCard === 'silai' ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </span>
          </button>

          {expandedCard === 'silai' && (
            <div id="silai-options-panel" className="px-4 pb-4 pt-3 border-t border-slate-200 bg-slate-50/70 space-y-3">
              {/* چمک والی سلائی / سادہ سلائی */}
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-slate-600">{isUrdu ? 'سلائی' : 'Stitching'}</div>
                <div className="grid grid-cols-2 gap-2">
                  {STYLE_OPTIONS.silai.map((item) => {
                    const active = formValues.silaiStyle === item.id || formValues.silaiStyle === item.ur;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleSingleOption('silaiStyle', item.id)}
                        className={`py-2 px-3 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                          active
                            ? 'bg-[#0B1F3A] text-white ring-1 ring-[#C89214]'
                            : 'bg-white text-slate-800 border border-slate-300'
                        }`}
                      >
                        <span>{isUrdu ? item.ur : item.en}</span>
                        {active && <Check className="w-3.5 h-3.5 text-[#E4B334]" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* پاکٹ */}
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-slate-600">{isUrdu ? 'پاکٹ' : 'Pockets'}</div>
                <div className="flex flex-wrap gap-2">
                  {STYLE_OPTIONS.pockets.map((item) => {
                    const active = selectedPockets.includes(item.id);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => togglePocket(item.id)}
                        className={`flex-1 py-2 px-3 rounded-xl text-xs font-bold cursor-pointer transition ${
                          active ? 'bg-[#0B1F3A] text-white' : 'bg-white text-slate-800 border border-slate-300'
                        }`}
                      >
                        {isUrdu ? item.ur : item.en}
                      </button>
                    );
                  })}
                </div>

                {/* سائیڈ پاکٹ 1 یا 2 منتخب کرنے کا آپشن */}
                {selectedPockets.includes('Side Pocket') && (
                  <div id="side-pocket-count-box" className="bg-white rounded-xl border border-slate-200 p-2.5 flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#0B1F3A]">
                      {isUrdu ? 'سائیڈ پاکٹ تعداد' : 'Side Pocket Count'}
                    </span>
                    <div className="flex items-center gap-2">
                      {['1', '2'].map((cnt) => {
                        const activeCount = (formValues.sidePocketCount || '1') === cnt;
                        return (
                          <button
                            key={cnt}
                            id={`side-pocket-count-${cnt}`}
                            type="button"
                            onClick={() => handleFieldChange('sidePocketCount', cnt)}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
                              activeCount
                                ? 'bg-[#0B1F3A] text-white ring-1 ring-[#C89214]'
                                : 'bg-slate-100 text-slate-800 border border-slate-300'
                            }`}
                          >
                            {isUrdu ? `${cnt} پاکٹ` : `${cnt} Pocket`}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* دامن */}
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-slate-600">{isUrdu ? 'دامن' : 'Daman'}</div>
                <div className="grid grid-cols-2 gap-2">
                  {STYLE_OPTIONS.daman.map((item) => {
                    const active = formValues.damanStyle === item.id || formValues.damanStyle === item.ur;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => toggleSingleOption('damanStyle', item.id)}
                        className={`py-2 px-3 rounded-xl text-xs sm:text-sm font-bold cursor-pointer transition ${
                          active ? 'bg-[#0B1F3A] text-white' : 'bg-white text-slate-800 border border-slate-300'
                        }`}
                      >
                        {isUrdu ? item.ur : item.en}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Notes */}
        <div className="bg-white rounded-2xl border border-slate-200 p-3 shadow-2xs">
          <textarea
            id="measurement-notes-input"
            rows={2}
            value={measurementNotes}
            onChange={(e) => {
              enterEdit();
              setMeasurementNotes(e.target.value);
            }}
            placeholder={isUrdu ? 'دیگر تفصیل لکھیں...' : 'Other details / notes...'}
            className="w-full px-3 py-2 rounded-xl text-sm font-medium bg-slate-50 focus:bg-white border border-slate-200 focus:border-[#0B1F3A] outline-hidden resize-none"
          />
        </div>

        {/* Clean Save Button */}
        {canEditFields && (
          <div className="flex items-center gap-2 pt-1">
            {activeRecord && (
              <button
                type="button"
                onClick={() => {
                  setFormValues({ ...(activeRecord.values || {}) });
                  setMeasurementNotes(activeRecord.notes || '');
                  setIsEditMode(false);
                }}
                className="px-5 py-3.5 rounded-2xl border border-slate-300 bg-white text-slate-800 font-bold text-sm cursor-pointer"
              >
                {t('action.cancel', 'Cancel')}
              </button>
            )}
            <button
              id="save-measurement-header-btn"
              type="submit"
              disabled={isSaving}
              className="flex-1 py-3.5 px-6 rounded-2xl bg-[#0B1F3A] hover:bg-[#071529] disabled:bg-slate-400 text-white font-bold text-base shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer border border-[#C89214]/40"
            >
              {isSaving ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin text-[#E4B334]" />
                  <span>{isUrdu ? 'محفوظ ہو رہا ہے...' : 'Saving...'}</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-5 h-5 text-[#E4B334]" />
                  <span>{isUrdu ? 'محفوظ کریں' : 'Save'}</span>
                </>
              )}
            </button>
          </div>
        )}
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
                  {new Date(rec.updatedAt).toLocaleDateString()} • {rec.unit}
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
                  {isUrdu ? 'فیملی ممبر شامل کریں' : 'Add Family Member'}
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
                    {isUrdu ? rel.ur : rel.en}
                  </button>
                ))}
              </div>
              <input
                type="text"
                required
                value={newFamilyName}
                onChange={(e) => setNewFamilyName(e.target.value)}
                placeholder={isUrdu ? 'نام درج کریں' : 'Enter name'}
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
                  {isUrdu ? 'محفوظ کریں' : 'Save'}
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
                values: Object.keys(formValues).length > 0 ? formValues : activeRecord.values,
                notes: measurementNotes !== undefined ? measurementNotes : activeRecord.notes,
              }
            : {
                id: 'current-form',
                garmentType: selectedTemplate.name,
                unit: selectedUnit,
                values: formValues,
                notes: measurementNotes,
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
