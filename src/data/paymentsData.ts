import { PaymentRecord } from '../types';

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

const STORAGE_KEY = 'darzzy_tailoring_payments';

export const loadStoredPayments = (): PaymentRecord[] => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch (e) {
    console.error('Error loading stored payments:', e);
  }
  return INITIAL_PAYMENTS;
};

export const saveStoredPayments = (payments: PaymentRecord[]): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(payments));
  } catch (e) {
    console.error('Error saving stored payments:', e);
  }
};
