import React from 'react';
import { Zap, Layers, Wand2 } from 'lucide-react';

interface SimpleMagicToolsProps {
  useBulbMode: boolean;
  showAIEnhancementsPanel: boolean;
  showResponseStructurePanel: boolean;
  showEnhancedPromptPanel: boolean;
  onToggleAIEnhancements: () => void;
  onToggleResponseStructure: () => void;
  onToggleEnhancedPrompt: () => void;
}

const SimpleMagicTools: React.FC<SimpleMagicToolsProps> = ({
  useBulbMode,
  showAIEnhancementsPanel,
  showResponseStructurePanel,
  showEnhancedPromptPanel,
  onToggleAIEnhancements,
  onToggleResponseStructure,
  onToggleEnhancedPrompt
}) => {
  console.log('🔧 SimpleMagicTools props:', {
    useBulbMode,
    showAIEnhancementsPanel,
    showResponseStructurePanel,
    showEnhancedPromptPanel,
    onToggleAIEnhancements: !!onToggleAIEnhancements,
    onToggleResponseStructure: !!onToggleResponseStructure,
    onToggleEnhancedPrompt: !!onToggleEnhancedPrompt
  });

  if (!useBulbMode) return null;

  return (
    <div className="mb-4">
      <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Magic Tools</h4>
      <div className="flex gap-2">
        {/* Pepper - AI Enhancements */}
        <button
          onClick={() => {
            console.log('🌶️ Direct toggle called!');
            // Use the exact same logic as working buttons
            const event = new CustomEvent('toggleAIEnhancements');
            window.dispatchEvent(event);
          }}
          className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
            showAIEnhancementsPanel
              ? 'bg-orange-600 text-white'
              : 'bg-orange-100 dark:bg-orange-900/30 text-orange-800 dark:text-orange-300 hover:bg-orange-200 dark:hover:bg-orange-900/50'
          }`}
          title="AI Enhancements"
        >
          <Zap className="w-4 h-4" />
          <span>Pepper</span>
        </button>

        {/* Pickles - Response Structure */}
        <button
          onClick={onToggleResponseStructure}
          className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
            showResponseStructurePanel
              ? 'bg-green-600 text-white'
              : 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 hover:bg-green-200 dark:hover:bg-green-900/50'
          }`}
          title="Response Structure"
        >
          <Layers className="w-4 h-4" />
          <span>Pickles</span>
        </button>

        {/* Charms - Enhanced Prompt */}
        <button
          onClick={onToggleEnhancedPrompt}
          className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
            showEnhancedPromptPanel
              ? 'bg-purple-600 text-white'
              : 'bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300 hover:bg-purple-200 dark:hover:bg-purple-900/50'
          }`}
          title="Enhanced Prompt"
        >
          <Wand2 className="w-4 h-4" />
          <span>Charms</span>
        </button>
      </div>
    </div>
  );
};

export default SimpleMagicTools;
