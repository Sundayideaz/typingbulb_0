// Script to explore existing Supabase database structure
// This will help us understand what ticker data we already have

import { createClient } from '@supabase/supabase-js';

const supabaseUrl = 'https://oqcpjlkzwfqzjpzxqhqe.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9xY3BqbGt6d2ZxempwenhxaHFlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MzQ5NzI5NzIsImV4cCI6MjA1MDU0ODk3Mn0.7ePKzOGZzNjjAjOLHJDdKGQVQmLfOGCO5vKfKRfLWZs';

const supabase = createClient(supabaseUrl, supabaseKey);

async function exploreDatabase() {
  console.log('🔍 Exploring Supabase database structure...\n');
  
  // List of tables we know about or suspect might exist
  const tablesToCheck = [
    'ticker_mappings',
    'company_sectors', 
    'nodes',
    'companies',
    'tickers',
    'stocks',
    'securities',
    'symbols'
  ];
  
  for (const tableName of tablesToCheck) {
    console.log(`\n📋 Checking table: ${tableName}`);
    console.log('='.repeat(50));
    
    try {
      // Try to get table structure and sample data
      const { data, error } = await supabase
        .from(tableName)
        .select('*')
        .limit(5);
      
      if (error) {
        if (error.message.includes('does not exist')) {
          console.log(`❌ Table "${tableName}" does not exist`);
        } else {
          console.log(`❌ Error accessing "${tableName}":`, error.message);
        }
      } else {
        console.log(`✅ Table "${tableName}" exists`);
        console.log(`📊 Row count (sample): ${data?.length || 0}`);
        
        if (data && data.length > 0) {
          console.log('📝 Column structure:');
          const columns = Object.keys(data[0]);
          columns.forEach(col => {
            const sampleValue = data[0][col];
            const type = typeof sampleValue;
            console.log(`   - ${col}: ${type} (sample: ${JSON.stringify(sampleValue)})`);
          });
          
          console.log('\n📋 Sample data:');
          data.forEach((row, index) => {
            console.log(`   Row ${index + 1}:`, JSON.stringify(row, null, 2));
          });
        } else {
          console.log('📭 Table is empty');
        }
      }
    } catch (err) {
      console.log(`❌ Exception checking "${tableName}":`, err.message);
    }
  }
  
  // Special check for company_sectors to see what companies we have
  console.log('\n\n🏢 DETAILED COMPANY_SECTORS ANALYSIS');
  console.log('='.repeat(60));
  
  try {
    const { data: companies, error } = await supabase
      .from('company_sectors')
      .select('company_name, sector_name')
      .eq('is_active', true)
      .order('company_name');
    
    if (!error && companies) {
      console.log(`📊 Total active companies: ${companies.length}`);
      console.log('\n📋 All companies in database:');
      companies.forEach((company, index) => {
        console.log(`${index + 1}. ${company.company_name} (${company.sector_name})`);
      });
      
      // Group by sector
      const sectors = {};
      companies.forEach(company => {
        if (!sectors[company.sector_name]) {
          sectors[company.sector_name] = [];
        }
        sectors[company.sector_name].push(company.company_name);
      });
      
      console.log('\n🏭 Companies by sector:');
      Object.entries(sectors).forEach(([sector, companyList]) => {
        console.log(`\n${sector}:`);
        companyList.forEach(company => console.log(`  - ${company}`));
      });
    }
  } catch (err) {
    console.log('❌ Error analyzing company_sectors:', err.message);
  }
  
  // Check if nodes table has any ticker-like entries
  console.log('\n\n🔗 NODES TABLE ANALYSIS');
  console.log('='.repeat(40));
  
  try {
    const { data: nodes, error } = await supabase
      .from('nodes')
      .select('name, description')
      .limit(20);
    
    if (!error && nodes) {
      console.log(`📊 Sample nodes (first 20): ${nodes.length}`);
      nodes.forEach((node, index) => {
        console.log(`${index + 1}. ${node.name} ${node.description ? `(${node.description})` : ''}`);
      });
      
      // Look for potential ticker symbols (short uppercase names)
      const potentialTickers = nodes.filter(node => 
        node.name.length <= 5 && 
        node.name === node.name.toUpperCase() &&
        /^[A-Z]+$/.test(node.name)
      );
      
      if (potentialTickers.length > 0) {
        console.log('\n🎯 Potential ticker symbols found in nodes:');
        potentialTickers.forEach(node => {
          console.log(`  - ${node.name} ${node.description ? `(${node.description})` : ''}`);
        });
      }
    }
  } catch (err) {
    console.log('❌ Error analyzing nodes:', err.message);
  }
}

// Run the exploration
exploreDatabase().then(() => {
  console.log('\n✅ Database exploration complete!');
}).catch(console.error);
