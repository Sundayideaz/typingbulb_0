// Test script for Universal Company Lookup Service
import UniversalCompanyLookupService from './services/universalCompanyLookup.js';

async function testSectorActivation() {
  console.log('🧪 Testing Universal Company Lookup Service...\n');
  
  const service = UniversalCompanyLookupService.getInstance();
  
  try {
    // Test 1: Get all company mappings
    console.log('📋 Test 1: Getting all company mappings...');
    const mappings = await service.getAllCompanyMappings();
    console.log(`✅ Found ${mappings.length} company mappings`);
    mappings.forEach(m => console.log(`  - ${m.ticker} → ${m.companyName} (${m.sectorName})`));
    console.log('');
    
    // Test 2: Find specific companies
    console.log('🔍 Test 2: Finding specific companies...');
    const testInputs = ['ATRS', 'atrs', 'microsoft', 'MICROSOFT', 'apple'];
    
    for (const input of testInputs) {
      const company = await service.findCompany(input);
      if (company) {
        console.log(`✅ "${input}" → ${company.ticker} (${company.companyName}) in ${company.sectorName}`);
      } else {
        console.log(`❌ "${input}" → No match found`);
      }
    }
    console.log('');
    
    // Test 3: Find companies by sector
    console.log('🏭 Test 3: Finding companies by sector...');
    const testSectors = ['Technology', 'Pharmaceuticals', 'Transportation', 'tech'];
    
    for (const sector of testSectors) {
      const sectorCompanies = await service.getCompaniesBySector(sector);
      if (sectorCompanies) {
        console.log(`✅ "${sector}" → ${sectorCompanies.sectorName} (${sectorCompanies.companies.length} companies):`);
        sectorCompanies.companies.forEach(c => console.log(`    - ${c.ticker} (${c.companyName})`));
      } else {
        console.log(`❌ "${sector}" → No sector found`);
      }
      console.log('');
    }
    
    // Test 4: Get all available sectors
    console.log('📊 Test 4: Getting all available sectors...');
    const sectors = await service.getAllSectors();
    console.log(`✅ Found ${sectors.length} sectors: ${sectors.join(', ')}`);
    
  } catch (error) {
    console.error('❌ Test failed:', error);
  }
}

// Run the test
testSectorActivation();
