const { createClient } = require('@supabase/supabase-js');

// You'll need to replace these with your actual Supabase credentials
const supabaseUrl = 'https://your-project.supabase.co';
const supabaseKey = 'your-anon-key';
const supabase = createClient(supabaseUrl, supabaseKey);

async function testBMWDatabase() {
  console.log('🚗 TESTING BMW DATABASE-DRIVEN LOOKUP');
  console.log('=====================================\n');

  try {
    // 1. Check if BMW exists in company_sectors table
    console.log('1. CHECKING COMPANY_SECTORS TABLE FOR BMW:');
    const { data: bmwCompanySectors, error: companyError } = await supabase
      .from('company_sectors')
      .select('*')
      .ilike('company_name', '%bmw%');
    
    console.log('BMW in company_sectors:', bmwCompanySectors);
    if (companyError) console.error('Company sectors error:', companyError);

    // 2. Check ticker_mappings for BMW
    console.log('\n2. CHECKING TICKER_MAPPINGS FOR BMW:');
    const { data: bmwTickerMappings, error: tickerError } = await supabase
      .from('ticker_mappings')
      .select('*')
      .or('ticker.ilike.%bmw%,company_name.ilike.%bmw%');
    
    console.log('BMW ticker mappings:', bmwTickerMappings);
    if (tickerError) console.error('Ticker mappings error:', tickerError);

    // 3. Check if there are any automotive companies
    console.log('\n3. CHECKING FOR AUTOMOTIVE COMPANIES:');
    const { data: automotiveCompanies, error: autoError } = await supabase
      .from('company_sectors')
      .select('*')
      .ilike('sector_name', '%automotive%');
    
    console.log('Automotive companies:', automotiveCompanies);
    if (autoError) console.error('Automotive error:', autoError);

    // 4. Try broader search for car companies
    console.log('\n4. CHECKING FOR CAR-RELATED COMPANIES:');
    const { data: carCompanies, error: carError } = await supabase
      .from('company_sectors')
      .select('*')
      .or('company_name.ilike.%tesla%,company_name.ilike.%ford%,company_name.ilike.%general motors%');
    
    console.log('Car companies:', carCompanies);
    if (carError) console.error('Car companies error:', carError);

  } catch (error) {
    console.error('Test failed:', error);
  }
}

// Run the test
testBMWDatabase();
