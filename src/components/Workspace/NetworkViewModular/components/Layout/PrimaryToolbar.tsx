// Primary Toolbar Component

import React from 'react';
import { BrainCircuit, Settings, Menu } from 'lucide-react';
import { PrimaryToolbarProps, ViewMode } from '../../types/networkView.types';

export const PrimaryToolbar: React.FC<PrimaryToolbarProps> = ({
  projectName,
  mode,
  onModeChange,
  onAIToggle,
  onSettingsOpen,
  className = '',
}) => {
  return (
    <header 
      className={`
        bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm 
        border-b border-slate-200 dark:border-slate-700 
        px-4 py-3 flex items-center justify-between
        transition-colors duration-200
        ${className}
      `}
      data-testid="primary-toolbar"
    >
      {/* Left Section - Project Info */}
      <div className="flex items-center space-x-4">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
            <span className="text-white text-sm font-bold">
              {projectName.charAt(0).toUpperCase()}
            </span>
          </div>
          
          <div>
            <h1 className="text-lg font-semibold text-slate-800 dark:text-slate-200 truncate max-w-xs">
              {projectName}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {mode === 'interactive' ? 'Interactive Network' : 'Network Analysis'}
            </p>
          </div>
        </div>
        
        {/* Mode Toggle */}
        <div className="hidden sm:flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg p-1">
          <button
            onClick={() => onModeChange('interactive')}
            className={`
              px-3 py-1.5 text-sm font-medium rounded-md transition-all duration-200
              ${mode === 'interactive'
                ? 'bg-blue-500 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }
            `}
            data-testid="mode-interactive"
          >
            Interactive
          </button>
          <button
            onClick={() => onModeChange('analysis')}
            className={`
              px-3 py-1.5 text-sm font-medium rounded-md transition-all duration-200
              ${mode === 'analysis'
                ? 'bg-blue-500 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }
            `}
            data-testid="mode-analysis"
          >
            Analysis
          </button>
        </div>
      </div>

      {/* Right Section - Actions */}
      <div className="flex items-center space-x-2">
        {/* Mobile Mode Toggle */}
        <div className="sm:hidden">
          <select
            value={mode}
            onChange={(e) => onModeChange(e.target.value as ViewMode)}
            className="
              bg-slate-100 dark:bg-slate-800 border-0 rounded-lg px-3 py-2 text-sm
              text-slate-700 dark:text-slate-300 focus:ring-2 focus:ring-blue-500
            "
          >
            <option value="interactive">Interactive</option>
            <option value="analysis">Analysis</option>
          </select>
        </div>

        {/* AI Chat Button */}
        <button
          onClick={onAIToggle}
          className="
            flex items-center space-x-2 px-4 py-2 
            bg-gradient-to-r from-blue-500 to-purple-600 
            text-white rounded-lg font-medium
            hover:from-blue-600 hover:to-purple-700
            active:from-blue-700 active:to-purple-800
            transition-all duration-200 shadow-sm hover:shadow-md
            focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
          "
          data-testid="ai-toggle"
        >
          <BrainCircuit className="w-4 h-4" />
          <span className="hidden sm:inline">AI Chat</span>
        </button>

        {/* Settings Button */}
        <button
          onClick={onSettingsOpen}
          className="
            p-2 text-slate-600 dark:text-slate-400 
            hover:text-slate-800 dark:hover:text-slate-200
            hover:bg-slate-100 dark:hover:bg-slate-800
            rounded-lg transition-all duration-200
            focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
          "
          title="Settings"
          data-testid="settings-button"
        >
          <Settings className="w-5 h-5" />
        </button>

        {/* Mobile Menu Button */}
        <button
          className="
            sm:hidden p-2 text-slate-600 dark:text-slate-400 
            hover:text-slate-800 dark:hover:text-slate-200
            hover:bg-slate-100 dark:hover:bg-slate-800
            rounded-lg transition-all duration-200
            focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
          "
          title="Menu"
          data-testid="mobile-menu"
        >
          <Menu className="w-5 h-5" />
        </button>
      </div>
    </header>
  );
};

// Compact version for mobile
export const CompactToolbar: React.FC<PrimaryToolbarProps> = ({
  projectName,
  mode,
  onModeChange,
  onAIToggle,
  onSettingsOpen,
  className = '',
}) => {
  return (
    <header 
      className={`
        bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm 
        border-b border-slate-200 dark:border-slate-700 
        px-3 py-2 flex items-center justify-between
        ${className}
      `}
      data-testid="compact-toolbar"
    >
      {/* Project Name */}
      <div className="flex items-center space-x-2 min-w-0 flex-1">
        <div className="w-6 h-6 bg-gradient-to-br from-blue-500 to-purple-600 rounded flex items-center justify-center">
          <span className="text-white text-xs font-bold">
            {projectName.charAt(0).toUpperCase()}
          </span>
        </div>
        <span className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
          {projectName}
        </span>
      </div>

      {/* Actions */}
      <div className="flex items-center space-x-1">
        {/* Mode Indicator */}
        <span className="text-xs text-slate-500 dark:text-slate-400 px-2">
          {mode === 'interactive' ? 'Interactive' : 'Analysis'}
        </span>

        {/* AI Button */}
        <button
          onClick={onAIToggle}
          className="
            p-2 bg-blue-500 text-white rounded-lg
            hover:bg-blue-600 active:bg-blue-700
            transition-colors duration-200
          "
          data-testid="compact-ai-toggle"
        >
          <BrainCircuit className="w-4 h-4" />
        </button>

        {/* Settings */}
        <button
          onClick={onSettingsOpen}
          className="
            p-2 text-slate-600 dark:text-slate-400 
            hover:bg-slate-100 dark:hover:bg-slate-800
            rounded-lg transition-colors duration-200
          "
          data-testid="compact-settings"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};

export default PrimaryToolbar;
