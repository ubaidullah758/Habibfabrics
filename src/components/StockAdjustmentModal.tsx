import React, { useState } from 'react';
import { X, ArrowDownRight, ArrowUpRight, DollarSign, Package, AlertCircle } from 'lucide-react';
import { InventoryItem, InventoryLogType } from '../types';

interface StockAdjustmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: InventoryItem | null;
  onConfirm: (
    itemId: string,
    type: InventoryLogType,
    quantityChange: number,
    unitPrice?: number,
    reason?: string
  ) => void;
}

export const StockAdjustmentModal: React.FC<StockAdjustmentModalProps> = ({
  isOpen,
  onClose,
  item,
  onConfirm,
}) => {
  const [type, setType] = useState<InventoryLogType>('Stock In');
  const [quantity, setQuantity] = useState<number>(1);
  const [unitPrice, setUnitPrice] = useState<number>(item?.costPrice || 0);
  const [reason, setReason] = useState('');

  if (!isOpen || !item) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const qty = Math.abs(Number(quantity) || 0);
    if (qty <= 0) return;

    // For Stock Out or Wastage, change is negative
    const actualChange = type === 'Stock In' ? qty : -qty;

    onConfirm(
      item.id,
      type,
      actualChange,
      type === 'Stock In' ? (Number(unitPrice) || 0) : undefined,
      reason.trim() || undefined
    );
    onClose();
  };

  const isStockIn = type === 'Stock In';
  const newProjectedQuantity = isStockIn
    ? item.quantity + Number(quantity || 0)
    : Math.max(0, item.quantity - Number(quantity || 0));

  return (
    <div className="fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl border border-slate-200 overflow-hidden text-sm">
        
        {/* Header */}
        <div className="p-5 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white font-bold shadow-sm ${
              isStockIn ? 'bg-[#075B3A]' : 'bg-rose-600'
            }`}>
              {isStockIn ? <ArrowDownRight className="w-5 h-5" /> : <ArrowUpRight className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {isStockIn ? 'Stock In (Add Stock)' : 'Stock Out / Wastage (Deduct Stock)'}
              </h2>
              <p className="text-xs text-slate-500 font-mono">
                {item.name} ({item.code || 'Item'})
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-200 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          
          {/* Action Type Toggle */}
          <div>
            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
              Action Type
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'Stock In' as InventoryLogType, label: '+ Stock In (Purchase)' },
                { id: 'Adjustment' as InventoryLogType, label: 'Adjustment' },
                { id: 'Wastage' as InventoryLogType, label: '- Wastage / Cut' },
              ].map((act) => (
                <button
                  key={act.id}
                  type="button"
                  onClick={() => setType(act.id)}
                  className={`py-2 px-2.5 rounded-xl text-xs font-bold border transition-all text-center cursor-pointer ${
                    type === act.id
                      ? (act.id === 'Stock In'
                          ? 'bg-[#075B3A] text-white border-[#075B3A] shadow-sm'
                          : 'bg-rose-600 text-white border-rose-600 shadow-sm')
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {act.label}
                </button>
              ))}
            </div>
          </div>

          {/* Current Stock Banner */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
            <div>
              <span className="text-xs text-slate-500 block">Current Stock</span>
              <strong className="text-base font-mono font-bold text-slate-900">
                {item.quantity} {item.unit}
              </strong>
            </div>

            <div className="text-right">
              <span className="text-xs text-slate-500 block">Projected New Stock</span>
              <strong className={`text-base font-mono font-bold ${
                newProjectedQuantity <= (item.minStockAlert || 0)
                  ? 'text-rose-600'
                  : 'text-[#075B3A]'
              }`}>
                {newProjectedQuantity} {item.unit}
              </strong>
            </div>
          </div>

          {/* Quantity Input */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Quantity to {isStockIn ? 'Add' : 'Deduct'} ({item.unit}) <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              required
              step="any"
              min="0.1"
              value={quantity}
              onChange={(e) => setQuantity(parseFloat(e.target.value) || 0)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 font-mono font-bold text-base focus:outline-none focus:ring-2 focus:ring-[#075B3A]/20 focus:border-[#075B3A]"
            />
          </div>

          {/* Unit Purchase Price (Only for Stock In) */}
          {isStockIn && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Purchase Price per {item.unit} (Rs.)
              </label>
              <div className="relative">
                <span className="absolute left-3.5 top-2.5 text-xs text-slate-400 font-semibold">Rs.</span>
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={unitPrice}
                  onChange={(e) => setUnitPrice(parseFloat(e.target.value) || 0)}
                  className="w-full pl-10 pr-3.5 py-2 rounded-xl border border-slate-300 font-mono font-bold focus:outline-none focus:ring-2 focus:ring-[#075B3A]/20"
                />
              </div>
            </div>
          )}

          {/* Reason / Notes */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Reason / Supplier Reference
            </label>
            <input
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={isStockIn ? 'e.g. New roll purchase from wholesaler' : 'e.g. Fabric defect / scrap cutting'}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#075B3A]/20"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-bold hover:bg-slate-50 transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`px-6 py-2 rounded-xl text-white font-bold transition cursor-pointer shadow-sm active:scale-98 ${
                isStockIn
                  ? 'bg-[#075B3A] hover:bg-[#064E31]'
                  : 'bg-rose-600 hover:bg-rose-700'
              }`}
            >
              {isStockIn ? 'Confirm Stock In' : 'Confirm Stock Out'}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
