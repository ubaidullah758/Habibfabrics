import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Search,
  User,
  UserPlus,
  X,
  ChevronDown,
  Check,
  Ruler,
} from 'lucide-react';
import { Customer, MeasurementUnit, WorkshopProfile } from '../types';
import { MeasurementsSection } from './MeasurementsSection';
import { matchCustomer } from '../utils/pakistanPhone';
import { DEFAULT_WORKSHOP } from '../data/workshopProfile';
import { useLanguage } from '../context/LanguageContext';

interface MeasurementsMainViewProps {
  customers: Customer[];
  selectedCustomer: Customer | null;
  workshop?: WorkshopProfile;
  onSelectCustomer: (customer: Customer) => void;
  onSaveMeasurement: (
    customerId: string,
    garmentType: string,
    unit: MeasurementUnit,
    values: Record<string, string>,
    notes: string,
    updatedBy: string
  ) => void;
  onDeleteMeasurement: (customerId: string, measurementId: string) => void;
  onQuickOrder: (customer: Customer) => void;
  onOpenAddCustomer: () => void;
  onViewProfile: (customer: Customer) => void;
  onBackToDashboard?: () => void;
  canPrintSlip?: boolean;
}

function getInitials(name?: string): string {
  const clean = (name || '').trim();
  if (!clean) return 'C';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
}

