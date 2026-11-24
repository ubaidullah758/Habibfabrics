import React, { useEffect, useState } from 'react';
import { MessageCircle, Phone, MapPin, ShieldCheck, Facebook, Instagram, Youtube, Linkedin, Mail, PackageSearch, BookOpen, FileText, Building2 } from 'lucide-react';
import { DarzzyLogo } from './DarzzyLogo';
import { LandingNavTab } from './LandingNavbar';
import { supabase } from '../lib/supabase';
import { Link } from '../utils/router';

interface LandingFooterProps {
  onSelectTab?: (tab: LandingNavTab) => void;
  onLoginClick: () => void;
}

export const LandingFooter: React.FC<LandingFooterProps> = ({ onSelectTab, onLoginClick }) => {
  const [social, setSocial] = useState({ facebook:'', instagram:'', youtube:'', linkedin:'' });
  const whatsappUrl = 'https://wa.me/923134875992?text=Assalam-o-Alaikum%20DARZZY%20Team%2C%20I%20have%20an%20inquiry.';

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      if (!supabase) return;
      const { data } = await supabase.from('platform_settings').select('key,value').in('key', ['social_facebook','social_instagram','social_youtube','social_linkedin']);
      if (!mounted || !data) return;
      const next = { facebook:'', instagram:'', youtube:'', linkedin:'' };
      data.forEach((row:any) => {
        if (row.key === 'social_facebook') next.facebook = row.value || '';
        if (row.key === 'social_instagram') next.instagram = row.value || '';
        if (row.key === 'social_youtube') next.youtube = row.value || '';
        if (row.key === 'social_linkedin') next.linkedin = row.value || '';
      });
      setSocial(next);
    };
    load();
    return () => { mounted = false; };
  }, []);

  const socials = [
    { key:'facebook', label:'Facebook', icon:Facebook },
    { key:'instagram', label:'Instagram', icon:Instagram },
    { key:'youtube', label:'YouTube', icon:Youtube },
    { key:'linkedin', label:'LinkedIn', icon:Linkedin },
  ] as const;

  return (
    <footer className="bg-[#0D2419] text-white pt-14 pb-10 border-t border-emerald-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 mb-10">
          
          {/* Column 1: Brand Info */}
          <div className="lg:col-span-4 space-y-4">
            <DarzzyLogo size="lg" variant="white" showTagline={true} />
            <p className="text-emerald-100/80 text-sm max-w-md leading-relaxed">
              Smart digital tailoring software built for master tailors and boutiques to manage customer naap records stitching orders instant WhatsApp receipts and daily workshop accounts.
            </p>
            <div className="flex items-center gap-3 text-xs text-emerald-300 font-medium whitespace-nowrap">
              <span className="flex items-center gap-1"><ShieldCheck className="w-4 h-4 text-emerald-400" />100% Private &amp; Secure</span>
              <span>•</span>
              <span>Urdu &amp; English Native</span>
            </div>
          </div>

          {/* Column 2: Quick Navigation */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400">Navigation</h4>
            <ul className="space-y-2 text-sm text-emerald-100/80 font-medium">
              <li>
                <Link to="/" onClick={() => onSelectTab?.('home')} className="hover:text-white transition-colors cursor-pointer">
                  Home
                </Link>
              </li>
              <li>
                <Link to="/how-it-works" onClick={() => onSelectTab?.('how-it-works')} className="hover:text-white transition-colors cursor-pointer">
                  How It Works
                </Link>
              </li>
              <li>
                <Link to="/features" onClick={() => onSelectTab?.('features')} className="hover:text-white transition-colors cursor-pointer">
                  Features
                </Link>
              </li>
              <li>
                <Link to="/track" onClick={() => onSelectTab?.('track-order')} className="hover:text-white transition-colors cursor-pointer">
                  Track Order
                </Link>
              </li>
              <li>
                <Link to="/pricing" onClick={() => onSelectTab?.('pricing')} className="hover:text-white transition-colors cursor-pointer">
                  Pricing
                </Link>
              </li>
              <li>
                <Link to="/about" onClick={() => onSelectTab?.('about')} className="hover:text-white transition-colors cursor-pointer">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" onClick={() => onSelectTab?.('contact')} className="hover:text-white transition-colors cursor-pointer">
                  Contact
                </Link>
              </li>
            </ul>
          </div>

          {/* Column 3: Discover Hub */}
          <div className="lg:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400">Discover Hub</h4>
            <ul className="space-y-2 text-sm text-emerald-100/80 font-medium">
              <li>
                <Link 
                  to="/blog" 
                  onClick={() => onSelectTab?.('blog')} 
                  className="text-left hover:text-white transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <BookOpen className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Blog &amp; Tailoring Guides</span>
                </Link>
              </li>
              <li>
                <Link 
                  to="/docs" 
                  onClick={() => onSelectTab?.('docs')} 
                  className="text-left hover:text-white transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <FileText className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Documentation &amp; User Manual</span>
                </Link>
              </li>
              <li>
                <Link 
                  to="/cities" 
                  onClick={() => onSelectTab?.('cities')} 
                  className="text-left hover:text-white transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <Building2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>Pakistan Cities Directory (44+)</span>
                </Link>
              </li>
              <li>
                <Link to="/find-tailor" onClick={() => onSelectTab?.('find-tailors')} className="hover:text-white transition-colors block">
                  Find Tailors Near Me
                </Link>
              </li>
              <li>
                <Link to="/cities" onClick={() => onSelectTab?.('cities')} className="hover:text-white transition-colors block">
                  Find Tailors by City
                </Link>
              </li>
              <li>
                <button
                  onClick={onLoginClick}
                  className="hover:text-white text-emerald-300 font-semibold transition-colors cursor-pointer flex items-center gap-1.5 text-left"
                >
                  <span>Login to Workshop Console →</span>
                </button>
              </li>
            </ul>
          </div>

          {/* Column 4: Direct Contact & Help */}
          <div className="lg:col-span-3 space-y-3 min-w-0">
            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400">Direct Contact</h4>
            <div className="space-y-2.5 text-sm text-emerald-100/80">
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-emerald-100/80 hover:text-white font-medium whitespace-nowrap">
                <MessageCircle className="w-4 h-4 shrink-0 text-emerald-400" /><span>WhatsApp: 0313 4875992</span>
              </a>
              <div className="flex items-center gap-2 whitespace-nowrap"><Phone className="w-4 h-4 shrink-0 text-emerald-400" /><span>Helpline: +92 313 4875992</span></div>
              <a href="mailto:contact@darzzy.com" className="flex items-center gap-2 text-emerald-100/80 hover:text-white font-medium whitespace-nowrap"><Mail className="w-4 h-4 shrink-0 text-emerald-400" /><span>contact@darzzy.com</span></a>
              <div className="flex items-center gap-2 whitespace-nowrap"><MapPin className="w-4 h-4 shrink-0 text-emerald-400" /><span>Islamabad, Pakistan</span></div>
            </div>
            <div className="flex items-center gap-2 pt-1">
              {socials.map(({key,label,icon:Icon}) => (
                <a
                  key={key}
                  href={social[key] || undefined}
                  target={social[key] ? "_blank" : undefined}
                  rel={social[key] ? "noopener noreferrer" : undefined}
                  aria-label={label}
                  title={social[key] ? label : `${label} link can be configured by Super Admin`}
                  onClick={(e) => { if (!social[key]) e.preventDefault(); }}
                  className={`w-9 h-9 rounded-full border border-emerald-700/70 bg-emerald-950/40 text-emerald-200 flex items-center justify-center transition-colors ${social[key] ? 'hover:text-white hover:border-emerald-400 cursor-pointer' : 'opacity-70 cursor-default'}`}
                >
                  <Icon className="w-4 h-4" />
                </a>
              ))}
            </div>
          </div>

        </div>

        <div className="pt-6 border-t border-emerald-900/60 flex flex-col sm:flex-row items-center justify-between text-xs text-emerald-200/60 gap-3">
          <div>© {new Date().getFullYear()} DARZZY. Built for Master Tailors, Boutiques &amp; Fashion Ateliers across Pakistan.</div>
          <div className="flex items-center gap-2 text-emerald-300/80 font-medium">
            <span>Online Darzi &amp; Tailor Management System</span>
            <span>•</span>
            <span>DARZZY Smart Workshop</span>
          </div>
        </div>
      </div>
    </footer>
  );
};
