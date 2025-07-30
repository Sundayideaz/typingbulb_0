// Browser console script to explore existing database structure
// Run this in the browser console when the app is loaded

import { supabase } from './supabase.js';

async function exploreDatabase() {
  console.log('🔍 Exploring Supabase database structure...\n');
  
  // Check company_sectors table first
  console.log('📋 COMPANY_SECTORS TABLE');
  console.log('='.repeat(40));
  
  try {
    const { data: companies, error } = await supabase
      .from('company_sectors')
      .select('*')
      .eq('is_active', true)
      .limit(10);
    
    if (error) {
      console.log('❌ Error accessing company_sectors:', error.message);
    } else {
      console.log(`✅ Found ${companies?.length || 0} companies (showing first 10)`);
      
      if (companies && companies.length > 0) {
        console.log('📝 Columns:', Object.keys(companies[0]));
        console.log('📋 Sample data:');
        companies.forEach((company, index) => {
          console.log(`${index + 1}. ${company.company_name} (${company.sector_name})`);
        });
      }
    }
  } catch (err) {
    console.log('❌ Exception:', err.message);
  }
  
  // Check ticker_mappings table
  console.log('\n📋 TICKER_MAPPINGS TABLE');
  console.log('='.repeat(40));
  
  try {
    const { data: tickers, error } = await supabase
      .from('ticker_mappings')
      .select('*')
      .eq('is_active', true)
      .limit(10);
    
    if (error) {
      if (error.message.includes('does not exist')) {
        console.log('❌ ticker_mappings table does not exist');
      } else {
        console.log('❌ Error accessing ticker_mappings:', error.message);
      }
    } else {
      console.log(`✅ Found ${tickers?.length || 0} ticker mappings (showing first 10)`);
      
      if (tickers && tickers.length > 0) {
        console.log('📝 Columns:', Object.keys(tickers[0]));
        console.log('📋 Sample data:');
        tickers.forEach((ticker, index) => {
          console.log(`${index + 1}. ${ticker.ticker} -> ${ticker.company_name}`);
        });
      }
    }
  } catch (err) {
    console.log('❌ Exception:', err.message);
  }
  
  // Check nodes table for potential tickers
  console.log('\n📋 NODES TABLE (potential tickers)');
  console.log('='.repeat(40));
  
  try {
    const { data: nodes, error } = await supabase
      .from('nodes')
      .select('name, description')
      .limit(20);
    
    if (error) {
      console.log('❌ Error accessing nodes:', error.message);
    } else {
      console.log(`✅ Found ${nodes?.length || 0} nodes (showing first 20)`);
      
      if (nodes && nodes.length > 0) {
        // Look for potential ticker symbols
        const potentialTickers = nodes.filter(node => 
          node.name.length <= 5 && 
          node.name === node.name.toUpperCase() &&
          /^[A-Z]+$/.test(node.name)
        );
        
        console.log('🎯 Potential ticker symbols in nodes:');
        potentialTickers.forEach(node => {
          console.log(`  - ${node.name} ${node.description ? `(${node.description})` : ''}`);
        });
        
        console.log('\n📋 All nodes:');
        nodes.forEach((node, index) => {
          console.log(`${index + 1}. ${node.name} ${node.description ? `(${node.description})` : ''}`);
        });
      }
    }
  } catch (err) {
    console.log('❌ Exception:', err.message);
  }
  
  return { companiesExist: true, tickerMappingsExist: false };
}

// Function to get all companies for ticker mapping
async function getAllCompanies() {
  console.log('📊 Getting all companies from company_sectors...');
  
  try {
    const { data: companies, error } = await supabase
      .from('company_sectors')
      .select('company_name, sector_name')
      .eq('is_active', true)
      .order('company_name');
    
    if (error) {
      console.log('❌ Error:', error.message);
      return [];
    }
    
    console.log(`✅ Found ${companies?.length || 0} companies`);
    return companies || [];
  } catch (err) {
    console.log('❌ Exception:', err.message);
    return [];
  }
}

// Function to check what ticker data we might already have
async function checkExistingTickerData() {
  console.log('🔍 Checking for existing ticker data...\n');
  
  // Check if any companies have ticker-like names
  const companies = await getAllCompanies();
  
  const tickerLikeCompanies = companies.filter(company => 
    company.company_name.length <= 5 && 
    company.company_name === company.company_name.toUpperCase() &&
    /^[A-Z]+$/.test(company.company_name)
  );
  
  if (tickerLikeCompanies.length > 0) {
    console.log('🎯 Companies with ticker-like names:');
    tickerLikeCompanies.forEach(company => {
      console.log(`  - ${company.company_name} (${company.sector_name})`);
    });
  } else {
    console.log('❌ No ticker-like company names found');
  }
  
  return { companies, tickerLikeCompanies };
}

// Export functions for browser console use
window.exploreDatabase = exploreDatabase;
window.getAllCompanies = getAllCompanies;
window.checkExistingTickerData = checkExistingTickerData;

console.log('📋 Database exploration script loaded. Available functions:');
console.log('- exploreDatabase() - Explore all tables');
console.log('- getAllCompanies() - Get all companies');
console.log('- checkExistingTickerData() - Check for existing ticker data');

export { exploreDatabase, getAllCompanies, checkExistingTickerData };
