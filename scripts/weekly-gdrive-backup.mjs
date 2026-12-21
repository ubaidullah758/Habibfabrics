/**
 * Reusable Weekly Auto-Backup -> Client's Google Drive
 * ---------------------------------------------------
 * Exports a single client's Supabase data in the exact `HABIB_FABRICS_BACKUP_V1`
 * JSON format so any file downloaded from Google Drive restores cleanly via:
 *   Settings -> Data & Backup -> Restore Data
 *
 * Supports TWO Google Drive upload methods (use whichever fits the client):
 *   1) Webhook (Easiest, zero Google Cloud setup, works with personal Gmail):
 *        - GOOGLE_DRIVE_WEBHOOK_URL (Apps Script Web App URL)
 *        - GOOGLE_DRIVE_WEBHOOK_TOKEN (optional shared secret matching script)
 *   2) OAuth2 Drive API v3 (Standard):
 *        - GOOGLE_CLIENT_ID
 *        - GOOGLE_CLIENT_SECRET
 *        - GOOGLE_REFRESH_TOKEN
 *        - GOOGLE_DRIVE_FOLDER_ID
 *
 * Optional flags / env vars:
 *   - SUPABASE_URL (required)
 *   - SUPABASE_SERVICE_ROLE_KEY (required)
 *   - BUSINESS_ID (optional UUID; auto-picks first active business if omitted)
 *   - BACKUP_PREFIX (default: 'habib-fabrics')
 *   - BACKUP_KEEP_COUNT (default: 12 weekly files = ~3 months)
 *   - --dry-run (writes JSON to ./backups/ without uploading to Google Drive)
 */

import fs from 'fs';
import path from 'path';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const DRY_RUN = process.argv.includes('--dry-run');
const SUPABASE_URL = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '';
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const REQUESTED_BUSINESS_ID = (process.env.BUSINESS_ID || '').trim();
const BACKUP_PREFIX = (process.env.BACKUP_PREFIX || 'habib-fabrics')
  .toLowerCase()
  .replace(/[^a-z0-9-_]+/g, '-')
  .replace(/(^-|-$)/g, '') || 'tailor-shop';
const BACKUP_KEEP_COUNT = Math.max(1, Number(process.env.BACKUP_KEEP_COUNT || 12));

// Method 1: Apps Script Webhook (recommended for personal Gmail clients)
const GOOGLE_DRIVE_WEBHOOK_URL = (process.env.GOOGLE_DRIVE_WEBHOOK_URL || '').trim();
const GOOGLE_DRIVE_WEBHOOK_TOKEN = (process.env.GOOGLE_DRIVE_WEBHOOK_TOKEN || '').trim();

// Method 2: Google OAuth2 Drive API v3
const GOOGLE_CLIENT_ID = (process.env.GOOGLE_CLIENT_ID || '').trim();
const GOOGLE_CLIENT_SECRET = (process.env.GOOGLE_CLIENT_SECRET || '').trim();
const GOOGLE_REFRESH_TOKEN = (process.env.GOOGLE_REFRESH_TOKEN || '').trim();
const GOOGLE_DRIVE_FOLDER_ID = (process.env.GOOGLE_DRIVE_FOLDER_ID || '').trim();

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error('[ERROR] Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
});

const isUuid = (s) =>
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(String(s || ''));

/**
 * Paginated fetch so businesses with >1,000 rows are never truncated.
 */
async function fetchAllRows(table, businessId, orderCol) {
  const PAGE_SIZE = 1000;
  let from = 0;
  const rows = [];

  while (true) {
    let query = supabase.from(table).select('*').range(from, from + PAGE_SIZE - 1);
    if (businessId) query = query.eq('business_id', businessId);
    if (orderCol) query = query.order(orderCol, { ascending: false });

    const { data, error } = await query;
    if (error) {
      console.warn(`[WARN] ${table}: ${error.message}`);
      break;
    }
    if (!Array.isArray(data) || data.length === 0) break;
    rows.push(...data);
    if (data.length < PAGE_SIZE) break;
    from += PAGE_SIZE;
  }

  return rows;
}

