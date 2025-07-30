// Simple test script to verify database-driven company lookup
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function testNetflixDatabase() {
  console.log('🎬 SIMPLE NETFLIX DATABASE TEST');
  console.log('===============================\n');

  try {
    // 1. Check company_sectors table
    console.log('1. CHECKING company_sectors TABLE:');
    const { data: companySectors, error: companyError } = await supabase
      .from('company_sectors')
      .select('*');
    
    if (companyError) {
      console.error('Error:', companyError);
      return;
    }

    console.log(`Found ${companySectors.length} total companies in database`);
    
    // Look for Netflix specifically
    const netflixEntries = companySectors.filter(cs => 
      cs.company_name.toLowerCase().includes('netflix')
    );
    
    if (netflixEntries.length > 0) {
      console.log('✅ NETFLIX FOUND:', netflixEntries);
    } else {
      console.log('❌ NETFLIX NOT FOUND in company_sectors table');
      
      // Show first 10 companies for reference
      console.log('\nFirst 10 companies in database:');
      companySectors.slice(0, 10).forEach(cs => {
        console.log(`  - ${cs.company_name} (${cs.sector_name})`);
      });
    }

    // 2. Check ticker_mappings table
    console.log('\n2. CHECKING ticker_mappings TABLE:');
    const { data: tickerMappings, error: tickerError } = await supabase
      .from('ticker_mappings')
      .select('*');
    
    if (tickerError) {
      console.error('Error:', tickerError);
      return;
    }

    console.log(`Found ${tickerMappings.length} total ticker mappings`);
    
    // Look for NFLX/Netflix
    const netflixTickers = tickerMappings.filter(tm => 
      tm.ticker.toLowerCase().includes('nflx') || 
      tm.company_name.toLowerCase().includes('netflix')
    );
    
    if (netflixTickers.length > 0) {
      console.log('✅ NETFLIX TICKER FOUND:', netflixTickers);
    } else {
      console.log('❌ NETFLIX TICKER NOT FOUND in ticker_mappings table');
      
      // Show first 10 ticker mappings for reference
      console.log('\nFirst 10 ticker mappings in database:');
      tickerMappings.slice(0, 10).forEach(tm => {
        console.log(`  - ${tm.ticker} → ${tm.company_name}`);
      });
    }

    // 3. If Netflix is missing, suggest the fix
    if (netflixEntries.length === 0 || netflixTickers.length === 0) {
      console.log('\n🔧 TO FIX NETFLIX ISSUE, ADD THESE DATABASE ENTRIES:');
      console.log('');
      console.log('-- Add to company_sectors table:');
      console.log("INSERT INTO company_sectors (company_name, sector_name) VALUES ('Netflix', 'Technology');");
      console.log('');
      console.log('-- Add to ticker_mappings table:');
      console.log("INSERT INTO ticker_mappings (ticker, company_name) VALUES ('NFLX', 'Netflix');");
    }

  } catch (error) {
    console.error('Test failed:', error);
  }
}

// Run the test
testNetflixDatabase();
