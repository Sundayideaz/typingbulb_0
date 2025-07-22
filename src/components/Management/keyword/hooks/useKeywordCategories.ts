import { useState, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { KeywordCategory, CategoryFormData, ImportStatus } from '../types';
import { DEFAULT_CATEGORY_COLOR, STORAGE_KEY_CATEGORIES, SUCCESS_MESSAGE_DURATION, ERROR_MESSAGE_DURATION } from '../constants';
import { validateCategoryName, canDeleteCategory } from '../utils';
import { useProjectManager } from '../../../../hooks/useProjectManager';
import { Keyword } from '../types';

export function useKeywordCategories(initialCategories: KeywordCategory[] = []) {
  const [categories, setCategories] = useState<KeywordCategory[]>(initialCategories);
  const [importStatus, setImportStatus] = useState<ImportStatus>('idle');
  const [importMessage, setImportMessage] = useState('');
  
  const { currentProject, updateProject, forceSync } = useProjectManager();

  const showMessage = useCallback((status: ImportStatus, message: string, duration: number = SUCCESS_MESSAGE_DURATION) => {
    setImportStatus(status);
    setImportMessage(message);
    setTimeout(() => {
      setImportStatus('idle');
      setImportMessage('');
    }, duration);
  }, []);

  const saveCategoriesToSupabase = useCallback(async (updatedCategories: KeywordCategory[]) => {
    if (!currentProject?.id) {
      console.warn('⚠️ No current project ID - cannot save to Supabase');
      return false;
    }

    try {
      const updatedSettings = {
        ...currentProject.settings,
        keywordCategories: updatedCategories
      };
      
      await updateProject(currentProject.id, { settings: updatedSettings });
      
      // Force project context to refresh
      forceSync();
      
      // Also save to localStorage as backup
      localStorage.setItem(STORAGE_KEY_CATEGORIES, JSON.stringify(updatedCategories));
      
      return true;
    } catch (error) {
      console.error('❌ Failed to save categories:', error);
      
      if (error instanceof Error && error.message.includes('does not exist in the database')) {
        console.error('🚨 PROJECT_NOT_FOUND: Project does not exist in Supabase database');
        throw new Error('Database sync error: Project not found. This project may have been created offline. Please refresh the page and try again.');
      }
      
      throw new Error('Failed to save changes to database');
    }
  }, [currentProject, updateProject, forceSync]);

  const addCategory = useCallback(async (formData: CategoryFormData) => {
    const validationError = validateCategoryName(formData.name, categories);
    if (validationError) {
      showMessage('error', validationError, ERROR_MESSAGE_DURATION);
      return false;
    }

    // Use UUID instead of name-based ID to avoid issues with special characters
    const categoryId = uuidv4();
    console.log('🔍 DEBUG: Creating new category with ID:', categoryId);
    
    const newCategory: KeywordCategory = {
      id: categoryId,
      name: formData.name.trim(),
      color: formData.color || DEFAULT_CATEGORY_COLOR,
      description: formData.description.trim() || undefined
    };

    const updatedCategories = [...categories, newCategory];
    console.log('➕ ADD_CATEGORY: Creating new category:', newCategory.name);
    
    setCategories(updatedCategories);

    try {
      await saveCategoriesToSupabase(updatedCategories);
      console.log('✅ Category saved to Supabase successfully!');
      showMessage('success', 'Category added successfully');
      return true;
    } catch (error) {
      console.error('❌ Failed to save new category:', error);
      showMessage('error', error instanceof Error ? error.message : 'Failed to save changes to database', ERROR_MESSAGE_DURATION);
      
      // Revert local state on error
      setCategories(categories);
      return false;
    }
  }, [categories, saveCategoriesToSupabase, showMessage]);

  const updateCategory = useCallback(async (categoryId: string, updates: Partial<KeywordCategory>) => {
    const updatedCategories = categories.map(cat => 
      cat.id === categoryId ? { ...cat, ...updates } : cat
    );
    
    console.log('✏️ UPDATE_CATEGORY: Updating category:', categoryId);
    setCategories(updatedCategories);

    try {
      await saveCategoriesToSupabase(updatedCategories);
      console.log('✅ Category update saved to Supabase successfully!');
      showMessage('success', 'Category updated successfully');
      return true;
    } catch (error) {
      console.error('❌ Failed to save category update:', error);
      showMessage('error', error instanceof Error ? error.message : 'Failed to save changes to database', ERROR_MESSAGE_DURATION);
      
      // Revert local state on error
      setCategories(categories);
      return false;
    }
  }, [categories, saveCategoriesToSupabase, showMessage]);

  const deleteCategory = useCallback(async (categoryId: string, keywords: Keyword[]) => {
    console.log('🗑️ DELETE_CATEGORY: Starting deletion for category ID:', categoryId);
    console.log('🔍 DEBUG: Current categories before deletion:', categories);
    
    // Always allow deletion regardless of keywords
    const deleteCheck = canDeleteCategory(categoryId, keywords);
    console.log('🔍 DEBUG: Delete check result:', deleteCheck);
    
    if (!deleteCheck.canDelete) {
      console.error('❌ DELETE_CATEGORY: Cannot delete category due to:', deleteCheck.reason);
      showMessage('error', deleteCheck.reason!, ERROR_MESSAGE_DURATION);
      return false;
    }

    // If we have keywords in this category, show a warning but proceed
    const keywordsInCategory = keywords.filter(k => k.categoryId === categoryId);
    if (keywordsInCategory.length > 0) {
      console.warn('⚠️ DELETE_CATEGORY: Deleting category with', keywordsInCategory.length, 'keywords');
      showMessage('warning', `Deleting category with ${keywordsInCategory.length} keywords. These keywords will become orphaned.`, ERROR_MESSAGE_DURATION);
    }

    const updatedCategories = categories.filter(c => c.id !== categoryId);
    console.log('🗑️ DELETE_CATEGORY: Filtered categories after deletion:', updatedCategories);
    
    // Update state immediately
    setCategories(updatedCategories);

    try {
      // Save to Supabase
      await saveCategoriesToSupabase(updatedCategories);
      console.log('✅ DELETE_CATEGORY: Category deletion saved to database');
      showMessage('success', 'Category deleted successfully');
      
      // Also save to localStorage as backup
      localStorage.setItem(STORAGE_KEY_CATEGORIES, JSON.stringify(updatedCategories));
      
      return true;
    } catch (error) {
      console.error('❌ DELETE_CATEGORY: Failed to save category deletion:', error);
      showMessage('error', error instanceof Error ? error.message : 'Failed to save changes to database', ERROR_MESSAGE_DURATION);
      
      // Revert local state on error
      setCategories(categories);
      return false;
    }
  }, [categories, saveCategoriesToSupabase, showMessage]);

  const deleteMultipleCategories = useCallback(async (categoryIds: string[], keywords: Keyword[]) => {
    console.log('🗑️ DELETE_MULTIPLE_CATEGORIES: Starting deletion for category IDs:', categoryIds);
    console.log('🔍 DEBUG: Current categories before deletion:', categories);
    
    // Check if any categories cannot be deleted
    const deleteChecks = categoryIds.map(categoryId => ({
      categoryId,
      check: canDeleteCategory(categoryId, keywords)
    }));
    
    const failedChecks = deleteChecks.filter(dc => !dc.check.canDelete);
    if (failedChecks.length > 0) {
      const failedReasons = failedChecks.map(fc => `${fc.categoryId}: ${fc.check.reason}`).join(', ');
      console.error('❌ DELETE_MULTIPLE_CATEGORIES: Cannot delete some categories:', failedReasons);
      showMessage('error', `Cannot delete some categories: ${failedReasons}`, ERROR_MESSAGE_DURATION);
      return false;
    }

    // Count keywords that will be affected
    const affectedKeywords = keywords.filter(k => categoryIds.includes(k.categoryId));
    if (affectedKeywords.length > 0) {
      console.warn('⚠️ DELETE_MULTIPLE_CATEGORIES: Deleting categories with', affectedKeywords.length, 'total keywords');
    }

    const updatedCategories = categories.filter(c => !categoryIds.includes(c.id));
    console.log('🗑️ DELETE_MULTIPLE_CATEGORIES: Filtered categories after deletion:', updatedCategories);
    
    // Update state immediately
    setCategories(updatedCategories);

    try {
      // Save to Supabase
      await saveCategoriesToSupabase(updatedCategories);
      console.log('✅ DELETE_MULTIPLE_CATEGORIES: Multiple category deletion saved to database');
      showMessage('success', `Successfully deleted ${categoryIds.length} categories${affectedKeywords.length > 0 ? ` (${affectedKeywords.length} keywords affected)` : ''}`);
      
      // Also save to localStorage as backup
      localStorage.setItem(STORAGE_KEY_CATEGORIES, JSON.stringify(updatedCategories));
      
      return true;
    } catch (error) {
      console.error('❌ DELETE_MULTIPLE_CATEGORIES: Failed to save multiple category deletion:', error);
      showMessage('error', error instanceof Error ? error.message : 'Failed to save changes to database', ERROR_MESSAGE_DURATION);
      
      // Revert local state on error
      setCategories(categories);
      return false;
    }
  }, [categories, saveCategoriesToSupabase, showMessage]);

  const deleteEmptyCategories = useCallback(async (keywords: Keyword[]): Promise<boolean> => {
    console.log('🧹 DELETE_EMPTY_CATEGORIES: Starting cleanup of empty categories');
    console.log('🔍 DEBUG: Current categories:', categories);
    console.log('🔍 DEBUG: Current keywords:', keywords);
    
    try {
      // Find categories with 0 keywords
      const emptyCategories = categories.filter(category => {
        const keywordCount = keywords.filter(k => k.categoryId === category.id).length;
        console.log(`📊 Category "${category.name}" has ${keywordCount} keywords`);
        return keywordCount === 0;
      });
      
      console.log(`🎯 Found ${emptyCategories.length} empty categories:`, emptyCategories.map(c => c.name));
      
      if (emptyCategories.length === 0) {
        console.log('✅ No empty categories found - nothing to delete');
        return true;
      }
      
      const categoryIds = emptyCategories.map(c => c.id);
      
      // Use the existing deleteMultipleCategories function
      const success = await deleteMultipleCategories(categoryIds, keywords);
      
      if (success) {
        console.log(`✅ Successfully deleted ${emptyCategories.length} empty categories`);
      } else {
        console.error('❌ Failed to delete empty categories');
      }
      
      return success;
    } catch (error) {
      console.error('❌ ERROR: Failed to delete empty categories:', error);
      return false;
    }
  }, [categories, deleteMultipleCategories]);

  return {
    categories,
    setCategories,
    addCategory,
    updateCategory,
    deleteCategory,
    deleteMultipleCategories,
    deleteEmptyCategories,
    importStatus,
    importMessage
  };
}
