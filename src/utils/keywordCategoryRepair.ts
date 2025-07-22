import { KeywordCategory, ProjectSettings } from '../types';

/**
 * Ensures that all keywords have valid category IDs by repairing any invalid references
 * @param settings The project settings containing keywords and categories
 * @returns Updated project settings with repaired keyword category references
 */
export const repairKeywordCategories = (settings: ProjectSettings): ProjectSettings => {
  if (!settings.keywords || !settings.keywordCategories) {
    return settings;
  }

  // Get all valid category IDs
  const validCategoryIds = new Set(settings.keywordCategories.map(cat => cat.id));
  
  // Create a default category if none exists
  let defaultCategoryId = settings.keywordCategories[0]?.id;
  
  if (!defaultCategoryId && settings.keywordCategories.length === 0) {
    const defaultCategory: KeywordCategory = {
      id: 'default',
      name: 'General',
      color: '#6366f1', // Indigo color
      description: 'Default category for keywords'
    };
    
    settings.keywordCategories = [defaultCategory];
    defaultCategoryId = defaultCategory.id;
  }
  
  // Repair keywords with invalid category references
  if (settings.keywords) {
    settings.keywords = settings.keywords.map(keyword => {
      if (!validCategoryIds.has(keyword.categoryId)) {
        return {
          ...keyword,
          categoryId: defaultCategoryId
        };
      }
      return keyword;
    });
  }
  
  return settings;
};
