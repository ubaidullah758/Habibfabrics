import React, { useEffect } from 'react';
import { ArrowRight, MapPin, Search, Scissors, Ruler, CreditCard } from 'lucide-react';

const pages: Record<string, { title: string; description: string; heading: string; intro: string; bullets: string[]; related: {href:string; label:string}[] }> = {
  '/discover/tailors-near-me': {
    title: 'Find Tailors Near Me in Pakistan | DARZZY',
    description: 'Find nearby tailors and tailoring shops in Pakistan. Explore services, specialties, locations and digital shop profiles with DARZZY.',
    heading: 'Find Tailors Near Me in Pakistan',
    intro: 'Use DARZZY to discover nearby tailoring businesses, explore their services and connect with a tailor that fits your needs.',
    bullets: ['Search tailors by city, area or service', 'Use Near Me to find businesses around your location', 'Explore services, specialties, reviews and portfolio work', 'Open a digital shop profile and connect directly'],
    related: [{href:'/discover/tailors-by-city',label:'Find Tailors by City'}, {href:'/discover/tailor-services',label:'Tailor Services'}, {href:'/discover/boutiques-near-me',label:'Find Boutiques Near Me'}]
  },
  '/discover/tailors-by-city': {
    title: 'Find Tailors by City in Pakistan | DARZZY',
    description: 'Discover tailoring shops by city in Pakistan. Browse local tailor businesses, services and digital shop profiles with DARZZY.',
    heading: 'Find Tailors by City in Pakistan',
    intro: 'DARZZY helps customers explore tailoring businesses by city and discover services available in their local area.',
    bullets: ['Explore local tailoring businesses by city', 'Compare services and specialties without leaving DARZZY', 'Open individual business profiles for contact details', 'Use Near Me when you want location-based discovery'],
    related: [{href:'/discover/tailors-near-me',label:'Find Tailors Near Me'}, {href:'/discover/tailor-services',label:'Tailor Services'}, {href:'/discover/digital-tailoring-shops',label:'Digital Tailoring Shops'}]
  },
  '/discover/tailor-services': {
    title: 'Tailor Services in Pakistan | DARZZY',
    description: 'Explore tailoring services such as Shalwar Kameez, men’s suits, waistcoats, Kurta Pajama, Sherwani and alterations with DARZZY.',
    heading: 'Tailor Services & Specialties',
    intro: 'Explore tailoring services and specialties offered by businesses listed on DARZZY, from everyday garments to formal wear and alterations.',
    bullets: ['Shalwar Kameez tailoring', 'Men’s suits and formal wear', 'Waistcoats and Kurta Pajama', 'Sherwani and Prince Coat tailoring', 'Alterations and fitting services'],
    related: [{href:'/discover/tailors-near-me',label:'Find Tailors Near Me'}, {href:'/discover/tailors-by-city',label:'Find Tailors by City'}, {href:'/discover/boutiques-near-me',label:'Find Boutiques Near Me'}]
  },
  '/discover/boutiques-near-me': {
    title: 'Find Boutiques Near Me in Pakistan | DARZZY',
    description: 'Discover nearby boutiques and fashion businesses in Pakistan. Explore services, locations and digital profiles with DARZZY.',
    heading: 'Find Boutiques Near Me',
    intro: 'Discover boutiques and fashion businesses near you, explore what they offer and connect through their DARZZY business profiles.',
    bullets: ['Discover boutiques by location', 'Explore services and specialties', 'View business profiles and portfolio work', 'Connect directly with listed businesses'],
    related: [{href:'/discover/tailors-near-me',label:'Find Tailors Near Me'}, {href:'/discover/tailor-services',label:'Tailor Services'}, {href:'/discover/digital-tailoring-shops',label:'Digital Tailoring Shops'}]
  },
  '/discover/tailor-measurements-orders': {
    title: 'Tailor Measurements & Order Management Software | DARZZY',
    description: 'Manage digital customer measurements, tailoring orders, payments and repeat customer records with DARZZY.',
    heading: 'Tailor Measurements & Order Management',
    intro: 'DARZZY gives tailoring businesses a digital workspace for customer records, measurements, orders, payments and repeat visits.',
    bullets: ['Save reusable customer measurement profiles', 'Search customers quickly by mobile number or name', 'Track orders, due dates, statuses and payments', 'Keep customer and measurement history organized'],
    related: [{href:'/discover/digital-tailoring-shops',label:'Digital Tailoring Shops'}, {href:'/discover/tailor-services',label:'Tailor Services'}, {href:'/discover/digital-tailoring-shops',label:'DARZZY Features'}]
  },
  '/discover/digital-tailoring-shops': {
    title: 'Digital Tailoring Shop Software in Pakistan | DARZZY',
    description: 'Create a digital shop presence and manage customers, measurements, orders, payments and staff with DARZZY tailoring software.',
    heading: 'Digital Tailoring Shops',
    intro: 'DARZZY connects day-to-day workshop management with a digital business profile so tailoring businesses can manage work and be discovered online.',
    bullets: ['Digital shop profile with services and specialties', 'Customer and measurement management', 'Orders and payment tracking', 'Staff management and workshop workflows', 'Customer discovery through local business listings'],
    related: [{href:'/discover/tailor-measurements-orders',label:'Measurements & Orders'}, {href:'/discover/tailors-near-me',label:'Find Tailors Near Me'}, {href:'/discover/digital-tailoring-shops',label:'DARZZY Features'}]
  }
};

