import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function fixAllSectorMismatches() {
  try {
    console.log('🔧 Fixing all sector mismatches...\n');
    
    // Define the fixes needed
    const fixes = [
      { company: 'Adobe Inc.', ticker: 'ADBE', correctSector: 'Information Technology' },
      { company: 'Canon', ticker: '7751.T', correctSector: 'Consumer Discretionary' },
      { company: 'NVIDIA Corporation', ticker: 'NVDA', correctSector: 'Information Technology' },
      { company: 'Procter & Gamble', ticker: 'PG', correctSector: 'Consumer Staples' },
      { company: 'Salesforce Inc.', ticker: 'CRM', correctSector: 'Information Technology' },
      { company: 'The Walt Disney Company', ticker: 'DIS', correctSector: 'Consumer Discretionary' }
    ];
    
    // Get all sectors for mapping
    const { data: sectors } = await supabase
      .from('sectors')
      .select('id, sector_name');
    
    const sectorMap = {};
    sectors.forEach(s => sectorMap[s.sector_name] = s.id);
    
    console.log('📋 Available sectors:', Object.keys(sectorMap).join(', '));
    console.log('');
    
    let successCount = 0;
    let errorCount = 0;
    
    for (const fix of fixes) {
      try {
        const sectorId = sectorMap[fix.correctSector];
        
        if (!sectorId) {
          console.log(`❌ Sector "${fix.correctSector}" not found for ${fix.company}`);
          errorCount++;
          continue;
        }
        
        // Update the company's sector
        const { data, error } = await supabase
          .from('companies')
          .update({ sector_id: sectorId })
          .eq('company_name', fix.company)
          .select('company_name, ticker, sectors(sector_name)');
        
        if (error) {
          console.log(`❌ Error updating ${fix.company}:`, error.message);
          errorCount++;
        } else if (data && data.length > 0) {
          console.log(`✅ ${fix.company} (${fix.ticker}): Updated to ${fix.correctSector}`);
          successCount++;
        } else {
          console.log(`⚠️ ${fix.company}: No rows updated (company might not exist)`);
          errorCount++;
        }
        
      } catch (err) {
        console.log(`❌ Error processing ${fix.company}:`, err.message);
        errorCount++;
      }
    }
    
    console.log('\n📊 SUMMARY:');
    console.log(`✅ Successfully updated: ${successCount} companies`);
    console.log(`❌ Errors: ${errorCount} companies`);
    
    // Clean up test entries
    console.log('\n🧹 Cleaning up test entries...');
    const testCompanies = ['Company_1', 'Company_2', 'Company_3'];
    
    for (const testCompany of testCompanies) {
      const { error } = await supabase
        .from('companies')
        .delete()
        .eq('company_name', testCompany);
      
      if (error) {
        console.log(`❌ Error deleting ${testCompany}:`, error.message);
      } else {
        console.log(`🗑️ Deleted test entry: ${testCompany}`);
      }
    }
    
    console.log('\n🎉 All sector fixes completed!');
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

fixAllSectorMismatches();
