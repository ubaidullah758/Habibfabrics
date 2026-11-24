import { Customer } from '../types';

export const INITIAL_CUSTOMERS: Customer[] = [
  {
    id: 'cust-101',
    name: 'Ubaid Ullah',
    mobile: '+92 308 4875991',
    email: 'ubaid.ullah@example.com',
    gender: 'Male',
    address: 'Blue Area, Sector F-7',
    city: 'Islamabad',
    tag: 'VIP',
    orderCount: 8,
    lastVisitDate: 'Sep 9, 2024',
    createdAt: '2024-01-10',
    notes: [
      {
        id: 'note-1',
        text: 'Owner preference: Ban collar, round daman, slim fit waistcoats and formal shalwar kameez.',
        createdAt: '2024-09-08T10:30:00Z',
      },
    ],
    measurements: [
      {
        id: 'meas-101',
        garmentType: 'Shalwar Kameez',
        unit: 'Inches',
        updatedAt: '2024-09-08T14:30:00Z',
        updatedBy: 'Master Tailor Aslam',
        notes: 'Ban collar, round daman, 3 pockets.',
        values: {
          kameezLength: '41.5',
          chest: '42.0',
          waist: '38.5',
          hip: '43.0',
          shoulder: '18.5',
          sleeveLength: '24.5',
          armhole: '9.75',
          cuff: '9.0',
          neck: '16.0',
          daman: '24.5',
          shalwarLength: '39.5',
          shalwarWaist: '23.0',
          shalwarHip: '27.0',
          knee: '14.5',
          bottom: '8.5',
          belt: '21.0',
        },
      },
    ],
    measurementHistory: [],
  },
  {
    id: 'cust-102',
    name: 'Ali Khan',
    mobile: '+92 300 1234567',
    email: 'ali.khan@example.com',
    gender: 'Male',
    address: 'F-10 Markaz, Street 18',
    city: 'Islamabad',
    tag: 'Regular',
    orderCount: 3,
    lastVisitDate: 'Sep 8, 2024',
    createdAt: '2024-05-12',
    notes: [
      {
        id: 'note-2',
        text: 'Standard shalwar kameez. Single front pocket with button cuffs.',
        createdAt: '2024-09-05T11:00:00Z',
      },
    ],
    measurements: [
      {
        id: 'meas-102',
        garmentType: 'Shalwar Kameez',
        unit: 'Inches',
        updatedAt: '2024-09-05T11:30:00Z',
        updatedBy: 'Master Tailor Aslam',
        notes: 'Shirt collar, straight daman, button cuffs.',
        values: {
          kameezLength: '39.5',
          chest: '38.0',
          waist: '34.0',
          hip: '39.0',
          shoulder: '17.0',
          sleeveLength: '23.5',
          armhole: '9.0',
          cuff: '8.5',
          neck: '15.0',
          daman: '23.0',
          shalwarLength: '38.0',
          shalwarWaist: '21.0',
          shalwarHip: '25.0',
          knee: '13.5',
          bottom: '8.0',
          belt: '19.5',
        },
      },
    ],
    measurementHistory: [],
  },
  {
    id: 'cust-103',
    name: 'Hassan Raza',
    mobile: '+92 321 7654321',
    email: 'hassan.raza@example.com',
    gender: 'Male',
    address: 'Sector F-6/2, Embassy Road',
    city: 'Islamabad',
    tag: 'VIP',
    orderCount: 5,
    lastVisitDate: 'Sep 6, 2024',
    createdAt: '2024-03-14',
    notes: [
      {
        id: 'note-3',
        text: '3-Piece bespoke wedding suit in progress. Fitting scheduled for Sep 9 at 11:00 AM.',
        createdAt: '2024-09-06T09:20:00Z',
      },
    ],
    measurements: [],
    measurementHistory: [],
  },
  {
    id: 'cust-104',
    name: 'Asad Mahmood',
    mobile: '+92 333 9876543',
    email: 'asad.mahmood@example.com',
    gender: 'Male',
    address: 'DHA Phase 2, Sector B',
    city: 'Islamabad',
    tag: 'Regular',
    orderCount: 2,
    lastVisitDate: 'Sep 5, 2024',
    createdAt: '2024-04-20',
    notes: [
      {
        id: 'note-4',
        text: 'Kurta order completed and delivered.',
        createdAt: '2024-09-05T16:45:00Z',
      },
    ],
    measurements: [],
    measurementHistory: [],
  },
];

const STORAGE_KEY = 'tailor_customer_management_data_v3';

export function loadStoredCustomers(): Customer[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed.map((cust) => {
          const initMatch = INITIAL_CUSTOMERS.find((i) => i.id === cust.id);
          return {
            ...cust,
            city: cust.city?.toLowerCase() === 'lahore' ? 'Islamabad' : (cust.city || 'Islamabad'),
            measurements: cust.measurements || (initMatch?.measurements ? [...initMatch.measurements] : []),
            measurementHistory: cust.measurementHistory || (initMatch?.measurementHistory ? [...initMatch.measurementHistory] : []),
          };
        });
      }
    }
  } catch {
    // fallback to initial
  }
  return INITIAL_CUSTOMERS;
}

export function saveStoredCustomers(customers: Customer[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(customers));
  } catch (err) {
    console.error('Failed to save customers to localStorage', err);
  }
}

/**
 * Normalizes mobile number strings for reliable duplicate detection.
 * Removes spaces, dashes, parentheses, dots.
 */
export function normalizeMobile(phone: string): string {
  return phone.replace(/[\s\-\(\)\.\+]/g, '').toLowerCase();
}
