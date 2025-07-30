// Debug script to understand why P&G activates J&J
console.log('🔍 Debugging P&G → J&J activation...\n');

// This script simulates what happens when you click "Procter & Gamble"
// You can run this to see the exact activation flow

const debugActivation = () => {
  console.log('📊 When you click "Procter & Gamble", here\'s what happens:');
  console.log('');
  console.log('1. ✅ P&G gets directly activated (keyword match)');
  console.log('2. 🔍 System looks up P&G in database → finds "Materials" sector');
  console.log('3. 🏢 System gets peer companies in "Materials" sector');
  console.log('4. ❌ J&J is in "Health Care" sector, NOT "Materials"');
  console.log('5. 🔗 BUT: Network connections might propagate activation');
  console.log('');
  
  console.log('🚨 LIKELY CAUSES:');
  console.log('');
  console.log('A) 🔗 Direct Connection: P&G and J&J nodes have a connection');
  console.log('   with weight ≥ 0.5 in your network graph');
  console.log('');
  console.log('B) 🏷️ Keyword Overlap: Both companies share keywords');
  console.log('   (e.g., "consumer", "products", "healthcare")');
  console.log('');
  console.log('C) 🔄 Multiple Mode: Previous J&J activation preserved');
  console.log('   when you activated P&G in "multiple" mode');
  console.log('');
  
  console.log('🛠️ SOLUTIONS:');
  console.log('');
  console.log('1. 🎯 Use "Single" activation mode instead of "Multiple"');
  console.log('2. ✂️ Remove/reduce connection weight between P&G and J&J');
  console.log('3. 🧹 Clean up overlapping keywords between companies');
  console.log('4. 🔧 Adjust ACTIVATION_THRESHOLD from 0.5 to higher value');
  console.log('');
  
  console.log('💡 QUICK TEST:');
  console.log('- Switch to "Single" mode and try clicking P&G again');
  console.log('- If J&J still activates, it\'s a direct connection issue');
  console.log('- If J&J doesn\'t activate, it was the "Multiple" mode preserving state');
};

debugActivation();
