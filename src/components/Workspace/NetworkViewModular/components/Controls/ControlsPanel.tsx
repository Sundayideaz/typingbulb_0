// Controls Panel Component

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Settings, Search, Filter, Eye, EyeOff, Zap } from 'lucide-react';
import { ControlsPanelProps } from '../../types/networkView.types';
import { TokenLimitSelector } from './TokenLimitSelector';
import { ViewControls } from './ViewControls';
import { KeywordInput } from '../Input/KeywordInput';
import { SearchInput } from '../Input/SearchInput';
import { FilterControls } from '../Input/FilterControls';

export const ControlsPanel: React.FC<ControlsPanelProps> = ({
  isOpen,
  onToggle,
  mode,
  width,
  onResize,
  className = '',
}) => {
  const [activeTab, setActiveTab] = useState<'main' | 'search' | 'advanced'>('main');
  const [isResizing, setIsResizing] = useState(false);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsResizing(true);
    const startX = e.clientX;
    const startWidth = width;

    const handleMouseMove = (e: MouseEvent) => {
      const deltaX = e.clientX - startX;
      const newWidth = Math.max(280, Math.min(600, startWidth + deltaX));
      onResize(newWidth);
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  if (!isOpen) {
    return (
      <div className="w-12 bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 flex flex-col items-center py-4">
        <button
          onClick={onToggle}
          className="p-2 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
          title="Open Controls"
        >
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>
    );
  }

  return (
    <aside 
      className={`
        bg-white dark:bg-slate-800 border-r border-slate-200 dark:border-slate-700 
        flex flex-col relative transition-all duration-200
        ${className}
      `}
      style={{ width }}
      data-testid="controls-panel"
    >
      {/* Resize Handle */}
      <div
        className={`
          absolute top-0 right-0 w-1 h-full cursor-col-resize transition-colors z-10
          ${isResizing 
            ? 'bg-blue-500 dark:bg-blue-400' 
            : 'bg-slate-300 dark:bg-slate-600 hover:bg-blue-500 dark:hover:bg-blue-400'
          }
        `}
        onMouseDown={handleMouseDown}
        title="Drag to resize"
      />

      {/* Header */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-700">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
            Controls
          </h3>
          <button
            onClick={onToggle}
            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded transition-colors"
            title="Close Controls"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex space-x-1 bg-slate-100 dark:bg-slate-700 rounded-lg p-1">
          <button
            onClick={() => setActiveTab('main')}
            className={`
              flex-1 px-3 py-1.5 text-xs font-medium rounded-md transition-all duration-200
              ${activeTab === 'main'
                ? 'bg-white dark:bg-slate-600 text-slate-800 dark:text-slate-200 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }
            `}
          >
            Main
          </button>
          <button
            onClick={() => setActiveTab('search')}
            className={`
              flex-1 px-3 py-1.5 text-xs font-medium rounded-md transition-all duration-200
              ${activeTab === 'search'
                ? 'bg-white dark:bg-slate-600 text-slate-800 dark:text-slate-200 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }
            `}
          >
            Search
          </button>
          <button
            onClick={() => setActiveTab('advanced')}
            className={`
              flex-1 px-3 py-1.5 text-xs font-medium rounded-md transition-all duration-200
              ${activeTab === 'advanced'
                ? 'bg-white dark:bg-slate-600 text-slate-800 dark:text-slate-200 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
              }
            `}
          >
            Advanced
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === 'main' && (
          <div className="p-4 space-y-6">
            {/* Interactive Mode Controls */}
            {mode === 'interactive' && (
              <>
                {/* Keyword Input */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    <Zap className="w-4 h-4 inline mr-1" />
                    Keyword Activation
                  </label>
                  <KeywordInput />
                </div>

                {/* Token Limit Selector */}
                <div>
                  <TokenLimitSelector />
                </div>
              </>
            )}

            {/* View Controls */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
                <Eye className="w-4 h-4 inline mr-1" />
                View Options
              </label>
              <ViewControls />
            </div>
          </div>
        )}

        {activeTab === 'search' && (
          <div className="p-4 space-y-6">
            {/* Search Input */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                <Search className="w-4 h-4 inline mr-1" />
                Search Network
              </label>
              <SearchInput />
            </div>

            {/* Filter Controls */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                <Filter className="w-4 h-4 inline mr-1" />
                Filters
              </label>
              <FilterControls />
            </div>
          </div>
        )}

        {activeTab === 'advanced' && (
          <div className="p-4 space-y-6">
            {/* Advanced Settings */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
                <Settings className="w-4 h-4 inline mr-1" />
                Advanced Options
              </label>
              
              <div className="space-y-4">
                {/* Activation Mode */}
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-700 dark:text-slate-300">Activation Mode</span>
                  <select className="text-sm bg-slate-100 dark:bg-slate-700 border-0 rounded px-2 py-1">
                    <option value="single">Single</option>
                    <option value="multiple">Multiple</option>
                  </select>
                </div>

                {/* Debug Mode */}
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-700 dark:text-slate-300">Debug Mode</span>
                  <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-slate-300 dark:bg-slate-600">
                    <span className="inline-block h-4 w-4 transform rounded-full bg-white transition-transform translate-x-1" />
                  </button>
                </div>

                {/* Performance Mode */}
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-700 dark:text-slate-300">Performance Mode</span>
                  <select className="text-sm bg-slate-100 dark:bg-slate-700 border-0 rounded px-2 py-1">
                    <option value="balanced">Balanced</option>
                    <option value="performance">Performance</option>
                    <option value="quality">Quality</option>
                  </select>
                </div>

                {/* Auto-save */}
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-700 dark:text-slate-300">Auto-save</span>
                  <button className="relative inline-flex h-6 w-11 items-center rounded-full bg-blue-500">
                    <span className="inline-block h-4 w-4 transform rounded-full bg-white transition-transform translate-x-6" />
                  </button>
                </div>
              </div>
            </div>

            {/* Export Options */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
                Export Options
              </label>
              <div className="space-y-2">
                <button className="w-full text-left px-3 py-2 text-sm bg-slate-50 dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600 rounded-lg transition-colors">
                  Export as JSON
                </button>
                <button className="w-full text-left px-3 py-2 text-sm bg-slate-50 dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600 rounded-lg transition-colors">
                  Export as CSV
                </button>
                <button className="w-full text-left px-3 py-2 text-sm bg-slate-50 dark:bg-slate-700 hover:bg-slate-100 dark:hover:bg-slate-600 rounded-lg transition-colors">
                  Export as Image
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-700">
        <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
          <div>Mode: {mode}</div>
          <div>Panel: {Math.round(width)}px</div>
        </div>
      </div>
    </aside>
  );
};

export default ControlsPanel;
