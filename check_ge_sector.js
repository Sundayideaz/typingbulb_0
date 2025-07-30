import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function checkGE() {
  console.log('🔍 Checking General Electric sector classification...');
  
  const { data, error } = await supabase
    .from('company_sectors')
    .select('*')
    .ilike('company_name', '%general electric%')
    .eq('is_active', true);
    
  if (error) {
    console.error('❌ Error:', error);
    return;
  }
  
  if (data && data.length > 0) {
    console.log('📊 General Electric entries found:');
    data.forEach(entry => {
      console.log(`  - Company: ${entry.company_name}`);
      console.log(`  - Sector: ${entry.sector_name}`);
      console.log(`  - Category ID: ${entry.sector_category_id}`);
      console.log(`  - Description: ${entry.description || 'N/A'}`);
      console.log('  ---');
    });
  } else {
    console.log('❌ No General Electric entries found');
    
    // Try broader search
    console.log('\n🔍 Searching for any "GE" entries...');
    const { data: geData, error: geError } = await supabase
      .from('company_sectors')
      .select('*')
      .or('company_name.ilike.%ge%,company_name.ilike.%general%')
      .eq('is_active', true);
      
    if (!geError && geData && geData.length > 0) {
      console.log('📊 Related entries found:');
      geData.forEach(entry => {
        console.log(`  - Company: ${entry.company_name}`);
        console.log(`  - Sector: ${entry.sector_name}`);
      });
    }
  }
}

checkGE().catch(console.error);