export const MeasurementsMainView: React.FC<MeasurementsMainViewProps> = ({
  customers,
  selectedCustomer,
  workshop = DEFAULT_WORKSHOP,
  onSelectCustomer,
  onSaveMeasurement,
  onDeleteMeasurement,
  onQuickOrder,
  onOpenAddCustomer,
  canPrintSlip = true,
}) => {
  const { tr, isRTL } = useLanguage();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Always show a customer immediately so the Measurements form opens directly
  const activeCustomer = useMemo(() => {
    if (selectedCustomer) {
      return customers.find((c) => c.id === selectedCustomer.id) || selectedCustomer;
    }
    return customers[0] || null;
  }, [customers, selectedCustomer]);

  const filteredCustomers = useMemo(() => {
    if (!customerSearch.trim()) return customers;
    return customers.filter((c) => matchCustomer(c, customerSearch));
  }, [customers, customerSearch]);

  // Close dropdown on outside click or Escape
  useEffect(() => {
    if (!dropdownOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
        setCustomerSearch('');
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDropdownOpen(false);
        setCustomerSearch('');
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [dropdownOpen]);

  // Focus search input when opening dropdown
  useEffect(() => {
    if (dropdownOpen) {
      setTimeout(() => searchInputRef.current?.focus(), 40);
    }
  }, [dropdownOpen]);

  // Empty state if no customers exist yet
  if (!activeCustomer) {
    return (
      <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-4 max-w-4xl mx-auto animate-in fade-in duration-200">
        <h1 className="text-2xl sm:text-[28px] font-extrabold text-[#0B1F3A] tracking-tight">
          {tr('Measurements', 'ناپ', 'Naap')}
        </h1>
        <div className="bg-white rounded-2xl border border-slate-200/70 p-8 text-center space-y-3 shadow-[0_2px_10px_rgba(11,31,58,0.03)]">
          <div className="w-12 h-12 rounded-full bg-[#F4F5F7] text-slate-400 flex items-center justify-center mx-auto">
            <User className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-[#0B1F3A]">
              {tr('No customers yet', 'ابھی کوئی کسٹمر نہیں', 'Abhi koi customer nahi')}
            </h3>
            <p className="text-xs text-slate-400 mt-1 max-w-xs mx-auto">
              {tr(
                'Add a customer first to record measurements.',
                'ناپ لکھنے کے لیے پہلے کسٹمر شامل کریں۔',
                'Naap likhne ke liye pehle customer add karein.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAddCustomer}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0B1F3A] hover:bg-[#102B4F] text-white font-bold text-xs cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5 text-[#E4B334]" />
            <span>{tr('Add Customer', 'نیا کسٹمر', 'Add Customer')}</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-4 max-w-5xl mx-auto animate-in fade-in duration-200">
      {/* Slim Top Customer Selector Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/80 px-3 py-2.5 sm:px-4 sm:py-3 shadow-[0_2px_10px_rgba(11,31,58,0.03)] flex items-center justify-between gap-3">
        <div ref={dropdownRef} className="relative flex-1 min-w-0">
          <button
            type="button"
            id="measurement-customer-select-btn"
            onClick={() => setDropdownOpen((o) => !o)}
            className="w-full flex items-center justify-between gap-3 text-start px-2 py-1 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-[#0B1F3A] text-white text-xs font-bold flex items-center justify-center shrink-0">
                {getInitials(activeCustomer.name)}
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-[#0B1F3A] truncate">{activeCustomer.name}</div>
                <div dir="ltr" className="text-[11px] font-medium text-slate-400 tabular-nums truncate text-start">
                  {activeCustomer.mobile || tr('Select customer', 'کسٹمر منتخب کریں', 'Select customer')}
                </div>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-[#F4F5F7] text-[#0B1F3A] text-xs font-bold shrink-0">
              <span className="hidden sm:inline">{tr('Select Customer', 'کسٹمر منتخب کریں', 'Select Customer')}</span>
              <ChevronDown className={`w-3.5 h-3.5 transition-transform ${dropdownOpen ? 'rotate-180' : ''}`} />
            </div>
          </button>

          {dropdownOpen && (
            <div className="absolute start-0 end-0 sm:end-auto sm:w-96 top-full mt-2 z-40 bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
              <div className="p-2.5 border-b border-slate-100">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={customerSearch}
                    onChange={(e) => setCustomerSearch(e.target.value)}
                    placeholder={tr('Search name or mobile...', 'نام یا موبائل لکھیں...', 'Naam ya mobile likhein...')}
                    className="w-full ps-9 pe-8 py-2 bg-[#F6F7FA] focus:bg-white border border-slate-200/80 rounded-xl text-xs font-medium text-[#0B1F3A] placeholder:text-slate-400 focus:outline-hidden focus:ring-2 focus:ring-[#0B1F3A]/10"
                  />
                  {customerSearch && (
                    <button
                      type="button"
                      onClick={() => setCustomerSearch('')}
                      className="absolute end-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-[#0B1F3A] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div className="max-h-64 overflow-y-auto divide-y divide-slate-50">
                {filteredCustomers.length > 0 ? (
                  filteredCustomers.map((c) => {
                    const isSelected = c.id === activeCustomer.id;
                    const mCount = c.measurements?.length || 0;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => {
                          onSelectCustomer(c);
                          setDropdownOpen(false);
                          setCustomerSearch('');
                        }}
                        className={`w-full px-3.5 py-2.5 flex items-center justify-between gap-2.5 text-start transition-colors cursor-pointer ${
                          isSelected ? 'bg-[#EEF3F9]' : 'hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-full bg-[#0B1F3A] text-white text-[11px] font-bold flex items-center justify-center shrink-0">
                            {getInitials(c.name)}
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-[#0B1F3A] truncate">{c.name}</p>
                            <p dir="ltr" className="text-[11px] text-slate-400 tabular-nums truncate text-start">
                              {c.mobile || '—'}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {mCount > 0 && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-semibold">
                              <Ruler className="w-2.5 h-2.5" />
                              {mCount}
                            </span>
                          )}
                          {isSelected && <Check className="w-4 h-4 text-[#0B1F3A]" />}
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <p className="p-4 text-center text-xs text-slate-400">
                    {tr('No customer found', 'کوئی کسٹمر نہیں ملا', 'Koi customer nahi mila')}
                  </p>
                )}
              </div>

              <div className="p-2 border-t border-slate-100 bg-slate-50/70">
                <button
                  type="button"
                  onClick={() => {
                    setDropdownOpen(false);
                    setCustomerSearch('');
                    onOpenAddCustomer();
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-[#0B1F3A] text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5 text-[#C89214]" />
                  <span>{tr('Add Customer', 'نیا کسٹمر', 'Add Customer')}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Measurements Form opens directly */}
      <MeasurementsSection
        customer={activeCustomer}
        workshop={workshop}
        onSaveMeasurement={onSaveMeasurement}
        onDeleteMeasurement={onDeleteMeasurement}
        onQuickOrder={onQuickOrder}
        canPrintSlip={canPrintSlip}
      />
    </div>
  );
};
