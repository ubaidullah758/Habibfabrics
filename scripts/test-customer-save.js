import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://njobsromywbjykahutya.supabase.co';
const SUPABASE_KEY = 'sb_publishable_-RKr0wjh1-LjbiyY2EPb-A_hif4jFlM';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function testSave() {
  console.log('=== TESTING BUSINESS & CUSTOMER PERSISTENCE ===');

  // Test with a phone number (e.g. 03405828894 / Hadia Shop)
  const phone = '03405828894';
  const shopName = 'Hadia Shop';
  const email = 'hadia@darzzy.internal';

  // 1. Check or create in businesses
  let bizId = null;
  const { data: existingBiz } = await supabase
    .from('businesses')
    .select('id, phone, shop_name')
    .or(`phone.eq.${phone},phone.eq.03405828894,email.eq.${email}`)
    .maybeSingle();

  if (existingBiz?.id) {
    bizId = existingBiz.id;
    console.log('Found existing business in businesses table:', bizId);
  } else {
    // Insert into businesses
    const { data: newBiz, error: bErr } = await supabase
      .from('businesses')
      .insert({
        shop_name: shopName,
        owner_name: 'Hadia Tailor',
        phone: phone,
        email: email,
        account_status: 'active'
      })
      .select('id')
      .single();

    if (bErr) {
      console.warn('Could not insert into businesses:', bErr.message);
    } else {
      bizId = newBiz.id;
      console.log('Created new business in businesses table:', bizId);
    }
  }

  // 2. Check or create in business_applications
  const { data: appRow } = await supabase
    .from('business_applications')
    .select('id, admin_notes')
    .eq('phone', phone)
    .maybeSingle();

  if (!appRow) {
    const { data: newApp, error: aErr } = await supabase
      .from('business_applications')
      .insert({
        shop_name: shopName,
        owner_name: 'Hadia Tailor',
        phone: phone,
        email: email,
        status: 'approved',
        admin_notes: JSON.stringify({ businessId: bizId, shopName, customers: [], orders: [] })
      })
      .select('id')
      .single();

    if (aErr) {
      console.warn('Could not insert business_applications:', aErr.message);
    } else {
      console.log('Created new application in business_applications:', newApp.id);
      if (!bizId) bizId = newApp.id;
    }
  }

  console.log('Resolved Authoritative Business ID:', bizId);

  // 3. Insert customer
  if (bizId) {
    const { data: cust, error: cErr } = await supabase
      .from('customers')
      .insert({
        business_id: bizId,
        name: 'Tariq Mehmood (Test)',
        mobile: '03134875992',
        tag: 'Regular',
        notes: [],
        order_count: 0,
        last_visit_date: new Date().toISOString()
      })
      .select('*')
      .single();

    if (cErr) {
      console.error('Customer insert failed:', cErr.message);
    } else {
      console.log('✓ Customer inserted successfully in customers table:', cust);
    }

    // 4. Fetch customers
    const { data: fetched, error: fErr } = await supabase
      .from('customers')
      .select('*')
      .eq('business_id', bizId);

    console.log('✓ Fetched customers count:', fetched?.length, 'Error:', fErr?.message);
  }
}

testSave();