export const DiscoverSeoPage: React.FC<{ path: string; onLoginClick: () => void }> = ({ path, onLoginClick }) => {
  const page = pages[path] || pages['/discover/tailors-near-me'];
  useEffect(() => {
    document.title = page.title;
    const setMeta = (name: string, content: string) => {
      let el = document.querySelector(`meta[name="${name}"]`) as HTMLMetaElement | null;
      if (!el) { el = document.createElement('meta'); el.name = name; document.head.appendChild(el); }
      el.content = content;
    };
    setMeta('description', page.description);
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) { canonical = document.createElement('link'); canonical.rel = 'canonical'; document.head.appendChild(canonical); }
    canonical.href = `https://www.darzzy.com${path}`;
  }, [page, path]);

  return <main className="min-h-screen bg-[#F8F7F2] text-[#172033]">
    <header className="bg-[#075B3A] text-white py-14 sm:py-20">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <a href="/" className="inline-flex items-center gap-2 text-emerald-100 hover:text-white text-sm font-semibold mb-8">← DARZZY Home</a>
        <p className="text-emerald-300 text-xs font-bold tracking-[0.2em] uppercase">DARZZY DISCOVER</p>
        <h1 className="text-4xl sm:text-5xl font-bold tracking-tight mt-3 max-w-4xl">{page.heading}</h1>
        <p className="mt-5 text-base sm:text-lg text-emerald-50/90 max-w-3xl leading-relaxed">{page.intro}</p>
      </div>
    </header>
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="grid lg:grid-cols-[1.4fr_.8fr] gap-8">
        <article className="bg-white rounded-3xl border border-slate-200 p-7 sm:p-10 shadow-sm">
          <h2 className="text-2xl font-bold">Explore with DARZZY</h2>
          <ul className="mt-6 space-y-4">
            {page.bullets.map((item, i) => <li key={item} className="flex gap-3 items-start"><span className="mt-1 w-6 h-6 rounded-full bg-[#EAF5EF] text-[#075B3A] flex items-center justify-center text-xs font-bold">{i+1}</span><span className="text-slate-700 leading-relaxed">{item}</span></li>)}
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="/find-tailors" className="inline-flex items-center gap-2 rounded-xl bg-[#075B3A] text-white px-5 py-3 font-bold text-sm">Find Tailors <MapPin className="w-4 h-4" /></a>
            <button onClick={onLoginClick} className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-5 py-3 font-bold text-sm text-slate-700">Login to DARZZY <ArrowRight className="w-4 h-4" /></button>
          </div>
        </article>
        <aside className="bg-white rounded-3xl border border-slate-200 p-7 shadow-sm">
          <h2 className="font-bold text-lg">Related DARZZY pages</h2>
          <nav className="mt-4 space-y-2" aria-label="Related pages">
            {page.related.map(link => <a key={link.href} href={link.href} className="flex items-center justify-between gap-3 rounded-xl px-4 py-3 bg-slate-50 hover:bg-[#EAF5EF] text-sm font-semibold text-slate-700 hover:text-[#075B3A]"><span>{link.label}</span><ArrowRight className="w-4 h-4 shrink-0" /></a>)}
          </nav>
          <div className="mt-6 grid grid-cols-2 gap-3 text-xs font-semibold text-slate-600">
            <div className="rounded-xl bg-[#F8F7F2] p-4"><Search className="w-4 h-4 text-[#075B3A] mb-2" />Local discovery</div>
            <div className="rounded-xl bg-[#F8F7F2] p-4"><Scissors className="w-4 h-4 text-[#075B3A] mb-2" />Tailor tools</div>
            <div className="rounded-xl bg-[#F8F7F2] p-4"><Ruler className="w-4 h-4 text-[#075B3A] mb-2" />Measurements</div>
            <div className="rounded-xl bg-[#F8F7F2] p-4"><CreditCard className="w-4 h-4 text-[#075B3A] mb-2" />Payments</div>
          </div>
        </aside>
      </div>
    </section>
  </main>;
};
