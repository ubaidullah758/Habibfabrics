import React, { useState } from 'react';
import { 
  Search, BookOpen, Shield, Ruler, ShoppingBag, CreditCard, 
  Printer, Users, Database, KeyRound, HelpCircle, CheckCircle2, 
  ArrowRight, ExternalLink, Sparkles, MessageSquare, Phone, Laptop,
  Scissors, PackageCheck, Smartphone, Clock, FileText, ChevronRight,
  Layers, Lock, Sliders, BarChart3, RefreshCw, QrCode, Download,
  ShieldCheck, Tag, Calendar, Wallet, Banknote, Eye, Check
} from 'lucide-react';

interface DocsSection {
  id: string;
  category: string;
  title: string;
  subtitle: string;
  icon: React.ElementType;
  description: string;
  badge?: string;
  details: {
    heading: string;
    content: string[];
    checklist?: string[];
  }[];
  faqs?: {
    question: string;
    answer: string;
  }[];
}

const DOCS_SECTIONS: DocsSection[] = [
  {
    id: 'architecture-overview',
    category: 'Getting Started',
    title: 'DARZZY System Architecture & Quick Setup',
    subtitle: 'High-speed offline-first architecture for modern tailor workshops',
    icon: Laptop,
    badge: 'Core System',
    description: 'DARZZY is engineered from the ground up as a dedicated Tailoring Operating System (OS) for Pakistan and international custom clothing ateliers. Built with modern offline-first browser storage and seamless cloud synchronization, it ensures zero downtime during power cuts or unstable internet connections.',
    details: [
      {
        heading: '1. Fast 30-Second Shop Registration',
        content: [
          'Traditional software requires complicated email confirmations and lengthy forms. With DARZZY, master tailors (darzi / darzee) can set up a complete digital workshop profile in under 30 seconds using only their primary mobile number (e.g., 0300-1234567).',
          'Upon entering your mobile number, the system verifies your account and requests your Workshop Name, City, and a private 6-digit Security PIN. No passwords to forget, no complex database setups.'
        ],
        checklist: [
          'Works with standard 11-digit Pakistani mobile numbers (03XX) and international numbers (+92, +44, +971, +1).',
          'Instant profile activation with pre-configured tailoring pricing templates.',
          'Unique Business ID generated automatically for digital customer discovery.'
        ]
      },
      {
        heading: '2. Multi-Device Responsive Access',
        content: [
          'Access your tailoring workshop dashboard on any Android smartphone, Apple iPhone, iPad tablet, touch POS counter, or desktop computer. The user interface automatically adapts to your screen size without losing access to customer measurements or order queues.',
          'Install DARZZY as a Progressive Web App (PWA) directly onto your phone home screen for full-screen native performance.'
        ]
      }
    ],
    faqs: [
      {
        question: 'Does DARZZY require an active internet connection to take orders?',
        answer: 'No. DARZZY features a built-in offline engine. You can search customers, record body measurements, generate orders, and print receipts completely offline. When an internet connection becomes available, your records automatically synchronize to the secure cloud.'
      },
      {
        question: 'Can multiple devices open the same tailor shop account simultaneously?',
        answer: 'Yes. You can have your front counter master using a desktop or tablet while cutting masters and karigars check order status on their smartphones.'
      }
    ]
  },
  {
    id: 'dashboard-overview',
    category: 'Operations Console',
    title: 'Real-Time Workshop Dashboard & KPI Metrics',
    subtitle: 'Live order pipeline, daily cash counts, and urgent delivery trackers',
    icon: BarChart3,
    badge: 'Command Center',
    description: 'The DARZZY Workshop Dashboard provides an instant birds-eye view of your entire tailoring business. Monitor daily suit bookings, production stage queues, total cash collections, and unpaid customer balances in one glance.',
    details: [
      {
        heading: '1. Live Production Pipeline Stages',
        content: [
          'Visualize every active suit moving across 4 automated operational stages: Pending (awaiting fabric/cutting), Cutting (with master cutter), Stitching (under karigar sewing), and Ready for Pickup.',
          'Click on any stage counter to filter your active order list instantly and follow up with workshop staff.'
        ],
        checklist: [
          'Live counters for Today Orders, Total Suits in Progress, and Deliveries Due Today.',
          'Daily gross revenue calculator with instant split of advance deposits vs final collections.',
          'Market Balance Due indicator showing total unpaid customer receivables.'
        ]
      },
      {
        heading: '2. One-Tap Quick Actions',
        content: [
          'Launch new customer profiles, book bespoke orders, print 80mm thermal receipts, or review karigar wage sheets directly from prominent dashboard action shortcuts.'
        ]
      }
    ],
    faqs: [
      {
        question: 'How often does the dashboard update?',
        answer: 'The dashboard updates in real time with zero manual page refreshing whenever a new order is added, payment received, or suit stage changed.'
      }
    ]
  },
  {
    id: 'customer-records',
    category: 'Customer Intelligence',
    title: 'Customer Directory & Family Profiling',
    subtitle: 'Lightning-fast 03XX mobile search and multi-family order tracking',
    icon: Users,
    badge: 'Customer OS',
    description: 'Maintain clean, permanent customer records without losing torn paper registers or misplaced measurement diaries. Search any customer in under 1 second using their mobile number or name.',
    details: [
      {
        heading: '1. Smart 03XX Mobile Number Indexing',
        content: [
          'Every customer profile is indexed by their mobile number. Typing just the first 4 digits (e.g., 0313) instantly filters your entire customer database, displaying their full name, total suits stitched, unpaid balance ledger, and last visit date.',
          'If a customer calls you on the phone, simply type their number to know their exact active order status and past garment preferences before answering.'
        ],
        checklist: [
          'Auto-formatting for standard Pakistani phone numbers with WhatsApp link shortcuts.',
          'Lifetime order history tracking with total revenue generated per customer.',
          'Quick one-click WhatsApp status updates and digital receipt sharing.'
        ]
      },
      {
        heading: '2. Family Member Order Profiling (Self vs Family)',
        content: [
          'In Pakistan, head-of-family customers frequently order suits for their sons, brothers, fathers, and relatives under a single account. DARZZY includes a dedicated Family Order selector that lets you tag orders specifically to Self, Son (with name), Brother, Wife, Daughter, or Father.',
          'This prevents sizing confusion and ensures the right body measurements are applied to the right family member.'
        ]
      }
    ],
    faqs: [
      {
        question: 'Can I import my existing customer list from Excel or WhatsApp?',
        answer: 'Yes. DARZZY includes an automated CSV/Excel importer in Settings > Data & Cloud Backup where you can import thousands of customer contacts and starting balances.'
      }
    ]
  },
  {
    id: 'measurement-system',
    category: 'Bespoke Sizing',
    title: '40+ Precision Measurement Specifications',
    subtitle: 'Bespoke cutting specs for Shalwar Kameez, Waistcoats, Suits, and Sherwanis',
    icon: Ruler,
    badge: 'Tailor Craft',
    description: 'Tailored for master cutters and darzee artisans. Record exact body specifications in Inches or Centimeters with custom fitting nuances, collar styles, and shoulder slopes.',
    details: [
      {
        heading: '1. Standard Measurement Points Supported',
        content: [
          'DARZZY supports exhaustive measurement parameters tailored specifically to Pakistani and South Asian clothing:',
          '• Kameez Specs: Length (Lambai), Across Shoulder (Teera), Chest (Chaati), Waist (Kamar), Hip, Sleeve Length (Baazu), Neck/Hala (Gala), Front Patti Length, Daman / Ghera (Seedha/Gol), and Cuff Width.',
          '• Shalwar Specs: Shalwar Length, Paincha (Bottom Opening), Asan (Crotch depth), Belt / Elastic gather width, and Trouser / Pant Fitting specs.',
          '• Formal Suiting: Jacket Length, Cross Back, Half Back, Sleeve Crown, Bicep, Vest Length, Trouser Waist, Inseam, Outseam, Thigh, and Knee.'
        ],
        checklist: [
          'Instant unit switching between Inches and Centimeters without data loss.',
          'Multiple measurement profiles per customer (e.g. Shalwar Kameez vs 3-Piece Suit).',
          'Audit trail history: view how a customer’s sizing has evolved across years.'
        ]
      },
      {
        heading: '2. Custom Styling & Fitting Notes',
        content: [
          'Add detailed artisan instructions: double needle stitching, German canvas collar, stiff standing ban, mobile chest pocket, pen slot, bone pockets, or round daman curve angle.',
          'These fitting notes are automatically printed on internal karigar slips for zero error production.'
        ]
      }
    ]
  },
  {
    id: 'order-lifecycle',
    category: 'Production & Workflow',
    title: 'Order Processing, Due Dates & Priority Queues',
    subtitle: 'Track suits across Pending, Cutting, Stitching, and Ready stages',
    icon: ShoppingBag,
    badge: 'Production',
    description: 'Transform chaotic shop floors into organized production lines. Every order receives a unique sequential tracking number with clear visual status flags and urgency tags.',
    details: [
      {
        heading: '1. Quick Garment Selection & Pricing Automation',
        content: [
          'When creating a new order, click on one-tap garment chips (Shalwar Kameez, With Lining, Waistcoat, Formal Suit, Alteration) to instantly populate standard workshop rates.',
          'You can add multiple garments per order slip, specify fabric details, and apply custom designer pricing adjustments in real time.'
        ]
      },
      {
        heading: '2. Delivery Scheduling & Rush Priority Tags',
        content: [
          'Never miss a promised delivery date. Select quick turnaround presets (+3 Days, +7 Days, +14 Days) or pick custom calendar dates. Mark urgent orders with the "Rush / Urgent" flag to keep them prioritized at the top of your karigar cutting queue.',
          'During festive seasons (Eid-ul-Fitr, Eid-ul-Adha, Wedding Season), the dashboard tracks your daily suit completion quota against active orders.'
        ],
        checklist: [
          'Automatic status pipeline: Pending → Cutting → Stitching → Ready → Delivered.',
          'Color-coded urgency indicators for immediate visual clarity.',
          'Customer order search by customer name, order number, or phone number.'
        ]
      }
    ]
  },
  {
    id: 'financial-ledger',
    category: 'Billing & Accounting',
    title: 'Advance Payments, Ledgers & Multi-Channel Billing',
    subtitle: 'Comprehensive financial tracking with Cash, EasyPaisa, and Bank deposits',
    icon: CreditCard,
    badge: 'Accounting',
    description: 'Eliminate accounting discrepancies and track every rupee received. DARZZY maintains an immutable financial ledger tracking advance deposits, remaining balances, and payment methods.',
    details: [
      {
        heading: '1. Split Payments & Deposit Management',
        content: [
          'Record advance payments received at the time of fabric booking. The system automatically computes the remaining balance due upon delivery.',
          'Supports all Pakistani payment channels: Cash, EasyPaisa, JazzCash, and Bank Transfer with optional transaction reference numbers.'
        ],
        checklist: [
          'Real-time remaining balance calculations displayed prominently on customer delivery slips.',
          'Daily cash drawer reconciliation reports showing total cash collected vs digital transfers.',
          'Shop revenue analytics categorized by Day, Week, Month, and Custom Date Ranges.'
        ]
      },
      {
        heading: '2. Market Balance Due Tracking',
        content: [
          'The dashboard balance widget aggregates all unpaid receivables across all customers. Tailors can see exactly how much cash is pending collection upon customer suit pickup.'
        ]
      }
    ]
  },
  {
    id: 'receipt-printing',
    category: 'Hardware & Printers',
    title: 'Dual-Channel Thermal & A4 Slip Printing',
    subtitle: 'High-speed 80mm and 58mm ESC/POS Bluetooth and USB printing',
    icon: Printer,
    badge: 'Hardware',
    description: 'Print crisp, professional receipts for customers and detailed cutting slips for workshop karigars with zero driver installation hassles.',
    details: [
      {
        heading: '1. Standard Thermal Printer Compatibility',
        content: [
          'DARZZY natively formats slips for standard 80mm (3-inch) and 58mm (2-inch) ESC/POS thermal receipt printers. Compatible with Xprinter, Epson, Sunmi POS terminals, Citizen, and all standard Bluetooth portable printers.',
          'Thermal receipts eliminate expensive printer toner and ribbon costs, producing clean slips for under Rs. 0.20 per receipt.'
        ],
        checklist: [
          'Customer Copy: Shop logo, workshop address, order items, advance paid, remaining balance, and delivery date.',
          'Karigar Cutting Slip: Exact body measurements, style notes, and cutting master assignment.',
          'Scannable QR code allowing customers to check order status directly on their mobile phone.'
        ]
      },
      {
        heading: '2. A4 & Letter Invoice Support',
        content: [
          'For corporate uniform clients, bridal sherwanis, and institutional orders, generate formal A4 PDF invoices with complete tax breakdown, terms, and workshop signature stamps.'
        ]
      }
    ]
  },
  {
    id: 'staff-management',
    category: 'Team & Karigars',
    title: 'Karigar Delegation & Wage Calculation',
    subtitle: 'Piece-rate and monthly wage accounting with zero verbal disputes',
    icon: Scissors,
    badge: 'Staff System',
    description: 'Delegate orders to cutting masters, stitchers, pressers, and embroidery artisans with automated wage tracking and role-based login permissions.',
    details: [
      {
        heading: '1. Piece-Rate (Per Suit) vs Monthly Salary Tracking',
        content: [
          'Configure individual wage models for every staff member. When a karigar completes their assigned suit (e.g. Rs. 450 per stitching job), DARZZY automatically logs the credit into their worker ledger.',
          'View daily job sheets showing exactly how many suits each worker finished today, preventing end-of-week wage disputes.'
        ],
        checklist: [
          'Track cutting, stitching, finishing, pressing, embroidery, and alteration tasks separately.',
          'Record cash advances given to karigars with automated deduction from weekly payroll.',
          'One-click work handover between staff members if a worker takes leave.'
        ]
      }
    ]
  },
  {
    id: 'backup-security',
    category: 'Security & Cloud',
    title: 'Data Vault, JSON Snapshots & Google Drive',
    subtitle: 'Zero data loss with one-click full system export and offline resilience',
    icon: Database,
    badge: 'Security',
    description: 'Your customer data and business records belong exclusively to you. DARZZY provides enterprise-grade data protection with one-click offline JSON backups.',
    details: [
      {
        heading: '1. One-Click Complete JSON Backup Vault',
        content: [
          'Navigate to Settings > Data & Cloud Backup anytime to export a complete JSON snapshot containing all your customers, measurements, orders, payment ledgers, inventory, and staff records.',
          'Save the backup file to your phone storage, computer hard drive, or upload it to Google Drive for permanent off-site archive.'
        ],
        checklist: [
          '100% complete data ownership with zero lock-in.',
          'One-click instant data restore from backup file.',
          'Encrypted local database storage with biometric/PIN screen locks.'
        ]
      },
      {
        heading: '2. Security PIN & Account Protection',
        content: [
          'Update your 6-digit workshop login PIN anytime in Settings > Account Settings. Old PIN verification ensures that only the authorized business owner can alter login credentials or access financial ledgers.'
        ]
      }
    ]
  }
];

