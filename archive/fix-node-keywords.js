/**
 * Simple fix to add missing keywords to nodes
 * This will add "technology" and "health care" keywords to the key nodes
 */

function fixNodeKeywords() {
  console.log('🔧 FIXING NODE KEYWORDS');
  console.log('======================');
  
  if (!window.networkState || !window.currentProject) {
    console.log('❌ Not in Network View - please navigate to Network View first');
    return;
  }
  
  const keywordsToAdd = ['technology', 'health care', 'healthcare', 'tech', 'software'];
  const targetNodes = ['Subject', 'Sectors', 'Company'];
  
  let updated = false;
  
  targetNodes.forEach(nodeName => {
    const node = window.networkState.nodes.find(n => n.name === nodeName);
    if (node) {
      console.log(`\n📝 Updating ${nodeName} node...`);
      
      // Initialize keywords array if it doesn't exist
      if (!node.keywords) {
        node.keywords = [];
      }
      
      let nodeUpdated = false;
      keywordsToAdd.forEach(keyword => {
        if (!node.keywords.includes(keyword)) {
          node.keywords.push(keyword);
          console.log(`  ✅ Added "${keyword}" to ${nodeName}`);
          nodeUpdated = true;
        } else {
          console.log(`  ✓ "${keyword}" already in ${nodeName}`);
        }
      });
      
      if (nodeUpdated) {
        updated = true;
      }
    } else {
      console.log(`❌ ${nodeName} node not found`);
    }
  });
  
  if (updated) {
    console.log('\n💾 Saving changes...');
    // Trigger a save by updating the network state
    if (window.updateNetworkState) {
      window.updateNetworkState(window.networkState, 'keyword-update');
      console.log('✅ Changes saved!');
    }
  }
  
  console.log('\n🧪 Testing activation...');
  setTimeout(() => {
    if (window.activateByKeyword) {
      window.activateByKeyword('technology');
    }
  }, 1000);
}

// Export for execution
window.fixNodeKeywords = fixNodeKeywords;

console.log('🎯 Run fixNodeKeywords() to add missing keywords to nodes');
