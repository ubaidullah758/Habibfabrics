import { PublicTailor } from '../types';

export const INITIAL_TAILORS: PublicTailor[] = [
  {
    id: 'tailor-islamabad-1',
    shopName: 'Ahmed Bespoke Tailors',
    ownerName: 'Master Ahmed Hussain',
    logoUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
    coverUrl: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=1000&q=80',
    address: 'Shop # 18, Ground Floor, Capital Trade Center, F-10 Markaz',
    city: 'Islamabad',
    area: 'F-10 Markaz',
    lat: 33.6934,
    lng: 73.0118,
    mobile: '0300 5112233',
    whatsapp: '923005112233',
    openingHours: '10:30 AM - 10:00 PM (Mon - Sat)',
    isOpenNow: true,
    services: [
      "Men's Suits",
      'Shalwar Kameez',
      'Waistcoat',
      'Kurta Pajama',
      'Alterations',
      'Wedding Sherwani'
    ],
    specialties: [
      'Italian Merino Wool Suiting',
      'Pashmina & Boski Cutting',
      'Hand-finished Buttonholes',
      '48-Hour Urgent Delivery'
    ],
    priceRange: 'Rs. 3,500 - Rs. 22,000',
    portfolio: [
      'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1593032465175-481ac7f401a0?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=600&q=80',
    ],
    description: 'Serving Islamabad since 1998 with premier bespoke menswear, bespoke safari suits, and traditional royal kurtas. Crafted by master cut craftsmen with precision fit guarantee.',
    rating: 4.8,
    reviewCount: 94,
    isVerified: true,
    isFeatured: true,
    reviews: [
      {
        id: 'rev-1',
        authorName: 'Barrister Daniyal Khan',
        rating: 5,
        comment: 'Unbeatable fitting for corporate suits and Shalwar Kameez. Master Ahmed personally inspects the shoulder pads and drape before delivery.',
        date: '3 days ago',
        isVerifiedCustomer: true,
      },
      {
        id: 'rev-2',
        authorName: 'Shahzaib Malik',
        rating: 5,
        comment: 'Got my wedding waistcoat and kurta stitched here. The collar and cuff finishing is pure perfection. Highly recommended in F-10!',
        date: '1 week ago',
        isVerifiedCustomer: true,
      },
      {
        id: 'rev-3',
        authorName: 'Usman Ghani',
        rating: 4,
        comment: 'Great craftsmanship, polite staff. Delivered on the committed date.',
        date: '2 weeks ago',
        isVerifiedCustomer: true,
      }
    ]
  },
  {
    id: 'tailor-islamabad-2',
    shopName: 'DARZZY Complete Tailoring Solution',
    ownerName: 'Ubaid Ullah',
    logoUrl: '',
    coverUrl: 'https://images.unsplash.com/photo-1598554747436-c9293d6a588f?auto=format&fit=crop&w=1000&q=80',
    address: 'Shop # 14, Executive Plaza, Blue Area, F-7',
    city: 'Islamabad',
    area: 'Blue Area, F-7',
    lat: 33.7126,
    lng: 73.0645,
    mobile: '0313 4875992',
    whatsapp: '923134875992',
    openingHours: '10:00 AM - 10:00 PM (Mon - Sat)',
    isOpenNow: true,
    services: [
      'Shalwar Kameez',
      'Formal Suits',
      'Waistcoat',
      'Kurta Pajama',
      'Sherwani & Prince Coat',
      'Express Alterations'
    ],
    specialties: [
      'Master Bespoke Cutting',
      'Pure Boski Silk Specialist',
      'Italian Wool Suiting',
      'Designer Kurta & Waistcoat'
    ],
    priceRange: 'Rs. 3,500 - Rs. 18,000',
    portfolio: [
      'https://images.unsplash.com/photo-1598554747436-c9293d6a588f?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=600&q=80',
    ],
    description: 'Premier tailoring salon in Blue Area Islamabad. Equipped with DARZZY digital sizing system, ensuring zero human measurement errors, laser cutting precision, and cloud measurement records.',
    rating: 4.9,
    reviewCount: 52,
    isVerified: true,
    isFeatured: true,
    reviews: [
      {
        id: 'rev-d1',
        authorName: 'Senator Tariq Abbasi',
        rating: 5,
        comment: 'The digital record system is amazing. No need to retake measurements every time, suits fit with millimeter precision.',
        date: 'Yesterday',
        isVerifiedCustomer: true,
      },
      {
        id: 'rev-d2',
        authorName: 'Hamza Farooq',
        rating: 5,
        comment: 'Best Boski stitching in Islamabad. Collar curve and armhole ease is unmatched.',
        date: '5 days ago',
        isVerifiedCustomer: true,
      }
    ]
  },
  {
    id: 'tailor-islamabad-3',
    shopName: 'Royal Stitch Bespoke',
    ownerName: 'Master Riaz Khan',
    logoUrl: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=200&q=80',
    coverUrl: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1000&q=80',
    address: 'Mezzanine Floor, Beverly Center, Blue Area, F-6',
    city: 'Islamabad',
    area: 'Blue Area, F-6',
    lat: 33.7214,
    lng: 73.0760,
    mobile: '0333 5544889',
    whatsapp: '923335544889',
    openingHours: '11:00 AM - 09:30 PM (Mon - Sat)',
    isOpenNow: true,
    services: [
      "Men's Suits",
      'Tuxedos',
      'Sherwani',
      'Waistcoat',
      'Formal Trousers'
    ],
    specialties: [
      'Full Canvas Bespoke Suits',
      'Tuxedos & Wedding Sherwani',
      'Savile Row Cutting Standards'
    ],
    priceRange: 'Rs. 6,000 - Rs. 35,000',
    portfolio: [
      'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=600&q=80',
    ],
    description: 'Luxury menswear house in Beverly Center specializing in British hand-canvassed suiting, custom tuxedos, and handmade silk linings.',
    rating: 4.7,
    reviewCount: 68,
    isVerified: true,
    isFeatured: false,
    reviews: [
      {
        id: 'rev-r1',
        authorName: 'Naveed Akhtar',
        rating: 5,
        comment: 'Got my black tie tuxedo made. The satin lapel and balance are impeccable.',
        date: '2 weeks ago',
        isVerifiedCustomer: true,
      }
    ]
  },
  {
    id: 'tailor-islamabad-4',
    shopName: 'Al-Madina Ladies & Gents Tailors',
    ownerName: 'Khurram Shehzad',
    logoUrl: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=200&q=80',
    coverUrl: 'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&w=1000&q=80',
    address: 'Shop # 4, Karachi Company Market, G-9 Markaz',
    city: 'Islamabad',
    area: 'G-9 Markaz',
    lat: 33.6892,
    lng: 73.0287,
    mobile: '0312 9988776',
    whatsapp: '923129988776',
    openingHours: '10:00 AM - 11:00 PM (Every Day)',
    isOpenNow: true,
    services: [
      'Shalwar Kameez',
      'Ladies Suit',
      'Kids Wear',
      'Alterations',
      'Kurta Pajama'
    ],
    specialties: [
      'Ladies Lawn & Chiffon Suits',
      'Same-Day Urgent Alteration',
      'Reasonable Family Packages'
    ],
    priceRange: 'Rs. 1,800 - Rs. 5,500',
    portfolio: [
      'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1598554747436-c9293d6a588f?auto=format&fit=crop&w=600&q=80',
    ],
    description: 'Trusted family tailoring service in G-9 Markaz Karachi Company with over 15 years experience in both ladies designer suits and gents traditional dresses.',
    rating: 4.6,
    reviewCount: 112,
    isVerified: true,
    isFeatured: false,
    reviews: [
      {
        id: 'rev-m1',
        authorName: 'Sadia Imran',
        rating: 5,
        comment: 'Affordable, punctual, and very neat stitching on Maria.B and Sana Safinaz prints.',
        date: '4 days ago',
        isVerifiedCustomer: true,
      }
    ]
  },
  {
    id: 'tailor-rawalpindi-1',
    shopName: 'Khyber Master Tailors Saddar',
    ownerName: 'Ustad Gulzar Khan',
    logoUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
    coverUrl: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=1000&q=80',
    address: 'Near GPO, Bank Road, Saddar',
    city: 'Rawalpindi',
    area: 'Saddar, Bank Road',
    lat: 33.5972,
    lng: 73.0543,
    mobile: '0300 9554433',
    whatsapp: '923009554433',
    openingHours: '10:30 AM - 10:30 PM (Mon - Sat)',
    isOpenNow: true,
    services: [
      'Shalwar Kameez',
      'Waistcoat',
      'Prince Coat',
      'Alterations',
      'Sherwani'
    ],
    specialties: [
      'Peshawari Ghero Kurta',
      'Double Needle Stitching',
      'Pure Cotton Soft Collar'
    ],
    priceRange: 'Rs. 2,500 - Rs. 12,000',
    portfolio: [
      'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=600&q=80',
    ],
    description: 'Legendary tailoring establishment on Bank Road Saddar Rawalpindi known for military precision, traditional Peshawari stitching, and formal waistcoats.',
    rating: 4.8,
    reviewCount: 145,
    isVerified: true,
    isFeatured: true,
    reviews: [
      {
        id: 'rev-k1',
        authorName: 'Brigadier (R) Asim',
        rating: 5,
        comment: 'Been getting my suits stitched from Ustad Gulzar for 18 years. Consistency and craftsmanship is top grade.',
        date: '1 week ago',
        isVerifiedCustomer: true,
      }
    ]
  },
  {
    id: 'tailor-lahore-1',
    shopName: 'The Royal Cravat & Tailors',
    ownerName: 'Master Salman Sheikh',
    logoUrl: 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=200&q=80',
    coverUrl: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1000&q=80',
    address: 'Shop # 12, Mall 1, Main Boulevard, Gulberg III',
    city: 'Lahore',
    area: 'Gulberg III',
    lat: 31.5204,
    lng: 74.3587,
    mobile: '0321 4455667',
    whatsapp: '923214455667',
    openingHours: '11:00 AM - 10:00 PM (Mon - Sat)',
    isOpenNow: true,
    services: [
      "Men's Suits",
      'Sherwani',
      'Prince Coat',
      'Waistcoat',
      'Shalwar Kameez'
    ],
    specialties: [
      'Royal Wedding Sherwanis',
      'Bespoke Tuxedos',
      'Italian Cut Double Breasted Suits'
    ],
    priceRange: 'Rs. 7,000 - Rs. 45,000',
    portfolio: [
      'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=600&q=80',
      'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=600&q=80',
    ],
    description: 'High luxury tailoring studio in Gulberg Lahore catering to executives, celebrities, and grooms. Unrivalled imported cloth selection and European cut.',
    rating: 4.9,
    reviewCount: 88,
    isVerified: true,
    isFeatured: true,
    reviews: [
      {
        id: 'rev-l1',
        authorName: 'Omer Jehangir',
        rating: 5,
        comment: 'Worth every rupee. The canvas interlining and lapel roll on the coat is flawless.',
        date: '3 weeks ago',
        isVerifiedCustomer: true,
      }
    ]
  },
  {
    id: 'tailor-karachi-1',
    shopName: 'Clifton Bespoke Menswear',
    ownerName: 'Master Farhan Qureshi',
    logoUrl: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=200&q=80',
    coverUrl: 'https://images.unsplash.com/photo-1593032465175-481ac7f401a0?auto=format&fit=crop&w=1000&q=80',
    address: 'Block 4, Near Boat Basin, Clifton',
    city: 'Karachi',
    area: 'Clifton, Block 4',
    lat: 24.8198,
    lng: 67.0294,
    mobile: '0300 2233445',
    whatsapp: '923002233445',
    openingHours: '11:00 AM - 11:00 PM (Mon - Sat)',
    isOpenNow: true,
    services: [
      "Men's Suits",
      'Shalwar Kameez',
      'Kurta Pajama',
      'Linen Shirts',
      'Waistcoat'
    ],
    specialties: [
      'Tropical Pure Linen Summer Suits',
      'Wash & Wear Wrinkle-Free Cuts',
      'Fast Alterations'
    ],
    priceRange: 'Rs. 3,000 - Rs. 20,000',
    portfolio: [
      'https://images.unsplash.com/photo-1593032465175-481ac7f401a0?auto=format&fit=crop&w=600&q=80',
    ],
    description: 'Premier tailor in Clifton Karachi, specializing in breathable summer fabrics, contemporary kurtas, and boardroom corporate suits.',
    rating: 4.7,
    reviewCount: 76,
    isVerified: true,
    isFeatured: false,
    reviews: [
      {
        id: 'rev-c1',
        authorName: 'Adeel Siddiqui',
        rating: 5,
        comment: 'Great linen kurta and suit stitching. Perfect for Karachi weather.',
        date: '1 week ago',
        isVerifiedCustomer: true,
      }
    ]
  },
];

const STORAGE_KEY = 'darzzy_registered_tailors';

export const loadStoredTailors = (): PublicTailor[] => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Error loading stored tailors:', e);
  }
  return INITIAL_TAILORS;
};

export const saveStoredTailors = (tailors: PublicTailor[]): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tailors));
  } catch (e) {
    console.error('Error saving stored tailors:', e);
  }
};

/**
 * Calculates distance between two lat/lng coordinates in kilometers (Haversine formula)
 */
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const d = R * c;
  return Math.round(d * 10) / 10;
}
