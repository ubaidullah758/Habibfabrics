// Lightweight offline bidirectional transliteration helper for Pakistani customer names on print slips.

const EN_TO_UR_WORDS: Record<string, string> = {
  muhammad: 'محمد',
  mohammad: 'محمد',
  mohammed: 'محمد',
  md: 'محمد',
  m: 'محمد',
  ahmed: 'احمد',
  ahmad: 'احمد',
  ali: 'علی',
  hassan: 'حسن',
  hasan: 'حسن',
  hussain: 'حسین',
  husain: 'حسین',
  usman: 'عثمان',
  othman: 'عثمان',
  umar: 'عمر',
  omar: 'عمر',
  ubaid: 'عبید',
  obaid: 'عبید',
  abdullah: 'عبداللہ',
  abdul: 'عبد',
  abdur: 'عبد',
  rahman: 'رحمان',
  rehman: 'رحمان',
  ullah: 'اللہ',
  hamza: 'حمزہ',
  bilal: 'بلال',
  faisal: 'فیصل',
  salman: 'سلمان',
  tariq: 'طارق',
  imran: 'عمران',
  irfan: 'عرفان',
  zeeshan: 'ذیشان',
  waseem: 'وسیم',
  wasim: 'وسیم',
  naeem: 'نعیم',
  nadeem: 'ندیم',
  sajid: 'ساجد',
  majid: 'ماجد',
  rashid: 'راشد',
  khalid: 'خالد',
  arshad: 'ارشد',
  shahid: 'شاہد',
  zahid: 'زاہد',
  tahir: 'طاہر',
  kamran: 'کامران',
  sofian: 'سفیان',
  sufyan: 'سفیان',
  sufian: 'سفیان',
  sohaib: 'صہیب',
  suhaib: 'صہیب',
  shoaib: 'شعیب',
  sohan: 'سوہن',
  sohail: 'سہیل',
  junaid: 'جنید',
  zubair: 'زبیر',
  waqas: 'وقاص',
  waqar: 'وقار',
  qasim: 'قاسم',
  zain: 'زین',
  haris: 'حارث',
  danish: 'دانش',
  fahad: 'فہد',
  saad: 'سعد',
  talha: 'طلحہ',
  anas: 'انس',
  yasir: 'یاسر',
  nasir: 'ناصر',
  amir: 'عامر',
  aamir: 'عامر',
  noman: 'نعمان',
  nouman: 'نعمان',
  jamil: 'جمیل',
  jameel: 'جمیل',
  javed: 'جاوید',
  naveed: 'نوید',
  saqib: 'ثاقب',
  aqib: 'عاقب',
  adnan: 'عدنان',
  rehan: 'ریحان',
  farhan: 'فرحان',
  rizwan: 'رضوان',
  asif: 'آصف',
  atif: 'عاطف',
  kashif: 'کاشف',
  akram: 'اکرم',
  aslam: 'اسلم',
  iqbal: 'اقبال',
  saeed: 'سعید',
  hameed: 'حمید',
  hamid: 'حامد',
  latif: 'لطیف',
  hanif: 'حنیف',
  rafiq: 'رفیق',
  shafiq: 'شفیق',
  sadiq: 'صادق',
  farooq: 'فاروق',
  azhar: 'اظہر',
  mazhar: 'مظہر',
  anwar: 'انور',
  akbar: 'اکبر',
  asghar: 'اصغر',
  afzal: 'افضل',
  arif: 'عارف',
  awais: 'اویس',
  ahsan: 'احسن',
  habib: 'حبیب',
  haider: 'حیدر',
  hyder: 'حیدر',
  raza: 'رضا',
  abbas: 'عباس',
  jaffar: 'جعفر',
  kazim: 'کاظم',
  sultan: 'سلطان',
  salim: 'سلیم',
  saleem: 'سلیم',
  karim: 'کریم',
  kareem: 'کریم',
  rahim: 'رحیم',
  raheem: 'رحیم',
  azim: 'عظیم',
  azeem: 'عظیم',
  aziz: 'عزیز',
  shakil: 'شکیل',
  shakeel: 'شکیل',
  shakir: 'شاکر',
  zakir: 'ذاکر',
  zafar: 'ظفر',
  munir: 'منیر',
  muneer: 'منیر',
  shabbir: 'شبیر',
  bashir: 'بشیر',
  nazir: 'نذیر',
  nazeer: 'نذیر',
  qadir: 'قادر',
  khizar: 'خضر',
  ibrahim: 'ابراہیم',
  ismail: 'اسماعیل',
  yousuf: 'یوسف',
  yusuf: 'یوسف',
  yaqoob: 'یعقوب',
  ilyas: 'الیاس',
  idrees: 'ادریس',
  idris: 'ادریس',
  sulaiman: 'سلیمان',
  salmanul: 'سلمان',
  dawood: 'داؤد',
  haroon: 'ہارون',
  moosa: 'موسیٰ',
  musa: 'موسیٰ',
  essa: 'عیسیٰ',
  isa: 'عیسیٰ',
  yahya: 'یحییٰ',
  zakariya: 'زکریا',
  ayub: 'ایوب',
  ayyub: 'ایوب',
  younes: 'یونس',
  yunus: 'یونس',
  huzaifa: 'حذیفہ',
  rayyan: 'ریان',
  ayaan: 'ایان',
  ayan: 'ایان',
  arham: 'ارحم',
  subhan: 'سبحان',
  abubakar: 'ابوبکر',
  siddiq: 'صدیق',
  shafqat: 'شفقت',
  liaqat: 'لیاقت',
  shaukat: 'شوکت',
  inayat: 'عنایت',
  hidayat: 'ہدایت',
  riyasat: 'ریاست',
  wajid: 'واجد',
  hammad: 'حماد',
  hannan: 'حنان',
  mannan: 'منان',
  ramzan: 'رمضان',
  furqan: 'فرقان',
  burhan: 'برہان',
  luqman: 'لقمان',
  gufran: 'غفران',
  ghufran: 'غفران',
  ehsan: 'احسان',
  ihsan: 'احسان',
  ashraf: 'اشرف',
  mehmood: 'محمود',
  mahmood: 'محمود',
  masood: 'مسعود',
  maqsood: 'مقصود',
  mansoor: 'منصور',
  manzoor: 'منظور',
  zohair: 'زہیر',
  zuhair: 'زہیر',
  umair: 'عمیر',
  uzair: 'عزیر',
  awaisullah: 'اویس اللہ',
  khan: 'خان',
  malik: 'ملک',
  chaudhry: 'چوہدری',
  chaudhary: 'چوہدری',
  butt: 'بٹ',
  raja: 'راجہ',
  mirza: 'مرزا',
  qureshi: 'قریشی',
  sheikh: 'شیخ',
  syed: 'سید',
  sardar: 'سردار',
  afridi: 'آفریدی',
  shinwari: 'شنواری',
  gillani: 'گیلانی',
  gilani: 'گیلانی',
  abbasi: 'عباسی',
  hashmi: 'ہاشمی',
  kazmi: 'کاظمی',
  naqvi: 'نقوی',
  rizvi: 'رضوی',
  zaidi: 'زیدی',
  bukhari: 'بخاری',
  siddiqi: 'صدیقی',
  siddiqui: 'صدیقی',
  ansari: 'انصاری',
  farooqi: 'فاروقی',
  niazi: 'نیازی',
  bhatti: 'بھٹی',
  awam: 'عوام',
  awan: 'اعوان',
  janjua: 'جنجوعہ',
  gondal: 'گوندل',
  cheema: 'چیمہ',
  bajwa: 'باجوہ',
  warraich: 'وڑائچ',
  sandhu: 'سندھو',
  dar: 'ڈار',
  shah: 'شاہ',
  haji: 'حاجی',
  mufti: 'مفتی',
  qari: 'قاری',
  maulana: 'مولانا',
  hafiz: 'حافظ',
  master: 'ماسٹر',
  doctor: 'ڈاکٹر',
  dr: 'ڈاکٹر',
  bhai: 'بھائی',
  sahab: 'صاحب',
  sahib: 'صاحب',
  jan: 'جان',
  gul: 'گل',
  sher: 'شیر',
  noor: 'نور',
  alam: 'عالم',
  din: 'دین',
  deen: 'دین',
  haq: 'حق',
  bakhsh: 'بخش',
  nawaz: 'نواز',
  zaman: 'زمان',
  khanum: 'خانم',
  begum: 'بیگم',
  bibi: 'بی بی',
  ayesha: 'عائشہ',
  fatima: 'فاطمہ',
  zainab: 'زینب',
  sana: 'ثنا',
  hina: 'حنا',
  amna: 'آمنہ',
  maryam: 'مریم',
  son: 'بیٹا',
  brother: 'بھائی',
  father: 'والد',
  uncle: 'چچا',
  cousin: 'کزن',
  friend: 'دوست',
  other: 'دیگر',
};

