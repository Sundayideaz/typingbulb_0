// Clean Keyword Input Component - No Duplicates

import React, { useState, useRef, useEffect } from 'react';
import { Search, X, Zap } from 'lucide-react';
import { KeywordInputProps } from '../../types/networkView.types';
import { useNetworkViewState } from '../../hooks/useNetworkViewState';
import { debounce } from '../../utils/helpers';

export const CleanKeywordInput: React.FC<KeywordInputProps> = ({
  placeholder = "Enter keyword to activate nodes...",
  className = '',
  onKeywordSubmit,
  showSuggestions = false, // Disabled by default to reduce clutter
}) => {
  const { state, actions } = useNetworkViewState();
  const [isActive, setIsActive] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Handle input change
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    actions.setKeyword(value);
  };

  // Handle form submission
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (state.keyword.trim()) {
      actions.activateKeyword(state.keyword.trim());
      onKeywordSubmit?.(state.keyword.trim());
      setIsActive(false);
    }
  };

  // Handle clear
  const handleClear = () => {
    actions.setKeyword('');
    inputRef.current?.focus();
  };

  // Handle focus/blur
  const handleFocus = () => setIsActive(true);
  const handleBlur = () => setIsActive(false);

  return (
    <div className={`relative ${className}`}>
      <form onSubmit={handleSubmit} className="relative">
        <div className={`
          relative flex items-center border rounded-lg transition-all duration-200
          ${isActive 
            ? 'border-blue-500 ring-2 ring-blue-500/20' 
            : 'border-slate-300 dark:border-slate-600'
          }
          ${state.isProcessing ? 'bg-blue-50 dark:bg-blue-900/10' : 'bg-white dark:bg-slate-700'}
        `}>
          
          {/* Search Icon */}
          <div className="pl-3 pr-2">
            <Search className={`w-4 h-4 transition-colors ${
              isActive ? 'text-blue-500' : 'text-slate-400'
            }`} />
          </div>

          {/* Input Field */}
          <input
            ref={inputRef}
            type="text"
            value={state.keyword}
            onChange={handleInputChange}
            onFocus={handleFocus}
            onBlur={handleBlur}
            placeholder={placeholder}
            disabled={state.isProcessing}
            className="flex-1 py-2 px-1 text-sm bg-transparent border-none outline-none placeholder-slate-400 dark:placeholder-slate-500 text-slate-900 dark:text-slate-100"
          />

          {/* Clear Button */}
          {state.keyword && (
            <button
              type="button"
              onClick={handleClear}
              className="p-1 mr-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded transition-colors"
              title="Clear"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={!state.keyword.trim() || state.isProcessing}
            className={`
              mr-2 px-3 py-1 text-xs font-medium rounded transition-all
              ${state.keyword.trim() && !state.isProcessing
                ? 'bg-blue-500 text-white hover:bg-blue-600 active:bg-blue-700'
                : 'bg-slate-200 dark:bg-slate-600 text-slate-400 cursor-not-allowed'
              }
            `}
          >
            {state.isProcessing ? (
              <div className="flex items-center space-x-1">
                <div className="w-3 h-3 border border-slate-300 border-t-transparent rounded-full animate-spin" />
                <span>Processing</span>
              </div>
            ) : (
              <div className="flex items-center space-x-1">
                <Zap className="w-3 h-3" />
                <span>Activate</span>
              </div>
            )}
          </button>
        </div>
      </form>

      {/* Current Activation Status - Only show if active */}
      {state.keyword && state.activatedNodes.length > 0 && (
        <div className="mt-2 p-2 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800/30 rounded-lg">
          <div className="flex items-center space-x-2 text-sm">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <span className="text-green-700 dark:text-green-300 font-medium">
              "{state.keyword}"
            </span>
            <span className="text-green-600 dark:text-green-400">
              {state.activatedNodes.length} nodes active
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default CleanKeywordInput;
