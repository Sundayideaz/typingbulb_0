// Clean Controls Panel Component - Streamlined Version with Token Limit

import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Zap, Settings, BarChart3 } from 'lucide-react';
import { TokenLimit } from '../../types/networkView.types';
import { CleanKeywordInput } from '../Input/CleanKeywordInput';

// Enhanced interface for clean controls panel
interface CleanControlsPanelProps {
  isOpen: boolean;
  onToggle: () => void;
  tokenLimit?: TokenLimit;
  onTokenLimitChange?: (limit: TokenLimit) => void;
  width: number;
  onResize: (width: number) => void;
  className?: string;
}

export const CleanControlsPanel: React.FC<CleanControlsPanelProps> = ({
  isOpen,
  onToggle,
  tokenLimit = 'quick',
  onTokenLimitChange,
  width,
  onResize,
  className = '',
}) => {
  const [isResizing, setIsResizing] = useState(false);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsResizing(true);
    const startX = e.clientX;
    const startWidth = width;

    const handleMouseMove = (e: MouseEvent) => {
      const deltaX = e.clientX - startX;
      const newWidth = Math.max(280, Math.min(500, startWidth + deltaX));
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
      data-testid="clean-controls-panel"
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

      {/* Simplified Header */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-700">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Zap className="w-4 h-4 text-blue-500" />
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              Network Controls
            </h3>
          </div>
          <button
            onClick={onToggle}
            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded transition-colors"
            title="Close Controls"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Content - Single Column Layout */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-4 space-y-6">
          
          {/* Keyword Input Section */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Zap className="w-3 h-3 text-slate-500" />
              <h4 className="text-xs font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                Activate Nodes
              </h4>
            </div>
            <CleanKeywordInput 
              value=""
              onChange={() => {}}
              onSubmit={() => {}}
              isProcessing={false}
              isTyping={false}
              placeholder="Type keyword..."
              className="w-full"
            />
          </div>

          {/* Token Limit Section - Moved from Toolbar */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <Settings className="w-3 h-3 text-slate-500" />
              <h4 className="text-xs font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                Response Detail
              </h4>
            </div>
            <div className="flex bg-slate-100 dark:bg-slate-700 rounded-lg p-1">
              {(['quick', 'detailed', 'comprehensive'] as TokenLimit[]).map((limit) => (
                <button
                  key={limit}
                  onClick={() => onTokenLimitChange?.(limit)}
                  className={`
                    flex-1 px-2 py-1.5 text-xs font-medium rounded transition-colors capitalize
                    ${tokenLimit === limit
                      ? 'bg-white dark:bg-slate-600 text-slate-800 dark:text-slate-200 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                    }
                  `}
                >
                  {limit}
                </button>
              ))}
            </div>
          </div>

          {/* Network Stats Section - Moved from Bottom Panel */}
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <BarChart3 className="w-3 h-3 text-slate-500" />
              <h4 className="text-xs font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                Network Stats
              </h4>
            </div>
            <div className="bg-slate-50 dark:bg-slate-700/50 rounded-lg p-3">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="text-center">
                  <div className="font-semibold text-slate-800 dark:text-slate-200">0</div>
                  <div className="text-slate-500 dark:text-slate-400">Nodes</div>
                </div>
                <div className="text-center">
                  <div className="font-semibold text-slate-800 dark:text-slate-200">0</div>
                  <div className="text-slate-500 dark:text-slate-400">Connections</div>
                </div>
                <div className="text-center col-span-2">
                  <div className="font-semibold text-green-600 dark:text-green-400">0</div>
                  <div className="text-slate-500 dark:text-slate-400">Active</div>
                </div>
              </div>
            </div>
          </div>

          {/* Display Controls - Simplified */}
          <div className="space-y-3">
            <h4 className="text-xs font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wide">
              Display
            </h4>
            <div className="space-y-2">
              <label className="flex items-center space-x-2 text-sm">
                <input type="checkbox" defaultChecked className="rounded" />
                <span className="text-slate-600 dark:text-slate-400">Show Labels</span>
              </label>
              <label className="flex items-center space-x-2 text-sm">
                <input type="checkbox" defaultChecked className="rounded" />
                <span className="text-slate-600 dark:text-slate-400">Show Inactive</span>
              </label>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-700">
            <button className="w-full px-3 py-2 text-sm text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-lg transition-colors">
              Reset Network
            </button>
          </div>

        </div>
      </div>
    </aside>
  );
};

export default CleanControlsPanel;
