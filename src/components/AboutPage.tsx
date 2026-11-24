import React from 'react';
import { ShieldCheck, Heart, Users, MapPin, Ruler, ClipboardList, Store, ArrowRight } from 'lucide-react';
import { DarzzyLogo } from './DarzzyLogo';

interface AboutPageProps {
  onLoginClick: () => void;
  onExploreDemo?: () => void;
}

export const AboutPage: React.FC<AboutPageProps> = ({ onLoginClick, onExploreDemo }) => {
  return (
    <div className="py-12 sm:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Page intro — same visual weight as the homepage hero heading */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[#075B3A] text-xs sm:text-sm font-semibold mb-4">
            <span>About DARZZY</span>
          </div>
          <h1 className="text-3xl sm:text-4xl xl:text-[38px] font-medium text-[#0F172A] tracking-tight leading-[1.1]">
            Built for the Business Behind Every Stitch
          </h1>
          <p className="mt-5 text-sm sm:text-base text-slate-600 leading-7 max-w-2xl mx-auto">
            DARZZY is a modern tailoring management platform designed to help tailors organize their daily work
            protect customer records and build a stronger digital presence.
          </p>
        </div>

        {/* Brand story */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center mb-20">
          <div className="lg:col-span-7">
            <div className="max-w-2xl">
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#075B3A] mb-3">
                Our Story
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
                Bringing traditional tailoring into a smarter workflow
              </h2>
              <div className="mt-4 h-1 w-12 rounded-full bg-[#075B3A]" />
              <p className="mt-6 text-slate-600 leading-7">
                Tailoring is built on skill trust precision and relationships. But the business side is often
                still managed through paper registers handwritten notes scattered payment records and memory.
              </p>
              <p className="mt-4 text-slate-600 leading-7">
                DARZZY brings customers measurements orders payments workshop operations and tailor discovery
                into one focused system without taking away the familiar way tailors work.
              </p>
              <p className="mt-4 text-slate-600 leading-7">
                Our goal is simple: give every tailor a practical digital workspace that feels professional
                remains easy to use and helps turn everyday craftsmanship into a better-run business.
              </p>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-7 sm:p-9">
              <DarzzyLogo size="xl" showTagline={true} className="mx-auto" />
              <div className="mt-7 rounded-2xl bg-slate-50 border border-slate-200 p-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Our Promise
                </p>
                <p className="mt-2 text-lg font-semibold text-[#075B3A]">
                  Aapki Silai Ab Digital
                </p>
                <p className="mt-2 text-sm font-urdu text-slate-600">
                  ہر درزی اور کٹنگ ماسٹر کا قابل اعتماد ڈیجیٹل ساتھی
                </p>
              </div>
              <div className="mt-5 flex items-center gap-2 text-sm text-slate-500">
                <MapPin className="w-4 h-4 text-[#075B3A]" />
                <span>Designed for the modern tailoring business</span>
              </div>
            </div>
          </div>
        </section>

        {/* Mission / Vision — white cards, not a full green block */}
        <section className="mb-20">
          <div className="text-center max-w-2xl mx-auto mb-9">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#075B3A]">What Guides Us</p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
              Our Mission & Vision
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-600">
              Technology should support craftsmanship not complicate it.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="group bg-white rounded-3xl border border-slate-200 p-7 sm:p-8 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 text-[#075B3A] flex items-center justify-center">
                <Ruler className="w-6 h-6" />
              </div>
              <h3 className="mt-5 text-xl font-semibold text-slate-900">Our Mission</h3>
              <p className="mt-3 text-sm sm:text-base text-slate-600 leading-7">
                To simplify tailoring business management with reliable digital tools for customer records
                measurements orders payments and workshop operations so tailors can spend less time managing
                paperwork and more time delivering quality work.
              </p>
              <div className="mt-5 pt-5 border-t border-slate-100 flex items-center gap-2 text-sm font-semibold text-[#075B3A]">
                <span>Simple. Practical. Tailor-focused.</span>
              </div>
            </div>

            <div className="group bg-white rounded-3xl border border-slate-200 p-7 sm:p-8 shadow-sm hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-100 text-[#075B3A] flex items-center justify-center">
                <Store className="w-6 h-6" />
              </div>
              <h3 className="mt-5 text-xl font-semibold text-slate-900">Our Vision</h3>
              <p className="mt-3 text-sm sm:text-base text-slate-600 leading-7">
                To build a trusted digital ecosystem where tailoring businesses can operate professionally
                preserve their customer relationships and craftsmanship and become easier for customers to
                discover and connect with.
              </p>
              <div className="mt-5 pt-5 border-t border-slate-100 flex items-center gap-2 text-sm font-semibold text-[#075B3A]">
                <span>Better businesses. Stronger customer connections.</span>
              </div>
            </div>
          </div>
        </section>

        {/* What DARZZY brings together */}
        <section className="mb-20">
          <div className="text-center max-w-2xl mx-auto mb-9">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#075B3A]">One Connected Platform</p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
              Everything a Tailoring Business Needs
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { icon: Users, title: 'Customer Records', text: 'Keep customer details and repeat-order information organized.' },
              { icon: Ruler, title: 'Measurements', text: 'Store accurate measurements and fitting history for future orders.' },
              { icon: ClipboardList, title: 'Orders & Payments', text: 'Track orders delivery dates advances balances and payments.' },
              { icon: Store, title: 'Business Presence', text: 'Showcase your services and help nearby customers find your shop.' },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#075B3A] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="mt-4 font-semibold text-slate-900">{title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-6">{text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Customer discovery */}
        <section className="mb-20">
          <div className="rounded-3xl border border-slate-200 bg-white p-8 sm:p-10 shadow-sm">
            <div className="max-w-3xl mx-auto text-center">
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#075B3A] mb-3">
                For Customers
              </p>
              <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
                Find the Right Tailor for Your Needs
              </h2>
              <div className="mt-4 h-1 w-12 rounded-full bg-[#075B3A] mx-auto" />
              <p className="mt-6 text-slate-600 leading-7">
                DARZZY is designed to make tailor discovery easier for customers too. Explore suitable tailoring businesses nearby and learn more before choosing who to trust with your work.
              </p>
              <p className="mt-4 text-slate-600 leading-7">
                Discover services and specialties view showcased work and connect with tailors directly. This helps customers make informed choices while giving skilled tailors a stronger way to be discovered.
              </p>
            </div>
          </div>
        </section>

        {/* Principles */}
        <section className="mb-16">
          <div className="text-center max-w-2xl mx-auto mb-9">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#075B3A]">Our Principles</p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
              Designed Around Real Tailoring Work
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { icon: ShieldCheck, title: 'Privacy & Trust', text: 'Business and customer information should be handled with care and kept organized.' },
              { icon: Heart, title: 'Respect for Craft', text: 'Digital tools should preserve familiar tailoring terminology and practical workflows.' },
              { icon: Users, title: 'Customer Connection', text: 'A professional digital presence can make it easier for customers to discover and contact tailors.' },
            ].map(({ icon: Icon, title, text }) => (
              <div key={title} className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <Icon className="w-6 h-6 text-[#075B3A]" />
                <h3 className="mt-4 text-lg font-semibold text-slate-900">{title}</h3>
                <p className="mt-2 text-sm text-slate-600 leading-6">{text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="rounded-3xl border border-emerald-100 bg-emerald-50/60 p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="text-center md:text-left">
            <h2 className="text-xl sm:text-2xl font-semibold text-slate-900">
              Ready to make your tailoring business more organized?
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-600">
              Explore DARZZY and see how a digital workflow can fit your workshop.
            </p>
          </div>
          {onExploreDemo && (
            <button
              onClick={onExploreDemo}
              className="shrink-0 inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#075B3A] hover:bg-[#064E31] text-white font-semibold text-sm shadow-sm transition-all"
            >
              Explore DARZZY
              <ArrowRight className="w-4 h-4" />
            </button>
          )}
        </section>

      </div>
    </div>
  );
};
