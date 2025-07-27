// Script to populate ticker_mappings table with common companies
// This ensures the system is fully database-driven without hardcoded logic

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://oqcpjlkzwfqzjpzxqhqe.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9xY3BqbGt6d2ZxempwenhxaHFlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzQ5NzI5NzIsImV4cCI6MjA1MDU0ODk3Mn0.7ePKzOGZzNjjAjOLHJDdKGQVQmLfOGCO5vKfKRfLWZs';

const supabase = createClient(supabaseUrl, supabaseKey);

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
    // First, check what companies exist in company_sectors
    const { data: companies, error: fetchError } = await supabase
      .from('company_sectors')
      .select('company_name')
      .eq('is_active', true);
      
    if (fetchError) {
      console.error('❌ Error fetching companies:', fetchError);
      return;
    }
    
    console.log(`📊 Found ${companies.length} companies in company_sectors table`);
    
    let insertedCount = 0;
    let skippedCount = 0;
    
    for (const mapping of tickerMappings) {
      // Check if company exists in company_sectors
      const companyExists = companies.some(c => 
        c.company_name.toLowerCase() === mapping.company_name.toLowerCase()
      );
      
      if (companyExists) {
        // Check if ticker mapping already exists
        const { data: existing } = await supabase
          .from('ticker_mappings')
          .select('id')
          .eq('ticker', mapping.ticker)
          .eq('company_name', mapping.company_name);
          
        if (!existing || existing.length === 0) {
          // Insert new ticker mapping
          const { error: insertError } = await supabase
            .from('ticker_mappings')
            .insert({
              ticker: mapping.ticker,
              company_name: mapping.company_name,
              is_active: true
            });
            
          if (insertError) {
            console.error(`❌ Error inserting ${mapping.ticker} -> ${mapping.company_name}:`, insertError);
          } else {
            console.log(`✅ Inserted: ${mapping.ticker} -> ${mapping.company_name}`);
            insertedCount++;
          }
        } else {
          console.log(`⚠️ Already exists: ${mapping.ticker} -> ${mapping.company_name}`);
          skippedCount++;
        }
      } else {
        console.log(`⚠️ Company "${mapping.company_name}" not found in company_sectors table`);
        skippedCount++;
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
    console.log('Sample mappings:', allMappings?.slice(0, 5));
    
  } catch (error) {
    console.error('❌ Error populating ticker mappings:', error);
  }
}

// Run the population script
populateTickerMappings().then(() => {
  console.log('✅ Script completed');
}).catch(console.error);
