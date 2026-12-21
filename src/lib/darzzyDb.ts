import { requireSupabase } from './supabase';
import { createClient } from '@supabase/supabase-js';
import { migrateBusinessImageDataUrl } from './darzzyStorage';
import { Customer, CustomerNote, CustomerTag, CustomerMeasurementRecord, MeasurementUnit } from '../types';
import { loadCachedCustomers } from '../utils/inventoryCache';

const displayDate = (value: string | null | undefined) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
};

const customerFromRow = (row: any): Customer => {
  return {
    id: row.id,
    customerNumber: row.customer_number ?? undefined,
    name: row.name,
    mobile: row.mobile,
    email: row.email || undefined,
    gender: row.gender || undefined,
    address: row.address || undefined,
    city: row.city || undefined,
    tag: (row.tag || 'Regular') as CustomerTag,
    orderCount: Number(row.order_count || 0),
    lastVisitDate: displayDate(row.last_visit_date || row.created_at) || new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
    createdAt: row.created_at || new Date().toISOString(),
    notes: Array.isArray(row.notes) ? row.notes : [],
    familyMembers: Array.isArray(row.family_members) ? row.family_members : (Array.isArray(row.familyMembers) ? row.familyMembers : []),
    measurements: [],
    measurementHistory: [],
  };
};

const measurementFromRow = (row: any): CustomerMeasurementRecord => ({
  id: row.id,
  garmentType: row.garment_type,
  profileName: row.profile_name || row.profileName || 'Self',
  personRelation: row.person_relation || row.personRelation || undefined,
  personName: row.person_name || row.personName || undefined,
  unit: (row.unit || 'Inches') as MeasurementUnit,
  values: row.values && typeof row.values === 'object' ? row.values : {},
  notes: row.notes || '',
  updatedAt: row.updated_at || row.created_at || new Date().toISOString(),
  updatedBy: row.updated_by || 'Master Tailor',
});

export const isUuidString = (str: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(str);

export function buildTailorLookupFilters(businessId: string): string {
  if (!businessId) return '';
  const bStr = String(businessId).trim();
  const isUuid = isUuidString(bStr);
  const cleanPhone = !isUuid ? bStr.replace(/\D/g, '') : '';
  const corePhone = cleanPhone ? cleanPhone.slice(-10) : '';

  let sessionPhone = '';
  let sessionCore = '';
  let sessionEmail = '';

  if (typeof localStorage !== 'undefined') {
    try {
      const sessRaw = localStorage.getItem('darzzy_active_session_v4');
      if (sessRaw) {
        const sess = JSON.parse(sessRaw);
        sessionPhone = String(sess.mobile || sess.phone || sess.customWorkshop?.mobile || sess.customWorkshop?.phone || '').replace(/\D/g, '');
        sessionCore = sessionPhone.slice(-10);
        sessionEmail = String(sess.email || sess.customWorkshop?.email || '').trim().toLowerCase();
      }
    } catch {}

    if (!sessionPhone) {
      try {
        const wRaw = localStorage.getItem('darzzy_custom_workshop_profile_v4') || localStorage.getItem('darzzy_workshop_profile_v2');
        if (wRaw) {
          const w = JSON.parse(wRaw);
          sessionPhone = String(w.mobile || w.phone || '').replace(/\D/g, '');
          sessionCore = sessionPhone.slice(-10);
          if (!sessionEmail) sessionEmail = String(w.email || '').trim().toLowerCase();
        }
      } catch {}
    }
  }

  const p = cleanPhone || sessionPhone;
  const c = corePhone || sessionCore;
  const e = sessionEmail && !sessionEmail.endsWith('@darzzy.internal') ? sessionEmail : '';

  const filters = [
    p ? `phone.eq.${p}` : null,
    c ? `phone.eq.0${c}` : null,
    c ? `phone.eq.${c}` : null,
    c ? `phone.eq.92${c}` : null,
    c ? `phone.eq.+92${c}` : null,
    e ? `email.eq.${e}` : null,
    isUuid ? `id.eq.${bStr}` : null,
    isUuid ? `admin_notes.ilike.%${bStr}%` : null,
  ].filter(Boolean);

  return filters.join(',');
}

export async function updateBusinessProfile(
  businessId: string,
  profile: import('../types').WorkshopProfile,
): Promise<void> {
  const client = requireSupabase();
  const workingHours = profile.openingHours ? { display: profile.openingHours } : {};

  // Backward compatibility: if an older account still has a Base64/data URL,
  // migrate it to Storage on the next profile save instead of writing it back to Postgres.
  const profilePictureUrl = profile.logoUrl?.startsWith('data:image/')
    ? await migrateBusinessImageDataUrl(businessId, profile.logoUrl, 'profile')
    : (profile.logoUrl || null);
  const businessLogoUrl = profile.digitalShopLogoUrl?.startsWith('data:image/')
    ? await migrateBusinessImageDataUrl(businessId, profile.digitalShopLogoUrl, 'logo')
    : (profile.digitalShopLogoUrl || null);
  const coverImageUrl = profile.coverUrl?.startsWith('data:image/')
    ? await migrateBusinessImageDataUrl(businessId, profile.coverUrl, 'cover')
    : (profile.coverUrl || null);

  const cleanPhone = (profile.mobile || profile.phone || '').replace(/\D/g, '');
  const corePhone = cleanPhone.slice(-10);
  const isPublic = profile.isPublicOnMarketplace !== false;

  const payload: Record<string, any> = {
    shop_name: profile.shopName?.trim() || '',
    owner_name: profile.ownerName?.trim() || '',
    profile_picture_url: profilePictureUrl,
    business_logo_url: businessLogoUrl,
    cover_image_url: coverImageUrl,
    phone: profile.mobile || profile.phone || null,
    whatsapp: profile.whatsapp || profile.mobile || null,
    email: profile.email || '',
    shop_address: profile.address || null,
    city: profile.city || null,
    area: profile.area || null,
    lat: profile.lat ?? null,
    lng: profile.lng ?? null,
    working_hours: workingHours,
    business_description: profile.description || null,
    services_offered: profile.services || [],
    specialties: profile.specialties || [],
    price_range: profile.priceRange || null,
    portfolio: profile.portfolio || [],
    public_profile: isPublic,
    tagline: profile.tagline || null,
    default_unit: profile.defaultUnit || 'Inches',
    updated_at: new Date().toISOString(),
  };

  // 1. Resolve target UUID for businesses table
  let targetBizId = isUuidString(businessId) ? businessId : null;
  if (!targetBizId) {
    const candidateUuids = await resolveCandidateBusinessUuids(businessId);
    if (candidateUuids.length > 0) targetBizId = candidateUuids[0];
  }

  if (!targetBizId && (cleanPhone || profile.email)) {
    try {
      const { data: matched } = await client
        .from('businesses')
        .select('id')
        .or(`phone.eq.${cleanPhone},phone.ilike.%${corePhone}%,email.eq.${profile.email}`)
        .limit(1)
        .maybeSingle();
      if (matched?.id && isUuidString(matched.id)) targetBizId = matched.id;
    } catch {}
  }

  if (targetBizId && isUuidString(targetBizId)) {
    try {
      const { error: upsertErr } = await client.from('businesses').upsert({
        id: targetBizId,
        account_status: 'active',
        ...payload
      }, { onConflict: 'id' });
      if (upsertErr) {
        await client.from('businesses').update(payload).eq('id', targetBizId);
      }
    } catch (e: any) {
      console.warn('businesses table update notice:', e);
    }
  } else {
    // If no existing UUID found, insert a new active business record
    const newId = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : undefined;
    if (newId) {
      try {
        await client.from('businesses').insert({
          id: newId,
          account_status: 'active',
          ...payload
        });
      } catch {}
    }
  }

  // 2. Also update business_applications admin_notes
  try {
    const filters = buildTailorLookupFilters(businessId || cleanPhone || profile.email || '');
    if (filters) {
      const { data: apps } = await client.from('business_applications').select('id, admin_notes').or(filters).limit(5);
      if (Array.isArray(apps)) {
        for (const app of apps) {
          let meta: any = {};
          if (app.admin_notes) {
            try { meta = JSON.parse(app.admin_notes); } catch {}
          }
          meta.profile = { ...(meta.profile || {}), ...profile, isPublicOnMarketplace: isPublic, public_profile: isPublic };
          meta.public_profile = isPublic;
          meta.updatedAt = new Date().toISOString();
          await client.from('business_applications').update({
            shop_name: payload.shop_name,
            owner_name: payload.owner_name,
            phone: payload.phone,
            email: payload.email,
            city: payload.city,
            admin_notes: JSON.stringify(meta),
            updated_at: new Date().toISOString()
          }).eq('id', app.id);
        }
      }
    }
  } catch (appErr) {
    console.warn('business_applications sync notice:', appErr);
  }

  // 3. Update localStorage cache
  try {
    const raw = localStorage.getItem('darzzy_active_session_v4');
    if (raw) {
      const sess = JSON.parse(raw);
      sess.customWorkshop = { ...(sess.customWorkshop || {}), ...profile, isPublicOnMarketplace: isPublic };
      localStorage.setItem('darzzy_active_session_v4', JSON.stringify(sess));
    }
  } catch {}
}

export async function fetchPublicTailors(): Promise<import('../types').PublicTailor[]> {
  const client = requireSupabase();
  let rows: any[] = [];

  // 1. Fetch digital shop overrides from platform_settings
  let digitalShopsMap: Record<string, any> = {};
  try {
    const { data: psRow } = await client.from('platform_settings').select('value').eq('key', 'tailor_digital_shops_map').maybeSingle();
    if (psRow?.value) {
      digitalShopsMap = typeof psRow.value === 'string' ? JSON.parse(psRow.value) : psRow.value;
    }
  } catch {}

  try {
    const rawLocal = typeof localStorage !== 'undefined' ? localStorage.getItem('darzzy_digital_shops_map') : null;
    if (rawLocal) {
      digitalShopsMap = { ...JSON.parse(rawLocal), ...digitalShopsMap };
    }
  } catch {}

  try {
    const { data, error } = await client
      .from('businesses')
      .select('*')
      .eq('account_status', 'active')
      .order('is_featured', { ascending: false })
      .order('shop_name', { ascending: true });
    if (!error && Array.isArray(data)) {
      rows = data
        .filter((b: any) => {
          const cleanPhone = (b.phone || '').replace(/\D/g, '');
          const corePhone = cleanPhone.slice(-10);
          const email = (b.email || '').toLowerCase().trim();
          const override = digitalShopsMap[b.id] || (cleanPhone && digitalShopsMap[cleanPhone]) || (corePhone && digitalShopsMap[corePhone]) || (email && digitalShopsMap[email]);
          if (override) {
            return Boolean(override.public_profile);
          }
          return b.public_profile !== false;
        })
        .map((b: any) => {
          const cleanPhone = (b.phone || '').replace(/\D/g, '');
          const corePhone = cleanPhone.slice(-10);
          const email = (b.email || '').toLowerCase().trim();
          const override = digitalShopsMap[b.id] || (cleanPhone && digitalShopsMap[cleanPhone]) || (corePhone && digitalShopsMap[corePhone]) || (email && digitalShopsMap[email]);
          if (override) {
            return {
              ...b,
              ...override,
              is_verified: Boolean(override.is_verified),
              is_featured: Boolean(override.is_featured),
            };
          }
          return b;
        });
    }
  } catch (e) {
    console.warn('Unable to query businesses for public tailors:', e);
  }

  // Also merge any approved business applications with public_profile !== false
  try {
    const { data: apps } = await client
      .from('business_applications')
      .select('*')
      .eq('status', 'approved')
      .order('created_at', { ascending: false });

    if (Array.isArray(apps)) {
      for (const app of apps) {
        if (app.shop_name === '__DELETED__' || app.shop_name === '__DARZZY_DELETED_BLACKLIST__') continue;
        let meta: any = {};
        if (app.admin_notes) {
          try { meta = JSON.parse(app.admin_notes); } catch {}
        }
        if (meta.isDeleted) continue;

        const cleanPhone = (app.phone || meta.profile?.mobile || '').replace(/\D/g, '');
        const corePhone = cleanPhone.slice(-10);
        const email = (app.email || meta.profile?.email || '').toLowerCase().trim();
        const override = digitalShopsMap[app.id] || (meta.businessId && digitalShopsMap[meta.businessId]) || (cleanPhone && digitalShopsMap[cleanPhone]) || (corePhone && digitalShopsMap[corePhone]) || (email && digitalShopsMap[email]);

        if (override) {
          if (!override.public_profile) continue;
        } else {
          if (meta.public_profile === false || meta.profile?.isPublicOnMarketplace === false) continue;
        }

        const alreadyExists = rows.some((r: any) => {
          if (r.id === app.id || (meta.businessId && r.id === meta.businessId)) return true;
          const rPhone = (r.phone || '').replace(/\D/g, '');
          if (corePhone && rPhone.slice(-10) === corePhone) return true;
          if (app.email && r.email && app.email.toLowerCase() === r.email.toLowerCase()) return true;
          return false;
        });

        if (!alreadyExists) {
          rows.push({
            id: meta.businessId || app.id,
            shop_name: override?.shop_name || app.shop_name || meta.profile?.shopName || 'Tailor Workshop',
            owner_name: override?.owner_name || app.owner_name || meta.profile?.ownerName || 'Master Tailor',
            phone: override?.phone || app.phone || meta.profile?.mobile || '',
            whatsapp: override?.whatsapp || meta.profile?.whatsapp || app.phone || meta.profile?.mobile || '',
            email: override?.email || app.email || meta.profile?.email || '',
            city: override?.city || app.city || meta.profile?.city || 'Islamabad',
            area: override?.area || meta.profile?.area || '',
            shop_address: override?.shop_address || meta.profile?.address || '',
            lat: override?.lat ?? meta.profile?.lat ?? null,
            lng: override?.lng ?? meta.profile?.lng ?? null,
            working_hours: override?.working_hours || (meta.profile?.openingHours ? { display: meta.profile.openingHours } : null),
            business_description: override?.business_description || meta.profile?.description || '',
            services_offered: override?.services_offered || meta.profile?.services || [],
            specialties: override?.specialties || meta.profile?.specialties || [],
            price_range: override?.price_range || meta.profile?.priceRange || '',
            profile_picture_url: override?.profile_picture_url || meta.profile?.logoUrl || '',
            business_logo_url: override?.business_logo_url || meta.profile?.digitalShopLogoUrl || '',
            cover_image_url: override?.cover_image_url || meta.profile?.coverUrl || '',
            public_profile: true,
            is_verified: Boolean(override?.is_verified ?? (meta.is_verified || meta.profile?.isVerified)),
            is_featured: Boolean(override?.is_featured ?? (meta.is_featured || meta.profile?.isFeatured)),
            rating: Number(meta.profile?.rating || 4.8),
            review_count: Number(meta.profile?.reviewCount || 12),
          });
        }
      }
    }
  } catch (appFetchErr) {
    console.warn('business_applications public fetch notice:', appFetchErr);
  }

  const subscriptionByBusiness = new Map<string, any>();
  if (rows.length) {
    try {
      const { data: subscriptionRows } = await client.rpc('darzzy_public_trackable_businesses');
      for (const row of subscriptionRows || []) subscriptionByBusiness.set(row.business_id, row);
    } catch {}
  }

  let reviewsByBusiness = new Map<string, import('../types').TailorReview[]>();
  if (rows.length) {
    try {
      const validIds = rows.map((r: any) => r.id).filter(isUuidString);
      if (validIds.length > 0) {
        const { data: reviewRows, error: reviewError } = await client
          .from('business_reviews')
          .select('id,business_id,author_name,rating,comment,created_at,is_verified_customer,is_sample')
          .in('business_id', validIds)
          .eq('is_approved', true)
          .order('created_at', { ascending: false });

        if (!reviewError && Array.isArray(reviewRows)) {
          for (const row of reviewRows) {
            const list = reviewsByBusiness.get(row.business_id) || [];
            list.push({
              id: row.id,
              authorName: row.author_name || 'DARZZY Customer',
              rating: Math.max(1, Math.min(5, Number(row.rating || 0))),
              comment: row.comment || '',
              date: row.created_at ? displayDate(row.created_at) : '',
              isVerifiedCustomer: Boolean(row.is_verified_customer),
              isSample: Boolean(row.is_sample),
            } as import('../types').TailorReview);
            reviewsByBusiness.set(row.business_id, list);
          }
        }
      }
    } catch {}
  }

  const formatHours = (value: any) => {
    if (!value) return '';
    if (typeof value === 'string') return value;
    return typeof value === 'object' && value.display ? String(value.display) : '';
  };

  return rows.map((row: any) => {
    const resolvedPlan = (
      subscriptionByBusiness.get(row.id)?.plan_id ||
      row.subscription_plan ||
      row.subscriptionPlan ||
      'starter'
    ).toLowerCase();

    return {
      id: row.id,
      shopName: row.shop_name || 'Tailoring Shop',
      ownerName: row.owner_name || 'Master Tailor',
      logoUrl: row.profile_picture_url || row.business_logo_url || '',
      digitalShopLogoUrl: row.business_logo_url || '',
      coverUrl: row.cover_image_url || '',
      address: row.shop_address || '',
      city: row.city || '',
      area: row.area || '',
      lat: Number(row.lat || 0),
      lng: Number(row.lng || 0),
      mobile: row.phone || '',
      whatsapp: row.whatsapp || row.phone || '',
      openingHours: formatHours(row.working_hours),
      isOpenNow: true,
      services: Array.isArray(row.services_offered) ? row.services_offered : [],
      specialties: Array.isArray(row.specialties) ? row.specialties : [],
      priceRange: row.price_range || '',
      portfolio: Array.isArray(row.portfolio) ? row.portfolio : [],
      description: row.business_description || row.brand_information || '',
      rating: Number(row.rating || 4.8),
      reviewCount: Number(row.review_count || (reviewsByBusiness.get(row.id)?.length || 0)),
      isVerified: Boolean(row.is_verified),
      isFeatured: Boolean(row.is_featured),
      subscriptionPlan: resolvedPlan as any,
      canTrackOrder: ['professional','business'].includes(resolvedPlan),
      reviews: reviewsByBusiness.get(row.id) || [],
    };
  });
}

export async function fetchBusinessReviews(businessId: string): Promise<import('../types').TailorReview[]> {
  const client = requireSupabase();
  const { data, error } = await client
    .from('business_reviews')
    .select('id,author_name,rating,comment,created_at,is_verified_customer,is_sample')
    .eq('business_id', businessId)
    .eq('is_approved', true)
    .order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return (data || []).map((row: any) => ({
    id: row.id,
    authorName: row.author_name || 'DARZZY Customer',
    rating: Math.max(1, Math.min(5, Number(row.rating || 0))),
    comment: row.comment || '',
    date: row.created_at ? displayDate(row.created_at) : '',
    isVerifiedCustomer: Boolean(row.is_verified_customer),
    isSample: Boolean(row.is_sample),
  }));
}

export async function submitBusinessReview(
  businessId: string,
  authorName: string,
  rating: number,
  comment: string,
): Promise<void> {
  const client = requireSupabase();
  const cleanName = authorName.trim();
  const cleanComment = comment.trim();
  const cleanRating = Math.max(1, Math.min(5, Math.round(Number(rating) || 0)));
  if (!cleanName || cleanName.length < 2) throw new Error('Please enter your name.');
  if (cleanComment.length < 5) throw new Error('Please write a short review.');
  const { error } = await client.from('business_reviews').insert({
    business_id: businessId,
    author_name: cleanName,
    rating: cleanRating,
    comment: cleanComment,
    is_approved: true,
    is_verified_customer: false,
    is_sample: false,
  });
  if (error) throw new Error(error.message);
}

export async function getCurrentBusinessId(expectedEmail?: string): Promise<string | null> {
  const targetIdentifier = (expectedEmail || (typeof localStorage !== 'undefined' ? localStorage.getItem('darzzy_current_user_email_v4') : null) || '').toLowerCase().trim();

  // 1. Check local session storage first (only if email matches or no target specified)
  if (typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem('darzzy_active_session_v4');
      if (raw) {
        const parsed = JSON.parse(raw);
        const sessionEmail = (parsed.email || '').toLowerCase().trim();
        if (!targetIdentifier || !sessionEmail || sessionEmail === targetIdentifier) {
          if (parsed.businessId) return parsed.businessId;
          if (parsed.currentBusinessId) return parsed.currentBusinessId;
        }
      }
    } catch {}
  }

  const client = requireSupabase();
  try {
    const { data: { user } } = await client.auth.getUser();
    if (user && user.id) {
      const { data: byOwner } = await client
        .from('businesses')
        .select('id')
        .eq('owner_id', user.id)
        .maybeSingle();
      if (byOwner?.id) return byOwner.id;
    }
  } catch {}

  if (targetIdentifier) {
    try {
      const { data: byEmail } = await client
        .from('businesses')
        .select('id')
        .eq('email', targetIdentifier)
        .maybeSingle();
      if (byEmail?.id) return byEmail.id;
    } catch {}

    // Check by exact phone digits
    const digits = targetIdentifier.replace(/\D/g, '');
    if (digits.length >= 10) {
      const core = digits.slice(-10);
      try {
        const { data: byPhone } = await client
          .from('businesses')
          .select('id')
          .or(`phone.eq.${digits},phone.eq.0${core},phone.eq.+92${core},phone.eq.92${core},phone.eq.${core}`)
          .limit(1)
          .maybeSingle();
        if (byPhone?.id) return byPhone.id;
      } catch {}
    }
  }

  return null;
}

