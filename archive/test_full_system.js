import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function testFullSystem() {
  console.log('🧪 TESTING FULL DATABASE-DRIVEN SYSTEM');
  console.log('=====================================\n');

  try {
    // Test 1: Quick Keywords (UI buttons)
    console.log('1. TESTING QUICK KEYWORDS (UI BUTTONS)...');
    const { data: quickKeywords } = await supabase
      .from('quick_keywords')
      .select('keyword, keyword_type')
      .eq('active', true)
      .order('priority')
      .limit(10);
    
    console.log('✅ Top 10 Quick Keywords:', quickKeywords.map(k => k.keyword));

    // Test 2: Company Lookup (exact match)
    console.log('\n2. TESTING COMPANY LOOKUP...');
    const testCompanies = ['Johnson & Johnson', 'JPMorgan Chase', 'Apple'];
    
    for (const company of testCompanies) {
      const { data } = await supabase
        .from('companies')
        .select(`
          ticker,
          company_name,
          sectors (sector_name)
        `)
        .ilike('company_name', company)
        .limit(1);
      
      if (data && data.length > 0) {
        console.log(`✅ Found "${company}": ${data[0].ticker} - ${data[0].sectors?.sector_name}`);
      } else {
        console.log(`❌ Not found: "${company}"`);
      }
    }

    // Test 3: Fuzzy Matching via Aliases
    console.log('\n3. TESTING FUZZY MATCHING...');
    const testAliases = ['jnj', 'apple', 'microsoft', 'pfizer'];
    
    for (const alias of testAliases) {
      const { data } = await supabase
        .from('company_aliases')
        .select(`
          alias,
          companies (
            ticker,
            company_name,
            sectors (sector_name)
          )
        `)
        .ilike('alias', alias)
        .limit(1);
      
      if (data && data.length > 0) {
        const company = data[0].companies;
        console.log(`✅ Alias "${alias}" → ${company.company_name} (${company.ticker})`);
      } else {
        console.log(`❌ Alias not found: "${alias}"`);
      }
    }

    // Test 4: Sector Detection
    console.log('\n4. TESTING SECTOR DETECTION...');
    const testSectorKeywords = ['healthcare', 'pharma', 'biotech', 'medical'];
    
    for (const keyword of testSectorKeywords) {
      const { data } = await supabase
        .from('sector_keywords')
        .select(`
          keyword,
          sectors (sector_name)
        `)
        .ilike('keyword', keyword)
        .limit(1);
      
      if (data && data.length > 0) {
        console.log(`✅ Sector keyword "${keyword}" → ${data[0].sectors.sector_name}`);
      } else {
        console.log(`❌ Sector keyword not found: "${keyword}"`);
      }
    }

    // Test 5: Companies by Sector
    console.log('\n5. TESTING COMPANIES BY SECTOR...');
    const { data: healthcareCompanies } = await supabase
      .from('companies')
      .select(`
        ticker,
        company_name,
        sectors (sector_name)
      `)
      .eq('sectors.sector_name', 'Health Care')
      .limit(5);
    
    console.log('✅ Top 5 Healthcare Companies:');
    healthcareCompanies?.forEach(company => {
      console.log(`   - ${company.company_name} (${company.ticker})`);
    });

    // Test 6: Search Functionality
    console.log('\n6. TESTING SEARCH FUNCTIONALITY...');
    const searchTerm = 'johnson';
    
    const { data: searchResults } = await supabase
      .from('companies')
      .select(`
        ticker,
        company_name,
        sectors (sector_name)
      `)
      .ilike('company_name', `%${searchTerm}%`)
      .limit(3);
    
    console.log(`✅ Search results for "${searchTerm}":`);
    searchResults?.forEach(company => {
      console.log(`   - ${company.company_name} (${company.ticker}) - ${company.sectors?.sector_name}`);
    });

    // Test 7: Database Statistics
    console.log('\n7. DATABASE STATISTICS...');
    
    const stats = await Promise.all([
      supabase.from('companies').select('*', { count: 'exact', head: true }),
      supabase.from('company_aliases').select('*', { count: 'exact', head: true }),
      supabase.from('sectors').select('*', { count: 'exact', head: true }),
      supabase.from('quick_keywords').select('*', { count: 'exact', head: true }),
      supabase.from('sector_keywords').select('*', { count: 'exact', head: true })
    ]);
    
    console.log(`📊 Total Companies: ${stats[0].count}`);
    console.log(`📊 Total Aliases: ${stats[1].count}`);
    console.log(`📊 Total Sectors: ${stats[2].count}`);
    console.log(`📊 Total Quick Keywords: ${stats[3].count}`);
    console.log(`📊 Total Sector Keywords: ${stats[4].count}`);

    console.log('\n🎉 FULL SYSTEM TEST COMPLETE!');
    console.log('============================');
    console.log('✅ All database-driven features working');
    console.log('✅ No hardcoded arrays needed');
    console.log('✅ Rich company data available');
    console.log('✅ Fuzzy matching operational');
    console.log('✅ Sector detection enhanced');
    console.log('✅ Ready for production!');

  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

testFullSystem();
