import React, { useState } from 'react';
import { 
  ArrowRight, 
  Play, 
  Smartphone, 
  Languages, 
  Ruler, 
  CheckCircle2, 
  ShieldCheck, 
  Clock, 
  Users, 
  HeartHandshake,
  Zap, 
  BarChart3, 
  Heart, 
  Crown, 
  MapPin, 
  Scissors, 
  MessageCircle, 
  Search, 
  PackageSearch, 
  Download 
} from 'lucide-react';
import { LandingNavbar, LandingNavTab } from './LandingNavbar';
import { LandingFooter } from './LandingFooter';
import { HeroProductShowcase } from './HeroProductShowcase';
import { HowItWorksPage } from './HowItWorksPage';
import { FeaturesPage } from './FeaturesPage';
import { AboutPage } from './AboutPage';
import { ContactPage } from './ContactPage';
import { FindTailorsView } from './FindTailorsView';
import { PublicTrackOrderView } from './PublicTrackOrderView';
import { PricingPage } from './PricingPage';
import { InstallAppModal } from './InstallAppModal';
import { DocsPage } from './DocsPage';
import { BlogPage } from './BlogPage';
import { CitiesPage } from './CitiesPage';
import { DiscoverSeoPage } from './DiscoverSeoPage';
import { NotFoundPage } from './NotFoundPage';
import { useRouter, normalizePath, Link } from '../utils/router';

