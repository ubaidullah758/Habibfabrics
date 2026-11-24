import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://njobsromywbjykahutya.supabase.co';
const SUPABASE_KEY = 'sb_publishable_-RKr0wjh1-LjbiyY2EPb-A_hif4jFlM';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function cleanSlateWipe() {
  console.log('=== STARTING DARZZY CLEAN SLATE RESET ===');

  const tablesToClear = [
    'order_staff_assignments',
    'staff_payments',
    'staff_members',
    'payments',
    'measurements',
    'customer_measurements',
    'orders',
    'customers',
    'inventory_logs',
    'inventory_items',
    'inventory_branches',
    'inventory_categories',
    'inventory_units',
    'pos_sales',
    'workshop_expenses',
    'inquiries',
    'admin_notifications',
    'subscription_payments',
    'subscription_billing_periods',
    'subscriptions'
  ];

  for (const table of tablesToClear) {
    try {
      const { error } = await supabase.from(table).delete().neq('id', '00000000-0000-0000-0000-000000000000');
      if (error) {
        console.warn(`Note clearing table ${table}: ${error.message}`);
      } else {
        console.log(`✓ Cleared ${table}`);
      }
    } catch (err) {
      console.warn(`Exception clearing ${table}:`, err.message);
    }
  }

  // Clear all non-admin businesses
  try {
    const { data: bizList } = await supabase.from('businesses').select('id, phone, email');
    if (Array.isArray(bizList)) {
      for (const b of bizList) {
        const isSuperAdmin = (b.phone && b.phone.includes('3004875992')) || (b.email === 'admin@darzzy.com');
        if (!isSuperAdmin) {
          await supabase.from('businesses').delete().eq('id', b.id);
          console.log(`✓ Deleted test business ${b.id} (${b.phone || b.email})`);
        }
      }
    }
  } catch (err) {
    console.warn('Exception clearing businesses:', err.message);
  }

  // Clear all non-admin business applications & reset blacklist
  try {
    const { data: apps } = await supabase.from('business_applications').select('id, phone, email, shop_name');
    if (Array.isArray(apps)) {
      for (const app of apps) {
        const isSuperAdmin = (app.phone && app.phone.includes('3004875992')) || (app.email === 'admin@darzzy.com');
        const isBlacklistRecord = app.shop_name === '__DARZZY_DELETED_BLACKLIST__';
        
        if (isBlacklistRecord) {
          // Reset blacklist to empty
          await supabase.from('business_applications').update({
            admin_notes: JSON.stringify({ deletedKeys: [] }),
            status: 'system'
          }).eq('id', app.id);
          console.log(`✓ Reset __DARZZY_DELETED_BLACKLIST__ in business_applications to empty`);
        } else if (!isSuperAdmin) {
          await supabase.from('business_applications').delete().eq('id', app.id);
          console.log(`✓ Deleted application ${app.id} (${app.shop_name} - ${app.phone})`);
        }
      }
    }
  } catch (err) {
    console.warn('Exception clearing business_applications:', err.message);
  }

  // Reset platform_settings deleted_business_keys and upgrade requests
  try {
    await supabase.from('platform_settings').upsert({
      key: 'deleted_business_keys',
      value: JSON.stringify([]),
      updated_at: new Date().toISOString()
    }, { onConflict: 'key' });
    console.log(`✓ Reset platform_settings.deleted_business_keys to []`);

    await supabase.from('platform_settings').upsert({
      key: 'subscription_upgrade_requests',
      value: JSON.stringify([]),
      updated_at: new Date().toISOString()
    }, { onConflict: 'key' });
    console.log(`✓ Reset platform_settings.subscription_upgrade_requests to []`);

    // Ensure Super Admin PIN is set to 786786
    await supabase.from('platform_settings').upsert({
      key: 'super_admin_pin',
      value: '786786',
      updated_at: new Date().toISOString()
    }, { onConflict: 'key' });
    console.log(`✓ Super Admin PIN set to 786786 in platform_settings`);

    // Super Admin password
    await supabase.from('platform_settings').upsert({
      key: 'super_admin_password',
      value: 'dz78678600',
      updated_at: new Date().toISOString()
    }, { onConflict: 'key' });
    console.log(`✓ Super Admin Password set to dz78678600 in platform_settings`);
  } catch (err) {
    console.warn('Exception resetting platform_settings:', err.message);
  }

  console.log('=== DARZZY DATABASE IS NOW COMPLETELY CLEAN AND READY! ===');
}

cleanSlateWipe();
