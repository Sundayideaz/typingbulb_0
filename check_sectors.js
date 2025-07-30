import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function checkSectors() {
  console.log('🔍 Checking sector classifications...');
  
  // Get all companies in Financials sector
  const { data: financials, error: finError } = await supabase
    .from('company_sectors')
    .select('*')
    .eq('sector_name', 'Financials')
    .eq('is_active', true)
    .order('company_name');
    
  if (!finError && financials) {
    console.log('\n💰 Companies classified as FINANCIALS:');
    financials.forEach(company => {
      console.log(`  - ${company.company_name}`);
    });
  }
  
  // Get all companies in Industrials sector
  const { data: industrials, error: indError } = await supabase
    .from('company_sectors')
    .select('*')
    .eq('sector_name', 'Industrials')
    .eq('is_active', true)
    .order('company_name');
    
  if (!indError && industrials) {
    console.log('\n🏭 Companies classified as INDUSTRIALS:');
    industrials.forEach(company => {
      console.log(`  - ${company.company_name}`);
    });
  }
  
  // Search for any company with "electric" in the name
  const { data: electric, error: elecError } = await supabase
    .from('company_sectors')
    .select('*')
    .ilike('company_name', '%electric%')
    .eq('is_active', true);
    
  if (!elecError && electric && electric.length > 0) {
    console.log('\n⚡ Companies with "electric" in name:');
    electric.forEach(company => {
      console.log(`  - ${company.company_name} → ${company.sector_name}`);
    });
  }
  
  // Get sector distribution
  const { data: sectorStats, error: statsError } = await supabase
    .from('company_sectors')
    .select('sector_name')
    .eq('is_active', true);
    
  if (!statsError && sectorStats) {
    const sectorCounts = {};
    sectorStats.forEach(item => {
      sectorCounts[item.sector_name] = (sectorCounts[item.sector_name] || 0) + 1;
    });
    
    console.log('\n📊 Sector Distribution:');
    Object.entries(sectorCounts)
      .sort(([,a], [,b]) => b - a)
      .forEach(([sector, count]) => {
        console.log(`  - ${sector}: ${count} companies`);
      });
  }
}

checkSectors().catch(console.error);