// Interactive Visual UI Mockup Renderer for each Documentation topic
const DocVisualMockup: React.FC<{ sectionId: string }> = ({ sectionId }) => {
  switch (sectionId) {
    case 'architecture-overview':
      return (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">UI Preview: Master Tailor Quick PIN Login</span>
            </div>
            <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2.5 py-0.5 rounded-full border border-emerald-200">
              30-Second Fast Setup
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
            {/* Login Card Screen */}
            <div className="rounded-xl border border-emerald-100 bg-gradient-to-b from-[#F3F9F6] to-white p-4 space-y-3.5 shadow-2xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-[#075B3A] text-white flex items-center justify-center font-black text-xs">
                    D
                  </div>
                  <span className="text-xs font-extrabold text-[#075B3A]">DARZZY WORKSHOP</span>
                </div>
                <span className="text-[10px] font-bold text-slate-500 bg-white px-2 py-0.5 rounded border border-slate-200">
                  v2.8 OS
                </span>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold text-slate-700">Workshop Mobile Number</label>
                <div className="flex items-center gap-2 p-2 bg-white rounded-lg border border-slate-300 text-xs font-semibold text-slate-800 shadow-2xs">
                  <span className="text-emerald-700 font-bold">🇵🇰 +92</span>
                  <span>0300 1234567</span>
                  <Check className="w-3.5 h-3.5 text-emerald-600 ml-auto" />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-700">6-Digit Secret Security PIN</label>
                <div className="flex items-center justify-between gap-1.5">
                  {['7', '8', '6', '7', '8', '6'].map((digit, i) => (
                    <div key={i} className="w-9 h-10 rounded-lg border border-emerald-300 bg-white flex items-center justify-center font-mono font-bold text-sm text-[#075B3A] shadow-2xs">
                      {digit}
                    </div>
                  ))}
                </div>
              </div>

              <button className="w-full py-2 bg-[#075B3A] text-white rounded-lg text-xs font-bold shadow-sm flex items-center justify-center gap-1.5">
                <Lock className="w-3.5 h-3.5" />
                <span>Unlock Workshop Dashboard</span>
              </button>
            </div>

            {/* Offline Engine Spec Card */}
            <div className="space-y-2.5 text-xs text-slate-700">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-[#075B3A]">
                  <Database className="w-4 h-4" />
                  <span>Offline-First Local Storage</span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  IndexedDB engine caches customer measurements and orders. Operates 100% offline during load-shedding and power cuts.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                <div className="flex items-center gap-1.5 font-bold text-emerald-700">
                  <Smartphone className="w-4 h-4" />
                  <span>Progressive Web App (PWA)</span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Install directly on mobile home screen with one tap. Zero app store downloads needed.
                </p>
              </div>
            </div>
          </div>
        </div>
      );

    case 'dashboard-overview':
      return (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-[#075B3A]" />
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">UI Preview: Workshop Command Dashboard</span>
            </div>
            <span className="text-[10px] font-bold bg-amber-50 text-amber-800 px-2 py-0.5 rounded-md border border-amber-200">
              Live Real-Time View
            </span>
          </div>

          {/* 4 KPI Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 block">Today Orders</span>
              <p className="text-lg font-black text-[#075B3A]">18 Suits</p>
              <span className="text-[9px] text-emerald-700 font-semibold">+4 vs yesterday</span>
            </div>

            <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-800 block">Cash Collected</span>
              <p className="text-lg font-black text-blue-900">Rs. 42,500</p>
              <span className="text-[9px] text-blue-700 font-semibold">12 Deposits + 6 Final</span>
            </div>

            <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-amber-800 block">In Production</span>
              <p className="text-lg font-black text-amber-900">24 Suits</p>
              <span className="text-[9px] text-amber-700 font-semibold">Cutting &amp; Stitching</span>
            </div>

            <div className="p-3 rounded-xl bg-rose-50/70 border border-rose-200 space-y-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-rose-800 block">Market Balance</span>
              <p className="text-lg font-black text-rose-900">Rs. 18,200</p>
              <span className="text-[9px] text-rose-700 font-semibold">Pending customer pickup</span>
            </div>
          </div>

          {/* Stage Progress Pipeline */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between text-xs font-bold text-slate-800">
              <span>Active Order Stage Flow</span>
              <span className="text-[11px] text-slate-500 font-normal">Total 27 Active Orders</span>
            </div>
            <div className="grid grid-cols-4 gap-2 text-center text-[11px]">
              <div className="p-2 rounded-lg bg-white border border-slate-200 shadow-2xs">
                <span className="block text-[10px] font-bold text-slate-400">STAGE 1</span>
                <p className="font-extrabold text-slate-800">Pending</p>
                <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px]">3 Suits</span>
              </div>
              <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 shadow-2xs">
                <span className="block text-[10px] font-bold text-amber-600">STAGE 2</span>
                <p className="font-extrabold text-amber-900">Cutting</p>
                <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[10px]">6 Suits</span>
              </div>
              <div className="p-2 rounded-lg bg-blue-50 border border-blue-200 shadow-2xs">
                <span className="block text-[10px] font-bold text-blue-600">STAGE 3</span>
                <p className="font-extrabold text-blue-900">Stitching</p>
                <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full bg-blue-100 text-blue-800 font-bold text-[10px]">12 Suits</span>
              </div>
              <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 shadow-2xs">
                <span className="block text-[10px] font-bold text-emerald-600">STAGE 4</span>
                <p className="font-extrabold text-[#075B3A]">Ready</p>
                <span className="inline-block mt-0.5 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">6 Suits</span>
              </div>
            </div>
          </div>
        </div>
      );

    case 'customer-records':
      return (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#075B3A]" />
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">UI Preview: 03XX Directory &amp; Family Profiling</span>
            </div>
            <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-md border border-emerald-200">
              Under 1s Search
            </span>
          </div>

          {/* Search Bar Preview */}
          <div className="relative">
            <Search className="w-4 h-4 text-emerald-600 absolute left-3 top-1/2 -translate-y-1/2" />
            <div className="w-full pl-9 pr-4 py-2 bg-emerald-50/50 border border-emerald-300 rounded-xl text-xs font-bold text-slate-900 flex items-center justify-between shadow-2xs">
              <span className="font-mono text-emerald-900 font-bold">0300 7654321</span>
              <span className="text-[10px] font-medium text-emerald-700 bg-white px-2 py-0.5 rounded border border-emerald-200">Match Found</span>
            </div>
          </div>

          {/* Customer Profile Result Card */}
          <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/80 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#075B3A] text-white flex items-center justify-center font-extrabold text-sm shadow-2xs">
                  MB
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h4 className="text-xs font-extrabold text-slate-900">Muhammad Bilal Khan</h4>
                    <span className="text-[9px] font-bold bg-amber-100 text-amber-800 px-1.5 py-0.2 rounded">VIP Regular</span>
                  </div>
                  <p className="text-[11px] text-slate-500 font-mono">0300-7654321 • Faisalabad</p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-bold text-slate-400 uppercase block">Balance Due</span>
                <span className="text-xs font-extrabold text-rose-600">Rs. 2,400</span>
              </div>
            </div>

            {/* Family Members Selector */}
            <div className="space-y-1.5 pt-2 border-t border-slate-200">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Saved Measurement Profiles (Self &amp; Family):
              </span>
              <div className="flex flex-wrap gap-1.5">
                <span className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[10px] shadow-2xs flex items-center gap-1">
                  <span>★ Self (Shalwar Kameez)</span>
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-700 font-medium text-[10px] shadow-2xs">
                  Son: Daniyal (12 Yrs)
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-700 font-medium text-[10px] shadow-2xs">
                  Brother: Zeeshan (Suiting)
                </span>
                <span className="px-2 py-1 rounded-lg bg-emerald-50 text-emerald-800 font-bold text-[10px] border border-dashed border-emerald-300">
                  + Add Family
                </span>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-2 pt-1">
              <button className="flex-1 py-1.5 rounded-lg bg-[#075B3A] text-white text-[11px] font-bold flex items-center justify-center gap-1 shadow-2xs">
                <ShoppingBag className="w-3 h-3" />
                <span>Book New Order</span>
              </button>
              <button className="flex-1 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-700 text-[11px] font-bold flex items-center justify-center gap-1 shadow-2xs">
                <Ruler className="w-3 h-3" />
                <span>Edit Measurements</span>
              </button>
              <button className="px-3 py-1.5 rounded-lg bg-emerald-100 text-emerald-900 text-[11px] font-bold flex items-center justify-center gap-1 shadow-2xs">
                <MessageSquare className="w-3 h-3" />
                <span>WhatsApp</span>
              </button>
            </div>
          </div>
        </div>
      );

    case 'measurement-system':
      return (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Ruler className="w-4 h-4 text-[#075B3A]" />
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">UI Preview: 40+ Precision Measurement Form</span>
            </div>
            <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg border border-slate-200">
              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-white text-[#075B3A] shadow-2xs">Inches (")</span>
              <span className="text-[10px] font-semibold px-2 py-0.5 text-slate-500">CM</span>
            </div>
          </div>

          {/* Garment Tabs */}
          <div className="flex items-center gap-1 border-b border-slate-200 pb-2 overflow-x-auto text-[11px] font-bold">
            <span className="px-3 py-1 rounded-lg bg-[#075B3A] text-white shrink-0">Men Shalwar Kameez</span>
            <span className="px-3 py-1 rounded-lg bg-slate-100 text-slate-600 shrink-0">Waistcoat</span>
            <span className="px-3 py-1 rounded-lg bg-slate-100 text-slate-600 shrink-0">2-Piece Suit</span>
            <span className="px-3 py-1 rounded-lg bg-slate-100 text-slate-600 shrink-0">Kurta Pajama</span>
          </div>

          {/* Measurement Grid Preview */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 space-y-0.5">
              <span className="text-[10px] font-bold text-slate-500">Kameez Length (Lambai)</span>
              <p className="font-mono font-bold text-[#075B3A] text-sm">42.5"</p>
            </div>
            <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 space-y-0.5">
              <span className="text-[10px] font-bold text-slate-500">Teera (Shoulder)</span>
              <p className="font-mono font-bold text-[#075B3A] text-sm">18.5"</p>
            </div>
            <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 space-y-0.5">
              <span className="text-[10px] font-bold text-slate-500">Chaati (Chest)</span>
              <p className="font-mono font-bold text-[#075B3A] text-sm">40.0"</p>
            </div>
            <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 space-y-0.5">
              <span className="text-[10px] font-bold text-slate-500">Baazu (Sleeves)</span>
              <p className="font-mono font-bold text-[#075B3A] text-sm">24.5"</p>
            </div>
            <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 space-y-0.5">
              <span className="text-[10px] font-bold text-slate-500">Gala (Collar / Ban)</span>
              <p className="font-mono font-bold text-[#075B3A] text-sm">16.0"</p>
            </div>
            <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 space-y-0.5">
              <span className="text-[10px] font-bold text-slate-500">Ghera / Daman</span>
              <p className="font-mono font-bold text-[#075B3A] text-sm">24.0" (Gol)</p>
            </div>
            <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 space-y-0.5">
              <span className="text-[10px] font-bold text-slate-500">Shalwar Length</span>
              <p className="font-mono font-bold text-[#075B3A] text-sm">38.5"</p>
            </div>
            <div className="p-2 rounded-lg bg-slate-50 border border-slate-200 space-y-0.5">
              <span className="text-[10px] font-bold text-slate-500">Paincha (Bottom)</span>
              <p className="font-mono font-bold text-[#075B3A] text-sm">9.0"</p>
            </div>
          </div>

          {/* Artisan Fitting Notes */}
          <div className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-200 text-[11px] text-amber-900 space-y-1">
            <span className="font-bold block">Artisan Cutting Notes:</span>
            <p className="text-amber-800">
              1.25" German Stiff Ban Collar, Double front stitch, Round Daman curve, Right side mobile pocket + pen slot.
            </p>
          </div>
        </div>
      );

    case 'order-lifecycle':
      return (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-[#075B3A]" />
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">UI Preview: Order Booking &amp; Due Date Queue</span>
            </div>
            <span className="text-[10px] font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded-md flex items-center gap-1">
              <span>⚡ Rush Delivery</span>
            </span>
          </div>

          {/* Active Order Card */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono font-bold text-slate-400">ORDER #DZY-2026-094</span>
                <h4 className="text-xs font-extrabold text-slate-900">Chaudhry Tariq Mehmood (0321-9876543)</h4>
              </div>
              <span className="text-[10px] font-bold bg-blue-100 text-blue-800 px-2 py-0.5 rounded-md">
                Due: Oct 04, 2026 (+4 Days)
              </span>
            </div>

            {/* Selected Garments */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between p-2 bg-white rounded-lg border border-slate-200 text-xs">
                <span className="font-semibold text-slate-800">2x Men Shalwar Kameez (Pasha Cotton White &amp; Navy)</span>
                <span className="font-bold text-slate-900">Rs. 3,600</span>
              </div>
              <div className="flex items-center justify-between p-2 bg-white rounded-lg border border-slate-200 text-xs">
                <span className="font-semibold text-slate-800">1x Jamawar Embroidered Waistcoat</span>
                <span className="font-bold text-slate-900">Rs. 2,200</span>
              </div>
            </div>

            {/* Payment Math */}
            <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs">
              <div>
                <span className="text-[10px] font-bold text-slate-500 block">Total: Rs. 5,800</span>
                <span className="font-bold text-emerald-800">Advance Paid: Rs. 3,000</span>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-bold text-slate-400 block">Balance on Delivery</span>
                <span className="font-black text-rose-600 text-sm">Rs. 2,800</span>
              </div>
            </div>

            {/* Stepper */}
            <div className="flex items-center justify-between text-[10px] font-bold pt-1">
              <span className="text-emerald-700 flex items-center gap-1"><Check className="w-3 h-3" /> Booked</span>
              <span className="text-emerald-700 flex items-center gap-1"><Check className="w-3 h-3" /> Cutting</span>
              <span className="text-blue-700 font-extrabold flex items-center gap-1">● Stitching (Active)</span>
              <span className="text-slate-400">○ Ready</span>
            </div>
          </div>
        </div>
      );

    case 'financial-ledger':
      return (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#075B3A]" />
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">UI Preview: Multi-Channel Financial Ledger</span>
            </div>
            <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-md border border-emerald-200">
              Reconciled Daily
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] font-bold text-slate-500 block">💵 Cash Drawer</span>
              <p className="font-black text-slate-900 text-sm mt-0.5">Rs. 34,500</p>
            </div>
            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200">
              <span className="text-[10px] font-bold text-emerald-700 block">📱 EasyPaisa / JazzCash</span>
              <p className="font-black text-emerald-900 text-sm mt-0.5">Rs. 21,200</p>
            </div>
            <div className="p-2.5 rounded-xl bg-blue-50 border border-blue-200">
              <span className="text-[10px] font-bold text-blue-700 block">🏦 Bank Transfer</span>
              <p className="font-black text-blue-900 text-sm mt-0.5">Rs. 16,000</p>
            </div>
          </div>

          {/* Transaction Ledger Preview */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
              Recent Collection Entries
            </span>
            <div className="space-y-1.5 font-medium">
              <div className="flex items-center justify-between p-2 bg-white rounded-lg border border-slate-200">
                <div>
                  <p className="font-bold text-slate-900">Muhammad Usman • Order #1089</p>
                  <span className="text-[10px] text-slate-500">Advance Deposit • EasyPaisa #EP-9021</span>
                </div>
                <span className="font-bold text-emerald-700">+Rs. 2,000</span>
              </div>
              <div className="flex items-center justify-between p-2 bg-white rounded-lg border border-slate-200">
                <div>
                  <p className="font-bold text-slate-900">Haji Abdul Rasheed • Order #1072</p>
                  <span className="text-[10px] text-slate-500">Final Pickup Balance • Cash Drawer</span>
                </div>
                <span className="font-bold text-emerald-700">+Rs. 3,500</span>
              </div>
            </div>
          </div>
        </div>
      );

    case 'receipt-printing':
      return (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Printer className="w-4 h-4 text-[#075B3A]" />
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">UI Preview: 80mm ESC/POS Thermal Receipt Slip</span>
            </div>
            <span className="text-[10px] font-bold bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md border border-slate-200">
              Cost: &lt; Rs. 0.20 / Slip
            </span>
          </div>

          {/* 80mm Receipt Preview Container */}
          <div className="max-w-sm mx-auto p-4 bg-white border-2 border-dashed border-slate-300 rounded-xl font-mono text-[11px] text-slate-800 space-y-2.5 shadow-sm">
            <div className="text-center space-y-0.5 border-b border-dashed border-slate-300 pb-2">
              <p className="font-black text-xs text-slate-900">*** DARZZY MASTER TAILORS ***</p>
              <p className="text-[10px] text-slate-500">Shop #14, Main Saddar Market, Rawalpindi</p>
              <p className="text-[10px] text-slate-500">Helpline: +92 313 4875992</p>
            </div>

            <div className="flex justify-between text-[10px]">
              <span>Order #: DZY-1092</span>
              <span>Date: 30-Sep-2026</span>
            </div>
            <div className="text-[10px]">
              <p>Customer: <span className="font-bold">Malik Kamran (0300-5551234)</span></p>
              <p>Promised Delivery: <span className="font-bold">04-Oct-2026 (Urgent)</span></p>
            </div>

            <div className="border-t border-b border-dashed border-slate-300 py-1.5 space-y-1 text-[10px]">
              <div className="flex justify-between font-bold">
                <span>ITEM</span>
                <span>QTY</span>
                <span>AMOUNT</span>
              </div>
              <div className="flex justify-between">
                <span>Shalwar Kameez (White)</span>
                <span>2</span>
                <span>Rs. 3,600</span>
              </div>
              <div className="flex justify-between">
                <span>Waistcoat (Black)</span>
                <span>1</span>
                <span>Rs. 1,800</span>
              </div>
            </div>

            <div className="space-y-0.5 text-[10px]">
              <div className="flex justify-between">
                <span>Total Amount:</span>
                <span className="font-bold">Rs. 5,400</span>
              </div>
              <div className="flex justify-between text-emerald-700 font-bold">
                <span>Advance Paid:</span>
                <span>Rs. 3,000</span>
              </div>
              <div className="flex justify-between text-rose-600 font-black text-xs pt-1 border-t border-dotted border-slate-300">
                <span>Balance Due:</span>
                <span>Rs. 2,400</span>
              </div>
            </div>

            <div className="text-center pt-2 border-t border-dashed border-slate-300 space-y-1">
              <div className="w-20 h-20 mx-auto bg-slate-100 border border-slate-300 rounded flex flex-col items-center justify-center text-slate-500">
                <QrCode className="w-12 h-12 text-slate-700" />
                <span className="text-[8px] font-sans font-bold">SCAN TO TRACK</span>
              </div>
              <p className="text-[9px] text-slate-500">Thank you for choosing DARZZY Tailors!</p>
            </div>
          </div>
        </div>
      );

    case 'staff-management':
      return (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Scissors className="w-4 h-4 text-[#075B3A]" />
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">UI Preview: Karigar Delegation &amp; Piece-Rate Ledger</span>
            </div>
            <span className="text-[10px] font-bold bg-purple-50 text-purple-700 px-2 py-0.5 rounded-md border border-purple-200">
              Zero Dispute Payroll
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-purple-600 text-white flex items-center justify-center font-bold text-xs">
                  GR
                </div>
                <div>
                  <h4 className="text-xs font-extrabold text-slate-900">Ustad Ghulam Rasool</h4>
                  <p className="text-[10px] text-slate-500">Senior Stitching Master • Piece-Rate: Rs. 450 / Suit</p>
                </div>
              </div>
              <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">Active</span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-center text-xs">
              <div className="p-2 rounded-lg bg-white border border-slate-200">
                <span className="text-[10px] text-slate-400 block">Weekly Completed</span>
                <span className="font-extrabold text-slate-900">14 Suits</span>
              </div>
              <div className="p-2 rounded-lg bg-white border border-slate-200">
                <span className="text-[10px] text-slate-400 block">Earned Total</span>
                <span className="font-extrabold text-[#075B3A]">Rs. 6,300</span>
              </div>
              <div className="p-2 rounded-lg bg-white border border-slate-200">
                <span className="text-[10px] text-slate-400 block">Advance Taken</span>
                <span className="font-extrabold text-rose-600">Rs. 2,000</span>
              </div>
            </div>

            <div className="p-2 bg-purple-50 border border-purple-200 rounded-lg flex items-center justify-between text-xs font-bold text-purple-900">
              <span>Net Weekly Wage Payout Due:</span>
              <span>Rs. 4,300 (14 × 450 - 2,000)</span>
            </div>
          </div>
        </div>
      );

    case 'backup-security':
      return (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Database className="w-4 h-4 text-[#075B3A]" />
              <span className="text-xs font-bold text-slate-800 uppercase tracking-wider">UI Preview: Data Vault &amp; PIN Security</span>
            </div>
            <span className="text-[10px] font-bold bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-md border border-emerald-200">
              100% Data Ownership
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Backup Action Card */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <Download className="w-4 h-4 text-[#075B3A]" />
                <span>1-Click JSON Snapshot Export</span>
              </div>
              <p className="text-[11px] text-slate-600 leading-relaxed">
                Download a complete, unencrypted backup containing all 420 customers, measurements, orders, and financial transactions.
              </p>
              <button className="w-full py-2 bg-[#075B3A] text-white rounded-lg text-xs font-bold shadow-2xs flex items-center justify-center gap-1.5 cursor-pointer">
                <Download className="w-3.5 h-3.5" />
                <span>Download DARZZY-Backup.json</span>
              </button>
            </div>

            {/* PIN Security Card */}
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <Lock className="w-4 h-4 text-[#075B3A]" />
                <span>Change 6-Digit Secret PIN</span>
              </div>
              <div className="space-y-1.5 text-xs">
                <input
                  type="password"
                  disabled
                  value="123456"
                  placeholder="Old 6-Digit PIN"
                  className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono text-slate-700"
                />
                <input
                  type="password"
                  disabled
                  value="786786"
                  placeholder="New 6-Digit PIN"
                  className="w-full px-2.5 py-1.5 bg-white border border-emerald-400 rounded-lg text-xs font-mono text-emerald-800"
                />
              </div>
              <div className="flex items-center gap-1 text-[10px] text-emerald-700 font-semibold">
                <Check className="w-3 h-3" />
                <span>PIN updated with old PIN verification</span>
              </div>
            </div>
          </div>
        </div>
      );

    default:
      return null;
  }
};

export const DocsPage: React.FC<{ onLoginClick: () => void }> = ({ onLoginClick }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeSectionId, setActiveSectionId] = useState('architecture-overview');

  const filteredSections = DOCS_SECTIONS.filter(s => 
    s.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.subtitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
    s.details.some(d => d.heading.toLowerCase().includes(searchQuery.toLowerCase()) || d.content.some(c => c.toLowerCase().includes(searchQuery.toLowerCase())))
  );

  const activeSection = DOCS_SECTIONS.find(s => s.id === activeSectionId) || DOCS_SECTIONS[0];

  return (
    <div className="min-h-screen bg-[#F8F7F2] text-[#172033] py-6 sm:py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* HERO HEADER */}
        <div className="rounded-3xl bg-gradient-to-br from-[#073B28] via-[#075B3A] to-[#0A6B44] text-white p-6 sm:p-10 shadow-xl relative overflow-hidden">
          <div className="absolute -right-10 -bottom-10 w-72 h-72 bg-white/5 rounded-full blur-2xl pointer-events-none" />
          
          <div className="max-w-3xl space-y-4 relative z-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-emerald-200 text-xs font-bold">
              <BookOpen className="w-3.5 h-3.5" />
              <span>DARZZY OFFICIAL DOCUMENTATION &amp; KNOWLEDGE MANUAL</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight">
              DARZZY Operating System Documentation
            </h1>

            <p className="text-sm sm:text-base text-emerald-100/90 leading-relaxed max-w-2xl">
              Comprehensive architectural guides, feature tutorials, body measurement standards, thermal printer setup, and karigar ledger management with visual UI mockups.
            </p>

            {/* Search Bar */}
            <div className="pt-2 max-w-xl">
              <div className="relative">
                <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search documentation (e.g. measurements, thermal slip, karigar, backup, PIN, offline)..."
                  className="w-full pl-12 pr-4 py-3.5 bg-white text-slate-900 placeholder-slate-400 rounded-2xl text-sm font-semibold shadow-lg focus:outline-hidden focus:ring-2 focus:ring-amber-300"
                />
                {searchQuery && (
                  <button 
                    onClick={() => setSearchQuery('')}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 hover:text-slate-700 px-2 py-1 bg-slate-100 rounded-lg cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* Quick Badges */}
            <div className="flex flex-wrap items-center gap-3 pt-2 text-xs font-medium text-emerald-100">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-amber-300" /> Visual Step-by-Step Manual</span>
              <span>•</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-amber-300" /> English Documentation</span>
              <span>•</span>
              <span className="flex items-center gap-1.5"><Phone className="w-3.5 h-3.5 text-amber-300" /> Support Desk: 0313 4875992</span>
            </div>
          </div>
        </div>

        {/* 2-COLUMN LAYOUT: SIDEBAR + CONTENT */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          
          {/* LEFT SIDEBAR NAVIGATION */}
          <div className="lg:col-span-4 space-y-3 sticky top-24">
            <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-2xs">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-3">
                Documentation Topics ({filteredSections.length})
              </span>

              <nav className="space-y-1.5" aria-label="Documentation Topics">
                {filteredSections.map(sec => {
                  const Icon = sec.icon;
                  const isActive = activeSection.id === sec.id;
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      onClick={() => {
                        setActiveSectionId(sec.id);
                        window.scrollTo({ top: 300, behavior: 'smooth' });
                      }}
                      className={`w-full text-left p-3 rounded-xl transition-all flex items-center justify-between gap-3 cursor-pointer ${
                        isActive
                          ? 'bg-[#EAF5EF] border border-[#A7E2BE] text-[#075B3A] font-bold shadow-2xs'
                          : 'bg-slate-50/70 hover:bg-slate-100 border border-transparent text-slate-700 font-semibold'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          isActive ? 'bg-[#075B3A] text-white' : 'bg-white text-slate-600 border border-slate-200'
                        }`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="truncate">
                          <p className="text-xs font-bold truncate">{sec.title}</p>
                          <p className="text-[10px] text-slate-500 font-normal truncate">{sec.subtitle}</p>
                        </div>
                      </div>
                      <ChevronRight className={`w-4 h-4 shrink-0 transition-transform ${isActive ? 'translate-x-0.5 text-[#075B3A]' : 'text-slate-300'}`} />
                    </button>
                  );
                })}
              </nav>

              {/* Support Card */}
              <div className="mt-5 p-4 rounded-xl bg-gradient-to-br from-emerald-50 to-white border border-emerald-200 space-y-2">
                <div className="flex items-center gap-2 text-[#075B3A] font-bold text-xs">
                  <HelpCircle className="w-4 h-4" />
                  <span>Direct Technical Assistance</span>
                </div>
                <p className="text-[11px] text-slate-600 leading-relaxed">
                  Our engineering and support team is available on WhatsApp to assist with hardware configuration, ESC/POS thermal printers, and database backup migrations.
                </p>
                <a
                  href="https://wa.me/923134875992?text=Assalam-o-Alaikum%20DARZZY%20Support%2C%20I%20need%20assistance%20with%20my%20workshop%20setup."
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#075B3A] hover:underline pt-1"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>WhatsApp Support: 0313 4875992</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>

          {/* MAIN DOCUMENTATION CONTENT VIEW */}
          <div className="lg:col-span-8 space-y-6">
            <article className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm space-y-6">
              
              {/* Header */}
              <div className="border-b border-slate-100 pb-5 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-xs font-bold text-[#075B3A] uppercase tracking-wider bg-[#EAF5EF] px-3 py-1 rounded-full border border-[#A7E2BE]">
                    {activeSection.category}
                  </span>
                  {activeSection.badge && (
                    <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                      ★ {activeSection.badge}
                    </span>
                  )}
                </div>

                <h2 className="text-2xl sm:text-3xl font-extrabold text-[#172033] tracking-tight">
                  {activeSection.title}
                </h2>
                <p className="text-sm font-semibold text-slate-600">
                  {activeSection.subtitle}
                </p>
                <p className="text-xs sm:text-sm text-slate-700 leading-relaxed pt-1">
                  {activeSection.description}
                </p>
              </div>

              {/* VISUAL UI PREVIEW / MOCKUP CARD */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider">
                  <Eye className="w-3.5 h-3.5 text-[#075B3A]" />
                  <span>Interactive Interface Visual Guide</span>
                </div>
                <DocVisualMockup sectionId={activeSection.id} />
              </div>

              {/* Detailed Sections */}
              <div className="space-y-6 pt-2">
                {activeSection.details.map((sec, idx) => (
                  <div 
                    key={idx}
                    className="p-5 rounded-2xl bg-slate-50/90 border border-slate-200 space-y-3"
                  >
                    <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-[#075B3A]" />
                      <span>{sec.heading}</span>
                    </h3>

                    <div className="space-y-2">
                      {sec.content.map((p, pi) => (
                        <p key={pi} className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                          {p}
                        </p>
                      ))}
                    </div>

                    {sec.checklist && sec.checklist.length > 0 && (
                      <div className="pt-2 border-t border-slate-200/80 space-y-1.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                          Key Capabilities &amp; Specifications:
                        </span>
                        <ul className="space-y-1.5">
                          {sec.checklist.map((item, ci) => (
                            <li key={ci} className="flex items-start gap-2 text-xs text-slate-700">
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#075B3A] shrink-0 mt-0.5" />
                              <span>{item}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* FAQs If Present */}
              {activeSection.faqs && activeSection.faqs.length > 0 && (
                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <HelpCircle className="w-4 h-4 text-[#075B3A]" />
                    <span>Frequently Asked Questions</span>
                  </h3>

                  <div className="space-y-3">
                    {activeSection.faqs.map((faq, fi) => (
                      <div key={fi} className="p-4 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-1">
                        <p className="text-xs sm:text-sm font-bold text-slate-900">Q: {faq.question}</p>
                        <p className="text-xs text-slate-600 leading-relaxed">A: {faq.answer}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Bottom CTA Card */}
              <div className="p-5 rounded-2xl bg-gradient-to-r from-[#073B28] to-[#075B3A] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-md">
                <div>
                  <h4 className="text-sm font-bold">Ready to digitize your tailoring workshop?</h4>
                  <p className="text-xs text-emerald-100/90 mt-0.5">Start your 14-day full featured trial with zero upfront cost.</p>
                </div>
                <button
                  type="button"
                  onClick={onLoginClick}
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-white text-[#075B3A] hover:bg-emerald-50 text-xs sm:text-sm font-bold shadow-sm transition active:scale-95 cursor-pointer shrink-0"
                >
                  <span>Login to DARZZY</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

            </article>
          </div>

        </div>

      </div>
    </div>
  );
};
