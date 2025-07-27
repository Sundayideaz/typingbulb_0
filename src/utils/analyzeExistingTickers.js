// Analyze existing ticker system in TypingBulb
// This will help us understand how tickers are currently stored

import { supabase } from './supabase.js';

async function analyzeExistingTickers() {
  console.log('🔍 Analyzing existing ticker system...\n');
  
  // 1. Get all ticker-like nodes
  console.log('📋 TICKER NODES ANALYSIS');
  console.log('='.repeat(50));
  
  try {
    const { data: allNodes, error: nodesError } = await supabase
      .from('nodes')
      .select('*')
      .order('name');
    
    if (nodesError) {
      console.log('❌ Error fetching nodes:', nodesError.message);
      return;
    }
    
    // Filter for potential tickers (short uppercase names)
    const tickerNodes = allNodes.filter(node => 
      node.name.length <= 5 && 
      node.name === node.name.toUpperCase() &&
      /^[A-Z]+$/.test(node.name)
    );
    
    console.log(`✅ Found ${tickerNodes.length} potential ticker nodes out of ${allNodes.length} total nodes`);
    console.log('\n🎯 All ticker-like nodes:');
    tickerNodes.forEach((node, index) => {
      console.log(`${index + 1}. ${node.name} ${node.description ? `(${node.description})` : ''}`);
    });
    
    // 2. Check company_sectors structure
    console.log('\n\n📋 COMPANY_SECTORS ANALYSIS');
    console.log('='.repeat(50));
    
    const { data: sampleCompany, error: companyError } = await supabase
      .from('company_sectors')
      .select('*')
      .limit(1);
    
    if (companyError) {
      console.log('❌ Error fetching company_sectors:', companyError.message);
    } else if (sampleCompany && sampleCompany.length > 0) {
      console.log('📝 company_sectors columns:', Object.keys(sampleCompany[0]));
      
      // Check if ticker column exists
      if ('ticker' in sampleCompany[0]) {
        console.log('✅ ticker column exists in company_sectors!');
        
        // Get companies with tickers
        const { data: companiesWithTickers } = await supabase
          .from('company_sectors')
          .select('company_name, ticker, sector_name')
          .not('ticker', 'is', null)
          .neq('ticker', '')
          .limit(20);
        
        if (companiesWithTickers && companiesWithTickers.length > 0) {
          console.log(`\n🎯 Companies with ticker data (${companiesWithTickers.length}):`);
          companiesWithTickers.forEach((company, index) => {
            console.log(`${index + 1}. ${company.ticker} -> ${company.company_name} (${company.sector_name})`);
          });
        } else {
          console.log('❌ No companies have ticker data in company_sectors');
        }
      } else {
        console.log('❌ No ticker column in company_sectors');
      }
      
      // Get all companies
      const { data: allCompanies } = await supabase
        .from('company_sectors')
        .select('company_name, sector_name')
        .eq('is_active', true)
        .limit(10);
      
      if (allCompanies) {
        console.log(`\n📊 Sample companies (${allCompanies.length}):`);
        allCompanies.forEach((company, index) => {
          console.log(`${index + 1}. ${company.company_name} (${company.sector_name})`);
        });
      }
    }
    
    // 3. Check if ticker_mappings table exists
    console.log('\n\n📋 TICKER_MAPPINGS TABLE CHECK');
    console.log('='.repeat(50));
    
    const { data: tickerMappings, error: mappingError } = await supabase
      .from('ticker_mappings')
      .select('*')
      .limit(5);
    
    if (mappingError) {
      if (mappingError.message.includes('does not exist')) {
        console.log('❌ ticker_mappings table does not exist');
      } else {
        console.log('❌ Error accessing ticker_mappings:', mappingError.message);
      }
    } else {
      console.log(`✅ ticker_mappings table exists with ${tickerMappings?.length || 0} rows`);
      if (tickerMappings && tickerMappings.length > 0) {
        tickerMappings.forEach((mapping, index) => {
          console.log(`${index + 1}. ${mapping.ticker} -> ${mapping.company_name}`);
        });
      }
    }
    
    // 4. Analysis and recommendations
    console.log('\n\n🔍 ANALYSIS & RECOMMENDATIONS');
    console.log('='.repeat(50));
    
    if (tickerNodes.length > 0) {
      console.log('✅ You have ticker symbols as nodes in your network');
      console.log('📝 Recommendation: Map these ticker nodes to company names');
      
      if (sampleCompany && 'ticker' in sampleCompany[0]) {
        console.log('✅ company_sectors has ticker column - we can use this!');
      } else {
        console.log('⚠️ Need to create ticker-to-company mappings');
      }
    }
    
    return {
      tickerNodes,
      hasTickerColumn: sampleCompany && 'ticker' in sampleCompany[0],
      hasTickerMappingsTable: !mappingError
    };
    
  } catch (err) {
    console.log('❌ Exception:', err.message);
  }
}

// Function to create mappings between existing ticker nodes and companies
async function suggestTickerMappings() {
  console.log('🔗 Suggesting ticker-to-company mappings...\n');
  
  // This would analyze your existing ticker nodes and suggest which companies they might represent
  // For now, let's just show what we have
  
  const { data: tickerNodes } = await supabase
    .from('nodes')
    .select('name, description')
    .ilike('name', '%')
    .order('name');
  
  const tickers = tickerNodes?.filter(node => 
    node.name.length <= 5 && 
    node.name === node.name.toUpperCase() &&
    /^[A-Z]+$/.test(node.name)
  ) || [];
  
  console.log('🎯 Your ticker nodes that need company mappings:');
  tickers.forEach((ticker, index) => {
    console.log(`${index + 1}. ${ticker.name} ${ticker.description ? `(${ticker.description})` : '-> needs company mapping'}`);
  });
  
  return tickers;
}

// Export functions for browser console use
window.analyzeExistingTickers = analyzeExistingTickers;
window.suggestTickerMappings = suggestTickerMappings;

console.log('📋 Ticker analysis script loaded. Available functions:');
console.log('- analyzeExistingTickers() - Complete analysis');
console.log('- suggestTickerMappings() - Show tickers needing mappings');

export { analyzeExistingTickers, suggestTickerMappings };
