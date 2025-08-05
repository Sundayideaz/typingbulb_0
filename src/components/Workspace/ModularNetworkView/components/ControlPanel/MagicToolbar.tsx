import React from 'react';
import { Zap, Layers, Wand2, Copy, Package } from 'lucide-react';

interface MagicToolbarProps {
  useBulbMode: boolean;
  showAIEnhancementsPanel: boolean;
  showResponseStructurePanel: boolean;
  showEnhancedPromptPanel: boolean;
  onToggleAIEnhancements: () => void;
  onToggleResponseStructure: () => void;
  onToggleEnhancedPrompt: () => void;
  onCopyPrompt?: () => void;
  onHideAll?: () => void;
  setUseBulbMode?: (mode: boolean) => void;
}

const MagicToolbar: React.FC<MagicToolbarProps> = ({
  useBulbMode,
  showAIEnhancementsPanel,
  showResponseStructurePanel,
  showEnhancedPromptPanel,
  onToggleAIEnhancements,
  onToggleResponseStructure,
  onToggleEnhancedPrompt,
  onCopyPrompt,
  onHideAll,
  setUseBulbMode
}) => {
  // Always show the toolbar so users can switch back to Salt mode
  return (
    <div className="relative overflow-hidden">
      {/* Modern Gradient Background Card */}
      <div className="bg-gradient-to-r from-indigo-500/10 via-purple-500/10 to-pink-500/10 dark:from-indigo-500/20 dark:via-purple-500/20 dark:to-pink-500/20 backdrop-blur-sm border border-white/20 dark:border-gray-700/50 rounded-xl m-2 p-2 shadow-lg">
        
        {/* Header Section */}
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center space-x-2">
            <div className="p-2 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg shadow-md">
              <span className="text-white text-lg">✨</span>
            </div>
            <div>
              <h3 className="font-semibold text-gray-800 dark:text-gray-200 text-sm">Magic Tools</h3>
              <p className="text-xs text-gray-600 dark:text-gray-400">Enhanced AI capabilities</p>
            </div>
          </div>
          
          {/* Salt/NoSalt Toggle */}
          {setUseBulbMode && (
            <div className="flex bg-slate-100 dark:bg-slate-800 rounded-md p-0.5">
              <button
                onClick={() => setUseBulbMode(true)}
                className={`flex items-center gap-1 px-2 py-1 text-xs rounded transition-colors ${
                  useBulbMode 
                    ? 'bg-slate-800 text-white shadow-sm' 
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
                title="Enhanced mode with all TypingBulb refinements"
              >
                <Zap className="w-3 h-3" />
                <span className="hidden sm:inline">Salt</span>
              </button>
              <button
                onClick={() => setUseBulbMode(false)}
                className={`flex items-center gap-1 px-2 py-1 text-xs rounded transition-colors ${
                  !useBulbMode 
                    ? 'bg-slate-600 text-white shadow-sm' 
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
                title="Raw mode - send original query without enhancements"
              >
                <Wand2 className="w-3 h-3" />
                <span className="hidden sm:inline">NoSalt</span>
              </button>
            </div>
          )}
        </div>

        {/* Enhanced Tool Buttons */}
        <div className="flex items-center gap-2">
          {/* Pepper Button (AI Enhancements) */}
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              console.log('🌶️ Pepper clicked!', { useBulbMode, onToggleAIEnhancements });
              if (useBulbMode && onToggleAIEnhancements) {
                onToggleAIEnhancements();
                console.log('✅ AI Enhancements toggled!');
              }
            }}
            disabled={!useBulbMode}
            className={`group relative p-2 rounded-lg transition-all duration-300 transform ${
              !useBulbMode 
                ? 'opacity-50 cursor-not-allowed bg-gray-300 dark:bg-gray-700 text-gray-500'
                : `hover:scale-105 ${
                  showAIEnhancementsPanel
                    ? 'bg-gradient-to-br from-red-500 to-orange-500 text-white shadow-lg shadow-red-500/25'
                    : 'bg-white/50 dark:bg-gray-800/50 hover:bg-gradient-to-br hover:from-red-500 hover:to-orange-500 text-gray-700 dark:text-gray-300 hover:text-white border border-gray-200/50 dark:border-gray-700/50 hover:border-transparent'
                }`
            }`}
            title={useBulbMode ? "Pepper (AI Enhancements)" : "Enable Salt mode to use Magic Tools"}
          >
            <Zap className="w-5 h-5 group-hover:animate-bounce" />
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-red-500 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          </button>

          {/* Pickles Button (Response Structure) */}
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              console.log('🥒 Pickles clicked!', { useBulbMode, onToggleResponseStructure });
              if (useBulbMode && onToggleResponseStructure) {
                onToggleResponseStructure();
                console.log('✅ Response Structure toggled!');
              }
            }}
            disabled={!useBulbMode}
            className={`group relative p-2 rounded-lg transition-all duration-300 transform ${
              !useBulbMode 
                ? 'opacity-50 cursor-not-allowed bg-gray-300 dark:bg-gray-700 text-gray-500'
                : `hover:scale-105 ${
                  showResponseStructurePanel
                    ? 'bg-gradient-to-br from-blue-500 to-cyan-500 text-white shadow-lg shadow-blue-500/25'
                    : 'bg-white/50 dark:bg-gray-800/50 hover:bg-gradient-to-br hover:from-blue-500 hover:to-cyan-500 text-gray-700 dark:text-gray-300 hover:text-white border border-gray-200/50 dark:border-gray-700/50 hover:border-transparent'
                }`
            }`}
            title={useBulbMode ? "Pickles (Response Structure)" : "Enable Salt mode to use Magic Tools"}
          >
            <Layers className="w-5 h-5 group-hover:animate-bounce" />
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-blue-500 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          </button>

          {/* Charms Button (Magic) */}
          <button
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              console.log('🪄 Charms clicked!', { useBulbMode, onToggleEnhancedPrompt });
              if (useBulbMode && onToggleEnhancedPrompt) {
                onToggleEnhancedPrompt();
                console.log('✅ Enhanced Prompt toggled!');
              }
            }}
            disabled={!useBulbMode}
            className={`group relative p-2 rounded-lg transition-all duration-300 transform ${
              !useBulbMode 
                ? 'opacity-50 cursor-not-allowed bg-gray-300 dark:bg-gray-700 text-gray-500'
                : `hover:scale-105 ${
                  showEnhancedPromptPanel
                    ? 'bg-gradient-to-br from-purple-500 to-pink-500 text-white shadow-lg shadow-purple-500/25'
                    : 'bg-white/50 dark:bg-gray-800/50 hover:bg-gradient-to-br hover:from-purple-500 hover:to-pink-500 text-gray-700 dark:text-gray-300 hover:text-white border border-gray-200/50 dark:border-gray-700/50 hover:border-transparent'
                }`
            }`}
            title={useBulbMode ? "Charms (Magic)" : "Enable Salt mode to use Magic Tools"}
          >
            <Wand2 className="w-5 h-5 group-hover:animate-bounce" />
            <div className="absolute -top-1 -right-1 w-3 h-3 bg-purple-500 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
          </button>

          {/* Copy Prompt Button */}
          {onCopyPrompt && (
            <>
              {/* Elegant Divider */}
              <div className="w-px h-8 bg-gradient-to-b from-transparent via-gray-300 dark:via-gray-600 to-transparent mx-2"></div>
              
              <button
                onClick={() => useBulbMode && onCopyPrompt && onCopyPrompt()}
                disabled={!useBulbMode}
                className={`group relative p-2 rounded-lg transition-all duration-300 transform ${
                  !useBulbMode 
                    ? 'opacity-50 cursor-not-allowed bg-gray-300 dark:bg-gray-700 text-gray-500'
                    : 'hover:scale-105 bg-white/50 dark:bg-gray-800/50 hover:bg-gradient-to-br hover:from-emerald-500 hover:to-teal-500 text-gray-700 dark:text-gray-300 hover:text-white border border-gray-200/50 dark:border-gray-700/50 hover:border-transparent'
                }`}
                title={useBulbMode ? "Copy Enhanced Prompt" : "Enable Salt mode to use Magic Tools"}
              >
                <Copy className="w-5 h-5 group-hover:animate-pulse" />
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
              </button>
            </>
          )}
          
          {/* Hide All Button */}
          {onHideAll && (
            <>
              {/* Elegant Divider */}
              <div className="w-px h-8 bg-gradient-to-b from-transparent via-gray-300 dark:via-gray-600 to-transparent mx-2"></div>
              
              <button
                onClick={() => useBulbMode && onHideAll && onHideAll()}
                disabled={!useBulbMode}
                className={`group relative p-2 rounded-lg transition-all duration-300 transform ${
                  !useBulbMode 
                    ? 'opacity-50 cursor-not-allowed bg-gray-300 dark:bg-gray-700 text-gray-500'
                    : 'hover:scale-105 bg-white/50 dark:bg-gray-800/50 hover:bg-gradient-to-br hover:from-gray-500 hover:to-slate-500 text-gray-700 dark:text-gray-300 hover:text-white border border-gray-200/50 dark:border-gray-700/50 hover:border-transparent'
                }`}
                title={useBulbMode ? "Hide All Panels" : "Enable Salt mode to use Magic Tools"}
              >
                <Package className="w-5 h-5 group-hover:animate-pulse" />
                <div className="absolute -top-1 -right-1 w-3 h-3 bg-gray-500 rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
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
