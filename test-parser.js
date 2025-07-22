import fs from 'fs';
import { parseGICSData } from './src/utils/gicsParser.ts';

// Read the test CSV file
const csvContent = fs.readFileSync('./test-gics.csv', 'utf-8');

console.log('🔍 Testing GICS Parser with sample data...');
console.log('CSV Content:');
console.log(csvContent);
console.log('\n' + '='.repeat(80) + '\n');

// Parse the data
try {
  const result = parseGICSData(csvContent);
  
  console.log('✅ Parser Results:');
  console.log(`📊 Total Categories: ${result.categories.length}`);
  console.log(`🏷️  Total Keywords: ${result.keywords.length}`);
  
  console.log('\n📁 Categories:');
  result.categories.forEach((cat, index) => {
    console.log(`${index + 1}. ${cat.name} (${cat.description}) - Parent: ${cat.parentId ? 'Yes' : 'Root'}`);
  });
  
  console.log('\n🏷️  Keywords:');
  result.keywords.forEach((keyword, index) => {
    const category = result.categories.find(c => c.id === keyword.categoryId);
    console.log(`${index + 1}. "${keyword.text}" -> ${category?.name || 'Unknown Category'}`);
  });
  
} catch (error) {
  console.error('❌ Parser Error:', error);
}
