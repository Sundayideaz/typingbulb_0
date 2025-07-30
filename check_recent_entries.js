import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function checkRecentEntries() {
  const { data } = await supabase
    .from('company_sectors')
    .select('company_name, description')
    .order('created_at', { ascending: false })
    .limit(5);

  console.log('📊 Recent company entries:');
  data?.forEach((item, i) => {
    console.log(`${i+1}. ${item.company_name}`);
    console.log(`   Description: ${item.description}`);
    console.log('');
  });
}

checkRecentEntries();
