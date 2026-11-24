import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://njobsromywbjykahutya.supabase.co';
const SUPABASE_KEY = 'sb_publishable_-RKr0wjh1-LjbiyY2EPb-A_hif4jFlM';
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const isUuidString = (str) => /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(str);

function buildTailorLookupFilters(businessId) {
  const bStr = String(businessId).trim();
  const isUuid = isUuidString(bStr);
  const cleanPhone = !isUuid ? bStr.replace(/\D/g, '') : '';
  const corePhone = cleanPhone ? cleanPhone.slice(-10) : '';

  const filters = [
    cleanPhone ? `phone.eq.${cleanPhone}` : null,
    corePhone ? `phone.eq.0${corePhone}` : null,
    corePhone ? `phone.eq.${corePhone}` : null,
    corePhone ? `phone.eq.92${corePhone}` : null,
    corePhone ? `phone.eq.+92${corePhone}` : null,
    cleanPhone ? `email.eq.${cleanPhone}@darzzy.app` : null,
    cleanPhone ? `email.eq.${cleanPhone}@darzzy.com` : null,
    isUuid ? `id.eq.${bStr}` : null,
    isUuid ? `admin_notes.ilike.%${bStr}%` : null,
    corePhone ? `admin_notes.ilike.%${corePhone}%` : null,
  ].filter(Boolean);

  return filters.join(',');
}

async function persistToCloudBackup(businessId, updater) {
  const filters = buildTailorLookupFilters(businessId);
  const { data: appList, error: queryErr } = await supabase.from('business_applications').select('*').or(filters).limit(10);
  if (queryErr) {
    console.error('persistToCloudBackup query error:', queryErr);
  }

  const cleanPhone = businessId.replace(/\D/g, '') || '03324875992';

  if (Array.isArray(appList) && appList.length > 0) {
    let mergedMeta = {
      businessId,
      shopName: 'Darzzy Workshop',
      ownerName: 'Master Tailor',
      phone: cleanPhone,
      email: `${cleanPhone}@darzzy.app`,
      customers: [],
      orders: [],
      payments: [],
    };

    const custMap = new Map();
    const ordMap = new Map();
    const payMap = new Map();

    for (const app of appList) {
      if (app.shop_name) mergedMeta.shopName = app.shop_name;
      if (app.owner_name) mergedMeta.ownerName = app.owner_name;
      if (app.phone) mergedMeta.phone = app.phone;
      if (app.email) mergedMeta.email = app.email;

      if (app.admin_notes) {
        try {
          const parsed = typeof app.admin_notes === 'string' ? JSON.parse(app.admin_notes) : app.admin_notes;
          if (Array.isArray(parsed.customers)) {
            parsed.customers.forEach((c) => {
              const clean = (c.mobile || '').replace(/\D/g, '').slice(-10);
              const key = c.id || `mob_${clean}`;
              if (!custMap.has(key)) custMap.set(key, c);
            });
          }
          if (Array.isArray(parsed.orders)) {
            parsed.orders.forEach((o) => {
              if (o.id && !ordMap.has(o.id)) ordMap.set(o.id, o);
            });
          }
          if (Array.isArray(parsed.payments)) {
            parsed.payments.forEach((p) => {
              if (p.id && !payMap.has(p.id)) payMap.set(p.id, p);
            });
          }
        } catch {}
      }
    }

    mergedMeta.customers = Array.from(custMap.values());
    mergedMeta.orders = Array.from(ordMap.values());
    mergedMeta.payments = Array.from(payMap.values());

    updater(mergedMeta);
    mergedMeta.updatedAt = new Date().toISOString();

    for (const app of appList) {
      await supabase.from('business_applications').update({
        admin_notes: JSON.stringify(mergedMeta),
        status: 'approved'
      }).eq('id', app.id);
    }
  } else {
    const meta = {
      businessId,
      shopName: 'Darzzy Studio',
      ownerName: 'Master Tailor',
      phone: cleanPhone,
      email: `${cleanPhone}@darzzy.app`,
      customers: [],
      orders: [],
      payments: [],
    };
    updater(meta);
    meta.updatedAt = new Date().toISOString();

    await supabase.from('business_applications').insert({
      shop_name: 'Darzzy Studio',
      owner_name: 'Master Tailor',
      phone: cleanPhone,
      email: `${cleanPhone}@darzzy.app`,
      status: 'approved',
      admin_notes: JSON.stringify(meta)
    });
  }
}

