import React from 'react';

interface AIEnhancementsPanelProps {
  isVisible: boolean;
  onClose: () => void;
}

const AIEnhancementsPanel: React.FC<AIEnhancementsPanelProps> = ({
  isVisible,
  onClose
}) => {
  if (!isVisible) return null;

  return (
    <div className="border-t border-slate-200 dark:border-slate-700 bg-orange-50 dark:bg-orange-900/20">
      <div className="p-3">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">🔥 AI Enhancements</span>
          </div>
          <button 
            onClick={onClose}
            className="text-orange-700 dark:text-orange-300 hover:text-orange-600 dark:hover:text-orange-200 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
        </div>
        <div className="space-y-2">
          <div className="text-xs text-orange-700 dark:text-orange-300">
            <strong>Active Enhancements:</strong>
          </div>
          <ul className="text-xs text-orange-600 dark:text-orange-400 space-y-1 ml-4">
            <li>• Node-specific instructions</li>
            <li>• Context-aware prompting</li>
            <li>• Enhanced keyword integration</li>
            <li>• Network topology awareness</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default AIEnhancementsPanel;
