/**
 * Database-driven solution to fix technology activation
 * This script ensures "technology" can properly activate Subject, Sectors, and Company nodes
 */

async function fixTechnologyActivationDB() {
  console.log('🔧 FIXING TECHNOLOGY ACTIVATION (Database-Driven)');
  
  const currentProject = window.currentProject;
  const networkState = window.networkState;
  
  if (!currentProject || !networkState) {
    console.log('❌ No current project or network state found');
    return;
  }
  
  console.log(`📊 Project: ${currentProject.name}`);
  
  let needsProjectUpdate = false;
  const fixes = [];
  
  // Step 1: Ensure "technology" keyword exists in project
  console.log('\n🔧 Step 1: Checking project keywords');
  let projectKeywords = currentProject.settings?.keywords || [];
  let keywordCategories = currentProject.settings?.keywordCategories || [];
  
  // Find or create a technology category
  let technologyCategory = keywordCategories.find(cat => 
    cat.name.toLowerCase().includes('tech') || 
    cat.name.toLowerCase().includes('innovation')
  );
  
  if (!technologyCategory) {
    technologyCategory = {
      id: `tech-category-${Date.now()}`,
      name: 'Technology',
      description: 'Technology and innovation related keywords',
      color: '#3b82f6' // Blue color
    };
    keywordCategories.push(technologyCategory);
    console.log('✅ Created Technology category');
    needsProjectUpdate = true;
    fixes.push('Created Technology category');
  } else {
    console.log(`✅ Found existing category: ${technologyCategory.name}`);
  }
  
  // Ensure technology keywords exist
  const technologyKeywords = [
    'technology', 'tech', 'software', 'innovation', 'digital'
  ];
  
  for (const keyword of technologyKeywords) {
    const existingKeyword = projectKeywords.find(k => k.text.toLowerCase() === keyword.toLowerCase());
    if (!existingKeyword) {
      const newKeyword = {
        id: `keyword-${keyword}-${Date.now()}`,
        text: keyword,
        description: `${keyword.charAt(0).toUpperCase() + keyword.slice(1)} related keyword`,
        categoryId: technologyCategory.id
      };
      projectKeywords.push(newKeyword);
      console.log(`✅ Added keyword: ${keyword}`);
      needsProjectUpdate = true;
      fixes.push(`Added keyword: ${keyword}`);
    }
  }
  
  // Step 2: Assign technology keywords to nodes
  console.log('\n🔧 Step 2: Assigning keywords to nodes');
  const targetNodes = ['Subject', 'Sectors', 'Company'];
  
  for (const nodeName of targetNodes) {
    const node = networkState.nodes.find(n => n.name === nodeName);
    if (!node) {
      console.log(`⚠️ Node "${nodeName}" not found`);
      continue;
    }
    
    let nodeUpdated = false;
    
    // Ensure node has keywords array
    if (!node.keywords) {
      node.keywords = [];
    }
    
    // Add missing technology keywords
    for (const keyword of technologyKeywords) {
      if (!node.keywords.includes(keyword)) {
        node.keywords.push(keyword);
        nodeUpdated = true;
      }
    }
    
    // Ensure node has keywordCategories
    if (!node.keywordCategories) {
      node.keywordCategories = {};
    }
    
    // Add keywords to technology category
    if (!node.keywordCategories[technologyCategory.id]) {
      node.keywordCategories[technologyCategory.id] = [];
    }
    
    for (const keyword of technologyKeywords) {
      if (!node.keywordCategories[technologyCategory.id].includes(keyword)) {
        node.keywordCategories[technologyCategory.id].push(keyword);
        nodeUpdated = true;
      }
    }
    
    // Ensure node has selectedCategories
    if (!node.selectedCategories) {
      node.selectedCategories = [];
    }
    
    // Add technology category to selected categories
    if (!node.selectedCategories.includes(technologyCategory.id)) {
      node.selectedCategories.push(technologyCategory.id);
      nodeUpdated = true;
    }
    
    if (nodeUpdated) {
      console.log(`✅ Updated ${nodeName} node with technology keywords`);
      fixes.push(`Updated ${nodeName} node`);
    } else {
      console.log(`✅ ${nodeName} node already has technology keywords`);
    }
  }
  
  // Step 3: Update project settings if needed
  if (needsProjectUpdate) {
    console.log('\n🔧 Step 3: Updating project settings');
    
    if (!currentProject.settings) {
      currentProject.settings = {};
    }
    
    currentProject.settings.keywords = projectKeywords;
    currentProject.settings.keywordCategories = keywordCategories;
    
    console.log('✅ Project settings updated');
    fixes.push('Updated project settings');
  }
  
  // Step 4: Add technology companies to database (if needed)
  console.log('\n🔧 Step 4: Checking technology companies in database');
  
  try {
    const { supabase } = await import('./src/utils/supabase.js');
    
    // Check if technology companies exist
    const { data: existingTechCompanies } = await supabase
      .from('company_sectors')
      .select('company_name')
      .ilike('sector_name', '%technology%')
      .limit(1);
    
    if (!existingTechCompanies || existingTechCompanies.length === 0) {
      console.log('⚠️ No technology companies found in database');
      console.log('💡 Consider adding technology companies to company_sectors table');
      fixes.push('Need to add technology companies to database');
    } else {
      console.log('✅ Technology companies exist in database');
    }
    
  } catch (error) {
    console.log('⚠️ Could not check database:', error.message);
  }
  
  // Step 5: Test the fix
  console.log('\n🧪 Step 5: Testing the fix');
  
  if (window.activateByKeyword) {
    try {
      console.log('Testing activation with "technology"...');
      await window.activateByKeyword('technology');
      
      setTimeout(() => {
        const activatedNodes = networkState.nodes.filter(n => n.activated);
        console.log(`📊 Activated nodes: ${activatedNodes.length}`);
        
        if (activatedNodes.length > 0) {
          console.log('✅ Technology activation working!');
          activatedNodes.forEach(node => {
            console.log(`   ${node.name} (${node.activationCategoryName || 'no category'})`);
          });
        } else {
          console.log('❌ No nodes activated - may need database companies');
        }
      }, 1000);
      
    } catch (error) {
      console.log('❌ Activation test failed:', error);
    }
  }
  
  // Summary
  console.log('\n📋 SUMMARY OF FIXES:');
  if (fixes.length > 0) {
    fixes.forEach((fix, index) => {
      console.log(`${index + 1}. ${fix}`);
    });
    console.log('\n💾 Remember to save the project to persist these changes!');
  } else {
    console.log('✅ No fixes needed - everything already configured correctly');
  }
  
  return fixes;
}

// Export for manual execution
window.fixTechnologyActivationDB = fixTechnologyActivationDB;

console.log('🎯 Run fixTechnologyActivationDB() to fix technology activation using database-driven approach');