interface LandingPageProps {
  onLoginClick: () => void;
  onExploreDemo?: () => void;
  initialTab?: LandingNavTab;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onLoginClick,
  onExploreDemo,
}) => {
  const { currentPath, navigate } = useRouter();
  const [trackTailor, setTrackTailor] = useState<any>(null);
  const [showInstallModal, setShowInstallModal] = useState(false);

  const activePath = normalizePath(currentPath || '/');

  // Determine which view to render based on URL route
  const isHome = activePath === '/';
  const isFeatures = activePath === '/features';
  const isHowItWorks = activePath === '/how-it-works';
  const isPricing = activePath === '/pricing';
  const isAbout = activePath === '/about';
  const isContact = activePath === '/contact';
  const isBlog = activePath === '/blog' || activePath.startsWith('/blog/');
  const isDocs = activePath === '/docs' || activePath.startsWith('/docs/');
  const isFindTailor = activePath === '/find-tailor' || activePath === '/find-tailors';
  const isCities = activePath === '/cities' || activePath.startsWith('/cities/');
  const isTrackOrder = activePath === '/track' || activePath === '/track-order';
  const isDiscover = activePath.startsWith('/discover/');

  const isMatchedRoute = 
    isHome || isFeatures || isHowItWorks || isPricing || 
    isAbout || isContact || isBlog || isDocs || 
    isFindTailor || isCities || isTrackOrder || isDiscover;

  return (
    <div 
      className={`premium-page min-h-screen bg-[#F8F7F2] text-[#172033] flex flex-col selection:bg-[#075B3A]/20 selection:text-[#075B3A] ${!isHome ? 'public-inner-view' : ''}`}
      style={{ fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif" }}
    >
      
      {/* 1. TOP NAVIGATION */}
      <LandingNavbar
        onLoginClick={onLoginClick}
      />

      {/* 2. REAL ROUTE VIEWPORTS */}
      
      {/* A. HOME LANDING VIEW */}
      {isHome && (
        <main className="flex-1 flex flex-col">
          
          {/* HERO SECTION */}
          <section className="premium-hero relative pt-5 sm:pt-7 lg:pt-8 pb-6 sm:pb-8 lg:pb-10 overflow-hidden">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
                
                {/* Hero Left Content Column */}
                <div className="lg:col-span-7 xl:col-span-7 space-y-5 sm:space-y-6 text-left relative z-10">
                  
                  {/* Badge */}
                  <div className="inline-flex items-center gap-2 px-3.5 sm:px-4 py-1.5 mt-2 sm:mt-3 rounded-full bg-[#EAF5EF] border border-[#A7E2BE] text-[#075B3A] text-xs sm:text-sm font-bold shadow-2xs">
                    <Crown className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#075B3A] shrink-0" />
                    <span>Pakistan’s No. 1 Tailoring Management System</span>
                  </div>

                  {/* Main Heading */}
                  <h1 className="premium-hero-title text-4xl sm:text-5xl lg:text-[56px] xl:text-[62px] font-semibold text-[#172033] tracking-[-0.022em] leading-[1.02]">
                    <span className="block lg:whitespace-nowrap font-bold">DARZZY — Tailoring Ka</span>
                    <span className="block text-[#075B3A] mt-1 lg:whitespace-nowrap">Smart Digital Platform</span>
                  </h1>

                  {/* Core Value Proposition */}
                  <p className="text-base sm:text-lg lg:text-xl font-medium text-[#30476A] tracking-normal leading-relaxed max-w-[700px]">
                    Whether you want to find a tailor or run your tailoring business DARZZY makes everything simple.
                  </p>

                  {/* Tailor + Customer Benefits */}
                  <div className="premium-audience-wrap pt-1">
                    <div className="grid sm:grid-cols-2 gap-4 max-w-[840px]">
                      {/* Tailor card first */}
                      <div className="premium-audience-card premium-audience-card--compact bg-white border border-emerald-100 rounded-2xl p-4 sm:p-4 shadow-sm flex flex-col">
                        <div className="flex items-center gap-3">
                          <div className="premium-icon-circle w-11 h-11 rounded-2xl bg-[#FFF0C9] text-[#B77900] flex items-center justify-center shrink-0">
                            <Scissors className="w-5.5 h-5.5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="font-bold text-[#075B3A] text-[17px] leading-tight">For Tailors</h3>
                            <p className="text-[13px] sm:text-[13.5px] text-[#30476A] leading-[1.55] mt-1.5">
                              <strong>Open your Digital Shop</strong> and manage customers measurements orders and staff in one place.
                            </p>
                          </div>
                          <button
                            type="button"
                            aria-label="Open tailor login"
                            onClick={onLoginClick}
                            className="premium-card-arrow w-9 h-9 rounded-full bg-[#EAF5EF] text-[#075B3A] flex items-center justify-center shrink-0 hover:bg-[#075B3A] hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-[#075B3A]/30"
                          >
                            <ArrowRight className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Customer card second */}
                      <div className="premium-audience-card premium-audience-card--compact bg-white border border-emerald-100 rounded-2xl p-4 sm:p-4 shadow-sm flex flex-col">
                        <div className="flex items-center gap-3">
                          <div className="premium-icon-circle w-11 h-11 rounded-2xl bg-[#E7F4EC] text-[#075B3A] flex items-center justify-center shrink-0">
                            <MapPin className="w-5.5 h-5.5" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="font-bold text-[#075B3A] text-[17px] leading-tight">For Customers</h3>
                            <p className="text-[13px] sm:text-[13.5px] text-[#30476A] leading-[1.55] mt-1.5">
                              <strong>Find Near Me</strong> to discover nearby tailors. Explore services and connect easily.
                            </p>
                          </div>
                          <Link
                            to="/find-tailor"
                            aria-label="Find a tailor"
                            className="premium-card-arrow w-9 h-9 rounded-full bg-[#EAF5EF] text-[#075B3A] flex items-center justify-center shrink-0 hover:bg-[#075B3A] hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-[#075B3A]/30"
                          >
                            <ArrowRight className="w-4 h-4" />
                          </Link>
                        </div>
                      </div>
                    </div>

                    {/* Four equal CTAs in 1 line directly spanning both cards */}
                    <div className="premium-hero-actions premium-hero-actions--four mt-3 sm:mt-3.5">
                      {/* Button 1: Green BG */}
                      <button onClick={onLoginClick} className="premium-hero-bottom-btn premium-hero-bottom-btn--primary">
                        <span>Login to DARZZY</span> <ArrowRight className="w-4 h-4" />
                      </button>

                      {/* Button 2: Green BG */}
                      <Link to="/find-tailor" className="premium-hero-bottom-btn premium-hero-bottom-btn--primary">
                        <span>Find a Tailor</span> <ArrowRight className="w-4 h-4" />
                      </Link>

                      {/* Button 3: White BG */}
                      {onExploreDemo && (
                        <button onClick={onExploreDemo} className="premium-hero-bottom-btn premium-hero-bottom-btn--secondary">
                          <Play className="w-4 h-4 fill-current" /> <span>Watch Demo</span>
                        </button>
                      )}

                      {/* Button 4: White BG */}
                      <button onClick={() => setShowInstallModal(true)} className="premium-hero-bottom-btn premium-hero-bottom-btn--secondary">
                        <Download className="w-4 h-4" /> <span>Download App</span>
                      </button>
                    </div>
                  </div>

                </div>

                {/* Hero Right Visual Column: Realistic Showcase */}
                <div className="lg:col-span-5 xl:col-span-5 mt-4 sm:mt-2 lg:mt-0 relative z-10 -translate-y-4 sm:-translate-y-6 lg:-translate-y-6">
                  <HeroProductShowcase />
                </div>

              </div>

              {/* Four benefits across the full hero width */}
              <div className="premium-hero-benefits" aria-label="DARZZY benefits">
                <div className="premium-hero-benefit">
                  <span className="premium-hero-benefit-icon"><Zap className="w-6 h-6" strokeWidth={2.4} /></span>
                  <span><strong>Save Time</strong><small>Manage faster</small></span>
                </div>
                <span className="premium-hero-benefit-divider" />
                <div className="premium-hero-benefit">
                  <span className="premium-hero-benefit-icon"><BarChart3 className="w-6 h-6" strokeWidth={2.4} /></span>
                  <span><strong>Grow Business</strong><small>Get more customers</small></span>
                </div>
                <span className="premium-hero-benefit-divider" />
                <div className="premium-hero-benefit">
                  <span className="premium-hero-benefit-icon"><ShieldCheck className="w-6 h-6" strokeWidth={2.3} /></span>
                  <span><strong>Secure &amp; Reliable</strong><small>Your data is safe</small></span>
                </div>
                <span className="premium-hero-benefit-divider" />
                <div className="premium-hero-benefit">
                  <span className="premium-hero-benefit-icon"><Heart className="w-6 h-6" strokeWidth={2.3} /></span>
                  <span><strong>Made for Pakistan</strong><small>Tailoring ka smart saathi</small></span>
                </div>
              </div>

            </div>
          </section>

          {/* EVERYTHING YOU NEED SECTION */}
          <section className="premium-feature-strip py-12 sm:py-16 bg-white/45">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="text-center max-w-3xl mx-auto mb-10 sm:mb-12">
                <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#EAF5EF] border border-emerald-200 text-[#075B3A] text-xs sm:text-sm font-bold mb-4">
                  <span>POWERFUL FEATURES</span>
                </div>
                <h2 className="text-3xl sm:text-4xl lg:text-[42px] font-semibold text-[#172033] tracking-[-0.03em]">
                  Everything You Need in <span className="text-[#075B3A]">One Place</span>
                </h2>
                <p className="mt-3 text-sm sm:text-base text-slate-600 leading-relaxed">
                  From customers and measurements to orders payments and staff DARZZY brings your tailoring business together in one organized workspace.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
                {[
                  { icon: Smartphone, title: 'Local 03XX Mobile Search', desc: 'Find customers quickly using their local 03XX mobile number.' },
                  { icon: Languages, title: 'Bilingual English + Urdu', desc: 'Use a simple interface with clear English and Urdu labels where needed.' },
                  { icon: Ruler, title: 'Smart Measurements', desc: 'Save customer measurements and size profiles. Reuse them for future orders.' },
                  { icon: CheckCircle2, title: 'Pending & Completed Orders', desc: 'Track every order clearly from creation through completion and delivery.' },
                  { icon: PackageSearch, title: 'Customer Order Tracking', desc: 'Let customers select their tailor and track an order with a simple DZ-001 order number — no measurements are exposed.' },
                  { icon: MapPin, title: 'Find Tailors Near You', desc: 'Discover nearby tailors and find the right service for your needs.' },
                  { icon: HeartHandshake, title: 'Explore Tailor Services', desc: 'View available tailoring services and choose what you need easily.' },
                  { icon: MessageCircle, title: 'Connect With Tailors', desc: 'Contact a nearby tailor and discuss your tailoring requirements.' },
                ].map(({ icon: Icon, title, desc }) => (
                  <div key={title} className="premium-feature-card bg-white rounded-2xl p-5 sm:p-6 border border-[#DFE7E2] shadow-sm hover:shadow-md transition-all">
                    <div className="w-12 h-12 rounded-xl bg-[#EAF5EF] border border-[#D5EADF] text-[#075B3A] flex items-center justify-center mb-4">
                      <Icon className="w-6 h-6" />
                    </div>
                    <h3 className="text-base sm:text-lg font-bold text-[#172033] leading-snug">{title}</h3>
                    <p className="mt-2 text-sm text-slate-600 leading-relaxed">{desc}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* BOTTOM BENEFITS ROW */}
          <section className="premium-benefits hidden py-8 sm:py-10 mb-8">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="bg-white/80 backdrop-blur-xs rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs flex flex-col lg:flex-row items-center justify-between gap-6">
                <div className="flex flex-wrap items-center justify-center lg:justify-start gap-5 sm:gap-7 text-xs sm:text-sm font-bold text-slate-700">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-[#075B3A] shrink-0" />
                    <span>Save Time</span>
                  </div>
                  <span className="hidden sm:inline text-slate-300 font-normal">|</span>
                  <div className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-[#075B3A] shrink-0" />
                    <span>Stay Organized</span>
                  </div>
                  <span className="hidden sm:inline text-slate-300 font-normal">|</span>
                  <div className="flex items-center gap-2">
                    <Users className="w-5 h-5 text-[#075B3A] shrink-0" />
                    <span>Grow Your Business</span>
                  </div>
                  <span className="hidden sm:inline text-slate-300 font-normal">|</span>
                  <div className="flex items-center gap-2">
                    <HeartHandshake className="w-5 h-5 text-[#075B3A] shrink-0" />
                    <span>Trusted by Tailors Across Pakistan</span>
                  </div>
                </div>

                <div className="shrink-0">
                  <div className="bg-[#EAF6EE] px-4 py-2 rounded-full border border-emerald-200 shadow-2xs flex items-center gap-1.5 transform hover:scale-105 transition-transform">
                    <span 
                      className="text-[#075B3A] font-bold italic text-sm sm:text-base tracking-tight"
                      style={{ fontFamily: "'Caveat', 'Comic Sans MS', cursive, sans-serif" }}
                    >
                      Tailoring Business Made Simple ✨
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>

        </main>
      )}

      {/* B. HOW IT WORKS PAGE (/how-it-works) */}
      {isHowItWorks && (
        <main className="flex-1">
          <HowItWorksPage 
            onLoginClick={onLoginClick}
            onExploreDemo={onExploreDemo}
          />
        </main>
      )}

      {/* C. FEATURES PAGE (/features) */}
      {isFeatures && (
        <main className="flex-1">
          <FeaturesPage 
            onLoginClick={onLoginClick}
            onExploreDemo={onExploreDemo}
          />
        </main>
      )}

      {/* D. CITIES DIRECTORY (/cities) */}
      {isCities && (
        <main className="flex-1">
          <CitiesPage 
            onLoginClick={onLoginClick}
            onSelectCityFilter={() => {
              navigate('/find-tailor');
            }}
          />
        </main>
      )}

      {/* E. BLOG HUB (/blog) */}
      {isBlog && (
        <main className="flex-1">
          <BlogPage 
            onLoginClick={onLoginClick}
          />
        </main>
      )}

      {/* F. DOCUMENTATION GUIDE (/docs) */}
      {isDocs && (
        <main className="flex-1">
          <DocsPage 
            onLoginClick={onLoginClick}
          />
        </main>
      )}

      {/* G. CUSTOMER TRACK ORDER (/track and /track-order) */}
      {isTrackOrder && (
        <main className="flex-1">
          <PublicTrackOrderView 
            initialTailor={trackTailor} 
            onBack={() => navigate('/')} 
          />
        </main>
      )}

      {/* H. PRICING PAGE (/pricing) */}
      {isPricing && (
        <main className="flex-1">
          <PricingPage onLoginClick={onLoginClick} />
        </main>
      )}

      {/* I. ABOUT PAGE (/about) */}
      {isAbout && (
        <main className="flex-1">
          <AboutPage 
            onLoginClick={onLoginClick}
            onExploreDemo={onExploreDemo}
          />
        </main>
      )}

      {/* J. FIND TAILORS DIRECTORY (/find-tailor and /find-tailors) */}
      {isFindTailor && (
        <main className="flex-1">
          <FindTailorsView 
            onBackToHome={() => navigate('/')}
            onSelectTailorOrder={(tailor) => { 
              setTrackTailor(tailor); 
              navigate('/track'); 
            }}
          />
        </main>
      )}

      {/* K. CONTACT PAGE (/contact) */}
      {isContact && (
        <main className="flex-1">
          <ContactPage 
            onLoginClick={onLoginClick}
          />
        </main>
      )}

      {/* L. DISCOVER SEO PAGES (/discover/...) */}
      {isDiscover && (
        <main className="flex-1">
          <DiscoverSeoPage 
            path={activePath} 
            onLoginClick={onLoginClick} 
          />
        </main>
      )}

      {/* M. 404 NOT FOUND VIEW */}
      {!isMatchedRoute && (
        <main className="flex-1">
          <NotFoundPage onLoginClick={onLoginClick} />
        </main>
      )}

      {/* 3. FOOTER */}
      <LandingFooter
        onLoginClick={onLoginClick}
      />

      {/* Download & Install App Guidance Modal */}
      <InstallAppModal isOpen={showInstallModal} onClose={() => setShowInstallModal(false)} />
    </div>
  );
};
