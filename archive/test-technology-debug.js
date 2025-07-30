/**
 * Focused test for technology activation debugging
 * Run this in browser console after loading the app
 */

async function testTechnologyFlow() {
  console.log('🧪 TESTING TECHNOLOGY ACTIVATION FLOW');
  
  // Get current project
  const currentProject = window.currentProject;
  if (!currentProject) {
    console.log('❌ No current project found');
    return;
  }
  
  console.log(`📊 Testing with project: ${currentProject.name} (${currentProject.id})`);
  
  try {
    // Test 1: Check if UniversalCompanyLookupService can find technology companies
    console.log('\n🔍 Test 1: Company lookup for "technology"');
    const UniversalCompanyLookupService = (await import('./src/services/universalCompanyLookup.js')).default;
    const lookupService = UniversalCompanyLookupService.getInstance();
    
    const companyMapping = await lookupService.findCompany('technology', currentProject.id);
    console.log('Company mapping result:', companyMapping);
    
    // Test 2: Check sector lookup
    console.log('\n🔍 Test 2: Sector lookup for "technology"');
    const sectorCompanies = await lookupService.getCompaniesBySector('technology', currentProject.id);
    console.log('Sector companies result:', sectorCompanies);
    
    // Test 3: Check available sectors
    console.log('\n🔍 Test 3: All available sectors');
    const allSectors = await lookupService.getAllSectors(currentProject.id);
    console.log('All sectors:', allSectors);
    console.log('Technology-related sectors:', allSectors.filter(s => 
      s.toLowerCase().includes('tech') || 
      s.toLowerCase().includes('software') ||
      s.toLowerCase().includes('information')
    ));
    
  } catch (error) {
    console.log('❌ Error in company/sector lookup:', error);
  }
  
  // Test 4: Check network state for technology keywords
  console.log('\n🔍 Test 4: Network state analysis');
  const networkState = window.networkState;
  if (networkState && networkState.nodes) {
    networkState.nodes.forEach(node => {
      const hasTech = node.keywords && node.keywords.some(k => 
        k.toLowerCase().includes('tech') || 
        k.toLowerCase().includes('software') ||
        k.toLowerCase().includes('innovation')
      );
      
      if (hasTech) {
        console.log(`✅ Node "${node.name}" has technology-related keywords:`, 
          node.keywords.filter(k => 
            k.toLowerCase().includes('tech') || 
            k.toLowerCase().includes('software') ||
            k.toLowerCase().includes('innovation')
          )
        );
      }
    });
  }
  
  // Test 5: Check project keywords
  console.log('\n🔍 Test 5: Project keyword analysis');
  if (currentProject.settings && currentProject.settings.keywords) {
    const techKeywords = currentProject.settings.keywords.filter(k => 
      k.text.toLowerCase().includes('tech') || 
      k.text.toLowerCase().includes('software') ||
      k.text.toLowerCase().includes('innovation')
    );
    
    console.log(`Found ${techKeywords.length} technology-related keywords in project:`, techKeywords);
  }
  
  // Test 6: Manual activation test
  console.log('\n🔍 Test 6: Manual activation test');
  if (window.activateByKeyword) {
    try {
      console.log('Before activation - checking network state...');
      const beforeActivation = networkState ? networkState.nodes.filter(n => n.activated).length : 0;
      console.log(`Activated nodes before: ${beforeActivation}`);
      
      await window.activateByKeyword('technology');
      
      // Check after activation
      setTimeout(() => {
        const afterActivation = networkState ? networkState.nodes.filter(n => n.activated).length : 0;
        console.log(`Activated nodes after: ${afterActivation}`);
        
        if (afterActivation > beforeActivation) {
          console.log('✅ Activation successful!');
          const activatedNodes = networkState.nodes.filter(n => n.activated);
          console.log('Activated nodes:', activatedNodes.map(n => `${n.name} (${n.activationCategoryName || 'no category'})`));
        } else {
          console.log('❌ No nodes were activated');
        }
      }, 1000);
      
    } catch (error) {
      console.log('❌ Manual activation failed:', error);
    }
  }
}

// Make it available globally
window.testTechnologyFlow = testTechnologyFlow;

console.log('🎯 Run testTechnologyFlow() to debug technology activation');
