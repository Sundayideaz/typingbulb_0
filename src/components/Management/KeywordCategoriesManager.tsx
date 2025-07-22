import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { v4 as uuidv4 } from 'uuid';
import { Button } from '@mui/material';
import { useProjectManager } from '../../hooks/useProjectManager';
import { useNetworkState } from '../../hooks/useNetworkState';

// Import modular components and hooks
import { CategoryManager } from './keyword/components/CategoryManager';
import { KeywordManager } from './keyword/components/KeywordManager';
import { MigrationPanel } from './keyword/components/MigrationPanel';
import { PrivateKeywordCleanup } from './keyword/components/PrivateKeywordCleanup';
import { useKeywordCategories } from './keyword/hooks/useKeywordCategories';
import { useKeywords } from './keyword/hooks/useKeywords';
import { useKeywordMigration } from './keyword/hooks/useKeywordMigration';

// Import types and constants
import { KeywordCategory, Keyword, ImportStatus } from './keyword/types';
import { STORAGE_KEY_CATEGORIES, STORAGE_KEY_KEYWORDS } from './keyword/constants';

const KeywordCategoriesManager: React.FC = () => {
  const { currentProject, updateProject, forceSync } = useProjectManager();
  const { networkState } = useNetworkState();
  const navigate = useNavigate();
  
  // Initialize state from project settings or localStorage
  const [initialCategories, setInitialCategories] = useState<KeywordCategory[]>([]);
  const [initialKeywords, setInitialKeywords] = useState<Keyword[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategoryForKeyword, setSelectedCategoryForKeyword] = useState('');

  // Initialize modular hooks
  const categoryManager = useKeywordCategories(initialCategories);
  const keywordManager = useKeywords(initialKeywords);
  const migrationManager = useKeywordMigration();
  
  // Debug current state
  useEffect(() => {
    console.log('🔍 DEBUG: Component mounted or dependencies changed', {
      currentProjectId: currentProject?.id,
      initialCategoriesCount: initialCategories.length,
      initialKeywordsCount: initialKeywords.length,
      selectedCategoryForKeyword
    });
  }, [currentProject?.id, initialCategories.length, initialKeywords.length, selectedCategoryForKeyword]);

  // Load data from project settings or localStorage
  const loadData = useCallback(() => {
    console.log('🔄 LOAD: Loading keyword data...');
    console.log('🔍 DEBUG: Component remounting, loading data from sources');
    console.log('🔍 DEBUG: Current project:', currentProject ? {
      id: currentProject.id,
      name: currentProject.name,
      hasSettings: !!currentProject.settings,
      settingsKeys: currentProject.settings ? Object.keys(currentProject.settings) : []
    } : 'null');
    setIsLoading(true);
    
    let loadedCategories: KeywordCategory[] = [];
    let loadedKeywords: Keyword[] = [];

    try {
      // Try to load from project settings first
      if (currentProject?.settings) {
        console.log('🔍 DEBUG: Project settings found:', {
          hasKeywordCategories: !!currentProject.settings.keywordCategories,
          hasKeywords: !!currentProject.settings.keywords,
          settingsType: typeof currentProject.settings,
          settingsKeys: Object.keys(currentProject.settings)
        });
        
        // Safely access keywordCategories with type checking
        if (currentProject.settings.keywordCategories && 
            Array.isArray(currentProject.settings.keywordCategories)) {
          try {
            loadedCategories = currentProject.settings.keywordCategories;
            console.log('🔄 LOAD: Loaded categories from project settings:', loadedCategories.length);
            console.log('🔄 LOAD: Category names:', loadedCategories.map(c => c.name));

          } catch (error) {
            console.error('❌ ERROR: Failed to process keyword categories:', error);
          }
        } else {
          console.warn('⚠️ WARNING: No valid keyword categories found in project settings');
        }
        
        // Safely access keywords with type checking
        if (currentProject.settings.keywords && 
            Array.isArray(currentProject.settings.keywords)) {
          try {
            loadedKeywords = currentProject.settings.keywords;
            console.log('🔄 LOAD: Loaded keywords from project settings:', loadedKeywords.length);
            console.log('🔄 LOAD: Sample keywords:', loadedKeywords.slice(0, 5).map(k => k.text));
          } catch (error) {
            console.error('❌ ERROR: Failed to process keywords:', error);
          }
        } else {
          console.warn('⚠️ WARNING: No valid keywords found in project settings');
        }
      } else {
        console.warn('⚠️ WARNING: No project settings found, will try localStorage');
      }
    } catch (error) {
      console.error('❌ CRITICAL ERROR: Failed during settings data loading:', error);
      // Continue with empty arrays to ensure the component still loads
    }

    // Fallback to localStorage if no project data
    if (loadedCategories.length === 0) {
      try {
        const storedCategories = localStorage.getItem(STORAGE_KEY_CATEGORIES);
        if (storedCategories) {
          loadedCategories = JSON.parse(storedCategories);
          console.log('🔄 LOAD: Loaded categories from localStorage:', loadedCategories.length);
        }
      } catch (error) {
        console.error('❌ Failed to load categories from localStorage:', error);
      }
    }

    if (loadedKeywords.length === 0) {
      try {
        const storedKeywords = localStorage.getItem(STORAGE_KEY_KEYWORDS);
        if (storedKeywords) {
          loadedKeywords = JSON.parse(storedKeywords);
          console.log('🔄 LOAD: Loaded keywords from localStorage:', loadedKeywords.length);
        }
      } catch (error) {
        console.error('❌ Failed to load keywords from localStorage:', error);
      }
    }

    setInitialCategories(loadedCategories);
    setInitialKeywords(loadedKeywords);
    
    // Update the hook states directly
    categoryManager.setCategories(loadedCategories);
    keywordManager.setKeywords(loadedKeywords);
    
    // Check if migration is needed - IMPORTANT: Pass existing categories to prevent recreation
    migrationManager.checkMigrationNeeded(loadedCategories, loadedKeywords);
    console.log('🔍 DEBUG: After loading, categories count:', loadedCategories.length);
    console.log('🔍 DEBUG: After loading, category names:', loadedCategories.map(c => c.name));
    
    // Create default categories if none exist
    if (loadedCategories.length === 0) {
      console.log('🔄 LOAD: No categories found, creating default categories');
      const defaultCategories: KeywordCategory[] = [
        {
          id: uuidv4(),
          name: 'Universal Keywords',
          color: '#3498db',
          description: 'General keywords that apply to all content'
        },
        {
          id: uuidv4(),
          name: 'Technology',
          color: '#2ecc71',
          description: 'Technology-related keywords'
        }
      ];
      
      loadedCategories = defaultCategories;
      console.log('✅ LOAD: Created default categories:', defaultCategories.map(c => c.name));
    }
    
    // Update selected category for keyword to first available category if current selection doesn't exist
    if (loadedCategories.length > 0) {
      const categoryExists = loadedCategories.some(c => c.id === selectedCategoryForKeyword);
      if (!categoryExists) {
        console.log('🔄 LOAD: Updating selected category for keyword to first available category');
        setSelectedCategoryForKeyword(loadedCategories[0].id);
      }
    } else {
      console.error('❌ CRITICAL: No categories available after loading and default creation');
      setError('Failed to load or create keyword categories');
    }
    
    setIsLoading(false);
    console.log('✅ LOAD: Data loading completed');
  }, [currentProject, categoryManager, keywordManager, migrationManager, selectedCategoryForKeyword]);
  
  // Initialize data when component mounts or when current project changes
  useEffect(() => {
    console.log('🔄 INIT: Component mounted or project changed, loading data...');
    loadData();
  }, [currentProject?.id, loadData]);
  
  // Listen for keyword data updates from GICS importer
  useEffect(() => {
    const handleKeywordDataUpdate = () => {
      console.log('🔄 EVENT: Received keywordDataUpdated event, reloading data...');
      setTimeout(() => {
        forceSync();
        loadData();
      }, 500);
    };
    
    window.addEventListener('keywordDataUpdated', handleKeywordDataUpdate);
    
    return () => {
      window.removeEventListener('keywordDataUpdated', handleKeywordDataUpdate);
    };
  }, [loadData, forceSync]);

  // Migrate name-based category IDs to UUIDs
  const migrateCategoriesToUuids = useCallback(() => {
    console.log('🔄 MIGRATION: Starting category ID migration...');
    console.log('🔍 DEBUG: Current categories before migration:', categoryManager.categories);
    
    // Create a mapping of old IDs to new UUIDs
    const idMapping: Record<string, string> = {};
    let needsMigration = false;
    
    // First pass - check if we need migration and create ID mapping
    categoryManager.categories.forEach(category => {
      // Check if the ID looks like a name-based ID (not a UUID)
      const isNameBasedId = !category.id.includes('-');
      
      // Special handling for Technology category - always migrate it if it's name-based
      if (category.name === 'Technology') {
        console.log(`🔍 TECHNOLOGY CATEGORY: Found Technology category with ID ${category.id}`);
        
        if (isNameBasedId || category.id === 'technology') {
          needsMigration = true;
          const newId = uuidv4();
          idMapping[category.id] = newId;
          console.log(`🔄 TECHNOLOGY CATEGORY: Will update Technology category ID from ${category.id} to ${newId}`);
        } else {
          console.log('✅ TECHNOLOGY CATEGORY: Technology category already has UUID format ID');
        }
      }
      // Handle other categories
      else if (isNameBasedId) {
        needsMigration = true;
        const newId = uuidv4();
        idMapping[category.id] = newId;
        console.log(`🔄 MIGRATION: Will update category "${category.name}" ID from ${category.id} to ${newId}`);
      }
    });
    
    // If no migration needed, return early
    if (!needsMigration) {
      console.log('ℹ️ MIGRATION: No categories need migration');
      return false;
    }
    
    console.log('🔄 MIGRATION: Updating', Object.keys(idMapping).length, 'categories');
    
    // Second pass - create new categories array with updated IDs
    const updatedCategories = categoryManager.categories.map(category => {
      if (idMapping[category.id]) {
        return { ...category, id: idMapping[category.id] };
      }
      return category;
    });
    
    // Update all keywords to reference the new category IDs
    const updatedKeywords = keywordManager.keywords.map(keyword => {
      if (idMapping[keyword.categoryId]) {
        console.log(`🔄 MIGRATION: Updating keyword "${keyword.text}" category from ${keyword.categoryId} to ${idMapping[keyword.categoryId]}`);
        return { ...keyword, categoryId: idMapping[keyword.categoryId] };
      }
      return keyword;
    });
    
    console.log('🔍 DEBUG: Updated categories after migration:', updatedCategories);
    console.log('🔍 DEBUG: Technology category after migration:', 
      updatedCategories.find(c => c.name === 'Technology'));
    
    // Update state
    categoryManager.setCategories(updatedCategories);
    keywordManager.setKeywords(updatedKeywords);
    
    // Save changes to Supabase
    if (currentProject?.id) {
      const updatedSettings = {
        ...currentProject.settings,
        keywordCategories: updatedCategories,
        keywords: updatedKeywords
      };
      
      updateProject(currentProject.id, { settings: updatedSettings })
        .then(() => {
          console.log('✅ MIGRATION: Changes saved to Supabase');
          
          // Only do one refresh operation, not both forceSync and loadData
          console.log('🔄 MIGRATION: Refreshing data to apply changes...');
          loadData();
        })
        .catch(error => {
          console.error('❌ MIGRATION: Failed to save changes:', error);
        });
    }
    
    console.log('✅ MIGRATION: Category ID migration completed');
    return true;
  }, [categoryManager, keywordManager, currentProject, updateProject, loadData]);
  
  // Fix all name-based category IDs by converting them to UUIDs
  const fixCategoryIds = useCallback(() => {
    console.log('🔄 CATEGORY FIX: Starting category ID fixes...');
    
    // Find all categories with name-based IDs
    const categoriesToFix = categoryManager.categories.filter(category => {
      // Check if the ID looks like a name-based ID (not a UUID)
      const isNameBasedId = !category.id.includes('-');
      return isNameBasedId;
    });
    
    if (categoriesToFix.length === 0) {
      console.log('ℹ️ CATEGORY FIX: No categories need fixing');
      return;
    }
    
    console.log(`🔍 CATEGORY FIX: Found ${categoriesToFix.length} categories with name-based IDs:`, 
      categoriesToFix.map(c => `${c.name} (ID: ${c.id})`));
    
    // Create mapping from old IDs to new UUIDs
    const idMapping: Record<string, string> = {};
    categoriesToFix.forEach(category => {
      idMapping[category.id] = uuidv4();
      console.log(`🔄 CATEGORY FIX: Will update category "${category.name}" ID from ${category.id} to ${idMapping[category.id]}`);
    });
    
    // Create new categories with UUID IDs
    const updatedCategories = categoryManager.categories.map(category => {
      if (idMapping[category.id]) {
        return {
          ...category,
          id: idMapping[category.id]
        };
      }
      return category;
    });
    
    // Update keywords to use the new category IDs
    const updatedKeywords = keywordManager.keywords.map(keyword => {
      if (idMapping[keyword.categoryId]) {
        console.log(`🔄 CATEGORY FIX: Updating keyword "${keyword.text}" from category ID ${keyword.categoryId} to ${idMapping[keyword.categoryId]}`);
        return { ...keyword, categoryId: idMapping[keyword.categoryId] };
      }
      return keyword;
    });
    
    // Update state
    categoryManager.setCategories(updatedCategories);
    keywordManager.setKeywords(updatedKeywords);
    
    // Save changes
    if (currentProject?.id) {
      const updatedSettings = {
        ...currentProject.settings,
        keywordCategories: updatedCategories,
        keywords: updatedKeywords
      };
      
      updateProject(currentProject.id, { settings: updatedSettings })
        .then(() => {
          console.log('✅ CATEGORY FIX: Category IDs fixed successfully');
          // Only do one refresh operation, not both forceSync and loadData
          loadData();
        })
        .catch(error => {
          console.error('❌ CATEGORY FIX: Failed to save changes:', error);
        });
    }
    
    console.log('✅ CATEGORY FIX: Category ID fixes completed');
  }, [categoryManager, keywordManager, currentProject, updateProject, loadData]);
  
  // Refresh data from Supabase
  const handleRefresh = useCallback(() => {
    console.log('🔄 REFRESH: Manually refreshing data...');
    // Only call loadData, not both forceSync and loadData
    loadData();
    
    // Only run migration if needed
    const needsMigration = categoryManager.categories.some(category => !category.id.includes('-'));
    if (needsMigration) {
      console.log('🔄 REFRESH: Found categories needing migration, running migration...');
      // Run migration after refresh
      setTimeout(() => {
        migrateCategoriesToUuids();
      }, 1000); // Wait 1 second after loading to ensure data is available
    }
  }, [loadData, migrateCategoriesToUuids, categoryManager.categories]);

  // Save data to project settings when categories or keywords change
  useEffect(() => {
    console.log('🔄 EFFECT: Categories or keywords changed, checking if save is needed');
    if (!isLoading && currentProject?.id) {
      const saveData = async () => {
        try {
          console.log('💾 SAVE: Saving keyword data to project settings...', {
            projectId: currentProject.id,
            categoriesCount: categoryManager.categories.length,
            keywordsCount: keywordManager.keywords.length,
            timestamp: new Date().toISOString()
          });
          
          const updatedSettings = {
            ...currentProject.settings,
            keywordCategories: categoryManager.categories,
            keywords: keywordManager.keywords
          };
          
          console.log('🔍 SUPABASE: Sending update to Supabase...');
          await updateProject(currentProject.id, { settings: updatedSettings });
          console.log('✅ SUPABASE: Update successful', { 
            timestamp: new Date().toISOString() 
          });
          
          // Also save to localStorage as backup
          localStorage.setItem(STORAGE_KEY_CATEGORIES, JSON.stringify(categoryManager.categories));
          localStorage.setItem(STORAGE_KEY_KEYWORDS, JSON.stringify(keywordManager.keywords));
          console.log('💾 LOCAL: Data saved to localStorage');
          
          // Don't force refresh here to prevent infinite loops
          console.log('✅ SAVE: Data saved successfully to both Supabase and localStorage');
        } catch (error) {
          console.error('❌ SAVE: Failed to save keyword data:', error);
          console.error('❌ SUPABASE ERROR DETAILS:', {
            projectId: currentProject?.id,
            errorMessage: error instanceof Error ? error.message : String(error),
            errorStack: error instanceof Error ? error.stack : 'No stack trace',
            timestamp: new Date().toISOString()
          });
          
          // Try to save to localStorage as backup even if Supabase fails
          try {
            localStorage.setItem(STORAGE_KEY_CATEGORIES, JSON.stringify(categoryManager.categories));
            localStorage.setItem(STORAGE_KEY_KEYWORDS, JSON.stringify(keywordManager.keywords));
            console.log('💾 LOCAL BACKUP: Data saved to localStorage despite Supabase failure');
          } catch (localError) {
            console.error('❌ LOCAL BACKUP ERROR: Failed to save to localStorage:', localError);
          }
        }
      };
      
      saveData();
    }
  }, [categoryManager.categories, keywordManager.keywords, currentProject, updateProject, isLoading, forceSync]);

  // Handle migration
  const handleMigration = useCallback(async () => {
    const result = await migrationManager.runMigration(categoryManager.categories);
    if (result) {
      categoryManager.setCategories(result.categories);
      keywordManager.setKeywords(result.keywords);
    }
  }, [migrationManager, categoryManager, keywordManager]);

  // Enhanced category operations that also update keyword selection
  const handleAddCategory = useCallback(async (formData: { name: string; description: string; color: string }) => {
    return await categoryManager.addCategory(formData);
  }, [categoryManager]);

  const handleDeleteCategory = useCallback(async (categoryId: string) => {
    console.log('🗑️ HANDLE_DELETE_CATEGORY: Attempting to delete category:', categoryId);
    console.log('🔍 DEBUG: Current categories:', categoryManager.categories);
    console.log('🔍 DEBUG: Current keywords:', keywordManager.keywords);
    
    try {
      const success = await categoryManager.deleteCategory(categoryId, keywordManager.keywords);
      console.log('🔍 DEBUG: Delete category result:', success ? 'Success' : 'Failed');
      
      if (success) {
        // Force a refresh to ensure UI is updated
        setTimeout(() => {
          forceSync();
        }, 500);
      }
      
      return success;
    } catch (error) {
      console.error('❌ ERROR: Failed to delete category:', error);
      return false;
    }
  }, [categoryManager, keywordManager.keywords, forceSync]);

  const handleDeleteMultipleCategories = useCallback(async (categoryIds: string[]) => {
    console.log('🗑️ HANDLE_DELETE_MULTIPLE_CATEGORIES: Attempting to delete categories:', categoryIds);
    console.log('🔍 DEBUG: Current categories:', categoryManager.categories);
    console.log('🔍 DEBUG: Current keywords:', keywordManager.keywords);
    
    try {
      const success = await categoryManager.deleteMultipleCategories(categoryIds, keywordManager.keywords);
      console.log('🔍 DEBUG: Delete multiple categories result:', success ? 'Success' : 'Failed');
      
      if (success) {
        // Force a refresh to ensure UI is updated
        setTimeout(() => {
          forceSync();
        }, 500);
      }
      
      return success;
    } catch (error) {
      console.error('❌ ERROR: Failed to delete multiple categories:', error);
      return false;
    }
  }, [categoryManager, keywordManager.keywords, forceSync]);

  const handleDeleteEmptyCategories = useCallback(async () => {
    console.log('🧹 HANDLE_DELETE_EMPTY_CATEGORIES: Starting cleanup of empty categories');
    console.log('🔍 DEBUG: Current categories:', categoryManager.categories);
    console.log('🔍 DEBUG: Current keywords:', keywordManager.keywords);
    
    try {
      const success = await categoryManager.deleteEmptyCategories(keywordManager.keywords);
      console.log('🔍 DEBUG: Delete empty categories result:', success ? 'Success' : 'Failed');
      
      if (success) {
        // Force a refresh to ensure UI is updated
        setTimeout(() => {
          forceSync();
        }, 500);
      }
      
      return success;
    } catch (error) {
      console.error('❌ ERROR: Failed to delete empty categories:', error);
      return false;
    }
  }, [categoryManager, keywordManager.keywords, forceSync]);

  // Keyword operations with category validation
  const handleAddKeyword = useCallback(async (formData: { text: string; description: string; categoryId: string }) => {
    console.log('🔄 KEYWORD: Adding keyword with data:', formData);
    
    // Validate that the category exists
    const categoryExists = categoryManager.categories.some(c => c.id === formData.categoryId);
    if (!categoryExists) {
      console.error('❌ KEYWORD: Invalid category ID:', formData.categoryId);
      throw new Error(`Invalid category ID: ${formData.categoryId}`);
    }
    
    const result = await keywordManager.addKeyword(formData, categoryManager.categories);
    
    // Force sync after adding keyword to ensure persistence
    setTimeout(() => {
      console.log('🔄 KEYWORD: Forcing sync after adding keyword');
      forceSync();
    }, 500);
    
    return result;
  }, [keywordManager, categoryManager.categories, forceSync]);

  const handleAddMultipleKeywords = useCallback(async (keywordsText: string, categoryId: string) => {
    return await keywordManager.addMultipleKeywords(keywordsText, categoryId, categoryManager.categories);
  }, [keywordManager, categoryManager.categories]);

  if (isLoading) {
    console.log('🔄 RENDER: Showing loading state');
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2 text-gray-600 dark:text-gray-400">Loading keyword management...</span>
      </div>
    );
  }
  
  if (error) {
    console.error('❌ RENDER: Error state:', error);
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center">
        <div className="bg-red-100 dark:bg-red-900/20 p-4 rounded-lg border border-red-200 dark:border-red-800/30 mb-4">
          <p className="text-red-800 dark:text-red-300 font-medium">{error}</p>
        </div>
        <button
          onClick={() => {
            setError(null);
            setIsLoading(true);
            setTimeout(() => {
              forceSync();
              loadData();
            }, 500);
          }}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          Retry Loading
        </button>
      </div>
    );
  }
  
  console.log('🔄 RENDER: Ready to render full component', {
    categoryCount: categoryManager.categories.length,
    keywordCount: keywordManager.keywords.length,
    selectedCategory: selectedCategoryForKeyword
  });

  const combinedImportStatus: ImportStatus = 
    categoryManager.importStatus !== 'idle' ? categoryManager.importStatus :
    keywordManager.importStatus !== 'idle' ? keywordManager.importStatus : 'idle';

  const combinedImportMessage = 
    categoryManager.importMessage || keywordManager.importMessage || '';

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-8">
      {/* Header */}
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">
          Keyword Categories Manager
        </h1>
        <p className="text-gray-600 dark:text-gray-400">
          Organize and manage your keywords with custom categories
        </p>
      </div>

      {/* Project Info */}
      {currentProject && (
        <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg border border-blue-200 dark:border-blue-800/30">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-medium text-blue-900 dark:text-blue-100">
                Current Project: {currentProject.name}
              </h3>
              <div className="flex items-center gap-2">
                <p className="text-sm text-blue-700 dark:text-blue-300">
                  {categoryManager.categories.length} categories • {keywordManager.keywords.length} keywords • {networkState?.nodes?.length || 0} nodes
                </p>
                <button 
                  onClick={loadData} 
                  className="text-xs px-2 py-1 bg-blue-500 text-white rounded hover:bg-blue-600"
                  title="Refresh data from server"
                >
                  Refresh
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Migration Panel */}
      <div className="flex justify-between items-center mb-4">
        <MigrationPanel
          migrationStatus={migrationManager.migrationStatus}
          migrationMessage={migrationManager.migrationMessage}
          showMigrationButton={migrationManager.showMigrationButton}
          onRunMigration={handleMigration}
        />
        
        {/* Refresh Button */}
        <button
          onClick={handleRefresh}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors mr-2"
        >
          Refresh Data
        </button>
        <button
          onClick={() => {
            console.log('🔄 CATEGORY FIX: Manually triggering category ID fixes...');
            fixCategoryIds();
          }}
          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors mr-2"
        >
          Fix Category IDs
        </button>
        <Button
          variant="contained"
          color="secondary"
          onClick={() => navigate('/gics-importer')}
          sx={{ ml: 1 }}
          startIcon={<span role="img" aria-label="import">📥</span>}
        >
          Import GICS Data
        </Button>
        <Button
          variant="contained"
          color="info"
          onClick={() => {
            console.log('🔄 MANUAL RELOAD: Forcing project reload');
            if (currentProject?.id) {
              forceSync();
              loadData();
            }
          }}
          sx={{ ml: 1 }}
          startIcon={<span role="img" aria-label="reload">🔄</span>}
        >
          Reload Data
        </Button>

      </div>

      {/* Status Messages */}
      {combinedImportStatus !== 'idle' && combinedImportMessage && (
        <div className={`p-4 rounded-lg border ${
          combinedImportStatus === 'success' 
            ? 'bg-green-50 text-green-800 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800/30'
            : combinedImportStatus === 'error'
            ? 'bg-red-50 text-red-800 border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800/30'
            : 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800/30'
        }`}>
          <p className="text-sm font-medium">{combinedImportMessage}</p>
        </div>
      )}

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Categories Section */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <CategoryManager
            categories={categoryManager.categories}
            keywords={keywordManager.keywords}
            onAddCategory={handleAddCategory}
            onUpdateCategory={categoryManager.updateCategory}
            onDeleteCategory={handleDeleteCategory}
            onDeleteMultipleCategories={handleDeleteMultipleCategories}
            onDeleteEmptyCategories={handleDeleteEmptyCategories}
          />
        </div>

        {/* Keywords Section */}
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700 p-6">
          <KeywordManager
            keywords={keywordManager.keywords}
            categories={categoryManager.categories}
            onAddKeyword={handleAddKeyword}
            onAddMultipleKeywords={handleAddMultipleKeywords}
            onUpdateKeyword={keywordManager.updateKeyword}
            onDeleteKeyword={keywordManager.deleteKeyword}
          />
        </div>
      </div>

      {/* Private Keyword Cleanup */}
      <div className="bg-white dark:bg-gray-800 rounded-lg shadow-sm border border-gray-200 dark:border-gray-700">
        <PrivateKeywordCleanup
          keywords={keywordManager.keywords}
          currentProject={currentProject}
          updateProject={updateProject}
          onCleanupComplete={() => {
            console.log('🧹 Private keyword cleanup completed, refreshing data...');
            loadData();
            forceSync();
          }}
        />
      </div>

      {/* Statistics */}
      <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">
          Statistics
        </h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {categoryManager.categories.length}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Categories</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600 dark:text-green-400">
              {keywordManager.keywords.length}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Keywords</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
              {keywordManager.keywords.reduce((sum, k) => sum + (k.usageCount || 0), 0)}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Total Usage</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
              {networkState?.nodes?.length || 0}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Nodes</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default KeywordCategoriesManager;
