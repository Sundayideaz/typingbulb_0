import { KeywordCategory, Keyword } from './types';

export function validateCategoryName(name: string, existingCategories: KeywordCategory[]): string | null {
  if (!name.trim()) {
    return 'Category name is required';
  }
  
  // Check for duplicate names instead of IDs
  if (existingCategories.some(cat => cat.name.toLowerCase() === name.trim().toLowerCase())) {
    return `Category "${name}" already exists`;
  }
  
  return null;
}

export function validateKeywordText(text: string, existingKeywords: Keyword[]): string | null {
  if (!text.trim()) {
    return 'Keyword text is required';
  }
  
  if (existingKeywords.some(k => k.text.toLowerCase() === text.toLowerCase())) {
    return `Keyword "${text}" already exists`;
  }
  
  return null;
}

export function validateCategorySelection(categoryId: string, categories: KeywordCategory[]): string | null {
  if (!categoryId) {
    return 'Please select a category';
  }
  
  if (!categories.some(cat => cat.id === categoryId)) {
    return 'Selected category does not exist';
  }
  
  return null;
}

export function generateCategoryId(name: string): string {
  return name.toLowerCase().replace(/\s+/g, '-');
}

export function getRandomColor(predefinedColors: string[]): string {
  return predefinedColors[Math.floor(Math.random() * predefinedColors.length)];
}

export function parseMultipleKeywords(input: string): string[] {
  return input
    .split(',')
    .map(k => k.trim())
    .filter(k => k.length > 0);
}

export function findDuplicateKeywords(newKeywords: string[], existingKeywords: Keyword[]): string[] {
  const existingTexts = new Set(existingKeywords.map(k => k.text.toLowerCase()));
  return newKeywords.filter(keyword => existingTexts.has(keyword.toLowerCase()));
}

export function canDeleteCategory(categoryId: string, keywords: Keyword[]): { canDelete: boolean; reason?: string } {
  console.log('🔍 DEBUG: Checking if category can be deleted:', categoryId);
  console.log('🔍 DEBUG: Total keywords:', keywords.length);
  
  const keywordsInCategory = keywords.filter(k => k.categoryId === categoryId);
  console.log('🔍 DEBUG: Keywords in this category:', keywordsInCategory.length);
  console.log('🔍 DEBUG: Keywords in category:', keywordsInCategory);
  
  // ALWAYS allow deletion regardless of keywords
  if (keywordsInCategory.length > 0) {
    console.log('⚠️ WARNING: Deleting category with keywords will orphan them');
    console.log('⚠️ WARNING: Proceeding with deletion anyway');
    // Force canDelete to be true
    return { 
      canDelete: true,
      reason: `Deleting this category will orphan ${keywordsInCategory.length} keywords. They will still exist but won't be associated with any category.`
    };
  }
  
  console.log('✅ Category can be safely deleted (no keywords)');
  return { canDelete: true };
}

export function getFirstAvailableCategory(categories: KeywordCategory[]): string | null {
  return categories.length > 0 ? categories[0].id : null;
}
