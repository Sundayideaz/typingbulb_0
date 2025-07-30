import React, { useRef, useCallback, memo } from 'react';

interface KeywordInputProps {
  keyword: string;
  isProcessing: boolean;
  isTyping: boolean;
  onKeywordChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onKeywordActivation: () => void;
  className?: string;
}

// Create the component with explicit props to avoid re-renders
const KeywordInput = memo(({ 
  keyword,
  isProcessing,
  isTyping,
  onKeywordChange,
  onKeywordActivation,
  className = ''
}: KeywordInputProps) => {
  // Use a ref to maintain the input element reference
  const inputRef = useRef<HTMLInputElement>(null);
  
  // Handle Enter key press with useCallback to maintain reference stability
  const handleKeyPress = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      onKeywordActivation();
    }
  }, [onKeywordActivation]);

  // Focus the input when the component mounts or updates
  const focusInput = useCallback(() => {
    // Use requestAnimationFrame to ensure the focus happens after rendering
    requestAnimationFrame(() => {
      if (inputRef.current && document.activeElement !== inputRef.current) {
        inputRef.current.focus();
      }
    });
  }, []);

  // Call focusInput when needed
  React.useEffect(() => {
    if (inputRef.current && !isProcessing) {
      focusInput();
    }
  }, [focusInput, isProcessing]);

  return (
    <div className={`relative ${className}`}>
      <input
        ref={inputRef}
        type="text"
        value={keyword}
        onChange={onKeywordChange}
        onKeyPress={handleKeyPress}
        placeholder="Type keywords to activate nodes..."
        className="w-full px-4 py-3 bg-slate-800/90 backdrop-blur-sm border border-slate-600 text-white placeholder-slate-400 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
      />
      {(isProcessing || isTyping) && keyword.trim() && (
        <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
          <div className="w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
        </div>
      )}
    </div>
  );
});

export default KeywordInput;