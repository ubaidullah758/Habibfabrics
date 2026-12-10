export type PrintSlipFormat = 'thermal' | 'a5';
export type PrintSlipLanguage = 'urdu' | 'english' | 'bilingual';

const PRINT_FORMAT_KEY = 'habib_slip_format_v2';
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
    id: 'a5',
    title: 'A5 Page (Half A4)',
    subtitle: 'Tailor Parchi Size',
    description: 'Compact half-A4 sheet with large, bold, high-contrast Urdu and measurement text.',
    idealFor: 'A5 Tailor Slips & Half-A4 Printers (148mm × 210mm)',
  },
  {
    id: 'thermal',
    title: 'Thermal POS (80mm)',
    subtitle: 'Compact Receipt Roll',
    description: 'Fast compact slips for thermal receipt printers and counter billing.',
    idealFor: '80mm POS Thermal Printers (Epson, Xprinter, Sunmi)',
  },
];

export function loadPrintFormat(): PrintSlipFormat {
  try {
    const saved = localStorage.getItem(PRINT_FORMAT_KEY);
    if (saved === 'thermal' || saved === 'a5') {
      return saved;
    }
  } catch {
    // ignore
  }
  return 'a5'; // Default to A5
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
