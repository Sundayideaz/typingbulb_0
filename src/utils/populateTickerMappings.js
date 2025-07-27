// Browser console script to populate ticker_mappings table
// Run this in the browser console when the app is loaded

import { supabase } from './supabase.js';

// Common ticker mappings to populate the database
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

async function populateTickerMappings() {
  console.log('🚀 Starting to populate ticker_mappings table...');
  
  try {
    let insertedCount = 0;
    
    for (const mapping of tickerMappings) {
      try {
        const { error } = await supabase
          .from('ticker_mappings')
          .upsert({
            ticker: mapping.ticker,
            company_name: mapping.company_name,
            is_active: true
          }, {
            onConflict: 'ticker,company_name'
          });
          
        if (error) {
          console.error(`❌ Error inserting ${mapping.ticker}:`, error);
        } else {
          console.log(`✅ Inserted: ${mapping.ticker} -> ${mapping.company_name}`);
          insertedCount++;
        }
      } catch (err) {
        console.error(`❌ Exception inserting ${mapping.ticker}:`, err);
      }
    }
    
    console.log(`🎉 Completed! Processed: ${insertedCount} mappings`);
    
    // Verify the results
    const { data: allMappings } = await supabase
      .from('ticker_mappings')
      .select('ticker, company_name')
      .eq('is_active', true)
      .order('ticker');
      
    console.log(`📋 Total ticker mappings in database: ${allMappings?.length || 0}`);
    
  } catch (error) {
    console.error('❌ Error populating ticker mappings:', error);
  }
}

// Export for use in browser console
window.populateTickerMappings = populateTickerMappings;

console.log('📋 Ticker mapping population script loaded. Run: populateTickerMappings()');