const UR_TO_EN_WORDS: Record<string, string> = (() => {
  const map: Record<string, string> = {};
  for (const [en, ur] of Object.entries(EN_TO_UR_WORDS)) {
    if (!map[ur] && en.length > 2) {
      map[ur] = en.charAt(0).toUpperCase() + en.slice(1);
    }
  }
  // Ensure clean canonical English spellings for common names
  map['محمد'] = 'Muhammad';
  map['احمد'] = 'Ahmed';
  map['علی'] = 'Ali';
  map['خان'] = 'Khan';
  map['سفیان'] = 'Sofian';
  map['صہیب'] = 'Sohaib';
  map['شاہد'] = 'Shahid';
  map['کامران'] = 'Kamran';
  map['عبید'] = 'Ubaid';
  map['اللہ'] = 'Ullah';
  map['بیٹا'] = 'Son';
  map['بھائی'] = 'Brother';
  map['والد'] = 'Father';
  map['دیگر'] = 'Other';
  return map;
})();

const HAS_URDU_REGEX = /[\u0600-\u06FF]/;

function phoneticEnToUr(word: string): string {
  const w = word.toLowerCase();
  if (!w) return '';
  if (EN_TO_UR_WORDS[w]) return EN_TO_UR_WORDS[w];

  const digraphs: [string, string][] = [
    ['sh', 'ش'],
    ['ch', 'چ'],
    ['kh', 'خ'],
    ['gh', 'غ'],
    ['ph', 'ف'],
    ['th', 'تھ'],
    ['dh', 'دھ'],
    ['bh', 'بھ'],
    ['jh', 'جھ'],
    ['aa', 'ا'],
    ['ee', 'ی'],
    ['oo', 'و'],
    ['ai', 'ی'],
    ['au', 'و'],
    ['ou', 'و'],
  ];

  const singles: Record<string, string> = {
    a: 'ا',
    b: 'ب',
    c: 'ک',
    d: 'د',
    e: 'ی',
    f: 'ف',
    g: 'گ',
    h: 'ہ',
    i: 'ی',
    j: 'ج',
    k: 'ک',
    l: 'ل',
    m: 'م',
    n: 'ن',
    o: 'و',
    p: 'پ',
    q: 'ق',
    r: 'ر',
    s: 'س',
    t: 'ت',
    u: 'و',
    v: 'و',
    w: 'و',
    x: 'کس',
    y: 'ی',
    z: 'ز',
  };

  let out = '';
  let i = 0;
  while (i < w.length) {
    const pair = w.slice(i, i + 2);
    const matched = digraphs.find(([k]) => k === pair);
    if (matched) {
      if (i > 0 && i < w.length - 1 && (pair === 'aa' || pair === 'ai')) {
        out += pair === 'aa' ? 'ا' : 'ی';
      } else {
        out += matched[1];
      }
      i += 2;
      continue;
    }
    const ch = w[i];
    // Skip duplicate consonants like "mm", "ll", "ss"
    if (i > 0 && ch === w[i - 1] && singles[ch]) {
      i += 1;
      continue;
    }
    // Skip medial short vowels "a"/"e"/"i"/"u" in the middle for natural Urdu look
    if (i > 0 && i < w.length - 1 && (ch === 'a' || ch === 'e')) {
      i += 1;
      continue;
    }
    out += singles[ch] ?? ch;
    i += 1;
  }
  return out;
}

