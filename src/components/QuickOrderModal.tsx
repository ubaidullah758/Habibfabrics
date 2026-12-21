import React, { useEffect, useState } from 'react';
import {
  X,
  Scissors,
  CheckCircle2,
  Ruler,
  Trash2,
  Loader2,
  Plus,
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
    paymentMethod?: 'Cash' | 'EasyPaisa' | 'JazzCash' | 'Bank Transfer';
    usedSavedMeasurements?: boolean;
    measurementSummary?: string;
    assignedStaffId?: string;
    workType: StaffWorkType;
    inventoryItemId?: string;
    inventoryMeters?: number;
    items?: OrderGarmentItem[];
  }) => Promise<void> | void;
}

const FAMILY_RELATIONS = [
  { id: 'Son', label: 'Son', urdu: 'بیٹا', roman: 'Beta' },
  { id: 'Brother', label: 'Brother', urdu: 'بھائی', roman: 'Bhai' },
  { id: 'Father', label: 'Father', urdu: 'والد', roman: 'Walid' },
  { id: 'Nephew', label: 'Nephew', urdu: 'بھتیجا', roman: 'Bhatija' },
  { id: 'Uncle', label: 'Uncle', urdu: 'چچا / ماموں', roman: 'Chacha / Mamoon' },
  { id: 'Friend', label: 'Friend', urdu: 'دوست', roman: 'Dost' },
  { id: 'Other', label: 'Other', urdu: 'دیگر', roman: 'Deegar' },
];

const POPULAR_GARMENTS = [
  { id: 'Shalwar Kameez', label: 'Shalwar Kameez', urdu: 'شلوار قمیض', roman: 'Shalwar Kameez', defaultPrice: 1200 },
  { id: 'Shalwar Kameez (With Lining)', label: 'With Lining', urdu: 'مع استر', roman: 'Astar', defaultPrice: 1600 },
  { id: 'Kurta Pajama', label: 'Kurta Pajama', urdu: 'کُرتا پاجامہ', roman: 'Kurta Pajama', defaultPrice: 1000 },
  { id: 'Waistcoat', label: 'Waistcoat', urdu: 'واسکٹ', roman: 'Waistcoat', defaultPrice: 800 },
  { id: 'Trouser / Pant', label: 'Trouser / Pant', urdu: 'پینٹ / ٹراؤزر', roman: 'Pant / Trouser', defaultPrice: 700 },
  { id: 'Formal Shirt', label: 'Formal Shirt', urdu: 'فارمل شرٹ', roman: 'Formal Shirt', defaultPrice: 600 },
  { id: 'Sherwani / Prince Coat', label: 'Sherwani', urdu: 'شیروانی', roman: 'Sherwani', defaultPrice: 3500 },
  { id: 'Coat Suit (2-Piece / 3-Piece)', label: 'Coat Suit', urdu: 'کوٹ سوٹ', roman: 'Coat Suit', defaultPrice: 4500 },
  { id: 'Alteration / Fitting', label: 'Alteration', urdu: 'آلٹریشن', roman: 'Alteration', defaultPrice: 300 },
];

function getInitials(name?: string): string {
  const clean = (name || '').trim();
  if (!clean) return 'C';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
}

