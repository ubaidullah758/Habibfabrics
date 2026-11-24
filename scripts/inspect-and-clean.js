import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://njobsromywbjykahutya.supabase.co';
const SUPABASE_KEY = 'sb_publishable_-RKr0wjh1-LjbiyY2EPb-A_hif4jFlM';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

async function main() {
  console.log('=== CHECKING SUPABASE DATA ===');
  
  const tables = [
    'businesses',
    'business_applications',
    'customers',
    'measurements',
    'orders',
    'payments',
    'staff_members',
    'platform_settings'
  ];

  for (const table of tables) {
    try {
      const { data, error } = await supabase.from(table).select('*').limit(10);
      if (error) {
        console.log(`Table ${table}: Error -> ${error.message}`);
      } else {
        console.log(`Table ${table}: Count = ${data?.length || 0}`);
        if (data && data.length > 0) {
          console.log(`  Sample:`, data.slice(0, 3).map(r => ({ id: r.id, name: r.name || r.shop_name || r.key, phone: r.phone })));
        }
      }
    } catch (err) {
      console.log(`Table ${table}: Exception -> ${err.message}`);
    }
  }
}

main();
