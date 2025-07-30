import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function testGEClassification() {
  console.log('🧪 Testing General Electric classification...');
  
  try {
    // Test 1: Direct database lookup
    console.log('\n1️⃣ Direct Database Lookup:');
    const { data: geData, error: geError } = await supabase
      .from('company_sectors')
      .select('*')
      .ilike('company_name', '%general electric%')
      .eq('is_active', true);
      
    if (!geError && geData && geData.length > 0) {
      console.log('✅ General Electric found in database:');
      geData.forEach(entry => {
        console.log(`   Company: ${entry.company_name}`);
        console.log(`   Sector: ${entry.sector_name}`);
        console.log(`   Category ID: ${entry.sector_category_id}`);
      });
    } else {
      console.log('❌ General Electric not found in database');
    }
    
    // Test 2: Simulate company lookup service
    console.log('\n2️⃣ Company Lookup Service Simulation:');
    
    // Get all company-sector mappings (simulating CompanySectorsService)
    const { data: allMappings, error: mappingsError } = await supabase
      .from('company_sectors')
      .select('*')
      .eq('is_active', true);
      
    if (!mappingsError && allMappings) {
      const mapping = {};
      allMappings.forEach(item => {
        mapping[item.company_name.toLowerCase()] = {
          categoryName: item.sector_name,
          categoryId: item.sector_category_id,
          description: item.description
        };
      });
      
      // Test lookup for "general electric"
      const geLookup = mapping['general electric'];
      if (geLookup) {
        console.log('✅ Company lookup service result:');
        console.log(`   Sector: ${geLookup.categoryName}`);
        console.log(`   Category ID: ${geLookup.categoryId}`);
        console.log(`   Description: ${geLookup.description || 'N/A'}`);
      } else {
        console.log('❌ General Electric not found in company mappings');
      }
    }
    
    // Test 3: Check for any cached/conflicting data
    console.log('\n3️⃣ Checking for potential conflicts:');
    const { data: conflictData, error: conflictError } = await supabase
      .from('company_sectors')
      .select('*')
      .or('company_name.ilike.%ge%,company_name.ilike.%general%')
      .eq('is_active', true);
      
    if (!conflictError && conflictData && conflictData.length > 0) {
      console.log(`Found ${conflictData.length} related entries:`);
      conflictData.forEach(entry => {
        console.log(`   ${entry.company_name} → ${entry.sector_name}`);
      });
    }
    
    console.log('\n🎯 Test completed! GE should now be classified as "Industrials"');
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testGEClassification().catch(console.error);
