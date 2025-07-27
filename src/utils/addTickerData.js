import { supabase } from './supabase.js';

// Common ticker mappings
const tickerMappings = [
  { company: 'Microsoft', ticker: 'MSFT' },
  { company: 'Apple', ticker: 'AAPL' },
  { company: 'Google', ticker: 'GOOGL' },
  { company: 'Amazon', ticker: 'AMZN' },
  { company: 'Tesla', ticker: 'TSLA' },
  { company: 'Meta', ticker: 'META' },
  { company: 'NVIDIA', ticker: 'NVDA' },
  { company: 'Netflix', ticker: 'NFLX' },
  { company: 'Salesforce', ticker: 'CRM' },
  { company: 'Oracle', ticker: 'ORCL' },
  { company: 'IBM', ticker: 'IBM' },
  { company: 'Intel', ticker: 'INTC' },
  { company: 'AMD', ticker: 'AMD' },
  { company: 'Uber', ticker: 'UBER' },
  { company: 'Lyft', ticker: 'LYFT' },
  { company: 'Spotify', ticker: 'SPOT' },
  { company: 'Snapchat', ticker: 'SNAP' },
  { company: 'Twitter', ticker: 'TWTR' },
  { company: 'Zoom', ticker: 'ZM' },
  { company: 'DocuSign', ticker: 'DOCU' },
  { company: 'Pfizer', ticker: 'PFE' },
  { company: 'Johnson & Johnson', ticker: 'JNJ' },
  { company: 'Merck', ticker: 'MRK' },
  { company: 'AbbVie', ticker: 'ABBV' },
  { company: 'Bristol Myers Squibb', ticker: 'BMY' },
  { company: 'Eli Lilly', ticker: 'LLY' },
  { company: 'Gilead Sciences', ticker: 'GILD' },
  { company: 'Amgen', ticker: 'AMGN' },
  { company: 'Biogen', ticker: 'BIIB' },
  { company: 'Regeneron', ticker: 'REGN' }
];

async function addTickerData() {
  console.log('🚀 Starting ticker data addition...');
  
  // First, let's see what companies we have
  const { data: companies, error: fetchError } = await supabase
    .from('company_sectors')
    .select('id, company_name')
    .eq('is_active', true);
    
  if (fetchError) {
    console.error('❌ Error fetching companies:', fetchError);
    return;
  }
  
  console.log(`📊 Found ${companies.length} companies in database`);
  console.log('Companies:', companies.map(c => c.company_name));
  
  let updatedCount = 0;
  
  for (const mapping of tickerMappings) {
    // Find company by name (case insensitive)
    const company = companies.find(c => 
      c.company_name.toLowerCase() === mapping.company.toLowerCase()
    );
    
    if (company) {
      console.log(`✅ Updating ${company.company_name} with ticker ${mapping.ticker}`);
      
      const { error: updateError } = await supabase
        .from('company_sectors')
        .update({ ticker: mapping.ticker })
        .eq('id', company.id);
        
      if (updateError) {
        console.error(`❌ Error updating ${company.company_name}:`, updateError);
      } else {
        updatedCount++;
      }
    } else {
      console.log(`⚠️ Company "${mapping.company}" not found in database`);
    }
  }
  
  console.log(`🎉 Successfully updated ${updatedCount} companies with ticker symbols`);
}

// Run the function
addTickerData().catch(console.error);
