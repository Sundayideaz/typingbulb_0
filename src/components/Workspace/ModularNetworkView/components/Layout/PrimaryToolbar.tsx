import React from 'react';
import { Menu, X, Search, Filter, Eye, EyeOff, Download, MessageSquare, BrainCircuit } from 'lucide-react';
import SettingsButton from '../../../Settings/SettingsButton';

interface PrimaryToolbarProps {
  currentProject: any;
  mode: 'analysis' | 'interactive';
  onModeChange: (mode: 'analysis' | 'interactive') => void;
  isMobileControlsOpen: boolean;
  onToggleMobileControls: () => void;
  showLabels: boolean;
  onToggleLabels: () => void;
  zoomLevel: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onExport?: () => void;
  onToggleSearch?: () => void;
  onToggleFilter?: () => void;
  showAIPanel: boolean;
  onToggleAIPanel: () => void;
  isMobile: boolean;
}

const PrimaryToolbar: React.FC<PrimaryToolbarProps> = ({
  currentProject,
  mode,
  onModeChange,
  isMobileControlsOpen,
  onToggleMobileControls,
  showLabels,
  onToggleLabels,
  zoomLevel,
  onZoomIn,
  onZoomOut,
  onExport,
  onToggleSearch,
  onToggleFilter,
  showAIPanel,
  onToggleAIPanel,
  isMobile
}) => {
  return (
    <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3">
      <div className="flex items-center justify-between">
        {/* Left side - Project info and mobile toggle */}
        <div className="flex items-center space-x-4">
          {isMobile && (
            <button
              onClick={onToggleMobileControls}
              className="p-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
              title={isMobileControlsOpen ? "Close Controls" : "Open Controls"}
            >
              {isMobileControlsOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          )}
          
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <span className="text-sm font-medium text-gray-900 dark:text-white">
              {currentProject?.name || 'No Project'}
            </span>
          </div>
        </div>

        {/* Center - Mode toggle */}
        <div className="flex items-center bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
          <button
            onClick={() => onModeChange('interactive')}
            className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${
              mode === 'interactive'
                ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow-sm'
                : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            Interactive
          </button>
          <button
            onClick={() => onModeChange('analysis')}
            className={`px-3 py-1 text-sm font-medium rounded-md transition-colors ${
              mode === 'analysis'
                ? 'bg-white dark:bg-gray-600 text-gray-900 dark:text-white shadow-sm'
                : 'text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white'
            }`}
          >
            Analysis
          </button>
        </div>

        {/* Right side - Action buttons */}
        <div className="flex items-center space-x-2">
          {/* Search button */}
          {onToggleSearch && (
            <button
              onClick={onToggleSearch}
              className="p-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
              title="Search"
            >
              <Search className="w-5 h-5" />
            </button>
          )}

          {/* Filter button */}
          {onToggleFilter && (
            <button
              onClick={onToggleFilter}
              className="p-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
              title="Filter"
            >
              <Filter className="w-5 h-5" />
            </button>
          )}

          {/* Labels toggle */}
          <button
            onClick={onToggleLabels}
            className="p-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
            title={showLabels ? "Hide Labels" : "Show Labels"}
          >
            {showLabels ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
          </button>

          {/* Zoom controls */}
          <div className="flex items-center space-x-1 bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
            <button
              onClick={onZoomOut}
              className="p-1 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 rounded"
              title="Zoom Out"
            >
              -
            </button>
            <span className="text-xs text-gray-600 dark:text-gray-300 min-w-[3rem] text-center">
              {Math.round(zoomLevel * 100)}%
            </span>
            <button
              onClick={onZoomIn}
              className="p-1 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 rounded"
              title="Zoom In"
            >
              +
            </button>
          </div>

          {/* Export button */}
          {onExport && (
            <button
              onClick={onExport}
              className="p-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
              title="Export"
            >
              <Download className="w-5 h-5" />
            </button>
          )}

          {/* AI Panel toggle */}
          <button
            onClick={onToggleAIPanel}
            className={`p-2 rounded-lg transition-colors ${
              showAIPanel
                ? 'bg-blue-100 dark:bg-blue-900 text-blue-600 dark:text-blue-400'
                : 'text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700'
            }`}
            title={showAIPanel ? "Hide AI Panel" : "Show AI Panel"}
          >
            <BrainCircuit className="w-5 h-5" />
          </button>

          {/* Settings */}
          <SettingsButton />
        </div>
      </div>
    </div>
  );
};

export default PrimaryToolbar;
