import { useState, useCallback, useEffect, useMemo } from 'react';
import { KeywordCategory, Keyword } from '../types';
import { getFirstAvailableCategory } from '../utils';
import { Pencil, Trash2, Search, X, Filter } from 'lucide-react';

interface KeywordManagerProps {
  keywords: Keyword[];
  categories: KeywordCategory[];
  onAddKeyword: (formData: { text: string; description: string; categoryId: string }) => Promise<boolean>;
  onAddMultipleKeywords: (keywordsText: string, categoryId: string) => Promise<boolean>;
  onUpdateKeyword: (keywordId: string, updates: Partial<Keyword>) => Promise<boolean>;
  onDeleteKeyword: (keywordId: string) => Promise<boolean>;
}

export function KeywordManager({ 
  keywords, 
  categories, 
  onAddKeyword, 
  onAddMultipleKeywords, 
  onUpdateKeyword, 
  onDeleteKeyword 
}: KeywordManagerProps) {
  const [showAddKeyword, setShowAddKeyword] = useState(false);
  const [isMultipleMode, setIsMultipleMode] = useState(false);
  const [newKeyword, setNewKeyword] = useState('');
  const [newKeywords, setNewKeywords] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [selectedCategoryForKeyword, setSelectedCategoryForKeyword] = useState('');
  const [editingKeyword, setEditingKeyword] = useState<string | null>(null);
  const [editKeywordText, setEditKeywordText] = useState('');
  const [editKeywordDescription, setEditKeywordDescription] = useState('');
  const [editKeywordCategory, setEditKeywordCategory] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState('all');



  // Auto-update selected category when categories change

  useEffect(() => {
    if (!selectedCategoryForKeyword || !categories.some(cat => cat.id === selectedCategoryForKeyword)) {
      const firstCategory = getFirstAvailableCategory(categories);
      if (firstCategory) {
        setSelectedCategoryForKeyword(firstCategory);
      }
    }
  }, [categories, selectedCategoryForKeyword]);

  // Filter and search keywords
  const filteredKeywords = useMemo(() => {
    let filtered = keywords;

    // Filter by category
    if (selectedCategoryFilter !== 'all') {
      filtered = filtered.filter(keyword => keyword.categoryId === selectedCategoryFilter);
    }

    // Filter by search term
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(keyword => {
        const matchesText = keyword.text.toLowerCase().includes(term);
        const matchesDescription = keyword.description?.toLowerCase().includes(term) || false;
        
        // Also search in category name
        const category = categories.find(cat => cat.id === keyword.categoryId);
        const matchesCategory = category?.name.toLowerCase().includes(term) || false;
        
        return matchesText || matchesDescription || matchesCategory;
      });
    }

    return filtered;
  }, [keywords, selectedCategoryFilter, searchTerm, categories]);

  // Group filtered keywords by category
  const keywordsByCategory = useMemo(() => {
    const grouped: Record<string, Keyword[]> = {};
    
    filteredKeywords.forEach(keyword => {
      if (!grouped[keyword.categoryId]) {
        grouped[keyword.categoryId] = [];
      }
      grouped[keyword.categoryId].push(keyword);
    });
    
    return grouped;
  }, [filteredKeywords]);

  const handleAddKeyword = async () => {
    if (isMultipleMode) {
      const success = await onAddMultipleKeywords(newKeywords, selectedCategoryForKeyword);
      if (success) {
        setNewKeywords('');
        setShowAddKeyword(false);
      }
    } else {
      const success = await onAddKeyword({
        text: newKeyword,
        description: newDescription,
        categoryId: selectedCategoryForKeyword
      });
      if (success) {
        setNewKeyword('');
        setNewDescription('');
        setShowAddKeyword(false);
      }
    }
  };

  const handleEditKeyword = (keyword: Keyword) => {
    setEditingKeyword(keyword.id);
    setEditKeywordText(keyword.text);
    setEditKeywordDescription(keyword.description || '');
    setEditKeywordCategory(keyword.categoryId);
  };

  const handleSaveEdit = async () => {
    if (!editingKeyword) return;

    const success = await onUpdateKeyword(editingKeyword, {
      text: editKeywordText.trim(),
      description: editKeywordDescription.trim() || undefined,
      categoryId: editKeywordCategory
    });

    if (success) {
      setEditingKeyword(null);
      setEditKeywordText('');
      setEditKeywordDescription('');
      setEditKeywordCategory('');
    }
  };

  const handleCancelEdit = () => {
    setEditingKeyword(null);
    setEditKeywordText('');
    setEditKeywordDescription('');
    setEditKeywordCategory('');
  };

  const getCategoryName = useCallback((categoryId: string) => {
    return categories.find(c => c.id === categoryId)?.name || 'Unknown Category';
  }, [categories]);

  const getCategoryColor = useCallback((categoryId: string) => {
    return categories.find(c => c.id === categoryId)?.color || 'bg-gray-100 text-gray-800';
  }, [categories]);



  return (
    <div className="space-y-4">
      {/* Header with Search and Filter */}
      <div className="flex justify-between items-center">
        <div className="flex items-center space-x-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            Keywords ({filteredKeywords.length}{filteredKeywords.length !== keywords.length ? ` of ${keywords.length}` : ''})
          </h3>
          {(searchTerm || selectedCategoryFilter !== 'all') && (
            <span className="text-sm text-gray-500 dark:text-gray-400">
              {searchTerm && `Search: "${searchTerm}"`}
              {searchTerm && selectedCategoryFilter !== 'all' && ' • '}
              {selectedCategoryFilter !== 'all' && `Category: ${getCategoryName(selectedCategoryFilter)}`}
            </span>
          )}
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => {
              setShowSearch(!showSearch);
              if (showSearch) {
                setSearchTerm('');
                setSelectedCategoryFilter('all');
              }
            }}
            className="p-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
            title="Search and filter keywords"
          >
            <Search size={18} />
          </button>
          <button
            onClick={() => setShowAddKeyword(!showAddKeyword)}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            {showAddKeyword ? 'Cancel' : 'Add Keywords'}
          </button>
        </div>
      </div>

      {/* Search and Filter Controls */}
      {showSearch && (
        <div className="space-y-3">
          {/* Search Input */}
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-gray-400" />
            </div>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-10 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
              placeholder="Search keywords, descriptions, or categories..."
              autoFocus
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-gray-400 hover:text-gray-600 dark:hover:text-gray-300"
              >
                <X size={16} />
              </button>
            )}
          </div>
          
          {/* Category Filter */}
          <div className="flex items-center space-x-3">
            <Filter className="h-4 w-4 text-gray-500" />
            <select
              value={selectedCategoryFilter}
              onChange={(e) => setSelectedCategoryFilter(e.target.value)}
              className="px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent"
            >
              <option value="all">All Categories ({keywords.length})</option>
              {categories.map(category => {
                const count = keywords.filter(k => k.categoryId === category.id).length;
                return (
                  <option key={category.id} value={category.id}>
                    {category.name} ({count})
                  </option>
                );
              })}
            </select>
            {selectedCategoryFilter !== 'all' && (
              <button
                onClick={() => setSelectedCategoryFilter('all')}
                className="text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-300"
              >
                Clear filter
              </button>
            )}
          </div>
        </div>
      )}

      {/* Add Keywords Form */}
      {showAddKeyword && (
        <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg space-y-3">
          <div className="flex gap-4 mb-3">
            <label className="flex items-center">
              <input
                type="radio"
                checked={!isMultipleMode}
                onChange={() => setIsMultipleMode(false)}
                className="mr-2"
              />
              Single Keyword
            </label>
            <label className="flex items-center">
              <input
                type="radio"
                checked={isMultipleMode}
                onChange={() => setIsMultipleMode(true)}
                className="mr-2"
              />
              Multiple Keywords
            </label>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Category
            </label>
            <select
              value={selectedCategoryForKeyword}
              onChange={(e) => setSelectedCategoryForKeyword(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
            >
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          {isMultipleMode ? (
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Keywords (comma-separated)
              </label>
              <textarea
                value={newKeywords}
                onChange={(e) => setNewKeywords(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                placeholder="keyword1, keyword2, keyword3"
                rows={3}
              />
            </div>
          ) : (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Keyword
                </label>
                <input
                  type="text"
                  value={newKeyword}
                  onChange={(e) => setNewKeyword(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                  placeholder="Enter keyword"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Description (Optional)
                </label>
                <input
                  type="text"
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                  placeholder="Enter description"
                />
              </div>
            </>
          )}

          <div className="flex gap-2">
            <button
              onClick={handleAddKeyword}
              disabled={isMultipleMode ? !newKeywords.trim() : !newKeyword.trim()}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Add {isMultipleMode ? 'Keywords' : 'Keyword'}
            </button>
            <button
              onClick={() => setShowAddKeyword(false)}
              className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Keywords by Category */}
      <div className="space-y-4">
        {/* No results message */}
        {filteredKeywords.length === 0 && (searchTerm || selectedCategoryFilter !== 'all') && (
          <div className="text-center py-12 text-gray-500 dark:text-gray-400">
            <Search className="mx-auto h-16 w-16 mb-4 opacity-50" />
            <p className="text-xl font-medium mb-2">No keywords found</p>
            <p className="text-sm mb-4">
              {searchTerm && selectedCategoryFilter !== 'all' 
                ? `No keywords match "${searchTerm}" in ${getCategoryName(selectedCategoryFilter)}`
                : searchTerm 
                ? `No keywords match "${searchTerm}"`
                : `No keywords in ${getCategoryName(selectedCategoryFilter)}`
              }
            </p>
            <button
              onClick={() => {
                setSearchTerm('');
                setSelectedCategoryFilter('all');
              }}
              className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
            >
              Clear filters
            </button>
          </div>
        )}

        {/* Display orphaned keywords (keywords without a valid category) */}
        {(() => {
          const orphanedKeywords = filteredKeywords.filter(keyword => 
            !categories.some(cat => cat.id === keyword.categoryId)
          );
          
          if (orphanedKeywords.length > 0) {
            return (
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="px-3 py-1 rounded-full text-sm font-medium border bg-red-50 text-red-800 border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800/30">
                    Orphaned Keywords ({orphanedKeywords.length})
                  </span>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                  {orphanedKeywords.map((keyword) => (
                    <div
                      key={keyword.id}
                      className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700 rounded border border-red-200 dark:border-red-800/30"
                    >
                      <div className="flex flex-col">
                        <span className="font-medium">{keyword.text}</span>
                        {keyword.description && (
                          <span className="text-xs text-gray-500 dark:text-gray-400">{keyword.description}</span>
                        )}
                        <span className="text-xs text-gray-500 dark:text-gray-400">
                          Used {keyword.usageCount || 0} times
                        </span>
                      </div>
                      <div className="flex space-x-1">
                        <button
                          onClick={() => handleEditKeyword(keyword)}
                          className="p-1 text-blue-600 hover:bg-blue-100 rounded"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => onDeleteKeyword(keyword.id)}
                          className="p-1 text-red-600 hover:bg-red-100 rounded"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          }
          return null;
        })()}
        
        {/* Display categorized keywords */}
        {categories
          .filter(category => keywordsByCategory[category.id] && keywordsByCategory[category.id].length > 0)
          .map((category) => {
            const categoryKeywords = keywordsByCategory[category.id] || [];
          
          return (
            <div key={category.id} className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
              <div className="flex items-center justify-between mb-3">
                <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getCategoryColor(category.id)}`}>
                  {getCategoryName(category.id)} ({categoryKeywords.length})
                </span>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                {categoryKeywords.map((keyword) => (
                  <div
                    key={keyword.id}
                    className="flex items-center justify-between p-2 bg-gray-50 dark:bg-gray-700 rounded border"
                  >
                    {editingKeyword === keyword.id ? (
                      <div className="flex-1 space-y-2">
                        <input
                          type="text"
                          value={editKeywordText}
                          onChange={(e) => setEditKeywordText(e.target.value)}
                          className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                        />
                        <input
                          type="text"
                          value={editKeywordDescription}
                          onChange={(e) => setEditKeywordDescription(e.target.value)}
                          className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                          placeholder="Description"
                        />
                        <select
                          value={editKeywordCategory}
                          onChange={(e) => setEditKeywordCategory(e.target.value)}
                          className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                        >
                          {categories.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                              {cat.name}
                            </option>
                          ))}
                        </select>
                        <div className="flex gap-1">
                          <button
                            onClick={handleSaveEdit}
                            className="px-2 py-1 text-xs bg-green-600 text-white rounded hover:bg-green-700"
                          >
                            Save
                          </button>
                          <button
                            onClick={handleCancelEdit}
                            className="px-2 py-1 text-xs bg-gray-600 text-white rounded hover:bg-gray-700"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex-1">
                          <div className="text-sm font-medium text-gray-900 dark:text-gray-100">
                            {keyword.text}
                          </div>
                          {keyword.description && (
                            <div className="text-xs text-gray-500 dark:text-gray-400">
                              {keyword.description}
                            </div>
                          )}
                          <div className="text-xs text-gray-400 dark:text-gray-500">
                            Used {keyword.usageCount} times
                          </div>
                        </div>
                        <div className="flex gap-1">
                          <button
                            onClick={() => handleEditKeyword(keyword)}
                            className="p-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                            title="Edit keyword"
                          >
                            <Pencil className="h-3 w-3" />
                          </button>
                          <button
                            onClick={() => onDeleteKeyword(keyword.id)}
                            className="p-1 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
                            title="Delete keyword"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {keywords.length === 0 && !searchTerm && selectedCategoryFilter === 'all' && (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          No keywords yet. Add your first keyword to get started.
        </div>
      )}
    </div>
  );
}
