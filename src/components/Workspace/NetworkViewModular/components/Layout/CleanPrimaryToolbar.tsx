// Clean Primary Toolbar Component - Reduced Clutter

import React from 'react';
import { Brain, Settings, BarChart3 } from 'lucide-react';
import { ViewMode, TokenLimit } from '../../types/networkView.types';
import { TokenLimitSelector } from '../Controls/TokenLimitSelector';

// Custom interface for clean toolbar
interface CleanPrimaryToolbarProps {
  project: { name: string };
  mode: ViewMode;
  onModeChange: (mode: ViewMode) => void;
  tokenLimit: TokenLimit;
  onTokenLimitChange: (limit: TokenLimit) => void;
  showAIPanel: boolean;
  onAIToggle: () => void;
  onSettingsOpen: () => void;
  className?: string;
}

export const CleanPrimaryToolbar: React.FC<CleanPrimaryToolbarProps> = ({
  project,
  mode,
  onModeChange,
  tokenLimit,
  onTokenLimitChange,
  showAIPanel,
  onAIToggle,
  onSettingsOpen,
  className = '',
}) => {
  return (
    <header className={`
      bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 
      px-4 py-3 flex items-center justify-between
      ${className}
    `}>
      
      {/* Left Section - Project Info (Simplified) */}
      <div className="flex items-center space-x-3">
        <div className="flex items-center space-x-2">
          <div className="p-1.5 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg">
            <BarChart3 className="w-4 h-4 text-white" />
          </div>
          <div>
            <h1 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              {project.name}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Interactive Network
            </p>
          </div>
        </div>
      </div>

      {/* Center Section - Mode Toggle (Simplified) */}
      <div className="flex items-center space-x-2">
        <div className="flex bg-slate-100 dark:bg-slate-700 rounded-lg p-1">
          <button
            onClick={() => onModeChange('interactive')}
            className={`
              px-3 py-1.5 text-xs font-medium rounded transition-colors
              ${mode === 'interactive'
                ? 'bg-white dark:bg-slate-600 text-slate-800 dark:text-slate-200 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }
            `}
          >
            Interactive
          </button>
          <button
            onClick={() => onModeChange('analysis')}
            className={`
              px-3 py-1.5 text-xs font-medium rounded transition-colors
              ${mode === 'analysis'
                ? 'bg-white dark:bg-slate-600 text-slate-800 dark:text-slate-200 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }
            `}
          >
            Analysis
          </button>
        </div>
      </div>

      {/* Right Section - Controls (Simplified) */}
      <div className="flex items-center space-x-3">
        
        {/* Token Limit Selector */}
        <TokenLimitSelector
          value={tokenLimit}
          onChange={onTokenLimitChange}
          className="hidden sm:block"
        />

        {/* AI Panel Toggle */}
        <button
          onClick={onAIToggle}
          className={`
            flex items-center space-x-2 px-3 py-1.5 text-xs font-medium rounded-lg transition-all
            ${showAIPanel
              ? 'bg-blue-500 text-white shadow-lg'
              : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-600'
            }
          `}
          title={showAIPanel ? 'Close AI Panel' : 'Open AI Panel'}
        >
          <Brain className="w-4 h-4" />
          <span className="hidden sm:inline">AI</span>
        </button>

        {/* Settings */}
        <button
          onClick={onSettingsOpen}
          className="p-1.5 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
          title="Settings"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};

export default CleanPrimaryToolbar;
