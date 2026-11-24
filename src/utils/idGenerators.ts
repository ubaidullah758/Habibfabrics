import { Customer, TailoringOrder } from '../types';

/**
 * Format numerical index into Customer Code: C-001, C-002, ..., C-100
 */
export function formatCustomerCode(num: number | string | undefined | null, fallbackIndex?: number): string {
  if (num === null || num === undefined || num === '') {
    if (fallbackIndex !== undefined && fallbackIndex >= 0) {
      return `C-${String(fallbackIndex + 1).padStart(3, '0')}`;
    }
    return 'C-001';
  }

  const str = String(num).trim();
  if (/^C-\d+$/i.test(str)) {
    const digits = str.replace(/\D/g, '');
    return `C-${digits.padStart(3, '0')}`;
  }

  const parsed = parseInt(str.replace(/\D/g, ''), 10);
  if (!isNaN(parsed) && parsed > 0 && parsed < 100000) {
    return `C-${String(parsed).padStart(3, '0')}`;
  }

  if (fallbackIndex !== undefined && fallbackIndex >= 0) {
    return `C-${String(fallbackIndex + 1).padStart(3, '0')}`;
  }

  return 'C-001';
}

/**
 * Calculate the next sequential Customer Code (C-001, C-002, ...)
 */
export function getNextCustomerCode(existingCustomers: Customer[] = []): { code: string; num: number } {
  let maxNum = 0;

  for (const c of existingCustomers) {
    if (typeof c.customerNumber === 'number' && c.customerNumber > 0) {
      if (c.customerNumber > maxNum) maxNum = c.customerNumber;
    }
    const cId = String(c.id || '').trim();
    if (/^C-\d+$/i.test(cId)) {
      const n = parseInt(cId.replace(/\D/g, ''), 10);
      if (!isNaN(n) && n > maxNum) maxNum = n;
    }
  }

  if (maxNum === 0) {
    maxNum = existingCustomers.length;
  }

  const nextNum = maxNum + 1;
  const code = `C-${String(nextNum).padStart(3, '0')}`;
  return { code, num: nextNum };
}

/**
 * Format numerical index into Order Code: HF-001, HF-002, ..., HF-100
 */
export function formatOrderCode(num: number | string | undefined | null, fallbackIndex?: number): string {
  if (num === null || num === undefined || num === '') {
    if (fallbackIndex !== undefined && fallbackIndex >= 0) {
      return `HF-${String(fallbackIndex + 1).padStart(3, '0')}`;
    }
    return 'HF-001';
  }

  const str = String(num).trim();
  if (/^(HF|DZ)-\d+$/i.test(str)) {
    const digits = str.replace(/\D/g, '');
    return `HF-${digits.padStart(3, '0')}`;
  }

  const parsed = parseInt(str.replace(/\D/g, ''), 10);
  if (!isNaN(parsed) && parsed > 0 && parsed < 100000) {
    return `HF-${String(parsed).padStart(3, '0')}`;
  }

  if (fallbackIndex !== undefined && fallbackIndex >= 0) {
    return `HF-${String(fallbackIndex + 1).padStart(3, '0')}`;
  }

  return 'HF-001';
}

/**
 * Calculate the next sequential Order Code (HF-001, HF-002, ...)
 */
export function getNextOrderCode(existingOrders: TailoringOrder[] = []): { code: string; num: number } {
  let maxNum = 0;

  for (const o of existingOrders) {
    if (typeof o.orderNumber === 'number' && o.orderNumber > 0) {
      if (o.orderNumber > maxNum) maxNum = o.orderNumber;
    }
    const oId = String(o.id || '').trim();
    if (/^(HF|DZ)-\d+$/i.test(oId)) {
      const n = parseInt(oId.replace(/\D/g, ''), 10);
      if (!isNaN(n) && n > maxNum) maxNum = n;
    }
  }

  if (maxNum === 0) {
    maxNum = existingOrders.length;
  }

  const nextNum = maxNum + 1;
  const code = `HF-${String(nextNum).padStart(3, '0')}`;
  return { code, num: nextNum };
}