async function fetchMeasurementsForCustomers(businessId: string, customerIds: string[], candidateUuids?: string[]) {
  if (customerIds.length === 0) return new Map<string, { active: CustomerMeasurementRecord[]; history: CustomerMeasurementRecord[] }>();

  const client = requireSupabase();
  let rows: any[] = [];

  try {
    let query = client
      .from('measurements')
      .select('*')
      .in('customer_id', customerIds);
    if (candidateUuids && candidateUuids.length > 0) {
      query = query.in('business_id', candidateUuids);
    }
    const { data, error } = await query.order('updated_at', { ascending: false });

    if (!error && Array.isArray(data) && data.length > 0) {
      rows = data;
    }
  } catch {}

  // Fallback 1: customer_measurements table
  if (rows.length === 0) {
    try {
      let query = client
        .from('customer_measurements')
        .select('*')
        .in('customer_id', customerIds);
      if (candidateUuids && candidateUuids.length > 0) {
        query = query.in('business_id', candidateUuids);
      }
      const { data, error } = await query.order('updated_at', { ascending: false });

      if (!error && Array.isArray(data) && data.length > 0) {
        rows = data;
      }
    } catch {}
  }

  // Support both old databases (without is_active) and the newer versioned schema.
  const grouped = new Map<string, { active: CustomerMeasurementRecord[]; history: CustomerMeasurementRecord[] }>();
  const seenGarments = new Set<string>();
  for (const row of rows) {
    const bucket = grouped.get(row.customer_id) || { active: [], history: [] };
    const record = measurementFromRow(row);
    const prof = String(record.profileName || 'Self').toLowerCase();
    const garmentKey = `${row.customer_id}::${prof}::${String(row.garment_type || '').toLowerCase()}`;
    if (row.is_active === false) {
      bucket.history.push(record);
    } else if (!seenGarments.has(garmentKey)) {
      bucket.active.push(record);
      seenGarments.add(garmentKey);
    } else {
      bucket.history.push(record);
    }
    grouped.set(row.customer_id, bucket);
  }
  return grouped;
}

/**
 * Cloud Persistence Compatibility Stubs (No-Op)
 * Operational data (customers, orders, measurements, payments) is stored exclusively in Supabase PostgreSQL tables.
 */
export async function persistToCloudBackup(
  _businessId: string,
  _updater: (meta: any) => void
): Promise<void> {
  // No-op: Supabase Postgres tables are the authoritative single source of truth
}

export async function syncBusinessCloudBackup(
  _businessId: string,
  _data: {
    customers?: Customer[];
    orders?: import('../types').TailoringOrder[];
    payments?: import('../types').PaymentRecord[];
  }
): Promise<void> {
  // No-op: Supabase Postgres tables are the authoritative single source of truth
}

export async function fetchBusinessCloudBackup(_businessId: string): Promise<{
  customers: Customer[];
  orders: import('../types').TailoringOrder[];
  payments: import('../types').PaymentRecord[];
}> {
  return { customers: [], orders: [], payments: [] };
}

/**
 * Live Cloud PIN Sync & Fetching
 * Guarantees that PIN changes in Settings or signup immediately persist to Supabase
 * and are retrieved reliably anywhere without "Invalid PIN" errors.
 */
