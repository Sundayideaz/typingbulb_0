import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function validateMultiSectorCompanies() {
  try {
    console.log('🔍 Checking for companies that appear in multiple sectors...\n');
    
    // Read and parse SS.csv
    const csvContent = fs.readFileSync('SS.csv', 'utf8');
    const lines = csvContent.split('\n');
    const csvData = [];
    
    // Parse CSV (skip header)
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;
      
      const columns = line.split(',');
      if (columns.length >= 11) {
        const sector = columns[1];
        const companies = [columns[6], columns[7], columns[8]];
        const tickers = [columns[9], columns[10], columns[11]];
        
        for (let j = 0; j < 3; j++) {
          if (companies[j] && companies[j] !== 'Private' && tickers[j]) {
            csvData.push({
              company: companies[j].trim(),
              ticker: tickers[j].trim(),
              sector: sector.trim(),
              line: i + 1
            });
          }
        }
      }
    }
    
    // Find companies that appear in multiple sectors
    const companyMap = {};
    csvData.forEach(entry => {
      const key = entry.company.toLowerCase();
      if (!companyMap[key]) {
        companyMap[key] = [];
      }
      companyMap[key].push(entry);
    });
    
    const multiSectorCompanies = Object.entries(companyMap)
      .filter(([_, entries]) => {
        const uniqueSectors = [...new Set(entries.map(e => e.sector))];
        return uniqueSectors.length > 1;
      })
      .map(([company, entries]) => ({
        company: entries[0].company,
        ticker: entries[0].ticker,
        sectors: [...new Set(entries.map(e => e.sector))],
        entries
      }));
    
    console.log(`📊 Found ${multiSectorCompanies.length} companies in multiple sectors:\n`);
    
    multiSectorCompanies.forEach(company => {
      console.log(`🏢 ${company.company} (${company.ticker})`);
      console.log(`   Sectors: ${company.sectors.join(', ')}`);
      company.entries.forEach(entry => {
        console.log(`   • Line ${entry.line}: ${entry.sector}`);
      });
      console.log('');
    });
    
    // Check Procter & Gamble specifically
    const pgEntries = csvData.filter(entry => 
      entry.company.toLowerCase().includes('procter') || 
      entry.ticker === 'PG'
    );
    
    console.log('🎯 PROCTER & GAMBLE ANALYSIS:');
    console.log('='.repeat(40));
    pgEntries.forEach(entry => {
      console.log(`Line ${entry.line}: ${entry.company} (${entry.ticker}) → ${entry.sector}`);
    });
    
    // Check what sector P&G is in the database
    const { data: pgDb } = await supabase
      .from('companies')
      .select('company_name, ticker, sectors(sector_name)')
      .eq('company_name', 'Procter & Gamble');
    
    console.log('\n📊 P&G in Database:');
    console.log(JSON.stringify(pgDb, null, 2));
    
    console.log('\n💡 RECOMMENDATION:');
    console.log('Procter & Gamble appears in both Materials and Consumer Staples in SS.csv.');
    console.log('This is because P&G has products in both sectors:');
    console.log('• Materials: Paper products (tissues, hygiene)');
    console.log('• Consumer Staples: Household products (cleaning, laundry, personal care)');
    console.log('');
    console.log('The database should classify P&G as Consumer Staples since that\'s their');
    console.log('primary business focus, with paper products being a smaller segment.');
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

validateMultiSectorCompanies();