function phoneticUrToEn(word: string): string {
  if (UR_TO_EN_WORDS[word]) return UR_TO_EN_WORDS[word];
  const map: Record<string, string> = {
    ا: 'a',
    آ: 'a',
    ب: 'b',
    پ: 'p',
    ت: 't',
    ٹ: 't',
    ث: 's',
    ج: 'j',
    چ: 'ch',
    ح: 'h',
    خ: 'kh',
    د: 'd',
    ڈ: 'd',
    ذ: 'z',
    ر: 'r',
    ڑ: 'r',
    ز: 'z',
    ژ: 'zh',
    س: 's',
    ش: 'sh',
    ص: 's',
    ض: 'z',
    ط: 't',
    ظ: 'z',
    ع: 'a',
    غ: 'gh',
    ف: 'f',
    ق: 'q',
    ک: 'k',
    گ: 'g',
    ل: 'l',
    م: 'm',
    ن: 'n',
    ں: 'n',
    و: 'o',
    ہ: 'h',
    ھ: 'h',
    ی: 'i',
    ے: 'e',
    ء: '',
    ئ: 'i',
    ؤ: 'o',
  };
  let out = '';
  for (const ch of word) {
    out += map[ch] ?? ch;
  }
  return out ? out.charAt(0).toUpperCase() + out.slice(1) : word;
}

