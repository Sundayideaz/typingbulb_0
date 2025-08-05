import React from 'react';

interface AIEnhancementsPanelProps {
  isVisible: boolean;
  onClose: () => void;
  pepperContent: string;
  onPepperContentChange: (content: string) => void;
}

const AIEnhancementsPanel: React.FC<AIEnhancementsPanelProps> = ({
  isVisible,
  onClose,
  pepperContent,
  onPepperContentChange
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
          <div className="text-xs text-orange-700 dark:text-orange-300 mb-2">
            <strong>AI Enhancements (Pepper) 🌶️</strong>
          </div>
          <textarea
            value={pepperContent}
            onChange={(e) => onPepperContentChange(e.target.value)}
            placeholder="Enter AI enhancement instructions...\n\nExample:\n• Focus on financial metrics\n• Include competitive analysis\n• Emphasize growth opportunities"
            className="w-full h-24 px-3 py-2 text-sm border border-orange-200 dark:border-orange-700 rounded-md bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 resize-none focus:outline-none focus:ring-2 focus:ring-orange-500 dark:focus:ring-orange-400"
          />
        </div>
      </div>
    </div>
  );
};

export default AIEnhancementsPanel;