export const QuickOrderModal: React.FC<QuickOrderModalProps> = ({
  isOpen,
  onClose,
  customer: initialCustomer,
  customers = [],
  staff,
  onConfirmOrder,
}) => {
  const { isUrdu, isRoman, isRTL, tr, t } = useLanguage();
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(initialCustomer);
  const [orderTarget, setOrderTarget] = useState<'self' | 'family'>('self');
  const [familyRelation, setFamilyRelation] = useState<string>('Son');
  const [personName, setPersonName] = useState<string>('');
  const [items, setItems] = useState<OrderGarmentItem[]>([
    { id: 'item-1', garment: 'Shalwar Kameez', qty: 1, unitPrice: 1200, fabricDetails: '', forRelation: 'Self', forPersonName: '' },
  ]);
  const [totalAmount, setTotalAmount] = useState('1200');
  const [advancePaid, setAdvancePaid] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<'Cash' | 'EasyPaisa' | 'JazzCash' | 'Bank Transfer'>('Cash');
  const [dueDate, setDueDate] = useState('');
  const [priority, setPriority] = useState<'Standard' | 'Rush / Urgent'>('Standard');
  const [orderNotes, setOrderNotes] = useState('');
  const [useSavedMeasurements, setUseSavedMeasurements] = useState(false);
  const [assignedStaffId, setAssignedStaffId] = useState('none');
  const [workType, setWorkType] = useState<StaffWorkType>('Full Order');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const savedFamilyProfiles = React.useMemo(() => {
    if (!selectedCustomer) return [];
    const list: { key: string; relation: string; name: string }[] = [];

    const formatCleanName = (relation?: string, name?: string) => {
      const rel = (relation || 'Family').trim();
      let nm = (name || '').trim();
      if (rel && nm.toLowerCase().startsWith(rel.toLowerCase())) {
        const stripped = nm.slice(rel.length).replace(/^[:\s\-()]+/, '').replace(/[)]+$/, '').trim();
        if (stripped) nm = stripped;
      }
      return nm || rel;
    };

    const norm = (s?: string) => (s || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const isSame = (a: { relation?: string; name?: string }, b: { relation?: string; name?: string }) =>
      norm(a.name) && norm(a.name) === norm(b.name) && (!norm(a.relation) || !norm(b.relation) || norm(a.relation) === norm(b.relation));

    (selectedCustomer.familyMembers || []).forEach((f) => {
      const rel = (f.relation || 'Family').trim();
      const name = formatCleanName(rel, f.name);
      const item = { key: `${rel}-${name}`, relation: rel, name };
      if (!list.some((x) => isSame(x, item))) list.push(item);
    });

    (selectedCustomer.measurements || []).forEach((m) => {
      if (m.profileName && m.profileName.toLowerCase() !== 'self') {
        const rel = m.personRelation || 'Family';
        const name = formatCleanName(rel, m.personName || m.profileName);
        const item = { key: m.profileName, relation: rel, name };
        if (!list.some((x) => isSame(x, item))) list.push(item);
      }
    });

    return list;
  }, [selectedCustomer]);

  const targetProfileKey = orderTarget === 'self' ? 'self' : `${familyRelation} (${personName.trim()})`.toLowerCase();

  const savedRecord =
    selectedCustomer?.measurements?.find((m) => {
      const mProf = (m.profileName || 'Self').trim().toLowerCase();
      const match =
        orderTarget === 'self'
          ? mProf === 'self'
          : mProf === targetProfileKey ||
            (personName.trim() &&
              (m.personName?.toLowerCase() === personName.trim().toLowerCase() ||
                mProf.includes(personName.trim().toLowerCase())));
      return match && (m.garmentType.toLowerCase().includes('shalwar') || m.garmentType.toLowerCase().includes('kameez'));
    }) ||
    selectedCustomer?.measurements?.find((m) => {
      const mProf = (m.profileName || 'Self').trim().toLowerCase();
      return orderTarget === 'self'
        ? mProf === 'self'
        : mProf === targetProfileKey ||
            (personName.trim() &&
              (m.personName?.toLowerCase() === personName.trim().toLowerCase() ||
                mProf.includes(personName.trim().toLowerCase())));
    });

  useEffect(() => {
    if (!isOpen) return;
    const target = initialCustomer || customers[0] || null;
    setSelectedCustomer(target);
    setOrderTarget('self');
    setFamilyRelation('Son');
    setPersonName('');
    setDueDate(new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0]);
    setPriority('Standard');
    setUseSavedMeasurements(Boolean(target?.measurements?.length));
    setAssignedStaffId('none');
    setWorkType('Full Order');
    setOrderNotes('');
    setItems([
      { id: 'item-1', garment: 'Shalwar Kameez', qty: 1, unitPrice: 1200, fabricDetails: '', forRelation: 'Self', forPersonName: '' },
    ]);
    setTotalAmount('1200');
    setAdvancePaid('0');
    setPaymentMethod('Cash');
    setIsSubmitting(false);
  }, [isOpen, initialCustomer?.id]);

  const updateItemsTotal = (updated: OrderGarmentItem[]) => {
    const sum = updated.reduce((acc, i) => acc + Number(i.qty || 1) * Number(i.unitPrice || 0), 0);
    setTotalAmount(String(sum));
    setItems(updated);
  };

  const handleAddGarmentQuick = (garmentId: string, defaultPrice: number) => {
    const forLabel =
      orderTarget === 'self'
        ? 'Self'
        : personName.trim()
          ? `${familyRelation} (${personName.trim()})`
          : familyRelation;
    const existingIndex = items.findIndex((i) => i.garment === garmentId && i.forRelation === forLabel);
    if (existingIndex >= 0) {
      const updated = [...items];
      updated[existingIndex] = { ...updated[existingIndex], qty: updated[existingIndex].qty + 1 };
      updateItemsTotal(updated);
    } else {
      updateItemsTotal([
        ...items,
        {
          id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          garment: garmentId,
          qty: 1,
          unitPrice: defaultPrice,
          fabricDetails: '',
          forRelation: forLabel,
          forPersonName: orderTarget === 'family' ? personName.trim() : '',
        },
      ]);
    }
  };

  const handleRemoveItem = (id: string) => {
    if (items.length <= 1) return;
    updateItemsTotal(items.filter((i) => i.id !== id));
  };

  const handleItemGarmentChange = (id: string, newGarment: string) => {
    const opt = POPULAR_GARMENTS.find((g) => g.id === newGarment);
    updateItemsTotal(
      items.map((i) => (i.id === id ? { ...i, garment: newGarment, unitPrice: opt?.defaultPrice ?? i.unitPrice } : i))
    );
  };

  const handleItemQtyChange = (id: string, qty: number) => {
    updateItemsTotal(items.map((i) => (i.id === id ? { ...i, qty: Math.max(1, qty) } : i)));
  };

  const handleItemPriceChange = (id: string, unitPrice: number) => {
    updateItemsTotal(items.map((i) => (i.id === id ? { ...i, unitPrice: Math.max(0, unitPrice) } : i)));
  };

  const handleItemFabricChange = (id: string, fabricDetails: string) => {
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, fabricDetails } : i)));
  };

  const handleAddDays = (days: number) => {
    setDueDate(new Date(Date.now() + days * 86400000).toISOString().split('T')[0]);
  };

  if (!isOpen) return null;

  const activeWorkers = (staff || []).filter(
    (s) =>
      s.active &&
      s.roleType !== 'cashier' &&
      s.roleType !== 'inventory_staff' &&
      !['POS Cashier', 'Inventory Staff'].includes(s.role)
  );

  const numericTotal = Math.max(0, parseFloat(totalAmount) || 0);
  const numericAdvance = Math.min(numericTotal, Math.max(0, parseFloat(advancePaid) || 0));
  const remainingBalance = Math.max(0, numericTotal - numericAdvance);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCustomer || isSubmitting) return;
    try {
      setIsSubmitting(true);
      let measurementSummary = '';
      if (useSavedMeasurements && savedRecord) {
        const v = savedRecord.values;
        measurementSummary = `[Attached Measurements (${savedRecord.garmentType}, ${savedRecord.unit})]: Kameez L: ${v.kameezLength || '-'}, Chest: ${v.chest || '-'}, Waist: ${v.waist || '-'}, Sleeve: ${v.sleeveLength || '-'}, Shalwar L: ${v.shalwarLength || '-'}, Bottom: ${v.bottom || '-'}`;
      }

      const garmentSummary = items
        .map((i) => {
          const rel = i.forRelation && i.forRelation !== 'Self' ? ` (${i.forRelation})` : '';
          return `${i.garment}${rel}${i.qty > 1 ? ` x${i.qty}` : ''}`;
        })
        .join(', ');

      const fabricSummary =
        items
          .map((i) => (i.fabricDetails ? `${i.garment}: ${i.fabricDetails}` : ''))
          .filter(Boolean)
          .join(' | ') || 'Customer Fabric';

      await onConfirmOrder(selectedCustomer.id, {
        item: garmentSummary,
        fabric: fabricSummary,
        dueDate,
        priority,
        notes: orderNotes.trim(),
        totalAmount: numericTotal,
        advancePaid: numericAdvance,
        paymentMethod,
        usedSavedMeasurements: useSavedMeasurements,
        measurementSummary,
        assignedStaffId: assignedStaffId === 'none' ? undefined : assignedStaffId,
        workType,
        items,
      });
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      dir={isRTL ? 'rtl' : 'ltr'}
      onClick={onClose}
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-[#0B1F3A]/55 backdrop-blur-xs"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white w-full max-w-2xl rounded-t-3xl sm:rounded-3xl shadow-2xl border border-slate-200/80 max-h-[92dvh] flex flex-col overflow-hidden"
      >
        {/* Clean White Header */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#0B1F3A] text-[#E4B334] flex items-center justify-center shrink-0">
              <Scissors className="w-4 h-4" />
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-[#0B1F3A] tracking-tight">
              {tr('New Order', 'نیا آرڈر', 'Naya Order')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full text-slate-400 hover:text-[#0B1F3A] hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4.5 h-4.5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 flex flex-col min-h-0">
          <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-6 py-3.5 sm:py-4 space-y-3.5 sm:space-y-4">
            {/* Customer Row */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-2xl bg-[#F6F7FA] border border-slate-200/70">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-full bg-[#0B1F3A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                  {getInitials(selectedCustomer?.name)}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0B1F3A] truncate">
                    {selectedCustomer?.name || tr('Select customer', 'کسٹمر منتخب کریں', 'Select customer')}
                    {selectedCustomer && (
                      <span className="ms-1.5 text-[11px] font-semibold text-slate-400 tabular-nums">
                        {formatCustomerCode(selectedCustomer.customerNumber || selectedCustomer.id)}
                      </span>
                    )}
                  </p>
                  <p dir="ltr" className="text-xs font-medium text-slate-500 tabular-nums text-start truncate">
                    {selectedCustomer?.mobile || '—'}
                  </p>
                </div>
              </div>

              {customers.length > 1 && (
                <select
                  value={selectedCustomer?.id || ''}
                  onChange={(e) => {
                    const found = customers.find((c) => c.id === e.target.value);
                    if (found) setSelectedCustomer(found);
                  }}
                  className="sm:w-52 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-bold text-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/10 cursor-pointer"
                >
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.mobile})
                    </option>
                  ))}
                </select>
              )}
            </div>

            {/* Order For (Compact Segmented Toggle) */}
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#F4F5F7]">
                <button
                  type="button"
                  onClick={() => {
                    setOrderTarget('self');
                    setPersonName('');
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    orderTarget === 'self'
                      ? 'bg-white text-[#0B1F3A] shadow-2xs'
                      : 'text-slate-500 hover:text-[#0B1F3A]'
                  }`}
                >
                  {tr('Self', 'خود (کسٹمر)', 'Self')}
                </button>
                <button
                  type="button"
                  onClick={() => setOrderTarget('family')}
                  className={`py-2 px-3 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    orderTarget === 'family'
                      ? 'bg-white text-[#0B1F3A] shadow-2xs'
                      : 'text-slate-500 hover:text-[#0B1F3A]'
                  }`}
                >
                  {tr('Family Member', 'فیملی ممبر', 'Family Member')}
                </button>
              </div>

              {orderTarget === 'family' && (
                <div className="space-y-2.5 p-3 rounded-2xl bg-[#FAFBFD] border border-slate-200/70">
                  {savedFamilyProfiles.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {savedFamilyProfiles.map((f) => {
                        const isSelected =
                          familyRelation.toLowerCase() === f.relation.toLowerCase() &&
                          personName.trim().toLowerCase() === f.name.trim().toLowerCase();
                        return (
                          <button
                            key={f.key}
                            type="button"
                            onClick={() => {
                              setFamilyRelation(f.relation);
                              setPersonName(f.name);
                            }}
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition cursor-pointer ${
                              isSelected
                                ? 'bg-[#0B1F3A] text-white'
                                : 'bg-white border border-slate-200 text-[#0B1F3A] hover:border-[#0B1F3A]/40'
                            }`}
                          >
                            {f.name} · {translateRelation(f.relation, tr)}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <select
                      value={familyRelation}
                      onChange={(e) => setFamilyRelation(e.target.value)}
                      className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-[#0B1F3A] focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/10"
                    >
                      {FAMILY_RELATIONS.map((rel) => (
                        <option key={rel.id} value={rel.id}>
                          {isUrdu ? rel.urdu : isRoman ? rel.roman : rel.label}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={personName}
                      onChange={(e) => setPersonName(e.target.value)}
                      placeholder={tr('Name (e.g. Ali)', 'نام (مثلاً علی)', 'Naam (maslan Ali)')}
                      className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs font-semibold text-[#0B1F3A] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0B1F3A]/10"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Garment Quick-Add + Clean Item Rows */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  {tr('Items', 'آئٹمز', 'Items')}
                </label>
                <button
                  type="button"
                  onClick={() => handleAddGarmentQuick('Shalwar Kameez', 1200)}
                  className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0B1F3A] hover:text-[#C89214] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{tr('Add Item', 'نیا آئٹم', 'Add Item')}</span>
                </button>
              </div>

              {/* Clean Quick Chips (No emojis, No Rs.) */}
              <div className="flex flex-wrap gap-1.5">
                {POPULAR_GARMENTS.map((g) => (
                  <button
                    type="button"
                    key={g.id}
                    onClick={() => handleAddGarmentQuick(g.id, g.defaultPrice)}
                    className="px-2.5 py-1 rounded-full border border-slate-200 bg-white hover:bg-[#EEF3F9] hover:border-[#0B1F3A]/30 text-[11px] font-semibold text-[#0B1F3A] transition cursor-pointer"
                  >
                    {isUrdu ? g.urdu : isRoman ? g.roman : g.label}
                  </button>
                ))}
              </div>

              {/* Sleek Inline Rows */}
              <div className="space-y-2">
                {items.map((item) => (
                  <div
                    key={item.id}
                    className="grid grid-cols-12 gap-2 items-center p-2.5 rounded-xl bg-[#FAFBFD] border border-slate-200/70"
                  >
                    <select
                      value={item.garment}
                      onChange={(e) => handleItemGarmentChange(item.id, e.target.value)}
                      className="col-span-12 sm:col-span-4 px-2.5 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-[#0B1F3A] focus:outline-none"
                    >
                      {POPULAR_GARMENTS.map((g) => (
                        <option key={g.id} value={g.id}>
                          {isUrdu ? g.urdu : isRoman ? g.roman : g.label}
                        </option>
                      ))}
                    </select>

                    <input
                      type="number"
                      min="1"
                      value={item.qty}
                      onChange={(e) => handleItemQtyChange(item.id, parseInt(e.target.value, 10) || 1)}
                      title={tr('Qty', 'تعداد', 'Qty')}
                      className="col-span-4 sm:col-span-2 px-2 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-center text-[#0B1F3A] tabular-nums focus:outline-none"
                    />

                    <input
                      type="number"
                      min="0"
                      value={item.unitPrice}
                      onChange={(e) => handleItemPriceChange(item.id, parseFloat(e.target.value) || 0)}
                      title={tr('Rate', 'ریٹ', 'Rate')}
                      className="col-span-7 sm:col-span-2 px-2 py-2 bg-white border border-slate-200 rounded-lg text-xs font-bold text-center text-[#0B1F3A] tabular-nums focus:outline-none"
                    />

                    <div className="col-span-1 sm:order-last flex justify-end">
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item.id)}
                          className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg cursor-pointer"
                          title={tr('Remove', 'ہٹائیں', 'Remove')}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <input
                      type="text"
                      value={item.fabricDetails}
                      onChange={(e) => handleItemFabricChange(item.id, e.target.value)}
                      placeholder={tr('Fabric / Color', 'کپڑا / رنگ', 'Fabric / Color')}
                      className="col-span-12 sm:col-span-3 px-2.5 py-2 bg-white border border-slate-200 rounded-lg text-xs text-[#0B1F3A] placeholder:text-slate-400 focus:outline-none"
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Saved Measurement Slim Toggle (only shown if available) */}
            {savedRecord && (
              <label className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-amber-50/60 border border-amber-200/70 cursor-pointer">
                <span className="flex items-center gap-2 text-xs font-bold text-[#0B1F3A]">
                  <input
                    type="checkbox"
                    checked={useSavedMeasurements}
                    onChange={(e) => setUseSavedMeasurements(e.target.checked)}
                    className="w-4 h-4 accent-[#0B1F3A] rounded cursor-pointer"
                  />
                  <Ruler className="w-3.5 h-3.5 text-[#C89214]" />
                  <span>
                    {tr(
                      `Attach saved ${savedRecord.garmentType} measurements`,
                      `${translateGarmentList(savedRecord.garmentType, tr)} کا محفوظ ناپ منسلک کریں`,
                      `${translateGarmentList(savedRecord.garmentType, tr)} ka mehfooz naap attach karein`
                    )}
                  </span>
                </span>
                <span className="text-[11px] font-semibold text-slate-500">
                  {savedRecord.unit === 'CM' ? 'CM' : 'In'}
                </span>
              </label>
            )}

            {/* 3 Separate Clean Amount Boxes (No Slash, No Rs.) */}
            <div className="grid grid-cols-3 gap-2.5">
              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  {tr('Total Bill', 'کل بل', 'Total Bill')}
                </label>
                <input
                  required
                  type="number"
                  min="0"
                  dir="ltr"
                  value={totalAmount}
                  onChange={(e) => setTotalAmount(e.target.value)}
                  className="w-full px-3 py-2.5 bg-[#F6F7FA] focus:bg-white border border-slate-200 focus:border-[#0B1F3A] rounded-xl text-base font-extrabold text-[#0B1F3A] tabular-nums text-start outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-emerald-700 mb-1">
                  {tr('Advance', 'ایڈوانس', 'Advance')}
                </label>
                <input
                  type="number"
                  min="0"
                  max={totalAmount}
                  dir="ltr"
                  value={advancePaid}
                  onChange={(e) => setAdvancePaid(e.target.value)}
                  className="w-full px-3 py-2.5 bg-emerald-50/60 focus:bg-white border border-emerald-200/80 focus:border-emerald-500 rounded-xl text-base font-extrabold text-emerald-700 tabular-nums text-start outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  {tr('Balance', 'بقایا', 'Balance')}
                </label>
                <div
                  dir="ltr"
                  className={`px-3 py-2.5 rounded-xl border text-base font-extrabold tabular-nums text-start ${
                    remainingBalance > 0
                      ? 'bg-rose-50/60 border-rose-200/70 text-rose-600'
                      : 'bg-[#F6F7FA] border-slate-200 text-[#0B1F3A]'
                  }`}
                >
                  {remainingBalance.toLocaleString()}
                </div>
              </div>
            </div>

            {numericAdvance > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                {(['Cash', 'EasyPaisa', 'JazzCash', 'Bank Transfer'] as const).map((m) => (
                  <button
                    type="button"
                    key={m}
                    onClick={() => setPaymentMethod(m)}
                    className={`px-3 py-1 rounded-full text-xs font-bold transition cursor-pointer ${
                      paymentMethod === m
                        ? 'bg-[#0B1F3A] text-white'
                        : 'bg-[#F4F5F7] text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {translatePaymentMethod(m, tr)}
                  </button>
                ))}
              </div>
            )}

            {/* Delivery Date, Priority & Worker (Single Clean Row) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    {tr('Delivery Date', 'واپسی تاریخ', 'Delivery Date')}
                  </label>
                  <div className="flex items-center gap-1">
                    {[3, 7, 14].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => handleAddDays(d)}
                        className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#F4F5F7] hover:bg-slate-200 text-[#0B1F3A] cursor-pointer"
                      >
                        +{d}d
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  required
                  type="date"
                  dir="ltr"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F6F7FA] focus:bg-white border border-slate-200 rounded-xl text-xs font-bold text-[#0B1F3A] outline-hidden"
                />
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  {tr('Priority', 'ترجیح', 'Priority')}
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as 'Standard' | 'Rush / Urgent')}
                  className="w-full px-3 py-2 bg-[#F6F7FA] focus:bg-white border border-slate-200 rounded-xl text-xs font-bold text-[#0B1F3A] outline-hidden"
                >
                  <option value="Standard">{tr('Standard', 'عام', 'Standard')}</option>
                  <option value="Rush / Urgent">{tr('Urgent', 'ارجنٹ', 'Urgent')}</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                  {tr('Assign Worker', 'ورکر', 'Worker')}
                </label>
                <select
                  value={assignedStaffId}
                  onChange={(e) => setAssignedStaffId(e.target.value)}
                  className="w-full px-3 py-2 bg-[#F6F7FA] focus:bg-white border border-slate-200 rounded-xl text-xs font-bold text-[#0B1F3A] outline-hidden"
                >
                  <option value="none">{tr('Owner (Self)', 'خود (مالک)', 'Owner')}</option>
                  {activeWorkers.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Optional Notes */}
            <div>
              <input
                type="text"
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                placeholder={tr('Notes (optional)...', 'نوٹس (اختیاری)...', 'Notes (optional)...')}
                className="w-full px-3.5 py-2.5 bg-[#F6F7FA] focus:bg-white border border-slate-200 rounded-xl text-xs font-medium text-[#0B1F3A] placeholder:text-slate-400 outline-hidden"
              />
            </div>
          </div>

          {/* Clean White Footer (Mobile-Safe, Never Overlaps Bill Inputs) */}
          <div className="px-4 sm:px-6 py-3 bg-white border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <div className="flex items-center justify-between sm:justify-start gap-4 min-w-0">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  {tr('Total', 'کل', 'Total')}
                </span>
                <span dir="ltr" className="text-base sm:text-lg font-extrabold text-[#0B1F3A] tabular-nums leading-none">
                  {numericTotal.toLocaleString()}
                </span>
              </div>
              {remainingBalance > 0 && (
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-rose-500 block">
                    {tr('Balance', 'بقایا', 'Balance')}
                  </span>
                  <span dir="ltr" className="text-base sm:text-lg font-extrabold text-rose-600 tabular-nums leading-none">
                    {remainingBalance.toLocaleString()}
                  </span>
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 sm:flex items-center gap-2 shrink-0 w-full sm:w-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 sm:py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold transition cursor-pointer text-center"
              >
                {t('action.cancel', 'Cancel')}
              </button>
              <button
                type="submit"
                disabled={isSubmitting || !selectedCustomer}
                className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 sm:py-2 rounded-xl bg-[#0B1F3A] hover:bg-[#102B4F] disabled:opacity-50 text-white text-xs font-bold transition cursor-pointer"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#E4B334]" />
                    <span>{tr('Saving...', 'محفوظ ہو رہا ہے...', 'Saving...')}</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#E4B334]" />
                    <span>{tr('Save Order', 'آرڈر محفوظ کریں', 'Save Order')}</span>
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
