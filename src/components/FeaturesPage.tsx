import React from 'react';
import { Smartphone, Languages, Ruler, Clock, Printer, CreditCard, MapPin, Users, UserCog, Check, X as CloseIcon, ArrowRight, Search, Store } from 'lucide-react';

interface FeaturesPageProps { onLoginClick: () => void; onExploreDemo?: () => void; }

export const FeaturesPage: React.FC<FeaturesPageProps> = ({ onLoginClick, onExploreDemo }) => {
  const featureList = [
    [Smartphone,'Local 03XX Mobile Search','Find repeat customers quickly with a Pakistani local mobile number.'],
    [Languages,'English + Urdu','Keep familiar tailoring labels and measurements easy to understand.'],
    [Ruler,'Smart Measurement Profiles','Save fitting records and reuse them when the customer returns.'],
    [Clock,'Pending & Completed Tracking','See what is pending, what is ready and what needs attention.'],
    [Printer,'A4 Workshop Cutting Slips','Create clean print-ready cutting information for the workshop.'],
    [CreditCard,'Payments & Balances','Record advances, balances and payment methods in one history.'],
    [MapPin,'Find Tailors Near You','Customers can discover nearby businesses and explore their services.'],
    [Store,'Digital Shop Profile','Show services, location, specialties and portfolio work.'],
    [UserCog,'Staff Management','Manage staff access and organize work without losing control of your records.'],
  ] as const;
  const compare = [
    ['Customer Search','Flip through paper pages','Search by 03XX mobile or name'],
    ['Measurements','Handwritten pages can be misplaced','Digital size profiles ready for repeat orders'],
    ['Orders','Manual notes and status memory','Pending / completed tracking with delivery dates'],
    ['Workshop Slip','Handwritten cutting notes','Standardized A4 cutting information'],
    ['Customer Discovery','No built-in local directory','Find nearby tailors and explore services'],
    ['Business Presence','Paper-only reputation','Digital shop profile and portfolio'],
  ];
  return <div className="public-pro-page py-12 sm:py-16">
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <section className="features-intro mb-16 sm:mb-20">
        <div className="max-w-4xl"><p className="public-kicker">THE DARZZY TOOLKIT</p><h1 className="public-display">Everything behind a <span>better tailoring workflow.</span></h1><p className="public-lead">Purpose-built tools for customer records, measurements, orders, payments, staff and customer discovery — without making the work feel complicated.</p></div>
        <div className="features-intro-note"><Search className="w-5 h-5 text-[#075B3A]"/><div><strong>Built for daily use</strong><span>Fast lookup · clear records · simple actions</span></div></div>
      </section>

      <section className="mb-20">
        <div className="max-w-3xl mb-9"><p className="public-kicker">CORE FEATURES</p><h2 className="public-section-title">A toolkit, not a wall of cards.</h2></div>
        <div className="feature-rail">
          {featureList.map(([Icon,title,desc],i)=><div className="feature-row" key={title}><div className="feature-row-number">{String(i+1).padStart(2,'0')}</div><div className="feature-row-icon"><Icon className="w-5 h-5"/></div><div className="feature-row-copy"><h3>{title}</h3><p>{desc}</p></div><ArrowRight className="feature-row-arrow w-5 h-5"/></div>)}
        </div>
      </section>

      <section className="khata-comparison mb-20">
        <div className="khata-heading"><p className="public-kicker">OLD VS DIGITAL</p><h2 className="public-section-title">From old khata to digital khata.</h2><p>See the workflow difference at a glance.</p></div>
        <div className="khata-head"><div>Old Khata Register</div><div className="khata-arrow">→</div><div>DARZZY Digital System</div></div>
        <div className="khata-list">{compare.map(([label,oldVal,newVal])=><div className="khata-row" key={label}><div className="khata-label">{label}</div><div className="khata-old"><CloseIcon className="w-4 h-4"/>{oldVal}</div><div className="khata-new"><Check className="w-4 h-4"/>{newVal}</div></div>)}</div>
      </section>

      <section className="feature-bottom-cta"><div><p className="public-kicker">TRY IT YOURSELF</p><h2>Explore the system before you commit.</h2></div><div className="flex flex-wrap gap-3">{onExploreDemo&&<button onClick={onExploreDemo} className="public-primary">Watch Demo <ArrowRight className="w-4 h-4"/></button>}<button onClick={onLoginClick} className="public-secondary">Login to DARZZY</button></div></section>
    </div>
  </div>;
};
