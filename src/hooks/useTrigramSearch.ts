// React hook for trigram search in TypingBulb
import { useState, useCallback, useMemo } from 'react';
import { TrigramSearchService, SearchResult } from '../services/trigramSearchService';
import { useDebounce } from './useDebounce';

export interface UseTrigramSearchOptions {
  projectId: string;
  includeConnected?: boolean;
  minSimilarity?: number;
  maxResults?: number;
  debounceMs?: number;
}

export const useTrigramSearch = (options: UseTrigramSearchOptions) => {
  const {
    projectId,
    includeConnected = true,
    minSimilarity = 0.3,
    maxResults = 20,
    debounceMs = 300
  } = options;

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Debounce the search query
  const debouncedQuery = useDebounce(query, debounceMs);

  // Perform search
  const performSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim() || searchQuery.length < 2) {
      setResults([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const searchResults = includeConnected
        ? await TrigramSearchService.searchWithConnections(
            searchQuery,
            projectId,
            includeConnected,
            maxResults
          )
        : await TrigramSearchService.search(searchQuery, projectId, maxResults);

      // Filter by similarity threshold
      const filteredResults = searchResults.filter(
        r => r.similarityScore >= minSimilarity
      );

      setResults(filteredResults);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed');
      setResults([]);
    } finally {
      setIsLoading(false);
    }
  }, [projectId, includeConnected, maxResults, minSimilarity]);

  // Effect to trigger search when debounced query changes
  React.useEffect(() => {
    performSearch(debouncedQuery);
  }, [debouncedQuery, performSearch]);

  // Quick search for autocomplete
  const quickSearch = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) return [];
    
    try {
      return await TrigramSearchService.quickSearch(searchQuery, projectId);
    } catch (err) {
      console.error('Quick search failed:', err);
      return [];
    }
  }, [projectId]);

  // Clear search
  const clearSearch = useCallback(() => {
    setQuery('');
    setResults([]);
    setError(null);
  }, []);

  // Grouped results by type
  const groupedResults = useMemo(() => {
    const groups = {
      nodes: results.filter(r => r.type === 'node'),
      keywords: results.filter(r => r.type === 'keyword'),
      categories: results.filter(r => r.type === 'category'),
      connected: results.filter(r => r.type === 'connected')
    };

    return groups;
  }, [results]);

  return {
    // State
    query,
    results,
    isLoading,
    error,
    groupedResults,
    
    // Actions
    setQuery,
    quickSearch,
    clearSearch,
    
    // Computed
    hasResults: results.length > 0,
    isEmpty: !isLoading && results.length === 0 && query.length > 0
  };
};
