export interface KeywordCategory {
  id: string;
  name: string;
  color: string;
  description?: string;
}

export interface Keyword {
  id: string;
  text: string;
  categoryId: string;
  description?: string;
  usageCount: number;
}

export interface KeywordMigrationSummary {
  categoriesCreated: number;
  keywordsExtracted: number;
  keywordsByCategory: Record<string, number>;
}

export interface KeywordMigrationResult {
  categories: KeywordCategory[];
  keywords: Keyword[];
  summary: KeywordMigrationSummary;
}

export type ImportStatus = 'idle' | 'loading' | 'success' | 'error' | 'warning';
export type MigrationStatus = 'idle' | 'running' | 'success' | 'error';

export interface KeywordFormData {
  text: string;
  description: string;
  categoryId: string;
}

export interface CategoryFormData {
  name: string;
  description: string;
  color: string;
}
