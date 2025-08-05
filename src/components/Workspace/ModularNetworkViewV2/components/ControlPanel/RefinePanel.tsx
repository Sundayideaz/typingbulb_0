import React, { useState } from 'react';
import { X, FileText, Edit3 } from 'lucide-react';

interface RefinePanelProps {
  isVisible: boolean;
  onClose: () => void;
  refineContent: string;
  onRefineContentChange: (content: string) => void;
  onRefineApplied?: (content: string) => void;
}

/**
 * RefinePanel - Editable refinement instructions for prompts
 * 
 * Features:
 * - Editable textarea for custom refinement instructions
 * - Pre-populated with critical formatting rules
 * - Apply button to integrate refinements into prompts
 * - Clean, professional UI matching other Magic Tools panels
 */
export const RefinePanel: React.FC<RefinePanelProps> = ({
  isVisible,
  onClose,
  refineContent,
  onRefineContentChange,
  onRefineApplied
}) => {
  const [isEditing, setIsEditing] = useState(false);

  const defaultRefineContent = `**CRITICAL FORMATTING RULES:**
- NO inline citations, source links, or references within the text
- NO markdown links like [text](url) anywhere in the response
- NO parenthetical citations like (source.com) in the content
- Present information as factual statements without attribution
- Keep all text clean and citation-free for professional presentation`;

  const handleApplyRefinements = () => {
    const contentToApply = refineContent || defaultRefineContent;
    onRefineApplied?.(contentToApply);
    console.log('🔧 Refinements applied:', contentToApply);
  };

  const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onRefineContentChange(e.target.value);
  };

  const handleReset = () => {
    onRefineContentChange(defaultRefineContent);
  };

  if (!isVisible) return null;

  return (
    <div className="absolute top-0 left-0 w-full h-full bg-white dark:bg-gray-900 border-l border-gray-200 dark:border-gray-700 shadow-lg z-50 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-purple-50 to-blue-50 dark:from-purple-900/20 dark:to-blue-900/20">
        <div className="flex items-center space-x-2">
          <Edit3 className="w-5 h-5 text-purple-600 dark:text-purple-400" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Refine Instructions
          </h3>
        </div>
        <button
          onClick={onClose}
          className="p-1 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
          title="Close Refine Panel"
        >
          <X className="w-5 h-5 text-gray-500 dark:text-gray-400" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 p-4 space-y-4 overflow-y-auto">
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
              Refinement Instructions
            </label>
            <div className="flex space-x-2">
              <button
                onClick={() => setIsEditing(!isEditing)}
                className={`px-3 py-1 text-xs rounded-md transition-colors ${
                  isEditing
                    ? 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300'
                    : 'bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                }`}
              >
                {isEditing ? 'Preview' : 'Edit'}
              </button>
              <button
                onClick={handleReset}
                className="px-3 py-1 text-xs rounded-md bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors"
              >
                Reset
              </button>
            </div>
          </div>

          {isEditing ? (
            <textarea
              value={refineContent || defaultRefineContent}
              onChange={handleContentChange}
              className="w-full h-64 p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-800 text-gray-900 dark:text-white resize-none focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              placeholder="Enter your refinement instructions..."
            />
          ) : (
            <div className="w-full h-64 p-3 border border-gray-300 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-800 overflow-y-auto">
              <pre className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap font-mono">
                {refineContent || defaultRefineContent}
              </pre>
            </div>
          )}
        </div>

        <div className="space-y-2">
          <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300">
            How Refinements Work
          </h4>
          <div className="text-xs text-gray-600 dark:text-gray-400 space-y-1">
            <p>• Refinement instructions are appended to your generated prompts</p>
            <p>• They help ensure consistent formatting and style in AI responses</p>
            <p>• Edit the instructions above to customize for your specific needs</p>
            <p>• Click "Apply Refinements" to integrate them into your current prompt</p>
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
        <div className="flex justify-between items-center">
          <div className="text-xs text-gray-500 dark:text-gray-400">
            {refineContent ? `${refineContent.length} characters` : 'Using default refinements'}
          </div>
          <div className="flex space-x-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm text-gray-600 dark:text-gray-300 hover:text-gray-800 dark:hover:text-white transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleApplyRefinements}
              className="px-4 py-2 text-sm bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors flex items-center space-x-1"
            >
              <FileText className="w-4 h-4" />
              <span>Apply Refinements</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RefinePanel;
