/**
 * Test to check what sectors and companies are available in the database
 */

async function testSectorData() {
  console.log('🔍 TESTING SECTOR DATA');
  console.log('=====================');
  
  try {
    // Get the lookup service
    const UniversalCompanyLookupService = (await import('./src/services/universalCompanyLookup.ts')).default;
    const lookupService = UniversalCompanyLookupService.getInstance();
    
    // Get current project ID
    const projectId = localStorage.getItem('currentProjectId') || 'ec5fd17b-2944-4e5d-be96-e042eea1a387';
    console.log('Using project ID:', projectId);
    
    // 1. Get all company mappings
    console.log('\n📊 Getting all company mappings...');
    const allMappings = await lookupService.getAllCompanyMappings(projectId);
    console.log(`Found ${allMappings.length} total company mappings`);
    
    if (allMappings.length > 0) {
      console.log('Sample mappings:', allMappings.slice(0, 5));
    }
    
    // 2. Get all available sectors
    console.log('\n🏢 Getting all sectors...');
    const allSectors = await lookupService.getAllSectors(projectId);
    console.log(`Found ${allSectors.length} sectors:`);
    allSectors.forEach(sector => console.log(`  - ${sector}`));
    
    // 3. Test specific sector lookups
    const testSectors = ['technology', 'Technology', 'Information Technology', 'tech'];
    
    for (const testSector of testSectors) {
      console.log(`\n🔍 Testing sector: "${testSector}"`);
      const sectorResult = await lookupService.getCompaniesBySector(testSector, projectId);
      
      if (sectorResult) {
        console.log(`✅ Found sector: "${sectorResult.sectorName}"`);
        console.log(`✅ Companies: ${sectorResult.companies.length}`);
        sectorResult.companies.slice(0, 3).forEach(company => {
          console.log(`  - ${company.companyName} (${company.ticker})`);
        });
      } else {
        console.log(`❌ No companies found for "${testSector}"`);
      }
    }
    
    // 4. Look for technology-related companies by name
    console.log('\n🔍 Searching for technology-related companies...');
    const techCompanies = allMappings.filter(m => 
      m.companyName.toLowerCase().includes('tech') ||
      m.sectorName.toLowerCase().includes('tech') ||
      m.companyName.toLowerCase().includes('software') ||
      m.companyName.toLowerCase().includes('information')
    );
    
    console.log(`Found ${techCompanies.length} technology-related companies:`);
    techCompanies.slice(0, 10).forEach(company => {
      console.log(`  - ${company.companyName} (${company.ticker}) - Sector: ${company.sectorName}`);
    });
    
  } catch (error) {
    console.error('❌ Error testing sector data:', error);
  }
}

// Export for execution
window.testSectorData = testSectorData;

console.log('🎯 Run testSectorData() to check available sectors and companies');
