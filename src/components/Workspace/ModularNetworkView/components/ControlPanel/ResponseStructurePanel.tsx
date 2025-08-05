import React, { useState, useEffect } from 'react';

interface ResponseStructurePanelProps {
  isVisible: boolean;
  onClose: () => void;
  takeawaysCount?: number;
  onTakeawaysCountChange?: (count: number) => void;
  onPicklesContentChange?: (content: string) => void;
}

const ResponseStructurePanel: React.FC<ResponseStructurePanelProps> = ({
  isVisible,
  onClose,
  takeawaysCount = 5,
  onTakeawaysCountChange,
  onPicklesContentChange
}) => {
  const [isEditingStructure, setIsEditingStructure] = useState(false);
  const [localTakeawaysCount, setLocalTakeawaysCount] = useState(takeawaysCount);
  const [responseStructureItems, setResponseStructureItems] = useState([
    'Top takeaways first - prioritize future outlook insights',
    'Logical section headers',
    'Clear, organized formatting',
    'Historical context for metrics',
    'Always include percentage changes for metrics',
    'ALWAYS compare financial metrics vs previous quarter (-1Q)',
    'ALWAYS compare financial metrics for same quarter from previous year (-1Y)',
    'ALWAYS compare operational metrics vs previous quarter (-1Q)',
    'ALWAYS compare operational metrics for same quarter from previous year (-1Y)',
    'Section showing most recent news',
    'Section showing most recent analyst comments',
    'Citations STRICTLY AND ALWAYS at the end under "Sources" section - never inline'
  ]);

  const updateStructureItem = (index: number, value: string) => {
    const newItems = [...responseStructureItems];
    newItems[index] = value;
    setResponseStructureItems(newItems);
  };

  const removeStructureItem = (index: number) => {
    const newItems = responseStructureItems.filter((_, i) => i !== index);
    setResponseStructureItems(newItems);
  };

  const addStructureItem = () => {
    setResponseStructureItems([...responseStructureItems, 'New instruction...']);
  };

  // Sync responseStructureItems to picklesContent whenever items change
  useEffect(() => {
    if (onPicklesContentChange) {
      const picklesText = responseStructureItems.map(item => `• ${item}`).join('\n');
      onPicklesContentChange(picklesText);
    }
  }, [responseStructureItems, onPicklesContentChange]);
  
  // Sync local takeaways count with prop changes
  useEffect(() => {
    setLocalTakeawaysCount(takeawaysCount);
    // Update the first structure item when takeaways count changes
    setResponseStructureItems(prevItems => {
      const newItems = [...prevItems];
      newItems[0] = `Top ${takeawaysCount} takeaways first - prioritize future outlook insights`;
      return newItems;
    });
  }, [takeawaysCount]);

  if (!isVisible) return null;

  return (
    <div className="border-t border-slate-200 dark:border-slate-700 bg-blue-50 dark:bg-blue-900/20">
      <div className="p-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-blue-800 dark:text-blue-200">📋 Response Structure</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsEditingStructure(!isEditingStructure)}
              className="text-xs px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded transition-colors"
            >
              {isEditingStructure ? 'Done' : 'Edit'}
            </button>
            <button 
              onClick={onClose}
              className="text-blue-700 dark:text-blue-300 hover:text-blue-600 dark:hover:text-blue-200 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
          </div>
        </div>
        
        {/* Takeaways Count Control */}
        <div className="mb-3 p-2 bg-blue-100 dark:bg-blue-800/30 rounded-lg border border-blue-200 dark:border-blue-700/50">
          <div className="flex items-center justify-between">
            <label className="text-sm font-medium text-blue-800 dark:text-blue-200">📊 Takeaways Count:</label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min="1"
                max="20"
                value={localTakeawaysCount}
                onChange={(e) => {
                  const newCount = parseInt(e.target.value) || 5;
                  setLocalTakeawaysCount(newCount);
                  onTakeawaysCountChange?.(newCount);
                  // Update the first structure item dynamically
                  const newItems = [...responseStructureItems];
                  newItems[0] = `Top ${newCount} takeaways first - prioritize future outlook insights`;
                  setResponseStructureItems(newItems);
                }}
                className="w-16 px-2 py-1 text-sm border border-blue-300 dark:border-blue-600 rounded bg-white dark:bg-blue-900/50 text-blue-900 dark:text-blue-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-xs text-blue-600 dark:text-blue-300">takeaways</span>
            </div>
          </div>
        </div>
        
        <div className="space-y-2">
          {isEditingStructure ? (
            <div className="space-y-2">
              {responseStructureItems.map((item, index) => (
                <div key={index} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={item}
                    onChange={(e) => updateStructureItem(index, e.target.value)}
                    className="flex-1 px-2 py-1 text-xs bg-white dark:bg-slate-700 border border-blue-200 dark:border-blue-600 rounded text-slate-900 dark:text-slate-200 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                  />
                  <button
                    onClick={() => removeStructureItem(index)}
                    className="flex items-center justify-center w-6 h-6 bg-red-600 hover:bg-red-700 text-white rounded transition-colors"
                  >
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  </button>
                </div>
              ))}
              <button
                onClick={addStructureItem}
                className="w-full px-2 py-1 text-xs bg-blue-100 dark:bg-blue-800 text-blue-700 dark:text-blue-200 rounded hover:bg-blue-200 dark:hover:bg-blue-700 transition-colors"
              >
                + Add Instruction
              </button>
            </div>
          ) : (
            <div className="space-y-1">
              {responseStructureItems.map((item, index) => (
                <div key={index} className="text-xs text-blue-700 dark:text-blue-300">
                  {index + 1}. {item}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ResponseStructurePanel;
