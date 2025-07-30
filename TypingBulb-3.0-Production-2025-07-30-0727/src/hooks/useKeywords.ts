import { useState, useEffect, useCallback } from 'react';
import { KeywordService } from '../services/KeywordService';
import { 
  KeywordStore, 
  KeywordStoreEvent, 
  KeywordCategory, 
  Keyword, 
  KeywordUsageStats,
  KeywordSearchResult 
} from '../services/types';

export interface UseKeywordsReturn {
  // State
  store: KeywordStore | null;
  loading: boolean;
  error: string | null;
  
  // Service instance
  service: KeywordService;
  
  // Computed values
  categories: KeywordCategory[];
  keywords: Keyword[];
  usageStats: KeywordUsageStats | null;
  
  // Actions
  loadProject: (projectId: string) => Promise<void>;
  saveProject: (projectId: string) => Promise<void>;
  
  // GICS Importer compatibility methods
  addCategory: (name: string, description?: string, parentId?: string) => Promise<string>;
  addKeyword: (text: string, categoryId: string, description?: string) => Promise<string>;
  
  // Category actions
  createCategory: (category: Omit<KeywordCategory, 'id' | 'createdAt' | 'updatedAt'>) => string;
  updateCategory: (id: string, updates: Partial<Omit<KeywordCategory, 'id' | 'createdAt'>>) => void;
  deleteCategory: (id: string) => void;
  
  // Keyword actions
  createKeyword: (keyword: Omit<Keyword, 'id' | 'createdAt' | 'updatedAt' | 'usageCount'>) => string;
  updateKeyword: (id: string, updates: Partial<Omit<Keyword, 'id' | 'createdAt'>>) => void;
  deleteKeyword: (id: string) => void;
  
  // Node assignment actions
  assignKeywordToNode: (nodeId: string, keywordId: string) => void;
  unassignKeywordFromNode: (nodeId: string, keywordId: string) => void;
  getNodeKeywords: (nodeId: string) => Keyword[];
  
  // Query actions
  getKeywordsByCategory: (categoryId: string) => Keyword[];
  searchKeywords: (query: string) => KeywordSearchResult[];
  
  // Utility actions
  refresh: () => void;
  clearError: () => void;
}

