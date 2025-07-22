import React from 'react';
import { KeywordCategory } from '../../../types';

interface KeywordCategorySelectorProps {
  categories: KeywordCategory[];
  selectedCategories: string[];
  onToggleCategory: (categoryId: string) => void;
}

export const KeywordCategorySelector: React.FC<KeywordCategorySelectorProps> = ({
  categories,
  selectedCategories,
  onToggleCategory
}) => {
  return (
    <div className="mb-4">
      <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
        Keyword Categories
      </label>
      <div className="space-y-2 max-h-48 overflow-y-auto border border-slate-300 dark:border-slate-600 rounded-md p-2">
        {categories.length === 0 ? (
          <div className="text-sm text-slate-500 dark:text-slate-400 p-2">
            No categories available
          </div>
        ) : (
          categories.map((category) => (
            <div key={category.id} className="flex items-center">
              <input
                type="checkbox"
                id={`category-${category.id}`}
                checked={selectedCategories.includes(category.id)}
                onChange={() => onToggleCategory(category.id)}
                className="h-4 w-4 text-indigo-600 focus:ring-indigo-500 border-slate-300 rounded"
              />
              <label
                htmlFor={`category-${category.id}`}
                className="ml-2 block text-sm text-slate-700 dark:text-slate-300"
                style={{ 
                  borderLeft: `3px solid ${category.color || '#6366f1'}`,
                  paddingLeft: '8px'
                }}
              >
                {category.name}
              </label>
            </div>
          ))
        )}
      </div>
      <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
        <span className="font-medium">Tip:</span> Assigning categories to nodes enables keyword activation through category relationships
      </div>
    </div>
  );
};
