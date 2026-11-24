import React, { useState } from 'react';
import {
  ArrowRight,
  Check,
  Crown,
  CreditCard,
  RotateCcw,
  ShieldCheck,
  Users,
  X,
  Zap,
} from 'lucide-react';

interface PricingPageProps {
  onLoginClick: () => void;
}

type PlanKey = 'starter' | 'professional' | 'business';
type BillingCycle = 'monthly' | 'annual';

interface Plan {
  key: PlanKey;
  name: string;
  subtitle: string;
  monthly: number;
  annual: number;
  originalMonthly: number;
  originalAnnual: number;
  customers: string;
  orders: string;
  popular?: boolean;
  features: { label: string; enabled: boolean; note?: string }[];
}

const plans: Plan[] = [
  {
    key: 'starter',
    name: 'Starter (Free)',
    subtitle: '100% Free for Small Tailor Shops',
    monthly: 0,
    annual: 0,
    originalMonthly: 0,
    originalAnnual: 0,
    customers: '30 Customers',
    orders: '30 Orders / month',
    features: [
      { label: 'WhatsApp Order Details Sharing (1-Click)', enabled: true },
      { label: 'Measurement Specs & History', enabled: true },
      { label: 'Order Status & Receipt Print', enabled: true },
      { label: 'Payment & Ledger Tracking', enabled: true },
      { label: 'Offline Cloud Synchronization', enabled: true },
      { label: 'Digital Shop & Find Tailors Directory', enabled: false },
      { label: 'Automated Email Notifications', enabled: false },
      { label: 'Customer Portal (Track Order)', enabled: false },
      { label: 'Inventory & POS System', enabled: false },
      { label: 'Multi-Staff & Team Management', enabled: false },
    ],
  },
  {
    key: 'professional',
    name: 'Professional',
    subtitle: 'For Growing Tailor Businesses',
    monthly: 499,
    annual: 4999,
    originalMonthly: 665,
    originalAnnual: 6665,
    customers: '100 Customers',
    orders: '100 Orders / month',
    features: [
      { label: 'WhatsApp Order Details Sharing (1-Click)', enabled: true },
      { label: 'Digital Shop & Find Tailors Directory Listing', enabled: true },
      { label: 'Automated Email Notifications (On Order Create)', enabled: true },
      { label: 'Customer Portal (Online Order Tracking)', enabled: true },
      { label: 'Measurement Specs & Custom Suits', enabled: true },
      { label: 'Thermal & A4 Invoice Printing', enabled: true },
      { label: 'Payment Tracking & Complete Ledger', enabled: true },
      { label: 'Advanced Reports & Revenue Analytics', enabled: true },
      { label: 'Inventory & POS System', enabled: false },
      { label: 'Multi-Staff & Team Management', enabled: false },
    ],
  },
  {
    key: 'business',
    name: 'Business',
    subtitle: 'For Modern Tailoring Studios & Boutiques',
    monthly: 999,
    annual: 9999,
    originalMonthly: 1332,
    originalAnnual: 13332,
    customers: 'Unlimited Customers',
    orders: 'Unlimited Orders',
    popular: true,
    features: [
      { label: 'Everything in Professional Plan', enabled: true },
      { label: 'Digital Shop & Featured Directory Placement', enabled: true },
      { label: 'WhatsApp & Automated Email Notifications', enabled: true },
      { label: 'Full Retail POS & Fabric Inventory', enabled: true },
      { label: 'Multi-Staff & Karigar Worker Accounts', enabled: true },
      { label: 'Piece-rate & Wage Calculation System', enabled: true },
      { label: 'Barcode & Thermal Slip Generation', enabled: true },
      { label: 'Workshop & Production Management', enabled: true },
      { label: 'Customer Portal & Live Order Tracking', enabled: true },
      { label: 'Priority VIP Customer Support', enabled: true },
    ],
  },
];

const saveSelectedPlan = (plan: Plan, billingCycle: BillingCycle) => {
  try {
    localStorage.setItem(
      'darzzy_selected_plan',
      JSON.stringify({
        plan: plan.key,
        planName: plan.name,
        billingCycle,
        amount: billingCycle === 'monthly' ? plan.monthly : plan.annual,
        selectedAt: new Date().toISOString(),
      }),
    );
  } catch {
    // Pricing should still work if browser storage is unavailable.
  }
};

