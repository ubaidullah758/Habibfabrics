import React, { useState, useEffect } from 'react';
import { 
  X, 
  Package, 
  Layers, 
  Hash, 
  DollarSign, 
  Tag, 
  AlertTriangle, 
  MapPin, 
  Building, 
  Phone, 
  Upload,
  Image as ImageIcon,
  Scissors,
  Shirt,
  Sparkles,
  Trash2
} from 'lucide-react';
import { InventoryItem, InventoryCategory, InventoryUnit } from '../types';

interface InventoryItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (item: Partial<InventoryItem>) => void;
  editingItem?: InventoryItem | null;
  categories?: string[];
  units?: string[];
}

const FALLBACK_CATEGORIES = ['Fabric', 'Accessories', 'ReadyMade', 'Other'];
const FALLBACK_UNITS = ['Meters', 'Yards', 'Pieces', 'Rolls', 'Boxes', 'Packets', 'Dozens', 'Sets'];

// Garment & Fabric Preset Icons
export const GARMENT_PRESET_ICONS = [
  { id: 'suit', label: 'Formal Suit', icon: '👔', bg: 'bg-blue-100 text-blue-900 border-blue-200' },
  { id: 'shalwar_kameez', label: 'Shalwar Kameez', icon: '👘', bg: 'bg-emerald-100 text-emerald-900 border-emerald-200' },
  { id: 'kurta', label: 'Kurta Pajama', icon: '🥼', bg: 'bg-indigo-100 text-indigo-900 border-indigo-200' },
  { id: 'fabric_roll', label: 'Fabric Thaan', icon: '🧵', bg: 'bg-amber-100 text-amber-900 border-amber-200' },
  { id: 'cotton_latha', label: 'Cotton / Latha', icon: '🧺', bg: 'bg-teal-100 text-teal-900 border-teal-200' },
  { id: 'boski_silk', label: 'Pure Boski / Silk', icon: '✨', bg: 'bg-purple-100 text-purple-900 border-purple-200' },
  { id: 'waistcoat', label: 'Waistcoat / Coat', icon: '🧥', bg: 'bg-orange-100 text-orange-900 border-orange-200' },
  { id: 'trouser', label: 'Pant / Trouser', icon: '👖', bg: 'bg-sky-100 text-sky-900 border-sky-200' },
  { id: 'buttons', label: 'Buttons & Bukram', icon: '🔘', bg: 'bg-slate-200 text-slate-900 border-slate-300' },
  { id: 'accessories', label: 'Dhaga & Zips', icon: '✂️', bg: 'bg-rose-100 text-rose-900 border-rose-200' },
  { id: 'shawl', label: 'Shawl / Dupatta', icon: '🧣', bg: 'bg-pink-100 text-pink-900 border-pink-200' },
  { id: 'sherwani', label: 'Prince Coat / Sherwani', icon: '👑', bg: 'bg-yellow-100 text-yellow-900 border-yellow-200' }
];

