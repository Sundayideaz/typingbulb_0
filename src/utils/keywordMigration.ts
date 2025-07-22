import { KeywordCategory, Keyword, Node } from '../types';

// Predefined categories with intelligent classification rules
const DEFAULT_CATEGORIES: Omit<KeywordCategory, 'id'>[] = [
  {
    name: 'Universal Keywords',
    description: 'General keywords that apply across multiple contexts',
    color: '#6B7280' // Gray - neutral color for universal items
  },
  {
    name: 'Subject',
    description: 'Main topics, entities, and subjects',
    color: '#3B82F6' // Blue
  },
  {
    name: 'Attribute',
    description: 'Properties, characteristics, and qualities',
    color: '#10B981' // Green
  },
  {
    name: 'Modifier',
    description: 'Descriptors, actions, and modifying terms',
    color: '#8B5CF6' // Purple
  }
];

// Intelligent keyword categorization rules
const CATEGORIZATION_RULES = {
  subject: [
    // Technology & Business
    'apple', 'cloud', 'data', 'system', 'network', 'server', 'database', 'api',
    'software', 'hardware', 'platform', 'service', 'application', 'website',
    'company', 'business', 'organization', 'team', 'project', 'product',
    
    // Industries & Domains
    'healthcare', 'finance', 'education', 'retail', 'manufacturing', 'logistics',
    'media', 'entertainment', 'sports', 'travel', 'food', 'fashion',
    
    // Objects & Entities
    'user', 'customer', 'client', 'employee', 'manager', 'developer',
    'document', 'file', 'report', 'contract', 'invoice', 'order',
    
    // Common nouns that are typically subjects
    'house', 'car', 'phone', 'computer', 'book', 'table', 'chair'
  ],
  
  attribute: [
    // Technical attributes
    'secure', 'fast', 'slow', 'reliable', 'scalable', 'efficient', 'robust',
    'flexible', 'compatible', 'integrated', 'automated', 'manual', 'digital',
    'analog', 'wireless', 'wired', 'online', 'offline', 'real-time',
    
    // Quality attributes
    'high', 'low', 'good', 'bad', 'excellent', 'poor', 'average', 'premium',
    'standard', 'basic', 'advanced', 'professional', 'enterprise', 'personal',
    
    // Size & quantity
    'large', 'small', 'medium', 'huge', 'tiny', 'massive', 'minimal',
    'maximum', 'minimum', 'optimal', 'sufficient', 'insufficient',
    
    // Status attributes
    'active', 'inactive', 'enabled', 'disabled', 'available', 'unavailable',
    'public', 'private', 'open', 'closed', 'locked', 'unlocked'
  ],
  
  modifier: [
    // Actions & verbs
    'create', 'update', 'delete', 'modify', 'edit', 'save', 'load', 'process',
    'analyze', 'generate', 'transform', 'convert', 'migrate', 'backup',
    'restore', 'deploy', 'install', 'configure', 'optimize', 'monitor',
    
    // Temporal modifiers
    'daily', 'weekly', 'monthly', 'yearly', 'hourly', 'regular', 'frequent',
    'occasional', 'rare', 'continuous', 'periodic', 'scheduled', 'immediate',
    
    // Manner & method
    'automatically', 'manually', 'quickly', 'slowly', 'carefully', 'precisely',
    'roughly', 'approximately', 'exactly', 'partially', 'completely', 'fully',
    
    // Degree modifiers
    'very', 'extremely', 'highly', 'moderately', 'slightly', 'barely',
    'significantly', 'substantially', 'considerably', 'remarkably'
  ]
};

/**
 * Intelligently categorize a keyword based on its content and context
 */
function categorizeKeyword(keyword: string): 'subject' | 'attribute' | 'modifier' {
  const lowerKeyword = keyword.toLowerCase().trim();
  
  // Check direct matches first
  if (CATEGORIZATION_RULES.subject.includes(lowerKeyword)) {
    return 'subject';
  }
  if (CATEGORIZATION_RULES.attribute.includes(lowerKeyword)) {
    return 'attribute';
  }
  if (CATEGORIZATION_RULES.modifier.includes(lowerKeyword)) {
    return 'modifier';
  }
  
  // Pattern-based categorization
  
  // Attributes often end with certain suffixes
  if (lowerKeyword.endsWith('able') || lowerKeyword.endsWith('ible') || 
      lowerKeyword.endsWith('ful') || lowerKeyword.endsWith('less') ||
      lowerKeyword.endsWith('ous') || lowerKeyword.endsWith('ive') ||
      lowerKeyword.endsWith('ed') || lowerKeyword.endsWith('al')) {
    return 'attribute';
  }
  
  // Modifiers often end with -ly or -ing
  if (lowerKeyword.endsWith('ly') || lowerKeyword.endsWith('ing')) {
    return 'modifier';
  }
  
  // Check for common prefixes
  if (lowerKeyword.startsWith('pre-') || lowerKeyword.startsWith('post-') ||
      lowerKeyword.startsWith('re-') || lowerKeyword.startsWith('un-') ||
      lowerKeyword.startsWith('non-') || lowerKeyword.startsWith('anti-')) {
    return 'modifier';
  }
  
  // Default to subject for nouns and unknown terms
  return 'subject';
}

