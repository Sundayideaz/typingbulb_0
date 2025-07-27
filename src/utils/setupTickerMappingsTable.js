// Browser console script to set up ticker_mappings table and populate it
// Run this in the browser console when the app is loaded

import { supabase } from './supabase.js';

// Function to check if ticker_mappings table exists and create it if needed
async function setupTickerMappingsTable() {
  console.log('🔍 Checking ticker_mappings table...');
  
  try {
    // Try to query the table to see if it exists
    const { data, error } = await supabase
      .from('ticker_mappings')
      .select('id')
      .limit(1);
    
    if (error && error.message.includes('relation "ticker_mappings" does not exist')) {
      console.log('❌ ticker_mappings table does not exist');
      console.log('📋 Please create the table using the SQL script: create_ticker_mappings_table.sql');
      console.log('Or run this SQL in Supabase SQL Editor:');
      console.log(`
CREATE TABLE ticker_mappings (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    ticker VARCHAR(10) NOT NULL,
    company_name VARCHAR(255) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_ticker_mappings_ticker ON ticker_mappings(ticker);
CREATE INDEX idx_ticker_mappings_company_name ON ticker_mappings(company_name);
CREATE UNIQUE INDEX idx_ticker_mappings_unique ON ticker_mappings(ticker, company_name) WHERE is_active = true;
      `);
      return false;
    } else if (error) {
      console.error('❌ Error checking table:', error);
      return false;
    } else {
      console.log('✅ ticker_mappings table exists');
      return true;
    }
  } catch (err) {
    console.error('❌ Exception checking table:', err);
    return false;
  }
}

// Function to populate ticker mappings
async function populateTickerMappings() {
  console.log('🚀 Populating ticker_mappings table...');
  
  const tickerMappings = [
    { ticker: 'MSFT', company_name: 'Microsoft' },
    { ticker: 'AAPL', company_name: 'Apple' },
    { ticker: 'GOOGL', company_name: 'Google' },
    { ticker: 'GOOG', company_name: 'Google' },
    { ticker: 'AMZN', company_name: 'Amazon' },
    { ticker: 'TSLA', company_name: 'Tesla' },
    { ticker: 'META', company_name: 'Meta' },
    { ticker: 'NVDA', company_name: 'NVIDIA' },
    { ticker: 'NFLX', company_name: 'Netflix' },
    { ticker: 'CRM', company_name: 'Salesforce' },
    { ticker: 'ORCL', company_name: 'Oracle' },
    { ticker: 'IBM', company_name: 'IBM' },
    { ticker: 'INTC', company_name: 'Intel' },
    { ticker: 'AMD', company_name: 'AMD' },
    { ticker: 'UBER', company_name: 'Uber' },
    { ticker: 'LYFT', company_name: 'Lyft' },
    { ticker: 'SPOT', company_name: 'Spotify' },
    { ticker: 'SNAP', company_name: 'Snapchat' },
    { ticker: 'TWTR', company_name: 'Twitter' },
    { ticker: 'ZM', company_name: 'Zoom' },
    { ticker: 'DOCU', company_name: 'DocuSign' },
    { ticker: 'PFE', company_name: 'Pfizer' },
    { ticker: 'JNJ', company_name: 'Johnson & Johnson' },
    { ticker: 'MRK', company_name: 'Merck' },
    { ticker: 'ABBV', company_name: 'AbbVie' },
    { ticker: 'BMY', company_name: 'Bristol Myers Squibb' },
    { ticker: 'LLY', company_name: 'Eli Lilly' },
    { ticker: 'GILD', company_name: 'Gilead Sciences' },
    { ticker: 'AMGN', company_name: 'Amgen' },
    { ticker: 'BIIB', company_name: 'Biogen' },
    { ticker: 'REGN', company_name: 'Regeneron' }
  ];
  
  let insertedCount = 0;
  let skippedCount = 0;
  
  for (const mapping of tickerMappings) {
    try {
      const { error } = await supabase
        .from('ticker_mappings')
        .insert({
          ticker: mapping.ticker,
          company_name: mapping.company_name,
          is_active: true
        });
        
      if (error) {
        if (error.message.includes('duplicate key')) {
          console.log(`⚠️ Already exists: ${mapping.ticker} -> ${mapping.company_name}`);
          skippedCount++;
        } else {
          console.error(`❌ Error inserting ${mapping.ticker}:`, error);
        }
      } else {
        console.log(`✅ Inserted: ${mapping.ticker} -> ${mapping.company_name}`);
        insertedCount++;
      }
    } catch (err) {
      console.error(`❌ Exception inserting ${mapping.ticker}:`, err);
    }
  }
  
  console.log(`🎉 Completed! Inserted: ${insertedCount}, Skipped: ${skippedCount}`);
  
  // Verify the results
  const { data: allMappings } = await supabase
    .from('ticker_mappings')
    .select('ticker, company_name')
    .eq('is_active', true)
    .order('ticker');
    
  console.log(`📋 Total ticker mappings in database: ${allMappings?.length || 0}`);
  return allMappings;
}

// Main setup function
async function setupAndPopulateTickerMappings() {
  console.log('🚀 Setting up ticker mappings system...');
  
  const tableExists = await setupTickerMappingsTable();
  
  if (tableExists) {
    const mappings = await populateTickerMappings();
    console.log('✅ Setup complete! Ticker mappings ready for use.');
    return mappings;
  } else {
    console.log('❌ Setup failed. Please create the table first.');
    return null;
  }
}

// Export functions for browser console use
window.setupTickerMappingsTable = setupTickerMappingsTable;
window.populateTickerMappings = populateTickerMappings;
window.setupAndPopulateTickerMappings = setupAndPopulateTickerMappings;

console.log('📋 Ticker mappings setup script loaded. Available functions:');
console.log('- setupTickerMappingsTable() - Check if table exists');
console.log('- populateTickerMappings() - Add ticker data');
console.log('- setupAndPopulateTickerMappings() - Do both');

export { setupTickerMappingsTable, populateTickerMappings, setupAndPopulateTickerMappings };
