/**
 * Database-driven diagnostic for technology activation issues
 * This script checks the actual database state and identifies why "technology" isn't activating nodes
 */

async function diagnoseTechnologyActivation() {
  console.log('🔍 DIAGNOSING TECHNOLOGY ACTIVATION (Database-Driven)');
  
  // Get current project
  const currentProject = window.currentProject;
  const networkState = window.networkState;
  
  if (!currentProject) {
    console.log('❌ No current project found');
    return;
  }
  
  console.log(`📊 Project: ${currentProject.name} (${currentProject.id})`);
  
  // Step 1: Check if "technology" exists in project keywords
  console.log('\n🔍 Step 1: Checking project keywords for "technology"');
  const projectKeywords = currentProject.settings?.keywords || [];
  const technologyKeywords = projectKeywords.filter(k => 
    k.text.toLowerCase().includes('tech') || 
    k.text.toLowerCase() === 'technology'
  );
  
  console.log(`Found ${technologyKeywords.length} technology-related keywords in project:`);
  technologyKeywords.forEach(k => {
    console.log(`   ${k.text} (category: ${k.categoryId}, id: ${k.id})`);
  });
  
  // Step 2: Check node keyword assignments
  console.log('\n🔍 Step 2: Checking node keyword assignments');
  if (networkState?.nodes) {
    ['Subject', 'Sectors', 'Company'].forEach(nodeName => {
      const node = networkState.nodes.find(n => n.name === nodeName);
      if (node) {
        const hasTechnology = node.keywords?.includes('technology');
        console.log(`   ${nodeName}: ${hasTechnology ? '✅' : '❌'} has "technology" keyword`);
        
        if (node.keywords?.length > 0) {
          const techKeywords = node.keywords.filter(k => k.toLowerCase().includes('tech'));
          if (techKeywords.length > 0) {
            console.log(`     Tech keywords: ${techKeywords.join(', ')}`);
          }
        }
        
        // Check selected categories
        if (node.selectedCategories?.length > 0) {
          console.log(`     Selected categories: ${node.selectedCategories.length}`);
        }
      } else {
        console.log(`   ${nodeName}: ❌ Node not found`);
      }
    });
  }
  
  // Step 3: Check company_sectors table for technology companies
  console.log('\n🔍 Step 3: Checking company_sectors table');
  try {
    const { supabase } = await import('./src/utils/supabase.js');
    
    // Check for technology sectors
    const { data: techSectors, error: sectorsError } = await supabase
      .from('company_sectors')
      .select('sector_name, company_name, sector_category_id')
      .ilike('sector_name', '%technology%')
      .limit(10);
    
    if (sectorsError) {
      console.log('❌ Error querying company_sectors:', sectorsError);
    } else {
      console.log(`Found ${techSectors?.length || 0} technology companies in database:`);
      techSectors?.forEach(company => {
        console.log(`   ${company.company_name} (${company.sector_name})`);
      });
    }
    
    // Check for other tech-related sectors
    const { data: otherTechSectors } = await supabase
      .from('company_sectors')
      .select('sector_name')
      .or('sector_name.ilike.%software%,sector_name.ilike.%information%,sector_name.ilike.%tech%')
      .limit(20);
    
    if (otherTechSectors?.length > 0) {
      const uniqueSectors = [...new Set(otherTechSectors.map(s => s.sector_name))];
      console.log(`Other tech-related sectors: ${uniqueSectors.join(', ')}`);
    }
    
  } catch (error) {
    console.log('❌ Error accessing database:', error);
  }
  
  // Step 4: Test the activation flow
  console.log('\n🔍 Step 4: Testing activation flow');
  
  // Test company lookup
  try {
    const UniversalCompanyLookupService = (await import('./src/services/universalCompanyLookup.js')).default;
    const lookupService = UniversalCompanyLookupService.getInstance();
    
    console.log('Testing company lookup for "technology"...');
    const companyMapping = await lookupService.findCompany('technology', currentProject.id);
    console.log('Company mapping result:', companyMapping ? '✅ Found' : '❌ Not found');
    
    console.log('Testing sector lookup for "technology"...');
    const sectorCompanies = await lookupService.getCompaniesBySector('technology', currentProject.id);
    console.log('Sector companies result:', sectorCompanies ? `✅ Found ${sectorCompanies.companies.length} companies` : '❌ Not found');
    
  } catch (error) {
    console.log('❌ Error testing lookup services:', error);
  }
  
  // Step 5: Provide recommendations
  console.log('\n💡 RECOMMENDATIONS:');
  
  if (technologyKeywords.length === 0) {
    console.log('1. ❌ Add "technology" keyword to project keywords');
  } else {
    console.log('1. ✅ "technology" keyword exists in project');
  }
  
  const subjectNode = networkState?.nodes?.find(n => n.name === 'Subject');
  if (subjectNode && !subjectNode.keywords?.includes('technology')) {
    console.log('2. ❌ Assign "technology" keyword to Subject node');
  } else {
    console.log('2. ✅ Subject node has technology keyword');
  }
  
  console.log('3. 🔍 Check if technology companies exist in company_sectors table');
  console.log('4. 🔍 Verify node connections and category matching');
}

// Export for manual execution
window.diagnoseTechnologyActivation = diagnoseTechnologyActivation;

console.log('🎯 Run diagnoseTechnologyActivation() to check database state');