async function resolveTargetBusiness() {
  if (REQUESTED_BUSINESS_ID && isUuid(REQUESTED_BUSINESS_ID)) {
    const { data } = await supabase
      .from('businesses')
      .select('*')
      .eq('id', REQUESTED_BUSINESS_ID)
      .maybeSingle();
    if (data) return data;
    return { id: REQUESTED_BUSINESS_ID };
  }

  const { data, error } = await supabase
    .from('businesses')
    .select('*')
    .eq('account_status', 'active')
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(`Could not query businesses table: ${error.message}`);
  if (!data?.id) throw new Error('No active business found. Set BUSINESS_ID env var.');
  return data;
}

function buildAppCompatibleBackup(biz, raw) {
  const {
    customersRows,
    measurementsRows,
    ordersRows,
    paymentsRows,
    staffRows,
    assignmentsRows,
    staffPaymentsRows,
  } = raw;

  const customerMap = new Map();
  for (const c of customersRows) customerMap.set(c.id, c);

  const orderMap = new Map();
  for (const o of ordersRows) orderMap.set(o.id, o);

  const staffMap = new Map();
  for (const s of staffRows) staffMap.set(s.id, s);

  const measurementsByCustomer = new Map();
  for (const m of measurementsRows) {
    if (m.is_active === false) continue;
    const list = measurementsByCustomer.get(m.customer_id) || [];
    list.push({
      id: m.id,
      garmentType: m.garment_type,
      profileName: m.profile_name || 'Self',
      personRelation: m.person_relation || undefined,
      personName: m.person_name || undefined,
      unit: m.unit || 'Inches',
      values: m.values && typeof m.values === 'object' ? m.values : {},
      notes: m.notes || '',
      updatedAt: m.updated_at || m.created_at || new Date().toISOString(),
      updatedBy: m.updated_by || 'Master Tailor',
    });
    measurementsByCustomer.set(m.customer_id, list);
  }

  const workshop = {
    businessId: biz.id,
    shopName: biz.shop_name || '',
    tagline: biz.tagline || '',
    ownerName: biz.owner_name || '',
    mobile: biz.phone || '',
    phone: biz.phone || '',
    whatsapp: biz.whatsapp || biz.phone || '',
    email: biz.email || '',
    city: biz.city || '',
    area: biz.area || '',
    address: biz.shop_address || '',
    defaultUnit: biz.default_unit || 'Inches',
    logoUrl: biz.profile_picture_url || '',
    digitalShopLogoUrl: biz.business_logo_url || '',
    coverUrl: biz.cover_image_url || '',
    openingHours: biz.working_hours?.display || '',
    description: biz.business_description || '',
    services: Array.isArray(biz.services_offered) ? biz.services_offered : [],
    specialties: Array.isArray(biz.specialties) ? biz.specialties : [],
    priceRange: biz.price_range || '',
    isPublicOnMarketplace: biz.public_profile !== false,
  };

  const customers = customersRows.map((c) => ({
    id: c.id,
    customerNumber: c.customer_number ?? undefined,
    name: c.name || '',
    mobile: c.mobile || '',
    email: c.email || undefined,
    gender: c.gender || undefined,
    address: c.address || undefined,
    city: c.city || undefined,
    tag: c.tag || 'Regular',
    orderCount: Number(c.order_count || 0),
    lastVisitDate: c.last_visit_date || c.created_at || undefined,
    createdAt: c.created_at || new Date().toISOString(),
    notes: Array.isArray(c.notes) ? c.notes : [],
    familyMembers: Array.isArray(c.family_members) ? c.family_members : [],
    measurements: measurementsByCustomer.get(c.id) || [],
    measurementHistory: [],
  }));

  const orders = ordersRows.map((o) => {
    const cust = customerMap.get(o.customer_id);
    return {
      id: o.id,
      orderNumber: o.order_number ?? undefined,
      customerId: o.customer_id || '',
      customerName: cust?.name || '',
      mobile: cust?.mobile || '',
      garment: o.garment || '',
      fabric: o.fabric || '',
      status: o.status || 'Pending',
      date: o.order_date || o.created_at || new Date().toISOString(),
      dueDate: o.due_date || '',
      totalAmount: Number(o.total_amount || 0),
      paidAmount: Number(o.paid_amount || 0),
      priority: o.priority || 'Normal',
      notes: o.notes || '',
    };
  });

  const payments = paymentsRows.map((p) => {
    const cust = customerMap.get(p.customer_id);
    const ord = orderMap.get(p.order_id);
    return {
      id: p.id,
      paymentNumber: p.payment_number ?? undefined,
      orderId: p.order_id || '',
      orderNumber: ord?.order_number ?? undefined,
      customerId: p.customer_id || '',
      customerName: cust?.name || '',
      mobile: cust?.mobile || '',
      date: p.payment_date || p.created_at || new Date().toISOString(),
      amount: Number(p.amount || 0),
      method: p.method || 'Cash',
      status: p.status || 'Settled',
      note: p.note || '',
    };
  });

  const staff = staffRows.map((s) => {
    const pinMatch = s.notes ? String(s.notes).match(/\[?PIN:(\d{4,6})\]?/i) : null;
    const cleanNotes = s.notes ? String(s.notes).replace(/\s*\[?PIN:\d{4,6}\]?/gi, '').trim() : '';
    return {
      id: s.id,
      businessId: biz.id,
      name: s.name || '',
      phone: s.phone || '',
      role: s.role || 'Worker',
      skills: Array.isArray(s.skills) ? s.skills : [],
      joiningDate: s.joining_date || new Date().toISOString().slice(0, 10),
      payType: s.pay_type || 'Monthly Salary',
      payRate: Number(s.pay_rate || 0),
      active: s.active !== false,
      notes: cleanNotes || undefined,
      pin: pinMatch ? pinMatch[1] : undefined,
      loginEmail: s.login_email || undefined,
    };
  });

  const assignments = assignmentsRows.map((a) => ({
    id: a.id,
    orderId: a.order_id,
    staffId: a.staff_id,
    staffName: staffMap.get(a.staff_id)?.name || '',
    workType: a.work_type || 'Full Order',
    status: a.status || 'Pending',
    assignedAt: a.assigned_at || a.created_at || new Date().toISOString(),
    completedAt: a.completed_at || undefined,
    handoverFromStaffId: a.handover_from_staff_id || undefined,
    handoverNote: a.handover_note || '',
  }));

  const staffPayments = staffPaymentsRows.map((sp) => ({
    id: sp.id,
    staffId: sp.staff_id,
    amount: Number(sp.amount || 0),
    paymentDate: sp.payment_date || sp.created_at || new Date().toISOString(),
    paymentType: sp.payment_type || 'Salary',
    note: sp.note || '',
  }));

  return {
    format: 'HABIB_FABRICS_BACKUP_V1',
    version: '3.0',
    exportedAt: new Date().toISOString(),
    source: 'weekly-auto-backup',
    workshop,
    customers,
    orders,
    payments,
    staff,
    assignments,
    staffPayments,
  };
}

