/**
 * Simple test to debug technology activation in Network View
 * Run this in the browser console when you're in the Network View
 */

async function testTechnologyActivation() {
  console.log('🧪 TESTING TECHNOLOGY ACTIVATION');
  console.log('================================');
  
  // Check if we're in the right context
  console.log('Current project:', window.currentProject?.name);
  console.log('Network state nodes:', window.networkState?.nodes?.length);
  console.log('Current URL:', window.location.href);
  
  if (!window.currentProject || !window.networkState) {
    console.log('❌ Not in Network View - please navigate to Network View first');
    return;
  }
  
  // Test the activation flow step by step
  console.log('\n🔍 Step 1: Testing company lookup for "technology"');
  try {
    const UniversalCompanyLookupService = (await import('./src/services/universalCompanyLookup.ts')).default;
    const lookupService = UniversalCompanyLookupService.getInstance();
    
    const companyResult = await lookupService.findCompany('technology', window.currentProject.id);
    console.log('Company lookup result:', companyResult ? '✅ Found' : '❌ Not found');
    if (companyResult) {
      console.log('  Company:', companyResult.companyName);
      console.log('  Ticker:', companyResult.ticker);
    }
    
    console.log('\n🔍 Step 2: Testing sector lookup for "technology"');
    const sectorResult = await lookupService.getCompaniesBySector('technology', window.currentProject.id);
    console.log('Sector lookup result:', sectorResult ? `✅ Found ${sectorResult.companies.length} companies` : '❌ Not found');
    if (sectorResult && sectorResult.companies.length > 0) {
      console.log('  Sector:', sectorResult.sectorName);
      console.log('  Sample companies:', sectorResult.companies.slice(0, 3).map(c => c.companyName));
    }
    
    console.log('\n🔍 Step 3: Testing direct activation');
    if (window.activateByKeyword) {
      console.log('Calling activateByKeyword("technology")...');
      await window.activateByKeyword('technology');
      
      setTimeout(() => {
        const activatedNodes = window.networkState.nodes.filter(n => n.activated);
        console.log(`📊 Result: ${activatedNodes.length} nodes activated`);
        activatedNodes.forEach(node => {
          console.log(`  - ${node.name} (${node.activationCategoryName || 'no category'})`);
        });
        
        if (activatedNodes.length === 0) {
          console.log('❌ No nodes were activated');
          console.log('💡 This suggests the issue is in the keyword matching logic');
        } else {
          console.log('✅ Nodes were activated successfully!');
        }
      }, 1000);
    } else {
      console.log('❌ activateByKeyword function not available');
    }
    
  } catch (error) {
    console.log('❌ Error in test:', error);
  }
}

// Export for manual execution
window.testTechnologyActivation = testTechnologyActivation;

console.log('🎯 Run testTechnologyActivation() to test technology activation');
