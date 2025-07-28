/**
 * Script to check and fix technology keyword assignments to nodes
 * This ensures "technology" can activate Subject, Sectors, and Company nodes
 */

async function checkAndFixTechnologyKeywords() {
  console.log('🔍 CHECKING TECHNOLOGY KEYWORD ASSIGNMENTS');
  
  // Get current project and network state
  const currentProject = window.currentProject;
  const networkState = window.networkState;
  
  if (!currentProject || !networkState) {
    console.log('❌ No current project or network state found');
    return;
  }
  
  console.log(`📊 Project: ${currentProject.name}`);
  console.log(`📊 Nodes: ${networkState.nodes?.length || 0}`);
  
  // Technology-related keywords to check/add
  const technologyKeywords = [
    'technology', 'tech', 'software', 'innovation', 'digital', 
    'artificial intelligence', 'AI', 'machine learning', 'cloud computing',
    'cybersecurity', 'blockchain', 'IoT', 'mobile', 'app', 'platform'
  ];
  
  // Nodes that should have technology keywords
  const targetNodes = ['Subject', 'Sectors', 'Company'];
  
  let needsUpdate = false;
  const updates = [];
  
  // Check each target node
  for (const nodeName of targetNodes) {
    const node = networkState.nodes.find(n => n.name === nodeName);
    if (!node) {
      console.log(`⚠️ Node "${nodeName}" not found`);
      continue;
    }
    
    console.log(`\n🔍 Checking node: ${nodeName}`);
    console.log(`   Current keywords: ${node.keywords?.length || 0}`);
    
    // Check which technology keywords are missing
    const missingKeywords = technologyKeywords.filter(keyword => 
      !node.keywords?.includes(keyword)
    );
    
    if (missingKeywords.length > 0) {
      console.log(`   Missing keywords: ${missingKeywords.join(', ')}`);
      needsUpdate = true;
      
      // Add missing keywords
      const updatedKeywords = [...(node.keywords || []), ...missingKeywords];
      updates.push({
        nodeId: node.id,
        nodeName: node.name,
        originalKeywords: node.keywords?.length || 0,
        newKeywords: updatedKeywords,
        addedCount: missingKeywords.length
      });
      
      // Update the node in place for immediate testing
      node.keywords = updatedKeywords;
    } else {
      console.log(`   ✅ All technology keywords present`);
    }
  }
  
  // Show summary
  if (needsUpdate) {
    console.log('\n📋 UPDATES NEEDED:');
    updates.forEach(update => {
      console.log(`   ${update.nodeName}: +${update.addedCount} keywords (${update.originalKeywords} → ${update.newKeywords.length})`);
    });
    
    console.log('\n🔧 Updates have been applied to current session.');
    console.log('💾 To persist these changes, save the project.');
    
    // Test activation after updates
    console.log('\n🧪 Testing activation after keyword updates...');
    setTimeout(async () => {
      if (window.activateByKeyword) {
        try {
          await window.activateByKeyword('technology');
          console.log('✅ Technology activation test completed');
          
          // Check results
          const activatedNodes = networkState.nodes.filter(n => n.activated);
          console.log(`📊 Activated nodes: ${activatedNodes.length}`);
          activatedNodes.forEach(node => {
            console.log(`   ✅ ${node.name} (${node.activationCategoryName || 'no category'})`);
          });
        } catch (error) {
          console.log('❌ Technology activation test failed:', error);
        }
      }
    }, 500);
    
  } else {
    console.log('\n✅ All nodes already have technology keywords');
    
    // Still test activation
    console.log('\n🧪 Testing current activation...');
    if (window.activateByKeyword) {
      try {
        await window.activateByKeyword('technology');
        console.log('✅ Technology activation test completed');
      } catch (error) {
        console.log('❌ Technology activation test failed:', error);
      }
    }
  }
  
  return updates;
}

// Check keyword categories
async function checkTechnologyCategories() {
  console.log('\n🔍 CHECKING TECHNOLOGY KEYWORD CATEGORIES');
  
  const currentProject = window.currentProject;
  if (!currentProject?.settings) {
    console.log('❌ No project settings found');
    return;
  }
  
  // Check if there's a technology category
  const categories = currentProject.settings.keywordCategories || [];
  const techCategory = categories.find(cat => 
    cat.name.toLowerCase().includes('tech') || 
    cat.name.toLowerCase().includes('innovation')
  );
  
  if (techCategory) {
    console.log(`✅ Found technology category: ${techCategory.name} (${techCategory.id})`);
  } else {
    console.log('⚠️ No technology category found');
    console.log('💡 Consider creating a "Technology" category for better organization');
  }
  
  // Check technology keywords in project
  const keywords = currentProject.settings.keywords || [];
  const techKeywords = keywords.filter(k => 
    k.text.toLowerCase().includes('tech') || 
    k.text.toLowerCase().includes('software') ||
    k.text.toLowerCase().includes('innovation') ||
    k.text.toLowerCase().includes('digital')
  );
  
  console.log(`📊 Found ${techKeywords.length} technology-related keywords in project`);
  techKeywords.forEach(k => {
    console.log(`   ${k.text} (category: ${k.categoryId})`);
  });
}

// Export functions
window.checkAndFixTechnologyKeywords = checkAndFixTechnologyKeywords;
window.checkTechnologyCategories = checkTechnologyCategories;

console.log('🎯 Available functions:');
console.log('   - checkAndFixTechnologyKeywords()');
console.log('   - checkTechnologyCategories()');
