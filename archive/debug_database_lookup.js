// Debug script to check database company lookup
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function debugCompanyLookup() {
  console.log('=== DEBUGGING COMPANY LOOKUP ===');
  
  // Test search terms
  const searchTerms = ['Procter & Gamble', 'procter & gamble', 'Procter', 'Gamble', 'Johnson & Johnson'];
  
  for (const term of searchTerms) {
    console.log(`\n--- Searching for: "${term}" ---`);
    
    // Check company_sectors table
    const { data: companySectors, error: csError } = await supabase
      .from('company_sectors')
      .select('company_name, sector_name')
      .ilike('company_name', `%${term}%`);
    
    if (csError) {
      console.error('Error querying company_sectors:', csError);
    } else {
      console.log('company_sectors matches:', companySectors);
    }
    
    // Check ticker_mappings table
    const { data: tickerMappings, error: tmError } = await supabase
      .from('ticker_mappings')
      .select('ticker, company_name')
      .or(`ticker.ilike.%${term}%,company_name.ilike.%${term}%`);
    
    if (tmError) {
      console.error('Error querying ticker_mappings:', tmError);
    } else {
      console.log('ticker_mappings matches:', tickerMappings);
    }
  }
  
  // Also check what quick keywords exist
  console.log('\n--- Quick Keywords ---');
  const { data: quickKeywords, error: qkError } = await supabase
    .from('quick_keywords')
    .select('keyword, priority, active')
    .eq('active', true)
    .order('priority', { ascending: false });
  
  if (qkError) {
    console.error('Error querying quick_keywords:', qkError);
  } else {
    console.log('Active quick keywords:', quickKeywords?.map(qk => qk.keyword));
  }
}

debugCompanyLookup().catch(console.error);
