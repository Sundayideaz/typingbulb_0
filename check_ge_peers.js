import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function checkGEPeers() {
  console.log('🤝 Checking General Electric peer companies...');
  
  try {
    // First, get all companies in the Industrials sector
    const { data: industrialCompanies, error: industrialsError } = await supabase
      .from('company_sectors')
      .select('*')
      .eq('sector_name', 'Industrials')
      .eq('is_active', true)
      .order('company_name');
      
    if (industrialsError) {
      console.error('❌ Error fetching Industrials companies:', industrialsError);
      return;
    }
    
    if (!industrialCompanies || industrialCompanies.length === 0) {
      console.log('❌ No companies found in Industrials sector');
      
      // Let's check what sectors we do have
      const { data: allSectors, error: sectorsError } = await supabase
        .from('company_sectors')
        .select('sector_name')
        .eq('is_active', true);
        
      if (!sectorsError && allSectors) {
        const uniqueSectors = [...new Set(allSectors.map(s => s.sector_name))];
        console.log('\n📊 Available sectors in database:');
        uniqueSectors.forEach(sector => {
          console.log(`  - ${sector}`);
        });
      }
      return;
    }
    
    console.log(`\n🏭 Found ${industrialCompanies.length} companies in Industrials sector:`);
    industrialCompanies.forEach((company, index) => {
      console.log(`  ${index + 1}. ${company.company_name}`);
    });
    
    // Filter out GE itself to get peer companies
    const peerCompanies = industrialCompanies.filter(company => 
      !company.company_name.toLowerCase().includes('general electric')
    );
    
    if (peerCompanies.length > 0) {
      console.log(`\n🤝 GE Peer Companies (${peerCompanies.length} total):`);
      peerCompanies.slice(0, 10).forEach((peer, index) => {
        console.log(`  ${index + 1}. ${peer.company_name}`);
      });
      
      if (peerCompanies.length > 10) {
        console.log(`  ... and ${peerCompanies.length - 10} more`);
      }
    } else {
      console.log('\n❌ No peer companies found for GE in Industrials sector');
    }
    
    // Let's also check what companies are similar to GE based on the SS.csv data
    console.log('\n🔍 Checking SS.csv for GE-related companies...');
    
    // From our earlier analysis, GE appears in these categories:
    const geCategories = [
      'Aircraft Engines',
      'Electrical Equipment', 
      'Power Generation Equipment',
      'Industrial Conglomerates',
      'Wind Manufacturing'
    ];
    
    console.log('\n📋 GE appears in these business categories:');
    geCategories.forEach(category => {
      console.log(`  - ${category}`);
    });
    
    console.log('\n💡 Expected GE peers based on business segments:');
    console.log('  Aircraft Engines: Pratt & Whitney (RTX), Rolls-Royce (RYCEY)');
    console.log('  Electrical Equipment: ABB, Siemens (SIEGY)');
    console.log('  Power Generation: Siemens, ABB');
    console.log('  Industrial Conglomerates: Siemens, ABB, 3M (MMM)');
    console.log('  Wind Manufacturing: Vestas (VWS), Siemens Gamesa (SGRE)');
    
  } catch (error) {
    console.error('❌ Error checking GE peers:', error);
  }
}

// Also check if we need to add more industrial companies to the database
async function suggestIndustrialCompanies() {
  console.log('\n\n🏗️ Suggesting additional Industrial companies to add...');
  
  const suggestedIndustrials = [
    { name: 'Siemens', ticker: 'SIEGY', description: 'German industrial conglomerate' },
    { name: 'ABB', ticker: 'ABB', description: 'Swiss-Swedish electrical equipment company' },
    { name: '3M Company', ticker: 'MMM', description: 'American industrial conglomerate' },
    { name: 'Honeywell', ticker: 'HON', description: 'American industrial conglomerate' },
    { name: 'Caterpillar', ticker: 'CAT', description: 'Heavy machinery manufacturer' },
    { name: 'Boeing', ticker: 'BA', description: 'Aerospace and defense company' },
    { name: 'Lockheed Martin', ticker: 'LMT', description: 'Aerospace and defense company' },
    { name: 'Raytheon Technologies', ticker: 'RTX', description: 'Aerospace and defense company' }
  ];
  
  console.log('\n💡 Recommended Industrial companies to add as GE peers:');
  suggestedIndustrials.forEach((company, index) => {
    console.log(`  ${index + 1}. ${company.name} (${company.ticker}) - ${company.description}`);
  });
  
  console.log('\n🎯 These companies would provide better peer analysis for General Electric');
}

checkGEPeers()
  .then(() => suggestIndustrialCompanies())
  .catch(console.error);
