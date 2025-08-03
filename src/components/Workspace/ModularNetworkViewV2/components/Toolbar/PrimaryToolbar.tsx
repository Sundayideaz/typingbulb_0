import React from 'react';
import { Bot, RotateCcw } from 'lucide-react';
import ThemeToggle from '../../../../ThemeToggle';

interface PrimaryToolbarProps {
  onToggleAI: () => void;
  onReset: () => void;
  showAIPanel: boolean;
  isMobile: boolean;
}

/**
 * PrimaryToolbar - Main action toolbar for ModularNetworkView
 * 
 * Provides quick access to key functionality:
 * - AI panel toggle
 * - Prompt generation toggle  
 * - Network reset
 * - Mobile-responsive design
 */
export const PrimaryToolbar: React.FC<PrimaryToolbarProps> = ({
  onToggleAI,
  onReset,
  showAIPanel,
  isMobile,
}) => {
  return (
    <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-2">
      <div className="flex items-center justify-between">
        {/* Left side - Title */}
        <div className="flex items-center space-x-3">
          <h1 className={`font-semibold text-gray-900 dark:text-gray-100 ${isMobile ? 'text-lg' : 'text-xl'}`}>
            Network View
          </h1>
          <div className="text-xs text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-700 px-2 py-1 rounded">
            Modular V2
          </div>
        </div>

        {/* Right side - Actions */}
        <div className="flex items-center space-x-2">
          {/* AI Panel Toggle */}
          <button
            onClick={onToggleAI}
            className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors ${
              showAIPanel
                ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
            }`}
            title="Toggle AI Response Panel"
          >
            <Bot size={16} />
            {!isMobile && <span className="text-sm">AI</span>}
          </button>

          {/* Reset Button */}
          <button
            onClick={onReset}
            className="flex items-center space-x-2 px-3 py-2 rounded-lg bg-red-100 dark:bg-red-900 text-red-700 dark:text-red-300 hover:bg-red-200 dark:hover:bg-red-800 transition-colors"
            title="Reset Network"
          >
            <RotateCcw size={16} />
            {!isMobile && <span className="text-sm">Reset</span>}
          </button>

          {/* Theme Toggle */}
          <ThemeToggle size="sm" className="ml-2" />
        </div>
      </div>

      {/* Mobile indicator */}
      {isMobile && (
        <div className="mt-2 text-xs text-gray-500 dark:text-gray-400 text-center">
          Mobile View - Swipe for controls
        </div>
      )}
    </div>
  );
};
