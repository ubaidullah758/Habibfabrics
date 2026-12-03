type TrFn = (en: string, ur: string, roman?: string) => string;

export function translateOrderStatus(status: string | undefined, tr: TrFn): string {
  switch (status) {
    case 'Pending':
      return tr('Pending', 'زیر التواء', 'Pending');
    case 'Cutting':
      return tr('Cutting', 'کٹنگ', 'Cutting');
    case 'In Progress':
      return tr('In Progress', 'سلائی جاری', 'Silai Jari');
    case 'Ready':
      return tr('Ready', 'تیار ہے', 'Tayyar');
    case 'Completed':
      return tr('Completed', 'مکمل شدہ', 'Mukammal');
    default:
      return status || '';
  }
}

export function translateOrderPriority(priority: string | undefined, tr: TrFn): string {
  const lower = (priority || '').toLowerCase();
  if (lower.includes('rush') || lower.includes('urgent')) {
    return tr('Rush / Urgent', 'ارجنٹ (فوری)', 'Urgent / Fauri');
  }
  if (!priority || lower === 'normal' || lower === 'standard') {
    return tr('Standard', 'عام', 'Aam (Standard)');
  }
  return priority;
}

export function translatePaymentMethod(method: string | undefined, tr: TrFn): string {
  switch (method) {
    case 'Cash':
      return tr('Cash', 'نقد (کیش)', 'Cash (Naqad)');
    case 'EasyPaisa':
      return tr('EasyPaisa', 'ایزی پیسہ', 'EasyPaisa');
    case 'JazzCash':
      return tr('JazzCash', 'جاز کیش', 'JazzCash');
    case 'Bank Transfer':
      return tr('Bank Transfer', 'بینک ٹرانسفر', 'Bank Transfer');
    case 'Cheque':
      return tr('Cheque', 'چیک', 'Cheque');
    default:
      return method || '';
  }
}

export function translateRelation(relation: string | undefined, tr: TrFn): string {
  const lower = (relation || '').trim().toLowerCase();
  switch (lower) {
    case 'self':
      return tr('Self', 'خود', 'Khud');
    case 'son':
      return tr('Son', 'بیٹا', 'Beta');
    case 'brother':
      return tr('Brother', 'بھائی', 'Bhai');
    case 'father':
      return tr('Father', 'والد', 'Walid');
    case 'nephew':
      return tr('Nephew', 'بھتیجا', 'Bhatija');
    case 'uncle':
      return tr('Uncle', 'چچا / ماموں', 'Chacha / Mamoon');
    case 'friend':
      return tr('Friend', 'دوست', 'Dost');
    case 'family':
      return tr('Family', 'فیملی', 'Family');
    case 'other':
    case 'other / relative':
      return tr('Other', 'دیگر', 'Deegar');
    default:
      return relation || tr('Family', 'فیملی', 'Family');
  }
}

const GARMENT_NAME_MAP: { match: (s: string) => boolean; en: string; ur: string; roman: string }[] = [
  {
    match: (l) => l.includes('with lining') || l.includes('مع استر'),
    en: 'Shalwar Kameez (With Lining)',
    ur: 'شلوار قمیض (مع استر)',
    roman: 'Shalwar Kameez (Astar Wala)',
  },
  {
    match: (l) => l.includes('shalwar') || l.includes('kameez') || l.includes('شلوار') || l.includes('قمیض'),
    en: 'Shalwar Kameez',
    ur: 'شلوار قمیض',
    roman: 'Shalwar Kameez',
  },
  {
    match: (l) => l.includes('kurta') || l.includes('pajama') || l.includes('کُرتا') || l.includes('کرتا') || l.includes('پاجامہ'),
    en: 'Kurta Pajama',
    ur: 'کُرتا پاجامہ',
    roman: 'Kurta Pajama',
  },
  {
    match: (l) => l.includes('waistcoat') || l.includes('vaste') || l.includes('واسکٹ') || l.includes('ویسٹ'),
    en: 'Waistcoat',
    ur: 'واسکٹ',
    roman: 'Waistcoat',
  },
  {
    match: (l) => l.includes('sherwani') && l.includes('prince'),
    en: 'Sherwani / Prince Coat',
    ur: 'شیروانی / پرنس کوٹ',
    roman: 'Sherwani / Prince Coat',
  },
  {
    match: (l) => l.includes('sherwani') || l.includes('شیروانی'),
    en: 'Sherwani',
    ur: 'شیروانی',
    roman: 'Sherwani',
  },
  {
    match: (l) => l.includes('prince') || l.includes('پرنس'),
    en: 'Prince Coat',
    ur: 'پرنس کوٹ',
    roman: 'Prince Coat',
  },
  {
    match: (l) => l.includes('coat') || l.includes('suit') || l.includes('کوٹ'),
    en: 'Suit / Coat',
    ur: 'کوٹ سوٹ',
    roman: 'Coat Suit',
  },
  {
    match: (l) => l.includes('pant') || l.includes('trouser') || l.includes('پینٹ') || l.includes('ٹراؤزر'),
    en: 'Trouser / Pant',
    ur: 'پینٹ / ٹراؤزر',
    roman: 'Pant / Trouser',
  },
  {
    match: (l) => l.includes('shirt') || l.includes('شرٹ'),
    en: 'Formal Shirt',
    ur: 'فارمل شرٹ',
    roman: 'Formal Shirt',
  },
  {
    match: (l) => l.includes('alter') || l.includes('fitting') || l.includes('آلٹریشن') || l.includes('فٹنگ'),
    en: 'Alteration / Fitting',
    ur: 'آلٹریشن / فٹنگ',
    roman: 'Alteration / Fitting',
  },
];

export function translateSingleGarment(raw: string, tr: TrFn): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return '';
  const suffixMatch = trimmed.match(/^(.*?)(\s*\([^)]+\))?(\s*x\d+)?$/i);
  const base = (suffixMatch?.[1] || trimmed).trim();
  const relSuffix = suffixMatch?.[2] || '';
  const qtySuffix = suffixMatch?.[3] || '';
  const lower = base.toLowerCase();
  const found = GARMENT_NAME_MAP.find((g) => g.match(lower));
  if (!found) return trimmed;
  return `${tr(found.en, found.ur, found.roman)}${relSuffix}${qtySuffix}`;
}

export function translateGarmentList(garmentStr: string | undefined, tr: TrFn): string {
  if (!garmentStr) return '';
  return garmentStr
    .split(',')
    .map((part) => translateSingleGarment(part, tr))
    .filter(Boolean)
    .join('، ');
}