async function uploadViaWebhook(fileName, contentString) {
  const res = await fetch(GOOGLE_DRIVE_WEBHOOK_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    redirect: 'follow',
    body: JSON.stringify({
      token: GOOGLE_DRIVE_WEBHOOK_TOKEN || undefined,
      fileName,
      prefix: BACKUP_PREFIX,
      keepCount: BACKUP_KEEP_COUNT,
      content: contentString,
    }),
  });

  const rawText = await res.text();
  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error(`Webhook returned non-JSON (HTTP ${res.status}): ${rawText.slice(0, 200)}`);
  }

  if (!res.ok || (parsed.status !== 'success' && !parsed.fileId)) {
    throw new Error(`Webhook upload failed: ${JSON.stringify(parsed)}`);
  }
  console.log(`[DRIVE] Uploaded via Apps Script Webhook! File ID: ${parsed.fileId || 'OK'}`);
  if (parsed.pruned) console.log(`[DRIVE] Pruned ${parsed.pruned} old backup file(s).`);
}

async function getOAuthAccessToken() {
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: GOOGLE_CLIENT_ID,
      client_secret: GOOGLE_CLIENT_SECRET,
      refresh_token: GOOGLE_REFRESH_TOKEN,
      grant_type: 'refresh_token',
    }),
  });
  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(`OAuth token refresh failed: ${JSON.stringify(data)}`);
  }
  return data.access_token;
}

