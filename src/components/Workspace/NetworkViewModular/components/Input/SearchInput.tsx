// Search Input Component

import React, { useState, useRef, useEffect } from 'react';
import { Search, X, Filter, ArrowUpDown } from 'lucide-react';
import { SearchInputProps } from '../../types/networkView.types';
import { useNetworkViewState } from '../../hooks/useNetworkViewState';
import { debounce } from '../../utils/helpers';

export const SearchInput: React.FC<SearchInputProps> = ({
  placeholder = "Search companies, sectors, or connections...",
  className = '',
  onSearchResults,
}) => {
  const { state, actions } = useNetworkViewState();
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [showResults, setShowResults] = useState(false);
  const [sortBy, setSortBy] = useState<'relevance' | 'name' | 'type'>('relevance');
  const [filterType, setFilterType] = useState<'all' | 'companies' | 'sectors' | 'connections'>('all');
  const inputRef = useRef<HTMLInputElement>(null);
  const resultsRef = useRef<HTMLDivElement>(null);

  // Mock search function - in real app, this would query the network data
  const performSearch = (query: string) => {
    if (query.length < 2) {
      setSearchResults([]);
      setShowResults(false);
      return;
    }

    // Mock search results
    const mockResults = [
      { id: '1', name: 'Apple Inc.', type: 'company', sector: 'Technology', relevance: 0.95 },
      { id: '2', name: 'Microsoft Corporation', type: 'company', sector: 'Technology', relevance: 0.88 },
      { id: '3', name: 'Technology Sector', type: 'sector', companies: 150, relevance: 0.92 },
      { id: '4', name: 'Healthcare', type: 'sector', companies: 89, relevance: 0.75 },
      { id: '5', name: 'Apple-Microsoft Partnership', type: 'connection', strength: 0.7, relevance: 0.65 },
    ].filter(item => {
      const matchesQuery = item.name.toLowerCase().includes(query.toLowerCase());
      const matchesFilter = filterType === 'all' || item.type === filterType.slice(0, -1);
      return matchesQuery && matchesFilter;
    });

    // Sort results
    const sorted = mockResults.sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'type':
          return a.type.localeCompare(b.type);
        case 'relevance':
        default:
          return b.relevance - a.relevance;
      }
    });

    setSearchResults(sorted);
    setShowResults(sorted.length > 0);
    onSearchResults?.(sorted);
  };

  // Debounced search
  const debouncedSearch = debounce(performSearch, 300);

  useEffect(() => {
    debouncedSearch(state.searchTerm);
  }, [state.searchTerm, sortBy, filterType]);

  // Handle input change
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    actions.setSearchTerm(value);
  };

  // Handle result selection
  const handleResultSelect = (result: any) => {
    actions.setSearchTerm(result.name);
    actions.selectSearchResult(result);
    setShowResults(false);
    
    // Focus on the selected item in the network
    if (result.type === 'company') {
      actions.focusNode(result.id);
    } else if (result.type === 'sector') {
      actions.focusSector(result.id);
    }
  };

  // Clear search
  const handleClear = () => {
    actions.setSearchTerm('');
    actions.clearSearchResults();
    setSearchResults([]);
    setShowResults(false);
    inputRef.current?.focus();
  };

  // Click outside to close results
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        resultsRef.current &&
        !resultsRef.current.contains(event.target as Node) &&
        !inputRef.current?.contains(event.target as Node)
      ) {
        setShowResults(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Get result icon based on type
  const getResultIcon = (type: string) => {
    switch (type) {
      case 'company':
        return <div className="w-3 h-3 rounded-full bg-blue-500" />;
      case 'sector':
        return <div className="w-3 h-3 rounded-full bg-green-500" />;
      case 'connection':
        return <div className="w-3 h-3 rounded-full bg-purple-500" />;
      default:
        return <div className="w-3 h-3 rounded-full bg-slate-400" />;
    }
  };

  return (
    <div className={`space-y-3 ${className}`} data-testid="search-input">
      {/* Search Input */}
      <div className="relative">
        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
          <Search className="w-4 h-4 text-slate-400" />
        </div>
        
        <input
          ref={inputRef}
          type="text"
          value={state.searchTerm}
          onChange={handleInputChange}
          onFocus={() => {
            if (searchResults.length > 0) {
              setShowResults(true);
            }
          }}
          placeholder={placeholder}
          className="w-full pl-10 pr-10 py-2.5 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent placeholder-slate-400 dark:placeholder-slate-500 text-slate-900 dark:text-slate-100"
          data-testid="search-input-field"
        />

        {state.searchTerm && (
          <button
            type="button"
            onClick={handleClear}
            className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
            title="Clear search"
            data-testid="clear-search"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Search Controls */}
      <div className="flex space-x-2">
        {/* Filter Type */}
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value as any)}
          className="flex-1 px-2 py-1.5 text-xs bg-slate-100 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded focus:ring-1 focus:ring-blue-500"
          data-testid="search-filter"
        >
          <option value="all">All Types</option>
          <option value="companies">Companies</option>
          <option value="sectors">Sectors</option>
          <option value="connections">Connections</option>
        </select>

        {/* Sort By */}
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as any)}
          className="flex-1 px-2 py-1.5 text-xs bg-slate-100 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded focus:ring-1 focus:ring-blue-500"
          data-testid="search-sort"
        >
          <option value="relevance">Relevance</option>
          <option value="name">Name</option>
          <option value="type">Type</option>
        </select>
      </div>

      {/* Search Results */}
      {showResults && searchResults.length > 0 && (
        <div
          ref={resultsRef}
          className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-lg shadow-lg max-h-64 overflow-y-auto"
          data-testid="search-results"
        >
          <div className="p-2 border-b border-slate-200 dark:border-slate-700">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {searchResults.length} result{searchResults.length !== 1 ? 's' : ''} found
            </div>
          </div>
          
          {searchResults.map((result, index) => (
            <button
              key={result.id}
              type="button"
              onClick={() => handleResultSelect(result)}
              className="w-full px-3 py-2.5 text-left hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center space-x-3 transition-colors"
              data-testid={`search-result-${index}`}
            >
              {getResultIcon(result.type)}
              
              <div className="flex-1 min-w-0">
                <div className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                  {result.name}
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center space-x-2">
                  <span className="capitalize">{result.type}</span>
                  {result.sector && (
                    <>
                      <span>•</span>
                      <span>{result.sector}</span>
                    </>
                  )}
                  {result.companies && (
                    <>
                      <span>•</span>
                      <span>{result.companies} companies</span>
                    </>
                  )}
                  {result.strength && (
                    <>
                      <span>•</span>
                      <span>Strength: {Math.round(result.strength * 100)}%</span>
                    </>
                  )}
                </div>
              </div>
              
              <div className="text-xs text-slate-400">
                {Math.round(result.relevance * 100)}%
              </div>
            </button>
          ))}
        </div>
      )}

      {/* No Results */}
      {showResults && searchResults.length === 0 && state.searchTerm.length >= 2 && (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-lg p-4 text-center">
          <div className="text-sm text-slate-500 dark:text-slate-400">
            No results found for "{state.searchTerm}"
          </div>
          <div className="text-xs text-slate-400 dark:text-slate-500 mt-1">
            Try adjusting your search terms or filters
          </div>
        </div>
      )}

      {/* Search Stats */}
      {state.searchTerm && (
        <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
          <span>
            Searching in {filterType === 'all' ? 'all types' : filterType}
          </span>
          <span>
            Sorted by {sortBy}
          </span>
        </div>
      )}
    </div>
  );
};

export default SearchInput;
