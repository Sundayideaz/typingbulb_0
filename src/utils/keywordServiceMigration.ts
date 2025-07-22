import { KeywordService } from '../services/KeywordService';
import { KeywordCategory, Keyword } from '../services/types';

/**
 * Migration utility to help transition from the old keyword system to the new KeywordService
 */
export class KeywordServiceMigration {
  private keywordService: KeywordService;

  constructor() {
    this.keywordService = KeywordService.getInstance();
  }

  /**
   * Migrate existing project data to the new keyword service
   */
  async migrateProject(projectId: string): Promise<{
    success: boolean;
    categoriesCreated: number;
    keywordsMigrated: number;
    nodeAssignments: number;
    errors: string[];
  }> {
    const result = {
      success: true,
      categoriesCreated: 0,
      keywordsMigrated: 0,
      nodeAssignments: 0,
      errors: [] as string[]
    };

    try {
      console.log(`Starting migration for project ${projectId}...`);
      
      // Load the project using the new service
      await this.keywordService.loadProject(projectId);
      
      // Get the current store state
      const store = this.keywordService.getStore();
      
      result.categoriesCreated = store.categories.size;
      result.keywordsMigrated = store.keywords.size;
      result.nodeAssignments = store.nodeAssignments.size;
      
      console.log('Migration completed successfully:', result);
      
    } catch (error) {
      result.success = false;
      result.errors.push((error as Error).message);
      console.error('Migration failed:', error);
    }

    return result;
  }

  /**
   * Repair orphaned keywords by moving them to Universal Keywords category
   */
  async repairOrphanedKeywords(projectId: string): Promise<{
    success: boolean;
    repairedCount: number;
    errors: string[];
  }> {
    const result = {
      success: true,
      repairedCount: 0,
      errors: [] as string[]
    };

    try {
      // Load the project
      await this.keywordService.loadProject(projectId);
      
      const store = this.keywordService.getStore();
      const categories = Array.from(store.categories.values());
      const keywords = Array.from(store.keywords.values());
      
      // Find Universal Keywords category
      const universalCategory = categories.find(cat => cat.name === 'Universal Keywords');
      if (!universalCategory) {
        throw new Error('Universal Keywords category not found');
      }
      
      // Find orphaned keywords
      const orphanedKeywords = keywords.filter(keyword => 
        !categories.some(cat => cat.id === keyword.categoryId)
      );
      
      console.log(`Found ${orphanedKeywords.length} orphaned keywords`);
      
      // Repair each orphaned keyword
      for (const keyword of orphanedKeywords) {
        try {
          this.keywordService.updateKeyword(keyword.id, {
            categoryId: universalCategory.id
          });
          result.repairedCount++;
        } catch (error) {
          result.errors.push(`Failed to repair keyword "${keyword.text}": ${(error as Error).message}`);
        }
      }
      
      // Save the changes
      if (result.repairedCount > 0) {
        await this.keywordService.saveProject(projectId);
        console.log(`Successfully repaired ${result.repairedCount} orphaned keywords`);
      }
      
    } catch (error) {
      result.success = false;
      result.errors.push((error as Error).message);
      console.error('Repair failed:', error);
    }

    return result;
  }

  /**
   * Get migration status for a project
   */
  async getMigrationStatus(projectId: string): Promise<{
    isLoaded: boolean;
    categoriesCount: number;
    keywordsCount: number;
    nodeAssignmentsCount: number;
    orphanedKeywordsCount: number;
    hasUniversalCategory: boolean;
  }> {
    try {
      await this.keywordService.loadProject(projectId);
      
      const store = this.keywordService.getStore();
      const categories = Array.from(store.categories.values());
      const keywords = Array.from(store.keywords.values());
      
      // Count orphaned keywords
      const orphanedKeywords = keywords.filter(keyword => 
        !categories.some(cat => cat.id === keyword.categoryId)
      );
      
      // Check for Universal Keywords category
      const hasUniversalCategory = categories.some(cat => cat.name === 'Universal Keywords');
      
      return {
        isLoaded: true,
        categoriesCount: categories.length,
        keywordsCount: keywords.length,
        nodeAssignmentsCount: store.nodeAssignments.size,
        orphanedKeywordsCount: orphanedKeywords.length,
        hasUniversalCategory
      };
      
    } catch (error) {
      console.error('Failed to get migration status:', error);
      return {
        isLoaded: false,
        categoriesCount: 0,
        keywordsCount: 0,
        nodeAssignmentsCount: 0,
        orphanedKeywordsCount: 0,
        hasUniversalCategory: false
      };
    }
  }

  /**
   * Create default categories if they don't exist
   */
  async ensureDefaultCategories(projectId: string): Promise<void> {
    await this.keywordService.loadProject(projectId);
    
    const store = this.keywordService.getStore();
    const existingCategories = Array.from(store.categories.values());
    
    // Default categories to create
    const defaultCategories = [
      {
        name: 'Universal Keywords',
        description: 'General keywords that apply across multiple contexts',
        color: 'bg-gray-100 text-gray-800 border-gray-200 dark:bg-gray-900/30 dark:text-gray-300 dark:border-gray-800/30'
      },
      {
        name: 'Subject',
        description: 'Main topics and subjects',
        color: 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800/30'
      },
      {
        name: 'Attribute',
        description: 'Properties and characteristics',
        color: 'bg-green-100 text-green-800 border-green-200 dark:bg-green-900/30 dark:text-green-300 dark:border-green-800/30'
      },
      {
        name: 'Modifier',
        description: 'Descriptive modifiers and qualifiers',
        color: 'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-900/30 dark:text-purple-300 dark:border-purple-800/30'
      }
    ];
    
    // Create missing categories
    for (const categoryData of defaultCategories) {
      const exists = existingCategories.some(cat => cat.name === categoryData.name);
      if (!exists) {
        this.keywordService.createCategory(categoryData);
        console.log(`Created default category: ${categoryData.name}`);
      }
    }
    
    // Save changes
    await this.keywordService.saveProject(projectId);
  }
}

// Export singleton instance
export const keywordServiceMigration = new KeywordServiceMigration();