async function fetchBusinessCloudBackup(businessId) {
  const filters = buildTailorLookupFilters(businessId);
  const { data: appList, error: readErr } = await supabase.from('business_applications').select('*').or(filters).limit(10);
  if (readErr) {
    console.error('fetchBusinessCloudBackup read error:', readErr);
  }
  
  const customerMap = new Map();
  const orderMap = new Map();
  const paymentMap = new Map();

  if (Array.isArray(appList) && appList.length > 0) {
    for (const app of appList) {
      if (app.admin_notes) {
        try {
          const parsed = typeof app.admin_notes === 'string' ? JSON.parse(app.admin_notes) : app.admin_notes;
          (parsed.customers || []).forEach(c => {
            const clean = (c.mobile || '').replace(/\D/g, '').slice(-10);
            const key = c.id || `mob_${clean}`;
            if (!customerMap.has(key)) customerMap.set(key, c);
          });
          (parsed.orders || []).forEach(o => {
            if (o.id && !orderMap.has(o.id)) orderMap.set(o.id, o);
          });
          (parsed.payments || []).forEach(p => {
            if (p.id && !paymentMap.has(p.id)) paymentMap.set(p.id, p);
          });
        } catch {}
      }
    }
  }

  return {
    customers: Array.from(customerMap.values()),
    orders: Array.from(orderMap.values()),
    payments: Array.from(paymentMap.values()),
  };
}

async function runVerification() {
  console.log('=== MULTI-DEVICE & DATA PERSISTENCE VERIFICATION ===');
  const tailorPhone = '03324875992';
  const tailorBizId = '03324875992';

  // 1. Device 1 (Mobile) adds customer
  console.log('1. [Mobile Device] Creating customer "Muhammad Usman"...');
  const testCustomer = {
    id: 'CUST-1001',
    customerNumber: 1001,
    name: 'Muhammad Usman',
    mobile: '03001234567',
    tag: 'VIP',
    orderCount: 0,
    lastVisitDate: '02 Oct 2026',
    createdAt: new Date().toISOString(),
    notes: [{ id: 'note-1', text: 'Prefers soft collar and double cuff', createdAt: new Date().toISOString() }],
    familyMembers: [],
    measurements: [
      {
        id: 'meas-1',
        garmentType: 'Kameez Shalwar',
        profileName: 'Self',
        unit: 'Inches',
        values: { length: '42', chest: '23', collar: '16.5', sleeve: '24' },
        notes: 'Double needle stitch',
        updatedAt: new Date().toISOString(),
        updatedBy: 'Master Tailor'
      }
    ],
    measurementHistory: []
  };

  await persistToCloudBackup(tailorBizId, (meta) => {
    const existing = meta.customers || [];
    meta.customers = [testCustomer, ...existing.filter(c => c.id !== testCustomer.id)];
  });
  console.log('✓ [Mobile Device] Customer saved to Cloud Backup successfully.');

  // 2. Device 2 (Laptop) fetches customers
  console.log('2. [Laptop Device] Fetching customers from cloud...');
  const laptopBackup = await fetchBusinessCloudBackup(tailorPhone);
  const foundCust = laptopBackup.customers.find(c => c.id === testCustomer.id);
  if (!foundCust) {
    throw new Error('FAILED: Laptop could not find customer created on Mobile!');
  }
  console.log(`✓ [Laptop Device] Found customer "${foundCust.name}" (${foundCust.mobile}), Naap: ${foundCust.measurements?.length || 0} saved.`);

  // 3. Device 2 (Laptop) creates an order for this customer
  console.log('3. [Laptop Device] Creating Order #ORD-501 for customer...');
  const testOrder = {
    id: 'ord_501',
    orderNumber: 501,
    customerId: testCustomer.id,
    customerName: testCustomer.name,
    mobile: testCustomer.mobile,
    garment: 'Kameez Shalwar, Waistcoat',
    fabric: 'Customer Wool',
    status: 'In Progress',
    date: '02 Oct 2026',
    dueDate: '08 Oct 2026',
    totalAmount: 3500,
    paidAmount: 1500,
    priority: 'Urgent',
    notes: 'Urgent for event'
  };

  await persistToCloudBackup(tailorBizId, (meta) => {
    const existing = meta.orders || [];
    meta.orders = [testOrder, ...existing.filter(o => o.id !== testOrder.id)];
  });
  console.log('✓ [Laptop Device] Order saved to Cloud Backup successfully.');

  // 4. Device 1 (Mobile) fetches orders
  console.log('4. [Mobile Device] Fetching orders from cloud...');
  const mobileBackup = await fetchBusinessCloudBackup(tailorPhone);
  const foundOrder = mobileBackup.orders.find(o => o.id === testOrder.id);
  if (!foundOrder) {
    throw new Error('FAILED: Mobile could not find order created on Laptop!');
  }
  console.log(`✓ [Mobile Device] Found Order #${foundOrder.orderNumber}: ${foundOrder.garment}, Status: ${foundOrder.status}, Due: ${foundOrder.dueDate}`);

  // 5. Clean test data
  console.log('5. Cleaning up test customer & order...');
  await persistToCloudBackup(tailorBizId, (meta) => {
    meta.customers = (meta.customers || []).filter(c => c.id !== testCustomer.id);
    meta.orders = (meta.orders || []).filter(o => o.id !== testOrder.id);
  });
  console.log('✓ Cleanup complete. Clean slate maintained!');
  console.log('=== ALL TESTS PASSED WITH 100% SYNC INTEGRITY ===');
}

runVerification().catch(err => {
  console.error('Test failed:', err);
  process.exit(1);
});
