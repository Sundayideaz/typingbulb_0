import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

function parseCSV(csvContent) {
  const lines = csvContent.split('\n');
  const headers = lines[0].split(',');
  const data = [];
  
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].trim()) {
      const values = lines[i].split(',');
      const row = {};
      headers.forEach((header, index) => {
        row[header.trim()] = values[index] ? values[index].trim() : '';
      });
      data.push(row);
    }
  }
  
  return data;
}

function cleanData(value) {
  // Ignore Private companies and empty values
  if (!value || value === 'Private' || value === '' || value.toLowerCase() === 'private') {
    return null;
  }
  return value.trim();
}

async function completeSSImport() {
  console.log('🚀 COMPLETING SS.CSV IMPORT TO COMPANY_SECTORS TABLE');
  console.log('==================================================\n');

  try {
    // 1. Read SS.csv file
    console.log('1️⃣ Reading SS.csv file...');
    const csvContent = fs.readFileSync('archive/SS.csv', 'utf-8');
    const csvData = parseCSV(csvContent);
    console.log(`✅ Parsed ${csvData.length} rows from SS.csv`);

    // 2. Get existing companies to avoid duplicates
    console.log('\n2️⃣ Checking existing companies...');
    const { data: existingCompanies, error: existingError } = await supabase
      .from('company_sectors')
      .select('company_name')
      .eq('is_active', true);
      
    if (existingError) {
      console.error('❌ Error fetching existing companies:', existingError);
      return;
    }
    
    const existingSet = new Set(existingCompanies.map(c => c.company_name.toLowerCase()));
    console.log(`📊 Found ${existingSet.size} existing companies in database`);

    // 3. Process SS.csv data
    console.log('\n3️⃣ Processing SS.csv companies...');
    const companiesData = [];
    const processedCompanies = new Set();
    let privateSkipped = 0;

    csvData.forEach((row, rowIndex) => {
      // Process up to 3 companies per row
      for (let i = 1; i <= 3; i++) {
        const companyName = cleanData(row[`Company_${i}`]);
        const ticker = cleanData(row[`Ticker_${i}`]);
        const sector = row.Sector;
        const industry = row.Industry;
        const subIndustry = row.Sub_Industry;
        const subVertical = row.Sub_Vertical;

        // Skip if company is null (Private or empty)
        if (!companyName) {
          if (row[`Company_${i}`] && row[`Company_${i}`].toLowerCase().includes('private')) {
            privateSkipped++;
          }
          continue;
        }

        if (companyName && sector) {
          const companyKey = companyName.toLowerCase();
          
          // Skip if already processed or exists in database
          if (!processedCompanies.has(companyKey) && !existingSet.has(companyKey)) {
            processedCompanies.add(companyKey);
            
            companiesData.push({
              company_name: companyName.toLowerCase(),
              sector_name: sector,
              sector_category_id: sector.toLowerCase().replace(/\s+/g, '_').replace(/&/g, 'and'),
              description: `${companyName}${ticker ? ` (${ticker})` : ''} - ${subVertical || subIndustry || industry}`,
              is_active: true,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            });
          }
        }
      }
    });

    console.log(`📈 Found ${companiesData.length} new companies to import`);
    console.log(`⚠️  Skipping ${existingSet.size} existing companies`);
    console.log(`🚫 Skipped ${privateSkipped} private companies`);

    // 4. Show sector distribution
    const sectorCounts = {};
    companiesData.forEach(company => {
      sectorCounts[company.sector_name] = (sectorCounts[company.sector_name] || 0) + 1;
    });
    
    console.log('\n📊 New companies by sector:');
    Object.entries(sectorCounts)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 15) // Show top 15 sectors
      .forEach(([sector, count]) => {
        console.log(`  - ${sector}: ${count} companies`);
      });

    if (Object.keys(sectorCounts).length > 15) {
      console.log(`  ... and ${Object.keys(sectorCounts).length - 15} more sectors`);
    }

    // 5. Ask for confirmation before importing
    console.log(`\n🤔 Ready to import ${companiesData.length} companies. Continue? (This will add them to the database)`);
    console.log('   Press Ctrl+C to cancel, or the script will continue in 5 seconds...');
    
    // Wait 5 seconds for user to cancel if needed
    await new Promise(resolve => setTimeout(resolve, 5000));

    // 6. Import in batches
    console.log('\n4️⃣ Importing companies to database...');
    const batchSize = 25; // Smaller batches to avoid timeouts
    let successCount = 0;
    let errorCount = 0;

    for (let i = 0; i < companiesData.length; i += batchSize) {
      const batch = companiesData.slice(i, i + batchSize);
      const batchNum = Math.floor(i/batchSize) + 1;
      const totalBatches = Math.ceil(companiesData.length/batchSize);
      
      console.log(`📦 Processing batch ${batchNum}/${totalBatches} (${batch.length} companies)...`);
      
      try {
        const { error } = await supabase
          .from('company_sectors')
          .insert(batch);
        
        if (error) {
          console.error(`❌ Error inserting batch ${batchNum}:`, error.message);
          errorCount += batch.length;
        } else {
          console.log(`✅ Successfully inserted batch ${batchNum}`);
          successCount += batch.length;
        }
      } catch (err) {
        console.error(`❌ Exception in batch ${batchNum}:`, err.message);
        errorCount += batch.length;
      }
      
      // Delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 200));
    }

    // 7. Final verification
    console.log('\n5️⃣ Verifying import...');
    const { count: finalCount, error: countError } = await supabase
      .from('company_sectors')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true);
      
    if (!countError) {
      console.log(`📊 Total companies in database: ${finalCount}`);
    }

    // 8. Summary
    console.log('\n🎯 IMPORT SUMMARY:');
    console.log(`✅ Successfully imported: ${successCount} companies`);
    console.log(`❌ Failed to import: ${errorCount} companies`);
    console.log(`🚫 Private companies skipped: ${privateSkipped}`);
    console.log(`📊 Total database entries: ${finalCount || 'Unknown'}`);
    
    if (successCount > 0) {
      console.log('\n🎉 SS.csv import completed successfully!');
      console.log('   Companies are now available for keyword searches in TypingBulb');
    }

  } catch (error) {
    console.error('❌ Import failed:', error);
  }
}

completeSSImport().catch(console.error);
