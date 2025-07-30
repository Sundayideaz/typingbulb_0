import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function checkSP500Data() {
  console.log('🔍 Checking for S&P 500 data in database...');
  
  // Check company_sectors table for any data
  const { data: allCompanies, error: allError } = await supabase
    .from('company_sectors')
    .select('*')
    .eq('is_active', true)
    .limit(10);
    
  if (!allError && allCompanies && allCompanies.length > 0) {
    console.log(`\n📊 Found ${allCompanies.length} companies in database (showing first 10):`);
    allCompanies.forEach(company => {
      console.log(`  - ${company.company_name} → ${company.sector_name}`);
    });
    
    // Now check specifically for General Electric
    const { data: geData, error: geError } = await supabase
      .from('company_sectors')
      .select('*')
      .ilike('company_name', '%general electric%')
      .eq('is_active', true);
      
    if (!geError && geData && geData.length > 0) {
      console.log('\n⚡ General Electric entries found:');
      geData.forEach(entry => {
        console.log(`  - Company: ${entry.company_name}`);
        console.log(`  - Sector: ${entry.sector_name}`);
        console.log(`  - Category ID: ${entry.sector_category_id}`);
        console.log(`  - Description: ${entry.description || 'N/A'}`);
        console.log('  ---');
      });
    } else {
      console.log('\n❌ No General Electric found, but other companies exist');
    }
    
    // Check for any companies in Financials sector
    const { data: financials, error: finError } = await supabase
      .from('company_sectors')
      .select('*')
      .eq('sector_name', 'Financials')
      .eq('is_active', true)
      .limit(5);
      
    if (!finError && financials && financials.length > 0) {
      console.log('\n💰 Companies in Financials sector:');
      financials.forEach(company => {
        console.log(`  - ${company.company_name}`);
      });
    }
    
  } else {
    console.log('\n❌ No companies found in database');
    if (allError) {
      console.error('Error:', allError);
    }
  }
  
  // Check total count
  const { count, error: countError } = await supabase
    .from('company_sectors')
    .select('*', { count: 'exact', head: true })
    .eq('is_active', true);
    
  if (!countError) {
    console.log(`\n📈 Total active companies in database: ${count}`);
  }
}

checkSP500Data().catch(console.error);
