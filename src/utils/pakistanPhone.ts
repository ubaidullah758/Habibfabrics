/**
 * Pakistani Mobile Number Normalization & Search Engine
 * 
 * Accurately supports Pakistani mobile phone formats:
 * - Local dial format: 03134875992 or 0313 4875992
 * - International format: +92 300 4875993, +923134875992, 923134875992
 * - Raw mobile subscriber digits: 3004875993 (10 digits)
 * 
 * Matches searches such as 03134875992 without country code against
 * numbers stored as 03134875992, +923134875992, or 923134875992.
 */

export function getCleanDigits(phone: string): string {
  return (phone || '').replace(/\D/g, '');
}

/**
 * Extracts the 10-digit core subscriber number (e.g. 3004875993)
 */
export function getPakistaniCoreNumber(phone: string): string {
  let digits = getCleanDigits(phone);
  if (!digits) return '';
  if (digits.startsWith('00')) {
    digits = digits.replace(/^0+/, '');
  }
  if (digits.startsWith('92') && digits.length >= 11) {
    digits = digits.slice(2);
  }
  digits = digits.replace(/^0+/, '');
  return digits;
}

/**
 * Returns all normalized variations of a Pakistani mobile number
 */
export function getPhoneVariations(phone: string): string[] {
  if (!phone) return [];
  const digits = getCleanDigits(phone);
  if (!digits) return [];

  const core = getPakistaniCoreNumber(phone);
  const variations = new Set<string>();
  variations.add(digits);

  if (core.length >= 7) {
    variations.add(core); // 3004875993
    variations.add('0' + core); // 03134875992
    variations.add('92' + core); // 923134875992
    variations.add('+92' + core); // +923134875992
    variations.add('+92 ' + core); // +92 3004875993
    if (core.length === 10) {
      variations.add(`0${core.slice(0, 3)} ${core.slice(3)}`);
      variations.add(`+92 ${core.slice(0, 3)} ${core.slice(3)}`);
    }
  }

  return Array.from(variations);
}

/**
 * Robust matcher for customer searches.
 * Checks if search query matches customer name, email, or mobile number.
 * Allows searches such as 03134875992 without country code to match numbers
 * stored as 03134875992, +923134875992, or 923134875992.
 */
export function matchCustomer(
  customer: { name?: string; mobile?: string; email?: string; customerNumber?: number; address?: string; city?: string },
  query: string
): boolean {
  if (!query || !query.trim()) return true;

  const rawQuery = query.toLowerCase().trim();
  const cleanName = (customer.name || '').toLowerCase().trim();
  const cleanEmail = (customer.email || '').toLowerCase().trim();
  const cleanAddress = (customer.address || '').toLowerCase().trim();
  const cleanCity = (customer.city || '').toLowerCase().trim();
  const storedMobile = (customer.mobile || '').trim();

  // 1. Exact or Substring text match in Name, Email, Address, City
  if (cleanName && (cleanName.includes(rawQuery) || rawQuery.includes(cleanName))) {
    return true;
  }
  
  // Word-by-word name matching (e.g. query "Tariq" matches "Chaudhry Tariq Mahmood")
  const queryWords = rawQuery.split(/\s+/).filter(Boolean);
  if (queryWords.length > 0 && queryWords.every(w => cleanName.includes(w))) {
    return true;
  }

  if (cleanEmail && cleanEmail.includes(rawQuery)) {
    return true;
  }
  if (cleanAddress && cleanAddress.includes(rawQuery)) {
    return true;
  }
  if (cleanCity && cleanCity.includes(rawQuery)) {
    return true;
  }

  // 2. Customer Number search (e.g. "#12", "12")
  if (customer.customerNumber != null) {
    const custNumStr = String(customer.customerNumber);
    if (custNumStr === rawQuery || `#${custNumStr}` === rawQuery || `c-${custNumStr}` === rawQuery) {
      return true;
    }
  }

  // 3. Direct mobile string match (case-insensitive substring)
  if (storedMobile && storedMobile.toLowerCase().includes(rawQuery)) {
    return true;
  }

  // 4. Digital phone number normalization (e.g. 0300..., 300..., +92300...)
  const queryDigits = getCleanDigits(rawQuery);
  const storedDigits = getCleanDigits(storedMobile);

  if (queryDigits && storedDigits) {
    // Direct substring check on raw digits (e.g. searching last 4 digits "5992" or "03134875992")
    if (storedDigits.includes(queryDigits) || queryDigits.includes(storedDigits)) {
      return true;
    }

    // Core 10-digit Pakistani subscriber matching (e.g. 3134875992)
    const qCore = getPakistaniCoreNumber(queryDigits);
    const sCore = getPakistaniCoreNumber(storedDigits);

    if (qCore && sCore && (sCore.includes(qCore) || qCore.includes(sCore))) {
      return true;
    }

    // Variations check (+92 vs 03 vs 92)
    const storedVariations = getPhoneVariations(storedMobile);
    for (const variant of storedVariations) {
      const vDigits = getCleanDigits(variant);
      if (vDigits.includes(queryDigits) || queryDigits.includes(vDigits)) {
        return true;
      }
    }

    const queryVariations = getPhoneVariations(rawQuery);
    for (const qv of queryVariations) {
      const qvDigits = getCleanDigits(qv);
      if (storedDigits.includes(qvDigits) || qvDigits.includes(storedDigits)) {
        return true;
      }
    }
  }

  return false;
}

/**
 * Checks if a specific phone string matches a search query
 */
export function matchesPakistanPhone(phone: string, query: string): boolean {
  return matchCustomer({ mobile: phone }, query);
}

/**
 * Formats a Pakistani phone number cleanly for presentation
 */
export function formatPakistaniPhone(phone: string): string {
  if (!phone) return '';
  const digits = getCleanDigits(phone);
  if (digits.startsWith('92') && digits.length === 12) {
    return `+92 ${digits.slice(2, 5)} ${digits.slice(5)}`;
  }
  if (digits.startsWith('0') && digits.length === 11) {
    return `${digits.slice(0, 4)} ${digits.slice(4)}`;
  }
  return phone;
}
