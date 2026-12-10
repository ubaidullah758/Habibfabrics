import React, { useEffect, useState } from 'react';
import { 
  X, Scissors, ShoppingBag, Phone, Calendar, Clock, CheckCircle2, Ruler, 
  Users, User, Plus, Trash2, Loader2, Sparkles, UserCheck, Heart
} from 'lucide-react';
import { Customer, StaffMember, StaffWorkType, InventoryItem } from '../types';
import { formatCustomerCode } from '../utils/idGenerators';
import { useLanguage } from '../context/LanguageContext';
import {
  translatePaymentMethod,
  translateRelation,
  translateGarmentList,
} from '../utils/i18nHelpers';

export interface OrderGarmentItem {
  id: string;
  garment: string;
  qty: number;
  unitPrice: number;
  fabricDetails: string;
  forRelation?: string;
  forPersonName?: string;
}

interface QuickOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  customer: Customer | null;
  customers?: Customer[];
  staff: StaffMember[];
  inventory?: InventoryItem[];
  onOpenAddCustomer?: () => void;
  onConfirmOrder: (customerId: string, orderDetails: {
    item: string; 
    fabric: string; 
    dueDate: string; 
    notes: string; 
    priority: string;
    totalAmount: number; 
    advancePaid: number; 
    paymentMethod?: 'Cash'|'EasyPaisa'|'JazzCash'|'Bank Transfer';
    usedSavedMeasurements?: boolean; 
    measurementSummary?: string;
    assignedStaffId?: string; 
    workType: StaffWorkType;
    inventoryItemId?: string;
    inventoryMeters?: number;
    items?: OrderGarmentItem[];
  }) => Promise<void> | void;
}

// -------------------------------------------------------------
// DARZZY BRAND GARMENTS & RELATIONS CONFIGURATION
// -------------------------------------------------------------
const FAMILY_RELATIONS = [
  { id: 'Son', label: 'Son', urdu: 'بیٹا', roman: 'Beta', gender: 'Male' },
  { id: 'Brother', label: 'Brother', urdu: 'بھائی', roman: 'Bhai', gender: 'Male' },
  { id: 'Father', label: 'Father', urdu: 'والد', roman: 'Walid', gender: 'Male' },
  { id: 'Nephew', label: 'Nephew', urdu: 'بھتیجا', roman: 'Bhatija', gender: 'Male' },
  { id: 'Uncle', label: 'Uncle', urdu: 'چچا / ماموں', roman: 'Chacha / Mamoon', gender: 'Male' },
  { id: 'Friend', label: 'Friend', urdu: 'دوست', roman: 'Dost', gender: 'Male' },
  { id: 'Other', label: 'Other / Relative', urdu: 'دیگر', roman: 'Deegar', gender: 'Other' },
];

const POPULAR_GARMENTS = [
  { id: 'Shalwar Kameez', label: 'Shalwar Kameez', urdu: 'شلوار قمیض', roman: 'Shalwar Kameez', defaultPrice: 1200, icon: '✂️' },
  { id: 'Shalwar Kameez (With Lining)', label: 'Shalwar Kameez (With Lining)', urdu: 'شلوار قمیض (مع استر)', roman: 'Shalwar Kameez (Astar)', defaultPrice: 1600, icon: '🪡' },
  { id: 'Kurta Pajama', label: 'Kurta Pajama', urdu: 'کُرتا پاجامہ', roman: 'Kurta Pajama', defaultPrice: 1000, icon: '👔' },
  { id: 'Waistcoat', label: 'Waistcoat', urdu: 'واسکٹ', roman: 'Waistcoat', defaultPrice: 800, icon: '🧥' },
  { id: 'Trouser / Pant', label: 'Trouser / Pant', urdu: 'پینٹ / ٹراؤزر', roman: 'Pant / Trouser', defaultPrice: 700, icon: '👖' },
  { id: 'Formal Shirt', label: 'Formal Shirt', urdu: 'فارمل شرٹ', roman: 'Formal Shirt', defaultPrice: 600, icon: '👔' },
  { id: 'Sherwani / Prince Coat', label: 'Sherwani / Prince Coat', urdu: 'شیروانی / پرنس کوٹ', roman: 'Sherwani / Prince Coat', defaultPrice: 3500, icon: '👑' },
  { id: 'Coat Suit (2-Piece / 3-Piece)', label: 'Coat Suit (2/3 Pc)', urdu: 'کوٹ سوٹ', roman: 'Coat Suit', defaultPrice: 4500, icon: '💼' },
  { id: 'Alteration / Fitting', label: 'Alteration / Fitting', urdu: 'آلٹریشن / فٹنگ', roman: 'Alteration / Fitting', defaultPrice: 300, icon: '🔧' },
];