export const InventoryItemModal: React.FC<InventoryItemModalProps> = ({
  isOpen,
  onClose,
  onSave,
  editingItem,
  categories = FALLBACK_CATEGORIES,
  units = FALLBACK_UNITS,
}) => {
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [category, setCategory] = useState<string>('Fabric');
  const [unit, setUnit] = useState<string>('Meters');
  const [quantity, setQuantity] = useState<number>(0);
  const [minStockAlert, setMinStockAlert] = useState<number>(5);
  const [costPrice, setCostPrice] = useState<number>(0);
  const [sellingPrice, setSellingPrice] = useState<number>(0);
  const [color, setColor] = useState('');
  const [brand, setBrand] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [supplierPhone, setSupplierPhone] = useState('');
  const [rackLocation, setRackLocation] = useState('');
  const [notes, setNotes] = useState('');

  // Photo & Icon State
  const [imageUrl, setImageUrl] = useState<string>('');
  const [iconName, setIconName] = useState<string>('');
  const [imageInputMode, setImageInputMode] = useState<'upload' | 'preset'>('preset');

  useEffect(() => {
    if (editingItem) {
      setName(editingItem.name || '');
      setCode(editingItem.code || '');
      setCategory(editingItem.category || categories[0] || 'Fabric');
      setUnit(editingItem.unit || units[0] || 'Meters');
      setQuantity(editingItem.quantity || 0);
      setMinStockAlert(editingItem.minStockAlert || 5);
      setCostPrice(editingItem.costPrice || 0);
      setSellingPrice(editingItem.sellingPrice || 0);
      setColor(editingItem.color || '');
      setBrand(editingItem.brand || '');
      setSupplierName(editingItem.supplierName || '');
      setSupplierPhone(editingItem.supplierPhone || '');
      setRackLocation(editingItem.rackLocation || '');
      setNotes(editingItem.notes || '');
      setImageUrl(editingItem.imageUrl || '');
      setIconName(editingItem.iconName || '');
      if (editingItem.imageUrl && !editingItem.imageUrl.startsWith('https://images.unsplash')) {
        setImageInputMode('upload');
      } else {
        setImageInputMode('preset');
      }
    } else {
      setName('');
      setCode(`ITM-${Math.floor(100 + Math.random() * 900)}`);
      setCategory(categories[0] || 'Fabric');
      setUnit(units[0] || 'Meters');
      setQuantity(0);
      setMinStockAlert(10);
      setCostPrice(0);
      setSellingPrice(0);
      setColor('');
      setBrand('');
      setSupplierName('');
      setSupplierPhone('');
      setRackLocation('');
      setNotes('');
      setImageUrl('');
      setIconName('');
      setImageInputMode('preset');
    }
  }, [editingItem, isOpen, categories, units]);

  if (!isOpen) return null;

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check size limit (max 3MB for local storage)
    if (file.size > 3 * 1024 * 1024) {
      alert('Please select an image smaller than 3MB.');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        setImageUrl(reader.result);
        setIconName('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    onSave({
      id: editingItem ? editingItem.id : undefined,
      name: name.trim(),
      code: code.trim(),
      category,
      unit,
      quantity: Number(quantity) || 0,
      minStockAlert: Number(minStockAlert) || 0,
      costPrice: Number(costPrice) || 0,
      sellingPrice: Number(sellingPrice) || 0,
      color: color.trim() || undefined,
      brand: brand.trim() || undefined,
      supplierName: supplierName.trim() || undefined,
      supplierPhone: supplierPhone.trim() || undefined,
      rackLocation: rackLocation.trim() || undefined,
      imageUrl: imageUrl.trim() || undefined,
      iconName: iconName.trim() || undefined,
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden text-sm">
        
        {/* Header */}
        <div className="p-4 sm:p-5 bg-[#075B3A] text-white flex items-center justify-between border-b border-[#064E31]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 text-white flex items-center justify-center font-bold shadow-inner">
              <Package className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-bold">
                {editingItem ? 'Edit Inventory Item' : 'Add New Inventory Item'}
              </h2>
              <p className="text-xs text-white/80">
                Register stock details, product photo/icons, and retail pricing
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-white/80 hover:text-white rounded-xl hover:bg-white/15 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 overflow-y-auto space-y-4 sm:space-y-5 flex-1 text-sm">
          
          {/* Category Selector */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Category
              </label>
            </div>
            <div className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`py-1.5 px-3 rounded-xl text-xs font-bold transition-all border text-center cursor-pointer ${
                    category === cat
                      ? 'bg-[#075B3A] text-white border-[#075B3A] shadow-xs'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Product Picture / Garment Icon Picker Section */}
          <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-50 border border-slate-200/90 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-[#075B3A]" />
                <span>Product Photo / Garment Icon</span>
              </label>

              <div className="flex items-center gap-1 bg-white p-0.5 rounded-xl border border-slate-200 text-xs">
                <button
                  type="button"
                  onClick={() => setImageInputMode('preset')}
                  className={`px-2.5 py-1 rounded-lg font-bold transition ${
                    imageInputMode === 'preset' ? 'bg-[#075B3A] text-white' : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Preset Icons
                </button>
                <button
                  type="button"
                  onClick={() => setImageInputMode('upload')}
                  className={`px-2.5 py-1 rounded-lg font-bold transition ${
                    imageInputMode === 'upload' ? 'bg-[#075B3A] text-white' : 'text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Upload Photo
                </button>
              </div>
            </div>

            {/* Mode 1: Preset Icons Selection */}
            {imageInputMode === 'preset' ? (
              <div>
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-2 max-h-40 overflow-y-auto pr-1">
                  {GARMENT_PRESET_ICONS.map((preset) => {
                    const isSelected = iconName === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => {
                          setIconName(preset.id);
                          setImageUrl('');
                        }}
                        className={`p-2.5 rounded-2xl border text-center transition flex flex-col items-center justify-between gap-1.5 cursor-pointer ${
                          isSelected
                            ? 'bg-[#EAF7EE] border-[#075B3A] ring-2 ring-[#075B3A] shadow-xs scale-105'
                            : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                        }`}
                      >
                        <span className="text-2xl">{preset.icon}</span>
                        <span className="text-[10px] font-bold text-slate-800 truncate w-full">{preset.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              /* Mode 2: Custom Photo Upload */
              <div className="flex items-center gap-4">
                {imageUrl ? (
                  <div className="relative w-20 h-20 rounded-2xl overflow-hidden border-2 border-[#075B3A] bg-white shrink-0 shadow-xs">
                    <img src={imageUrl} alt="Product" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setImageUrl('')}
                      className="absolute top-1 right-1 p-1 rounded-full bg-rose-600 text-white hover:bg-rose-700 transition shadow-md"
                      title="Remove Image"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ) : (
                  <label className="w-20 h-20 rounded-2xl border-2 border-dashed border-slate-300 hover:border-[#075B3A] bg-white flex flex-col items-center justify-center cursor-pointer transition shrink-0 group">
                    <Upload className="w-5 h-5 text-slate-400 group-hover:text-[#075B3A]" />
                    <span className="text-[10px] text-slate-500 font-bold mt-1">Upload</span>
                    <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
                  </label>
                )}

                <div className="flex-1 space-y-1">
                  <p className="text-xs font-semibold text-slate-700">Upload Product Picture</p>
                  <p className="text-[11px] text-slate-500">
                    Choose an image from your computer or phone gallery (JPG, PNG under 3MB).
                  </p>
                  <input
                    type="url"
                    value={imageUrl.startsWith('data:') ? '' : imageUrl}
                    onChange={(e) => {
                      setImageUrl(e.target.value);
                      setIconName('');
                    }}
                    placeholder="Or paste image URL (https://...)"
                    className="w-full px-3 py-1.5 text-xs rounded-xl border border-slate-200 bg-white font-mono focus:outline-none focus:border-[#075B3A]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Item Name */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Item Name / Description <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Pasha White Wash & Wear Thaan #12"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#075B3A]/20 focus:border-[#075B3A]"
            />
          </div>

          {/* Code & Brand */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                SKU / Item Code
              </label>
              <input
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="FAB-001"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#075B3A]/20 font-mono text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Brand / Manufacturer
              </label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="e.g. Pasha, Grace, Al-Karam, Crown"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#075B3A]/20"
              />
            </div>
          </div>

          {/* Quantity, Unit & Min Stock Alert */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Stock Quantity
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={quantity}
                onChange={(e) => setQuantity(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 font-bold focus:outline-none focus:ring-2 focus:ring-[#075B3A]/20 bg-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Unit of Measurement
              </label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 font-medium focus:outline-none focus:ring-2 focus:ring-[#075B3A]/20 bg-white cursor-pointer"
              >
                {units.map((u) => (
                  <option key={u} value={u}>
                    {u}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
                <span>Low Stock Warning</span>
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={minStockAlert}
                onChange={(e) => setMinStockAlert(parseFloat(e.target.value) || 0)}
                className="w-full px-3 py-2 rounded-lg border border-slate-300 font-bold focus:outline-none focus:ring-2 focus:ring-[#075B3A]/20 bg-white"
              />
            </div>
          </div>

          {/* Cost Price & Selling Price */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                <DollarSign className="w-3.5 h-3.5 text-slate-400" />
                <span>Cost / Purchase Price (PKR)</span>
              </label>
              <input
                type="number"
                min="0"
                value={costPrice || ''}
                onChange={(e) => setCostPrice(parseFloat(e.target.value) || 0)}
                placeholder="0"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 font-mono font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#075B3A]/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                <DollarSign className="w-3.5 h-3.5 text-[#075B3A]" />
                <span>Selling / Retail Price (PKR) <span className="text-red-500">*</span></span>
              </label>
              <input
                type="number"
                min="0"
                required
                value={sellingPrice || ''}
                onChange={(e) => setSellingPrice(parseFloat(e.target.value) || 0)}
                placeholder="0"
                className="w-full px-3.5 py-2 rounded-xl border border-[#075B3A] font-mono font-bold text-emerald-900 bg-emerald-50/40 focus:outline-none focus:ring-2 focus:ring-[#075B3A]/30"
              />
            </div>
          </div>

          {/* Color & Rack Location */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Color / Shade
              </label>
              <input
                type="text"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="e.g. Off-White, Navy Blue, Maroon"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#075B3A]/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                <span>Rack / Shelf Location</span>
              </label>
              <input
                type="text"
                value={rackLocation}
                onChange={(e) => setRackLocation(e.target.value)}
                placeholder="e.g. Rack A-12, Thaan Shelf 3"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#075B3A]/20"
              />
            </div>
          </div>

          {/* Supplier Info */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                <Building className="w-3.5 h-3.5 text-slate-400" />
                <span>Supplier / Wholesaler Name</span>
              </label>
              <input
                type="text"
                value={supplierName}
                onChange={(e) => setSupplierName(e.target.value)}
                placeholder="e.g. Al-Madina Fabrics Wholesale"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#075B3A]/20"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-slate-400" />
                <span>Supplier Phone</span>
              </label>
              <input
                type="text"
                value={supplierPhone}
                onChange={(e) => setSupplierPhone(e.target.value)}
                placeholder="0300 1234567"
                className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#075B3A]/20"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Internal Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any special remarks or fabric details..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#075B3A]/20 text-xs"
            />
          </div>

          {/* Form Actions */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 font-bold text-xs hover:bg-slate-50 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2.5 rounded-xl bg-[#075B3A] hover:bg-[#064E31] text-white font-bold text-xs shadow-md transition cursor-pointer active:scale-95"
            >
              {editingItem ? 'Update Item' : 'Save Item to Inventory'}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
