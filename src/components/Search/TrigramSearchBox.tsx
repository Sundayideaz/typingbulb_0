// Simple search component using trigram search
import React from 'react';
import { Search, X, Loader2 } from 'lucide-react';
import { useTrigramSearch } from '../../hooks/useTrigramSearch';

interface TrigramSearchBoxProps {
  projectId: string;
  onNodeSelect?: (nodeId: string) => void;
  placeholder?: string;
  className?: string;
}

export const TrigramSearchBox: React.FC<TrigramSearchBoxProps> = ({
  projectId,
  onNodeSelect,
  placeholder = "Search nodes, keywords, categories...",
  className = ""
}) => {
  const {
    query,
    results,
    isLoading,
    error,
    groupedResults,
    setQuery,
    clearSearch,
    hasResults,
    isEmpty
  } = useTrigramSearch({
    projectId,
    includeConnected: true,
    minSimilarity: 0.2,
    maxResults: 15
  });

  const handleNodeClick = (nodeId: string) => {
    onNodeSelect?.(nodeId);
    clearSearch();
  };

  return (
    <div className={`relative ${className}`}>
      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          className="w-full pl-10 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        
        {/* Loading/Clear Button */}
        <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
          {isLoading ? (
            <Loader2 className="w-4 h-4 animate-spin text-gray-400" />
          ) : query ? (
            <button
              onClick={clearSearch}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="w-4 h-4" />
            </button>
          ) : null}
        </div>
      </div>

      {/* Results Dropdown */}
      {(hasResults || isEmpty || error) && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-96 overflow-y-auto">
          
          {/* Error State */}
          {error && (
            <div className="p-3 text-red-600 text-sm">
              Search error: {error}
            </div>
          )}
          
          {/* Empty State */}
          {isEmpty && (
            <div className="p-3 text-gray-500 text-sm">
              No results found for "{query}"
            </div>
          )}
          
          {/* Results */}
          {hasResults && (
            <>
              {/* Direct Node Matches */}
              {groupedResults.nodes.length > 0 && (
                <div>
                  <div className="px-3 py-2 text-xs font-semibold text-gray-500 bg-gray-50 border-b">
                    NODES ({groupedResults.nodes.length})
                  </div>
                  {groupedResults.nodes.map((result) => (
                    <button
                      key={result.id}
                      onClick={() => handleNodeClick(result.id)}
                      className="w-full px-3 py-2 text-left hover:bg-blue-50 border-b border-gray-100 last:border-b-0"
                    >
                      <div className="font-medium text-gray-900">{result.name}</div>
                      {result.description && (
                        <div className="text-sm text-gray-500 truncate">
                          {result.description}
                        </div>
                      )}
                      <div className="text-xs text-blue-600">
                        {Math.round(result.similarityScore * 100)}% match
                      </div>
                    </button>
                  ))}
                </div>
              )}
              
              {/* Keyword Matches */}
              {groupedResults.keywords.length > 0 && (
                <div>
                  <div className="px-3 py-2 text-xs font-semibold text-gray-500 bg-gray-50 border-b">
                    VIA KEYWORDS ({groupedResults.keywords.length})
                  </div>
                  {groupedResults.keywords.map((result) => (
                    <button
                      key={`keyword-${result.id}`}
                      onClick={() => handleNodeClick(result.id)}
                      className="w-full px-3 py-2 text-left hover:bg-green-50 border-b border-gray-100 last:border-b-0"
                    >
                      <div className="font-medium text-gray-900">{result.name}</div>
                      <div className="text-xs text-green-600">
                        {Math.round(result.similarityScore * 100)}% keyword match
                      </div>
                    </button>
                  ))}
                </div>
              )}
              
              {/* Connected Matches */}
              {groupedResults.connected.length > 0 && (
                <div>
                  <div className="px-3 py-2 text-xs font-semibold text-gray-500 bg-gray-50 border-b">
                    CONNECTED NODES ({groupedResults.connected.length})
                  </div>
                  {groupedResults.connected.map((result) => (
                    <button
                      key={`connected-${result.id}`}
                      onClick={() => handleNodeClick(result.id)}
                      className="w-full px-3 py-2 text-left hover:bg-purple-50 border-b border-gray-100 last:border-b-0"
                    >
                      <div className="font-medium text-gray-900">{result.name}</div>
                      {result.connectionPath && (
                        <div className="text-sm text-gray-500 truncate">
                          {result.connectionPath}
                        </div>
                      )}
                      <div className="text-xs text-purple-600">
                        {Math.round(result.similarityScore * 100)}% via connection
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
};
