import React from 'react';

interface MagicToolbarProps {
  useBulbMode: boolean;
  showAIEnhancementsPanel: boolean;
  showResponseStructurePanel: boolean;
  showEnhancedPromptPanel: boolean;
  onToggleAIEnhancements: () => void;
  onToggleResponseStructure: () => void;
  onToggleEnhancedPrompt: () => void;
  onCopyPrompt?: () => void;
}

const MagicToolbar: React.FC<MagicToolbarProps> = ({
  useBulbMode,
  showAIEnhancementsPanel,
  showResponseStructurePanel,
  showEnhancedPromptPanel,
  onToggleAIEnhancements,
  onToggleResponseStructure,
  onToggleEnhancedPrompt,
  onCopyPrompt
}) => {
  if (!useBulbMode) return null;

  return (
    <div className="relative overflow-hidden">
      {/* Modern Gradient Background Card */}
      <div className="bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 dark:from-indigo-500/20 dark:via-purple-500/20 dark:to-pink-500/20 backdrop-blur-sm border border-white/20 dark:border-gray-700/50 rounded-xl m-2 p-4 shadow-lg">
        
        {/* Header Section */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg shadow-md">
              <span className="text-white text-lg">✨</span>
            </div>
            <div>
              <h3 className="font-semibold text-gray-800 dark:text-gray-200 text-sm">Magic Tools</h3>
              <p className="text-xs text-gray-600 dark:text-gray-400">Enhanced AI capabilities</p>
            </div>
          </div>
          
          {/* Active Status Badge */}
          <div className="flex items-center space-x-1 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-2 py-1 rounded-full text-xs font-medium">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span>Active</span>
          </div>
        </div>

        {/* Enhanced Tool Buttons */}
        <div className="flex items-center gap-3">
          {/* Pepper Button (AI Enhancements) */}
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleAIEnhancements();
            }}
            className={`group relative p-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
              showAIEnhancementsPanel
                ? 'bg-gradient-to-br from-red-500 to-orange-500 text-white shadow-lg shadow-red-500/25'
                : 'bg-white/50 dark:bg-gray-800/50 hover:bg-gradient-to-br hover:from-red-500 hover:to-orange-500 text-gray-700 dark:text-gray-300 hover:text-white border border-gray-200/50 dark:border-gray-700/50 hover:border-transparent'
            }`}
            title="Pepper (AI Enhancements)"
          >
            <span className="text-xl group-hover:animate-bounce">🌶️</span>
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          </button>

          {/* Pickles Button (Response Structure) */}
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleResponseStructure();
            }}
            className={`group relative p-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
              showResponseStructurePanel
                ? 'bg-gradient-to-br from-blue-500 to-cyan-500 text-white shadow-lg shadow-blue-500/25'
                : 'bg-white/50 dark:bg-gray-800/50 hover:bg-gradient-to-br hover:from-blue-500 hover:to-cyan-500 text-gray-700 dark:text-gray-300 hover:text-white border border-gray-200/50 dark:border-gray-700/50 hover:border-transparent'
            }`}
            title="Pickles (Response Structure)"
          >
            <span className="text-xl group-hover:animate-bounce">🥒</span>
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          </button>

          {/* Charms Button (Magic) */}
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              onToggleEnhancedPrompt();
            }}
            className={`group relative p-3 rounded-xl transition-all duration-300 transform hover:scale-105 ${
              showEnhancedPromptPanel
                ? 'bg-gradient-to-br from-purple-500 to-pink-500 text-white shadow-lg shadow-purple-500/25'
                : 'bg-white/50 dark:bg-gray-800/50 hover:bg-gradient-to-br hover:from-purple-500 hover:to-pink-500 text-gray-700 dark:text-gray-300 hover:text-white border border-gray-200/50 dark:border-gray-700/50 hover:border-transparent'
            }`}
            title="Charms (Magic)"
          >
            <span className="text-xl group-hover:animate-bounce">🪄</span>
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-purple-500 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          </button>

          {/* Copy Prompt Button */}
          {onCopyPrompt && (
            <>
              {/* Elegant Divider */}
              <div className="w-px h-8 bg-gradient-to-b from-transparent via-gray-300 dark:via-gray-600 to-transparent mx-2"></div>
              
              <button
                onClick={onCopyPrompt}
                className="group relative p-3 rounded-xl transition-all duration-300 transform hover:scale-105 bg-white/50 dark:bg-gray-800/50 hover:bg-gradient-to-br hover:from-emerald-500 hover:to-teal-500 text-gray-700 dark:text-gray-300 hover:text-white border border-gray-200/50 dark:border-gray-700/50 hover:border-transparent"
                title="Copy Enhanced Prompt"
              >
                <span className="text-xl group-hover:animate-pulse">📋</span>
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              </button>
            </>
          )}
        </div>
        
        {/* Subtle Animation Background */}
        <div className="absolute inset-0 bg-gradient-to-r from-purple-500/5 via-transparent to-pink-500/5 animate-pulse rounded-xl pointer-events-none"></div>
      </div>
    </div>
  );
};

export default MagicToolbar;