export const QuickOrderModal: React.FC<QuickOrderModalProps> = ({ 
  isOpen, 
  onClose, 
  customer: initialCustomer,
  customers = [],
  staff, 
  onConfirmOrder 
}) => {
  const { isUrdu, isRoman, isRTL, tr, t } = useLanguage();
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(initialCustomer);
  
  // Order For: Self vs Family Member
  const [orderTarget, setOrderTarget] = useState<'self' | 'family'>('self');
  const [familyRelation, setFamilyRelation] = useState<string>('Son');
  const [personName, setPersonName] = useState<string>('');

  // Multi-Garment Items
  const [items, setItems] = useState<OrderGarmentItem[]>([
    { id: 'item-1', garment: 'Shalwar Kameez', qty: 1, unitPrice: 1200, fabricDetails: '', forRelation: 'Self', forPersonName: '' }
  ]);

  const [totalAmount, setTotalAmount] = useState('1200');
  const [advancePaid, setAdvancePaid] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<'Cash'|'EasyPaisa'|'JazzCash'|'Bank Transfer'>('Cash');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState<'Standard'|'Rush / Urgent'>('Standard');
  const [orderNotes, setOrderNotes] = useState('');
  const [useSavedMeasurements, setUseSavedMeasurements] = useState(false);
  const [assignedStaffId, setAssignedStaffId] = useState('none');
  const [workType, setWorkType] = useState<StaffWorkType>('Full Order');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Saved Family Profiles for currently selected customer
  const savedFamilyProfiles = React.useMemo(() => {
    if (!selectedCustomer) return [];
    const list: { key: string; label: string; relation: string; name: string }[] = [];

    const formatCleanName = (relation?: string, name?: string) => {
      const rel = (relation || 'Family').trim();
      let nm = (name || '').trim();
      if (rel && nm.toLowerCase().startsWith(rel.toLowerCase())) {
        const stripped = nm.slice(rel.length).replace(/^[:\s\-()]+/, '').replace(/[)]+$/, '').trim();
        if (stripped) nm = stripped;
      }
      return nm || rel;
    };

    const normalizeStr = (s?: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');

    const isSameProfile = (
      a: { relation?: string; name?: string; key?: string; label?: string },
      b: { relation?: string; name?: string; key?: string; label?: string }
    ) => {
      const keyA = normalizeStr(a.key);
      const keyB = normalizeStr(b.key);
      if (keyA && keyB && keyA === keyB) return true;

      const relA = normalizeStr(a.relation);
      const relB = normalizeStr(b.relation);
      const nameA = normalizeStr(a.name);
      const nameB = normalizeStr(b.name);

      if (relA && relB && nameA && nameB) {
        if (relA === relB && (nameA === nameB || nameA.includes(nameB) || nameB.includes(nameA))) return true;
      }
      if (nameA && nameB && nameA === nameB) {
        if (!relA || !relB || relA === relB) return true;
      }
      return false;
    };

    if (selectedCustomer.familyMembers && selectedCustomer.familyMembers.length > 0) {
      selectedCustomer.familyMembers.forEach((f) => {
        const rawRel = (f.relation || 'Family').trim();
        const rawName = (f.name || '').trim();
        const cleanName = formatCleanName(rawRel, rawName);
        const key = rawName ? `${rawRel} (${rawName})` : rawRel;
        const label = cleanName ? `${rawRel}: ${cleanName}` : rawRel;
        const item = { key, label, relation: rawRel, name: cleanName };

        if (!list.some((existing) => isSameProfile(existing, item))) {
          list.push(item);
        }
      });
    }

    if (selectedCustomer.measurements) {
      selectedCustomer.measurements.forEach((m) => {
        if (m.profileName && m.profileName.toLowerCase() !== 'self') {
          const rawKey = m.profileName.trim();
          const rawRel = m.personRelation || 'Family';
          const rawName = m.personName || rawKey;
          const cleanName = formatCleanName(rawRel, rawName);
          const label = cleanName ? `${rawRel}: ${cleanName}` : rawRel;
          const item = {
            key: rawKey,
            label,
            relation: rawRel,
            name: cleanName,
          };

          if (!list.some((existing) => isSameProfile(existing, item))) {
            list.push(item);
          }
        }
      });
    }

    return list;
  }, [selectedCustomer]);

  // Measurements Record resolution based on Self vs Family Member
  const targetProfileKey = orderTarget === 'self' ? 'self' : `${familyRelation} (${personName.trim()})`.toLowerCase();

  const savedRecord = selectedCustomer?.measurements?.find(m => {
    const mProf = (m.profileName || 'Self').trim().toLowerCase();
    const isTarget = orderTarget === 'self'
      ? (mProf === 'self')
      : (mProf === targetProfileKey || (personName.trim() && (m.personName?.toLowerCase() === personName.trim().toLowerCase() || mProf.includes(personName.trim().toLowerCase()))));
    return isTarget && (m.garmentType.toLowerCase().includes('shalwar') || m.garmentType.toLowerCase().includes('kameez'));
  }) || selectedCustomer?.measurements?.find(m => {
    const mProf = (m.profileName || 'Self').trim().toLowerCase();
    return orderTarget === 'self'
      ? (mProf === 'self')
      : (mProf === targetProfileKey || (personName.trim() && (m.personName?.toLowerCase() === personName.trim().toLowerCase() || mProf.includes(personName.trim().toLowerCase()))));
  });

  useEffect(() => {
    if (!isOpen) return;
    const target = initialCustomer || customers[0] || null;
    setSelectedCustomer(target);
    setOrderTarget('self');
    setFamilyRelation('Son');
    setPersonName('');
    setDueDate(new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]);
    setUseSavedMeasurements(Boolean(target?.measurements?.length));
    setAssignedStaffId('none');
    setWorkType('Full Order');
    setOrderNotes('');
    setItems([
      { id: 'item-1', garment: 'Shalwar Kameez', qty: 1, unitPrice: 1200, fabricDetails: '', forRelation: 'Self', forPersonName: '' }
    ]);
    setTotalAmount('1200');
    setAdvancePaid('0');
    setIsSubmitting(false);
  }, [isOpen, initialCustomer?.id]);

  // Recalculate total bill whenever items change
  const updateItemsTotal = (updatedItems: OrderGarmentItem[]) => {
    const sum = updatedItems.reduce((acc, i) => acc + (Number(i.qty || 1) * Number(i.unitPrice || 0)), 0);
    setTotalAmount(String(sum));
    setItems(updatedItems);
  };

  const handleAddGarmentQuick = (garmentId: string, defaultPrice: number) => {
    const forLabel = orderTarget === 'self' ? 'Self' : (personName.trim() ? `${familyRelation} (${personName.trim()})` : familyRelation);
    const existingIndex = items.findIndex(i => i.garment === garmentId && i.forRelation === forLabel);
    
    if (existingIndex >= 0) {
      const updated = [...items];
      updated[existingIndex].qty += 1;
      updateItemsTotal(updated);
    } else {
      const newItem: OrderGarmentItem = {
        id: `item-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        garment: garmentId,
        qty: 1,
        unitPrice: defaultPrice,
        fabricDetails: '',
        forRelation: forLabel,
        forPersonName: orderTarget === 'family' ? personName.trim() : ''
      };
      updateItemsTotal([...items, newItem]);
    }
  };

  const handleRemoveItem = (id: string) => {
    if (items.length <= 1) return;
    updateItemsTotal(items.filter(i => i.id !== id));
  };

  const handleItemGarmentChange = (id: string, newGarment: string) => {
    const opt = POPULAR_GARMENTS.find(g => g.id === newGarment);
    const updated = items.map(i => {
      if (i.id === id) {
        return { ...i, garment: newGarment, unitPrice: opt?.defaultPrice || i.unitPrice };
      }
      return i;
    });
    updateItemsTotal(updated);
  };

  const handleItemQtyChange = (id: string, qty: number) => {
    const updated = items.map(i => i.id === id ? { ...i, qty: Math.max(1, qty) } : i);
    updateItemsTotal(updated);
  };

  const handleItemPriceChange = (id: string, unitPrice: number) => {
    const updated = items.map(i => i.id === id ? { ...i, unitPrice: Math.max(0, unitPrice) } : i);
    updateItemsTotal(updated);
  };

  const handleItemFabricChange = (id: string, fabricDetails: string) => {
    setItems(prev => prev.map(i => i.id === id ? { ...i, fabricDetails } : i));
  };

  const handleAddDays = (days: number) => {
    setDueDate(new Date(Date.now() + days * 86400000).toISOString().split('T')[0]);
  };

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer) return;
    if (isSubmitting) return;

    try {
      setIsSubmitting(true);
      let measurementSummary = '';
      if (useSavedMeasurements && savedRecord) {
        const v = savedRecord.values;
        measurementSummary = `[Attached Measurements (${savedRecord.garmentType}, ${savedRecord.unit})]: Kameez L: ${v.kameezLength || '-'}, Chest: ${v.chest || '-'}, Waist: ${v.waist || '-'}, Sleeve: ${v.sleeveLength || '-'}, Shalwar L: ${v.shalwarLength || '-'}, Bottom: ${v.bottom || '-'}`;
      }

      // Format relation tag
      const forWhomTag = orderTarget === 'self' 
        ? '[Order For: Self]' 
        : `[Order For: ${familyRelation}${personName.trim() ? ` - ${personName.trim()}` : ''}]`;

      // Summary garment string (e.g., "Shalwar Kameez (x2), Waistcoat")
      const garmentSummary = items.map(i => {
        const rel = i.forRelation && i.forRelation !== 'Self' ? ` (${i.forRelation})` : '';
        return `${i.garment}${rel}${i.qty > 1 ? ` x${i.qty}` : ''}`;
      }).join(', ');

      const fabricSummary = items
        .map(i => i.fabricDetails ? `${i.garment}: ${i.fabricDetails}` : '')
        .filter(Boolean)
        .join(' | ') || 'Customer Fabric';

      const total = Math.max(0, parseFloat(totalAmount) || 0);
      const advance = Math.min(total, Math.max(0, parseFloat(advancePaid) || 0));
      const combinedNotes = orderNotes.trim();

      await onConfirmOrder(selectedCustomer.id, {
        item: garmentSummary,
        fabric: fabricSummary,
        dueDate,
        priority,
        notes: combinedNotes,
        totalAmount: total,
        advancePaid: advance,
        paymentMethod,
        usedSavedMeasurements: useSavedMeasurements,
        measurementSummary,
        assignedStaffId: assignedStaffId === 'none' ? undefined : assignedStaffId,
        workType,
        items: items,
      });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  const remainingBalance = Math.max(0, (parseFloat(totalAmount) || 0) - (parseFloat(advancePaid) || 0));

  const getGarmentDisplay = (id: string) => {
    const found = POPULAR_GARMENTS.find(g => g.id === id);
    if (found) return isUrdu ? found.urdu : isRoman ? found.roman : found.label;
    return translateGarmentList(id, tr);
  };

  const getWorkTypeLabel = (wt: StaffWorkType): string => {
    switch (wt) {
      case 'Full Order': return tr('Full Order', 'مکمل آرڈر', 'Mukammal Order');
      case 'Cutting': return tr('Cutting', 'کٹنگ', 'Cutting');
      case 'Stitching': return tr('Stitching', 'سلائی', 'Silai');
      case 'Finishing': return tr('Finishing', 'فنشنگ / کاج بٹن', 'Finishing');
      case 'Pressing': return tr('Pressing', 'پریس / استری', 'Pressing');
      case 'Embroidery': return tr('Embroidery', 'کڑھائی', 'Kadhai');
      case 'Alteration': return tr('Alteration', 'آلٹریشن / مرمت', 'Alteration');
      default: return wt;
    }
  };

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 overflow-y-auto bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200 my-auto">
        
        {/* Header - HABIB FABRICS Navy Theme */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-slate-100 bg-[#EEF3F9] shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#0B1F3A] text-white flex items-center justify-center shadow-xs">
              <Scissors className="w-4 h-4 sm:w-5 sm:h-5 text-[#E4B334]" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-[#0B1F3A]">
                {tr('New Tailored Order', 'نیا سلائی آرڈر', 'Naya Silai Order')}
              </h2>
              <p className="text-[11px] sm:text-xs text-slate-500">
                {tr('Record customer order, family details, and measurements', 'کسٹمر کا آرڈر، کپڑوں کی تفصیل اور ناپ منسلک کریں', 'Customer ka order, kapre ki tafseel aur naap shamil karein')}
              </p>
            </div>
          </div>
          <button 
            onClick={onClose} 
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/50 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body - Scrollable */}
        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 text-sm">
          
          {/* Customer Selection / Info Card */}
          <div className="p-3.5 rounded-xl bg-[#F7F6F2] border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#0B1F3A] text-[#E4B334] border border-[#C89214]/40 flex items-center justify-center font-bold text-sm shrink-0">
                {selectedCustomer ? selectedCustomer.name.charAt(0).toUpperCase() : <User className="w-4 h-4" />}
              </div>
              <div>
                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">
                  {tr('Customer Profile', 'کسٹمر پروفائل', 'Customer Profile')}
                </span>
                <p className="text-sm font-bold text-[#0B1F3A] flex items-center gap-2">
                  <span>{selectedCustomer ? selectedCustomer.name : tr('No customer selected', 'کوئی کسٹمر منتخب نہیں', 'Koi customer select nahi')}</span>
                  {selectedCustomer && (
                    <span className="text-[11px] font-mono font-bold text-slate-700 bg-slate-200/80 px-1.5 py-0.5 rounded border border-slate-300">
                      {formatCustomerCode(selectedCustomer.customerNumber || selectedCustomer.id)}
                    </span>
                  )}
                </p>
                {selectedCustomer && (
                  <p dir="ltr" className="text-xs font-mono text-[#B8860B] font-semibold flex items-center gap-1">
                    <Phone className="w-3 h-3" />{selectedCustomer.mobile}
                  </p>
                )}
              </div>
            </div>

            {customers.length > 1 && (
              <div className="sm:w-64">
                <select
                  value={selectedCustomer?.id || ''}
                  onChange={e => {
                    const found = customers.find(c => c.id === e.target.value);
                    if (found) setSelectedCustomer(found);
                  }}
                  className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold focus:border-[#0B1F3A] outline-hidden"
                >
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>
                      [{formatCustomerCode(c.customerNumber || c.id)}] {c.name} ({c.mobile})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* ========================================================= */}
          {/* ORDER FOR: SELF VS FAMILY MEMBER */}
          {/* ========================================================= */}
          <div className="p-4 rounded-xl bg-white border border-slate-200/90 shadow-2xs space-y-3">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-800">
              {tr('Who is this order for?', 'یہ آرڈر کس کے لیے ہے؟', 'Yeh order kis ke liye hai?')}
            </label>

            {/* Clean Segmented Toggle */}
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setOrderTarget('self');
                  setPersonName('');
                }}
                className={`py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  orderTarget === 'self'
                    ? 'bg-[#EEF3F9] border-[#0B1F3A] text-[#0B1F3A] shadow-2xs'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <User className="w-4 h-4" />
                <span>{tr('Self (Customer)', 'اپنا (کسٹمر خود)', 'Khud (Customer)')}</span>
              </button>

              <button
                type="button"
                onClick={() => setOrderTarget('family')}
                className={`py-2.5 px-3 rounded-xl border text-xs sm:text-sm font-bold transition-all flex items-center justify-center gap-2 cursor-pointer ${
                  orderTarget === 'family'
                    ? 'bg-[#EEF3F9] border-[#0B1F3A] text-[#0B1F3A] shadow-2xs'
                    : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Users className="w-4 h-4" />
                <span>{tr('Family Member / Relative', 'فیملی ممبر / رشتہ دار', 'Family Member / Rishtedar')}</span>
              </button>
            </div>

            {/* Family Relation Selector & Person Name */}
            {orderTarget === 'family' && (
              <div className="pt-2 border-t border-slate-100 space-y-3 animate-in fade-in duration-150">
                {/* Saved Family Member Quick Chips */}
                {savedFamilyProfiles.length > 0 && (
                  <div className="space-y-1.5 pb-1">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
                      {tr(
                        `Saved Family Profiles for ${selectedCustomer?.name}:`,
                        `${selectedCustomer?.name} کے محفوظ فیملی پروفائلز:`,
                        `${selectedCustomer?.name} ke mehfooz family profiles:`
                      )}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {savedFamilyProfiles.map((f) => {
                        const isSelected = familyRelation.toLowerCase() === f.relation.toLowerCase() && personName.trim().toLowerCase() === f.name.trim().toLowerCase();
                        return (
                          <button
                            key={f.key}
                            type="button"
                            onClick={() => {
                              setFamilyRelation(f.relation);
                              setPersonName(f.name);
                            }}
                            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs ${
                              isSelected
                                ? 'bg-[#0B1F3A] text-white ring-2 ring-[#C89214]/50'
                                : 'bg-[#F7F6F2] border border-slate-300 text-[#0B1F3A] hover:bg-[#FDF9EE] hover:border-[#C89214]/50'
                            }`}
                          >
                            <span>👤 {translateRelation(f.relation, tr)}: {f.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div>
                  <span className="text-xs font-semibold text-slate-600 mb-1.5 block">
                    {tr('Select Relation:', 'رشتہ منتخب کریں:', 'Rishta muntakhib karein:')}
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                    {FAMILY_RELATIONS.map(rel => (
                      <button
                        type="button"
                        key={rel.id}
                        onClick={() => setFamilyRelation(rel.id)}
                        className={`py-1.5 px-2.5 rounded-lg border text-xs font-semibold transition-all cursor-pointer ${
                          familyRelation === rel.id
                            ? 'bg-[#0B1F3A] text-white border-[#0B1F3A] shadow-2xs font-bold'
                            : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        {isUrdu ? rel.urdu : isRoman ? rel.roman : rel.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                  <span className="text-xs font-bold text-slate-700 shrink-0">
                    {tr(
                      `${familyRelation}'s Name:`,
                      `${translateRelation(familyRelation, tr)} کا نام:`,
                      `${translateRelation(familyRelation, tr)} ka naam:`
                    )}
                  </span>
                  <input
                    type="text"
                    value={personName}
                    onChange={e => setPersonName(e.target.value)}
                    placeholder={tr(
                      `e.g. ${familyRelation}'s name (Ali, Ahmed...)`,
                      'مثلاً: علی، احمد...',
                      'Maslan: Ali, Ahmed...'
                    )}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-300 rounded-lg text-xs font-semibold focus:border-[#0B1F3A] focus:bg-white outline-hidden"
                  />
                </div>

                {/* Live Measurement Detection Status */}
                {savedRecord ? (
                  <div className="p-2.5 rounded-lg bg-[#FDF9EE] border border-[#C89214]/40 text-xs text-[#0B1F3A] flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#B8860B] shrink-0" />
                      <span>
                        {tr(
                          `Saved measurements found for ${personName || familyRelation} (${savedRecord.garmentType}): Length ${savedRecord.values?.kameezLength || savedRecord.values?.length || '—'}", Chest ${savedRecord.values?.chest || savedRecord.values?.chaati || '—'}"`,
                          `${personName || translateRelation(familyRelation, tr)} کا محفوظ ناپ موجود ہے (${translateGarmentList(savedRecord.garmentType, tr)}): لمبائی ${savedRecord.values?.kameezLength || savedRecord.values?.length || '—'}، چھاتی ${savedRecord.values?.chest || savedRecord.values?.chaati || '—'}`,
                          `${personName || translateRelation(familyRelation, tr)} ka mehfooz naap maujood hai (${translateGarmentList(savedRecord.garmentType, tr)}): Lambai ${savedRecord.values?.kameezLength || savedRecord.values?.length || '—'}, Chaati ${savedRecord.values?.chest || savedRecord.values?.chaati || '—'}`
                        )}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="p-2.5 rounded-lg bg-slate-100 border border-slate-200 text-xs text-slate-600 flex items-center gap-1.5">
                    <span>
                      {tr(
                        `ℹ️ No specific measurements saved yet for ${personName || familyRelation}. You can record them in customer measurements.`,
                        `ℹ️ ${personName || translateRelation(familyRelation, tr)} کا ناپ ابھی محفوظ نہیں ہے۔ آپ ناپ کے حصے میں درج کر سکتے ہیں۔`,
                        `ℹ️ ${personName || translateRelation(familyRelation, tr)} ka naap abhi mehfooz nahi hai. Aap naap section mein darj kar sakte hain.`
                      )}
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ========================================================= */}
          {/* QUICK GARMENT SELECTOR & ITEMS TABLE */}
          {/* ========================================================= */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <ShoppingBag className="w-4 h-4 text-[#0B1F3A]" />
                <span>{tr('Select Garments & Items', 'لباس اور آئٹمز منتخب کریں', 'Libas aur Items Muntakhib Karein')}</span>
              </label>
              <span className="text-xs font-semibold text-slate-500">
                {tr('Click any garment to add', 'شامل کرنے کے لیے کلک کریں', 'Shamil karne ke liye click karein')}
              </span>
            </div>

            {/* Quick Garment Chips */}
            <div className="flex flex-wrap gap-1.5">
              {POPULAR_GARMENTS.map(g => (
                <button
                  type="button"
                  key={g.id}
                  onClick={() => handleAddGarmentQuick(g.id, g.defaultPrice)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-[#EEF3F9] hover:border-[#0B1F3A]/30 hover:text-[#0B1F3A] text-xs font-semibold text-slate-700 transition active:scale-95 cursor-pointer shadow-2xs"
                >
                  <span>{g.icon}</span>
                  <span>{isUrdu ? g.urdu : isRoman ? g.roman : g.label}</span>
                  <span dir="ltr" className="text-[10px] text-slate-400 font-mono">Rs.{g.defaultPrice}</span>
                </button>
              ))}
            </div>

            {/* Items List Table */}
            <div className="space-y-2 pt-1">
              {items.map((item, idx) => (
                <div key={item.id} className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2 shadow-2xs">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-5 h-5 rounded-full bg-[#0B1F3A] text-[#E4B334] text-[10px] font-bold flex items-center justify-center shrink-0">
                        {idx + 1}
                      </span>
                      <span className="text-xs font-bold text-slate-900">{getGarmentDisplay(item.garment)}</span>
                      {item.forRelation && item.forRelation !== 'Self' && (
                        <span className="text-[10px] font-bold bg-blue-100 text-blue-800 px-1.5 py-0.2 rounded">
                          {item.forRelation}
                        </span>
                      )}
                    </div>
                    {items.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveItem(item.id)}
                        className="text-rose-500 hover:text-rose-700 p-1 rounded-md cursor-pointer"
                        title={tr('Remove item', 'آئٹم ہٹائیں', 'Item hatayein')}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                    {/* Garment Selector */}
                    <div className="sm:col-span-5">
                      <select
                        value={item.garment}
                        onChange={e => handleItemGarmentChange(item.id, e.target.value)}
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-semibold focus:border-[#0B1F3A] outline-hidden"
                      >
                        {POPULAR_GARMENTS.map(g => (
                          <option key={g.id} value={g.id}>{isUrdu ? g.urdu : isRoman ? g.roman : g.label}</option>
                        ))}
                      </select>
                    </div>

                    {/* Qty */}
                    <div className="sm:col-span-2">
                      <input
                        type="number"
                        min="1"
                        value={item.qty}
                        onChange={e => handleItemQtyChange(item.id, parseInt(e.target.value) || 1)}
                        placeholder={tr('Qty', 'تعداد', 'Tadaad')}
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-bold text-center font-mono"
                      />
                    </div>

                    {/* Rate */}
                    <div className="sm:col-span-2">
                      <input
                        type="number"
                        min="0"
                        value={item.unitPrice}
                        onChange={e => handleItemPriceChange(item.id, parseFloat(e.target.value) || 0)}
                        placeholder={tr('Rate (Rs)', 'ریٹ (روپے)', 'Rate (Rs)')}
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-bold text-center font-mono text-[#0B1F3A]"
                      />
                    </div>

                    {/* Fabric Note */}
                    <div className="sm:col-span-3">
                      <input
                        type="text"
                        value={item.fabricDetails}
                        onChange={e => handleItemFabricChange(item.id, e.target.value)}
                        placeholder={tr('Fabric / Color details...', 'کپڑا یا رنگ کی تفصیل...', 'Kapra / rang ki tafseel...')}
                        className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Saved Measurement Bar */}
          {savedRecord && (
            <div className="p-3 rounded-xl bg-[#FDF9EE] border border-[#C89214]/40 flex items-center justify-between">
              <label className="flex items-center gap-2 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={useSavedMeasurements} 
                  onChange={e => setUseSavedMeasurements(e.target.checked)} 
                  className="w-4 h-4 text-[#0B1F3A] rounded cursor-pointer accent-[#0B1F3A]"
                />
                <span className="text-xs sm:text-sm font-bold text-[#0B1F3A] flex items-center gap-1.5">
                  <Ruler className="w-4 h-4 text-[#B8860B]" />
                  {tr(
                    `Use Saved Measurements (${savedRecord.garmentType})`,
                    `محفوظ شدہ ناپ منسلک کریں (${translateGarmentList(savedRecord.garmentType, tr)})`,
                    `Mehfooz Naap Istemal Karein (${translateGarmentList(savedRecord.garmentType, tr)})`
                  )}
                </span>
              </label>
              <span className="text-[11px] font-semibold text-[#0B1F3A] bg-white px-2 py-0.5 rounded shadow-2xs">
                {savedRecord.unit === 'CM' ? tr('CM', 'سینٹی میٹر', 'CM') : tr('Inches', 'انچ', 'Inches')}
              </span>
            </div>
          )}

          {/* ========================================================= */}
          {/* PRICING & PAYMENT */}
          {/* ========================================================= */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('Total Order Bill (Rs.) *', 'کل بل (روپے) *', 'Kul Bill (Rs.) *')}
                </label>
                <input 
                  required 
                  type="number" 
                  min="0" 
                  value={totalAmount} 
                  onChange={e => setTotalAmount(e.target.value)} 
                  className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm font-black text-[#0B1F3A] focus:border-[#0B1F3A] outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('Advance Deposit (Rs.)', 'ایڈوانس رقم (روپے)', 'Advance Raqam (Rs.)')}
                </label>
                <input 
                  type="number" 
                  min="0" 
                  max={totalAmount} 
                  value={advancePaid} 
                  onChange={e => setAdvancePaid(e.target.value)} 
                  className="w-full px-3.5 py-2 bg-white border border-slate-300 rounded-xl text-sm font-bold text-emerald-700 focus:border-[#0B1F3A] outline-hidden"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  {tr('Remaining Balance', 'بقایا رقم', 'Baqaya Raqam')}
                </label>
                <div dir="ltr" className="px-3.5 py-2 bg-white border border-slate-200 rounded-xl text-sm font-extrabold text-[#A6770C] font-sans">
                  Rs. {remainingBalance.toLocaleString()}
                </div>
              </div>
            </div>

            {parseFloat(advancePaid) > 0 && (
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-200">
                <span className="text-xs font-bold text-slate-700">{tr('Advance Received Via:', 'طریقہ ادائیگی:', 'Adaigi Ka Tariqa:')}</span>
                {(['Cash', 'EasyPaisa', 'JazzCash', 'Bank Transfer'] as const).map(m => (
                  <button 
                    type="button" 
                    key={m} 
                    onClick={() => setPaymentMethod(m)} 
                    className={`text-xs px-3 py-1 rounded-lg font-semibold transition-all cursor-pointer ${
                      paymentMethod === m 
                        ? 'bg-[#0B1F3A] text-white shadow-2xs font-bold' 
                        : 'bg-white border border-slate-200 hover:bg-slate-100 text-slate-700'
                    }`}
                  >
                    {translatePaymentMethod(m, tr)}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Delivery Date & Priority */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                <Calendar className="w-3.5 h-3.5 inline mr-1 text-[#0B1F3A]" />{tr('Target Delivery Date *', 'واپسی / ڈیلیوری تاریخ *', 'Delivery Date *')}
              </label>
              <input 
                required 
                type="date" 
                value={dueDate} 
                onChange={e => setDueDate(e.target.value)} 
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold focus:border-[#0B1F3A] outline-hidden"
              />
              <div className="flex items-center gap-1.5 mt-1.5">
                <button
                  type="button"
                  onClick={() => handleAddDays(3)}
                  className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                >
                  {tr('+3 Days', '+3 دن', '+3 Din')}
                </button>
                <button
                  type="button"
                  onClick={() => handleAddDays(7)}
                  className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#EEF3F9] hover:bg-[#DDE7F3] text-[#0B1F3A] cursor-pointer"
                >
                  {tr('+7 Days (1 Week)', '+7 دن (1 ہفتہ)', '+7 Din (1 Hafta)')}
                </button>
                <button
                  type="button"
                  onClick={() => handleAddDays(14)}
                  className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                >
                  {tr('+14 Days', '+14 دن', '+14 Din')}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                <Clock className="w-3.5 h-3.5 inline mr-1 text-[#0B1F3A]" />{tr('Production Priority', 'آرڈر ترجیح', 'Order Tarjeeh')}
              </label>
              <select 
                value={priority} 
                onChange={e => setPriority(e.target.value as any)} 
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold focus:border-[#0B1F3A] outline-hidden"
              >
                <option value="Standard">{tr('Standard', 'عام', 'Aam (Standard)')}</option>
                <option value="Rush / Urgent">{tr('Rush / Urgent', 'ارجنٹ (فوری)', 'Urgent / Fauri')}</option>
              </select>
            </div>
          </div>

          {/* Worker / Staff Assignment (Always visible so Worker names show while taking an order) */}
          {(() => {
            const activeWorkers = (staff || []).filter(
              (s) => s.active && s.roleType !== 'cashier' && s.roleType !== 'inventory_staff' && !['POS Cashier', 'Inventory Staff'].includes(s.role)
            );
            return (
              <div className="p-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-[#0B1F3A]" />
                    <span className="text-xs font-bold text-slate-900">
                      {tr('Assign Worker', 'ورکر کو آرڈر تفویض کریں', 'Worker Ko Order Dein')}
                    </span>
                  </div>
                  {activeWorkers.length > 0 && (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                      {activeWorkers.length} {tr('Workers', 'ورکرز', 'Workers')}
                    </span>
                  )}
                </div>

                {activeWorkers.length > 0 ? (
                  <>
                    {/* Quick 1-Tap Worker Name Buttons */}
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setAssignedStaffId('none')}
                        className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                          assignedStaffId === 'none'
                            ? 'bg-[#0B1F3A] text-white border-[#0B1F3A] shadow-2xs'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        {tr('Self (Owner)', 'خود (مالک)', 'Khud (Owner)')}
                      </button>
                      {activeWorkers.map((w) => {
                        const selected = assignedStaffId === w.id;
                        return (
                          <button
                            key={w.id}
                            type="button"
                            onClick={() => setAssignedStaffId(w.id)}
                            className={`px-2.5 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer flex items-center gap-1.5 ${
                              selected
                                ? 'bg-[#075B3A] text-white border-[#075B3A] shadow-2xs'
                                : 'bg-white text-[#0B1F3A] border-slate-200 hover:border-[#0B1F3A]/40'
                            }`}
                          >
                            <span>👷 {w.name}</span>
                            {w.role && <span className={`text-[10px] ${selected ? 'text-emerald-100' : 'text-slate-400'}`}>({w.role})</span>}
                          </button>
                        );
                      })}
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3 pt-1">
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          {tr('Selected Worker', 'منتخب ورکر', 'Muntakhib Worker')}
                        </label>
                        <select 
                          value={assignedStaffId} 
                          onChange={e => setAssignedStaffId(e.target.value)} 
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-[#0B1F3A]"
                        >
                          <option value="none">{tr('None — I will do it myself', 'کوئی نہیں — میں خود سلائی کروں گا', 'Koi nahi — khud silai karunga')}</option>
                          {activeWorkers.map(s => (
                            <option key={s.id} value={s.id}>{s.name} · {s.role}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                          {tr('Work Type', 'کام کی نوعیت', 'Kaam Ki Qisam')}
                        </label>
                        <select 
                          value={workType} 
                          onChange={e => setWorkType(e.target.value as StaffWorkType)} 
                          className="w-full px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold"
                        >
                          {(['Full Order', 'Cutting', 'Stitching', 'Finishing', 'Pressing', 'Embroidery', 'Alteration'] as StaffWorkType[]).map((wt) => (
                            <option key={wt} value={wt}>{getWorkTypeLabel(wt)}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </>
                ) : (
                  <p className="text-[11px] text-slate-500">
                    {tr('No workers added yet. Add workers with mobile & PIN in Settings → Workers.', 'ابھی کوئی ورکر شامل نہیں۔ سیٹنگز ← ورکرز میں موبائل اور پن سے ورکر شامل کریں۔', 'Abhi koi worker add nahi. Settings -> Workers men mobile aur PIN se worker banayein.')}
                  </p>
                )}
              </div>
            );
          })()}

          {/* Notes & Special Instructions */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              {tr('Fitting & Design Notes', 'فٹنگ اور ڈیزائن نوٹس', 'Fitting aur Design Notes')}
            </label>
            <textarea 
              rows={2} 
              value={orderNotes} 
              onChange={e => setOrderNotes(e.target.value)} 
              placeholder={tr('Special cuts, collar thickness, cuff style, pocket preferences...', 'کالر، پٹی، کف، پاکٹ یا چمک سلائی کی تفصیل...', 'Collar, patti, cuff, pocket ya silai ki tafseel...')}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs resize-none focus:border-[#0B1F3A] focus:bg-white outline-hidden"
            />
          </div>

          </div>

          {/* Sticky Actions Bottom Bar (Always visible & responsive on mobile) */}
          <div className="sticky bottom-0 bg-white/95 backdrop-blur-md p-3.5 sm:p-4 border-t border-slate-200 flex items-center justify-between gap-3 shrink-0 mt-auto shadow-xs">
            <div className="min-w-0">
              <span className="text-[10px] text-slate-500 uppercase font-bold tracking-wider block">
                {tr('Total / Balance', 'کل بل / بقایا', 'Kul Bill / Baqaya')}
              </span>
              <div className="flex items-baseline gap-1.5 truncate">
                <span dir="ltr" className="font-extrabold text-slate-900 text-sm sm:text-base">Rs. {Number(totalAmount || 0).toLocaleString()}</span>
                {remainingBalance > 0 && (
                  <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200/60 hidden xs:inline">
                    {tr('Bal:', 'بقایا:', 'Baqaya:')} <span dir="ltr">Rs. {remainingBalance.toLocaleString()}</span>
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button 
                type="button" 
                onClick={onClose} 
                className="px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl border border-slate-200 text-xs font-semibold hover:bg-slate-50 transition cursor-pointer"
              >
                {t('action.cancel', 'Cancel')}
              </button>
              <button 
                type="submit" 
                disabled={isSubmitting || !selectedCustomer}
                className="inline-flex items-center gap-1.5 sm:gap-2 px-4 sm:px-6 py-2 sm:py-2.5 rounded-xl bg-[#0B1F3A] hover:bg-[#071529] disabled:bg-slate-400 disabled:cursor-not-allowed text-white font-bold text-xs sm:text-sm shadow-md transition-all active:scale-95 cursor-pointer border border-[#C89214]/40"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 text-white animate-spin" />
                    <span>{tr('Recording...', 'محفوظ ہو رہا ہے...', 'Save ho raha hai...')}</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-[#E4B334]" />
                    <span>{tr('Record Order', 'آرڈر محفوظ کریں', 'Order Save Karein')}</span>
                  </>
                )}
              </button>
            </div>
          </div>

        </form>
      </div>
    </div>
  );
};
