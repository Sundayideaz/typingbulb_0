import React from 'react';
import EnhancedPromptDisplay from '../../../NetworkView/EnhancedPromptDisplay';
import { MagicToolsInputs } from '../../../../utils/promptGenerator';

interface EnhancedPromptPanelProps {
  isVisible: boolean;
  onClose: () => void;
  keyword: string;
  networkState: any;
  generatedPrompt: string;
  useBulbMode: boolean;
  magicToolsInputs?: MagicToolsInputs;
}

const EnhancedPromptPanel: React.FC<EnhancedPromptPanelProps> = ({
  isVisible,
  onClose,
  keyword,
  networkState,
  generatedPrompt,
  useBulbMode,
  magicToolsInputs
}) => {
  if (!isVisible) return null;

  return (
    <div className="border-t border-slate-200 dark:border-slate-700 bg-yellow-50 dark:bg-yellow-900/20">
      <div className="p-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className={`text-sm font-medium ${
              useBulbMode 
                ? 'text-yellow-800 dark:text-yellow-200' 
                : 'text-slate-800 dark:text-slate-200'
            }`}>
              ✨ Magic Panel - Enhanced Prompt
            </span>
            <span className={`text-xs px-2 py-1 rounded ${
              useBulbMode 
                ? 'bg-yellow-200 dark:bg-yellow-800 text-yellow-800 dark:text-yellow-200' 
                : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
            }`}>
              {useBulbMode ? 'Salt Mode' : 'NoSalt Mode'}
            </span>
          </div>
          <button 
            onClick={onClose}
            className={`${
              useBulbMode 
                ? 'text-yellow-700 dark:text-yellow-300 hover:text-yellow-600 dark:hover:text-yellow-200' 
                : 'text-slate-700 dark:text-slate-300 hover:text-slate-600 dark:hover:text-slate-200'
            } transition-colors`}
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        </div>
        <EnhancedPromptDisplay 
          keyword={keyword}
          networkState={networkState}
          generatedPrompt={generatedPrompt}
          magicToolsInputs={magicToolsInputs}
        />
      </div>
    </div>
  );
};

export default EnhancedPromptPanel;
