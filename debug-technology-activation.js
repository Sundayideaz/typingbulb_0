/**
 * Debug script to test why "technology" isn't activating nodes
 * Run this in the browser console when the app is loaded
 */

console.log('🔍 DEBUGGING TECHNOLOGY ACTIVATION');

// Function to analyze current network state
function debugTechnologyActivation() {
  // Get the current project and network state
  const currentProject = window.currentProject || {};
  const networkState = window.networkState || {};
  
  console.log('📊 Current Project:', currentProject.name || 'Unknown');
  console.log('📊 Network State:', networkState);
  
  if (!networkState.nodes) {
    console.log('❌ No nodes found in network state');
    return;
  }
  
  console.log(`📊 Total nodes: ${networkState.nodes.length}`);
  
  // Check each node for "technology" keyword
  networkState.nodes.forEach(node => {
    console.log(`\n🔍 Node: ${node.name}`);
    console.log(`   Keywords: ${node.keywords ? node.keywords.length : 0}`);
    console.log(`   Selected Categories: ${node.selectedCategories ? node.selectedCategories.length : 0}`);
    
    // Check if "technology" is in regular keywords
    if (node.keywords && node.keywords.includes('technology')) {
      console.log(`   ✅ "technology" found in regular keywords`);
    }
    
    // Check if "technology" is in any category
    if (node.keywordCategories) {
      Object.entries(node.keywordCategories).forEach(([categoryId, keywords]) => {
        if (keywords.includes('technology')) {
          console.log(`   ✅ "technology" found in category: ${categoryId}`);
        }
      });
    }
    
    // Show sample keywords
    if (node.keywords && node.keywords.length > 0) {
      console.log(`   Sample keywords: ${node.keywords.slice(0, 5).join(', ')}`);
    }
  });
  
  // Check connections
  if (networkState.connections) {
    console.log(`\n🔗 Total connections: ${networkState.connections.length}`);
    networkState.connections.forEach(conn => {
      console.log(`   ${conn.fromNodeId} → ${conn.toNodeId} (activatesOnCategories: ${conn.activatesOnCategories ? conn.activatesOnCategories.join(', ') : 'none'})`);
    });
  }
  
  // Check keyword categories in project settings
  if (currentProject.settings && currentProject.settings.keywordCategories) {
    console.log(`\n📋 Keyword Categories: ${currentProject.settings.keywordCategories.length}`);
    currentProject.settings.keywordCategories.forEach(cat => {
      console.log(`   ${cat.name} (${cat.id})`);
    });
  }
  
  // Check keywords in project settings
  if (currentProject.settings && currentProject.settings.keywords) {
    console.log(`\n🔤 Project Keywords: ${currentProject.settings.keywords.length}`);
    const techKeywords = currentProject.settings.keywords.filter(k => 
      k.text.toLowerCase().includes('tech') || 
      k.text.toLowerCase().includes('software') ||
      k.text.toLowerCase().includes('innovation')
    );
    console.log(`   Technology-related keywords: ${techKeywords.length}`);
    techKeywords.forEach(k => {
      console.log(`     ${k.text} (category: ${k.categoryId})`);
    });
  }
}

// Test the activation function
async function testTechnologyActivation() {
  console.log('\n🧪 TESTING TECHNOLOGY ACTIVATION');
  
  // Try to find the activation function
  if (window.activateByKeyword) {
    console.log('✅ Found activateByKeyword function');
    try {
      await window.activateByKeyword('technology');
      console.log('✅ Technology activation completed');
    } catch (error) {
      console.log('❌ Technology activation failed:', error);
    }
  } else {
    console.log('❌ activateByKeyword function not found on window');
  }
}

// Run the debug functions
debugTechnologyActivation();

// Export for manual testing
window.debugTechnologyActivation = debugTechnologyActivation;
window.testTechnologyActivation = testTechnologyActivation;

console.log('🎯 Debug functions available:');
console.log('   - debugTechnologyActivation()');
console.log('   - testTechnologyActivation()');
