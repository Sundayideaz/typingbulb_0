import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function checkCompanySectors() {
  try {
    console.log('🔍 Checking company sectors...\n');
    
    // Check P&G
    const { data: pgData } = await supabase
      .from('companies')
      .select('company_name, ticker, sectors(sector_name)')
      .ilike('company_name', '%procter%');
    
    // Check J&J  
    const { data: jjData } = await supabase
      .from('companies')
      .select('company_name, ticker, sectors(sector_name)')
      .ilike('company_name', '%johnson%');
      
    console.log('📊 Procter & Gamble:');
    console.log(JSON.stringify(pgData, null, 2));
    console.log('\n📊 Johnson & Johnson:');
    console.log(JSON.stringify(jjData, null, 2));
    
    // If they're in the same sector, show all companies in that sector
    if (pgData?.[0]?.sectors?.sector_name && jjData?.[0]?.sectors?.sector_name) {
      const pgSector = pgData[0].sectors.sector_name;
      const jjSector = jjData[0].sectors.sector_name;
      
      console.log(`\n🏷️ P&G Sector: ${pgSector}`);
      console.log(`🏷️ J&J Sector: ${jjSector}`);
      
      if (pgSector === jjSector) {
        console.log(`\n✅ Both companies are in the same sector: ${pgSector}`);
        console.log('This explains why clicking P&G activates J&J as a peer company.\n');
        
        // Show all companies in this sector
        const { data: sectorData } = await supabase
          .from('companies')
          .select('company_name, ticker, sectors(sector_name)')
          .eq('sectors.sector_name', pgSector)
          .limit(10);
          
        console.log(`📋 All companies in ${pgSector} sector (first 10):`);
        sectorData?.forEach(company => {
          console.log(`  • ${company.company_name} (${company.ticker})`);
        });
      } else {
        console.log(`\n❓ Companies are in different sectors - this shouldn't cause peer activation.`);
      }
    }
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

checkCompanySectors();
