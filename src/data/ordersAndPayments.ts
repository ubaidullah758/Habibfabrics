import { TailoringOrder, PaymentRecord } from '../types';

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
    priority: 'Normal',
    notes: 'Ban collar with button cuffs, double stitching on daman.',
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
    priority: 'Express',
    notes: 'Bespoke fit with antique metallic brass buttons and silk inner lining.',
  },
  {
    id: '#1021',
    customerName: 'Hassan Raza',
    mobile: '+92 321 7654321',
    garment: 'Suit (3-Piece)',
    fabric: 'Italian Super 120s Charcoal Wool',
    status: 'Pending',
    date: 'Sep 6, 2024',
    dueDate: 'Sep 16, 2024',
    totalAmount: 18000,
    paidAmount: 8000,
    priority: 'Urgent',
    notes: 'Peak lapel, double vent, working cuff buttonholes.',
  },
  {
    id: '#1020',
    customerName: 'Asad Mahmood',
    mobile: '+92 333 9876543',
    garment: 'Casual Kurta',
    fabric: 'Egyptian Cotton (Navy Blue)',
    status: 'Completed',
    date: 'Sep 3, 2024',
    dueDate: 'Sep 7, 2024',
    totalAmount: 3200,
    paidAmount: 3200,
    priority: 'Normal',
    notes: 'Straight fit with side pocket and kurta collar.',
  },
];

export const INITIAL_PAYMENTS: PaymentRecord[] = [
  {
    id: 'PAY-1049',
    orderId: '#1022',
    customerName: 'Ubaid Ullah',
    mobile: '+92 308 4875991',
    date: 'Sep 8, 2024 - 06:00 PM',
    amount: 5000,
    method: 'Cash',
    status: 'Settled',
    note: 'Final settlement for Raw Silk Waistcoat',
  },
  {
    id: 'PAY-1048',
    orderId: '#1023',
    customerName: 'Ali Khan',
    mobile: '+92 300 1234567',
    date: 'Sep 8, 2024 - 02:30 PM',
    amount: 2000,
    method: 'EasyPaisa',
    status: 'Partial Advance',
    note: 'Advance for Boski Shalwar Kameez',
  },
  {
    id: 'PAY-1047',
    orderId: '#1021',
    customerName: 'Hassan Raza',
    mobile: '+92 321 7654321',
    date: 'Sep 6, 2024 - 11:15 AM',
    amount: 8000,
    method: 'Bank Transfer',
    status: 'Advance Deposit',
    note: 'Deposit for 3-Piece Italian Wool Suit',
  },
  {
    id: 'PAY-1046',
    orderId: '#1020',
    customerName: 'Asad Mahmood',
    mobile: '+92 333 9876543',
    date: 'Sep 5, 2024 - 05:40 PM',
    amount: 3200,
    method: 'Cash',
    status: 'Settled',
    note: 'Paid upon delivery of Lawn Kurta',
  },
];

const ORDERS_KEY = 'darzzy_orders_v2';
const PAYMENTS_KEY = 'darzzy_payments_v2';

export const loadStoredOrders = (): TailoringOrder[] => {
  try {
    const saved = localStorage.getItem(ORDERS_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.error('Error loading orders', e);
  }
  return INITIAL_ORDERS;
};

export const saveStoredOrders = (orders: TailoringOrder[]): void => {
  try {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  } catch (e) {
    console.error('Error saving orders', e);
  }
};

export const loadStoredPayments = (): PaymentRecord[] => {
  try {
    const saved = localStorage.getItem(PAYMENTS_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch (e) {
    console.error('Error loading payments', e);
  }
  return INITIAL_PAYMENTS;
};

export const saveStoredPayments = (payments: PaymentRecord[]): void => {
  try {
    localStorage.setItem(PAYMENTS_KEY, JSON.stringify(payments));
  } catch (e) {
    console.error('Error saving payments', e);
  }
};
