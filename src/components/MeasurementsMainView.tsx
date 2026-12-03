import React, { useState } from 'react';
import { 
  Ruler, 
  Search, 
  User, 
  UserPlus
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
  canPrintSlip?: boolean;
}

export const MeasurementsMainView: React.FC<MeasurementsMainViewProps> = ({
  customers,
  selectedCustomer,
  workshop = DEFAULT_WORKSHOP,
  onSaveMeasurement,
  onDeleteMeasurement,
  onQuickOrder,
  onOpenAddCustomer,
  canPrintSlip = true,
}) => {
  const { t, tr, isRTL } = useLanguage();
  const [customerSearch, setCustomerSearch] = useState('');

  const filteredCustomers = customers.filter((c) => matchCustomer(c, customerSearch));
  const activeCustomer = customerSearch.trim()
    ? (filteredCustomers[0] || null)
    : (selectedCustomer || customers[0] || null);

  return (
    <div dir={isRTL ? 'rtl' : 'ltr'} className="space-y-6 animate-in fade-in duration-200">
      {/* Measurement Book Header */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#0B1F3A] text-white flex items-center justify-center shadow-sm shrink-0">
              <Ruler className="w-5 h-5 text-[#E4B334]" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 font-sans">{t('measure.title', 'Customer Measurements')}</h1>
              <p className="text-sm text-slate-500 mt-1">{t('measure.subtitle', 'Save accurate measurements and keep every customer fitting details ready for the next order.')}</p>
            </div>
          </div>
          <div className="relative w-full md:w-[360px]">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              id="measurement-customer-search"
              type="text"
              placeholder={t('cust.searchPlaceholder', 'Search customer by name or mobile...')}
              value={customerSearch}
              onChange={(e) => setCustomerSearch(e.target.value)}
              className="w-full pl-10 pr-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:bg-white focus:border-[#0B1F3A] focus:ring-2 focus:ring-[#0B1F3A]/10"
            />
          </div>
        </div>
      </div>

      {/* Linked Measurements Section for the Active Customer */}
      {activeCustomer ? (
        <MeasurementsSection
          customer={activeCustomer}
          workshop={workshop}
          onSaveMeasurement={onSaveMeasurement}
          onDeleteMeasurement={onDeleteMeasurement}
          onQuickOrder={onQuickOrder}
          canPrintSlip={canPrintSlip}
        />
      ) : (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-8 text-center space-y-4 shadow-xs">
          <div className="w-12 h-12 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
            <User className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900 font-sans">{t('measure.selectCustomer', 'No Customer Selected')}</h3>
            <p className="text-sm text-slate-500 mt-1 max-w-sm mx-auto">
              {tr(
                'Please register a customer or select one from the directory to view and record tailoring measurements.',
                'ناپ دیکھنے یا نیا ناپ محفوظ کرنے کے لیے پہلے کسٹمر رجسٹر کریں یا فہرست سے منتخب کریں۔',
                'Naap dekhne ya naya naap save karne ke liye pehle customer register karein ya list se select karein.'
              )}
            </p>
          </div>
          <button
            onClick={onOpenAddCustomer}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0B1F3A] hover:bg-[#071529] text-white font-semibold text-sm transition-all shadow-xs cursor-pointer"
          >
            <UserPlus className="w-4 h-4 text-[#E4B334]" />
            <span>{t('cust.add', 'Add New Customer')}</span>
          </button>
        </div>
      )}
    </div>
  );
};
