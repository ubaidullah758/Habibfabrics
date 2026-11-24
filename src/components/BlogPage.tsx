import React, { useState } from 'react';
import { 
  BookOpen, Clock, Calendar, ArrowRight, Search, Tag, 
  Share2, CheckCircle2, ChevronRight, Sparkles, Scissors, 
  X, User, MessageSquare, ExternalLink, Bookmark, Layers, TrendingUp
} from 'lucide-react';

export interface BlogPost {
  id: string;
  slug: string;
  category: 'Getting Started' | 'Reviews' | 'Tips' | 'Guides' | 'Business' | 'Features' | 'Comparison' | 'Use Cases';
  title: string;
  subtitle: string;
  excerpt: string;
  publishedDate: string;
  readTime: string;
  author: string;
  tags: string[];
  keyTakeaways: string[];
  content: {
    heading: string;
    paragraphs: string[];
    bulletPoints?: string[];
  }[];
}

export const BLOG_POSTS: BlogPost[] = [
  {
    id: '1',
    slug: 'how-to-digitize-your-tailor-shop-2026',
    category: 'Getting Started',
    title: 'How to Digitize Your Tailor Shop in Pakistan: Complete 2026 Blueprint',
    subtitle: 'Transitioning from Paper Registers (Bahi Khata) to Modern Smartphone Management',
    excerpt: 'Discover the exact step-by-step framework thousands of master tailors (darzi / darzee) across Lahore, Karachi, and Islamabad are using to eliminate lost measurements, streamline karigar wages, and increase repeat customer orders.',
    publishedDate: '2026-01-20',
    readTime: '6 min read',
    author: 'DARZZY Master Tailor Research Team',
    tags: ['Tailor Software', 'Digital Workshop', 'Darzi Management', 'Darzzy OS', 'Bespoke Business'],
    keyTakeaways: [
      'Paper registers suffer from torn pages, tea stains, and unreadable handwriting that lead to costly suit alterations.',
      'Indexing customer records by their 03XX mobile number enables 1-second search during incoming phone inquiries.',
      'Automated SMS and WhatsApp invoice slips build customer trust and guarantee on-time advance collection.',
      'Cloud backups safeguard decades of customer measurement archives from fire, water damage, or lost physical diaries.'
    ],
    content: [
      {
        heading: 'The Hidden Costs of Traditional Paper Registers (Bahi Khata)',
        paragraphs: [
          'For decades, tailoring businesses across Pakistan have relied on heavy, bound paper registers to record customer body measurements, order notes, and financial advances. While familiar, physical notebooks create severe operational bottlenecks as your shop grows past 100 clients.',
          'During peak seasons like Eid-ul-Fitr and the winter wedding rush, finding a customer’s measurement entry in a 500-page notebook can take up to 10 minutes. If a page gets torn, stained, or misplaced, master cutters are forced to guess measurements, resulting in ill-fitting suits, customer disputes, and costly fabric replacements.',
          'Digitizing your workshop with specialized tailoring software like DARZZY (online darzi platform) completely eliminates these vulnerabilities while saving up to 3 hours of administrative chaos every single day.'
        ],
        bulletPoints: [
          'Zero risk of lost measurement records or damaged notebook pages.',
          'Instant customer retrieval by typing 0300 or any part of their mobile number.',
          'Accurate calculation of remaining balances and fabric requirements.'
        ]
      },
      {
        heading: 'Phase 1: Gradual Customer Record Migration',
        paragraphs: [
          'You do not need to spend days manually typing thousands of past diary entries. The most efficient approach adopted by successful ateliers is the "Active Customer Intake" method.',
          'Whenever a customer visits your workshop to book a new suit, take their measurements directly into the DARZZY app on your smartphone or tablet. In less than 60 seconds, their permanent profile is saved with their mobile number, sizing parameters, and garment preferences.',
          'Within 90 days of normal operations, over 90% of your active, paying clientele will be seamlessly digitized without disrupting daily cutting operations.'
        ]
      },
      {
        heading: 'Phase 2: Digital WhatsApp Slips and Thermal Invoicing',
        paragraphs: [
          'Modern consumers expect immediate digital verification. When an order is booked, DARZZY generates a dual-purpose receipt: a clean professional invoice for the customer with advance payment breakdown, and an internal cutting slip containing precision body specs for your master cutter.',
          'Sending order confirmations directly via WhatsApp establishes immediate credibility, reduces phone inquiries asking "Is my suit ready?", and ensures customers know exactly how much balance is due upon pickup.'
        ]
      }
    ]
  },
  {
    id: '2',
    slug: 'pakistan-best-tailor-software-review-2026',
    category: 'Reviews',
    title: 'Top Tailor Management Software in Pakistan 2026: Comprehensive Industry Review',
    subtitle: 'Analyzing Offline-First Sync, Local 03XX Search, and Thermal Printing Capabilities',
    excerpt: 'An in-depth comparative review of custom tailoring management applications in Pakistan. We evaluate offline performance, South Asian garment sizing support, EasyPaisa integration, and hardware compatibility.',
    publishedDate: '2026-02-12',
    readTime: '8 min read',
    author: 'App Tech & Sartorial Review Pakistan',
    tags: ['Software Review', 'Darzi Software', 'Best Tailor App', 'DARZZY Review', 'Tailoring OS'],
    keyTakeaways: [
      'Generic western POS systems lack support for Shalwar Kameez parameters like Teera, Paincha, Gala, and Asan.',
      'Offline-first architecture is mandatory for Pakistan to prevent business stoppages during electricity load-shedding.',
      'Native support for 80mm and 58mm ESC/POS thermal printers reduces printing expenses to under Rs. 0.20 per receipt.',
      'DARZZY ranks #1 in overall functionality, usability, and speed tailored for Pakistani tailoring workshops.'
    ],
    content: [
      {
        heading: 'Why Generic POS Software Fails Pakistani Tailors',
        paragraphs: [
          'Most standard Point-of-Sale (POS) software imported from abroad is designed for retail supermarkets or western garments like ready-made t-shirts and jeans. They lack custom fields for traditional South Asian attire (Men’s Shalwar Kameez, Kurta Pajama, Waistcoats, Sherwanis, and Prince Coats).',
          'Attempting to force bespoke tailoring workflows into generic retail software results in missing measurement fields, confusing ledger entries, and frustrated karigars.'
        ]
      },
      {
        heading: 'Evaluation Criteria for Pakistani Tailoring Systems',
        paragraphs: [
          'When evaluating tailoring software for your boutique or atelier (darzy / darzzy shop), ensure it meets these critical requirements:'
        ],
        bulletPoints: [
          'Pakistani Body Measurement Specs: 40+ dedicated fields for Kameez, Shalwar, Trouser, Vest, and Suit specs.',
          'Offline Operational Resilience: Must allow continuous order booking and customer lookup without an active internet connection.',
          'Local Payment Channels: Built-in ledgers for Cash, EasyPaisa, JazzCash, and Bank Transfer deposits.',
          'Karigar Piece-Rate Wage Accounting: Automated wage calculation per suit stitched or cut.'
        ]
      },
      {
        heading: 'Verdict: Why DARZZY Leads the Industry in 2026',
        paragraphs: [
          'DARZZY combines a luxury forest-green interface with lightning-fast performance on budget Android smartphones and tablets. It requires zero training for master cutters, offers complete data backup export, and connects tailor shops directly with local customers looking for bespoke craftsmanship.'
        ]
      }
    ]
  },
  {
    id: '3',
    slug: 'essential-tools-for-modern-tailor-shops',
    category: 'Tips',
    title: '10 Essential Digital Tools & Hardware Every Modern Tailor Shop Must Have',
    subtitle: 'From Wireless Bluetooth Receipt Printers to Cloud Customer Registers',
    excerpt: 'Upgrade your tailoring boutique from a traditional roadside shop into a premier high-efficiency atelier using these 10 hardware and software productivity tools.',
    publishedDate: '2026-02-28',
    readTime: '5 min read',
    author: 'Workshop Productivity Bureau',
    tags: ['Workshop Tools', 'Tailor Hardware', 'Thermal Printers', 'Shop Productivity', 'Darzee Tips'],
    keyTakeaways: [
      'A portable 80mm thermal Bluetooth printer delivers professional receipts without ink replacement costs.',
      'Using a dedicated digital tablet at the reception counter elevates your shop’s brand image.',
      'Automated reminder notifications reduce uncollected suits remaining on shop racks for months.'
    ],
    content: [
      {
        heading: '1. Portable 80mm ESC/POS Bluetooth Thermal Printer',
        paragraphs: [
          'Thermal printers utilize heat-sensitive paper rather than costly liquid ink cartridges. A standard 80mm roll can print over 300 customer receipts and karigar cutting slips for a fraction of the cost of traditional paper diaries.',
          'Simply pair the printer via Bluetooth or USB to your phone or tablet running DARZZY for instant one-tap slip printing.'
        ]
      },
      {
        heading: '2. Dedicated Front Counter Tablet or All-in-One Touch PC',
        paragraphs: [
          'Placing a sleek 10-inch Android tablet or touch computer at your shop reception immediately establishes professional credibility. Customers can view their saved measurements, verify fabric details, and review delivery dates on screen.'
        ]
      },
      {
        heading: '3. EasyPaisa and JazzCash Merchant QR Code Display',
        paragraphs: [
          'Over 60% of modern urban customers prefer digital advance deposits. Having a verified QR code standee on your counter connected to your digital ledger speeds up customer checkout and eliminates loose change shortages.'
        ]
      }
    ]
  },
  {
    id: '4',
    slug: 'mastering-shalwar-kameez-measurements-cutting-guide',
    category: 'Guides',
    title: 'Mastering Shalwar Kameez Measurements: Complete Anatomy & Cutting Specs',
    subtitle: 'A Master Cutter’s Technical Guide to Achieving Zero Alteration Complaints',
    excerpt: 'Detailed measurement rules for Kameez length, shoulder slope (teera drop), chest looseness, hala curves, and paincha width to guarantee executive drape and comfort.',
    publishedDate: '2026-03-08',
    readTime: '7 min read',
    author: 'Master Cutter Ubaid & Sartorial Guild',
    tags: ['Cutting Guide', 'Measurements', 'Shalwar Kameez', 'Master Tailor', 'Bespoke Specs'],
    keyTakeaways: [
      'Measure chest circumference with exactly 2 fingers inside the tape for classic Pakistani ease.',
      'Check customer shoulder slope: sloping shoulders require 0.5-inch deeper teera drops than square shoulders.',
      'Always clarify sleeve cuff preference (1.5-inch single button vs 2.25-inch French cuff).'
    ],
    content: [
      {
        heading: 'Key Measurement Specifications for Traditional Pakistani Menswear',
        paragraphs: [
          'To ensure an impeccable fit that drapes gracefully across the shoulders without pull lines around the armholes or waist, master cutters must record these core body parameters:'
        ],
        bulletPoints: [
          'Kameez Length (Lambai): From shoulder neck junction straight down to knee cap level.',
          'Teera (Across Back Shoulder): From outer shoulder bone to outer shoulder bone across the spine.',
          'Chest (Chaati): Around the fullest part of the chest with 2 fingers breathing allowance.',
          'Waist (Kamar): At natural navel level, specifying tight, regular, or loose fit preference.',
          'Sleeve Length (Baazu): From shoulder seam down to wrist bone joint with elbow bent slightly.',
          'Neck / Ban Collar (Gala/Hala): Around neck base, specifying standing ban or shirt collar width.',
          'Daman / Ghera: Bottom hem width, specifying straight cut (seedha daman) or rounded curve (gol daman).',
          'Shalwar Length & Paincha: Outer waistband down to ankle bone with desired paincha firmness.'
        ]
      },
      {
        heading: 'Recording Nuances in the Digital Register',
        paragraphs: [
          'Customer posture variations (erect vs stooped, broad chest vs prominent belly) must be noted. DARZZY provides dedicated fitting note boxes that print directly on your workshop karigar slip, ensuring cutters adjust armhole curves accordingly.'
        ]
      }
    ]
  },
  {
    id: '5',
    slug: 'karigar-wage-management-and-job-sheets',
    category: 'Business',
    title: 'Karigar Wage Accounting: Managing Piece-Rate vs Monthly Salaries Transparently',
    subtitle: 'How Modern Workshops Prevent Payroll Disputes and Retain Master Artisans',
    excerpt: 'Step-by-step strategies for tracking per-suit cutting and stitching commissions, managing cash advances, and maintaining tamper-proof worker ledgers.',
    publishedDate: '2026-03-15',
    readTime: '6 min read',
    author: 'Tailoring Operations Lead',
    tags: ['Karigar Management', 'Wages', 'Salary Tracking', 'Shop Operations', 'Darzi Khata'],
    keyTakeaways: [
      'Disputes over completed suit counts are the #1 cause of karigar turnover in Pakistan workshops.',
      'Assigning order stages digitally logs exact timestamps and commission amounts automatically.',
      'Weekly payroll sheets allow workshop owners to deduct cash advances with 100% transparency.'
    ],
    content: [
      {
        heading: 'The Challenge of Manual Karigar Accounting',
        paragraphs: [
          'Most Pakistani tailor workshops operate on a piece-rate system where cutters receive Rs. 150-250 per suit, stitchers receive Rs. 400-800 per suit, and finishers receive Rs. 50-100 per suit. When workers request cash advances during the week and keep tally on loose paper slips, disagreements inevitably occur on payday.',
          'A transparent digital ledger built into DARZZY logs every completed garment to the assigned karigar’s balance immediately.'
        ]
      },
      {
        heading: 'Delegation and Task Completion Tracking',
        paragraphs: [
          'When an order is created, the owner selects which tailor will handle cutting and stitching. When the worker finishes their task, marking it complete credits their account balance instantly.',
          'At the end of the week, the owner simply prints or views the worker summary: total suits completed, total earnings, cash advances deducted, and net payable amount.'
        ]
      }
    ]
  },
  {
    id: '6',
    slug: 'unstitched-fabric-roll-inventory-management',
    category: 'Features',
    title: 'Unstitched Fabric Inventory & Retail POS: Managing Thaan and Meters Efficiently',
    subtitle: 'Integrating Cloth Stock Tracking with Custom Tailoring Services',
    excerpt: 'Learn how multi-service boutiques track fabric rolls (Boski, Cotton, Wool, Lattha) in meters and gaz, calculate remaining roll stock, and sell ready-made clothing on counter.',
    publishedDate: '2026-03-22',
    readTime: '5 min read',
    author: 'Retail POS & Inventory Specialist',
    tags: ['Inventory', 'Fabric Stock', 'Retail POS', 'Boutique Management', 'Darzzy Features'],
    keyTakeaways: [
      'Deducting fabric roll length automatically during order booking prevents running out of cloth.',
      'Low-stock threshold alerts notify managers when premium colors (white, black, cream) are low.',
      'Combine fabric retail sales with bespoke stitching charges on a single unified invoice.'
    ],
    content: [
      {
        heading: 'Unified Fabric Sales and Tailoring Services',
        paragraphs: [
          'Modern boutiques in Lahore, Faisalabad, Karachi, and Islamabad frequently supply both unstitched cloth rolls (thaan) and custom tailoring services. Managing cloth inventory in a separate spreadsheet while booking stitching in a diary causes stock discrepancies and financial confusion.',
          'DARZZY includes a dedicated Retail & Fabric Inventory POS that tracks exact roll meters and gaz. When a 4-meter Boski suit is booked, the inventory automatically deducts 4 meters from that roll’s live stock count.'
        ]
      }
    ]
  },
  {
    id: '7',
    slug: 'thermal-slip-printing-setup-guide',
    category: 'Guides',
    title: 'Thermal Slip & Receipt Printing Guide for Tailors in Pakistan',
    subtitle: 'Hardware Setup for Bluetooth, USB, and Network ESC/POS Printers',
    excerpt: 'Complete configuration guide for setting up 80mm and 58mm thermal printers on Android, iOS, and Windows devices for instant customer slips and karigar cutting sheets.',
    publishedDate: '2026-03-26',
    readTime: '5 min read',
    author: 'Hardware Integration Team',
    tags: ['Thermal Printing', 'Invoicing', 'Hardware Setup', 'ESC/POS', 'Receipt Printing'],
    keyTakeaways: [
      'Thermal receipt slips cost under Rs. 0.20 each and never require costly ink or ribbon replacement.',
      'Dual-slip printing produces a branded receipt for the customer and a measurement spec sheet for the cutter.',
      'Scannable QR codes allow customers to track their order status on their own smartphones.'
    ],
    content: [
      {
        heading: 'Selecting the Best Thermal Printer for Tailoring Ateliers',
        paragraphs: [
          'Standard 80mm (3-inch wide) desktop thermal printers (such as Xprinter XP-N160II or Sunmi POS terminals) are ideal for tailoring workshops because they can comfortably fit complete customer contact details, itemized pricing, advance deposits, and full body measurement matrices on a single slip.'
        ]
      }
    ]
  },
  {
    id: '8',
    slug: 'eid-rush-order-management-strategy',
    category: 'Tips',
    title: 'Eid Rush Season Strategy: How to Stitch & Deliver 1,000+ Suits on Time',
    subtitle: 'Capacity Planning, Advance Deadlines, and Zero-Late Delivery Formulations',
    excerpt: 'Proven workshop management strategies to prevent late delivery crises on Chand Raat, streamline batch cutting, and maximize peak seasonal profit margins.',
    publishedDate: '2026-03-30',
    readTime: '7 min read',
    author: 'Senior Sartorial Business Consultant',
    tags: ['Eid Season', 'Peak Production', 'Rush Orders', 'Business Growth', 'Tailor Strategy'],
    keyTakeaways: [
      'Calculate exact daily shop stitching capacity and enforce hard order cutoff dates.',
      'Collect at least 50% advance deposits to ensure suits are collected immediately before Eid.',
      'Batch process similar fabrics (white Boski, dark cottons) to accelerate cutting and thread matching.'
    ],
    content: [
      {
        heading: '1. Production Capacity vs Booking Caps',
        paragraphs: [
          'The primary cause of Chand Raat delivery crises is accepting orders beyond workshop capacity. Calculate your team’s maximum daily throughput (e.g. 6 karigars x 5 suits = 30 suits per day). If there are 20 working days before Eid, your absolute capacity is 600 suits.',
          'With DARZZY, the dashboard visualizes your booked orders against calendar due dates, allowing you to stop taking bookings once capacity is reached.'
        ]
      }
    ]
  }
];

