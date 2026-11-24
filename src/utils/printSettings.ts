export type PrintSlipFormat = 'thermal' | 'a4';
export type PrintSlipLanguage = 'urdu' | 'english' | 'bilingual';

const PRINT_FORMAT_KEY = 'darzzy_invoice_format';
const PRINT_LANG_KEY = 'darzzy_invoice_language';

export interface PrintFormatOption {
  id: PrintSlipFormat;
  title: string;
  subtitle: string;
  description: string;
  idealFor: string;
}

export const PRINT_FORMAT_OPTIONS: PrintFormatOption[] = [
  {
    id: 'thermal',
    title: 'Thermal POS (80mm)',
    subtitle: 'Compact Receipt Roll',
    description: 'Fast compact slips for thermal receipt printers and counter billing.',
    idealFor: '80mm POS Thermal Printers (Epson, Xprinter, Sunmi)',
  },
  {
    id: 'a4',
    title: 'A4 Page (Standard)',
    subtitle: 'Full Page Voucher',
    description: 'Structured tables for order invoices and detailed measurement slips.',
    idealFor: 'Standard Desktop / Laser Printers (HP, Canon) & PDF export',
  },
];

export function loadPrintFormat(): PrintSlipFormat {
  try {
    const saved = localStorage.getItem(PRINT_FORMAT_KEY);
    if (saved === 'thermal' || saved === 'a4') {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'a4'; // Default to A4
}

export function savePrintFormat(format: PrintSlipFormat) {
  try {
    localStorage.setItem(PRINT_FORMAT_KEY, format);
  } catch {
    // ignore
  }
}

export function loadPrintLanguage(): PrintSlipLanguage {
  try {
    const saved = localStorage.getItem(PRINT_LANG_KEY);
    if (saved === 'urdu' || saved === 'english' || saved === 'bilingual') {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'urdu'; // Default to Urdu
}

export function savePrintLanguage(lang: PrintSlipLanguage) {
  try {
    localStorage.setItem(PRINT_LANG_KEY, lang);
  } catch {
    // ignore
  }
}