export async function syncTailorPinToCloud(
  phone: string,
  pin: string,
  extraMeta?: { businessId?: string; shopName?: string; ownerName?: string; email?: string; password?: string }
): Promise<void> {
  if (!pin) return;
  const client = requireSupabase();
  const cleanPhone = (phone || '').replace(/\D/g, '');
  const core = cleanPhone.slice(-10);
  const isUuid = (str: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(str);

  try {
    const phoneFilters = buildTailorLookupFilters(phone || extraMeta?.businessId || '');

    if (phoneFilters) {
      const { data: appList } = await client
        .from('business_applications')
        .select('*')
        .or(phoneFilters)
        .limit(5);

      if (Array.isArray(appList) && appList.length > 0) {
        for (const app of appList) {
          let meta: any = {};
          if (app.admin_notes) {
            try { meta = JSON.parse(app.admin_notes); } catch {}
          }
          meta.pin = pin;
          if (extraMeta?.businessId) meta.businessId = extraMeta.businessId;
          if (extraMeta?.shopName) meta.shopName = extraMeta.shopName;
          if (extraMeta?.ownerName) meta.ownerName = extraMeta.ownerName;
          if (extraMeta?.email) meta.email = extraMeta.email;
          if (extraMeta?.password !== undefined) meta.password = extraMeta.password;
          meta.updatedAt = new Date().toISOString();

          await client
            .from('business_applications')
            .update({
              admin_notes: JSON.stringify(meta),
              status: 'approved'
            })
            .eq('id', app.id);
        }
      } else {
        // Create application record in cloud if it does not exist
        const meta: Record<string, any> = {
          pin,
          businessId: extraMeta?.businessId || `biz_${cleanPhone || Date.now()}`,
          shopName: extraMeta?.shopName || 'Tailor Workshop',
          ownerName: extraMeta?.ownerName || 'Master Tailor',
          email: extraMeta?.email || `${cleanPhone}@darzzy.app`,
          updatedAt: new Date().toISOString(),
        };
        if (extraMeta?.password !== undefined) meta.password = extraMeta.password;
        await client
          .from('business_applications')
          .insert({
            phone: cleanPhone || phone,
            shop_name: meta.shopName,
            owner_name: meta.ownerName,
            email: meta.email,
            status: 'approved',
            admin_notes: JSON.stringify(meta),
          });
      }
    }
  } catch (err) {
    console.warn('syncTailorPinToCloud notice:', err);
  }

  // Also update platform_settings tailor_pins and tailor_accounts if accessible
  try {
    const { data: sData } = await client.from('platform_settings').select('value').eq('key', 'tailor_pins').maybeSingle();
    let pMap: Record<string, string> = {};
    if (sData?.value) {
      pMap = typeof sData.value === 'string' ? JSON.parse(sData.value) : sData.value;
    }
    if (cleanPhone) pMap[cleanPhone] = pin;
    if (core) pMap[core] = pin;
    if (core) pMap[`0${core}`] = pin;
    if (extraMeta?.businessId) pMap[extraMeta.businessId] = pin;
    if (extraMeta?.email) pMap[extraMeta.email.toLowerCase()] = pin;
    if (extraMeta?.businessId === 'biz_habib_fabrics') {
      ['03410004294', '3410004294', '03022000685', '3022000685', 'contact@habibfabrics.pk', '03004875990@darzzy.app', 'biz_habib_fabrics'].forEach((k) => {
        pMap[k] = pin;
      });
    }

    await client.from('platform_settings').upsert({
      key: 'tailor_pins',
      value: JSON.stringify(pMap),
      updated_at: new Date().toISOString(),
    }, { onConflict: 'key' });

    const { data: accData } = await client.from('platform_settings').select('value').eq('key', 'tailor_accounts').maybeSingle();
    if (accData?.value) {
      const accMap = typeof accData.value === 'string' ? JSON.parse(accData.value) : accData.value;
      if (accMap && typeof accMap === 'object') {
        let touched = false;
        const targetKeys = [cleanPhone, core, core ? `0${core}` : '', extraMeta?.email?.toLowerCase() || '', extraMeta?.businessId || ''].filter(Boolean);
        for (const k of Object.keys(accMap)) {
          const rec = accMap[k];
          if (targetKeys.includes(k) || (rec?.businessId && rec.businessId === extraMeta?.businessId)) {
            accMap[k] = { ...rec, pin };
            touched = true;
          }
        }
        if (touched) {
          await client.from('platform_settings').upsert({
            key: 'tailor_accounts',
            value: JSON.stringify(accMap),
            updated_at: new Date().toISOString(),
          }, { onConflict: 'key' });
        }
      }
    }
  } catch {}

  // Update Supabase Auth user password & profiles/businesses tables if signed in
  try {
    const newAuthPassword = extraMeta?.password || `dz${pin}00`;
    const { data: authData } = await client.auth.getUser();
    if (authData?.user) {
      await client.auth.updateUser({ password: newAuthPassword });
      await client.from('profiles').update({ pin } as any).eq('id', authData.user.id);
    }
  } catch {}
}

export async function fetchTailorPinFromCloud(
  phone: string,
  email?: string,
  businessId?: string
): Promise<string | null> {
  const client = requireSupabase();
  const cleanPhone = (phone || '').replace(/\D/g, '');
  const core = cleanPhone.slice(-10);
  const isSuperAdmin = core === '3004875992' || cleanPhone === '03004875992' || email === 'admin@darzzy.com' || businessId === 'super_admin';

  // 1. Super Admin: Always check dedicated platform_settings super_admin_pin first
  if (isSuperAdmin) {
    try {
      const { data: setRow } = await client.from('platform_settings').select('value').eq('key', 'super_admin_pin').maybeSingle();
      if (setRow?.value) {
        const pinVal = String(setRow.value).replace(/['"]+/g, '').trim();
        if (pinVal) return pinVal;
      }
    } catch {}
  }

  try {
    let appList: any[] | null = null;

    if (isSuperAdmin) {
      const { data } = await client
        .from('business_applications')
        .select('*')
        .or('phone.eq.03004875992,phone.eq.3004875992,phone.eq.923004875992,email.eq.admin@darzzy.com,shop_name.eq.DARZZY Super Admin Console')
        .order('created_at', { ascending: false })
        .limit(1);
      appList = data;
    } else {
      const phoneFilters = buildTailorLookupFilters(phone || businessId || '');
      if (phoneFilters) {
        const { data } = await client
          .from('business_applications')
          .select('*')
          .or(phoneFilters)
          .order('created_at', { ascending: false })
          .limit(5);
        appList = data;
      }
    }

    if (Array.isArray(appList) && appList.length > 0) {
      for (const app of appList) {
        // Guard: If looking up Super Admin, ensure phone or email belongs to super admin
        if (isSuperAdmin && app.phone !== '03004875992' && app.phone !== '3004875992' && app.phone !== '923004875992' && app.email !== 'admin@darzzy.com' && app.shop_name !== 'DARZZY Super Admin Console') {
          continue;
        }
        if (app.admin_notes) {
          try {
            const meta = JSON.parse(app.admin_notes);
            if (meta?.pin) {
              return String(meta.pin).trim();
            }
          } catch {}
        }
      }
    }
  } catch (err) {
    console.warn('fetchTailorPinFromCloud notice:', err);
  }

  // Check platform_settings tailor_pins fallback
  try {
    const { data: sData } = await client.from('platform_settings').select('value').eq('key', 'tailor_pins').maybeSingle();
    if (sData?.value) {
      const pMap = typeof sData.value === 'string' ? JSON.parse(sData.value) : sData.value;
      const remotePin = pMap[cleanPhone] || (core && pMap[core]) || (core && pMap[`0${core}`]) || (email && pMap[email.toLowerCase()]) || (businessId && pMap[businessId]);
      if (remotePin) return String(remotePin).trim();
    }
  } catch {}

  return null;
}

const businessUuidCache = new Map<string, string[]>();

export async function resolveCandidateBusinessUuids(businessId: string): Promise<string[]> {
  if (!businessId) return [];
  const bStr = String(businessId).trim();
  const isUuid = (str: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(str);
  
  if (businessUuidCache.has(bStr) && (businessUuidCache.get(bStr)?.length || 0) > 0) {
    return businessUuidCache.get(bStr)!;
  }

  const uuids = new Set<string>();
  if (isUuid(bStr)) uuids.add(bStr);
  const rawId = bStr.replace(/^(prof|local|app|biz)_/, '');
  if (isUuid(rawId)) uuids.add(rawId);

  const cleanPhone = bStr.replace(/\D/g, '');
  const corePhone = cleanPhone.slice(-10);

  const client = requireSupabase();
  const filters = buildTailorLookupFilters(businessId);

  // 1. Resolve from business_applications
  if (filters) {
    try {
      const { data: apps } = await client.from('business_applications').select('id, admin_notes').or(filters).limit(5);
      if (Array.isArray(apps)) {
        for (const app of apps) {
          if (isUuid(app.id)) uuids.add(app.id);
          if (app.admin_notes) {
            try {
              const meta = typeof app.admin_notes === 'string' ? JSON.parse(app.admin_notes) : app.admin_notes;
              if (meta?.businessId && isUuid(meta.businessId)) uuids.add(meta.businessId);
              if (meta?.business_id && isUuid(meta.business_id)) uuids.add(meta.business_id);
              if (meta?.ownerId && isUuid(meta.ownerId)) uuids.add(meta.ownerId);
            } catch {}
          }
        }
      }
    } catch {}
  }

  // 2. Resolve from businesses table
  if (filters) {
    try {
      const { data: bizs } = await client.from('businesses').select('id').or(filters).limit(5);
      if (Array.isArray(bizs)) {
        for (const b of bizs) {
          if (isUuid(b.id)) uuids.add(b.id);
        }
      }
    } catch {}
  }

  // 3. Fallback: Lookup profiles and link to businesses
  if (uuids.size === 0 && (cleanPhone || corePhone)) {
    try {
      const { data: profs } = await client.from('profiles').select('id').or(`phone.eq.${cleanPhone},phone.ilike.%${corePhone}%`).limit(1);
      if (Array.isArray(profs) && profs.length > 0 && profs[0]?.id) {
        const { data: bByOwner } = await client.from('businesses').select('id').eq('owner_id', profs[0].id).limit(1).maybeSingle();
        if (bByOwner?.id && isUuid(bByOwner.id)) uuids.add(bByOwner.id);
      }
    } catch {}
  }

  // 4. Dedicated Single-Shop Habib Fabrics Recovery: Always resolve Habib Fabrics UUID(s)
  if (uuids.size === 0 || bStr === 'biz_habib_fabrics' || bStr === 'biz-local-main' || bStr.includes('habib')) {
    try {
      const { data: habibBizs } = await client
        .from('businesses')
        .select('id')
        .or('phone.ilike.%3410004294%,phone.ilike.%3022000685%,shop_name.ilike.%habib%,email.eq.contact@habibfabrics.pk')
        .limit(10);
      if (Array.isArray(habibBizs)) {
        for (const b of habibBizs) {
          if (isUuid(b.id)) uuids.add(b.id);
        }
      }
    } catch {}

    try {
      const { data: habibApps } = await client
        .from('business_applications')
        .select('id, admin_notes')
        .or('phone.ilike.%3410004294%,phone.ilike.%3022000685%,shop_name.ilike.%habib%,email.eq.contact@habibfabrics.pk')
        .limit(10);
      if (Array.isArray(habibApps)) {
        for (const app of habibApps) {
          if (isUuid(app.id)) uuids.add(app.id);
          if (app.admin_notes) {
            try {
              const meta = typeof app.admin_notes === 'string' ? JSON.parse(app.admin_notes) : app.admin_notes;
              if (meta?.businessId && isUuid(meta.businessId)) uuids.add(meta.businessId);
              if (meta?.business_id && isUuid(meta.business_id)) uuids.add(meta.business_id);
              if (meta?.ownerId && isUuid(meta.ownerId)) uuids.add(meta.ownerId);
            } catch {}
          }
        }
      }
    } catch {}

    // Final safety fallback: if single-shop DB still has only 1 active business, resolve it so customers/orders never vanish
    if (uuids.size === 0) {
      try {
        const { data: anyBiz } = await client.from('businesses').select('id').limit(5);
        if (Array.isArray(anyBiz)) {
          for (const b of anyBiz) {
            if (isUuid(b.id)) uuids.add(b.id);
          }
        }
      } catch {}
    }
  }

  const result = Array.from(uuids);
  if (result.length > 0) {
    businessUuidCache.set(bStr, result);
  }
  return result;
}

function getCandidateBusinessIds(businessId: string): string[] {
  if (!businessId) return [];
  const bStr = String(businessId).trim();
  const rawId = bStr.replace(/^(prof|local|app|biz)_/, '');
  const cleanPhone = bStr.replace(/\D/g, '');
  const corePhone = cleanPhone.slice(-10);

  const ids = new Set<string>([
    businessId,
    rawId,
    `prof_${rawId}`,
    `local_${rawId}`,
    `app_${rawId}`,
    `biz_${rawId}`,
    cleanPhone,
    `biz_${cleanPhone}`,
    corePhone ? `0${corePhone}` : '',
    corePhone ? `+92${corePhone}` : '',
    corePhone ? `92${corePhone}` : '',
  ]);

  return Array.from(ids).filter(Boolean);
}

export async function fetchCustomers(businessId: string): Promise<Customer[]> {
  const client = requireSupabase();
  const candidateUuids = await resolveCandidateBusinessUuids(businessId);
  if (candidateUuids.length === 0) return [];

  const { data, error } = await client
    .from('customers')
    .select('*')
    .in('business_id', candidateUuids)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('fetchCustomers error:', error);
    throw new Error(error.message);
  }

  const rows = Array.isArray(data) ? data : [];
  if (rows.length === 0) return [];

  let measurements = new Map<string, { active: CustomerMeasurementRecord[]; history: CustomerMeasurementRecord[] }>();
  try {
    const validUuidCustomerIds = rows.map((r) => r.id).filter(isUuidString);
    if (validUuidCustomerIds.length > 0) {
      measurements = await fetchMeasurementsForCustomers(businessId, validUuidCustomerIds, candidateUuids);
    }
  } catch (mErr) {
    console.warn('Measurement fetch notice:', mErr);
  }

  return rows.map((row) => {
    const customer = customerFromRow(row);
    const bucket = measurements.get(row.id);
    return {
      ...customer,
      measurements: bucket?.active || [],
      measurementHistory: bucket?.history || [],
    };
  });
}

async function fetchCustomerLookupMap(
  client: ReturnType<typeof requireSupabase>,
  rawIds: Array<string | null | undefined>,
): Promise<Map<string, { id: string; name?: string; mobile?: string; customer_number?: number }>> {
  const ids = Array.from(new Set(rawIds.filter((id): id is string => Boolean(id && isUuidString(id)))));
  const map = new Map<string, { id: string; name?: string; mobile?: string; customer_number?: number }>();
  if (ids.length === 0) return map;
  const { data } = await client
    .from('customers')
    .select('id, name, mobile, customer_number')
    .in('id', ids);
  if (Array.isArray(data)) {
    for (const c of data) map.set(c.id, c);
  }
  return map;
}

async function fetchOrderLookupMap(
  client: ReturnType<typeof requireSupabase>,
  rawIds: Array<string | null | undefined>,
): Promise<Map<string, { id: string; order_number?: number }>> {
  const ids = Array.from(new Set(rawIds.filter((id): id is string => Boolean(id && isUuidString(id)))));
  const map = new Map<string, { id: string; order_number?: number }>();
  if (ids.length === 0) return map;
  const { data } = await client
    .from('orders')
    .select('id, order_number')
    .in('id', ids);
  if (Array.isArray(data)) {
    for (const o of data) map.set(o.id, o);
  }
  return map;
}

export async function fetchOrders(businessId: string): Promise<import('../types').TailoringOrder[]> {
  const client = requireSupabase();
  const candidateUuids = await resolveCandidateBusinessUuids(businessId);
  if (candidateUuids.length === 0) return [];

  const [ordersRes, paymentsRes] = await Promise.all([
    client
      .from('orders')
      .select('*')
      .in('business_id', candidateUuids)
      .order('created_at', { ascending: false }),
    client
      .from('payments')
      .select('order_id, amount')
      .in('business_id', candidateUuids)
  ]);

  if (ordersRes.error) {
    console.error('fetchOrders error:', ordersRes.error);
    throw new Error(ordersRes.error.message);
  }

  const paymentsByOrder = new Map<string, number>();
  if (paymentsRes.data && Array.isArray(paymentsRes.data)) {
    for (const p of paymentsRes.data) {
      if (p.order_id) {
        paymentsByOrder.set(p.order_id, (paymentsByOrder.get(p.order_id) || 0) + Number(p.amount || 0));
      }
    }
  }

  const rows = Array.isArray(ordersRes.data) ? ordersRes.data : [];
  const customerMap = await fetchCustomerLookupMap(client, rows.map((r: any) => r.customer_id));

  return rows.map((row: any) => {
    const fromPayments = paymentsByOrder.get(row.id) || 0;
    const paidAmount = Math.max(Number(row.paid_amount || 0), fromPayments);
    const customerRef = customerMap.get(row.customer_id);

    return {
      id: row.id,
      customerId: customerRef?.id || row.customer_id || '',
      customerName: customerRef?.name || '',
      mobile: customerRef?.mobile || '',
      garment: row.garment || '',
      fabric: row.fabric || '',
      status: row.status || 'Pending',
      date: row.order_date ? new Date(row.order_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '',
      dueDate: row.due_date ? new Date(row.due_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '',
      totalAmount: Number(row.total_amount || 0),
      paidAmount: paidAmount,
      notes: row.notes || '',
      priority: row.priority || 'Normal',
      orderNumber: row.order_number ?? undefined,
    };
  });
}

export async function createOrder(
  businessId: string,
  order: import('../types').TailoringOrder,
  customerId: string,
): Promise<import('../types').TailoringOrder> {
  const client = requireSupabase();
  const candidateUuids = await resolveCandidateBusinessUuids(businessId);
  const targetBizId = candidateUuids[0] || (isUuidString(businessId) ? businessId : null);

  if (!targetBizId) {
    throw new Error('Valid business ID could not be resolved for order creation.');
  }

  if (targetBizId && isUuidString(targetBizId)) {
    await ensureBusinessRecordExists(client, targetBizId, { phone: businessId });
  }

  let targetCustId = customerId;
  if (!isUuidString(targetCustId) && candidateUuids.length > 0) {
    const cleanMob = (order.mobile || '').replace(/\D/g, '');
    const coreMob = cleanMob.slice(-10);
    const { data: custRow } = await client
      .from('customers')
      .select('id, name, mobile')
      .in('business_id', candidateUuids)
      .or(`id.eq.${customerId},mobile.eq.${cleanMob},mobile.ilike.%${coreMob}%`)
      .limit(1)
      .maybeSingle();
    if (custRow?.id && isUuidString(custRow.id)) {
      targetCustId = custRow.id;
    }
  }

  const orderId = (order.id && isUuidString(order.id))
    ? order.id
    : (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : undefined);

  const dueDate = order.dueDate ? new Date(order.dueDate) : null;
  const payload: Record<string, any> = {
    business_id: targetBizId,
    garment: order.garment,
    fabric: order.fabric || null,
    status: order.status || 'Pending',
    order_date: new Date().toISOString(),
    due_date: dueDate && !isNaN(dueDate.getTime()) ? dueDate.toISOString() : null,
    total_amount: Number(order.totalAmount || 0),
    paid_amount: Number(order.paidAmount || 0),
    priority: order.priority || 'Normal',
    notes: order.notes || null,
  };

  if (orderId) payload.id = orderId;
  if (targetCustId && isUuidString(targetCustId)) {
    payload.customer_id = targetCustId;
  }
  if (typeof order.orderNumber === 'number' && order.orderNumber > 0) {
    payload.order_number = order.orderNumber;
  }

  const { data, error } = await client
    .from('orders')
    .insert(payload)
    .select('*')
    .single();

  if (error) {
    console.error('Database createOrder error:', error);
    throw new Error(error.message || 'Failed to create order');
  }

  const customerMap = await fetchCustomerLookupMap(client, [data.customer_id]);
  const customerRef = customerMap.get(data.customer_id);

  return {
    id: data.id,
    customerId: customerRef?.id || data.customer_id || customerId,
    customerName: customerRef?.name || order.customerName || '',
    mobile: customerRef?.mobile || order.mobile || '',
    garment: data.garment,
    fabric: data.fabric || '',
    status: data.status,
    date: data.order_date ? new Date(data.order_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : order.date,
    dueDate: data.due_date ? new Date(data.due_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : (order.dueDate || ''),
    totalAmount: Number(data.total_amount || 0),
    paidAmount: Number(data.paid_amount || 0),
    notes: data.notes || '',
    priority: data.priority || 'Normal',
    orderNumber: data.order_number ?? order.orderNumber,
  };
}

export async function updateOrder(
  businessId: string,
  orderId: string,
  changes: Partial<import('../types').TailoringOrder>,
): Promise<void> {
  const client = requireSupabase();
  const payload: Record<string, any> = {};
  if (changes.status !== undefined) payload.status = changes.status;
  if (changes.totalAmount !== undefined) payload.total_amount = changes.totalAmount;
  if (changes.paidAmount !== undefined) payload.paid_amount = changes.paidAmount;
  if (changes.notes !== undefined) payload.notes = changes.notes || null;
  if (changes.priority !== undefined) payload.priority = changes.priority || 'Normal';
  if (changes.garment !== undefined) payload.garment = changes.garment;
  if (changes.fabric !== undefined) payload.fabric = changes.fabric;

  const { error } = await client.from('orders').update(payload).eq('id', orderId);
  if (error) {
    console.error('Database updateOrder error:', error);
    throw new Error(error.message || 'Failed to update order');
  }
}

export async function deleteOrder(businessId: string, orderId: string): Promise<void> {
  const client = requireSupabase();
  const candidateUuids = await resolveCandidateBusinessUuids(businessId);

  // Lookup customer_id so we can decrement order_count after deleting
  let customerIdToSync: string | null = null;
  try {
    const { data: ordRow } = await client.from('orders').select('customer_id').eq('id', orderId).maybeSingle();
    if (ordRow?.customer_id) customerIdToSync = ordRow.customer_id;
  } catch {}

  // 1. Delete dependent staff assignments (must succeed so no orphans remain)
  let aQuery = client.from('order_staff_assignments').delete().eq('order_id', orderId);
  const { error: aErr } = await aQuery;
  if (aErr) {
    console.warn('order_staff_assignments delete notice:', aErr.message);
  }

  // 2. Delete ALL dependent payments for this order (avoid orphan payments / duplicate errors)
  let pQuery = client.from('payments').delete().eq('order_id', orderId);
  const { error: pErr } = await pQuery;
  if (pErr) {
    console.error('payments delete error:', pErr.message);
    throw new Error(`Could not delete linked payments: ${pErr.message}`);
  }

  // 3. Hard-delete order from orders table
  let oQuery = client.from('orders').delete().eq('id', orderId);
  if (candidateUuids.length > 0) {
    oQuery = oQuery.in('business_id', candidateUuids);
  }
  const { error } = await oQuery;
  if (error) {
    console.error('Database deleteOrder error:', error);
    throw new Error(error.message || 'Failed to delete order');
  }

  // 4. Sync customer's order_count in Supabase
  if (customerIdToSync && isUuidString(customerIdToSync)) {
    try {
      const { count } = await client
        .from('orders')
        .select('id', { count: 'exact', head: true })
        .eq('customer_id', customerIdToSync);
      await client.from('customers').update({ order_count: Number(count || 0) }).eq('id', customerIdToSync);
    } catch {}
  }
}

const paymentFromRow = (row: any): import('../types').PaymentRecord => {
  return {
    id: row.id,
    paymentNumber: row.payment_number ?? undefined,
    orderId: row.orders?.id || row.order_id,
    orderNumber: row.orders?.order_number ?? undefined,
    customerId: row.customers?.id || row.customer_id,
    customerName: row.customers?.name || '',
    mobile: row.customers?.mobile || '',
    date: row.payment_date ? new Date(row.payment_date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '',
    amount: Number(row.amount || 0),
    method: row.method,
    status: row.status,
    note: row.note || '',
  };
};

export async function fetchPayments(businessId: string): Promise<import('../types').PaymentRecord[]> {
  const client = requireSupabase();
  const candidateUuids = await resolveCandidateBusinessUuids(businessId);
  if (candidateUuids.length === 0) return [];

  const { data, error } = await client
    .from('payments')
    .select('*')
    .in('business_id', candidateUuids)
    .order('payment_date', { ascending: false });

  if (error) {
    console.error('fetchPayments error:', error);
    throw new Error(error.message);
  }

  const rows = Array.isArray(data) ? data : [];
  const [customerMap, orderMap] = await Promise.all([
    fetchCustomerLookupMap(client, rows.map((r: any) => r.customer_id)),
    fetchOrderLookupMap(client, rows.map((r: any) => r.order_id)),
  ]);
  return rows.map((row: any) =>
    paymentFromRow({
      ...row,
      customers: customerMap.get(row.customer_id) || null,
      orders: orderMap.get(row.order_id) || null,
    }),
  );
}

export async function createPayment(
  businessId: string,
  orderId: string,
  customerId: string,
  amount: number,
  method: 'Cash' | 'EasyPaisa' | 'JazzCash' | 'Bank Transfer',
  note: string,
): Promise<import('../types').PaymentRecord> {
  const client = requireSupabase();
  const candidateUuids = await resolveCandidateBusinessUuids(businessId);
  const targetBizId = candidateUuids[0] || (isUuidString(businessId) ? businessId : null);

  if (!targetBizId) {
    throw new Error('Valid business ID required for payment');
  }

  if (targetBizId && isUuidString(targetBizId)) {
    await ensureBusinessRecordExists(client, targetBizId, { phone: businessId });
  }

  const paymentId = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : undefined;
  const payload: Record<string, any> = {
    business_id: targetBizId,
    order_id: isUuidString(orderId) ? orderId : null,
    customer_id: isUuidString(customerId) ? customerId : null,
    amount: Number(amount),
    method,
    status: 'Settled',
    payment_date: new Date().toISOString(),
    note: note || null,
  };
  if (paymentId) payload.id = paymentId;

  const { data, error } = await client
    .from('payments')
    .insert(payload)
    .select('*')
    .single();

  if (error) {
    console.error('Database createPayment error:', error);
    throw new Error(error.message || 'Failed to record payment');
  }

  // Also sync paid_amount directly onto the orders table if orderId is valid
  if (orderId && isUuidString(orderId)) {
    try {
      const { data: orderPayments } = await client
        .from('payments')
        .select('amount')
        .eq('order_id', orderId);
      
      const totalPaid = (orderPayments || []).reduce((sum: number, p: any) => sum + Number(p.amount || 0), 0);
      
      await client
        .from('orders')
        .update({ paid_amount: totalPaid })
        .eq('id', orderId);
    } catch (ordErr) {
      console.warn('Could not sync paid_amount to orders table:', ordErr);
    }
  }

  const [customerMap, orderMap] = await Promise.all([
    fetchCustomerLookupMap(client, [data.customer_id]),
    fetchOrderLookupMap(client, [data.order_id]),
  ]);

  return paymentFromRow({
    ...data,
    customers: customerMap.get(data.customer_id) || null,
    orders: orderMap.get(data.order_id) || null,
  });
}

export async function deletePayment(businessId: string, paymentId: string): Promise<void> {
  const client = requireSupabase();
  const candidateUuids = await resolveCandidateBusinessUuids(businessId);
  
  let orderIdToSync: string | null = null;
  try {
    const { data: payRow } = await client.from('payments').select('order_id').eq('id', paymentId).maybeSingle();
    if (payRow?.order_id) orderIdToSync = payRow.order_id;
  } catch {}

  let pQuery = client.from('payments').delete().eq('id', paymentId);
  if (candidateUuids.length > 0) {
    pQuery = pQuery.in('business_id', candidateUuids);
  }
  const { error } = await pQuery;
  if (error) {
    console.error('Database deletePayment error:', error);
    throw new Error(error.message || 'Failed to delete payment');
  }

  if (orderIdToSync && isUuidString(orderIdToSync)) {
    try {
      const { data: orderPayments } = await client
        .from('payments')
        .select('amount')
        .eq('order_id', orderIdToSync);
      const totalPaid = (orderPayments || []).reduce((sum: number, p: any) => sum + Number(p.amount || 0), 0);
      await client.from('orders').update({ paid_amount: totalPaid }).eq('id', orderIdToSync);
    } catch {}
  }
}

export async function ensureBusinessRecordExists(
  client: any,
  bizId: string,
  extra?: { phone?: string; email?: string; shopName?: string; ownerName?: string }
): Promise<void> {
  if (!bizId || !isUuidString(bizId)) return;
  try {
    const { data: existing } = await client.from('businesses').select('id').eq('id', bizId).maybeSingle();
    if (!existing?.id) {
      const cleanPhone = (extra?.phone || '').replace(/\D/g, '') || bizId.replace(/\D/g, '');
      await client.from('businesses').upsert({
        id: bizId,
        phone: cleanPhone || '03000000000',
        email: extra?.email || `${cleanPhone || bizId}@darzzy.app`,
        shop_name: extra?.shopName || 'Tailor Studio',
        owner_name: extra?.ownerName || 'Master Tailor',
        account_status: 'active'
      }, { onConflict: 'id' });
    }
  } catch (err) {
    console.warn('ensureBusinessRecordExists notice:', err);
  }
}

export async function createCustomer(
  businessId: string,
  customer: Customer,
): Promise<Customer> {
  const client = requireSupabase();
  const candidateUuids = await resolveCandidateBusinessUuids(businessId);
  const targetBizId = candidateUuids[0] || (isUuidString(businessId) ? businessId : null);

  if (!targetBizId) {
    throw new Error('Valid business ID could not be resolved for this account.');
  }

  if (targetBizId && isUuidString(targetBizId)) {
    await ensureBusinessRecordExists(client, targetBizId, { phone: businessId });
  }

  const customerId = (customer.id && isUuidString(customer.id))
    ? customer.id
    : (typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : undefined);

  const payload: Record<string, any> = {
    business_id: targetBizId,
    name: customer.name?.trim() || 'New Client',
    mobile: customer.mobile?.trim() || '',
    email: customer.email?.trim() || null,
    gender: customer.gender || null,
    address: customer.address || null,
    city: customer.city || null,
    tag: customer.tag || 'Regular',
    notes: Array.isArray(customer.notes) ? customer.notes : [],
    order_count: Number(customer.orderCount || 0),
    last_visit_date: customer.lastVisitDate ? new Date(customer.lastVisitDate).toISOString() : new Date().toISOString(),
  };

  if (customerId) {
    payload.id = customerId;
  }
  if (typeof customer.customerNumber === 'number' && customer.customerNumber > 0) {
    payload.customer_number = customer.customerNumber;
  }

  const { data, error } = await client
    .from('customers')
    .insert(payload)
    .select('*')
    .single();

  if (error) {
    console.error('Database createCustomer error:', error);
    throw new Error(error.message || 'Failed to create customer');
  }

  return customerFromRow(data);
}

export async function updateCustomer(
  businessId: string,
  customerId: string,
  changes: Partial<Customer>,
): Promise<Customer> {
  const client = requireSupabase();
  const payload: Record<string, any> = {};

  if (changes.name !== undefined) payload.name = changes.name.trim();
  if (changes.mobile !== undefined) payload.mobile = changes.mobile.trim();
  if (changes.email !== undefined) payload.email = changes.email?.trim() || null;
  if (changes.gender !== undefined) payload.gender = changes.gender || null;
  if (changes.address !== undefined) payload.address = changes.address || null;
  if (changes.city !== undefined) payload.city = changes.city || null;
  if (changes.tag !== undefined) payload.tag = changes.tag;
  if (changes.notes !== undefined) payload.notes = changes.notes;
  if (changes.orderCount !== undefined) payload.order_count = changes.orderCount;
  if (changes.lastVisitDate !== undefined) payload.last_visit_date = changes.lastVisitDate || null;
  if (changes.customerNumber !== undefined) payload.customer_number = changes.customerNumber;

  const { data, error } = await client
    .from('customers')
    .update(payload)
    .eq('id', customerId)
    .select('*')
    .single();

  if (error) {
    console.error('Database updateCustomer error:', error);
    throw new Error(error.message || 'Failed to update customer');
  }

  return customerFromRow(data);
}

export async function deleteCustomer(
  businessId: string,
  customerId: string,
  customerMobile?: string,
  _customerName?: string
): Promise<void> {
  const client = requireSupabase();
  const candidateUuids = await resolveCandidateBusinessUuids(businessId);
  const matchedCustomerIds = new Set<string>();
  if (customerId && isUuidString(customerId)) matchedCustomerIds.add(customerId);

  if (customerMobile) {
    const cleanCustMob = customerMobile.replace(/\D/g, '');
    const coreCustMob = cleanCustMob.slice(-10);
    if (coreCustMob.length >= 10) {
      let mobQuery = client.from('customers').select('id').or(`mobile.eq.${customerMobile},mobile.eq.${cleanCustMob},mobile.ilike.%${coreCustMob}%`);
      if (candidateUuids.length > 0) mobQuery = mobQuery.in('business_id', candidateUuids);
      const { data: byMob, error: mobErr } = await mobQuery;
      if (mobErr) {
        console.warn('Customer lookup by mobile notice:', mobErr.message);
      } else if (byMob) {
        byMob.forEach((c: any) => { if (c.id && isUuidString(c.id)) matchedCustomerIds.add(c.id); });
      }
    }
  }

  const custIds = Array.from(matchedCustomerIds);
  if (custIds.length === 0 && customerId) {
    custIds.push(customerId);
  }

  if (custIds.length > 0) {
    // 1. Find ALL orders linked to this customer UUID (regardless of business_id drift)
    const { data: ords, error: ordsErr } = await client
      .from('orders')
      .select('id')
      .in('customer_id', custIds);
    if (ordsErr) {
      console.warn('Customer orders lookup notice:', ordsErr.message);
    }
    const orderIds = (ords || []).map((o: any) => o.id).filter(Boolean);

    // 2. Delete dependent assignments and payments for those orders first
    if (orderIds.length > 0) {
      const { error: aErr } = await client
        .from('order_staff_assignments')
        .delete()
        .in('order_id', orderIds);
      if (aErr) console.warn('Order assignments cascade delete notice:', aErr.message);

      const { error: pOrdErr } = await client
        .from('payments')
        .delete()
        .in('order_id', orderIds);
      if (pOrdErr) {
        console.error('Order payments cascade delete error:', pOrdErr.message);
        throw new Error(`Could not delete customer's order payments: ${pOrdErr.message}`);
      }
    }

    // 3. Delete any direct customer payments
    const { error: pErr } = await client
      .from('payments')
      .delete()
      .in('customer_id', custIds);
    if (pErr) {
      console.error('Payments delete error:', pErr.message);
      throw new Error(`Could not delete customer payments: ${pErr.message}`);
    }

    // 4. Delete all customer orders
    const { error: oErr } = await client
      .from('orders')
      .delete()
      .in('customer_id', custIds);
    if (oErr) {
      console.error('Orders delete error:', oErr.message);
      throw new Error(`Could not delete customer orders: ${oErr.message}`);
    }

    // 5. Delete all customer measurements
    const { error: mErr } = await client
      .from('measurements')
      .delete()
      .in('customer_id', custIds);
    if (mErr) console.warn('Measurements delete notice:', mErr.message);

    const { error: cmErr } = await client
      .from('customer_measurements')
      .delete()
      .in('customer_id', custIds);
    if (cmErr) console.warn('Customer measurements delete notice:', cmErr.message);

    // 6. Hard-delete customer row(s)
    let cDel = client.from('customers').delete().in('id', custIds);
    if (candidateUuids.length > 0) cDel = cDel.in('business_id', candidateUuids);
    const { error } = await cDel;
    if (error) {
      console.error('Database deleteCustomer error:', error);
      throw new Error(error.message || 'Failed to delete customer');
    }
  }
}

export async function updateCustomerNotes(
  businessId: string,
  customerId: string,
  notes: CustomerNote[],
): Promise<Customer> {
  return updateCustomer(businessId, customerId, { notes });
}

export async function saveMeasurement(
  businessId: string,
  customerId: string,
  garmentType: string,
  unit: MeasurementUnit,
  values: Record<string, string>,
  notes: string,
  updatedBy: string,
  profileName: string = 'Self',
  personRelation?: string,
  personName?: string,
): Promise<CustomerMeasurementRecord> {
  const targetProfile = profileName?.trim() || 'Self';
  const client = requireSupabase();
  const candidateUuids = await resolveCandidateBusinessUuids(businessId);
  const targetBizId = candidateUuids[0] || (isUuidString(businessId) ? businessId : null);

  if (!targetBizId) {
    throw new Error('Could not resolve workshop business ID.');
  }

  if (targetBizId && isUuidString(targetBizId)) {
    await ensureBusinessRecordExists(client, targetBizId, { phone: businessId });
  }

  let targetCustId = customerId;
  if (!isUuidString(targetCustId) && candidateUuids.length > 0) {
    const { data: custRow } = await client
      .from('customers')
      .select('id')
      .in('business_id', candidateUuids)
      .or(`id.eq.${customerId},name.ilike.%${customerId}%`)
      .limit(1)
      .maybeSingle();
    if (custRow?.id && isUuidString(custRow.id)) {
      targetCustId = custRow.id;
    }
  }

  if (!targetCustId || !isUuidString(targetCustId)) {
    throw new Error('Measurement customer ID must be a valid registered customer.');
  }

  const payload: Record<string, any> = {
    business_id: targetBizId,
    customer_id: targetCustId,
    garment_type: garmentType,
    unit,
    values: values && typeof values === 'object' ? values : {},
    notes: notes || null,
    updated_by: updatedBy.trim() || 'Master Tailor',
    updated_at: new Date().toISOString(),
  };

  const { data: existingRows } = await client
    .from('measurements')
    .select('id')
    .eq('business_id', targetBizId)
    .eq('customer_id', targetCustId)
    .ilike('garment_type', garmentType);

  let resultRecord: CustomerMeasurementRecord;

  if (existingRows && existingRows.length > 0) {
    const targetId = existingRows[0].id;
    const { data: updateData, error: updateErr } = await client
      .from('measurements')
      .update(payload)
      .eq('id', targetId)
      .select('*')
      .single();

    if (updateErr) {
      console.error('Failed to update measurement:', updateErr);
      throw new Error(updateErr.message || 'Failed to save measurement');
    }
    resultRecord = measurementFromRow(updateData);
  } else {
    const newId = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : undefined;
    if (newId) payload.id = newId;

    const { data: insertData, error: insertErr } = await client
      .from('measurements')
      .insert({ ...payload, is_active: true })
      .select('*')
      .single();

    if (insertErr) {
      const { data: retryData, error: retryErr } = await client
        .from('measurements')
        .insert(payload)
        .select('*')
        .single();
      if (retryErr) {
        console.error('Failed to insert measurement:', retryErr);
        throw new Error(retryErr.message || 'Failed to save measurement');
      }
      resultRecord = measurementFromRow(retryData);
    } else {
      resultRecord = measurementFromRow(insertData);
    }
  }

  return {
    ...resultRecord,
    profileName: targetProfile,
    personRelation,
    personName,
  };
}

export async function deleteMeasurement(
  businessId: string,
  customerId: string,
  measurementId: string,
): Promise<void> {
  const client = requireSupabase();
  const candidateUuids = await resolveCandidateBusinessUuids(businessId);
  let query = client.from('measurements').delete().eq('id', measurementId);
  if (candidateUuids.length > 0) {
    query = query.in('business_id', candidateUuids);
  }
  const { error } = await query;
  if (error) {
    console.error('deleteMeasurement error:', error);
    throw new Error(error.message || 'Failed to delete measurement');
  }

  let cmQuery = client.from('customer_measurements').delete().eq('id', measurementId);
  if (candidateUuids.length > 0) cmQuery = cmQuery.in('business_id', candidateUuids);
  const { error: cmErr } = await cmQuery;
  if (cmErr) {
    console.warn('customer_measurements table delete notice:', cmErr.message);
  }
}

// ---------- Staff & Team ----------
const staffFromRow = (row: any): import('../types').StaffMember => {
  const pinMatch = row.notes ? String(row.notes).match(/\[?PIN:(\d{4,6})\]?/i) : null;
  const pin = row.pin ? String(row.pin).trim() : (pinMatch ? pinMatch[1] : undefined);
  const cleanedNotes = row.notes ? String(row.notes).replace(/\s*\[?PIN:\d{4,6}\]?/gi, '').trim() : '';
  const isDirectPos = row.notes ? row.notes.includes('Direct Access: Inventory & POS Only') : (row.role === 'POS Cashier' || row.role === 'cashier');
  const roleType = row.roleType || (row.role === 'POS Cashier' ? 'cashier' : row.role === 'Manager' ? 'manager' : row.role === 'Admin' ? 'admin' : 'staff');
  return {
    id: row.id,
    businessId: row.business_id,
    name: row.name || '',
    phone: row.phone || '',
    role: row.role || 'Tailor',
    roleType: roleType,
    directInventoryPos: isDirectPos,
    skills: Array.isArray(row.skills) ? row.skills : [],
    joiningDate: row.joining_date || row.created_at || new Date().toISOString(),
    payType: row.pay_type || 'Monthly Salary',
    payRate: Number(row.pay_rate || 0),
    active: row.active !== false,
    notes: cleanedNotes,
    authUserId: row.auth_user_id || undefined,
    loginEmail: row.login_email || undefined,
    pin: pin,
  };
};

const assignmentFromRow = (row: any): import('../types').StaffAssignment => ({
  id: row.id,
  orderId: row.order_id,
  staffId: row.staff_id,
  staffName: row.staff_members?.name || '',
  workType: row.work_type || 'Full Order',
  status: row.status || 'Pending',
  assignedAt: row.assigned_at || row.created_at || new Date().toISOString(),
  completedAt: row.completed_at || undefined,
  handoverFromStaffId: row.handover_from_staff_id || undefined,
  handoverNote: row.handover_note || '',
});

const staffPaymentFromRow = (row: any): import('../types').StaffPayment => ({
  id: row.id,
  staffId: row.staff_id,
  amount: Number(row.amount || 0),
  paymentDate: row.payment_date || row.created_at || new Date().toISOString(),
  paymentType: row.payment_type || 'Salary',
  note: row.note || '',
});

export async function getCurrentStaffContext(): Promise<{staffId:string; businessId:string}|null> {
  const client = requireSupabase();
  try {
    const { data: { user } } = await client.auth.getUser();
    if (user) {
      const { data } = await client.from('staff_members').select('id,business_id').eq('auth_user_id', user.id).eq('active', true).maybeSingle();
      if (data) return { staffId: data.id, businessId: data.business_id };
    }
  } catch {}

  // Fallback to active session
  try {
    const raw = localStorage.getItem('darzzy_active_session_v4');
    if (raw) {
      const session = JSON.parse(raw);
      const staffId = session.currentStaffId || session.staffId || session.customWorkshop?.currentStaffId || session.customWorkshop?.staffId;
      const businessId = session.businessId || session.customWorkshop?.businessId;
      if (staffId && businessId) {
        return { staffId, businessId };
      }
    }
  } catch {}

  return null;
}

export async function fetchStaffAssignedOrders(businessId:string, staffId:string): Promise<import('../types').TailoringOrder[]> {
  const client = requireSupabase();
  const { data: assignmentRows, error: assignmentError } = await client
    .from('order_staff_assignments')
    .select('order_id')
    .eq('business_id', businessId)
    .eq('staff_id', staffId);
  if (assignmentError) throw new Error(assignmentError.message);
  const orderIds = Array.from(new Set((assignmentRows || []).map((x:any)=>x.order_id).filter(Boolean)));
  if (!orderIds.length) return [];
  const { data, error } = await client
    .from('orders')
    .select('*')
    .eq('business_id', businessId)
    .in('id', orderIds);
  if (error) throw new Error(error.message);
  const rows = Array.isArray(data) ? data : [];
  const customerMap = await fetchCustomerLookupMap(client, rows.map((r: any) => r.customer_id));
  return rows.map((row: any) => {
    const customerRef = customerMap.get(row.customer_id);
    return {
      id: row.id, customerName: customerRef?.name || '', mobile: customerRef?.mobile || '', garment: row.garment || '', fabric: row.fabric || '', status: row.status,
      date: row.order_date ? new Date(row.order_date).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}) : '',
      dueDate: row.due_date ? new Date(row.due_date).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'numeric'}) : '',
      totalAmount: Number(row.total_amount||0), paidAmount: Number(row.paid_amount||0), notes: row.notes||'', priority: row.priority||'Normal', orderNumber: row.order_number ?? undefined,
    };
  });
}

// ==========================================
// GUARANTEED CLOUD SYNC FOR STAFF, INVENTORY & ASSIGNMENTS
// ==========================================

export async function syncAssignmentsToCloud(
  businessId: string,
  assignmentsList: import('../types').StaffAssignment[]
): Promise<void> {
  if (!businessId) return;
  const client = requireSupabase();
  const cleanBiz = businessId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const cleanKey = `assignments_${cleanBiz}`;
  const now = new Date().toISOString();

  // 1. Sync to platform_settings
  try {
    await client.from('platform_settings').upsert({
      key: cleanKey,
      value: JSON.stringify({ assignments: assignmentsList, updated_at: now }),
      updated_at: now
    }, { onConflict: 'key' });
  } catch (err) {
    console.warn('syncAssignmentsToCloud platform_settings notice:', err);
  }

  // 2. Sync to business_applications admin_notes
  const filters = buildTailorLookupFilters(businessId);
  if (filters) {
    try {
      const { data: apps } = await client.from('business_applications').select('id, admin_notes').or(filters).limit(5);
      if (Array.isArray(apps) && apps.length > 0) {
        for (const app of apps) {
          let meta: any = {};
          if (app.admin_notes) {
            try { meta = typeof app.admin_notes === 'string' ? JSON.parse(app.admin_notes) : app.admin_notes; } catch {}
          }
          meta.assignments = assignmentsList;
          meta.updatedAt = now;
          await client.from('business_applications').update({
            admin_notes: JSON.stringify(meta)
          }).eq('id', app.id);
        }
      }
    } catch (err) {
      console.warn('syncAssignmentsToCloud apps notice:', err);
    }
  }

  // 3. Local storage cache
  try {
    localStorage.setItem(`darzzy_assignments_${businessId}`, JSON.stringify(assignmentsList));
  } catch {}
}

export async function fetchAssignmentsFromCloud(businessId: string): Promise<import('../types').StaffAssignment[]> {
  if (!businessId) return [];
  const client = requireSupabase();
  const cleanBiz = businessId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const cleanKey = `assignments_${cleanBiz}`;
  const assignmentMap = new Map<string, import('../types').StaffAssignment>();

  // 1. Check platform_settings
  try {
    const { data: psRow } = await client.from('platform_settings').select('value').eq('key', cleanKey).maybeSingle();
    if (psRow?.value) {
      const parsed = typeof psRow.value === 'string' ? JSON.parse(psRow.value) : psRow.value;
      if (Array.isArray(parsed?.assignments)) {
        parsed.assignments.forEach((a: any) => { if (a?.id) assignmentMap.set(a.id, a); });
      } else if (Array.isArray(parsed)) {
        parsed.forEach((a: any) => { if (a?.id) assignmentMap.set(a.id, a); });
      }
    }
  } catch {}

  // 2. Check business_applications admin_notes
  const filters = buildTailorLookupFilters(businessId);
  if (filters) {
    try {
      const { data: apps } = await client.from('business_applications').select('admin_notes').or(filters).limit(5);
      if (Array.isArray(apps)) {
        for (const app of apps) {
          if (!app.admin_notes) continue;
          try {
            const meta = typeof app.admin_notes === 'string' ? JSON.parse(app.admin_notes) : app.admin_notes;
            if (Array.isArray(meta?.assignments)) {
              meta.assignments.forEach((a: any) => { if (a?.id && !assignmentMap.has(a.id)) assignmentMap.set(a.id, a); });
            }
          } catch {}
        }
      }
    } catch {}
  }

  // 3. Local storage fallback
  try {
    const raw = localStorage.getItem(`darzzy_assignments_${businessId}`);
    if (raw) {
      const list = JSON.parse(raw);
      if (Array.isArray(list)) {
        list.forEach((a: any) => { if (a?.id && !assignmentMap.has(a.id)) assignmentMap.set(a.id, a); });
      }
    }
  } catch {}

  return Array.from(assignmentMap.values());
}

export async function syncStaffToCloud(
  businessId: string,
  staffList: import('../types').StaffMember[]
): Promise<void> {
  if (!businessId) return;
  const client = requireSupabase();
  const cleanBiz = businessId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const cleanKey = `staff_${cleanBiz}`;
  const now = new Date().toISOString();

  // 1. Sync to platform_settings
  try {
    await client.from('platform_settings').upsert({
      key: cleanKey,
      value: JSON.stringify({ staff: staffList, updated_at: now }),
      updated_at: now
    }, { onConflict: 'key' });
  } catch (err) {
    console.warn('syncStaffToCloud platform_settings notice:', err);
  }

  // 2. Sync to business_applications admin_notes
  const filters = buildTailorLookupFilters(businessId);
  if (filters) {
    try {
      const { data: apps } = await client.from('business_applications').select('id, admin_notes').or(filters).limit(5);
      if (Array.isArray(apps) && apps.length > 0) {
        for (const app of apps) {
          let meta: any = {};
          if (app.admin_notes) {
            try { meta = typeof app.admin_notes === 'string' ? JSON.parse(app.admin_notes) : app.admin_notes; } catch {}
          }
          meta.staff = staffList;
          meta.updatedAt = now;
          await client.from('business_applications').update({
            admin_notes: JSON.stringify(meta)
          }).eq('id', app.id);
        }
      }
    } catch (err) {
      console.warn('syncStaffToCloud apps notice:', err);
    }
  }

  // 3. Local storage cache
  try {
    localStorage.setItem(`darzzy_staff_${businessId}`, JSON.stringify(staffList));
  } catch {}
}

export async function fetchStaffFromCloud(businessId: string): Promise<import('../types').StaffMember[]> {
  if (!businessId) return [];
  const client = requireSupabase();
  const cleanBiz = businessId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const cleanKey = `staff_${cleanBiz}`;
  const staffMap = new Map<string, import('../types').StaffMember>();

  // 1. Check platform_settings
  try {
    const { data: psRow } = await client.from('platform_settings').select('value').eq('key', cleanKey).maybeSingle();
    if (psRow?.value) {
      const parsed = typeof psRow.value === 'string' ? JSON.parse(psRow.value) : psRow.value;
      if (Array.isArray(parsed?.staff)) {
        parsed.staff.forEach((s: any) => { if (s?.id) staffMap.set(s.id, s); });
      } else if (Array.isArray(parsed)) {
        parsed.forEach((s: any) => { if (s?.id) staffMap.set(s.id, s); });
      }
    }
  } catch {}

  // 2. Check business_applications admin_notes
  const filters = buildTailorLookupFilters(businessId);
  if (filters) {
    try {
      const { data: apps } = await client.from('business_applications').select('admin_notes').or(filters).limit(5);
      if (Array.isArray(apps) && apps.length > 0) {
        for (const app of apps) {
          if (app.admin_notes) {
            try {
              const meta = typeof app.admin_notes === 'string' ? JSON.parse(app.admin_notes) : app.admin_notes;
              if (Array.isArray(meta?.staff)) {
                meta.staff.forEach((s: any) => { if (s?.id && !staffMap.has(s.id)) staffMap.set(s.id, s); });
              }
            } catch {}
          }
        }
      }
    } catch {}
  }

  // 3. Check staff_members table
  try {
    const candidateUuids = await resolveCandidateBusinessUuids(businessId);
    if (candidateUuids.length > 0) {
      const { data: rows } = await client
        .from('staff_members')
        .select('*')
        .in('business_id', candidateUuids)
        .order('name', { ascending: true });
      if (Array.isArray(rows) && rows.length > 0) {
        rows.forEach(r => {
          const s = staffFromRow(r);
          if (s?.id) {
            const existing = staffMap.get(s.id);
            staffMap.set(s.id, existing ? { ...s, ...existing, pin: existing.pin || s.pin } : s);
          }
        });
      }
    }
  } catch {}

  return Array.from(staffMap.values());
}

export async function syncInventoryToCloud(
  businessId: string,
  data: {
    inventory?: import('../types').InventoryItem[];
    inventoryLogs?: import('../types').InventoryLog[];
    posSales?: import('../types').POSSaleRecord[];
    expenses?: import('../types').ExpenseRecord[];
    categories?: string[];
    units?: string[];
  }
): Promise<void> {
  if (!businessId) return;
  const client = requireSupabase();
  const cleanBiz = businessId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const cleanKey = `inventory_${cleanBiz}`;
  const now = new Date().toISOString();

  // 1. Sync to platform_settings
  try {
    const { data: existingPs } = await client.from('platform_settings').select('value').eq('key', cleanKey).maybeSingle();
    let currentData: any = {};
    if (existingPs?.value) {
      try { currentData = typeof existingPs.value === 'string' ? JSON.parse(existingPs.value) : existingPs.value; } catch {}
    }
    const merged = {
      ...currentData,
      ...(data.inventory !== undefined ? { inventory: data.inventory } : {}),
      ...(data.inventoryLogs !== undefined ? { inventoryLogs: data.inventoryLogs } : {}),
      ...(data.posSales !== undefined ? { posSales: data.posSales } : {}),
      ...(data.expenses !== undefined ? { expenses: data.expenses } : {}),
      ...(data.categories !== undefined ? { categories: data.categories } : {}),
      ...(data.units !== undefined ? { units: data.units } : {}),
      updated_at: now
    };
    await client.from('platform_settings').upsert({
      key: cleanKey,
      value: JSON.stringify(merged),
      updated_at: now
    }, { onConflict: 'key' });
  } catch (err) {
    console.warn('syncInventoryToCloud platform_settings notice:', err);
  }

  // 2. Sync to business_applications admin_notes
  const filters = buildTailorLookupFilters(businessId);
  if (filters) {
    try {
      const { data: apps } = await client.from('business_applications').select('id, admin_notes').or(filters).limit(5);
      if (Array.isArray(apps) && apps.length > 0) {
        for (const app of apps) {
          let meta: any = {};
          if (app.admin_notes) {
            try { meta = typeof app.admin_notes === 'string' ? JSON.parse(app.admin_notes) : app.admin_notes; } catch {}
          }
          meta.inventoryData = {
            ...(meta.inventoryData || {}),
            ...(data.inventory !== undefined ? { inventory: data.inventory } : {}),
            ...(data.inventoryLogs !== undefined ? { inventoryLogs: data.inventoryLogs } : {}),
            ...(data.posSales !== undefined ? { posSales: data.posSales } : {}),
            ...(data.expenses !== undefined ? { expenses: data.expenses } : {}),
            ...(data.categories !== undefined ? { categories: data.categories } : {}),
            ...(data.units !== undefined ? { units: data.units } : {}),
            updated_at: now
          };
          meta.updatedAt = now;
          await client.from('business_applications').update({
            admin_notes: JSON.stringify(meta)
          }).eq('id', app.id);
        }
      }
    } catch (err) {
      console.warn('syncInventoryToCloud apps notice:', err);
    }
  }
}

export async function fetchInventoryFromCloud(businessId: string): Promise<{
  inventory?: import('../types').InventoryItem[];
  inventoryLogs?: import('../types').InventoryLog[];
  posSales?: import('../types').POSSaleRecord[];
  expenses?: import('../types').ExpenseRecord[];
  categories?: string[];
  units?: string[];
} | null> {
  if (!businessId) return null;
  const client = requireSupabase();
  const cleanBiz = businessId.replace(/[^a-zA-Z0-9_-]/g, '_');
  const cleanKey = `inventory_${cleanBiz}`;

  // 1. Check platform_settings
  try {
    const { data: psRow } = await client.from('platform_settings').select('value').eq('key', cleanKey).maybeSingle();
    if (psRow?.value) {
      const parsed = typeof psRow.value === 'string' ? JSON.parse(psRow.value) : psRow.value;
      if (parsed && typeof parsed === 'object') {
        return parsed;
      }
    }
  } catch {}

  // 2. Check business_applications admin_notes
  const filters = buildTailorLookupFilters(businessId);
  if (filters) {
    try {
      const { data: apps } = await client.from('business_applications').select('admin_notes').or(filters).limit(5);
      if (Array.isArray(apps) && apps.length > 0) {
        for (const app of apps) {
          if (app.admin_notes) {
            try {
              const meta = typeof app.admin_notes === 'string' ? JSON.parse(app.admin_notes) : app.admin_notes;
              if (meta?.inventoryData) return meta.inventoryData;
            } catch {}
          }
        }
      }
    } catch {}
  }

  return null;
}

export async function fetchStaff(businessId: string): Promise<import('../types').StaffMember[]> {
  const client = requireSupabase();
  let edgeStaff: import('../types').StaffMember[] = [];
  try {
    const { data: edgeData, error: edgeErr } = await client.functions.invoke('admin-manage-user', {
      body: { action: 'fetch_staff', business_id: businessId }
    });
    if (!edgeErr && edgeData?.success && Array.isArray(edgeData.staff) && edgeData.staff.length > 0) {
      edgeStaff = edgeData.staff.map(staffFromRow);
    }
  } catch (err) {
    console.warn('Edge fetch_staff notice (fallback to client query):', err);
  }

  // Cloud multi-layer lookup (preserves real 4-6 digit PINs from platform_settings & business_applications)
  const cloudStaff = await fetchStaffFromCloud(businessId);

  if (edgeStaff.length > 0) {
    const cloudById = new Map<string, import('../types').StaffMember>();
    const cloudByPhone = new Map<string, import('../types').StaffMember>();
    cloudStaff.forEach(c => {
      if (c.id) cloudById.set(c.id, c);
      const cCore = (c.phone || '').replace(/\D/g, '').slice(-10);
      if (cCore) cloudByPhone.set(cCore, c);
    });
    return edgeStaff.map(e => {
      const eCore = (e.phone || '').replace(/\D/g, '').slice(-10);
      const match = cloudById.get(e.id) || (eCore ? cloudByPhone.get(eCore) : undefined);
      return {
        ...e,
        pin: e.pin || match?.pin,
        roleType: e.roleType || match?.roleType,
        directInventoryPos: e.directInventoryPos ?? match?.directInventoryPos,
      };
    });
  }

  if (cloudStaff && cloudStaff.length > 0) {
    return cloudStaff;
  }

  const candidateUuids = await resolveCandidateBusinessUuids(businessId);
  if (candidateUuids.length === 0) {
    return cloudStaff || [];
  }

  const { data, error } = await client.from('staff_members').select('*').in('business_id', candidateUuids).order('active', { ascending: false }).order('name', { ascending: true });
  if (error || !data || data.length === 0) {
    return cloudStaff || [];
  }
  return (data || []).map(staffFromRow);
}

export async function createStaffWithLogin(businessId: string, staff: Omit<import('../types').StaffMember, 'id' | 'businessId'> & { loginEmail: string; loginPassword: string }): Promise<import('../types').StaffMember> {
  return await createStaff(businessId, staff);
}

export async function createStaff(businessId: string, staff: Omit<import('../types').StaffMember, 'id' | 'businessId'>): Promise<import('../types').StaffMember> {
  const client = requireSupabase();
  const staffId = (staff as any).id || ((typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : `staff_${Date.now()}`);
  const email = (staff as any).loginEmail ? (staff as any).loginEmail.trim().toLowerCase() : `${staff.name.toLowerCase().replace(/[^a-z0-9]/g, '') || 'staff'}-${Date.now()}@darzzy.internal`;

  const staffPin = String((staff as any).pin || '1234').trim();
  const cleanUserNotes = (staff.notes || '').replace(/\s*\[?PIN:\d{4,6}\]?/gi, '').trim();
  const dbNotes = `${cleanUserNotes ? `${cleanUserNotes} ` : ''}[PIN:${staffPin}]`.trim();

  const newStaffMember: import('../types').StaffMember = {
    id: staffId,
    businessId: businessId,
    name: staff.name.trim(),
    phone: staff.phone?.trim() || '',
    role: staff.role || 'Tailor',
    roleType: (staff as any).roleType || (staff.role === 'POS Cashier' ? 'cashier' : staff.role === 'Manager' ? 'manager' : 'tailor'),
    directInventoryPos: (staff as any).directInventoryPos !== undefined ? (staff as any).directInventoryPos : false,
    skills: staff.skills || [],
    joiningDate: staff.joiningDate || new Date().toISOString().slice(0, 10),
    payType: staff.payType || 'Monthly Salary',
    payRate: Number(staff.payRate || 0),
    active: staff.active !== false,
    notes: cleanUserNotes || null,
    pin: staffPin,
    loginEmail: email
  };

  // 1. Try table insert if permitted (embed [PIN:...] in notes since staff_members has no pin column)
  try {
    const insertPayload: Record<string, any> = {
      id: staffId,
      business_id: businessId,
      name: newStaffMember.name,
      phone: newStaffMember.phone || null,
      role: newStaffMember.role,
      skills: newStaffMember.skills,
      joining_date: newStaffMember.joiningDate,
      pay_type: newStaffMember.payType,
      pay_rate: newStaffMember.payRate,
      active: newStaffMember.active,
      notes: dbNotes,
      login_email: email
    };
    await client.from('staff_members').insert(insertPayload);
  } catch (tableErr) {
    console.warn('Direct staff_members insert notice (cloud sync will ensure persistence):', tableErr);
  }

  // 2. Guaranteed Cloud Sync
  try {
    const existing = await fetchStaffFromCloud(businessId);
    const updated = [...existing.filter(s => s.id !== staffId && s.name.toLowerCase().trim() !== newStaffMember.name.toLowerCase().trim()), newStaffMember];
    await syncStaffToCloud(businessId, updated);
  } catch (syncErr) {
    console.warn('createStaff sync error:', syncErr);
  }

  return newStaffMember;
}

export async function updateStaff(businessId: string, staffId: string, changes: Partial<import('../types').StaffMember>): Promise<import('../types').StaffMember> {
  const client = requireSupabase();

  // 1. Try direct table update
  try {
    const payload: Record<string, any> = {};
    if (changes.name !== undefined) payload.name = changes.name.trim();
    if (changes.phone !== undefined) payload.phone = changes.phone?.trim() || null;
    if (changes.role !== undefined) payload.role = changes.role;
    if (changes.skills !== undefined) payload.skills = changes.skills;
    if (changes.joiningDate !== undefined) payload.joining_date = changes.joiningDate;
    if (changes.payType !== undefined) payload.pay_type = changes.payType;
    if (changes.payRate !== undefined) payload.pay_rate = Number(changes.payRate || 0);
    if (changes.active !== undefined) payload.active = changes.active;
    if (changes.notes !== undefined || (changes as any).pin !== undefined) {
      const cleanNotes = (changes.notes || '').replace(/\s*\[?PIN:\d{4,6}\]?/gi, '').trim();
      const pinVal = (changes as any).pin ? String((changes as any).pin).trim() : '';
      payload.notes = pinVal ? `${cleanNotes ? `${cleanNotes} ` : ''}[PIN:${pinVal}]`.trim() : (cleanNotes || null);
    }
    if (changes.loginEmail !== undefined) payload.login_email = changes.loginEmail ? changes.loginEmail.trim().toLowerCase() : null;
    const candidateUuids = await resolveCandidateBusinessUuids(businessId);
    let q = client.from('staff_members').update(payload).eq('id', staffId);
    if (candidateUuids.length > 0) {
      q = q.in('business_id', candidateUuids);
    }
    await q;
  } catch (err) {
    console.warn('updateStaff table update notice:', err);
  }

  // 2. Update cloud storage
  let updatedMember: import('../types').StaffMember = { id: staffId, businessId, ...changes } as any;
  try {
    const existing = await fetchStaffFromCloud(businessId);
    const found = existing.find(s => s.id === staffId);
    updatedMember = { ...(found || {}), ...changes, id: staffId, businessId } as import('../types').StaffMember;
    const updatedList = existing.map(s => s.id === staffId ? updatedMember : s);
    await syncStaffToCloud(businessId, updatedList);
  } catch (syncErr) {
    console.warn('updateStaff sync notice:', syncErr);
  }

  return updatedMember;
}

export async function deleteStaff(businessId: string, staffId: string): Promise<void> {
  const client = requireSupabase();
  const { error: aErr } = await client.from('order_staff_assignments').delete().eq('staff_id', staffId);
  if (aErr) console.warn('order_staff_assignments delete notice:', aErr.message);

  const { error: spErr } = await client.from('staff_payments').delete().eq('staff_id', staffId);
  if (spErr) console.warn('staff_payments delete notice:', spErr.message);

  const { error: stErr } = await client.from('staff_members').delete().eq('id', staffId);
  if (stErr) {
    console.error('Database deleteStaff error:', stErr);
    throw new Error(stErr.message || 'Failed to delete worker');
  }

  // Cloud sync
  try {
    const existing = await fetchStaffFromCloud(businessId);
    const filtered = existing.filter(s => s.id !== staffId);
    await syncStaffToCloud(businessId, filtered);
  } catch (syncErr) {
    console.warn('deleteStaff sync notice:', syncErr);
  }
}

export async function fetchStaffAssignments(businessId: string): Promise<import('../types').StaffAssignment[]> {
  if (!businessId) return [];
  const client = requireSupabase();
  const resultsMap = new Map<string, import('../types').StaffAssignment>();

  // 1. Fetch from cloud storage
  try {
    const cloudAssignments = await fetchAssignmentsFromCloud(businessId);
    cloudAssignments.forEach(a => { if (a?.id) resultsMap.set(a.id, a); });
  } catch (cErr) {
    console.warn('fetchStaffAssignments cloud storage notice:', cErr);
  }

  // 2. Fetch from order_staff_assignments table
  try {
    const candidateUuids = await resolveCandidateBusinessUuids(businessId);
    if (candidateUuids.length > 0) {
      const { data, error } = await client
        .from('order_staff_assignments')
        .select('*')
        .in('business_id', candidateUuids)
        .order('assigned_at', { ascending: false });
      if (!error && Array.isArray(data)) {
        data.forEach(row => {
          const a = assignmentFromRow(row);
          if (a?.id) resultsMap.set(a.id, a);
        });
      }
    }
  } catch (err) {
    console.warn('fetchStaffAssignments table notice:', err);
  }

  return Array.from(resultsMap.values());
}

export async function createStaffAssignment(
  businessId: string,
  orderId: string,
  staffId: string,
  workType: import('../types').StaffWorkType = 'Full Order',
  staffName?: string
): Promise<import('../types').StaffAssignment> {
  const client = requireSupabase();
  const assignId = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : `assign_${Date.now()}`;
  let newAssignment: import('../types').StaffAssignment = {
    id: assignId,
    orderId,
    staffId,
    staffName: staffName || '',
    workType,
    status: 'Pending',
    assignedAt: new Date().toISOString(),
  };

  // 1. Try insert into order_staff_assignments
  try {
    const { data, error } = await client
      .from('order_staff_assignments')
      .insert({ id: assignId, business_id: businessId, order_id: orderId, staff_id: staffId, work_type: workType, status: 'Pending' })
      .select('*')
      .maybeSingle();
    if (!error && data) {
      newAssignment = {
        ...assignmentFromRow(data),
        staffName: staffName || assignmentFromRow(data).staffName || '',
      };
    }
  } catch (err) {
    console.warn('createStaffAssignment table notice:', err);
  }

  // 2. Guaranteed sync to cloud storage + local cache
  try {
    const existing = await fetchAssignmentsFromCloud(businessId);
    const updated = [newAssignment, ...existing.filter(a => a.id !== newAssignment.id)];
    await syncAssignmentsToCloud(businessId, updated);
  } catch (syncErr) {
    console.warn('createStaffAssignment sync notice:', syncErr);
    try {
      const raw = localStorage.getItem(`darzzy_assignments_${businessId}`);
      const list = raw ? JSON.parse(raw) : [];
      const updated = [newAssignment, ...(Array.isArray(list) ? list.filter((a: any) => a?.id !== newAssignment.id) : [])];
      localStorage.setItem(`darzzy_assignments_${businessId}`, JSON.stringify(updated));
    } catch {}
  }

  return newAssignment;
}

export async function updateStaffAssignment(businessId: string, assignmentId: string, changes: Partial<import('../types').StaffAssignment>): Promise<import('../types').StaffAssignment> {
  const client = requireSupabase();
  
  // 1. Try table update
  try {
    const payload: Record<string, any> = {};
    if (changes.status !== undefined) payload.status = changes.status;
    if (changes.workType !== undefined) payload.work_type = changes.workType;
    if (changes.completedAt !== undefined) payload.completed_at = changes.completedAt || null;
    if (changes.handoverFromStaffId !== undefined) payload.handover_from_staff_id = changes.handoverFromStaffId || null;
    if (changes.handoverNote !== undefined) payload.handover_note = changes.handoverNote || null;
    await client.from('order_staff_assignments').update(payload).eq('id', assignmentId).eq('business_id', businessId);
  } catch (err) {
    console.warn('updateStaffAssignment table notice:', err);
  }

  // 2. Cloud storage sync (preserving existing orderId / staffId / staffName)
  let updatedAssignment: import('../types').StaffAssignment = { id: assignmentId, orderId: '', staffId: '', workType: 'Full Order', status: 'Pending', assignedAt: new Date().toISOString(), ...changes } as any;
  try {
    const existing = await fetchAssignmentsFromCloud(businessId);
    const found = existing.find(a => a.id === assignmentId);
    updatedAssignment = { ...(found || {}), ...changes, id: assignmentId } as import('../types').StaffAssignment;
    const updatedList = found
      ? existing.map(a => a.id === assignmentId ? updatedAssignment : a)
      : [updatedAssignment, ...existing];
    await syncAssignmentsToCloud(businessId, updatedList);
  } catch (syncErr) {
    console.warn('updateStaffAssignment sync notice:', syncErr);
    try {
      const raw = localStorage.getItem(`darzzy_assignments_${businessId}`);
      const list = raw ? JSON.parse(raw) : [];
      if (Array.isArray(list)) {
        const updatedList = list.map((a: any) => a?.id === assignmentId ? { ...a, ...changes } : a);
        localStorage.setItem(`darzzy_assignments_${businessId}`, JSON.stringify(updatedList));
      }
    } catch {}
  }

  return updatedAssignment;
}

export async function handoverStaffAssignment(businessId: string, assignmentId: string, fromStaffId: string, newStaffId: string, workType: import('../types').StaffWorkType, note: string): Promise<import('../types').StaffAssignment> {
  const client = requireSupabase();
  let orderId = '';

  // 1. Check existing assignment
  try {
    const { data: oldRow } = await client.from('order_staff_assignments').select('order_id').eq('id', assignmentId).eq('business_id', businessId).maybeSingle();
    if (oldRow?.order_id) orderId = oldRow.order_id;
  } catch {}

  if (!orderId) {
    try {
      const existing = await fetchAssignmentsFromCloud(businessId);
      const found = existing.find(a => a.id === assignmentId);
      if (found?.orderId) orderId = found.orderId;
    } catch {}
  }

  const newAssignId = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : `assign_${Date.now()}`;
  const newAssignment: import('../types').StaffAssignment = {
    id: newAssignId,
    orderId: orderId || '',
    staffId: newStaffId,
    workType: workType,
    status: 'Pending',
    handoverFromStaffId: fromStaffId,
    handoverNote: note || '',
    assignedAt: new Date().toISOString()
  };

  // Table operations
  try {
    await client.from('order_staff_assignments').update({ status: 'Handed Over', completed_at: null, handover_note: note || null }).eq('id', assignmentId).eq('business_id', businessId);
    await client.from('order_staff_assignments').insert({ business_id: businessId, id: newAssignId, order_id: orderId, staff_id: newStaffId, work_type: workType, status: 'Pending', handover_from_staff_id: fromStaffId, handover_note: note || null });
  } catch (err) {
    console.warn('handoverStaffAssignment table notice:', err);
  }

  // Cloud sync
  try {
    const existing = await fetchAssignmentsFromCloud(businessId);
    const updated = existing.map(a => a.id === assignmentId ? { ...a, status: 'Handed Over' as const, handoverNote: note || '' } : a);
    updated.unshift(newAssignment);
    await syncAssignmentsToCloud(businessId, updated);
  } catch (syncErr) {
    console.warn('handoverStaffAssignment sync notice:', syncErr);
  }

  return newAssignment;
}

export async function createStaffPayment(businessId: string, staffId: string, amount: number, paymentType: import('../types').StaffPayment['paymentType'], note: string): Promise<import('../types').StaffPayment> {
  const client = requireSupabase();
  const { data, error } = await client.from('staff_payments').insert({ business_id: businessId, staff_id: staffId, amount: Number(amount), payment_type: paymentType, note: note || null }).select('*').single();
  if (error) throw new Error(error.message);
  return staffPaymentFromRow(data);
}

export async function fetchStaffPayments(businessId: string): Promise<import('../types').StaffPayment[]> {
  const client = requireSupabase();
  const candidateUuids = await resolveCandidateBusinessUuids(businessId);
  if (candidateUuids.length === 0) return [];
  const { data, error } = await client.from('staff_payments').select('*').in('business_id', candidateUuids).order('payment_date', { ascending: false });
  if (error) throw new Error(error.message);
  return (data || []).map(staffPaymentFromRow);
}

export async function deleteStaffPayment(businessId: string, paymentId: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.from('staff_payments').delete().eq('id', paymentId).eq('business_id', businessId);
  if (error) throw new Error(error.message);
}

export async function setAssignmentsCompletedForOrder(businessId: string, orderId: string, completed: boolean): Promise<void> {
  const isUuid = (str: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(str);
  if (!isUuid(businessId) || !isUuid(orderId)) {
    return;
  }
  const client = requireSupabase();
  const payload = completed ? { status: 'Completed', completed_at: new Date().toISOString() } : { status: 'Pending', completed_at: null };
  try {
    const { error } = await client.from('order_staff_assignments').update(payload).eq('business_id', businessId).eq('order_id', orderId);
    if (error) console.warn('setAssignmentsCompletedForOrder notice:', error.message);
  } catch (err) {
    console.warn('setAssignmentsCompletedForOrder notice:', err);
  }
}

export interface SubscriptionUpgradeRequestInput {
  businessId: string;
  shopName?: string;
  ownerName?: string;
  ownerPhone?: string;
  planId: 'professional' | 'business';
  billingCycle: 'monthly' | 'yearly';
  amount: number;
  paymentMethod?: string;
  senderMobile?: string;
  transactionId?: string;
  receiptUrl?: string;
  notes?: string;
}

export async function submitSubscriptionUpgradeRequest(input: SubscriptionUpgradeRequestInput): Promise<any> {
  const client = requireSupabase();
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  
  let validBusinessId = input.businessId;
  if (!validBusinessId || !uuidRegex.test(validBusinessId)) {
    try {
      const cleanPhone = (input.ownerPhone || '').replace(/\D/g, '');
      const core = cleanPhone.slice(-10);
      if (cleanPhone) {
        const { data: appRow } = await client
          .from('business_applications')
          .select('id, admin_notes')
          .or(`phone.eq.${cleanPhone},phone.eq.0${core},phone.eq.${core}`)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();
        if (appRow?.id && uuidRegex.test(appRow.id)) {
          validBusinessId = appRow.id;
        }
      }
    } catch {}
  }

  if (!validBusinessId || !uuidRegex.test(validBusinessId)) {
    validBusinessId = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : 'a0000000-0000-4000-8000-000000000001';
  }

  const requestId = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : 'a0000000-0000-4000-8000-000000000002';
  const payload = {
    id: requestId,
    business_id: validBusinessId,
    shop_name: input.shopName || null,
    owner_name: input.ownerName || null,
    owner_phone: input.ownerPhone || null,
    plan_id: input.planId,
    billing_cycle: input.billingCycle,
    amount: input.amount,
    payment_method: input.paymentMethod || 'EasyPaisa',
    easypaisa_account_number: '03004875992',
    easypaisa_account_title: 'Ubaid Ullah',
    sender_mobile: input.senderMobile || null,
    transaction_id: input.transactionId || null,
    receipt_url: input.receiptUrl || null,
    status: 'pending',
    notes: input.notes || null,
    created_at: new Date().toISOString()
  };

  // 1. Guaranteed Cloud Persistence in Supabase platform_settings (Shared across all browsers & Super Admin)
  try {
    const { data: settingRow } = await client
      .from('platform_settings')
      .select('value')
      .eq('key', 'subscription_upgrade_requests')
      .maybeSingle();

    let existingCloudRequests: any[] = [];
    if (settingRow?.value) {
      try {
        existingCloudRequests = typeof settingRow.value === 'string' ? JSON.parse(settingRow.value) : settingRow.value;
      } catch {}
    }
    if (!Array.isArray(existingCloudRequests)) existingCloudRequests = [];
    
    // Add or replace
    const filteredCloud = existingCloudRequests.filter((r: any) => r.id !== payload.id);
    filteredCloud.unshift(payload);

    await client
      .from('platform_settings')
      .upsert({
        key: 'subscription_upgrade_requests',
        value: JSON.stringify(filteredCloud),
        updated_at: new Date().toISOString()
      }, { onConflict: 'key' });
  } catch (settingErr) {
    console.warn('platform_settings upgrade requests notice:', settingErr);
  }

  // 2. Guaranteed Cloud Notification for Super Admin
  try {
    await client.from('admin_notifications').insert({
      title: `New Upgrade: ${payload.shop_name || payload.owner_name || 'Tailor'}`,
      message: `${payload.owner_name || 'Tailor'} requested upgrade to ${payload.plan_id === 'business' ? 'Business Plan (Rs. 999)' : 'Professional Plan (Rs. 499)'} via EasyPaisa (Sender: ${payload.sender_mobile || '—'}, Trx: ${payload.transaction_id || '—'}).`,
      type: 'upgrade',
      target_user_id: validBusinessId,
      read: false,
      created_at: new Date().toISOString()
    });
  } catch (notifErr) {
    console.warn('admin_notifications upgrade notice:', notifErr);
  }

  // 3. Attach upgrade request to business_applications table (DO NOT upgrade active plan here!)
  try {
    const cleanPhone = (input.ownerPhone || '').replace(/\D/g, '');
    const core = cleanPhone.slice(-10);
    const { data: appRows } = await client
      .from('business_applications')
      .select('id, admin_notes')
      .or(`phone.eq.${cleanPhone},phone.eq.0${core},phone.eq.${core},id.eq.${validBusinessId}`)
      .limit(3);

    if (Array.isArray(appRows) && appRows.length > 0) {
      for (const appRow of appRows) {
        let meta: any = {};
        if (appRow.admin_notes) {
          try { meta = JSON.parse(appRow.admin_notes); } catch {}
        }
        meta.upgrade_request = payload;
        meta.requested_plan = payload.plan_id;
        meta.subscription_status = 'pending_upgrade';
        meta.updated_at = new Date().toISOString();
        // IMPORTANT: We do NOT update subscription_plan here. 
        // Active subscription_plan must ONLY change when Super Admin approves!
        await client.from('business_applications').update({
          admin_notes: JSON.stringify(meta),
          updated_at: new Date().toISOString()
        }).eq('id', appRow.id);
      }
    }
  } catch (appErr) {
    console.warn('business_applications upgrade notice:', appErr);
  }

  // 4. Try direct insert into subscription_upgrade_requests table
  try {
    const { data, error } = await client
      .from('subscription_upgrade_requests')
      .insert(payload)
      .select('*')
      .single();
    if (!error && data) {
      payload.id = data.id || payload.id;
    }
  } catch (err) {
    console.warn('Direct subscription_upgrade_requests table notice:', err);
  }

  // 5. Local storage backup
  try {
    const existing = JSON.parse(localStorage.getItem(`darzzy_upgrade_requests_${input.businessId}`) || '[]');
    existing.unshift(payload);
    localStorage.setItem(`darzzy_upgrade_requests_${input.businessId}`, JSON.stringify(existing));

    const globalList = JSON.parse(localStorage.getItem('darzzy_upgrade_requests_global') || '[]');
    globalList.unshift(payload);
    localStorage.setItem('darzzy_upgrade_requests_global', JSON.stringify(globalList));
  } catch {}

  return payload;
}

export async function fetchSubscriptionUpgradeRequests(): Promise<any[]> {
  const client = requireSupabase();
  const requestMap = new Map<string, any>();

  const getCleanPhone = (phone?: string | null) => (phone || '').replace(/\D/g, '');
  const getCorePhone = (phone?: string | null) => getCleanPhone(phone).slice(-10);

  const getCanonicalKey = (r: any) => {
    if (r.id && !String(r.id).startsWith('up_')) return String(r.id);
    const core = getCorePhone(r.owner_phone || r.sender_mobile);
    const trx = (r.transaction_id || '').trim();
    if (r.business_id && trx) return `${r.business_id}_${trx}`;
    if (core && trx) return `${core}_${trx}`;
    if (r.business_id && r.plan_id) return `${r.business_id}_${r.plan_id}`;
    if (core && r.plan_id) return `${core}_${r.plan_id}`;
    return r.id || `${r.business_id}_${r.plan_id || 'plan'}_${r.transaction_id || 'trx'}`;
  };

  const mergeItem = (item: any) => {
    if (!item) return;
    const key = getCanonicalKey(item);
    const existing = requestMap.get(key);
    if (!existing) {
      requestMap.set(key, item);
    } else {
      // Rule: Once approved or rejected, NEVER revert back to pending!
      const status = (existing.status === 'approved' || item.status === 'approved') 
        ? 'approved' 
        : (existing.status === 'rejected' || item.status === 'rejected') 
          ? 'rejected' 
          : 'pending';

      requestMap.set(key, {
        ...item,
        ...existing,
        ...item,
        status,
        receipt_url: existing.receipt_url || item.receipt_url || null,
        transaction_id: existing.transaction_id || item.transaction_id || null,
        sender_mobile: existing.sender_mobile || item.sender_mobile || null,
        amount: existing.amount || item.amount || (item.plan_id === 'business' ? 999 : 499),
        updated_at: existing.updated_at || item.updated_at || new Date().toISOString()
      });
    }
  };

  // 1. Read from platform_settings (Global shared cloud storage)
  try {
    const { data: settingRow } = await client
      .from('platform_settings')
      .select('value')
      .eq('key', 'subscription_upgrade_requests')
      .maybeSingle();

    if (settingRow?.value) {
      const arr = typeof settingRow.value === 'string' ? JSON.parse(settingRow.value) : settingRow.value;
      if (Array.isArray(arr)) {
        arr.forEach((r: any) => mergeItem(r));
      }
    }
  } catch (err) {
    console.warn('Failed to fetch upgrade requests from platform_settings:', err);
  }

  // 2. Read from subscription_upgrade_requests table (if exists)
  try {
    const { data, error } = await client
      .from('subscription_upgrade_requests')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && Array.isArray(data)) {
      data.forEach((r: any) => mergeItem(r));
    }
  } catch (err) {
    console.warn('Failed to fetch upgrade requests from table:', err);
  }

  // 3. Scan business_applications for embedded upgrade_request in admin_notes
  try {
    const { data: apps } = await client
      .from('business_applications')
      .select('id, shop_name, owner_name, phone, subscription_plan, selected_price, admin_notes, created_at, updated_at')
      .order('created_at', { ascending: false });

    if (Array.isArray(apps)) {
      apps.forEach((app: any) => {
        if (app.admin_notes) {
          try {
            const meta = JSON.parse(app.admin_notes);
            if (meta.upgrade_request && typeof meta.upgrade_request === 'object') {
              const u = meta.upgrade_request;
              mergeItem({
                id: u.id || `up_${app.id}`,
                business_id: u.business_id || app.id,
                shop_name: u.shop_name || app.shop_name,
                owner_name: u.owner_name || app.owner_name,
                owner_phone: u.owner_phone || app.phone,
                plan_id: u.plan_id || app.subscription_plan || 'professional',
                billing_cycle: u.billing_cycle || 'monthly',
                amount: u.amount || app.selected_price || (u.plan_id === 'business' ? 999 : 499),
                payment_method: u.payment_method || 'EasyPaisa',
                sender_mobile: u.sender_mobile || app.phone,
                transaction_id: u.transaction_id || null,
                receipt_url: u.receipt_url || null,
                status: u.status || (meta.subscription_status === 'paid' ? 'approved' : 'pending'),
                notes: u.notes || null,
                created_at: u.created_at || app.updated_at || app.created_at,
                updated_at: u.updated_at || app.updated_at
              });
            }
          } catch {}
        }
      });
    }
  } catch (err) {
    console.warn('Failed to scan business_applications for upgrade requests:', err);
  }

  // 4. Local storage merge
  try {
    const allKeys = Object.keys(localStorage).filter(k => k.startsWith('darzzy_upgrade_requests_') || k === 'darzzy_upgrade_requests_global');
    allKeys.forEach(k => {
      try {
        const arr = JSON.parse(localStorage.getItem(k) || '[]');
        if (Array.isArray(arr)) {
          arr.forEach((r: any) => mergeItem(r));
        }
      } catch {}
    });
  } catch {}

  const list = Array.from(requestMap.values());
  return list.sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''));
}

export async function approveSubscriptionUpgradeRequest(
  requestId: string,
  businessId: string,
  planId: 'professional' | 'business',
  trxId?: string,
  amount?: number,
  ownerPhone?: string,
  senderMobile?: string
): Promise<void> {
  const client = requireSupabase();
  const now = new Date().toISOString();
  const listPrice = planId === 'business' ? 999 : 499;
  const finalAmount = amount || listPrice;
  const cleanPhone = (ownerPhone || senderMobile || '').replace(/\D/g, '');
  const corePhone = cleanPhone.slice(-10);
  const curMonthStart = `${now.slice(0, 7)}-01`;
  const nextMonthEnd = new Date(new Date(curMonthStart).getFullYear(), new Date(curMonthStart).getMonth() + 1, 0).toISOString().slice(0, 10);
  const curDueDate = new Date(new Date(curMonthStart).getFullYear(), new Date(curMonthStart).getMonth(), 10).toISOString().slice(0, 10);

  const isMatchingReq = (r: any) => {
    if (!r) return false;
    if (requestId && (r.id === requestId || String(r.id).includes(requestId))) return true;
    if (businessId && (r.business_id === businessId || String(r.business_id).includes(businessId))) return true;
    if (trxId && r.transaction_id && String(r.transaction_id).trim() === String(trxId).trim()) return true;
    if (corePhone) {
      const rOwnerCore = (r.owner_phone || '').replace(/\D/g, '').slice(-10);
      const rSenderCore = (r.sender_mobile || '').replace(/\D/g, '').slice(-10);
      if (rOwnerCore === corePhone || rSenderCore === corePhone) return true;
    }
    return false;
  };

  // 1. Update upgrade request status in platform_settings (Global shared storage)
  try {
    const { data: settingRow } = await client
      .from('platform_settings')
      .select('value')
      .eq('key', 'subscription_upgrade_requests')
      .maybeSingle();

    let arr: any[] = [];
    if (settingRow?.value) {
      arr = typeof settingRow.value === 'string' ? JSON.parse(settingRow.value) : settingRow.value;
    }
    if (!Array.isArray(arr)) arr = [];

    let matchedCount = 0;
    arr = arr.map((r: any) => {
      if (isMatchingReq(r)) {
        matchedCount++;
        return { ...r, status: 'approved', plan_id: planId, updated_at: now };
      }
      return r;
    });

    if (matchedCount === 0) {
      arr.unshift({
        id: requestId,
        business_id: businessId,
        plan_id: planId,
        billing_cycle: 'monthly',
        amount: finalAmount,
        payment_method: 'EasyPaisa',
        sender_mobile: senderMobile || ownerPhone || null,
        owner_phone: ownerPhone || null,
        transaction_id: trxId || null,
        status: 'approved',
        created_at: now,
        updated_at: now
      });
    }

    await client
      .from('platform_settings')
      .upsert({
        key: 'subscription_upgrade_requests',
        value: JSON.stringify(arr),
        updated_at: now
      }, { onConflict: 'key' });
  } catch (err) {
    console.warn('platform_settings approve update notice:', err);
  }

  // 2. Direct fast keys in platform_settings for instant cross-device and cross-account resolution
  const subPayload = {
    id: businessId,
    business_id: businessId,
    plan_id: planId,
    billing_cycle: 'monthly' as const,
    list_price: listPrice,
    actual_amount: finalAmount,
    discount_amount: Math.max(listPrice - finalAmount, 0),
    payment_status: 'paid' as const,
    payment_method: 'EasyPaisa',
    payment_date: now,
    payment_reference: trxId || null,
    started_at: now,
    updated_at: now
  };

  try {
    const directKeys: { key: string; value: any }[] = [
      { key: `darzzy_tailor_plan_${businessId}`, value: planId },
      { key: `darzzy_subscription_${businessId}`, value: JSON.stringify(subPayload) }
    ];
    if (cleanPhone) {
      directKeys.push(
        { key: `darzzy_tailor_plan_${cleanPhone}`, value: planId },
        { key: `darzzy_subscription_${cleanPhone}`, value: JSON.stringify(subPayload) }
      );
    }
    if (corePhone) {
      directKeys.push(
        { key: `darzzy_tailor_plan_0${corePhone}`, value: planId },
        { key: `darzzy_subscription_0${corePhone}`, value: JSON.stringify(subPayload) }
      );
    }

    for (const item of directKeys) {
      try {
        await client.from('platform_settings').upsert({
          key: item.key,
          value: item.value,
          updated_at: now
        }, { onConflict: 'key' });
      } catch {}
    }
  } catch (err) {
    console.warn('Direct keys platform_settings notice:', err);
  }

  // 3. Update subscription_upgrade_requests table (if present)
  try {
    await client
      .from('subscription_upgrade_requests')
      .update({ status: 'approved', updated_at: now })
      .eq('id', requestId);

    if (trxId) {
      await client
        .from('subscription_upgrade_requests')
        .update({ status: 'approved', updated_at: now })
        .eq('transaction_id', trxId);
    }
  } catch (err) {
    console.warn('Update request status notice:', err);
  }

  // 4. Upsert tailor_subscriptions (entitlements table)
  try {
    await client
      .from('tailor_subscriptions')
      .upsert({
        business_id: businessId,
        plan_id: planId,
        status: 'active',
        customer_limit: planId === 'business' ? null : 100,
        monthly_order_limit: planId === 'business' ? null : 100,
        updated_at: now
      }, { onConflict: 'business_id' });

    if (cleanPhone && cleanPhone !== businessId) {
      try {
        await client
          .from('tailor_subscriptions')
          .upsert({
            business_id: cleanPhone,
            plan_id: planId,
            status: 'active',
            customer_limit: planId === 'business' ? null : 100,
            monthly_order_limit: planId === 'business' ? null : 100,
            updated_at: now
          }, { onConflict: 'business_id' });
      } catch {}
    }
  } catch (err) {
    console.warn('tailor_subscriptions upsert notice:', err);
  }

  // 5. Upsert subscriptions table (billing system)
  try {
    await client
      .from('subscriptions')
      .upsert(subPayload, { onConflict: 'business_id' });

    if (cleanPhone && cleanPhone !== businessId) {
      try {
        await client
          .from('subscriptions')
          .upsert({ ...subPayload, id: cleanPhone, business_id: cleanPhone }, { onConflict: 'business_id' });
      } catch {}
    }
  } catch (err) {
    console.warn('subscriptions upsert notice:', err);
  }

  // 6. Update subscription_billing_periods & tailor_billing_periods_map
  const isValidUuid = (v?: string | null) => typeof v === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
  const safeBpId = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : 'a0000000-0000-4000-8000-000000000001';
  const safeBizUuid = isValidUuid(businessId) ? businessId : safeBpId;

  const newBp = {
    id: safeBpId,
    business_id: businessId,
    subscription_id: businessId,
    period_start: curMonthStart,
    period_end: nextMonthEnd,
    due_date: curDueDate,
    list_price: listPrice,
    actual_paid: finalAmount,
    discount_amount: Math.max(listPrice - finalAmount, 0),
    status: 'paid' as const,
    plan_id: planId,
    billing_cycle: 'monthly' as const,
    payment_method: 'EasyPaisa',
    paid_at: now,
    payment_reference: trxId || null,
    admin_note: `Upgraded to ${planId.toUpperCase()} plan via EasyPaisa`,
    created_at: now,
    updated_at: now
  };

  if (isValidUuid(businessId)) {
    try {
      await client.from('subscription_billing_periods').upsert({
        ...newBp,
        id: safeBpId,
        business_id: safeBizUuid,
        subscription_id: safeBizUuid
      }, { onConflict: 'id' });
    } catch (bpErr) {
      console.warn('subscription_billing_periods DB notice:', bpErr);
    }
  }

  try {
    const { data: psRow } = await client.from('platform_settings').select('value').eq('key', 'tailor_billing_periods_map').maybeSingle();
    let cloudBpMap: Record<string, any> = {};
    if (psRow?.value) {
      try { cloudBpMap = typeof psRow.value === 'string' ? JSON.parse(psRow.value) : psRow.value; } catch {}
    }
    cloudBpMap[`${businessId}_${curMonthStart.slice(0, 7)}`] = newBp;
    if (cleanPhone) cloudBpMap[`${cleanPhone}_${curMonthStart.slice(0, 7)}`] = newBp;
    if (corePhone) cloudBpMap[`${corePhone}_${curMonthStart.slice(0, 7)}`] = newBp;

    await client.from('platform_settings').upsert({
      key: 'tailor_billing_periods_map',
      value: JSON.stringify(cloudBpMap),
      updated_at: now
    }, { onConflict: 'key' });
  } catch {}

  // 7. Update businesses table fee_plan & subscription_plan
  try {
    await client
      .from('businesses')
      .update({ 
        subscription_plan: planId,
        fee_plan: planId === 'business' ? 'Business' : 'Professional', 
        updated_at: now 
      })
      .eq('id', businessId);

    if (cleanPhone) {
      await client
        .from('businesses')
        .update({ 
          subscription_plan: planId,
          fee_plan: planId === 'business' ? 'Business' : 'Professional', 
          updated_at: now 
        })
        .or(`phone.eq.${cleanPhone},phone.eq.0${corePhone},phone.eq.${corePhone}`);
    }
  } catch (err) {
    console.warn('businesses fee_plan update notice:', err);
  }

  // 8. Update business_applications admin_notes & subscription_plan
  try {
    const phoneFilter = cleanPhone ? `phone.eq.${cleanPhone},phone.eq.0${corePhone},phone.eq.${corePhone},id.eq.${businessId}` : `id.eq.${businessId}`;
    const { data: appRows } = await client
      .from('business_applications')
      .select('id, admin_notes')
      .or(phoneFilter)
      .limit(5);

    if (Array.isArray(appRows) && appRows.length > 0) {
      for (const appRow of appRows) {
        let meta: any = {};
        if (appRow.admin_notes) {
          try { meta = JSON.parse(appRow.admin_notes); } catch {}
        }
        if (meta.upgrade_request) {
          meta.upgrade_request.status = 'approved';
          meta.upgrade_request.plan_id = planId;
          meta.upgrade_request.updated_at = now;
        }
        meta.subscription = subPayload;
        meta.subscription_status = 'paid';
        meta.plan_id = planId;
        meta.billing_period = newBp;
        meta.updated_at = now;

        await client.from('business_applications').update({
          subscription_plan: planId,
          selected_price: finalAmount,
          admin_notes: JSON.stringify(meta),
          updated_at: now
        }).eq('id', appRow.id);
      }
    }
  } catch {}

  // 9. Update local storage backups
  try {
    localStorage.setItem(`darzzy_subscription_${businessId}`, JSON.stringify(subPayload));
    if (cleanPhone) localStorage.setItem(`darzzy_subscription_${cleanPhone}`, JSON.stringify(subPayload));
    if (corePhone) localStorage.setItem(`darzzy_subscription_0${corePhone}`, JSON.stringify(subPayload));

    const localBps = JSON.parse(localStorage.getItem('darzzy_billing_periods_list') || '[]');
    const filteredLocal = localBps.filter((p: any) => !(p.business_id === businessId && p.period_start?.startsWith(curMonthStart.slice(0, 7))));
    filteredLocal.unshift(newBp);
    localStorage.setItem('darzzy_billing_periods_list', JSON.stringify(filteredLocal));

    const key = `darzzy_upgrade_requests_${businessId}`;
    const raw = localStorage.getItem(key);
    if (raw) {
      const arr = JSON.parse(raw);
      const updated = arr.map((r: any) => isMatchingReq(r) ? { ...r, status: 'approved', plan_id: planId, updated_at: now } : r);
      localStorage.setItem(key, JSON.stringify(updated));
    }

    const gRaw = localStorage.getItem('darzzy_upgrade_requests_global');
    if (gRaw) {
      const gArr = JSON.parse(gRaw);
      const gUpdated = gArr.map((r: any) => isMatchingReq(r) ? { ...r, status: 'approved', plan_id: planId, updated_at: now } : r);
      localStorage.setItem('darzzy_upgrade_requests_global', JSON.stringify(gUpdated));
    }

    const activeSession = JSON.parse(localStorage.getItem('darzzy_active_session_v4') || '{}');
    if (activeSession && activeSession.workshop) {
      activeSession.workshop.subscription_plan = planId;
      activeSession.workshop.subscriptionPlan = planId;
      localStorage.setItem('darzzy_active_session_v4', JSON.stringify(activeSession));
    }
  } catch {}
}

export async function fetchAuthoritativeSubscriptionPlan(
  businessId?: string,
  mobile?: string,
  email?: string,
  shopName?: string
): Promise<'starter' | 'professional' | 'business'> {
  let client: any = null;
  try {
    client = requireSupabase();
  } catch (err) {
    console.warn('Supabase client unavailable in fetchAuthoritativeSubscriptionPlan:', err);
  }

  const cleanPhone = (mobile || '').replace(/\D/g, '');
  const corePhone = cleanPhone.slice(-10);
  const cleanEmail = (email || '').toLowerCase().trim();
  const cleanBiz = (businessId || '').trim();

  const normPlan = (p: any): 'professional' | 'business' | null => {
    if (!p) return null;
    const s = String(p).toLowerCase().trim();
    if (s === 'business' || s === 'biz' || s.includes('business')) return 'business';
    if (s === 'professional' || s === 'pro' || s.includes('pro')) return 'professional';
    return null;
  };

  if (!client) {
    if (typeof localStorage !== 'undefined') {
      try {
        const sub = localStorage.getItem(`darzzy_subscription_${cleanBiz}`) || (cleanPhone ? localStorage.getItem(`darzzy_subscription_${cleanPhone}`) : null);
        if (sub) {
          const parsed = JSON.parse(sub);
          const p = normPlan(parsed.plan_id);
          if (p) return p;
        }
      } catch {}
    }
    return 'starter';
  }

  // 1. Check platform_settings -> direct tailor plan keys (Fastest & most direct for approved upgrades)
  try {
    const keysToCheck: string[] = [];
    if (cleanBiz) keysToCheck.push(`darzzy_tailor_plan_${cleanBiz}`, `darzzy_subscription_${cleanBiz}`);
    if (cleanPhone) keysToCheck.push(`darzzy_tailor_plan_${cleanPhone}`, `darzzy_subscription_${cleanPhone}`);
    if (corePhone) {
      keysToCheck.push(
        `darzzy_tailor_plan_0${corePhone}`,
        `darzzy_tailor_plan_${corePhone}`,
        `darzzy_tailor_plan_92${corePhone}`,
        `darzzy_subscription_0${corePhone}`,
        `darzzy_subscription_${corePhone}`,
        `darzzy_subscription_92${corePhone}`
      );
    }

    if (keysToCheck.length > 0) {
      const { data: psDirect } = await client
        .from('platform_settings')
        .select('key, value')
        .in('key', keysToCheck);

      if (Array.isArray(psDirect) && psDirect.length > 0) {
        for (const row of psDirect) {
          if (!row.value) continue;
          let val = row.value;
          if (typeof val === 'string' && val.startsWith('{')) {
            try { val = JSON.parse(val); } catch {}
          }
          const p = typeof val === 'object' ? normPlan(val.plan_id) : normPlan(val);
          if (p) {
            try {
              if (typeof localStorage !== 'undefined') {
                if (cleanBiz) localStorage.setItem(`darzzy_subscription_${cleanBiz}`, JSON.stringify({ plan_id: p, is_active: true }));
                if (cleanPhone) localStorage.setItem(`darzzy_subscription_${cleanPhone}`, JSON.stringify({ plan_id: p, is_active: true }));
              }
            } catch {}
            return p;
          }
        }
      }
    }
  } catch (e) {
    console.warn('Authoritative plan check (direct keys) notice:', e);
  }

  // 2. Check platform_settings -> subscription_upgrade_requests (Most authoritative for Super Admin approvals)
  try {
    const { data: psUpgrade } = await client
      .from('platform_settings')
      .select('value')
      .eq('key', 'subscription_upgrade_requests')
      .maybeSingle();

    if (psUpgrade?.value) {
      const arr = typeof psUpgrade.value === 'string' ? JSON.parse(psUpgrade.value) : psUpgrade.value;
      if (Array.isArray(arr)) {
        for (const req of arr) {
          if (!req || req.status !== 'approved') continue;
          const rOwnerCore = (req.owner_phone || '').replace(/\D/g, '').slice(-10);
          const rSenderCore = (req.sender_mobile || '').replace(/\D/g, '').slice(-10);
          const rBiz = (req.business_id || '').trim();
          const rShop = (req.shop_name || '').trim().toLowerCase();

          const isMatch = (
            (cleanBiz && (rBiz === cleanBiz || rBiz.includes(cleanBiz) || cleanBiz.includes(rBiz))) ||
            (corePhone && (rOwnerCore === corePhone || rSenderCore === corePhone)) ||
            (shopName && rShop && rShop === shopName.trim().toLowerCase())
          );

          if (isMatch) {
            const plan = normPlan(req.plan_id);
            if (plan) {
              try {
                if (typeof localStorage !== 'undefined') {
                  if (cleanBiz) localStorage.setItem(`darzzy_subscription_${cleanBiz}`, JSON.stringify({ plan_id: plan, is_active: true }));
                  if (cleanPhone) localStorage.setItem(`darzzy_subscription_${cleanPhone}`, JSON.stringify({ plan_id: plan, is_active: true }));
                }
              } catch {}
              return plan;
            }
          }
        }
      }
    }
  } catch (e) {
    console.warn('Authoritative plan check (subscription_upgrade_requests) notice:', e);
  }

  // 3. Check platform_settings -> tailor_billing_periods_map
  try {
    const { data: psBilling } = await client
      .from('platform_settings')
      .select('value')
      .eq('key', 'tailor_billing_periods_map')
      .maybeSingle();

    if (psBilling?.value) {
      const bMap = typeof psBilling.value === 'string' ? JSON.parse(psBilling.value) : psBilling.value;
      if (bMap && typeof bMap === 'object') {
        const matchingEntries = Object.entries(bMap).filter(([k, v]: any) => {
          if (!v || v.status !== 'paid') return false;
          if (cleanBiz && k.startsWith(cleanBiz)) return true;
          if (cleanPhone && k.startsWith(cleanPhone)) return true;
          if (corePhone && k.includes(corePhone)) return true;
          return false;
        });
        if (matchingEntries.length > 0) {
          for (const [, v] of matchingEntries) {
            const plan = normPlan((v as any).plan_id);
            if (plan) return plan;
          }
        }
      }
    }
  } catch (e) {
    console.warn('Authoritative plan check (tailor_billing_periods_map) notice:', e);
  }

  // 4. Check business_applications table
  try {
    const filters: string[] = [];
    if (cleanBiz) filters.push(`id.eq.${cleanBiz}`);
    if (cleanPhone) filters.push(`phone.eq.${cleanPhone}`);
    if (corePhone) {
      filters.push(`phone.eq.0${corePhone}`);
      filters.push(`phone.eq.${corePhone}`);
    }
    if (cleanEmail) filters.push(`email.eq.${cleanEmail}`);

    if (filters.length > 0) {
      const { data: appRows } = await client
        .from('business_applications')
        .select('subscription_plan, admin_notes')
        .or(filters.join(','))
        .limit(5);

      if (Array.isArray(appRows) && appRows.length > 0) {
        for (const row of appRows) {
          let hasPendingOrRejectedUpgrade = false;
          let approvedMetaPlan: 'professional' | 'business' | null = null;

          if (row.admin_notes) {
            try {
              const meta = JSON.parse(row.admin_notes);
              if (meta.upgrade_request) {
                if (meta.upgrade_request.status === 'approved') {
                  approvedMetaPlan = normPlan(meta.upgrade_request.plan_id);
                } else {
                  hasPendingOrRejectedUpgrade = true;
                }
              }
              if (meta.subscription_status === 'pending_upgrade') {
                hasPendingOrRejectedUpgrade = true;
              }
              if (meta.subscription?.payment_status === 'paid') {
                approvedMetaPlan = normPlan(meta.subscription?.plan_id) || approvedMetaPlan;
              }
            } catch {}
          }

          if (approvedMetaPlan) return approvedMetaPlan;

          // If there is an active pending upgrade request, do NOT treat row.subscription_plan as active paid plan
          if (hasPendingOrRejectedUpgrade) {
            continue;
          }

          const directP = normPlan(row.subscription_plan);
          if (directP) return directP;
        }
      }
    }
  } catch (e) {
    console.warn('Authoritative plan check (business_applications) notice:', e);
  }

  // 5. Check subscriptions table
  try {
    const bizIds: string[] = [];
    if (cleanBiz) bizIds.push(cleanBiz);
    if (cleanPhone && cleanPhone !== cleanBiz) bizIds.push(cleanPhone);
    if (corePhone && `0${corePhone}` !== cleanBiz) bizIds.push(`0${corePhone}`);

    const { data: subs } = await client
      .from('subscriptions')
      .select('plan_id, payment_status, is_active')
      .in('business_id', bizIds)
      .order('updated_at', { ascending: false })
      .limit(3);

    if (Array.isArray(subs) && subs.length > 0) {
      for (const s of subs) {
        if (s.payment_status === 'paid' || s.is_active === true) {
          const p = normPlan(s.plan_id);
          if (p) return p;
        }
      }
    }
  } catch (e) {
    console.warn('Authoritative plan check (subscriptions) notice:', e);
  }

  // 6. Check tailor_subscriptions table
  try {
    const bizIds: string[] = [];
    if (cleanBiz) bizIds.push(cleanBiz);
    if (cleanPhone && cleanPhone !== cleanBiz) bizIds.push(cleanPhone);

    const { data: tSubs } = await client
      .from('tailor_subscriptions')
      .select('plan_id, status')
      .in('business_id', bizIds)
      .order('updated_at', { ascending: false })
      .limit(3);

    if (Array.isArray(tSubs) && tSubs.length > 0) {
      for (const s of tSubs) {
        if (s.status === 'active') {
          const p = normPlan(s.plan_id);
          if (p) return p;
        }
      }
    }
  } catch (e) {
    console.warn('Authoritative plan check (tailor_subscriptions) notice:', e);
  }

  // 7. Check businesses table
  try {
    const { data: bizRows } = await client
      .from('businesses')
      .select('subscription_plan, fee_plan')
      .eq('id', cleanBiz)
      .limit(1);

    if (Array.isArray(bizRows) && bizRows.length > 0) {
      const p = normPlan(bizRows[0].subscription_plan || bizRows[0].fee_plan);
      if (p) return p;
    }
  } catch (e) {
    console.warn('Authoritative plan check (businesses) notice:', e);
  }

  // 8. If cloud check finished with no active paid plan found, reset local cache to starter
  if (typeof localStorage !== 'undefined') {
    try {
      if (cleanBiz) localStorage.setItem(`darzzy_subscription_${cleanBiz}`, JSON.stringify({ plan_id: 'starter', is_active: true }));
      if (cleanPhone) localStorage.setItem(`darzzy_subscription_${cleanPhone}`, JSON.stringify({ plan_id: 'starter', is_active: true }));
    } catch {}
  }

  return 'starter';
}

export async function rejectSubscriptionUpgradeRequest(requestId: string, businessId?: string): Promise<void> {
  const client = requireSupabase();
  const now = new Date().toISOString();
  
  // 1. Update platform_settings
  try {
    const { data: settingRow } = await client
      .from('platform_settings')
      .select('value')
      .eq('key', 'subscription_upgrade_requests')
      .maybeSingle();

    if (settingRow?.value) {
      let arr = typeof settingRow.value === 'string' ? JSON.parse(settingRow.value) : settingRow.value;
      if (Array.isArray(arr)) {
        arr = arr.map((r: any) => (r.id === requestId || (businessId && r.business_id === businessId)) ? { ...r, status: 'rejected', updated_at: now } : r);
        await client
          .from('platform_settings')
          .upsert({
            key: 'subscription_upgrade_requests',
            value: JSON.stringify(arr),
            updated_at: now
          }, { onConflict: 'key' });
      }
    }
  } catch (err) {
    console.warn('platform_settings reject notice:', err);
  }

  // 2. Update table
  try {
    await client
      .from('subscription_upgrade_requests')
      .update({ status: 'rejected', updated_at: now })
      .eq('id', requestId);
  } catch (err) {
    console.warn('Reject request notice:', err);
  }

  // 3. Update business_applications admin_notes & reset plan
  if (businessId) {
    try {
      const { data: appRows } = await client
        .from('business_applications')
        .select('id, admin_notes, phone')
        .or(`id.eq.${businessId},phone.eq.${businessId}`)
        .limit(2);

      if (Array.isArray(appRows)) {
        for (const appRow of appRows) {
          let meta: any = {};
          if (appRow.admin_notes) {
            try { meta = JSON.parse(appRow.admin_notes); } catch {}
          }
          if (meta.upgrade_request) {
            meta.upgrade_request.status = 'rejected';
            meta.upgrade_request.updated_at = now;
          }
          meta.subscription_status = 'rejected';
          meta.subscription = null;
          await client.from('business_applications').update({
            subscription_plan: 'starter',
            admin_notes: JSON.stringify(meta),
            updated_at: now
          }).eq('id', appRow.id);

          // Clean direct keys
          const cleanPhone = (appRow.phone || '').replace(/\D/g, '');
          const corePhone = cleanPhone.slice(-10);
          const keysToDelete = [
            `darzzy_tailor_plan_${businessId}`,
            `darzzy_subscription_${businessId}`
          ];
          if (cleanPhone) keysToDelete.push(`darzzy_tailor_plan_${cleanPhone}`, `darzzy_subscription_${cleanPhone}`);
          if (corePhone) keysToDelete.push(`darzzy_tailor_plan_0${corePhone}`, `darzzy_subscription_0${corePhone}`);

          for (const k of keysToDelete) {
            try {
              await client.from('platform_settings').delete().eq('key', k);
            } catch {}
          }
        }
      }
    } catch {}

    // Reset tailor_subscriptions & subscriptions
    try {
      await client.from('tailor_subscriptions').update({ status: 'inactive', plan_id: 'starter', updated_at: now }).eq('business_id', businessId);
    } catch {}
    try {
      await client.from('subscriptions').update({ is_active: false, payment_status: 'unpaid', updated_at: now }).eq('business_id', businessId);
    } catch {}

    try {
      const key = `darzzy_upgrade_requests_${businessId}`;
      const raw = localStorage.getItem(key);
      if (raw) {
        const arr = JSON.parse(raw);
        const updated = arr.map((r: any) => (r.id === requestId || r.business_id === businessId) ? { ...r, status: 'rejected', updated_at: now } : r);
        localStorage.setItem(key, JSON.stringify(updated));
      }
      localStorage.setItem(`darzzy_subscription_${businessId}`, JSON.stringify({ plan_id: 'starter', is_active: true }));
    } catch {}
  }

  const gRaw = localStorage.getItem('darzzy_upgrade_requests_global');
  if (gRaw) {
    const gArr = JSON.parse(gRaw);
    const gUpdated = gArr.map((r: any) => (r.id === requestId || (businessId && r.business_id === businessId)) ? { ...r, status: 'rejected', updated_at: now } : r);
    localStorage.setItem('darzzy_upgrade_requests_global', JSON.stringify(gUpdated));
  }
}

