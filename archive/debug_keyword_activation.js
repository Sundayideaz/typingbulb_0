// Debug script to test keyword activation logic
const testKeyword = "Procter & Gamble";

console.log('Testing keyword activation for:', testKeyword);

// Test the splitting logic that was fixed
const NON_COMPANY_WORDS = [
  "earnings", "revenue", "growth", "profit", "sales", "income", "margin", "report", "results", "forecast", "guidance", "dividend", "stock", "price", "share", "valuation"
];

// New splitting logic (should NOT split on &)
const companyCandidates = testKeyword
  .split(/,|\s+and\s+|\/|\s+vs\.?\s+|\s+versus\s+|\s+compare\s+/i)
  .map(s => s.trim())
  .filter(Boolean)
  .filter(candidate => !NON_COMPANY_WORDS.includes(candidate.toLowerCase()));

console.log('Company candidates after splitting:', companyCandidates);

// Test comparison type detection
const comparisonType = /\bvs\.?\b/i.test(testKeyword) ? 'vs' : 
                      /\bversus\b/i.test(testKeyword) ? 'versus' : 
                      /\bcompare\b/i.test(testKeyword) ? 'compare' : 
                      /\band\b/i.test(testKeyword) ? 'and' : 
                      /,/.test(testKeyword) ? 'comma-separated' : 
                      /\//.test(testKeyword) ? 'slash-separated' : 'single-company';

console.log('Detected comparison type:', comparisonType);

// Expected result: 
// - companyCandidates should be ["Procter & Gamble"]
// - comparisonType should be "single-company"
