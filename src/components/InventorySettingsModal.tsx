import React, { useState } from 'react';
import { 
  X, 
  Settings, 
  Tags, 
  Plus, 
  Trash2, 
  Edit3, 
  Check, 
  Archive,
  Printer,
  ChevronDown,
  ChevronRight,
  Eye,
  PieChart
} from 'lucide-react';
import { InventoryItem, WorkshopProfile } from '../types';
import { 
  PRINT_FORMAT_OPTIONS, 
  loadPrintFormat, 
  savePrintFormat 
} from '../utils/printSettings';

interface InventorySettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  categories: string[];
  units: string[];
  inventory: InventoryItem[];
  workshop?: WorkshopProfile;
  onSaveCategories: (categories: string[]) => void;
  onSaveUnits: (units: string[]) => void;
}

type SettingsTab = 'categories' | 'units' | 'print-templates' | 'valuation';

export const InventorySettingsModal: React.FC<InventorySettingsModalProps> = ({
  isOpen,
  onClose,
  categories,
  units,
  inventory,
  workshop,
  onSaveCategories,
  onSaveUnits,
}) => {
  const [activeTab, setActiveTab] = useState<SettingsTab>('categories');

  // Category State
  const [newCategoryInput, setNewCategoryInput] = useState('');
  const [editingCategoryIndex, setEditingCategoryIndex] = useState<number | null>(null);
  const [editingCategoryValue, setEditingCategoryValue] = useState('');
  const [expandedCategory, setExpandedCategory] = useState<string | null>(null);

  // Unit State
  const [newUnitInput, setNewUnitInput] = useState('');
  const [editingUnitIndex, setEditingUnitIndex] = useState<number | null>(null);
  const [editingUnitValue, setEditingUnitValue] = useState('');

  // Print Settings State (Thermal and A4 only)
  const [selectedPrintFormat, setSelectedPrintFormat] = useState(() => loadPrintFormat());

  if (!isOpen) return null;

  const handleSelectPrintFormat = (formatId: any) => {
    setSelectedPrintFormat(formatId);
    savePrintFormat(formatId);
  };

  // Category Handlers
  const handleAddCategory = (e: React.FormEvent) => {
    e.preventDefault();
    const val = newCategoryInput.trim();
    if (!val || categories.includes(val)) return;
    onSaveCategories([...categories, val]);
    setNewCategoryInput('');
  };

  const handleUpdateCategory = (index: number) => {
    const val = editingCategoryValue.trim();
    if (!val) return;
    const oldVal = categories[index];
    const updated = [...categories];
    updated[index] = val;
    onSaveCategories(updated);
    if (expandedCategory === oldVal) {
      setExpandedCategory(val);
    }
    setEditingCategoryIndex(null);
    setEditingCategoryValue('');
  };

  const handleDeleteCategory = (catToDelete: string) => {
    if (categories.length <= 1) return;
    onSaveCategories(categories.filter((c) => c !== catToDelete));
    if (expandedCategory === catToDelete) {
      setExpandedCategory(null);
    }
  };

  // Unit Handlers
  const handleAddUnit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = newUnitInput.trim();
    if (!val || units.includes(val)) return;
    onSaveUnits([...units, val]);
    setNewUnitInput('');
  };

  const handleUpdateUnit = (index: number) => {
    const val = editingUnitValue.trim();
    if (!val) return;
    const updated = [...units];
    updated[index] = val;
    onSaveUnits(updated);
    setEditingUnitIndex(null);
    setEditingUnitValue('');
  };

  const handleDeleteUnit = (unitToDelete: string) => {
    if (units.length <= 1) return;
    onSaveUnits(units.filter((u) => u !== unitToDelete));
  };

  // Valuation Calculations
  const totalCost = inventory.reduce((sum, i) => sum + (Number(i.quantity || 0) * Number(i.costPrice || 0)), 0);
  const totalRetail = inventory.reduce((sum, i) => sum + (Number(i.quantity || 0) * Number(i.sellingPrice || 0)), 0);
  const potentialProfit = Math.max(0, totalRetail - totalCost);
  const marginPercent = totalRetail > 0 ? ((potentialProfit / totalRetail) * 100).toFixed(1) : '0';

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-3 sm:p-5 overflow-y-auto animate-in fade-in duration-200 font-sans">
      <div className="bg-white rounded-2xl w-full max-w-4xl max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden text-sm">
        
        {/* Header */}
        <div className="p-4 sm:p-5 bg-slate-900 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#075B3A] text-amber-300 flex items-center justify-center font-bold shadow-sm">
              <Settings className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold">Inventory Settings</h2>
              <p className="text-xs text-slate-400">
                Configure categories, units, print slips, and inventory valuation
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex items-center gap-2 px-5 py-3 bg-slate-50 border-b border-slate-200 overflow-x-auto no-scrollbar">
          {[
            { id: 'categories' as SettingsTab, label: 'Categories & Products', icon: Tags, count: categories.length },
            { id: 'units' as SettingsTab, label: 'Measurement Units', icon: Archive, count: units.length },
            { id: 'print-templates' as SettingsTab, label: 'Print Slip Templates', icon: Printer },
            { id: 'valuation' as SettingsTab, label: 'Stock Valuation & Assets', icon: PieChart },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer whitespace-nowrap ${
                  isActive
                    ? 'bg-[#075B3A] text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:bg-slate-200/70 border border-slate-200'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-amber-300' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold ${
                    isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
                  }`}>
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Tab Body */}
        <div className="flex-1 p-5 sm:p-6 overflow-y-auto space-y-6">

          {/* TAB 1: CATEGORIES WITH INLINE PRODUCT EXPANSION */}
          {activeTab === 'categories' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">Product Categories & In-Stock Items</h3>
                  <p className="text-xs text-slate-500">
                    Click any category to expand and inspect its products right inline.
                  </p>
                </div>
              </div>

              {/* Add Category Input */}
              <form onSubmit={handleAddCategory} className="flex items-center gap-2">
                <input
                  type="text"
                  value={newCategoryInput}
                  onChange={(e) => setNewCategoryInput(e.target.value)}
                  placeholder="Enter new category name (e.g. Lawn, Silk, Boski, Buttons, Thread)..."
                  className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-[#075B3A]/20"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#075B3A] text-white font-bold text-xs shadow-xs hover:bg-[#064E31] cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Category</span>
                </button>
              </form>

              {/* Categories Accordion / Expandable Cards */}
              <div className="space-y-3">
                {categories.map((cat, idx) => {
                  const isEditing = editingCategoryIndex === idx;
                  const catItems = inventory.filter((i) => i.category === cat);
                  const isExpanded = expandedCategory === cat;

                  return (
                    <div
                      key={idx}
                      className={`rounded-xl border transition-all overflow-hidden ${
                        isExpanded
                          ? 'border-[#075B3A] bg-slate-50/50 shadow-xs'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      {/* Category Header Row */}
                      <div className="p-3 sm:p-4 flex items-center justify-between">
                        {isEditing ? (
                          <div className="flex items-center gap-1.5 flex-1 mr-2">
                            <input
                              type="text"
                              value={editingCategoryValue}
                              onChange={(e) => setEditingCategoryValue(e.target.value)}
                              className="w-full px-2 py-1 border border-slate-300 rounded-lg text-xs"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => handleUpdateCategory(idx)}
                              className="p-1 rounded bg-[#075B3A] text-white cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div 
                            onClick={() => setExpandedCategory(isExpanded ? null : cat)}
                            className="flex items-center gap-2.5 cursor-pointer flex-1"
                          >
                            <div className="w-7 h-7 rounded-lg bg-emerald-100 text-[#075B3A] flex items-center justify-center font-bold">
                              <Tags className="w-3.5 h-3.5" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-900 text-xs sm:text-sm">{cat}</span>
                                <span className="px-2 py-0.2 rounded-full bg-slate-100 text-slate-600 text-[10px] font-mono font-bold">
                                  {catItems.length} Products
                                </span>
                              </div>
                              <span className="text-[11px] text-[#075B3A] hover:underline flex items-center gap-1 mt-0.5">
                                {isExpanded ? 'Hide Products' : 'Click to View Products inline'}
                                {isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                              </span>
                            </div>
                          </div>
                        )}

                        <div className="flex items-center gap-1.5">
                          {!isEditing && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCategoryIndex(idx);
                                setEditingCategoryValue(cat);
                              }}
                              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg transition cursor-pointer hover:bg-slate-100"
                              title="Edit category name"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDeleteCategory(cat)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition cursor-pointer hover:bg-rose-50"
                            title="Delete category"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* INLINE EXPANDED PRODUCTS LIST */}
                      {isExpanded && (
                        <div className="border-t border-slate-200 bg-white p-3 sm:p-4">
                          {catItems.length === 0 ? (
                            <p className="text-xs text-slate-400 py-3 text-center">
                              No products assigned to <span className="font-bold">{cat}</span> yet.
                            </p>
                          ) : (
                            <div className="overflow-x-auto">
                              <table className="w-full text-left text-xs">
                                <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                                  <tr>
                                    <th className="py-2 px-3">Product Name</th>
                                    <th className="py-2 px-3">SKU</th>
                                    <th className="py-2 px-3 text-center">In Stock</th>
                                    <th className="py-2 px-3 text-right">Cost Price</th>
                                    <th className="py-2 px-3 text-right">Selling Price</th>
                                  </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                  {catItems.map((item) => (
                                    <tr key={item.id} className="hover:bg-slate-50">
                                      <td className="py-2 px-3 font-bold text-slate-900">{item.name}</td>
                                      <td className="py-2 px-3 font-mono text-slate-500">{item.code || '—'}</td>
                                      <td className="py-2 px-3 text-center font-mono font-bold">
                                        <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-800">
                                          {item.quantity} {item.unit}
                                        </span>
                                      </td>
                                      <td className="py-2 px-3 text-right font-mono text-slate-600">
                                        Rs. {item.costPrice ? item.costPrice.toLocaleString() : '—'}
                                      </td>
                                      <td className="py-2 px-3 text-right font-mono font-bold text-[#075B3A]">
                                        Rs. {item.sellingPrice ? item.sellingPrice.toLocaleString() : '0'}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: UNITS */}
          {activeTab === 'units' && (
            <div className="space-y-5">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Units of Measurement</h3>
                <p className="text-xs text-slate-500">Units used for buying, cutting, and selling stock.</p>
              </div>

              {/* Add Unit Input */}
              <form onSubmit={handleAddUnit} className="flex items-center gap-2">
                <input
                  type="text"
                  value={newUnitInput}
                  onChange={(e) => setNewUnitInput(e.target.value)}
                  placeholder="Enter new measurement unit (e.g. Meters, Yards, Pieces, Rolls, Dozens)..."
                  className="flex-1 px-3.5 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-[#075B3A]/20"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#075B3A] text-white font-bold text-xs shadow-xs hover:bg-[#064E31] cursor-pointer shrink-0"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Unit</span>
                </button>
              </form>

              {/* Units Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
                {units.map((unit, idx) => {
                  const isEditing = editingUnitIndex === idx;
                  return (
                    <div
                      key={idx}
                      className="p-3 rounded-xl border border-slate-200 bg-white flex items-center justify-between hover:border-slate-300 transition-all"
                    >
                      {isEditing ? (
                        <div className="flex items-center gap-1 flex-1 mr-1">
                          <input
                            type="text"
                            value={editingUnitValue}
                            onChange={(e) => setEditingUnitValue(e.target.value)}
                            className="w-full px-2 py-1 border border-slate-300 rounded-lg text-xs"
                            autoFocus
                          />
                          <button
                            type="button"
                            onClick={() => handleUpdateUnit(idx)}
                            className="p-1 rounded bg-[#075B3A] text-white cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <span className="font-bold text-slate-800 text-xs">{unit}</span>
                      )}

                      <div className="flex items-center gap-1">
                        {!isEditing && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingUnitIndex(idx);
                              setEditingUnitValue(unit);
                            }}
                            className="p-1 text-slate-400 hover:text-slate-700 rounded transition cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteUnit(unit)}
                          className="p-1 text-slate-400 hover:text-rose-600 rounded transition cursor-pointer"
                          title="Delete unit"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: PRINT SLIP TEMPLATES (2 FORMATS: THERMAL & A4) */}
          {activeTab === 'print-templates' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Receipt & Invoice Print Layouts</h3>
                <p className="text-xs text-slate-500">
                  Select your default printing format for POS counter sales and orders.
                </p>
              </div>

              {/* 2 Selectable Format Cards (Thermal & A4) */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {PRINT_FORMAT_OPTIONS.map((fmt) => {
                  const isSelected = selectedPrintFormat === fmt.id;
                  return (
                    <div
                      key={fmt.id}
                      onClick={() => handleSelectPrintFormat(fmt.id)}
                      className={`p-5 rounded-2xl border-2 transition-all cursor-pointer flex flex-col justify-between ${
                        isSelected
                          ? 'border-[#075B3A] bg-emerald-50/40 shadow-md ring-2 ring-[#075B3A]/20'
                          : 'border-slate-200 bg-white hover:border-slate-300'
                      }`}
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between">
                          <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold ${
                            isSelected ? 'bg-[#075B3A] text-white' : 'bg-slate-100 text-slate-600'
                          }`}>
                            <Printer className="w-5 h-5" />
                          </div>

                          <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                            isSelected ? 'border-[#075B3A] bg-[#075B3A] text-white' : 'border-slate-300'
                          }`}>
                            {isSelected && <Check className="w-3.5 h-3.5" />}
                          </div>
                        </div>

                        <div>
                          <h4 className="font-bold text-sm text-slate-900">{fmt.title}</h4>
                          <span className="text-[11px] font-mono text-[#075B3A] font-semibold">{fmt.subtitle}</span>
                          <p className="text-xs text-slate-500 mt-1">{fmt.description}</p>
                        </div>
                      </div>

                      <div className="mt-4 pt-3 border-t border-slate-200/60 text-[11px] text-slate-600">
                        <span className="font-bold text-slate-700">Best for: </span>
                        <span>{fmt.idealFor}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Live Mini Preview Box */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Eye className="w-3.5 h-3.5 text-[#075B3A]" />
                    <span>Active Template Preview ({selectedPrintFormat.toUpperCase()})</span>
                  </span>
                  <span className="text-[11px] text-emerald-700 font-semibold">
                    ● Saved automatically to local preferences
                  </span>
                </div>

                <div className="p-4 bg-white rounded-xl border border-slate-300 font-mono text-xs max-w-sm mx-auto shadow-xs text-center space-y-1.5">
                  <p className="font-bold text-slate-900 uppercase">DARZZY BESPOKE STUDIO</p>
                  <p className="text-[10px] text-slate-500">Receipt #POS-8421 · Date: Today</p>
                  <div className="border-t border-b border-dashed border-slate-300 py-1.5 my-1 text-left">
                    <div className="flex justify-between font-bold">
                      <span>1x Premium Boski (4m)</span>
                      <span>Rs. 4,500</span>
                    </div>
                    <div className="flex justify-between text-slate-500 text-[10px]">
                      <span>1x Horn Buttons (Box)</span>
                      <span>Rs. 750</span>
                    </div>
                  </div>
                  <div className="flex justify-between font-bold text-xs">
                    <span>Total Amount:</span>
                    <span>Rs. 5,250 PKR</span>
                  </div>
                  <p className="text-[10px] text-slate-400 pt-1">Printed via {selectedPrintFormat.toUpperCase()} Layout</p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: VALUATION & ASSETS */}
          {activeTab === 'valuation' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Stock Valuation & Asset Breakdown</h3>
                <p className="text-xs text-slate-500">Comprehensive summary of shop inventory worth and potential profit.</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-500">Total Stock Cost (Investment)</span>
                  <div className="text-xl font-bold font-mono text-slate-900">
                    Rs. {Math.round(totalCost).toLocaleString()}
                  </div>
                  <p className="text-[11px] text-slate-400">Total purchase cost of in-stock items</p>
                </div>

                <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-200 space-y-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-blue-700">Retail Sales Potential</span>
                  <div className="text-xl font-bold font-mono text-blue-900">
                    Rs. {Math.round(totalRetail).toLocaleString()}
                  </div>
                  <p className="text-[11px] text-blue-600">Expected revenue when fully sold</p>
                </div>

                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-1">
                  <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">Gross Margin Potential</span>
                  <div className="text-xl font-bold font-mono text-[#075B3A]">
                    Rs. {Math.round(potentialProfit).toLocaleString()} <span className="text-xs font-sans">({marginPercent}%)</span>
                  </div>
                  <p className="text-[11px] text-emerald-700">Projected profit margin across catalog</p>
                </div>
              </div>

              {/* Breakdown by category */}
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-slate-500 font-semibold border-b border-slate-200">
                    <tr>
                      <th className="py-2.5 px-3">Category</th>
                      <th className="py-2.5 px-3">Items Count</th>
                      <th className="py-2.5 px-3 text-right">Cost Value</th>
                      <th className="py-2.5 px-3 text-right">Retail Value</th>
                      <th className="py-2.5 px-3 text-right">Profit Potential</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {categories.map((cat) => {
                      const catItems = inventory.filter((i) => i.category === cat);
                      if (catItems.length === 0) return null;
                      const catCost = catItems.reduce((sum, i) => sum + (Number(i.quantity || 0) * Number(i.costPrice || 0)), 0);
                      const catRetail = catItems.reduce((sum, i) => sum + (Number(i.quantity || 0) * Number(i.sellingPrice || 0)), 0);
                      const catProfit = Math.max(0, catRetail - catCost);

                      return (
                        <tr key={cat} className="hover:bg-slate-50">
                          <td className="py-2.5 px-3 font-bold text-slate-900">{cat}</td>
                          <td className="py-2.5 px-3 font-mono text-slate-600">{catItems.length} items</td>
                          <td className="py-2.5 px-3 text-right font-mono text-slate-700">Rs. {Math.round(catCost).toLocaleString()}</td>
                          <td className="py-2.5 px-3 text-right font-mono text-blue-700 font-semibold">Rs. {Math.round(catRetail).toLocaleString()}</td>
                          <td className="py-2.5 px-3 text-right font-mono text-[#075B3A] font-bold">Rs. {Math.round(catProfit).toLocaleString()}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-900 text-white font-bold text-xs hover:bg-slate-800 transition cursor-pointer"
          >
            Close Settings
          </button>
        </div>

      </div>
    </div>
  );
};