export function formatNameForSlip(rawName: string | undefined, isUrdu: boolean): string {
  const clean = (rawName || '').trim();
  if (!clean) return '';

  const hasUrdu = HAS_URDU_REGEX.test(clean);
  if (isUrdu && hasUrdu) return clean;
  if (!isUrdu && !hasUrdu) return clean;

  return clean
    .split(/\s+/)
    .map((token) => (isUrdu ? phoneticEnToUr(token) : phoneticUrToEn(token)))
    .join(' ');
}

export function formatRelationForSlip(rawRelation: string | undefined, isUrdu: boolean): string {
  const rel = (rawRelation || '').trim();
  if (!rel) return '';
  const lower = rel.toLowerCase();
  if (lower === 'son' || rel === 'بیٹا') return isUrdu ? 'بیٹا' : 'Son';
  if (lower === 'brother' || rel === 'بھائی') return isUrdu ? 'بھائی' : 'Brother';
  if (lower === 'father' || rel === 'والد') return isUrdu ? 'والد' : 'Father';
  if (lower === 'other' || rel === 'دیگر') return isUrdu ? 'دیگر' : 'Other';
  if (lower === 'family' || rel === 'فیملی') return isUrdu ? 'فیملی' : 'Family';
  return rel;
}

/**
 * Deduplicates family relation & person name (prevents "Son: Son (Ali)")
 * and returns a clean compact bracket text like "Ali - Son" or just "Son".
 */
export function formatFamilyBadgeForSlip(
  relation?: string,
  personName?: string,
  profileName?: string,
  isUrdu = false
): string {
  let rel = (relation || '').trim();
  let raw = (personName || profileName || '').trim();

  // Extract relation from "Son (Ali)" or "Son: Ali" if relation wasn't set or is generic "Family"
  const parenMatch = raw.match(/^(Son|Brother|Father|Wife|Daughter|Mother|Other|Family|بیٹا|بھائی|والد)\s*[:\-(]\s*([^)]+)\)?$/i);
  if (parenMatch) {
    if (!rel || rel.toLowerCase() === 'family') rel = parenMatch[1].trim();
    raw = parenMatch[2].trim();
  }

  // Strip repeated leading relation words from raw name
  if (rel) {
    const escapedRel = rel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const stripRegex = new RegExp(`^(${escapedRel})\\s*[:\\-(]\\s*`, 'i');
    while (stripRegex.test(raw)) {
      raw = raw.replace(stripRegex, '').replace(/\)$/, '').trim();
    }
    if (raw.toLowerCase() === rel.toLowerCase()) {
      raw = '';
    }
  }

  // Remove any leftover stray outer parentheses
  raw = raw.replace(/^\((.*)\)$/, '$1').trim();
  if (rel && raw.toLowerCase() === rel.toLowerCase()) raw = '';

  const relDisplay = formatRelationForSlip(rel, isUrdu);
  const nameDisplay = raw ? formatNameForSlip(raw, isUrdu) : '';

  if (nameDisplay && relDisplay) return `${nameDisplay} · ${relDisplay}`;
  return nameDisplay || relDisplay;
}
