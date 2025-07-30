import React, { useState } from 'react';
import { useKeywords } from '../../hooks/useKeywords';
import { 
  FolderOpen, 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Tag,
  AlertCircle,
  Loader2,
  Check
} from 'lucide-react';

interface KeywordCategoriesManagerV2Props {
  projectId: string;
  projectName: string;
  currentNodeKeywords?: string[]; // Optional: Keywords assigned to the current node
}

export const KeywordCategoriesManagerV2: React.FC<KeywordCategoriesManagerV2Props> = ({
  projectId,
  projectName,
  currentNodeKeywords = []
}) => {
  const {
    loading,
    error,
    categories,
    keywords,
    usageStats,
    createCategory,
    deleteCategory,
    createKeyword,
    deleteKeyword,
    getKeywordsByCategory,
    saveProject,
    clearError
  } = useKeywords(projectId);

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [showAddKeyword, setShowAddKeyword] = useState(false);

  // Form states
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDescription, setNewCategoryDescription] = useState('');
  const [newKeywordText, setNewKeywordText] = useState('');
  const [newKeywordDescription, setNewKeywordDescription] = useState('');
  const [newKeywordCategoryId, setNewKeywordCategoryId] = useState('');

  // Helper function to check if a keyword is assigned to the current node
  const isKeywordAssigned = (keywordText: string): boolean => {
    return currentNodeKeywords.includes(keywordText);
  };



  // Handle loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center space-x-3">
          <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
          <span className="text-lg text-slate-600 dark:text-slate-400">Loading keywords...</span>
        </div>
      </div>
    );
  }

  // Handle error state
  if (error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6 dark:bg-red-900/20 dark:border-red-800/30">
        <div className="flex items-center space-x-3">
          <AlertCircle className="w-6 h-6 text-red-600 dark:text-red-400" />
          <div>
            <h3 className="text-lg font-semibold text-red-800 dark:text-red-300">Error Loading Keywords</h3>
            <p className="text-red-600 dark:text-red-400">{error}</p>
            <button
              onClick={clearError}
              className="mt-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              Dismiss
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Filter keywords based on search and category
  const filteredKeywords = keywords.filter(keyword => {
    const matchesSearch = searchTerm === '' || 
      keyword.text.toLowerCase().includes(searchTerm.toLowerCase()) ||
      keyword.description?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCategory = selectedCategoryId === 'all' || keyword.categoryId === selectedCategoryId;
    
    return matchesSearch && matchesCategory;
  });

  // Handle create category
  const handleCreateCategory = async () => {
    if (!newCategoryName.trim()) return;

    try {
      createCategory({
        name: newCategoryName,
        description: newCategoryDescription,
        color: 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-300 dark:border-blue-800/30'
      });
      
      setNewCategoryName('');
      setNewCategoryDescription('');
      setShowAddCategory(false);
      
      // Auto-save
      await saveProject(projectId);
    } catch (err) {
      console.error('Failed to create category:', err);
    }
  };

  // Handle create keyword
  const handleCreateKeyword = async () => {
    if (!newKeywordText.trim() || !newKeywordCategoryId) return;

    try {
      createKeyword({
        text: newKeywordText,
        categoryId: newKeywordCategoryId,
        description: newKeywordDescription
      });
      
      setNewKeywordText('');
      setNewKeywordDescription('');
      setNewKeywordCategoryId('');
      setShowAddKeyword(false);
      
      // Auto-save
      await saveProject(projectId);
    } catch (err) {
      console.error('Failed to create keyword:', err);
    }
  };

  // Handle delete category
  const handleDeleteCategory = async (categoryId: string) => {
    if (!confirm('Are you sure you want to delete this category? Keywords will be moved to Universal Keywords.')) {
      return;
    }

    try {
      deleteCategory(categoryId);
      await saveProject(projectId);
    } catch (err) {
      console.error('Failed to delete category:', err);
    }
  };

  // Handle delete keyword
  const handleDeleteKeyword = async (keywordId: string) => {
    if (!confirm('Are you sure you want to delete this keyword?')) {
      return;
    }

    try {
      deleteKeyword(keywordId);
      await saveProject(projectId);
    } catch (err) {
      console.error('Failed to delete keyword:', err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <FolderOpen className="w-6 h-6 text-blue-600" />
            <div>
              <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200">
                {projectName} - Keywords V2
              </h2>
              <p className="text-slate-600 dark:text-slate-400 text-sm">
                New unified keyword management system
              </p>
            </div>
          </div>
          
          {usageStats && (
            <div className="text-right">
              <div className="text-2xl font-bold text-blue-600">{usageStats.totalKeywords}</div>
              <div className="text-sm text-slate-500">Total Keywords</div>
            </div>
          )}
        </div>
      </div>

      {/* Controls */}
      <div className="bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 p-6">
        <div className="flex flex-col lg:flex-row gap-4">
          {/* Search */}
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search keywords..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {/* Category Filter */}
          <div className="lg:w-48">
            <select
              value={selectedCategoryId}
              onChange={(e) => setSelectedCategoryId(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Categories</option>
              {categories.map(category => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          </div>

          {/* Action Buttons */}
          <div className="flex space-x-2">
            <button
              onClick={() => setShowAddCategory(true)}
              className="flex items-center space-x-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add Category</span>
            </button>
            
            <button
              onClick={() => setShowAddKeyword(true)}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add Keyword</span>
            </button>
          </div>
        </div>
      </div>

      {/* Categories Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Categories Section */}
        <div className="bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="p-6 border-b border-slate-200 dark:border-slate-700">
            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">Categories</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">Organize keywords into logical groups</p>
          </div>
          
          <div className="p-6 space-y-3">
            {categories.map(category => {
              const keywordCount = getKeywordsByCategory(category.id).length;
              
              return (
                <div
                  key={category.id}
                  className="flex items-center justify-between p-3 border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                >
                  <div className="flex items-center space-x-3">
                    <div className={`px-2 py-1 rounded text-xs font-medium ${category.color}`}>
                      {category.name}
                    </div>
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                      {keywordCount} keywords
                    </span>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => console.log('Edit category:', category.id)}
                      className="p-1 text-slate-400 hover:text-blue-600 transition-colors"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    
                    {category.name !== 'Universal Keywords' && (
                      <button
                        onClick={() => handleDeleteCategory(category.id)}
                        className="p-1 text-slate-400 hover:text-red-600 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Keywords Section */}
        <div className="bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700">
          <div className="p-6 border-b border-slate-200 dark:border-slate-700">
            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">Keywords</h3>
            <p className="text-sm text-slate-600 dark:text-slate-400">
              {filteredKeywords.length} of {keywords.length} keywords
            </p>
          </div>
          
          <div className="p-6 space-y-2 max-h-96 overflow-y-auto">
            {filteredKeywords.map(keyword => {
              const category = categories.find(cat => cat.id === keyword.categoryId);
              
              return (
                <div
                  key={keyword.id}
                  className={`flex items-center justify-between p-2 border rounded transition-colors ${
                    isKeywordAssigned(keyword.text) 
                      ? 'border-green-300 bg-green-50 dark:border-green-700 dark:bg-green-900/20 hover:bg-green-100 dark:hover:bg-green-900/30'
                      : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700/50'
                  }`}
                >
                  <div className="flex items-center space-x-3">
                    {isKeywordAssigned(keyword.text) ? (
                      <Check className="w-4 h-4 text-green-600 dark:text-green-400" />
                    ) : (
                      <Tag className="w-4 h-4 text-slate-400" />
                    )}
                    <div>
                      <div className="flex items-center space-x-2">
                        <span className={`text-sm font-medium ${
                          isKeywordAssigned(keyword.text)
                            ? 'text-green-800 dark:text-green-200'
                            : 'text-slate-800 dark:text-slate-200'
                        }`}>
                          {keyword.text}
                        </span>
                        {isKeywordAssigned(keyword.text) && (
                          <span className="text-xs bg-green-200 text-green-800 dark:bg-green-800 dark:text-green-200 px-1.5 py-0.5 rounded-full font-medium">
                            Assigned
                          </span>
                        )}
                      </div>
                      {category && (
                        <div className={`inline-block mt-1 px-1 py-0.5 rounded text-xs ${category.color}`}>
                          {category.name}
                        </div>
                      )}
                      <div className="text-xs text-slate-500 mt-1">
                        Used {keyword.usageCount} times
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => console.log('Edit keyword:', keyword.id)}
                      className="p-1 text-slate-400 hover:text-blue-600 transition-colors"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                    
                    <button
                      onClick={() => handleDeleteKeyword(keyword.id)}
                      className="p-1 text-slate-400 hover:text-red-600 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Add Category Modal */}
      {showAddCategory && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">
              Add New Category
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Category Name
                </label>
                <input
                  type="text"
                  value={newCategoryName}
                  onChange={(e) => setNewCategoryName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter category name..."
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Description (Optional)
                </label>
                <textarea
                  value={newCategoryDescription}
                  onChange={(e) => setNewCategoryDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter description..."
                  rows={3}
                />
              </div>
            </div>
            
            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setShowAddCategory(false)}
                className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateCategory}
                disabled={!newCategoryName.trim()}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Create Category
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Keyword Modal */}
      {showAddKeyword && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-slate-800 rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">
              Add New Keyword
            </h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Keyword Text
                </label>
                <input
                  type="text"
                  value={newKeywordText}
                  onChange={(e) => setNewKeywordText(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter keyword..."
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Category
                </label>
                <select
                  value={newKeywordCategoryId}
                  onChange={(e) => setNewKeywordCategoryId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select a category...</option>
                  {categories.map(category => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Description (Optional)
                </label>
                <textarea
                  value={newKeywordDescription}
                  onChange={(e) => setNewKeywordDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Enter description..."
                  rows={3}
                />
              </div>
            </div>
            
            <div className="flex justify-end space-x-3 mt-6">
              <button
                onClick={() => setShowAddKeyword(false)}
                className="px-4 py-2 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleCreateKeyword}
                disabled={!newKeywordText.trim() || !newKeywordCategoryId}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Create Keyword
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