export const BlogPage: React.FC<{ onLoginClick: () => void }> = ({ onLoginClick }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activePost, setActivePost] = useState<BlogPost | null>(null);

  const categories = [
    'All', 'Getting Started', 'Reviews', 'Tips', 'Guides', 'Business', 'Features', 'Comparison', 'Use Cases'
  ];

  const filteredPosts = BLOG_POSTS.filter(post => {
    const matchesCategory = selectedCategory === 'All' || post.category === selectedCategory;
    const matchesSearch = post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          post.subtitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          post.excerpt.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          post.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const featuredPost = BLOG_POSTS[0];

  return (
    <div className="min-h-screen bg-[#F8F7F2] text-[#172033] py-6 sm:py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        
        {/* HERO BANNER */}
        <div className="rounded-3xl bg-gradient-to-br from-[#073B28] via-[#075B3A] to-[#0A6B44] text-white p-6 sm:p-10 shadow-xl relative overflow-hidden">
          <div className="absolute -right-10 -bottom-10 w-72 h-72 bg-white/5 rounded-full blur-2xl pointer-events-none" />
          
          <div className="max-w-3xl space-y-4 relative z-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-emerald-200 text-xs font-bold">
              <BookOpen className="w-3.5 h-3.5" />
              <span>DARZZY SARTORIAL RESEARCH &amp; BUSINESS INTELLIGENCE</span>
            </div>

            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-white leading-tight">
              Bespoke Tailoring &amp; Workshop Management Insights
            </h1>

            <p className="text-sm sm:text-base text-emerald-100/90 leading-relaxed max-w-2xl">
              In-depth research, cutting room technical specifications, karigar wage accounting frameworks, and business growth strategies for modern master tailors.
            </p>

            {/* Search Input */}
            <div className="pt-2 max-w-xl">
              <div className="relative">
                <Search className="w-5 h-5 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search articles (e.g. measurements, thermal printer, karigar, digital shop)..."
                  className="w-full pl-12 pr-4 py-3.5 bg-white text-slate-900 placeholder-slate-400 rounded-2xl text-sm font-semibold shadow-lg focus:outline-hidden focus:ring-2 focus:ring-amber-300"
                />
              </div>
            </div>
          </div>
        </div>

        {/* CATEGORIES PILLS BAR */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {categories.map(cat => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#075B3A] text-white shadow-md'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* FEATURED BLOG CARD */}
        {selectedCategory === 'All' && !searchQuery && featuredPost && (
          <div 
            onClick={() => setActivePost(featuredPost)}
            className="p-6 sm:p-8 rounded-3xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition cursor-pointer grid lg:grid-cols-12 gap-6 items-center"
          >
            <div className="lg:col-span-8 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-[#075B3A]">
                <span className="px-3 py-1 rounded-full bg-[#EAF5EF] border border-[#A7E2BE]">★ Featured Research Guide</span>
                <span className="text-slate-400">•</span>
                <span className="text-slate-500">{featuredPost.readTime}</span>
              </div>
              <h2 className="text-xl sm:text-2xl lg:text-3xl font-extrabold text-slate-900 leading-snug hover:text-[#075B3A] transition">
                {featuredPost.title}
              </h2>
              <p className="text-sm font-semibold text-slate-600">{featuredPost.subtitle}</p>
              <p className="text-xs sm:text-sm text-slate-600 line-clamp-2 leading-relaxed">{featuredPost.excerpt}</p>
              <div className="flex items-center gap-2 text-xs font-bold text-[#075B3A] pt-1">
                <span>Read Full Comprehensive Guide</span>
                <ArrowRight className="w-4 h-4" />
              </div>
            </div>
            <div className="lg:col-span-4 bg-gradient-to-br from-[#EAF5EF] to-emerald-100/60 rounded-2xl p-6 border border-[#A7E2BE] flex flex-col justify-center items-center text-center space-y-2">
              <Scissors className="w-12 h-12 text-[#075B3A]" />
              <p className="text-xs font-bold text-slate-800">From Manual Registers to Tailoring OS</p>
              <p className="text-[11px] text-slate-600">Zero data loss with automated cloud sync</p>
            </div>
          </div>
        )}

        {/* POSTS GRID */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPosts.map(post => (
            <div
              key={post.id}
              onClick={() => setActivePost(post)}
              className="bg-white rounded-3xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs hover:shadow-md hover:border-[#075B3A]/40 transition flex flex-col justify-between cursor-pointer space-y-4"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold">
                    {post.category}
                  </span>
                  <span className="text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" /> {post.readTime}
                  </span>
                </div>

                <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug hover:text-[#075B3A] transition">
                  {post.title}
                </h3>

                <p className="text-xs font-semibold text-slate-600 line-clamp-1">
                  {post.subtitle}
                </p>

                <p className="text-xs text-slate-600 line-clamp-3 leading-relaxed">
                  {post.excerpt}
                </p>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                <span className="text-slate-400 font-medium">{post.publishedDate}</span>
                <span className="font-bold text-[#075B3A] flex items-center gap-1 hover:underline">
                  Read Article <ArrowRight className="w-3.5 h-3.5" />
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* FULL ARTICLE READER MODAL */}
        {activePost && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto animate-in fade-in duration-150">
            <div className="bg-white rounded-3xl w-full max-w-3xl shadow-2xl border border-slate-200 overflow-hidden my-auto max-h-[calc(100vh-2rem)] flex flex-col">
              
              {/* Modal Header */}
              <div className="px-6 py-5 bg-gradient-to-r from-[#073B28] to-[#075B3A] text-white flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2 text-xs font-bold text-emerald-200">
                  <BookOpen className="w-4 h-4" />
                  <span>{activePost.category}</span>
                  <span>•</span>
                  <span>{activePost.readTime}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActivePost(null)}
                  className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Article Content */}
              <div className="p-6 sm:p-8 overflow-y-auto space-y-6 text-slate-800">
                <div className="space-y-2 border-b border-slate-100 pb-5">
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-[#172033] leading-tight">
                    {activePost.title}
                  </h2>
                  <p className="text-sm font-bold text-slate-600">{activePost.subtitle}</p>
                  <div className="flex items-center gap-4 text-xs text-slate-500 pt-1">
                    <span>By {activePost.author}</span>
                    <span>•</span>
                    <span>Published: {activePost.publishedDate}</span>
                  </div>
                </div>

                {/* Key Takeaways Box */}
                {activePost.keyTakeaways && activePost.keyTakeaways.length > 0 && (
                  <div className="p-4 sm:p-5 rounded-2xl bg-[#F1F8F4] border border-[#A7E2BE] space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#075B3A] flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4" /> Strategic Takeaways &amp; Executive Summary
                    </h4>
                    <ul className="space-y-1.5 text-xs sm:text-sm text-slate-700">
                      {activePost.keyTakeaways.map((point, pi) => (
                        <li key={pi} className="flex items-start gap-2">
                          <CheckCircle2 className="w-4 h-4 text-[#075B3A] shrink-0 mt-0.5" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Article Paragraphs */}
                <div className="space-y-6 text-sm sm:text-base leading-relaxed text-slate-700">
                  {activePost.content.map((sec, si) => (
                    <div key={si} className="space-y-3">
                      <h3 className="text-lg font-bold text-slate-900">{sec.heading}</h3>
                      {sec.paragraphs.map((p, pi) => (
                        <p key={pi} className="text-xs sm:text-sm text-slate-600 leading-relaxed">{p}</p>
                      ))}
                      {sec.bulletPoints && (
                        <ul className="space-y-2 pl-4 pt-1">
                          {sec.bulletPoints.map((bp, bpi) => (
                            <li key={bpi} className="text-xs sm:text-sm text-slate-700 list-disc">
                              {bp}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>

                {/* Tags */}
                <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-slate-100">
                  <Tag className="w-3.5 h-3.5 text-slate-400" />
                  {activePost.tags.map(tag => (
                    <span key={tag} className="text-xs font-semibold bg-slate-100 text-slate-600 px-2.5 py-1 rounded-lg">
                      #{tag}
                    </span>
                  ))}
                </div>

                {/* Bottom CTA */}
                <div className="p-5 rounded-2xl bg-gradient-to-r from-[#075B3A] to-[#0A6B44] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h4 className="text-sm font-bold">Experience the DARZZY Advantage</h4>
                    <p className="text-xs text-emerald-100 mt-0.5">Start your 14-day free trial with zero setup fees.</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActivePost(null);
                      onLoginClick();
                    }}
                    className="px-6 py-2.5 rounded-xl bg-white text-[#075B3A] hover:bg-emerald-50 text-xs font-bold transition shadow-sm cursor-pointer shrink-0"
                  >
                    Login to DARZZY
                  </button>
                </div>

              </div>

            </div>
          </div>
        )}

      </div>
    </div>
  );
};
