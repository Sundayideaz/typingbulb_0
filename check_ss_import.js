import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import fs from 'fs';

dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function checkSSImportStatus() {
  console.log('📊 Checking SS.csv import status...');
  
  try {
    // 1. Count total rows in SS.csv
    console.log('\n1️⃣ Analyzing SS.csv file...');
    const csvContent = fs.readFileSync('archive/SS.csv', 'utf-8');
    const csvLines = csvContent.split('\n').filter(line => line.trim());
    const csvRows = csvLines.length - 1; // Subtract header row
    
    console.log(`📄 SS.csv contains ${csvRows} data rows (plus 1 header)`);
    
    // Count unique companies in SS.csv
    const companies = new Set();
    csvLines.slice(1).forEach(line => {
      const columns = line.split(',');
      if (columns.length >= 10) {
        // Companies are in columns 6, 7, 8 (Company_1, Company_2, Company_3)
        if (columns[6] && columns[6].trim()) companies.add(columns[6].trim().toLowerCase());
        if (columns[7] && columns[7].trim()) companies.add(columns[7].trim().toLowerCase());
        if (columns[8] && columns[8].trim()) companies.add(columns[8].trim().toLowerCase());
      }
    });
    
    console.log(`🏢 SS.csv contains ${companies.size} unique companies`);
    
    // 2. Count what's actually in the database
    console.log('\n2️⃣ Checking database contents...');
    const { count: totalCount, error: countError } = await supabase
      .from('company_sectors')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true);
      
    if (countError) {
      console.error('❌ Error counting database entries:', countError);
      return;
    }
    
    console.log(`💾 Database contains ${totalCount} active company entries`);
    
    // 3. Get sector distribution in database
    const { data: sectorData, error: sectorError } = await supabase
      .from('company_sectors')
      .select('sector_name')
      .eq('is_active', true);
      
    if (!sectorError && sectorData) {
      const sectorCounts = {};
      sectorData.forEach(item => {
        sectorCounts[item.sector_name] = (sectorCounts[item.sector_name] || 0) + 1;
      });
      
      console.log('\n📊 Database sector distribution:');
      Object.entries(sectorCounts)
        .sort(([,a], [,b]) => b - a)
        .forEach(([sector, count]) => {
          console.log(`  - ${sector}: ${count} companies`);
        });
    }
    
    // 4. Sample some companies from database
    const { data: sampleCompanies, error: sampleError } = await supabase
      .from('company_sectors')
      .select('company_name, sector_name')
      .eq('is_active', true)
      .limit(10);
      
    if (!sampleError && sampleCompanies) {
      console.log('\n🔍 Sample companies in database:');
      sampleCompanies.forEach((company, index) => {
        console.log(`  ${index + 1}. ${company.company_name} → ${company.sector_name}`);
      });
    }
    
    // 5. Analysis
    console.log('\n📈 Import Analysis:');
    console.log(`  SS.csv rows: ${csvRows}`);
    console.log(`  SS.csv unique companies: ${companies.size}`);
    console.log(`  Database entries: ${totalCount}`);
    
    const importPercentage = ((totalCount / companies.size) * 100).toFixed(1);
    console.log(`  Import coverage: ${importPercentage}% of unique companies`);
    
    if (totalCount < companies.size * 0.5) {
      console.log('\n⚠️  WARNING: Less than 50% of SS.csv companies are in the database');
      console.log('   This suggests the import may not have completed successfully');
    } else if (totalCount >= companies.size * 0.8) {
      console.log('\n✅ Good: Most SS.csv companies appear to be imported');
    } else {
      console.log('\n⚠️  Partial import: Some SS.csv companies may be missing');
    }
    
    // 6. Check for specific companies that should be there
    console.log('\n🔍 Checking for key companies from SS.csv...');
    const keyCompanies = ['apple', 'microsoft', 'amazon', 'google', 'tesla', 'nvidia'];
    
    for (const company of keyCompanies) {
      const { data: found, error } = await supabase
        .from('company_sectors')
        .select('company_name, sector_name')
        .ilike('company_name', `%${company}%`)
        .eq('is_active', true)
        .limit(1);
        
      if (!error && found && found.length > 0) {
        console.log(`  ✅ ${company}: Found as "${found[0].company_name}" → ${found[0].sector_name}`);
      } else {
        console.log(`  ❌ ${company}: Not found in database`);
      }
    }
    
  } catch (error) {
    console.error('❌ Error checking SS import status:', error);
  }
}

checkSSImportStatus().catch(console.error);
