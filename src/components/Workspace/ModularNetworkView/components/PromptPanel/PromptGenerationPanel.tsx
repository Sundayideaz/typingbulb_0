import React from 'react';
import { Copy, CheckCircle, Zap, Play, Settings, Pickles, Wand2 } from 'lucide-react';
import { PromptPanelProps } from '../../types';

const PromptGenerationPanel: React.FC<PromptPanelProps> = ({
  prompt,
  onCopy,
  copied,
  useBulbMode,
  onToggleBulbMode,
  responseStructureItems,
  onUpdateStructure
}) => {
  const [showStructureEditor, setShowStructureEditor] = React.useState(false);
  const [newItem, setNewItem] = React.useState('');

  const handleAddStructureItem = () => {
    if (newItem.trim()) {
      onUpdateStructure([...responseStructureItems, newItem.trim()]);
      setNewItem('');
    }
  };

  const handleRemoveStructureItem = (index: number) => {
    onUpdateStructure(responseStructureItems.filter((_, i) => i !== index));
  };

  return (
    <div className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 border border-blue-200 dark:border-blue-800/30 rounded-lg p-4">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <Zap className="w-5 h-5 text-blue-600 dark:text-blue-400" />
          <h3 className="text-lg font-semibold text-blue-800 dark:text-blue-300">
            AI Prompt Generator
          </h3>
        </div>
        
        {/* Mode Toggle */}
        <div className="flex items-center space-x-2">
          <button
            onClick={onToggleBulbMode}
            className={`flex items-center space-x-1 px-3 py-1 rounded-full text-sm font-medium transition-colors ${
              useBulbMode
                ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300'
            }`}
            title={useBulbMode ? "Enhanced Mode (Bulb)" : "Raw Mode (No Bulb)"}
          >
            <span>{useBulbMode ? '🧂' : '🚫'}</span>
            <span>{useBulbMode ? 'Enhanced' : 'Raw'}</span>
          </button>
        </div>
      </div>

      {/* Control Buttons */}
      <div className="flex items-center space-x-2 mb-4">
        <button
          onClick={() => setShowStructureEditor(!showStructureEditor)}
          className="flex items-center space-x-1 px-3 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 rounded-lg text-sm font-medium hover:bg-green-200 dark:hover:bg-green-900/50 transition-colors"
          title="Edit Response Structure"
        >
          <Settings className="w-4 h-4" />
          <span>🥒 Structure</span>
        </button>

        <button
          onClick={onCopy}
          className="flex items-center space-x-1 px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 rounded-lg text-sm font-medium hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-colors"
          title="Copy Prompt"
        >
          {copied ? (
            <>
              <CheckCircle className="w-4 h-4" />
              <span>Copied!</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4" />
              <span>Copy</span>
            </>
          )}
        </button>

        <button
          className="flex items-center space-x-1 px-3 py-1 bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300 rounded-lg text-sm font-medium hover:bg-purple-200 dark:hover:bg-purple-900/50 transition-colors"
          title="Magic Panel"
        >
          <Wand2 className="w-4 h-4" />
          <span>🪄 Magic</span>
        </button>
      </div>

      {/* Response Structure Editor */}
      {showStructureEditor && (
        <div className="mb-4 p-3 bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-600">
          <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-2">
            Response Structure Items
          </h4>
          
          <div className="space-y-2 mb-3">
            {responseStructureItems.map((item, index) => (
              <div key={index} className="flex items-center space-x-2">
                <span className="flex-1 text-sm text-gray-700 dark:text-gray-300">
                  • {item}
                </span>
                <button
                  onClick={() => handleRemoveStructureItem(index)}
                  className="text-red-500 hover:text-red-700 text-sm"
                  title="Remove item"
                >
                  ×
                </button>
              </div>
            ))}
          </div>

          <div className="flex space-x-2">
            <input
              type="text"
              value={newItem}
              onChange={(e) => setNewItem(e.target.value)}
              placeholder="Add new structure item..."
              className="flex-1 px-3 py-1 text-sm border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
              onKeyPress={(e) => e.key === 'Enter' && handleAddStructureItem()}
            />
            <button
              onClick={handleAddStructureItem}
              className="px-3 py-1 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 transition-colors"
            >
              Add
            </button>
          </div>
        </div>
      )}

      {/* Prompt Display */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-600 p-3">
        <div className="text-sm text-gray-900 dark:text-gray-100 whitespace-pre-wrap font-mono">
          {prompt || 'No prompt generated yet. Activate some nodes to generate a prompt.'}
        </div>
      </div>

      {/* Enhancement Indicators */}
      {useBulbMode && (
        <div className="mt-3 flex items-center space-x-2 text-xs text-blue-600 dark:text-blue-400">
          <span>🧂 Enhanced with:</span>
          <span className="bg-blue-100 dark:bg-blue-900/30 px-2 py-1 rounded">CEO Formatting</span>
          <span className="bg-blue-100 dark:bg-blue-900/30 px-2 py-1 rounded">Financial Metrics</span>
          <span className="bg-blue-100 dark:bg-blue-900/30 px-2 py-1 rounded">Citations</span>
        </div>
      )}
    </div>
  );
};

export default PromptGenerationPanel;
