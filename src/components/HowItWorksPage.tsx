import React from 'react';
import { Smartphone, Ruler, Printer, CheckCircle2, ArrowRight, MapPin, Store, Play, Users } from 'lucide-react';

interface HowItWorksPageProps { onLoginClick: () => void; onExploreDemo?: () => void; }

export const HowItWorksPage: React.FC<HowItWorksPageProps> = ({ onLoginClick, onExploreDemo }) => {
  const steps = [
    ['01','Customer registration','Add a customer with their Pakistani 03XX mobile number.','Smart search',Smartphone],
    ['02','Measurements','Save fitting details in English + Urdu and reuse them for future orders.','Never lose a size profile',Ruler],
    ['03','Orders & cutting','Create an order, add delivery details and print an A4 cutting slip.','Clear workshop handoff',Printer],
    ['04','Payments & tracking','Track pending/completed work and record advances or balances.','One clean history',CheckCircle2],
    ['05','Your digital shop','Add services, location, portfolio and business information.','Professional online presence',Store],
    ['06','Customer discovery','Customers can find nearby tailors, explore services and connect.','Local discovery',MapPin],
  ] as const;

  return <div className="public-pro-page py-12 sm:py-16">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <section className="how-works-hero mb-16 sm:mb-20">
        <div className="max-w-4xl">
          <p className="public-kicker">HOW DARZZY WORKS</p>
          <h1 className="public-display">From paper register to a <span>complete digital workflow.</span></h1>
          <p className="public-lead">DARZZY connects customer records, measurements, orders, payments and local tailor discovery in one practical workspace.</p>
          <div className="flex flex-wrap gap-3 mt-7">
            {onExploreDemo && <button onClick={onExploreDemo} className="public-primary"><Play className="w-4 h-4"/> Explore Live Demo</button>}
            <button onClick={onLoginClick} className="public-secondary">Login to DARZZY <ArrowRight className="w-4 h-4"/></button>
          </div>
        </div>
        <div className="how-works-flow" aria-hidden="true"><span>Customer</span><ArrowRight/><span>Measurement</span><ArrowRight/><span>Order</span><ArrowRight/><span>Delivery</span></div>
      </section>

      <section className="mb-18">
        <div className="flex items-end justify-between gap-6 mb-8"><div><p className="public-kicker">THE WORKFLOW</p><h2 className="public-section-title">Six simple steps. One connected system.</h2></div><div className="hidden md:flex items-center gap-2 text-sm text-slate-500"><Users className="w-4 h-4 text-[#075B3A]"/> Built around real tailor work</div></div>
        <div className="relative max-w-5xl mx-auto">
          <div className="how-timeline-line" />
          <div className="space-y-7 sm:space-y-9">
            {steps.map(([num,title,desc,label,Icon],i)=><div key={num} className={`how-step ${i%2 ? 'how-step-reverse':''}`}>
              <div className="how-step-marker"><span>{num}</span></div>
              <div className="how-step-content"><div className="how-step-icon"><Icon className="w-5 h-5"/></div><div><p className="text-xs font-bold uppercase tracking-[0.14em] text-[#075B3A]">{label}</p><h3>{title}</h3><p>{desc}</p></div></div>
            </div>)}
          </div>
        </div>
      </section>

      <section className="how-works-cta">
        <div><p className="public-kicker text-emerald-200">READY WHEN YOU ARE</p><h2>See the workflow before you start.</h2><p>Open the interactive demo and try customers, measurements and orders without creating a real account.</p></div>
        {onExploreDemo && <button onClick={onExploreDemo} className="how-cta-button">Launch Live Demo <ArrowRight className="w-4 h-4"/></button>}
      </section>
    </div>
  </div>;
};
