import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://oqcpjlkzwfqzjpzxqhqe.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9xY3BqbGt6d2ZxempwenhxaHFlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzQ5NzI5NzIsImV4cCI6MjA1MDU0ODk3Mn0.7ePKzOGZzNjjAjOLHJDdKGQVQmLfOGCO5vKfKRfLWZs';

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkTables() {
  console.log('🔍 Checking company_sectors table...');
  
  // Check company_sectors table structure and sample data
  const { data: companySectors, error: companyError } = await supabase
    .from('company_sectors')
    .select('*')
    .limit(10);
    
  if (companyError) {
    console.error('❌ Error fetching company_sectors:', companyError);
  } else {
    console.log('📊 Sample company_sectors data:');
    console.table(companySectors);
  }
  
  console.log('\n🔍 Checking ticker_mappings table...');
  
  // Check ticker_mappings table
  const { data: tickerMappings, error: tickerError } = await supabase
    .from('ticker_mappings')
    .select('*')
    .limit(10);
    
  if (tickerError) {
    console.error('❌ Error fetching ticker_mappings:', tickerError);
  } else {
    console.log('📊 Sample ticker_mappings data:');
    console.table(tickerMappings);
  }
  
  console.log('\n🔍 Checking nodes table...');
  
  // Check nodes table for any ticker-like names
  const { data: nodes, error: nodeError } = await supabase
    .from('nodes')
    .select('name, description')
    .limit(20);
    
  if (nodeError) {
    console.error('❌ Error fetching nodes:', nodeError);
  } else {
    console.log('📊 Sample nodes data:');
    console.table(nodes);
  }
}

checkTables().catch(console.error);
