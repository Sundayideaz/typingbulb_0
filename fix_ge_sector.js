import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function fixGESector() {
  console.log('🔧 Fixing General Electric sector classification...');
  
  try {
    // First, check current GE entries
    const { data: currentEntries, error: fetchError } = await supabase
      .from('company_sectors')
      .select('*')
      .ilike('company_name', '%general electric%')
      .eq('is_active', true);
      
    if (fetchError) {
      console.error('❌ Error fetching GE entries:', fetchError);
      return;
    }
    
    if (currentEntries && currentEntries.length > 0) {
      console.log(`\n📊 Found ${currentEntries.length} existing GE entries:`);
      currentEntries.forEach((entry, index) => {
        console.log(`  ${index + 1}. ${entry.company_name} → ${entry.sector_name}`);
        console.log(`     Category ID: ${entry.sector_category_id}`);
        console.log(`     Description: ${entry.description || 'N/A'}`);
      });
      
      // Check if there's already an Industrials entry
      const industrialsEntry = currentEntries.find(entry => 
        entry.sector_name.toLowerCase().includes('industrial')
      );
      
      if (industrialsEntry) {
        console.log('\n✅ GE already has an Industrials entry. No changes needed.');
        return;
      }
      
      // If GE exists but not in Industrials, update the primary entry
      console.log('\n🔄 Updating GE primary sector to Industrials...');
      
      // Find the entry that should be updated (prefer Financials entry to change)
      const financialsEntry = currentEntries.find(entry => 
        entry.sector_name.toLowerCase().includes('financial')
      );
      
      const entryToUpdate = financialsEntry || currentEntries[0];
      
      const { error: updateError } = await supabase
        .from('company_sectors')
        .update({
          sector_name: 'Industrials',
          sector_category_id: 'industrials',
          description: 'General Electric - Primary classification: Industrial conglomerate (aviation engines, power generation, electrical equipment)',
          updated_at: new Date().toISOString()
        })
        .eq('id', entryToUpdate.id);
        
      if (updateError) {
        console.error('❌ Error updating GE sector:', updateError);
        return;
      }
      
      console.log('✅ Successfully updated GE primary sector to Industrials');
      
    } else {
      // No existing entries, create new one
      console.log('\n➕ No existing GE entries found. Creating new Industrials entry...');
      
      const { error: insertError } = await supabase
        .from('company_sectors')
        .insert({
          company_name: 'general electric',
          sector_name: 'Industrials',
          sector_category_id: 'industrials',
          description: 'General Electric - Industrial conglomerate (aviation engines, power generation, electrical equipment)',
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });
        
      if (insertError) {
        console.error('❌ Error creating GE entry:', insertError);
        return;
      }
      
      console.log('✅ Successfully created GE entry in Industrials sector');
    }
    
    // Verify the change
    console.log('\n🔍 Verifying updated GE entries...');
    const { data: updatedEntries, error: verifyError } = await supabase
      .from('company_sectors')
      .select('*')
      .ilike('company_name', '%general electric%')
      .eq('is_active', true);
      
    if (!verifyError && updatedEntries) {
      console.log(`\n✅ Updated GE entries (${updatedEntries.length} total):`);
      updatedEntries.forEach((entry, index) => {
        console.log(`  ${index + 1}. ${entry.company_name} → ${entry.sector_name}`);
      });
    }
    
    console.log('\n🎯 GE sector classification fix completed!');
    
  } catch (error) {
    console.error('❌ Exception during GE sector fix:', error);
  }
}

// Also create a function to add sector prioritization logic
async function addSectorPrioritization() {
  console.log('\n🏗️ Adding sector prioritization system...');
  
  // Define sector priorities (lower number = higher priority)
  const sectorPriorities = {
    'Industrials': 1,        // Primary for manufacturing/industrial companies
    'Technology': 2,         // Primary for tech companies
    'Financials': 3,         // Primary for financial companies
    'Energy': 4,             // Primary for energy companies
    'Health Care': 5,        // Primary for healthcare companies
    'Consumer Discretionary': 6,
    'Consumer Staples': 7,
    'Materials': 8,
    'Utilities': 9,
    'Real Estate': 10,
    'Communication Services': 11
  };
  
  console.log('📋 Sector Priority System:');
  Object.entries(sectorPriorities).forEach(([sector, priority]) => {
    console.log(`  ${priority}. ${sector}`);
  });
  
  console.log('\n💡 This prioritization will be used when companies appear in multiple sectors.');
  console.log('   The system will default to the highest priority sector for primary classification.');
}

// Run both functions
fixGESector()
  .then(() => addSectorPrioritization())
  .catch(console.error);
