import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://njobsromywbjykahutya.supabase.co';
const SUPABASE_KEY = 'sb_publishable_-RKr0wjh1-LjbiyY2EPb-A_hif4jFlM';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function testAll() {
  console.log('=== TESTING SUPABASE TABLES FOR INSERTS/READS ===');

  // Test business_applications
  const testId = '8918f838-2fae-4852-9231-4ea4da19c5d1';
  const testApp = {
    id: testId,
    shop_name: 'Hadia Test Shop',
    owner_name: 'Hadia',
    phone: '03405828894',
    email: 'hadia@darzzy.internal',
    status: 'approved',
    admin_notes: JSON.stringify({
      businessId: testId,
      shopName: 'Hadia Test Shop',
      customers: [
        {
          id: 'cust_test_1',
          name: 'Tariq Mehmood',
          mobile: '03134875992',
          tag: 'Regular',
          orderCount: 1,
          lastVisitDate: '02 Oct 2026',
          createdAt: new Date().toISOString(),
          notes: [],
          measurements: [
            {
              id: 'meas_1',
              garmentType: 'Shalwar Kameez',
              profileName: 'Self',
              unit: 'Inches',
              values: { kameezLength: '40', chest: '22' },
              notes: 'Double stitch',
              updatedAt: new Date().toISOString(),
              updatedBy: 'Master Tailor'
            }
          ],
          familyMembers: []
        }
      ],
      orders: [
        {
          id: 'ord_test_1',
          customerId: 'cust_test_1',
          customerName: 'Tariq Mehmood',
          mobile: '03134875992',
          garment: 'Shalwar Kameez',
          fabric: 'Customer Fabric',
          status: 'Pending',
          date: '02 Oct 2026',
          dueDate: '09 Oct 2026',
          totalAmount: 1200,
          paidAmount: 0,
          notes: 'Test order',
          priority: 'Normal',
          orderNumber: 1
        }
      ]
    })
  };

  const { data: appUpsert, error: appErr } = await supabase
    .from('business_applications')
    .upsert(testApp, { onConflict: 'id' })
    .select('*')
    .single();

  if (appErr) {
    console.error('business_applications upsert failed:', appErr.message);
  } else {
    console.log('✓ business_applications upsert SUCCEEDED:', appUpsert.id);
  }

  // Read back
  const { data: readApp, error: readErr } = await supabase
    .from('business_applications')
    .select('*')
    .or(`phone.eq.03405828894,id.eq.${testId}`)
    .limit(1)
    .single();

  if (readErr) {
    console.error('business_applications read failed:', readErr.message);
  } else {
    const meta = JSON.parse(readApp.admin_notes || '{}');
    console.log('✓ Successfully read back from cloud:');
    console.log('  Shop:', readApp.shop_name);
    console.log('  Customers count:', meta.customers?.length);
    console.log('  Customer sample:', meta.customers?.[0]?.name);
    console.log('  Orders count:', meta.orders?.length);
  }
}

testAll();
