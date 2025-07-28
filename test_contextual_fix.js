// Quick test to verify the contextual extraction fix
const { extractContextualInfoEnhanced } = require('./src/utils/enhancedContextualExtraction.ts');

// Mock activated nodes that would come from the database
const mockActivatedNodes = [
  {
    id: '14fdd9d9-939e-417a-b55e-cc0723a5fce0',
    name: 'Company_f4a487ec',
    nodeType: 'company',
    metadata: {
      contextual_type: 'company',
      can_represent_companies: true
    },
    activated: true,
    activationStrength: 0.3,
    keywords: ['Netflix', 'Apple', 'AAPL', 'NFLX'],
    // Old-style fallback
    activationCategoryName: 'Netflix'
  }
];

console.log('Testing enhanced contextual extraction...');
console.log('Input nodes:', JSON.stringify(mockActivatedNodes, null, 2));

const result = extractContextualInfoEnhanced(mockActivatedNodes);
console.log('Extraction result:', JSON.stringify(result, null, 2));

console.log('\n✅ Test complete! Check if contextual info is extracted correctly.');