async function uploadViaOAuthDriveApi(fileName, contentString) {
  const accessToken = await getOAuthAccessToken();
  const boundary = `BACKUP_BOUNDARY_${Date.now()}`;
  const metadata = {
    name: fileName,
    mimeType: 'application/json',
    ...(GOOGLE_DRIVE_FOLDER_ID ? { parents: [GOOGLE_DRIVE_FOLDER_ID] } : {}),
  };

  const body =
    `--${boundary}\r\n` +
    `Content-Type: application/json; charset=UTF-8\r\n\r\n` +
    `${JSON.stringify(metadata)}\r\n` +
    `--${boundary}\r\n` +
    `Content-Type: application/json\r\n\r\n` +
    `${contentString}\r\n` +
    `--${boundary}--`;

  const uploadRes = await fetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body,
    }
  );
  const uploadData = await uploadRes.json();
  if (!uploadRes.ok || !uploadData.id) {
    throw new Error(`Drive API upload failed: ${JSON.stringify(uploadData)}`);
  }
  console.log(`[DRIVE] Uploaded via OAuth2 Drive API! File: ${uploadData.name} (${uploadData.id})`);

  // Auto-prune old backups in the same folder matching BACKUP_PREFIX
  if (GOOGLE_DRIVE_FOLDER_ID) {
    const q = encodeURIComponent(
      `'${GOOGLE_DRIVE_FOLDER_ID}' in parents and name contains '${BACKUP_PREFIX}-backup-' and trashed = false`
    );
    const listRes = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${q}&orderBy=createdTime desc&pageSize=100&fields=files(id,name,createdTime)`,
      { headers: { Authorization: `Bearer ${accessToken}` } }
    );
    const listData = await listRes.json();
    const files = Array.isArray(listData.files) ? listData.files : [];
    const toDelete = files.slice(BACKUP_KEEP_COUNT);
    for (const f of toDelete) {
      await fetch(`https://www.googleapis.com/drive/v3/files/${f.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      console.log(`[DRIVE] Pruned old backup: ${f.name}`);
    }
  }
}

async function main() {
  console.log(`[BACKUP] Starting weekly backup for prefix: ${BACKUP_PREFIX}`);
  const biz = await resolveTargetBusiness();
  console.log(`[BACKUP] Business: ${biz.shop_name || biz.id} (${biz.id})`);

  const [
    customersRows,
    measurementsRows,
    ordersRows,
    paymentsRows,
    staffRows,
    assignmentsRows,
    staffPaymentsRows,
  ] = await Promise.all([
    fetchAllRows('customers', biz.id, 'created_at'),
    fetchAllRows('measurements', biz.id, 'updated_at'),
    fetchAllRows('orders', biz.id, 'created_at'),
    fetchAllRows('payments', biz.id, 'payment_date'),
    fetchAllRows('staff_members', biz.id, 'name'),
    fetchAllRows('order_staff_assignments', biz.id, 'assigned_at'),
    fetchAllRows('staff_payments', biz.id, 'payment_date'),
  ]);

  const backup = buildAppCompatibleBackup(biz, {
    customersRows,
    measurementsRows,
    ordersRows,
    paymentsRows,
    staffRows,
    assignmentsRows,
    staffPaymentsRows,
  });

  const dateStr = new Date().toISOString().slice(0, 10);
  const fileName = `${BACKUP_PREFIX}-backup-${dateStr}.json`;
  const jsonContent = JSON.stringify(backup, null, 2);
  const sizeKB = (Buffer.byteLength(jsonContent, 'utf8') / 1024).toFixed(1);

  console.log(
    `[BACKUP] Snapshot ready: ${fileName} (${sizeKB} KB) — ` +
      `${backup.customers.length} customers, ${backup.orders.length} orders, ` +
      `${backup.payments.length} payments, ${backup.staff.length} workers.`
  );

  if (DRY_RUN) {
    const outDir = path.join(process.cwd(), 'backups');
    fs.mkdirSync(outDir, { recursive: true });
    const outPath = path.join(outDir, fileName);
    fs.writeFileSync(outPath, jsonContent, 'utf8');
    console.log(`[DRY-RUN] Saved locally to ${outPath} (skipped Google Drive upload).`);
    return;
  }

  if (GOOGLE_DRIVE_WEBHOOK_URL) {
    await uploadViaWebhook(fileName, jsonContent);
  } else if (GOOGLE_CLIENT_ID && GOOGLE_CLIENT_SECRET && GOOGLE_REFRESH_TOKEN) {
    await uploadViaOAuthDriveApi(fileName, jsonContent);
  } else {
    throw new Error(
      'No Google Drive credentials configured. Set GOOGLE_DRIVE_WEBHOOK_URL OR (GOOGLE_CLIENT_ID + GOOGLE_CLIENT_SECRET + GOOGLE_REFRESH_TOKEN).'
    );
  }

  console.log('[BACKUP] Completed successfully!');
}

main().catch((err) => {
  console.error('[FATAL]', err.message || err);
  process.exit(1);
});
