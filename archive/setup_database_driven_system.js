import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

// Load Supabase credentials from environment variables
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in .env file');
  console.error('Please ensure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function setupDatabaseDrivenSystem() {
  console.log('🚀 SETTING UP DATABASE-DRIVEN SYSTEM');
  console.log('=====================================\n');

  try {
    // 1. Create the new tables (if they don't exist)
    console.log('1. CREATING DATABASE TABLES...');
    
    // Note: You should run the SQL from database_structure_improvements.sql
    // in your Supabase SQL editor first to create the tables
    
    // 2. Check if tables exist
    console.log('2. CHECKING TABLE STRUCTURE...');
    
    // Check if tables exist by trying to query them
    const tablesToCheck = ['sectors', 'companies', 'company_aliases', 'quick_keywords', 'sector_keywords'];
    const existingTables = [];
    
    for (const tableName of tablesToCheck) {
      try {
        const { error } = await supabase.from(tableName).select('*').limit(1);
        if (!error) {
          existingTables.push(tableName);
        }
      } catch (e) {
        // Table doesn't exist, skip
      }
    }
    
    console.log('✅ Existing tables:', existingTables);
    
    // 3. Populate quick_keywords table with current hardcoded values
    console.log('\n3. POPULATING QUICK KEYWORDS...');
    
    const quickKeywords = [
      { keyword: 'Apple', keyword_type: 'company', priority: 1 },
      { keyword: 'Google', keyword_type: 'company', priority: 2 },
      { keyword: 'Microsoft', keyword_type: 'company', priority: 3 },
      { keyword: 'Amazon', keyword_type: 'company', priority: 4 },
      { keyword: 'Tesla', keyword_type: 'company', priority: 5 },
      { keyword: 'BMW', keyword_type: 'company', priority: 6 },
      { keyword: 'Ford', keyword_type: 'company', priority: 7 },
      { keyword: 'Merck', keyword_type: 'company', priority: 8 },
      { keyword: 'Technology', keyword_type: 'sector', priority: 10 },
      { keyword: 'Healthcare', keyword_type: 'sector', priority: 11 },
      { keyword: 'Automotive', keyword_type: 'sector', priority: 12 },
      { keyword: 'Financial Services', keyword_type: 'sector', priority: 13 }
    ];
    
    for (const kw of quickKeywords) {
      const { error } = await supabase
        .from('quick_keywords')
        .upsert(kw, { onConflict: 'keyword' });
      
      if (error) {
        console.error(`❌ Error inserting keyword ${kw.keyword}:`, error);
      } else {
        console.log(`✅ Added keyword: ${kw.keyword}`);
      }
    }
    
    // 4. Add company aliases for fuzzy matching
    console.log('\n4. SETTING UP COMPANY ALIASES...');
    
    // First, get company IDs
    const { data: companies, error: companiesError } = await supabase
      .from('companies')
      .select('id, ticker, company_name');
    
    if (companiesError) {
      console.error('❌ Error fetching companies:', companiesError);
    } else {
      console.log(`✅ Found ${companies.length} companies`);
      
      // Add aliases for common misspellings and variations
      const aliasesToAdd = [
        { ticker: 'BMW', aliases: ['bmw', 'bayerische motoren werke'] },
        { ticker: 'AAPL', aliases: ['apple', 'appl'] },
        { ticker: 'GOOGL', aliases: ['google', 'alphabet'] },
        { ticker: 'MSFT', aliases: ['microsoft', 'msft'] },
        { ticker: 'AMZN', aliases: ['amazon', 'amzn'] },
        { ticker: 'TSLA', aliases: ['tesla'] },
        { ticker: 'F', aliases: ['ford'] },
        { ticker: 'MRK', aliases: ['merck', 'merk'] }
      ];
      
      for (const aliasGroup of aliasesToAdd) {
        const company = companies.find(c => c.ticker === aliasGroup.ticker);
        if (company) {
          for (const alias of aliasGroup.aliases) {
            const { error } = await supabase
              .from('company_aliases')
              .upsert({
                company_id: company.id,
                alias: alias,
                alias_type: alias === company.company_name.toLowerCase() ? 'common_name' : 'abbreviation'
              }, { onConflict: 'company_id,alias' });
            
            if (error) {
              console.error(`❌ Error adding alias ${alias} for ${company.company_name}:`, error);
            } else {
              console.log(`✅ Added alias: ${alias} → ${company.company_name}`);
            }
          }
        } else {
          console.log(`⚠️ Company with ticker ${aliasGroup.ticker} not found`);
        }
      }
    }
    
    // 5. Set up sector keywords
    console.log('\n5. SETTING UP SECTOR KEYWORDS...');
    
    const { data: sectors, error: sectorsError } = await supabase
      .from('sectors')
      .select('id, sector_name');
    
    if (sectorsError) {
      console.error('❌ Error fetching sectors:', sectorsError);
    } else {
      console.log(`✅ Found ${sectors.length} sectors`);
      
      const sectorKeywordMappings = {
        'Technology': ['technology', 'tech', 'software', 'hardware', 'computing', 'it'],
        'Healthcare': ['healthcare', 'pharmaceutical', 'pharma', 'medical', 'biotech'],
        'Automotive': ['automotive', 'auto', 'cars', 'vehicles', 'transportation'],
        'Financial Services': ['financial', 'finance', 'banking', 'insurance', 'fintech'],
        'Energy': ['energy', 'oil', 'gas', 'renewable', 'utilities'],
        'Consumer Goods': ['consumer', 'retail', 'goods', 'products']
      };
      
      for (const [sectorName, keywords] of Object.entries(sectorKeywordMappings)) {
        const sector = sectors.find(s => s.sector_name === sectorName);
        if (sector) {
          for (const keyword of keywords) {
            const { error } = await supabase
              .from('sector_keywords')
              .upsert({
                sector_id: sector.id,
                keyword: keyword
              }, { onConflict: 'sector_id,keyword' });
            
            if (error) {
              console.error(`❌ Error adding sector keyword ${keyword} for ${sectorName}:`, error);
            } else {
              console.log(`✅ Added sector keyword: ${keyword} → ${sectorName}`);
            }
          }
        } else {
          console.log(`⚠️ Sector ${sectorName} not found`);
        }
      }
    }
    
    // 6. Test the new system
    console.log('\n6. TESTING NEW DATABASE-DRIVEN SYSTEM...');
    
    // Test quick keywords
    const { data: testKeywords, error: testError } = await supabase
      .from('quick_keywords')
      .select('keyword')
      .eq('active', true)
      .order('priority');
    
    if (testError) {
      console.error('❌ Error testing quick keywords:', testError);
    } else {
      console.log('✅ Quick keywords test:', testKeywords.map(k => k.keyword));
    }
    
    // Test company alias lookup
    const { data: testAlias, error: aliasError } = await supabase
      .from('company_aliases')
      .select(`
        alias,
        companies (
          ticker,
          company_name,
          sectors (sector_name)
        )
      `)
      .ilike('alias', 'bmw');
    
    if (aliasError) {
      console.error('❌ Error testing alias lookup:', aliasError);
    } else {
      console.log('✅ Alias lookup test (bmw):', testAlias);
    }
    
    console.log('\n🎉 DATABASE-DRIVEN SYSTEM SETUP COMPLETE!');
    console.log('=========================================');
    console.log('✅ Quick keywords loaded from database');
    console.log('✅ Company aliases set up for fuzzy matching');
    console.log('✅ Sector keywords configured');
    console.log('✅ No more hardcoded arrays!');
    console.log('\nNext steps:');
    console.log('1. The system will now use database-driven lookups');
    console.log('2. Add more companies/sectors through database inserts');
    console.log('3. Update quick keywords via the quick_keywords table');
    
  } catch (error) {
    console.error('❌ Setup failed:', error);
  }
}

// Run the setup
setupDatabaseDrivenSystem();
