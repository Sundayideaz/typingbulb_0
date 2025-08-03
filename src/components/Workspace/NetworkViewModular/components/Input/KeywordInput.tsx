// Keyword Input Component

import React, { useState, useRef, useEffect } from 'react';
import { Search, Zap, X, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import { KeywordInputProps } from '../../types/networkView.types';
import { useNetworkViewState } from '../../hooks/useNetworkViewState';
import { debounce } from '../../utils/helpers';

export const KeywordInput: React.FC<KeywordInputProps> = ({
  placeholder = "Enter keyword to activate nodes...",
  className = '',
  onKeywordSubmit,
  showSuggestions = true,
}) => {
  const { state, actions } = useNetworkViewState();
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggestionsList, setShowSuggestionsList] = useState(false);
  const [selectedSuggestionIndex, setSelectedSuggestionIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const suggestionsRef = useRef<HTMLDivElement>(null);

  // Mock suggestions - in real app, this would come from API
  const mockSuggestions = [
    'artificial intelligence', 'machine learning', 'blockchain', 'fintech',
    'healthcare', 'renewable energy', 'cybersecurity', 'cloud computing',
    'e-commerce', 'biotechnology', 'robotics', 'quantum computing'
  ];

  // Debounced suggestion fetching
  const debouncedFetchSuggestions = debounce((query: string) => {
    if (query.length < 2) {
      setSuggestions([]);
      setShowSuggestionsList(false);
      return;
    }

    const filtered = mockSuggestions.filter(suggestion =>
      suggestion.toLowerCase().includes(query.toLowerCase())
    ).slice(0, 5);

    setSuggestions(filtered);
    setShowSuggestionsList(filtered.length > 0 && showSuggestions);
    setSelectedSuggestionIndex(-1);
  }, 300);

  useEffect(() => {
    debouncedFetchSuggestions(state.keyword);
  }, [state.keyword]);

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
      setShowSuggestionsList(false);
    }
  };

  // Handle suggestion selection
  const handleSuggestionSelect = (suggestion: string) => {
    actions.setKeyword(suggestion);
    actions.activateKeyword(suggestion);
    onKeywordSubmit?.(suggestion);
    setShowSuggestionsList(false);
    inputRef.current?.focus();
  };

  // Handle keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showSuggestionsList) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedSuggestionIndex(prev => 
          prev < suggestions.length - 1 ? prev + 1 : prev
        );
        break;
      case 'ArrowUp':
        e.preventDefault();
        setSelectedSuggestionIndex(prev => prev > 0 ? prev - 1 : -1);
        break;
      case 'Enter':
        e.preventDefault();
        if (selectedSuggestionIndex >= 0) {
          handleSuggestionSelect(suggestions[selectedSuggestionIndex]);
        } else {
          handleSubmit(e);
        }
        break;
      case 'Escape':
        setShowSuggestionsList(false);
        setSelectedSuggestionIndex(-1);
        break;
    }
  };

  // Clear input
  const handleClear = () => {
    actions.setKeyword('');
    actions.clearActivation();
    setShowSuggestionsList(false);
    inputRef.current?.focus();
  };

  // Click outside to close suggestions
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        suggestionsRef.current &&
        !suggestionsRef.current.contains(event.target as Node) &&
        !inputRef.current?.contains(event.target as Node)
      ) {
        setShowSuggestionsList(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Get status icon and color
  const getStatusIcon = () => {
    if (state.isProcessing) {
      return <Loader2 className="w-4 h-4 animate-spin text-blue-500" />;
    }
    if (state.lastActivationSuccess) {
      return <CheckCircle className="w-4 h-4 text-green-500" />;
    }
    if (state.lastActivationError) {
      return <AlertCircle className="w-4 h-4 text-red-500" />;
    }
    return <Zap className="w-4 h-4 text-slate-400" />;
  };

  return (
    <div className={`relative ${className}`} data-testid="keyword-input">
      <form onSubmit={handleSubmit} className="relative">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            {getStatusIcon()}
          </div>
          
          <input
            ref={inputRef}
            type="text"
            value={state.keyword}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            onFocus={() => {
              if (suggestions.length > 0) {
                setShowSuggestionsList(true);
              }
            }}
            placeholder={placeholder}
            className={`
              w-full pl-10 pr-10 py-2.5 text-sm
              bg-white dark:bg-slate-800
              border border-slate-200 dark:border-slate-600
              rounded-lg
              focus:ring-2 focus:ring-blue-500 focus:border-transparent
              placeholder-slate-400 dark:placeholder-slate-500
              text-slate-900 dark:text-slate-100
              transition-all duration-200
              ${state.isProcessing ? 'cursor-wait' : ''}
              ${state.lastActivationError ? 'border-red-300 focus:ring-red-500' : ''}
              ${state.lastActivationSuccess ? 'border-green-300 focus:ring-green-500' : ''}
            `}
            disabled={state.isProcessing}
            data-testid="keyword-input-field"
          />

          {state.keyword && (
            <button
              type="button"
              onClick={handleClear}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
              title="Clear"
              data-testid="clear-keyword"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Submit button for mobile */}
        <button
          type="submit"
          className="sr-only"
          disabled={!state.keyword.trim() || state.isProcessing}
        >
          Activate
        </button>
      </form>

      {/* Suggestions dropdown */}
      {showSuggestionsList && suggestions.length > 0 && (
        <div
          ref={suggestionsRef}
          className="absolute z-50 w-full mt-1 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded-lg shadow-lg max-h-60 overflow-y-auto"
          data-testid="suggestions-list"
        >
          {suggestions.map((suggestion, index) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => handleSuggestionSelect(suggestion)}
              className={`
                w-full px-4 py-2.5 text-left text-sm
                hover:bg-slate-50 dark:hover:bg-slate-700
                flex items-center space-x-2
                transition-colors duration-150
                ${index === selectedSuggestionIndex 
                  ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300' 
                  : 'text-slate-700 dark:text-slate-300'
                }
                ${index === 0 ? 'rounded-t-lg' : ''}
                ${index === suggestions.length - 1 ? 'rounded-b-lg' : ''}
              `}
              data-testid={`suggestion-${index}`}
            >
              <Search className="w-4 h-4 text-slate-400" />
              <span>{suggestion}</span>
            </button>
          ))}
        </div>
      )}

      {/* Status message */}
      {(state.lastActivationError || state.lastActivationSuccess) && (
        <div className="mt-2 text-xs">
          {state.lastActivationError && (
            <div className="text-red-600 dark:text-red-400 flex items-center space-x-1">
              <AlertCircle className="w-3 h-3" />
              <span>{state.lastActivationError}</span>
            </div>
          )}
          {state.lastActivationSuccess && (
            <div className="text-green-600 dark:text-green-400 flex items-center space-x-1">
              <CheckCircle className="w-3 h-3" />
              <span>Activated "{state.lastActivationSuccess}"</span>
            </div>
          )}
        </div>
      )}

      {/* Quick actions */}
      <div className="mt-3 flex flex-wrap gap-1">
        {['AI', 'fintech', 'healthcare', 'blockchain'].map((quickKeyword) => (
          <button
            key={quickKeyword}
            type="button"
            onClick={() => {
              actions.setKeyword(quickKeyword);
              actions.activateKeyword(quickKeyword);
              onKeywordSubmit?.(quickKeyword);
            }}
            className="px-2 py-1 text-xs bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-600 rounded transition-colors"
            disabled={state.isProcessing}
            data-testid={`quick-keyword-${quickKeyword}`}
          >
            {quickKeyword}
          </button>
        ))}
      </div>
    </div>
  );
};

export default KeywordInput;
