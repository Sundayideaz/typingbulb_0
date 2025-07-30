// Core types for the new keyword management system

export interface KeywordCategory {
  id: string;
  name: string;
  description?: string;
  color: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Keyword {
  id: string;
  text: string;
  categoryId: string;
  description?: string;
  usageCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface KeywordStore {
  categories: Map<string, KeywordCategory>;
  keywords: Map<string, Keyword>;
  nodeAssignments: Map<string, Set<string>>; // nodeId -> keywordIds
  lastUpdated: number;
  projectId?: string;
}

export interface KeywordUsageStats {
  totalKeywords: number;
  totalCategories: number;
  keywordsByCategory: Record<string, number>;
  mostUsedKeywords: Array<{ keyword: Keyword; count: number }>;
  unusedKeywords: Keyword[];
}

export interface KeywordSearchResult {
  keyword: Keyword;
  category: KeywordCategory;
  relevanceScore: number;
}

// Events
export type KeywordStoreEvent = 
  | { type: 'STORE_LOADED'; payload: KeywordStore }
  | { type: 'CATEGORY_CREATED'; payload: KeywordCategory }
  | { type: 'CATEGORY_UPDATED'; payload: { id: string; updates: Partial<KeywordCategory> } }
  | { type: 'CATEGORY_DELETED'; payload: string }
  | { type: 'KEYWORD_CREATED'; payload: Keyword }
  | { type: 'KEYWORD_UPDATED'; payload: { id: string; updates: Partial<Keyword> } }
  | { type: 'KEYWORD_DELETED'; payload: string }
  | { type: 'KEYWORD_ASSIGNED'; payload: { nodeId: string; keywordId: string } }
  | { type: 'KEYWORD_UNASSIGNED'; payload: { nodeId: string; keywordId: string } }
  | { type: 'STORE_SAVED'; payload: { projectId: string; timestamp: number } }
  | { type: 'ERROR'; payload: { message: string; error?: Error } };

// Service interfaces
export interface KeywordServiceInterface {
  // Core operations
  loadProject(projectId: string): Promise<void>;
  saveProject(projectId: string): Promise<void>;
  
  // Category operations
  createCategory(category: Omit<KeywordCategory, 'id' | 'createdAt' | 'updatedAt'>): string;
  updateCategory(id: string, updates: Partial<Omit<KeywordCategory, 'id' | 'createdAt'>>): void;
  deleteCategory(id: string): void;
  getCategory(id: string): KeywordCategory | undefined;
  getAllCategories(): KeywordCategory[];
  
  // Keyword operations
  createKeyword(keyword: Omit<Keyword, 'id' | 'createdAt' | 'updatedAt' | 'usageCount'>): string;
  updateKeyword(id: string, updates: Partial<Omit<Keyword, 'id' | 'createdAt'>>): void;
  deleteKeyword(id: string): void;
  getKeyword(id: string): Keyword | undefined;
  getAllKeywords(): Keyword[];
  
  // Node assignment operations
  assignKeywordToNode(nodeId: string, keywordId: string): void;
  unassignKeywordFromNode(nodeId: string, keywordId: string): void;
  getNodeKeywords(nodeId: string): Keyword[];
  getKeywordNodes(keywordId: string): string[];
  
  // Query operations
  getKeywordsByCategory(categoryId: string): Keyword[];
  searchKeywords(query: string): KeywordSearchResult[];
  getUsageStats(): KeywordUsageStats;
  
  // Event system
  subscribe(callback: (event: KeywordStoreEvent) => void): () => void;
  getStore(): KeywordStore;
}

// Migration types
export interface LegacyKeywordData {
  keywordCategories?: Array<{
    id: string;
    name: string;
    description?: string;
    color: string;
  }>;
  keywords?: Array<{
    id: string;
    text: string;
    categoryId: string;
    description?: string;
    usageCount: number;
  }>;
  nodeKeywords?: Record<string, string[]>; // nodeId -> keyword texts
}

export interface MigrationResult {
  success: boolean;
  categoriesCreated: number;
  keywordsMigrated: number;
  nodeAssignments: number;
  errors: string[];
}
