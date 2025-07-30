import { useState, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { Keyword, KeywordFormData, ImportStatus, KeywordCategory } from '../types';
import { STORAGE_KEY_KEYWORDS, SUCCESS_MESSAGE_DURATION, ERROR_MESSAGE_DURATION } from '../constants';
import { validateKeywordText, validateCategorySelection, parseMultipleKeywords, findDuplicateKeywords } from '../utils';
import { useProjectManager } from '../../../../hooks/useProjectManager';

export function useKeywords(initialKeywords: Keyword[] = []) {
  const [keywords, setKeywords] = useState<Keyword[]>(initialKeywords);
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

  const saveKeywordsToSupabase = useCallback(async (updatedKeywords: Keyword[]) => {
    if (!currentProject?.id) {
      console.warn('⚠️ No current project ID - cannot save to Supabase');
      return false;
    }

    try {
      const updatedSettings = {
        ...currentProject.settings,
        keywords: updatedKeywords
      };
      
      await updateProject(currentProject.id, { settings: updatedSettings });
      
      // Force project context to refresh
      forceSync();
      
      // Also save to localStorage as backup
      localStorage.setItem(STORAGE_KEY_KEYWORDS, JSON.stringify(updatedKeywords));
      
      return true;
    } catch (error) {
      console.error('❌ Failed to save keywords:', error);
      
      if (error instanceof Error && error.message.includes('does not exist in the database')) {
        console.error('🚨 PROJECT_NOT_FOUND: Project does not exist in Supabase database');
        throw new Error('Database sync error: Project not found. This project may have been created offline. Please refresh the page and try again.');
      }
      
      throw new Error('Failed to save changes to database');
    }
  }, [currentProject, updateProject, forceSync]);

  const addKeyword = useCallback(async (formData: KeywordFormData, categories: KeywordCategory[]) => {
    // Debug logs for category validation
    console.log('🔍 DEBUG: Adding keyword to category ID:', formData.categoryId);
    console.log('🔍 DEBUG: Available categories:', categories.map(c => ({ id: c.id, name: c.name })));
    
    // Find the Technology category specifically
    const techCategory = categories.find(cat => cat.name === 'Technology');
    if (techCategory) {
      console.log('🔍 DEBUG: Technology category ID from categories:', techCategory.id);
    }
    
    // Validate category selection
    const categoryError = validateCategorySelection(formData.categoryId, categories);
    if (categoryError) {
      console.error('❌ INVALID_CATEGORY: Selected category does not exist:', formData.categoryId);
      console.error('❌ AVAILABLE_CATEGORIES:', categories.map(c => c.id));
      showMessage('error', categoryError, ERROR_MESSAGE_DURATION);
      return false;
    }

    // Validate keyword text
    const textError = validateKeywordText(formData.text, keywords);
    if (textError) {
      showMessage('error', textError, ERROR_MESSAGE_DURATION);
      return false;
    }

    const newKeyword: Keyword = {
      id: uuidv4(),
      text: formData.text.trim(),
      categoryId: formData.categoryId,
      description: formData.description.trim() || undefined,
      usageCount: 0
    };

    const updatedKeywords = [...keywords, newKeyword];
    console.log('➕ ADD_KEYWORD: Creating new keyword:', newKeyword.text, 'in category:', newKeyword.categoryId);
    
    setKeywords(updatedKeywords);

    try {
      await saveKeywordsToSupabase(updatedKeywords);
      console.log('✅ Keyword saved to Supabase successfully!');
      showMessage('success', 'Keyword added successfully');
      return true;
    } catch (error) {
      console.error('❌ Failed to save new keyword:', error);
      showMessage('error', error instanceof Error ? error.message : 'Failed to save changes to database', ERROR_MESSAGE_DURATION);
      
      // Revert local state on error
      setKeywords(keywords);
      return false;
    }
  }, [keywords, saveKeywordsToSupabase, showMessage]);

  const addMultipleKeywords = useCallback(async (keywordsText: string, categoryId: string, categories: KeywordCategory[]) => {
    // Validate category selection
    const categoryError = validateCategorySelection(categoryId, categories);
    if (categoryError) {
      console.error('❌ INVALID_CATEGORY: Selected category does not exist:', categoryId);
      showMessage('error', categoryError, ERROR_MESSAGE_DURATION);
      return false;
    }

    const keywordList = parseMultipleKeywords(keywordsText);
    if (keywordList.length === 0) {
      showMessage('error', 'Please enter at least one keyword', ERROR_MESSAGE_DURATION);
      return false;
    }

    const duplicates = findDuplicateKeywords(keywordList, keywords);
    const validKeywords = keywordList.filter(k => !duplicates.includes(k));

    if (duplicates.length > 0) {
      const duplicateMessage = `${duplicates.length} duplicate keywords skipped: ${duplicates.slice(0, 3).join(', ')}${duplicates.length > 3 ? '...' : ''}`;
      showMessage('error', duplicateMessage, ERROR_MESSAGE_DURATION);
      
      if (validKeywords.length === 0) {
        return false;
      }
    }

    const newKeywords: Keyword[] = validKeywords.map(text => ({
      id: uuidv4(),
      text: text,
      categoryId: categoryId,
      usageCount: 0
    }));

    const updatedKeywords = [...keywords, ...newKeywords];
    console.log('➕ ADD_MULTIPLE_KEYWORDS: Creating', newKeywords.length, 'keywords in category:', categoryId);
    
    setKeywords(updatedKeywords);

    try {
      await saveKeywordsToSupabase(updatedKeywords);
      console.log('✅ Multiple keywords saved to Supabase successfully!');
      showMessage('success', `Added ${newKeywords.length} keywords${duplicates.length > 0 ? ` (${duplicates.length} duplicates skipped)` : ''}`);
      return true;
    } catch (error) {
      console.error('❌ Failed to save multiple keywords:', error);
      showMessage('error', error instanceof Error ? error.message : 'Failed to save changes to database', ERROR_MESSAGE_DURATION);
      
      // Revert local state on error
      setKeywords(keywords);
      return false;
    }
  }, [keywords, saveKeywordsToSupabase, showMessage]);

  const updateKeyword = useCallback(async (keywordId: string, updates: Partial<Keyword>) => {
    const updatedKeywords = keywords.map(keyword => 
      keyword.id === keywordId ? { ...keyword, ...updates } : keyword
    );
    
    console.log('✏️ UPDATE_KEYWORD: Updating keyword:', keywordId);
    setKeywords(updatedKeywords);

    try {
      await saveKeywordsToSupabase(updatedKeywords);
      console.log('✅ Keyword update saved to Supabase successfully!');
      showMessage('success', 'Keyword updated successfully');
      return true;
    } catch (error) {
      console.error('❌ Failed to save keyword update:', error);
      showMessage('error', error instanceof Error ? error.message : 'Failed to save changes to database', ERROR_MESSAGE_DURATION);
      
      // Revert local state on error
      setKeywords(keywords);
      return false;
    }
  }, [keywords, saveKeywordsToSupabase, showMessage]);

  const deleteKeyword = useCallback(async (keywordId: string) => {
    const updatedKeywords = keywords.filter(k => k.id !== keywordId);
    console.log('🗑️ DELETE_KEYWORD: Deleting keyword:', keywordId);
    
    setKeywords(updatedKeywords);

    try {
      await saveKeywordsToSupabase(updatedKeywords);
      console.log('✅ Keyword deletion saved to database');
      showMessage('success', 'Keyword deleted successfully');
      return true;
    } catch (error) {
      console.error('❌ Failed to save keyword deletion:', error);
      showMessage('error', error instanceof Error ? error.message : 'Failed to save changes to database', ERROR_MESSAGE_DURATION);
      
      // Revert local state on error
      setKeywords(keywords);
      return false;
    }
  }, [keywords, saveKeywordsToSupabase, showMessage]);

  return {
    keywords,
    setKeywords,
    addKeyword,
    addMultipleKeywords,
    updateKeyword,
    deleteKeyword,
    importStatus,
    importMessage
  };
}