export function useKeywords(projectId?: string): UseKeywordsReturn {
  const [store, setStore] = useState<KeywordStore | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const service = KeywordService.getInstance();

  // Handle service events
  useEffect(() => {
    const unsubscribe = service.subscribe((event: KeywordStoreEvent) => {
      switch (event.type) {
        case 'STORE_LOADED':
          setStore(event.payload);
          setLoading(false);
          setError(null);
          break;
          
        case 'ERROR':
          setError(event.payload.message);
          setLoading(false);
          break;
          
        case 'STORE_SAVED':
          // Refresh store after save
          setStore(service.getStore());
          break;
          
        default:
          // For all other events, refresh the store
          setStore(service.getStore());
          break;
      }
    });

    return unsubscribe;
  }, [service]);

  // Load project when projectId changes
  useEffect(() => {
    if (projectId) {
      setLoading(true);
      setError(null);
      service.loadProject(projectId).catch(err => {
        setError(err.message);
        setLoading(false);
      });
    }
  }, [projectId, service]);

  // Computed values
  const categories = store ? Array.from(store.categories.values()) : [];
  const keywords = store ? Array.from(store.keywords.values()) : [];
  const usageStats = store ? service.getUsageStats() : null;

  // Actions
  const loadProject = useCallback(async (id: string) => {
    setLoading(true);
    setError(null);
    try {
      await service.loadProject(id);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [service]);

  const saveProject = useCallback(async (id: string) => {
    try {
      await service.saveProject(id);
    } catch (err) {
      setError((err as Error).message);
    }
  }, [service]);

  // Category actions
  const createCategory = useCallback((category: Omit<KeywordCategory, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      return service.createCategory(category);
    } catch (err) {
      setError((err as Error).message);
      throw err;
    }
  }, [service]);

  const updateCategory = useCallback((id: string, updates: Partial<Omit<KeywordCategory, 'id' | 'createdAt'>>) => {
    try {
      service.updateCategory(id, updates);
    } catch (err) {
      setError((err as Error).message);
      throw err;
    }
  }, [service]);

  const deleteCategory = useCallback((id: string) => {
    try {
      service.deleteCategory(id);
    } catch (err) {
      setError((err as Error).message);
      throw err;
    }
  }, [service]);

  // Keyword actions
  const createKeyword = useCallback((keyword: Omit<Keyword, 'id' | 'createdAt' | 'updatedAt' | 'usageCount'>) => {
    try {
      return service.createKeyword(keyword);
    } catch (err) {
      setError((err as Error).message);
      throw err;
    }
  }, [service]);

  const updateKeyword = useCallback((id: string, updates: Partial<Omit<Keyword, 'id' | 'createdAt'>>) => {
    try {
      service.updateKeyword(id, updates);
    } catch (err) {
      setError((err as Error).message);
      throw err;
    }
  }, [service]);

  const deleteKeyword = useCallback((id: string) => {
    try {
      service.deleteKeyword(id);
    } catch (err) {
      setError((err as Error).message);
      throw err;
    }
  }, [service]);

  // Node assignment actions
  const assignKeywordToNode = useCallback((nodeId: string, keywordId: string) => {
    try {
      service.assignKeywordToNode(nodeId, keywordId);
    } catch (err) {
      setError((err as Error).message);
      throw err;
    }
  }, [service]);

  const unassignKeywordFromNode = useCallback((nodeId: string, keywordId: string) => {
    try {
      service.unassignKeywordFromNode(nodeId, keywordId);
    } catch (err) {
      setError((err as Error).message);
      throw err;
    }
  }, [service]);

  const getNodeKeywords = useCallback((nodeId: string) => {
    return service.getNodeKeywords(nodeId);
  }, [service]);

  // Query actions
  const getKeywordsByCategory = useCallback((categoryId: string) => {
    return service.getKeywordsByCategory(categoryId);
  }, [service]);

  const searchKeywords = useCallback((query: string) => {
    return service.searchKeywords(query);
  }, [service]);

  // Utility actions
  const refresh = useCallback(() => {
    if (store?.projectId) {
      loadProject(store.projectId);
    }
  }, [store?.projectId, loadProject]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  // Add compatibility methods for GICS Importer
  const addCategory = useCallback(async (name: string, description: string = '', parentId?: string): Promise<string> => {
    try {
      // Include all required properties for KeywordCategory
      const categoryData = {
        name,
        description,
        color: '#' + Math.floor(Math.random()*16777215).toString(16), // Random color
        parentId: parentId || null
      };
      
      const id = createCategory(categoryData);
      
      if (store?.projectId) {
        await saveProject(store.projectId);
      }
      
      return id;
    } catch (err) {
      setError((err as Error).message);
      throw err;
    }
  }, [createCategory, saveProject, store?.projectId]);
  
  const addKeyword = useCallback(async (text: string, categoryId: string, description?: string): Promise<string> => {
    try {
      const keywordData: Omit<Keyword, 'id' | 'createdAt' | 'updatedAt' | 'usageCount'> = {
        text,
        categoryId,
        description
      };
      
      const id = createKeyword(keywordData);
      
      if (store?.projectId) {
        await saveProject(store.projectId);
      }
      
      return id;
    } catch (err) {
      setError((err as Error).message);
      throw err;
    }
  }, [createKeyword, saveProject, store?.projectId]);

  return {
    // State
    store,
    loading,
    error,
    
    // Service
    service,
    
    // Computed values
    categories,
    keywords,
    usageStats,
    
    // Actions
    loadProject,
    saveProject,
    
    // GICS Importer compatibility methods
    addCategory,
    addKeyword,
    
    // Category actions
    createCategory,
    updateCategory,
    deleteCategory,
    
    // Keyword actions
    createKeyword,
    updateKeyword,
    deleteKeyword,
    
    // Node assignment actions
    assignKeywordToNode,
    unassignKeywordFromNode,
    getNodeKeywords,
    
    // Query actions
    getKeywordsByCategory,
    searchKeywords,
    
    // Utility actions
    refresh,
    clearError
  };
}