/**
 * Extract all unique keywords from network nodes
 */
function extractKeywordsFromNodes(nodes: Node[]): string[] {
  const keywordSet = new Set<string>();
  
  nodes.forEach(node => {
    if (node.keywords && Array.isArray(node.keywords)) {
      node.keywords.forEach(keyword => {
        if (keyword && keyword.trim()) {
          keywordSet.add(keyword.trim());
        }
      });
    }
  });
  
  return Array.from(keywordSet).sort();
}

/**
 * Create keyword categories with generated IDs
 */
function createCategories(): KeywordCategory[] {
  return DEFAULT_CATEGORIES.map(category => ({
    ...category,
    id: crypto.randomUUID()
  }));
}

/**
 * Create keywords from extracted node keywords and categorize them
 */
function createKeywords(extractedKeywords: string[], categories: KeywordCategory[]): Keyword[] {
  // Find the Uncategorized category - all new keywords go here by default
  const uncategorizedCategory = categories.find(c => c.name === 'Uncategorized');
  const defaultCategoryId = uncategorizedCategory?.id || categories[0]?.id || '';
  
  return extractedKeywords.map(keywordText => {
    return {
      id: crypto.randomUUID(),
      text: keywordText,
      categoryId: defaultCategoryId, // All keywords start as uncategorized
      usageCount: 0,
      createdAt: new Date(),
      lastUsed: new Date()
    };
  });
}

/**
 * Main migration function that sets up the complete keyword system
 * Now accepts existing categories to preserve user customizations
 */
export function migrateKeywordSystem(
  nodes: Node[], 
  existingCategories: KeywordCategory[] = []
): {
  categories: KeywordCategory[];
  keywords: Keyword[];
  summary: {
    categoriesCreated: number;
    keywordsExtracted: number;
    keywordsByCategory: Record<string, number>;
  };
} {
  console.log('🚀 Starting keyword system migration...');
  console.log('💾 MIGRATION: Existing categories:', existingCategories.map(c => c.name));
  
  // Phase 1: Use existing categories or create defaults if none exist
  const categories = existingCategories.length > 0 
    ? existingCategories 
    : createCategories();
    
  if (existingCategories.length > 0) {
    console.log(`🔄 MIGRATION: Using existing ${categories.length} categories:`, categories.map(c => c.name));
  } else {
    console.log(`✅ MIGRATION: Created ${categories.length} default categories:`, categories.map(c => c.name));
  }
  
  // Phase 2: Extract keywords from nodes
  const extractedKeywords = extractKeywordsFromNodes(nodes);
  console.log(`🔍 Extracted ${extractedKeywords.length} unique keywords from nodes:`, extractedKeywords);
  
  // Phase 3: Create and categorize keywords
  const keywords = createKeywords(extractedKeywords, categories);
  console.log(`🏷️ Categorized ${keywords.length} keywords`);
  
  // Generate summary statistics
  const keywordsByCategory = keywords.reduce((acc, keyword) => {
    const category = categories.find(c => c.id === keyword.categoryId);
    const categoryName = category?.name || 'Unknown';
    acc[categoryName] = (acc[categoryName] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const summary = {
    categoriesCreated: categories.length,
    keywordsExtracted: extractedKeywords.length,
    keywordsByCategory
  };
  
  console.log('📊 Migration Summary:', summary);
  
  return {
    categories,
    keywords,
    summary
  };
}

/**
 * Utility function to check if migration is needed
 */
export function needsKeywordMigration(
  existingCategories: KeywordCategory[],
  existingKeywords: Keyword[],
  nodes: Node[]
): boolean {
  // Check if we have categories and keywords defined
  const hasCategories = existingCategories.length > 0;
  const hasKeywords = existingKeywords.length > 0;
  
  // Check if nodes have keywords that aren't in the global keyword list
  const nodeKeywords = extractKeywordsFromNodes(nodes);
  const globalKeywordTexts = existingKeywords.map(k => k.text);
  const unmanagedKeywords = nodeKeywords.filter(nk => !globalKeywordTexts.includes(nk));
  
  return !hasCategories || !hasKeywords || unmanagedKeywords.length > 0;
}

// Export the categorizeKeyword function for use in repairs
export { categorizeKeyword };
