import React from 'react';
import { Zap, Layers, Wand2 } from 'lucide-react';

interface MagicToolsBarProps {
  // Magic Tools state
  showAIEnhancementsPanel: boolean;
  showResponseStructurePanel: boolean;
  showEnhancedPromptPanel: boolean;
  
  // Magic Tools toggle functions
  onToggleAIEnhancements: () => void;
  onToggleResponseStructure: () => void;
  onToggleEnhancedPrompt: () => void;
  
  // Copy functionality
  generatedPrompt: string;
  promptCopied: boolean;
  onCopyPrompt: () => void;
  
  // Salt/NoSalt mode
  useBulbMode: boolean;
  setUseBulbMode: (mode: boolean) => void;
}

/**
 * MagicToolsBar - Modular V2 Magic Tools Component
 * 
 * Features:
 * - Lucide React icons (Zap, Layers, Wand2)
 * - Copy functionality with clipboard API
 * - Salt/NoSalt toggle
 * - Always visible, disabled in NoSalt mode
 * - Professional styling with hover effects
 */
export const MagicToolsBar: React.FC<MagicToolsBarProps> = ({
  showAIEnhancementsPanel,
  showResponseStructurePanel,
  showEnhancedPromptPanel,
  onToggleAIEnhancements,
  onToggleResponseStructure,
  onToggleEnhancedPrompt,
  generatedPrompt,
  promptCopied,
  onCopyPrompt,
  useBulbMode,
  setUseBulbMode,
}) => {
  return (
    <div className="flex flex-wrap gap-2 mt-3">
      {/* Pepper - AI Enhancements */}
      <button
        onClick={() => useBulbMode && onToggleAIEnhancements()}
        disabled={!useBulbMode}
        className={`flex items-center gap-1 px-3 py-1.5 text-xs rounded-full transition-all ${
          !useBulbMode 
            ? 'bg-slate-500/20 text-slate-500 cursor-not-allowed opacity-50'
            : showAIEnhancementsPanel
              ? 'bg-orange-500 text-white'
              : 'bg-orange-500/20 text-orange-300 hover:bg-orange-500/30'
        }`}
        title={!useBulbMode ? 'Disabled in NoSalt mode' : 'AI Enhancements Panel'}
      >
        <Zap className="w-3 h-3" />
        <span>Pepper</span>
      </button>
      
      {/* Pickles - Response Structure */}
      <button
        onClick={() => useBulbMode && onToggleResponseStructure()}
        disabled={!useBulbMode}
        className={`flex items-center gap-1 px-3 py-1.5 text-xs rounded-full transition-all ${
          !useBulbMode 
            ? 'bg-slate-500/20 text-slate-500 cursor-not-allowed opacity-50'
            : showResponseStructurePanel
              ? 'bg-green-500 text-white'
              : 'bg-green-500/20 text-green-300 hover:bg-green-500/30'
        }`}
        title={!useBulbMode ? 'Disabled in NoSalt mode' : 'Response Structure Panel'}
      >
        <Layers className="w-3 h-3" />
        <span>Pickles</span>
      </button>
      
      {/* Charms - Enhanced Prompt */}
      <button
        onClick={() => useBulbMode && onToggleEnhancedPrompt()}
        disabled={!useBulbMode}
        className={`flex items-center gap-1 px-3 py-1.5 text-xs rounded-full transition-all ${
          !useBulbMode 
            ? 'bg-slate-500/20 text-slate-500 cursor-not-allowed opacity-50'
            : showEnhancedPromptPanel
              ? 'bg-purple-500 text-white'
              : 'bg-purple-500/20 text-purple-300 hover:bg-purple-500/30'
        }`}
        title={!useBulbMode ? 'Disabled in NoSalt mode' : 'Enhanced Prompt Panel'}
      >
        <Wand2 className="w-3 h-3" />
        <span>Charms</span>
      </button>
      
      {/* Copy Button */}
      <button 
        onClick={onCopyPrompt}
        className="flex items-center gap-1 px-3 py-1.5 text-xs rounded-full transition-all bg-blue-500/20 text-blue-300 hover:bg-blue-500/30"
        title="Copy prompt to clipboard"
      >
        <span className="text-sm">{promptCopied ? '🎉' : '📋'}</span>
        <span>Copy</span>
      </button>
      
      {/* Salt/NoSalt Toggle */}
      <div className="flex bg-slate-700/50 rounded-full p-0.5">
        <button
          onClick={() => setUseBulbMode(true)}
          className={`flex items-center gap-1 px-3 py-1 text-xs rounded-full transition-all ${
            useBulbMode 
              ? 'bg-yellow-500 text-white' 
              : 'text-yellow-300 hover:text-yellow-200'
          }`}
          title="Enhanced mode with all TypingBulb refinements"
        >
          <span className="text-sm">🧂</span>
          <span>Salt</span>
        </button>
        <button
          onClick={() => setUseBulbMode(false)}
          className={`flex items-center gap-1 px-3 py-1 text-xs rounded-full transition-all ${
            !useBulbMode 
              ? 'bg-slate-500 text-white' 
              : 'text-slate-300 hover:text-slate-200'
          }`}
          title="Raw mode - send original query without enhancements"
        >
          <span className="text-sm">🥛</span>
          <span>NoSalt</span>
        </button>
      </div>
    </div>
  );
};

export default MagicToolsBar;