export const PricingPage: React.FC<PricingPageProps> = ({ onLoginClick }) => {
  const [flipped, setFlipped] = useState<Record<PlanKey, boolean>>({
    starter: false,
    professional: false,
    business: false,
  });
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [selectedCycle, setSelectedCycle] = useState<BillingCycle>('monthly');

  const toggleCard = (key: PlanKey) => {
    setFlipped((current) => ({ ...current, [key]: !current[key] }));
  };

  const choosePlan = (plan: Plan, cycle: BillingCycle) => {
    saveSelectedPlan(plan, cycle);
    setSelectedPlan(plan);
    setSelectedCycle(cycle);
  };

  return (
    <main className="flex-1 bg-[radial-gradient(circle_at_top,#F1FAF4_0%,#F8F7F2_48%,#EEF7F1_100%)] py-10 sm:py-14 lg:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EAF5EF] border border-[#A7E2BE] text-[#075B3A] text-xs font-bold">
            <CreditCard className="w-4 h-4" />
            Simple Manual Billing
          </div>
          <h1 className="mt-4 text-4xl sm:text-5xl lg:text-[54px] font-semibold tracking-[-0.025em] text-[#172033] leading-tight">
            Simple Plans for Every <span className="text-[#075B3A]">Tailor</span>
          </h1>
          <p className="mt-4 text-base sm:text-lg text-[#30476A] leading-relaxed">
            Choose the plan that fits your business. Monthly and annual options with simple manual payment and DARZZY support.
          </p>
          <div className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#075B3A] bg-white/70 border border-emerald-100 rounded-full px-4 py-2 shadow-sm">
            <RotateCcw className="w-4 h-4" />
            Click any card to see its Annual Plan
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
          {plans.map((plan) => {
            const isFlipped = flipped[plan.key];
            const price = isFlipped ? plan.annual : plan.monthly;
            const cycle: BillingCycle = isFlipped ? 'annual' : 'monthly';

            return (
              <div key={plan.key} className="relative h-[820px] sm:h-[760px]" style={{ perspective: '1400px' }}>
                <div
                  className="relative w-full h-full transition-transform duration-500"
                  style={{ transformStyle: 'preserve-3d', transform: isFlipped ? 'rotateY(180deg)' : 'rotateY(0deg)' }}
                >
                  {/* Front */}
                  <div
                    className={`absolute inset-0 rounded-[28px] border bg-white shadow-[0_18px_50px_rgba(7,91,58,0.09)] p-5 sm:p-7 flex flex-col ${plan.popular ? 'border-[#075B3A] ring-2 ring-[#A7E2BE]/70' : 'border-emerald-100'}`}
                    style={{ backfaceVisibility: 'hidden' }}
                  >
                    {plan.popular && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full bg-[#075B3A] text-white text-[11px] font-black uppercase tracking-wider shadow-md">
                        Most Popular
                      </div>
                    )}
                    <PlanHeader plan={plan} />
                    <PlanPrice plan={plan} price={price} cycle="monthly" />
                    <PlanFeatures plan={plan} />
                    <div className="mt-auto space-y-3 pt-3">
                      <button
                        type="button"
                        onClick={() => choosePlan(plan, cycle)}
                        className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-[#075B3A] hover:bg-[#064E31] text-white font-bold shadow-md hover:shadow-lg transition-all cursor-pointer active:scale-98"
                      >
                        Get Started <ArrowRight className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleCard(plan.key)}
                        className="w-full text-xs font-bold text-[#075B3A] inline-flex items-center justify-center gap-2 py-2 cursor-pointer hover:underline"
                      >
                        Click to see Annual Plan <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                    {/* Back */}
                    <div
                      className={`absolute inset-0 rounded-[28px] border bg-[#073B28] text-white shadow-[0_18px_50px_rgba(7,59,40,0.20)] p-5 sm:p-7 flex flex-col ${plan.popular ? 'border-[#A7E2BE]' : 'border-[#075B3A]'}`}
                      style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}
                    >
                      <div className="flex items-center justify-between gap-3 border-b border-white/10 pb-5">
                        <div>
                          <p className="text-[10px] uppercase tracking-[0.18em] text-emerald-200/70 font-bold">Annual Plan (25% OFF)</p>
                          <h2 className="text-2xl font-bold mt-1">{plan.name}</h2>
                          <p className="text-xs text-emerald-100/70 mt-1">{plan.subtitle}</p>
                        </div>
                        {plan.popular ? <Crown className="w-6 h-6 text-emerald-200" /> : <Zap className="w-6 h-6 text-emerald-200" />}
                      </div>

                      <div className="mt-6">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-sm text-emerald-200/60 line-through font-semibold">
                            Rs. {plan.originalAnnual.toLocaleString()}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-emerald-400/20 text-emerald-200 text-[11px] font-bold border border-emerald-300/30">
                            25% OFF
                          </span>
                        </div>
                        <div className="flex items-end gap-2">
                          <span className="text-4xl sm:text-5xl font-black">Rs. {plan.annual.toLocaleString()}</span>
                          <span className="text-sm text-emerald-100/70 pb-2">/ year</span>
                        </div>
                        <p className="text-xs text-emerald-100/80 mt-1">Special 25% discounted price on annual subscription.</p>
                      </div>

                      <div className="mt-6 grid grid-cols-2 gap-3">
                        <LimitBox icon={<Users className="w-4 h-4" />} label="Customers" value={plan.customers.replace(' Customers', '')} />
                        <LimitBox icon={<CreditCard className="w-4 h-4" />} label="Orders" value={plan.orders.replace(' Orders / month', '').replace(' Orders', '')} />
                      </div>

                      <div className="mt-5 space-y-2.5 flex-1 min-h-0 overflow-y-auto pr-1">
                        {plan.features.map((feature) => (
                          <div key={feature.label} className={`flex items-center gap-2.5 text-sm ${feature.enabled ? 'text-emerald-50' : 'text-emerald-100/40'}`}>
                            <span className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${feature.enabled ? 'bg-emerald-300/15 text-emerald-200' : 'bg-white/5 text-emerald-100/30'}`}>
                              {feature.enabled ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                            </span>
                            <span>{feature.label}</span>
                          </div>
                        ))}
                      </div>

                      <div className="mt-auto space-y-3">
                        <button
                          type="button"
                          onClick={() => choosePlan(plan, 'annual')}
                          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-white text-[#075B3A] hover:bg-emerald-50 font-bold shadow-md transition-all cursor-pointer"
                        >
                          Choose Annual Plan <ArrowRight className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleCard(plan.key)}
                          className="w-full text-xs font-bold text-emerald-100 inline-flex items-center justify-center gap-2 py-2 cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Back to Monthly Plan
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-10 max-w-4xl mx-auto rounded-3xl border border-emerald-100 bg-white/80 backdrop-blur-sm p-5 sm:p-6 flex flex-col sm:flex-row gap-4 items-start sm:items-center shadow-sm">
            <div className="w-11 h-11 rounded-2xl bg-[#EAF5EF] text-[#075B3A] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="font-bold text-[#172033]">Manual payment — simple and verified (25% Discount Active)</p>
              <p className="text-sm text-[#30476A] mt-1 leading-relaxed">
                All listed prices include a special 25% discount. Select a plan, submit your DARZZY account request, then confirm payment with the DARZZY team. Your selected plan is saved with the request so the correct subscription can be activated after payment verification.
              </p>
            </div>
          </div>
        </div>

        {selectedPlan && (
          <div className="fixed inset-0 z-[80] bg-slate-950/45 backdrop-blur-sm p-4 flex items-center justify-center" role="dialog" aria-modal="true">
            <div className="w-full max-w-lg rounded-3xl bg-white border border-emerald-100 shadow-2xl p-6 sm:p-7 relative">
              <button
                type="button"
                onClick={() => setSelectedPlan(null)}
                className="absolute right-4 top-4 w-9 h-9 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center hover:bg-slate-200 cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
              <div className="flex items-center gap-2">
                <p className="text-xs uppercase tracking-wider font-black text-[#075B3A]">Selected DARZZY Plan</p>
                <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-black border border-rose-200">25% DISCOUNTED</span>
              </div>
              <h2 className="text-2xl font-bold text-[#172033] mt-1">{selectedPlan.name}</h2>
              <div className="mt-4 rounded-2xl bg-[#F1F8F3] border border-emerald-100 p-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500 font-semibold">Billing</p>
                  <p className="font-bold text-[#075B3A]">{selectedCycle === 'annual' ? 'Annual' : 'Monthly'}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-400 line-through font-semibold">
                    Original: Rs. {(selectedCycle === 'annual' ? selectedPlan.originalAnnual : selectedPlan.originalMonthly).toLocaleString()}
                  </p>
                  <p className="text-xl font-black text-[#172033]">
                    Rs. {(selectedCycle === 'annual' ? selectedPlan.annual : selectedPlan.monthly).toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                <div className="flex gap-3">
                  <span className="w-7 h-7 rounded-full bg-[#075B3A] text-white flex items-center justify-center text-xs font-bold">1</span>
                  <p className="text-sm text-slate-700 pt-1">Continue to your DARZZY account request.</p>
                </div>
                <div className="flex gap-3">
                  <span className="w-7 h-7 rounded-full bg-[#075B3A] text-white flex items-center justify-center text-xs font-bold">2</span>
                  <p className="text-sm text-slate-700 pt-1">Confirm the manual payment method with the DARZZY team.</p>
                </div>
                <div className="flex gap-3">
                  <span className="w-7 h-7 rounded-full bg-[#075B3A] text-white flex items-center justify-center text-xs font-bold">3</span>
                  <p className="text-sm text-slate-700 pt-1">After payment verification, DARZZY activates the selected subscription.</p>
                </div>
              </div>

              <div className="mt-6 flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPlan(null);
                    onLoginClick();
                  }}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#075B3A] hover:bg-[#064E31] text-white font-bold cursor-pointer"
                >
                  Continue to Account Request <ArrowRight className="w-4 h-4" />
                </button>
                <a
                  href={`https://wa.me/923134875992?text=${encodeURIComponent(`Assalam-o-Alaikum DARZZY Team, I want to subscribe to the ${selectedPlan.name} plan with the 25% discount.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl border border-[#075B3A] text-[#075B3A] font-bold hover:bg-[#EAF5EF]"
                >
                  WhatsApp DARZZY
                </a>
              </div>
            </div>
          </div>
        )}
      </main>
    );
  };

  const PlanHeader: React.FC<{ plan: Plan }> = ({ plan }) => (
    <div className="flex items-start justify-between gap-4">
      <div>
        <div className="flex items-center gap-2">
          <p className="text-xs uppercase tracking-[0.16em] font-black text-[#075B3A]">{plan.name}</p>
          {plan.monthly === 0 ? (
            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-[#075B3A] text-[10px] font-black border border-emerald-300">
              FREE FOREVER
            </span>
          ) : (
            <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 text-[10px] font-black border border-rose-200/80">
              25% OFF
            </span>
          )}
        </div>
        <h2 className="text-2xl font-bold text-[#172033] mt-1">{plan.subtitle}</h2>
      </div>
      <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${plan.popular ? 'bg-[#075B3A] text-white' : 'bg-[#EAF5EF] text-[#075B3A]'}`}>
        {plan.popular ? <Crown className="w-5 h-5" /> : <Zap className="w-5 h-5" />}
      </div>
    </div>
  );

  const PlanPrice: React.FC<{ plan: Plan; price: number; cycle: BillingCycle }> = ({ plan, price, cycle }) => {
    const originalPrice = cycle === 'annual' ? plan.originalAnnual : plan.originalMonthly;
    const isFree = plan.monthly === 0;

    return (
      <div className="mt-6 pb-5 border-b border-slate-100">
        {!isFree ? (
          <div className="flex items-center gap-2 mb-1">
            <span className="text-sm sm:text-base text-slate-400 line-through font-semibold">
              Rs. {originalPrice.toLocaleString()}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[11px] font-black border border-rose-200">
              25% OFF
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-black border border-emerald-200">
              100% Free Plan
            </span>
          </div>
        )}
        <div className="flex items-end gap-2">
          <span className="text-4xl sm:text-5xl font-black text-[#172033]">
            {isFree ? 'Free' : `Rs. ${price.toLocaleString()}`}
          </span>
          <span className="text-sm text-slate-500 pb-2">
            {isFree ? '(No Card Required)' : `/ ${cycle === 'annual' ? 'year' : 'mo'}`}
          </span>
        </div>
        <p className="text-[11px] text-emerald-700 font-semibold mt-1">
          {isFree ? 'Includes 30 Customers & 30 Orders / month' : '25% Special Discount Applied'}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <LimitBox icon={<Users className="w-4 h-4" />} label="Customers" value={plan.customers.replace(' Customers', '')} light />
          <LimitBox icon={<CreditCard className="w-4 h-4" />} label="Orders" value={plan.orders.replace(' Orders / month', '').replace(' Orders', '')} light />
        </div>
      </div>
    );
  };

  const PlanFeatures: React.FC<{ plan: Plan }> = ({ plan }) => (
    <div className="mt-5 space-y-2.5 flex-1 min-h-0 overflow-y-auto pr-1">
      {plan.features.map((feature) => (
        <div key={feature.label} className={`flex items-center gap-2.5 text-sm ${feature.enabled ? 'text-slate-800 font-medium' : 'text-slate-500'}`}>
          <span className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${feature.enabled ? 'bg-[#EAF5EF] text-[#075B3A]' : 'bg-slate-100 text-slate-400'}`}>
            {feature.enabled ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
          </span>
          <span>{feature.label}</span>
        </div>
      ))}
    </div>
  );

const LimitBox: React.FC<{ icon: React.ReactNode; label: string; value: string; light?: boolean }> = ({ icon, label, value, light }) => (
  <div className={`rounded-2xl border p-3 ${light ? 'border-emerald-100 bg-[#F8FCF9]' : 'border-white/10 bg-white/5'}`}>
    <div className={`flex items-center gap-1.5 text-[10px] uppercase tracking-wider font-bold ${light ? 'text-slate-500' : 'text-emerald-100/60'}`}>
      {icon} {label}
    </div>
    <p className={`text-sm font-black mt-1 ${light ? 'text-[#075B3A]' : 'text-white'}`}>{value}</p>
  </div>
);
