import React from 'react';
import { Zap, Layers, Wand2, Sparkles, Circle, Edit3 } from 'lucide-react';

interface MagicToolsBarProps {
  // Magic Tools state
  showAIEnhancementsPanel: boolean;
  showResponseStructurePanel: boolean;
  showEnhancedPromptPanel: boolean;
  showRefinePanel: boolean;
  
  // Magic Tools toggle functions
  onToggleAIEnhancements: () => void;
  onToggleResponseStructure: () => void;
  onToggleEnhancedPrompt: () => void;
  onToggleRefine: () => void;
  
  // Salt/NoSalt mode
  useBulbMode: boolean;
  setUseBulbMode: (mode: boolean) => void;
}

/**
 * MagicToolsBar - Modular V2 Magic Tools Component
 * 
 * Features:
 * - Lucide React icons (Zap, Layers, Wand2)
 * - Salt/NoSalt toggle
 * - Always visible, disabled in NoSalt mode
 * - Professional styling with hover effects
 */
export const MagicToolsBar: React.FC<MagicToolsBarProps> = ({
  showAIEnhancementsPanel,
  showResponseStructurePanel,
  showEnhancedPromptPanel,
  showRefinePanel,
  onToggleAIEnhancements,
  onToggleResponseStructure,
  onToggleEnhancedPrompt,
  onToggleRefine,
  useBulbMode,
  setUseBulbMode,
}) => {
  return (
    <div className="flex flex-wrap gap-2 mt-3">
      {/* Pepper - AI Enhancements */}
      <button
        onClick={() => useBulbMode && onToggleAIEnhancements()}
        disabled={!useBulbMode}
        className={`p-2 rounded-lg transition-all ${
          !useBulbMode 
            ? 'bg-slate-500/20 text-slate-500 cursor-not-allowed opacity-50'
            : showAIEnhancementsPanel
              ? 'bg-orange-500 text-white'
              : 'bg-orange-500/20 text-orange-300 hover:bg-orange-500/30'
        }`}
        title={!useBulbMode ? 'Disabled in NoSalt mode' : 'AI Enhancements Panel'}
      >
        <Zap className="w-4 h-4" />
      </button>
      
      {/* Pickles - Response Structure */}
      <button
        onClick={() => useBulbMode && onToggleResponseStructure()}
        disabled={!useBulbMode}
        className={`p-2 rounded-lg transition-all ${
          !useBulbMode 
            ? 'bg-slate-500/20 text-slate-500 cursor-not-allowed opacity-50'
            : showResponseStructurePanel
              ? 'bg-green-500 text-white'
              : 'bg-green-500/20 text-green-300 hover:bg-green-500/30'
        }`}
        title={!useBulbMode ? 'Disabled in NoSalt mode' : 'Response Structure Panel'}
      >
        <Layers className="w-4 h-4" />
      </button>
      
      {/* Charms - Enhanced Prompt */}
      <button
        onClick={() => useBulbMode && onToggleEnhancedPrompt()}
        disabled={!useBulbMode}
        className={`p-2 rounded-lg transition-all ${
          !useBulbMode 
            ? 'bg-slate-500/20 text-slate-500 cursor-not-allowed opacity-50'
            : showEnhancedPromptPanel
              ? 'bg-purple-500 text-white'
              : 'bg-purple-500/20 text-purple-300 hover:bg-purple-500/30'
        }`}
        title={!useBulbMode ? 'Disabled in NoSalt mode' : 'Enhanced Prompt Panel'}
      >
        <Wand2 className="w-4 h-4" />
      </button>
      
      {/* Refine - Refinement Instructions */}
      <button
        onClick={() => useBulbMode && onToggleRefine()}
        disabled={!useBulbMode}
        className={`p-2 rounded-lg transition-all ${
          !useBulbMode 
            ? 'bg-slate-500/20 text-slate-500 cursor-not-allowed opacity-50'
            : showRefinePanel
              ? 'bg-blue-500 text-white'
              : 'bg-blue-500/20 text-blue-300 hover:bg-blue-500/30'
        }`}
        title={!useBulbMode ? 'Disabled in NoSalt mode' : 'Refinement Instructions Panel'}
      >
        <Edit3 className="w-4 h-4" />
      </button>

      {/* Salt/NoSalt Toggle */}
      <div className="flex bg-slate-700/50 rounded-full p-0.5">
        <button
          onClick={() => setUseBulbMode(true)}
          className={`p-2 rounded-lg transition-all ${
            useBulbMode 
              ? 'bg-yellow-500 text-white' 
              : 'bg-yellow-500/20 text-yellow-300 hover:bg-yellow-500/30'
          }`}
          title="Enhanced mode with all TypingBulb refinements"
        >
          <Sparkles className="w-4 h-4" />
        </button>
        <button
          onClick={() => setUseBulbMode(false)}
          className={`p-2 rounded-lg transition-all ${
            !useBulbMode 
              ? 'bg-slate-500 text-white' 
              : 'bg-slate-500/20 text-slate-300 hover:bg-slate-500/30'
          }`}
          title="Raw mode - send original query without enhancements"
        >
          <Circle className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default MagicToolsBar;
