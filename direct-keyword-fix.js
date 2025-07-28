/**
 * Direct approach to fix node keywords using React DevTools
 */

function directKeywordFix() {
  console.log('🔧 DIRECT KEYWORD FIX');
  console.log('====================');
  
  // Try to find React components and their state
  const reactRoot = document.querySelector('#root');
  if (!reactRoot) {
    console.log('❌ React root not found');
    return;
  }
  
  // Try to access React Fiber
  const reactFiber = reactRoot._reactInternalInstance || reactRoot._reactInternals;
  if (!reactFiber) {
    console.log('❌ React fiber not found');
    return;
  }
  
  console.log('✅ React found, searching for network state...');
  
  // Alternative: Check if we can find the network state in localStorage or sessionStorage
  const projectId = localStorage.getItem('currentProjectId');
  const userProfile = JSON.parse(localStorage.getItem('userProfile') || '{}');
  
  console.log('Project ID:', projectId);
  console.log('User ID:', userProfile.id);
  
  if (!projectId || !userProfile.id) {
    console.log('❌ Missing project ID or user ID');
    return;
  }
  
  // Try to directly update the database
  console.log('🎯 Attempting direct database update...');
  
  // This is a simplified approach - we'll add keywords directly to the Subject node
  const keywordsToAdd = [
    'technology', 'tech', 'software', 'hardware', 'IT', 'information technology',
    'health care', 'healthcare', 'medical', 'pharmaceutical', 'biotech',
    'finance', 'financial', 'banking', 'investment',
    'energy', 'oil', 'gas', 'renewable',
    'consumer', 'retail', 'e-commerce'
  ];
  
  console.log('📝 Keywords to add:', keywordsToAdd);
  console.log('💡 Manual approach: Add these keywords to your Subject node in the UI');
  console.log('💡 Or try typing one of these keywords to test if any work already');
  
  // Test if any activation function is available
  const possibleFunctions = ['activateByKeyword', 'performUniversalActivation'];
  possibleFunctions.forEach(funcName => {
    if (window[funcName]) {
      console.log(`✅ Found ${funcName} function`);
      console.log(`🧪 Testing with: window.${funcName}('technology')`);
      window[funcName]('technology');
    }
  });
}

// Export
window.directKeywordFix = directKeywordFix;

console.log('🎯 Run directKeywordFix() to attempt direct fix');
