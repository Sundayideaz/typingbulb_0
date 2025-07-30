import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function testAppleDatabase() {
  console.log('🍎 TESTING APPLE DATABASE-DRIVEN LOOKUP');
  console.log('=====================================\n');

  try {
    // 1. Check if Apple exists in company_sectors table
    console.log('1. CHECKING COMPANY_SECTORS TABLE FOR APPLE:');
    const { data: appleCompanySectors, error: companyError } = await supabase
      .from('company_sectors')
      .select('*')
      .ilike('company_name', '%apple%');
    
    console.log('Apple in company_sectors:', appleCompanySectors);
    if (companyError) console.error('Company sectors error:', companyError);

    // 2. Check ticker_mappings for Apple/AAPL
    console.log('\n2. CHECKING TICKER_MAPPINGS FOR APPLE:');
    const { data: appleTickerMappings, error: tickerError } = await supabase
      .from('ticker_mappings')
      .select('*')
      .or('ticker.ilike.%aapl%,company_name.ilike.%apple%');
    
    console.log('Apple ticker mappings:', appleTickerMappings);
    if (tickerError) console.error('Ticker mappings error:', tickerError);

    // 3. Test the database-driven service logic simulation
    console.log('\n3. SIMULATING DATABASE-DRIVEN SERVICE:');
    
    // Get all company-sector mappings
    const { data: allCompanySectors, error: allCompanyError } = await supabase
      .from('company_sectors')
      .select('company_name, sector_name');
    
    if (allCompanyError) {
      console.error('Error fetching all company sectors:', allCompanyError);
      return;
    }

    // Get all ticker mappings
    const { data: allTickerMappings, error: allTickerError } = await supabase
      .from('ticker_mappings')
      .select('ticker, company_name');
    
    const tickerMap = new Map();
    if (!allTickerError && allTickerMappings) {
      allTickerMappings.forEach(mapping => {
        tickerMap.set(mapping.company_name.toLowerCase(), mapping.ticker.toUpperCase());
      });
    }

    // Create mappings like the new service would
    const mappings = allCompanySectors.map(cs => {
      const companyNameLower = cs.company_name.toLowerCase();
      const ticker = tickerMap.get(companyNameLower) || 
                    cs.company_name.replace(/[^a-zA-Z]/g, '').substring(0, 4).toUpperCase();

      return {
        ticker: ticker,
        companyName: cs.company_name,
        sectorName: cs.sector_name,
        description: `${cs.company_name} (${ticker}) - ${cs.sector_name}`
      };
    });

    console.log('Total company mappings created:', mappings.length);

    // 4. Test finding Apple
    console.log('\n4. TESTING APPLE LOOKUP:');
    const appleSearchTerms = ['apple', 'Apple', 'APPLE', 'aapl', 'AAPL'];
    
    for (const searchTerm of appleSearchTerms) {
      const searchLower = searchTerm.toLowerCase();
      
      // Try exact match first
      let match = mappings.find(m => 
        m.ticker.toLowerCase() === searchLower ||
        m.companyName.toLowerCase() === searchLower
      );

      // If no exact match, try partial match
      if (!match) {
        match = mappings.find(m => 
          m.companyName.toLowerCase().includes(searchLower) ||
          m.ticker.toLowerCase().includes(searchLower)
        );
      }

      if (match) {
        console.log(`✅ FOUND "${searchTerm}":`, {
          ticker: match.ticker,
          company: match.companyName,
          sector: match.sectorName
        });
      } else {
        console.log(`❌ NOT FOUND: "${searchTerm}"`);
      }
    }

    // 5. Show all companies that contain "apple"
    console.log('\n5. ALL COMPANIES CONTAINING "APPLE":');
    const appleMatches = mappings.filter(m => 
      m.companyName.toLowerCase().includes('apple') ||
      m.ticker.toLowerCase().includes('apple')
    );
    console.log('Apple matches:', appleMatches);

    // 6. Show some sample companies for reference
    console.log('\n6. SAMPLE OF ALL COMPANIES:');
    console.log('First 10 companies:', mappings.slice(0, 10));

  } catch (error) {
    console.error('Test failed:', error);
  }
}

// Run the test
testAppleDatabase();
