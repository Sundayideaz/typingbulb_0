import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function fixPGSector() {
  try {
    console.log('🔧 Fixing Procter & Gamble sector classification...\n');
    
    // First, find Consumer Staples sector ID
    const { data: consumerStaplesSector } = await supabase
      .from('sectors')
      .select('id, sector_name')
      .eq('sector_name', 'Consumer Staples')
      .single();
    
    if (!consumerStaplesSector) {
      console.log('❌ Consumer Staples sector not found in database');
      return;
    }
    
    console.log('✅ Found Consumer Staples sector:', consumerStaplesSector);
    
    // Update P&G's sector
    const { data: updateResult, error } = await supabase
      .from('companies')
      .update({ sector_id: consumerStaplesSector.id })
      .eq('company_name', 'Procter & Gamble')
      .select('company_name, sectors(sector_name)');
    
    if (error) {
      console.error('❌ Error updating P&G sector:', error);
      return;
    }
    
    console.log('✅ Successfully updated P&G sector:');
    console.log(JSON.stringify(updateResult, null, 2));
    
    // Verify the change
    const { data: verification } = await supabase
      .from('companies')
      .select('company_name, ticker, sectors(sector_name)')
      .eq('company_name', 'Procter & Gamble');
    
    console.log('\n🔍 Verification - P&G is now in:');
    console.log(JSON.stringify(verification, null, 2));
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

fixPGSector();
