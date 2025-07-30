import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

// Function to add a single company
async function addCompany(ticker, companyName, sectorName, aliases = []) {
  try {
    console.log(`\n➕ ADDING COMPANY: ${companyName} (${ticker})`);
    
    // Get sector ID
    const { data: sector, error: sectorError } = await supabase
      .from('sectors')
      .select('id, sector_name')
      .eq('sector_name', sectorName)
      .single();
    
    if (sectorError || !sector) {
      console.error(`❌ Sector "${sectorName}" not found. Available sectors:`);
      const { data: allSectors } = await supabase.from('sectors').select('sector_name');
      allSectors?.forEach(s => console.log(`   - ${s.sector_name}`));
      return false;
    }
    
    // Add company
    const { data: company, error: companyError } = await supabase
      .from('companies')
      .upsert({
        ticker: ticker,
        company_name: companyName,
        sector_id: sector.id,
        description: `${companyName} (${ticker}) - ${sectorName} sector`
      }, { onConflict: 'ticker' })
      .select()
      .single();
    
    if (companyError) {
      console.error(`❌ Error adding company:`, companyError);
      return false;
    }
    
    console.log(`✅ Company added: ${company.company_name}`);
    
    // Add default aliases
    const defaultAliases = [
      { alias: companyName.toLowerCase(), alias_type: 'lowercase' },
      { alias: ticker.toLowerCase(), alias_type: 'ticker' },
      ...aliases.map(alias => ({ alias: alias.toLowerCase(), alias_type: 'custom' }))
    ];
    
    // Add abbreviated name (remove common suffixes)
    const cleanName = companyName.toLowerCase()
      .replace(/\s+(inc\.?|corp\.?|corporation|company|co\.?|ltd\.?|llc|group|holdings?)$/i, '')
      .trim();
    
    if (cleanName !== companyName.toLowerCase() && cleanName.length > 2) {
      defaultAliases.push({ alias: cleanName, alias_type: 'abbreviated' });
    }
    
    // Insert aliases
    for (const aliasData of defaultAliases) {
      const { error: aliasError } = await supabase
        .from('company_aliases')
        .upsert({
          company_id: company.id,
          alias: aliasData.alias,
          alias_type: aliasData.alias_type
        }, { onConflict: 'company_id,alias' });
      
      if (!aliasError) {
        console.log(`   ✅ Added alias: "${aliasData.alias}"`);
      }
    }
    
    return true;
    
  } catch (error) {
    console.error(`❌ Error adding company ${ticker}:`, error);
    return false;
  }
}

// Function to add multiple companies
async function addMultipleCompanies() {
  console.log('🏢 ADDING NEW COMPANIES TO DATABASE');
  console.log('===================================\n');

  // Example companies to add
  const companiesToAdd = [
    {
      ticker: 'NVDA',
      name: 'NVIDIA Corporation',
      sector: 'Technology',
      aliases: ['nvidia', 'nvda corp']
    },
    {
      ticker: 'ADBE',
      name: 'Adobe Inc.',
      sector: 'Technology',
      aliases: ['adobe', 'adobe systems']
    },
    {
      ticker: 'CRM',
      name: 'Salesforce Inc.',
      sector: 'Technology',
      aliases: ['salesforce', 'sfdc']
    },
    {
      ticker: 'NFLX',
      name: 'Netflix Inc.',
      sector: 'Communication Services',
      aliases: ['netflix']
    },
    {
      ticker: 'DIS',
      name: 'The Walt Disney Company',
      sector: 'Communication Services',
      aliases: ['disney', 'walt disney']
    }
  ];

  let successCount = 0;
  
  for (const company of companiesToAdd) {
    const success = await addCompany(
      company.ticker,
      company.name,
      company.sector,
      company.aliases
    );
    
    if (success) successCount++;
  }
  
  console.log(`\n🎉 SUCCESSFULLY ADDED ${successCount}/${companiesToAdd.length} COMPANIES!`);
  
  // Show updated statistics
  console.log('\n📊 UPDATED DATABASE STATISTICS:');
  const { data: companies } = await supabase
    .from('companies')
    .select('*', { count: 'exact', head: true });
  
  const { data: aliases } = await supabase
    .from('company_aliases')
    .select('*', { count: 'exact', head: true });
  
  console.log(`   Total Companies: ${companies?.count || 0}`);
  console.log(`   Total Aliases: ${aliases?.count || 0}`);
  
  // Test the new companies
  console.log('\n🧪 TESTING NEW COMPANIES:');
  const testKeywords = ['nvidia', 'adobe', 'netflix', 'disney'];
  
  for (const keyword of testKeywords) {
    const { data: result } = await supabase
      .from('company_aliases')
      .select(`
        alias,
        companies (
          ticker,
          company_name,
          sectors (sector_name)
        )
      `)
      .ilike('alias', keyword)
      .limit(1);
    
    if (result && result.length > 0) {
      const company = result[0].companies;
      console.log(`   ✅ "${keyword}" → ${company.company_name} (${company.ticker}) - ${company.sectors?.sector_name}`);
    } else {
      console.log(`   ❌ "${keyword}" not found`);
    }
  }
}

// Function to show how the activation works
async function demonstrateActivation() {
  console.log('\n🎯 HOW NODE ACTIVATION WORKS:');
  console.log('=============================');
  
  console.log('When you type "Apple" in TypingBulb:');
  console.log('');
  console.log('1. 🔍 COMPANY LOOKUP:');
  console.log('   ├── Direct match: "Apple" → Apple Inc. (AAPL)');
  console.log('   ├── Alias match: "apple" → Apple Inc. (AAPL)');
  console.log('   └── Sector: Technology');
  console.log('');
  console.log('2. 🎯 NODE ACTIVATION:');
  console.log('   ├── 🏢 COMPANY NODE: "Apple Inc. (AAPL)"');
  console.log('   ├── 🏭 SECTOR NODE: "Technology"');
  console.log('   └── 👥 PEERS NODE: "Microsoft, Google, Amazon..."');
  console.log('');
  console.log('3. 📊 PEERS DISCOVERY:');
  console.log('   ├── Query: All companies in Technology sector');
  console.log('   ├── Exclude: Apple (the searched company)');
  console.log('   └── Result: List of Technology companies');
  console.log('');
  console.log('4. 🏷️ LABELS DISPLAYED:');
  console.log('   ├── Company Node: Shows company name and ticker');
  console.log('   ├── Sector Node: Shows sector name');
  console.log('   └── Peers Node: Shows list of peer companies');
}

// Run the demonstration
async function main() {
  await addMultipleCompanies();
  await demonstrateActivation();
  
  console.log('\n🚀 READY TO USE!');
  console.log('===============');
  console.log('Your database now has comprehensive company data.');
  console.log('Try typing these keywords in TypingBulb:');
  console.log('• "Apple" → Technology sector + peers');
  console.log('• "Johnson & Johnson" → Healthcare sector + peers');
  console.log('• "nvidia" → Technology sector + peers');
  console.log('• "healthcare" → All healthcare companies');
  console.log('• "tech" → All technology companies');
}

main();
