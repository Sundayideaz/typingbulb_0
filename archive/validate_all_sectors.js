import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function validateAllSectors() {
  try {
    console.log('🔍 Cross-checking all companies between database and SS.csv...\n');
    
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
              sector: sector.trim()
            });
          }
        }
      }
    }
    
    console.log(`📊 Found ${csvData.length} companies in SS.csv`);
    
    // Get all companies from database
    const { data: dbCompanies, error } = await supabase
      .from('companies')
      .select('company_name, ticker, sectors(sector_name)')
      .order('company_name');
    
    if (error) {
      console.error('❌ Error fetching companies from database:', error);
      return;
    }
    
    console.log(`📊 Found ${dbCompanies.length} companies in database\n`);
    
    const mismatches = [];
    const missing = [];
    const correct = [];
    
    // Check each database company against CSV
    for (const dbCompany of dbCompanies) {
      const csvMatch = csvData.find(csv => 
        csv.company.toLowerCase() === dbCompany.company_name.toLowerCase() ||
        csv.ticker.toLowerCase() === dbCompany.ticker.toLowerCase()
      );
      
      if (csvMatch) {
        const dbSector = dbCompany.sectors?.sector_name || 'No Sector';
        const csvSector = csvMatch.sector;
        
        if (dbSector !== csvSector) {
          mismatches.push({
            company: dbCompany.company_name,
            ticker: dbCompany.ticker,
            dbSector,
            csvSector,
            csvMatch: csvMatch.company
          });
        } else {
          correct.push({
            company: dbCompany.company_name,
            sector: dbSector
          });
        }
      } else {
        missing.push({
          company: dbCompany.company_name,
          ticker: dbCompany.ticker,
          dbSector: dbCompany.sectors?.sector_name || 'No Sector'
        });
      }
    }
    
    // Report results
    console.log('🎯 VALIDATION RESULTS:');
    console.log('='.repeat(50));
    
    console.log(`\n✅ CORRECT SECTORS: ${correct.length} companies`);
    if (correct.length > 0 && correct.length <= 10) {
      correct.forEach(c => console.log(`  • ${c.company} → ${c.sector}`));
    } else if (correct.length > 10) {
      console.log(`  (${correct.length} companies have correct sectors - too many to list)`);
    }
    
    console.log(`\n❌ SECTOR MISMATCHES: ${mismatches.length} companies`);
    if (mismatches.length > 0) {
      console.log('  Company | DB Sector → CSV Sector');
      console.log('  ' + '-'.repeat(60));
      mismatches.forEach(m => {
        console.log(`  ${m.company} (${m.ticker}) | ${m.dbSector} → ${m.csvSector}`);
      });
    }
    
    console.log(`\n❓ NOT FOUND IN CSV: ${missing.length} companies`);
    if (missing.length > 0 && missing.length <= 20) {
      missing.forEach(m => console.log(`  • ${m.company} (${m.ticker}) - DB: ${m.dbSector}`));
    } else if (missing.length > 20) {
      console.log(`  (${missing.length} companies not found in CSV - too many to list)`);
    }
    
    // Summary
    console.log('\n📈 SUMMARY:');
    console.log(`  ✅ Correct: ${correct.length}`);
    console.log(`  ❌ Mismatched: ${mismatches.length}`);
    console.log(`  ❓ Not in CSV: ${missing.length}`);
    console.log(`  📊 Total checked: ${dbCompanies.length}`);
    
    if (mismatches.length > 0) {
      console.log('\n🔧 RECOMMENDED ACTIONS:');
      console.log('1. Review the mismatched companies above');
      console.log('2. Update database sectors to match SS.csv');
      console.log('3. Consider if any CSV entries need updating instead');
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  }
}

validateAllSectors();
