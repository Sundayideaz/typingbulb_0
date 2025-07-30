import { useState, useMemo } from 'react';
import { KeywordCategory, Keyword } from '../types';
import { PREDEFINED_COLORS } from '../constants';
import { getRandomColor } from '../utils';
import { Pencil, Trash2, Search, X, CheckSquare, Square } from 'lucide-react';

interface CategoryManagerProps {
  categories: KeywordCategory[];
  keywords: Keyword[];
  onAddCategory: (formData: { name: string; description: string; color: string }) => Promise<boolean>;
  onUpdateCategory: (categoryId: string, updates: Partial<KeywordCategory>) => Promise<boolean>;
  onDeleteCategory: (categoryId: string) => Promise<boolean>;
  onDeleteMultipleCategories?: (categoryIds: string[]) => Promise<boolean>;
  onDeleteEmptyCategories?: () => Promise<boolean>;
}

export function CategoryManager({ 
  categories, 
  keywords, 
  onAddCategory, 
  onUpdateCategory, 
  onDeleteCategory,
  onDeleteMultipleCategories,
  onDeleteEmptyCategories 
}: CategoryManagerProps) {
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDescription, setNewCategoryDescription] = useState('');
  const [newCategoryColor, setNewCategoryColor] = useState('');
  const [editingCategory, setEditingCategory] = useState<string | null>(null);
  const [editCategoryName, setEditCategoryName] = useState('');
  const [editCategoryDescription, setEditCategoryDescription] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [selectedCategories, setSelectedCategories] = useState<Set<string>>(new Set());
  const [isMultiSelectMode, setIsMultiSelectMode] = useState(false);

  const handleAddCategory = async () => {
    const success = await onAddCategory({
      name: newCategoryName,
      description: newCategoryDescription,
      color: newCategoryColor || getRandomColor(PREDEFINED_COLORS)
    });

    if (success) {
      setNewCategoryName('');
      setNewCategoryDescription('');
      setNewCategoryColor('');
      setShowAddCategory(false);
    }
  };

  const handleEditCategory = (category: KeywordCategory) => {
    setEditingCategory(category.id);
    setEditCategoryName(category.name);
    setEditCategoryDescription(category.description || '');
  };

  const handleSaveEdit = async () => {
    if (!editingCategory) return;

    const success = await onUpdateCategory(editingCategory, {
      name: editCategoryName.trim(),
      description: editCategoryDescription.trim() || undefined
    });

    if (success) {
      setEditingCategory(null);
      setEditCategoryName('');
      setEditCategoryDescription('');
    }
  };

  const handleCancelEdit = () => {
    setEditingCategory(null);
    setEditCategoryName('');
    setEditCategoryDescription('');
  };

  const handleDeleteCategory = async (categoryId: string) => {
    await onDeleteCategory(categoryId);
  };

  const handleToggleCategorySelection = (categoryId: string) => {
    const newSelected = new Set(selectedCategories);
    if (newSelected.has(categoryId)) {
      newSelected.delete(categoryId);
    } else {
      newSelected.add(categoryId);
    }
    setSelectedCategories(newSelected);
  };

  const handleSelectAllCategories = () => {
    if (selectedCategories.size === filteredCategories.length) {
      setSelectedCategories(new Set());
    } else {
      setSelectedCategories(new Set(filteredCategories.map(cat => cat.id)));
    }
  };

  const handleDeleteSelectedCategories = async () => {
    if (selectedCategories.size === 0) return;
    
    const categoryIds = Array.from(selectedCategories);
    const categoryNames = categoryIds.map(id => 
      categories.find(cat => cat.id === id)?.name || 'Unknown'
    ).join(', ');
    
    if (confirm(`Are you sure you want to delete ${categoryIds.length} categories: ${categoryNames}?`)) {
      let success = false;
      
      if (onDeleteMultipleCategories) {
        success = await onDeleteMultipleCategories(categoryIds);
      } else {
        // Fallback to individual deletions
        success = true;
        for (const categoryId of categoryIds) {
          const result = await onDeleteCategory(categoryId);
          if (!result) {
            success = false;
            break;
          }
        }
      }
      
      if (success) {
        setSelectedCategories(new Set());
        setIsMultiSelectMode(false);
      }
    }
  };

  const handleCancelMultiSelect = () => {
    setSelectedCategories(new Set());
    setIsMultiSelectMode(false);
  };

  const handleDeleteEmptyCategories = async () => {
    if (!onDeleteEmptyCategories) return;
    
    // Find empty categories
    const emptyCategories = categories.filter(category => {
      const keywordCount = keywords.filter(k => k.categoryId === category.id).length;
      return keywordCount === 0;
    });
    
    if (emptyCategories.length === 0) {
      alert('✅ No empty categories found!');
      return;
    }
    
    const categoryNames = emptyCategories.map(cat => cat.name).join(', ');
    
    if (confirm(`🧹 Delete ${emptyCategories.length} empty categories?\n\nCategories: ${categoryNames}\n\nThis action cannot be undone.`)) {
      const success = await onDeleteEmptyCategories();
      if (success) {
        console.log('✅ Successfully deleted empty categories');
      } else {
        alert('❌ Failed to delete empty categories. Please try again.');
      }
    }
  };

  const getCategoryKeywordCount = (categoryId: string) => {
    return keywords.filter(k => k.categoryId === categoryId).length;
  };

  // Filter categories based on search term
  const filteredCategories = useMemo(() => {
    if (!searchTerm.trim()) return categories;
    
    const term = searchTerm.toLowerCase();
    return categories.filter(category => {
      // Search in category name and description
      const matchesName = category.name.toLowerCase().includes(term);
      const matchesDescription = category.description?.toLowerCase().includes(term) || false;
      
      // Also search in associated keywords
      const categoryKeywords = keywords.filter(k => k.categoryId === category.id);
      const matchesKeywords = categoryKeywords.some(keyword => 
        keyword.text.toLowerCase().includes(term) ||
        keyword.description?.toLowerCase().includes(term)
      );
      
      return matchesName || matchesDescription || matchesKeywords;
    });
  }, [categories, keywords, searchTerm]);

  return (
    <div className="space-y-4">
      {/* Header with Search */}
      <div className="flex justify-between items-center">
        <div className="flex items-center space-x-4">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            Categories ({filteredCategories.length}{filteredCategories.length !== categories.length ? ` of ${categories.length}` : ''})
          </h3>
          {searchTerm && (
            <span className="text-sm text-gray-500 dark:text-gray-400">
              Filtered by: "{searchTerm}"
            </span>
          )}
        </div>
        <div className="flex items-center space-x-2">
          <button
            onClick={() => {
              setShowSearch(!showSearch);
              if (showSearch) {
                setSearchTerm('');
              }
            }}
            className="p-2 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100 transition-colors"
            title="Search categories"
          >
            <Search size={18} />
          </button>
          {!isMultiSelectMode ? (
            <>
              <button
                onClick={() => setIsMultiSelectMode(true)}
                className="px-3 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors text-sm"
                title="Select multiple categories for deletion"
              >
                Multi-Select
              </button>
              {onDeleteEmptyCategories && (
                <button
                  onClick={handleDeleteEmptyCategories}
                  className="px-3 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors text-sm"
                  title="Delete all categories with 0 keywords"
                >
                  🧹 Delete Empty
                </button>
              )}
              <button
                onClick={() => setShowAddCategory(!showAddCategory)}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                {showAddCategory ? 'Cancel' : 'Add Category'}
              </button>
            </>
          ) : (
            <>
              <button
                onClick={handleSelectAllCategories}
                className="px-3 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors text-sm"
                title="Select/Deselect all categories"
              >
                {selectedCategories.size === filteredCategories.length ? 'Deselect All' : 'Select All'}
              </button>
              <button
                onClick={handleDeleteSelectedCategories}
                disabled={selectedCategories.size === 0}
                className="px-3 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
                title={`Delete ${selectedCategories.size} selected categories`}
              >
                Delete ({selectedCategories.size})
              </button>
              <button
                onClick={handleCancelMultiSelect}
                className="px-3 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors text-sm"
              >
                Cancel
              </button>
            </>
          )}
        </div>
      </div>

      {/* Search Input */}
      {showSearch && (
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search className="h-4 w-4 text-gray-400" />
          </div>
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-10 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            placeholder="Search categories and keywords..."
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
      )}

      {/* Add Category Form */}
      {showAddCategory && (
        <div className="bg-gray-50 dark:bg-gray-800 p-4 rounded-lg space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Category Name
            </label>
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
              placeholder="Enter category name"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              Description (Optional)
            </label>
            <input
              type="text"
              value={newCategoryDescription}
              onChange={(e) => setNewCategoryDescription(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
              placeholder="Enter description"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Color
            </label>
            <div className="flex flex-wrap gap-2">
              {PREDEFINED_COLORS.map((color, index) => (
                <button
                  key={index}
                  onClick={() => setNewCategoryColor(color)}
                  className={`w-8 h-8 rounded-full border-2 ${color} ${
                    newCategoryColor === color ? 'ring-2 ring-blue-500' : ''
                  }`}
                />
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleAddCategory}
              disabled={!newCategoryName.trim()}
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Add Category
            </button>
            <button
              onClick={() => setShowAddCategory(false)}
              className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* Categories List */}
      <div className="space-y-2">
        {filteredCategories.length === 0 && searchTerm ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            <Search className="mx-auto h-12 w-12 mb-4 opacity-50" />
            <p className="text-lg font-medium">No categories found</p>
            <p className="text-sm">Try adjusting your search terms</p>
          </div>
        ) : (
          filteredCategories.map((category) => (
          <div
            key={category.id}
            className="flex items-center justify-between p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700"
          >
            <div className="flex items-center space-x-3 flex-1">
              {isMultiSelectMode && (
                <button
                  onClick={() => handleToggleCategorySelection(category.id)}
                  className="p-1 text-gray-600 dark:text-gray-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                  title={selectedCategories.has(category.id) ? 'Deselect category' : 'Select category'}
                >
                  {selectedCategories.has(category.id) ? (
                    <CheckSquare className="h-5 w-5 text-blue-600" />
                  ) : (
                    <Square className="h-5 w-5" />
                  )}
                </button>
              )}
              <span className={`px-3 py-1 rounded-full text-sm font-medium border ${category.color}`}>
                {category.name}
              </span>
              <div className="flex-1">
                {editingCategory === category.id ? (
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={editCategoryName}
                      onChange={(e) => setEditCategoryName(e.target.value)}
                      className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                    />
                    <input
                      type="text"
                      value={editCategoryDescription}
                      onChange={(e) => setEditCategoryDescription(e.target.value)}
                      className="w-full px-2 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100"
                      placeholder="Description"
                    />
                    <div className="flex gap-2">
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
                  <div>
                    <div className="text-sm text-gray-600 dark:text-gray-400">
                      {getCategoryKeywordCount(category.id)} keywords
                    </div>
                    {category.description && (
                      <div className="text-xs text-gray-500 dark:text-gray-500">
                        {category.description}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
            
            {editingCategory !== category.id && !isMultiSelectMode && (
              <div className="flex gap-2">
                <button
                  onClick={() => handleEditCategory(category)}
                  className="p-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                  title="Edit category"
                >
                  <Pencil className="h-3 w-3" />
                </button>
                <button
                  onClick={() => handleDeleteCategory(category.id)}
                  className="p-1 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
                  title="Delete category"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>
          ))
        )}
      </div>

      {categories.length === 0 && !searchTerm && (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          No categories yet. Add your first category to get started.
        </div>
      )}
    </div>
  );
}
