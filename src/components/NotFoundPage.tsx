import React from 'react';
import { Home, Search, AlertTriangle } from 'lucide-react';
import { Link } from '../utils/router';

interface NotFoundPageProps {
  onLoginClick: () => void;
}

export const NotFoundPage: React.FC<NotFoundPageProps> = ({ onLoginClick }) => {
  return (
    <div className="min-h-[70vh] flex items-center justify-center py-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl w-full text-center space-y-8">
        {/* 404 Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-[#075B3A] text-sm font-bold">
          <AlertTriangle className="w-4 h-4 text-[#EA580C]" />
          <span>404 — Page Not Found</span>
        </div>

        {/* Display Message */}
        <div className="space-y-3">
          <h1 className="text-4xl sm:text-5xl font-extrabold text-[#172033] tracking-tight">
            The page you're looking for <span className="text-[#075B3A]">doesn't exist.</span>
          </h1>
          <p className="text-base sm:text-lg text-slate-600 max-w-lg mx-auto">
            It might have been moved, renamed, or the link may be outdated. You can return to the DARZZY home page or explore our key sections below.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-4 pt-2">
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#075B3A] hover:bg-[#064E31] text-white font-bold text-sm shadow-md hover:shadow-lg transition-all active:scale-98"
          >
            <Home className="w-4 h-4" />
            <span>Back to DARZZY Home</span>
          </Link>
          <Link
            to="/find-tailor"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-bold text-sm shadow-xs hover:shadow-sm transition-all"
          >
            <Search className="w-4 h-4 text-[#EA580C]" />
            <span>Find Tailors</span>
          </Link>
        </div>

        {/* Quick Links Grid */}
        <div className="pt-8 border-t border-slate-200/80">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-4">
            Helpful DARZZY Pages
          </p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
            <Link
              to="/features"
              className="p-3 rounded-xl bg-white border border-slate-200/70 hover:border-emerald-300 hover:bg-emerald-50/50 text-slate-700 hover:text-[#075B3A] font-semibold transition-all text-center"
            >
              Features
            </Link>
            <Link
              to="/pricing"
              className="p-3 rounded-xl bg-white border border-slate-200/70 hover:border-emerald-300 hover:bg-emerald-50/50 text-slate-700 hover:text-[#075B3A] font-semibold transition-all text-center"
            >
              Pricing
            </Link>
            <Link
              to="/how-it-works"
              className="p-3 rounded-xl bg-white border border-slate-200/70 hover:border-emerald-300 hover:bg-emerald-50/50 text-slate-700 hover:text-[#075B3A] font-semibold transition-all text-center"
            >
              How It Works
            </Link>
            <Link
              to="/contact"
              className="p-3 rounded-xl bg-white border border-slate-200/70 hover:border-emerald-300 hover:bg-emerald-50/50 text-slate-700 hover:text-[#075B3A] font-semibold transition-all text-center"
            >
              Contact Us
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
