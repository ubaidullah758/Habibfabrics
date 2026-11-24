import { TailoringOrder } from '../types';

export const INITIAL_ORDERS: TailoringOrder[] = [
  {
    id: '#1023',
    customerName: 'Ali Khan',
    mobile: '+92 300 1234567',
    garment: 'Shalwar Kameez',
    fabric: 'Boski Silk (Cream)',
    status: 'Pending',
    date: 'Sep 9, 2024',
    dueDate: 'Sep 14, 2024',
    totalAmount: 4500,
    paidAmount: 2000,
    badgeColor: 'bg-amber-50 text-amber-900 border-amber-300',
    notes: 'Soft collar, double stitch on cuff, side pocket watch loop.',
    priority: 'Normal',
  },
  {
    id: '#1022',
    customerName: 'Ubaid Ullah',
    mobile: '+92 308 4875991',
    garment: 'Waistcoat',
    fabric: 'Raw Silk Jacquard (Black)',
    status: 'Completed',
    date: 'Sep 8, 2024',
    dueDate: 'Sep 11, 2024',
    totalAmount: 5000,
    paidAmount: 5000,
    badgeColor: 'bg-emerald-50 text-emerald-900 border-emerald-300',
    notes: 'Mandarin collar with subtle brass button set.',
    priority: 'Urgent',
  },
  {
    id: '#1021',
    customerName: 'Hassan Raza',
    mobile: '+92 321 7654321',
    garment: 'Suit / Coat',
    fabric: 'Italian Merino Wool (Navy)',
    status: 'Pending',
    date: 'Sep 6, 2024',
    dueDate: 'Sep 18, 2024',
    totalAmount: 18000,
    paidAmount: 8000,
    badgeColor: 'bg-amber-50 text-amber-900 border-amber-300',
    notes: 'Double vent back, horn buttons, peak lapel.',
    priority: 'Express',
  },
  {
    id: '#1020',
    customerName: 'Asad Mahmood',
    mobile: '+92 333 9876543',
    garment: 'Kurta Pajama',
    fabric: 'Lawn Egyptian Cotton (White)',
    status: 'Completed',
    date: 'Sep 5, 2024',
    dueDate: 'Sep 9, 2024',
    totalAmount: 3200,
    paidAmount: 3200,
    badgeColor: 'bg-emerald-50 text-emerald-900 border-emerald-300',
    notes: 'Standard cut, kurta pajama with side pocket.',
    priority: 'Normal',
  },
  {
    id: '#1019',
    customerName: 'Bilal Ahmed',
    mobile: '+92 301 5554321',
    garment: 'Sherwani',
    fabric: 'Embroidered Velvet (Maroon)',
    status: 'Pending',
    date: 'Sep 3, 2024',
    dueDate: 'Sep 20, 2024',
    totalAmount: 22000,
    paidAmount: 10000,
    badgeColor: 'bg-amber-50 text-amber-900 border-amber-300',
    notes: 'Groom wedding sherwani with matching inner kurta.',
    priority: 'Urgent',
  },
];

const STORAGE_KEY = 'darzzy_tailoring_orders';

export const loadStoredOrders = (): TailoringOrder[] => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Error loading stored orders:', e);
  }
  return INITIAL_ORDERS;
};

export const saveStoredOrders = (orders: TailoringOrder[]): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(orders));
  } catch (e) {
    console.error('Error saving stored orders:', e);
  }
};
