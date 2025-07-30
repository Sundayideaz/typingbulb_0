/**
 * Script to add technology companies to the company_sectors table
 * This will enable "technology" sector activation
 */

import { supabase } from './src/utils/supabase.js';

const technologyCompanies = [
  { company: 'Apple', sector: 'Technology', ticker: 'AAPL' },
  { company: 'Microsoft', sector: 'Technology', ticker: 'MSFT' },
  { company: 'Google', sector: 'Technology', ticker: 'GOOGL' },
  { company: 'Amazon', sector: 'Technology', ticker: 'AMZN' },
  { company: 'Meta', sector: 'Technology', ticker: 'META' },
  { company: 'Tesla', sector: 'Technology', ticker: 'TSLA' },
  { company: 'Netflix', sector: 'Technology', ticker: 'NFLX' },
  { company: 'Adobe', sector: 'Technology', ticker: 'ADBE' },
  { company: 'Salesforce', sector: 'Technology', ticker: 'CRM' },
  { company: 'Oracle', sector: 'Technology', ticker: 'ORCL' },
  { company: 'IBM', sector: 'Technology', ticker: 'IBM' },
  { company: 'Intel', sector: 'Technology', ticker: 'INTC' },
  { company: 'Cisco', sector: 'Technology', ticker: 'CSCO' },
  { company: 'Nvidia', sector: 'Technology', ticker: 'NVDA' },
  { company: 'AMD', sector: 'Technology', ticker: 'AMD' }
];

async function addTechnologyCompanies() {
  console.log('🚀 Adding technology companies to database...');
  
  try {
    for (const company of technologyCompanies) {
      // Check if company already exists
      const { data: existing } = await supabase
        .from('company_sectors')
        .select('*')
        .eq('company_name', company.company)
        .single();
      
      if (existing) {
        console.log(`⚠️ ${company.company} already exists, skipping...`);
        continue;
      }
      
      // Insert new company
      const { error } = await supabase
        .from('company_sectors')
        .insert({
          company_name: company.company,
          sector_name: company.sector,
          sector_category_id: 'technology-sector',
          description: `${company.company} (${company.ticker}) - Technology company`,
          is_active: true
        });
      
      if (error) {
        console.log(`❌ Failed to add ${company.company}:`, error);
      } else {
        console.log(`✅ Added ${company.company} (${company.ticker})`);
      }
    }
    
    console.log('🎉 Technology companies addition completed!');
    
    // Test the sector lookup
    console.log('\n🧪 Testing sector lookup...');
    const { data: techCompanies } = await supabase
      .from('company_sectors')
      .select('*')
      .ilike('sector_name', '%technology%');
    
    console.log(`Found ${techCompanies?.length || 0} technology companies in database`);
    
  } catch (error) {
    console.error('❌ Error adding technology companies:', error);
  }
}

// Export for manual execution
window.addTechnologyCompanies = addTechnologyCompanies;

console.log('🎯 Run addTechnologyCompanies() to add technology companies to database');
