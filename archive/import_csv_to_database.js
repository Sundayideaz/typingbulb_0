import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
dotenv.config();

// Load Supabase credentials from environment variables
const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials in .env file');
  console.error('Please ensure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

// Function to parse CSV data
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

// Function to clean company names and tickers
function cleanData(value) {
  if (!value || value === 'Private' || value === '') return null;
  return value.trim();
}

async function importCSVToDatabase() {
  console.log('📊 IMPORTING CSV DATA TO DATABASE-DRIVEN SYSTEM');
  console.log('===============================================\n');

  try {
    // Read and parse CSV file
    console.log('1. READING CSV FILE...');
    const csvPath = path.join(process.cwd(), 'SS.csv');
    const csvContent = fs.readFileSync(csvPath, 'utf-8');
    const csvData = parseCSV(csvContent);
    console.log(`✅ Parsed ${csvData.length} rows from CSV`);

    // Extract unique sectors from CSV
    console.log('\n2. PROCESSING SECTORS...');
    const uniqueSectors = [...new Set(csvData.map(row => row.Sector))];
    console.log(`Found ${uniqueSectors.length} unique sectors:`, uniqueSectors);

    // Insert sectors
    for (const sectorName of uniqueSectors) {
      if (sectorName && sectorName !== 'Sector') {
        const { error } = await supabase
          .from('sectors')
          .upsert({
            sector_name: sectorName,
            description: `${sectorName} sector from GICS classification`
          }, { onConflict: 'sector_name' });
        
        if (error) {
          console.error(`❌ Error inserting sector ${sectorName}:`, error);
        } else {
          console.log(`✅ Added/updated sector: ${sectorName}`);
        }
      }
    }

    // Get sector mappings for foreign keys
    const { data: sectors, error: sectorsError } = await supabase
      .from('sectors')
      .select('id, sector_name');
    
    if (sectorsError) {
      console.error('❌ Error fetching sectors:', sectorsError);
      return;
    }

    const sectorMap = {};
    sectors.forEach(sector => {
      sectorMap[sector.sector_name] = sector.id;
    });

    // Extract and process companies
    console.log('\n3. PROCESSING COMPANIES...');
    const companiesSet = new Set();
    const companiesData = [];

    csvData.forEach(row => {
      // Process up to 3 companies per row
      for (let i = 1; i <= 3; i++) {
        const companyName = cleanData(row[`Company_${i}`]);
        const ticker = cleanData(row[`Ticker_${i}`]);
        const sector = row.Sector;
        const industry = row.Industry;
        const subIndustry = row.Sub_Industry;
        const subVertical = row.Sub_Vertical;

        if (companyName && ticker && !companiesSet.has(ticker)) {
          companiesSet.add(ticker);
          companiesData.push({
            ticker: ticker,
            company_name: companyName,
            sector_id: sectorMap[sector],
            description: `${companyName} (${ticker}) - ${industry} - ${subVertical || subIndustry}`
          });
        }
      }
    });

    console.log(`Found ${companiesData.length} unique companies to import`);

    // Insert companies in batches
    const batchSize = 50;
    for (let i = 0; i < companiesData.length; i += batchSize) {
      const batch = companiesData.slice(i, i + batchSize);
      
      const { error } = await supabase
        .from('companies')
        .upsert(batch, { onConflict: 'ticker' });
      
      if (error) {
        console.error(`❌ Error inserting companies batch ${i}-${i + batch.length}:`, error);
      } else {
        console.log(`✅ Inserted companies batch ${i + 1}-${Math.min(i + batchSize, companiesData.length)}`);
      }
    }

    // Create company aliases for better fuzzy matching
    console.log('\n4. CREATING COMPANY ALIASES...');
    
    const { data: companies, error: companiesError } = await supabase
      .from('companies')
      .select('id, ticker, company_name');
    
    if (companiesError) {
      console.error('❌ Error fetching companies:', companiesError);
      return;
    }

    const aliasesData = [];
    companies.forEach(company => {
      const aliases = [];
      
      // Add lowercase company name
      aliases.push({
        company_id: company.id,
        alias: company.company_name.toLowerCase(),
        alias_type: 'lowercase'
      });
      
      // Add ticker as alias
      aliases.push({
        company_id: company.id,
        alias: company.ticker.toLowerCase(),
        alias_type: 'ticker'
      });
      
      // Add common abbreviations and variations
      const name = company.company_name.toLowerCase();
      
      // Remove common suffixes
      const cleanName = name
        .replace(/\s+(inc\.?|corp\.?|corporation|company|co\.?|ltd\.?|llc|group|holdings?)$/i, '')
        .trim();
      
      if (cleanName !== name && cleanName.length > 2) {
        aliases.push({
          company_id: company.id,
          alias: cleanName,
          alias_type: 'abbreviated'
        });
      }
      
      // Add first word for multi-word companies
      const firstWord = cleanName.split(' ')[0];
      if (firstWord.length > 3 && firstWord !== cleanName) {
        aliases.push({
          company_id: company.id,
          alias: firstWord,
          alias_type: 'short_name'
        });
      }
      
      aliasesData.push(...aliases);
    });

    // Insert aliases in batches
    console.log(`Creating ${aliasesData.length} company aliases...`);
    for (let i = 0; i < aliasesData.length; i += batchSize) {
      const batch = aliasesData.slice(i, i + batchSize);
      
      const { error } = await supabase
        .from('company_aliases')
        .upsert(batch, { onConflict: 'company_id,alias' });
      
      if (error) {
        console.error(`❌ Error inserting aliases batch ${i}-${i + batch.length}:`, error);
      } else {
        console.log(`✅ Inserted aliases batch ${i + 1}-${Math.min(i + batchSize, aliasesData.length)}`);
      }
    }

    // Update quick keywords with popular companies from CSV
    console.log('\n5. UPDATING QUICK KEYWORDS...');
    
    // Get top companies by frequency in CSV
    const companyFrequency = {};
    csvData.forEach(row => {
      for (let i = 1; i <= 3; i++) {
        const company = cleanData(row[`Company_${i}`]);
        if (company) {
          companyFrequency[company] = (companyFrequency[company] || 0) + 1;
        }
      }
    });
    
    const topCompanies = Object.entries(companyFrequency)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 20)
      .map(([company]) => company);
    
    console.log('Top 20 companies by frequency:', topCompanies);
    
    // Add top companies to quick keywords
    for (let i = 0; i < topCompanies.length; i++) {
      const { error } = await supabase
        .from('quick_keywords')
        .upsert({
          keyword: topCompanies[i],
          keyword_type: 'company',
          priority: i + 1,
          active: true
        }, { onConflict: 'keyword' });
      
      if (error) {
        console.error(`❌ Error adding quick keyword ${topCompanies[i]}:`, error);
      } else {
        console.log(`✅ Added quick keyword: ${topCompanies[i]}`);
      }
    }

    // Add industry-specific sector keywords
    console.log('\n6. ENHANCING SECTOR KEYWORDS...');
    
    const industryKeywords = {
      'Health Care': [
        'healthcare', 'health', 'medical', 'pharma', 'pharmaceutical', 'biotech', 
        'biotechnology', 'drugs', 'medicine', 'hospital', 'clinic', 'therapy',
        'diagnostic', 'surgical', 'device', 'equipment', 'life sciences'
      ]
    };
    
    for (const [sectorName, keywords] of Object.entries(industryKeywords)) {
      const sectorId = sectorMap[sectorName];
      if (sectorId) {
        for (const keyword of keywords) {
          const { error } = await supabase
            .from('sector_keywords')
            .upsert({
              sector_id: sectorId,
              keyword: keyword
            }, { onConflict: 'sector_id,keyword' });
          
          if (error) {
            console.error(`❌ Error adding sector keyword ${keyword}:`, error);
          } else {
            console.log(`✅ Added sector keyword: ${keyword} → ${sectorName}`);
          }
        }
      }
    }

    // Final statistics
    console.log('\n7. IMPORT STATISTICS...');
    
    const { data: finalCompanies } = await supabase
      .from('companies')
      .select('*', { count: 'exact' });
    
    const { data: finalAliases } = await supabase
      .from('company_aliases')
      .select('*', { count: 'exact' });
    
    const { data: finalKeywords } = await supabase
      .from('quick_keywords')
      .select('*', { count: 'exact' });
    
    const { data: finalSectorKeywords } = await supabase
      .from('sector_keywords')
      .select('*', { count: 'exact' });

    console.log('\n🎉 CSV IMPORT COMPLETE!');
    console.log('======================');
    console.log(`✅ Companies imported: ${finalCompanies?.length || 0}`);
    console.log(`✅ Company aliases created: ${finalAliases?.length || 0}`);
    console.log(`✅ Quick keywords available: ${finalKeywords?.length || 0}`);
    console.log(`✅ Sector keywords available: ${finalSectorKeywords?.length || 0}`);
    console.log(`✅ Sectors available: ${sectors.length}`);
    
    console.log('\n🚀 YOUR DATABASE IS NOW FULLY POPULATED!');
    console.log('========================================');
    console.log('✅ Rich company data from GICS classification');
    console.log('✅ Comprehensive fuzzy matching via aliases');
    console.log('✅ Industry-specific sector keywords');
    console.log('✅ Popular companies in quick keywords');
    console.log('✅ Ready for production use!');

  } catch (error) {
    console.error('❌ Import failed:', error);
  }
}

// Run the import
importCSVToDatabase();
