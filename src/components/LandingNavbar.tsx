import React, { useState } from 'react';
import { ArrowRight, Menu, X, MapPin, PackageSearch, BookOpen, FileText, Building2 } from 'lucide-react';
import { DarzzyLogo } from './DarzzyLogo';
import { Link, useRouter, normalizePath } from '../utils/router';

export type LandingNavTab = 
  | 'home' 
  | 'how-it-works' 
  | 'features' 
  | 'find-tailors' 
  | 'cities'
  | 'blog'
  | 'docs'
  | 'track-order' 
  | 'pricing' 
  | 'about' 
  | 'contact';

interface LandingNavbarProps {
  currentTab?: LandingNavTab;
  onSelectTab?: (tab: LandingNavTab) => void;
  onLoginClick: () => void;
  onSelectCity?: (city: string) => void;
}

export const LandingNavbar: React.FC<LandingNavbarProps> = ({
  currentTab,
  onSelectTab,
  onLoginClick,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { currentPath } = useRouter();

  const activePath = normalizePath(currentPath || '/');

  const isActive = (path: string, legacyTab?: LandingNavTab) => {
    if (activePath === normalizePath(path)) return true;
    if (legacyTab && currentTab === legacyTab) return true;
    if (path === '/find-tailor' && (activePath === '/find-tailors' || currentTab === 'find-tailors')) return true;
    if (path === '/track' && (activePath === '/track-order' || currentTab === 'track-order')) return true;
    return false;
  };

  const handleLinkClick = (tab?: LandingNavTab) => {
    setMobileMenuOpen(false);
    if (tab && onSelectTab) {
      onSelectTab(tab);
    }
  };

  return (
    <nav className="premium-navbar sticky top-0 z-50 bg-white border-b border-slate-200/90 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-18 sm:h-20 flex items-center justify-between gap-4">
        
        {/* Left: Complete Official DARZZY Logo with Tagline */}
        <Link 
          to="/" 
          onClick={() => handleLinkClick('home')}
          className="cursor-pointer text-left transition-opacity hover:opacity-95 shrink-0"
          aria-label="DARZZY Home"
        >
          <DarzzyLogo size="md" showTagline={true} />
        </Link>

        {/* Center: Desktop Navigation */}
        <div className="hidden lg:flex items-center gap-3.5 xl:gap-5.5 2xl:gap-6 text-[15px] xl:text-[15.5px] font-semibold text-slate-700">
          <Link
            to="/"
            onClick={() => handleLinkClick('home')}
            className={`relative py-2 px-1 transition-colors cursor-pointer whitespace-nowrap ${
              isActive('/', 'home') ? 'text-[#075B3A] font-bold' : 'hover:text-[#075B3A]'
            }`}
          >
            <span>Home</span>
            {isActive('/', 'home') && (
              <span className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#075B3A] rounded-full" />
            )}
          </Link>

          <Link
            to="/how-it-works"
            onClick={() => handleLinkClick('how-it-works')}
            className={`relative py-2 px-1 transition-colors cursor-pointer whitespace-nowrap ${
              isActive('/how-it-works', 'how-it-works') ? 'text-[#075B3A] font-bold' : 'hover:text-[#075B3A]'
            }`}
          >
            <span>How It Works</span>
            {isActive('/how-it-works', 'how-it-works') && (
              <span className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#075B3A] rounded-full" />
            )}
          </Link>

          <Link
            to="/features"
            onClick={() => handleLinkClick('features')}
            className={`relative py-2 px-1 transition-colors cursor-pointer whitespace-nowrap ${
              isActive('/features', 'features') ? 'text-[#075B3A] font-bold' : 'hover:text-[#075B3A]'
            }`}
          >
            <span>Features</span>
            {isActive('/features', 'features') && (
              <span className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#075B3A] rounded-full" />
            )}
          </Link>

          <Link
            to="/find-tailor"
            onClick={() => handleLinkClick('find-tailors')}
            className={`relative py-2 px-1 transition-colors cursor-pointer whitespace-nowrap ${
              isActive('/find-tailor', 'find-tailors') ? 'text-[#075B3A] font-bold' : 'hover:text-[#075B3A]'
            }`}
          >
            <span>Find Tailors</span>
            {isActive('/find-tailor', 'find-tailors') && (
              <span className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#075B3A] rounded-full" />
            )}
          </Link>

          <Link
            to="/track"
            onClick={() => handleLinkClick('track-order')}
            className={`relative py-2 px-1 transition-colors cursor-pointer whitespace-nowrap ${
              isActive('/track', 'track-order') ? 'text-[#075B3A] font-bold' : 'hover:text-[#075B3A]'
            }`}
          >
            <span>Track Order</span>
            {isActive('/track', 'track-order') && (
              <span className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#075B3A] rounded-full" />
            )}
          </Link>

          <Link
            to="/pricing"
            onClick={() => handleLinkClick('pricing')}
            className={`relative py-2 px-1 transition-colors cursor-pointer whitespace-nowrap ${
              isActive('/pricing', 'pricing') ? 'text-[#075B3A] font-bold' : 'hover:text-[#075B3A]'
            }`}
          >
            <span>Pricing</span>
            {isActive('/pricing', 'pricing') && (
              <span className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#075B3A] rounded-full" />
            )}
          </Link>

          <Link
            to="/about"
            onClick={() => handleLinkClick('about')}
            className={`relative py-2 px-1 transition-colors cursor-pointer whitespace-nowrap ${
              isActive('/about', 'about') ? 'text-[#075B3A] font-bold' : 'hover:text-[#075B3A]'
            }`}
          >
            <span>About</span>
          </Link>

          <Link
            to="/contact"
            onClick={() => handleLinkClick('contact')}
            className={`relative py-2 px-1 transition-colors cursor-pointer whitespace-nowrap ${
              isActive('/contact', 'contact') ? 'text-[#075B3A] font-bold' : 'hover:text-[#075B3A]'
            }`}
          >
            <span>Contact</span>
            {isActive('/contact', 'contact') && (
              <span className="absolute bottom-0 left-0 right-0 h-[2.5px] bg-[#075B3A] rounded-full" />
            )}
          </Link>
        </div>

        {/* Right Actions: Login Button */}
        <div className="hidden lg:flex items-center shrink-0 pl-2">
          <button
            id="top-nav-login-btn"
            onClick={onLoginClick}
            className="inline-flex items-center gap-2 px-4 py-2 xl:px-5 xl:py-2.5 rounded-xl bg-[#075B3A] hover:bg-[#064E31] text-white font-bold text-xs xl:text-sm shadow-sm hover:shadow-md transition-all active:scale-98 cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Login to DARZZY</span>
            <ArrowRight className="w-3.5 h-3.5 xl:w-4 xl:h-4" />
          </button>
        </div>

        {/* Mobile / Tablet Hamburger Toggle */}
        <div className="flex lg:hidden items-center gap-2">
          <button
            onClick={onLoginClick}
            className="px-3 py-1.5 rounded-lg bg-[#075B3A] text-white font-bold text-xs"
          >
            Login
          </button>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 rounded-lg text-slate-700 hover:bg-slate-100"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>

      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-b border-slate-200 px-4 pt-3 pb-6 space-y-3 shadow-xl animate-in slide-in-from-top-2">
          <div className="space-y-1 text-sm font-bold text-slate-700 border-b border-slate-100 pb-3">
            <Link
              to="/"
              onClick={() => handleLinkClick('home')}
              className={`w-full text-left px-3 py-2 rounded-lg block ${
                isActive('/', 'home') ? 'bg-[#EAF6EE] text-[#075B3A]' : 'hover:bg-slate-50'
              }`}
            >
              Home
            </Link>
            <Link
              to="/how-it-works"
              onClick={() => handleLinkClick('how-it-works')}
              className={`w-full text-left px-3 py-2 rounded-lg block ${
                isActive('/how-it-works', 'how-it-works') ? 'bg-[#EAF6EE] text-[#075B3A]' : 'hover:bg-slate-50'
              }`}
            >
              How It Works
            </Link>
            <Link
              to="/features"
              onClick={() => handleLinkClick('features')}
              className={`w-full text-left px-3 py-2 rounded-lg block ${
                isActive('/features', 'features') ? 'bg-[#EAF6EE] text-[#075B3A]' : 'hover:bg-slate-50'
              }`}
            >
              Features
            </Link>
            <Link
              to="/find-tailor"
              onClick={() => handleLinkClick('find-tailors')}
              className={`w-full text-left px-3 py-2 rounded-lg block ${
                isActive('/find-tailor', 'find-tailors') ? 'bg-[#EAF6EE] text-[#075B3A] font-bold' : 'hover:bg-slate-50'
              }`}
            >
              Find Tailors
            </Link>
            <Link
              to="/track"
              onClick={() => handleLinkClick('track-order')}
              className={`w-full text-left px-3 py-2 rounded-lg block ${
                isActive('/track', 'track-order') ? 'bg-[#EAF6EE] text-[#075B3A]' : 'hover:bg-slate-50'
              }`}
            >
              Track Order
            </Link>
            <Link
              to="/pricing"
              onClick={() => handleLinkClick('pricing')}
              className={`w-full text-left px-3 py-2 rounded-lg block ${
                isActive('/pricing', 'pricing') ? 'bg-[#EAF6EE] text-[#075B3A]' : 'hover:bg-slate-50'
              }`}
            >
              Pricing
            </Link>
            <Link
              to="/about"
              onClick={() => handleLinkClick('about')}
              className={`w-full text-left px-3 py-2 rounded-lg block ${
                isActive('/about', 'about') ? 'bg-[#EAF6EE] text-[#075B3A]' : 'hover:bg-slate-50'
              }`}
            >
              About
            </Link>
            <Link
              to="/contact"
              onClick={() => handleLinkClick('contact')}
              className={`w-full text-left px-3 py-2 rounded-lg block ${
                isActive('/contact', 'contact') ? 'bg-[#EAF6EE] text-[#075B3A]' : 'hover:bg-slate-50'
              }`}
            >
              Contact
            </Link>
          </div>

          <div className="pt-2">
            <button
              onClick={() => {
                setMobileMenuOpen(false);
                onLoginClick();
              }}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#075B3A] text-white font-bold text-sm shadow-md cursor-pointer"
            >
              <span>Login to DARZZY</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}
    </nav>
  );
};
