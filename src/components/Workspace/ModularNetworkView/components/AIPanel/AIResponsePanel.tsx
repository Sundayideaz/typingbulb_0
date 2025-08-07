import React, { useRef, useEffect } from 'react';
import { X, Loader2, Copy, Download } from 'lucide-react';
import { AIPanelProps } from '../../types';

const AIResponsePanel: React.FC<AIPanelProps> = ({
  isVisible,
  onClose,
  response,
  isLoading,
  error,
  width,
  onResize
}) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const [isResizing, setIsResizing] = React.useState(false);

  // Handle panel resizing
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  };

  const handleMouseMove = React.useCallback((e: MouseEvent) => {
    if (!isResizing) return;
    
    const newWidth = window.innerWidth - e.clientX;
    const maxWidth = window.innerWidth * 0.5; // Allow up to 50% of screen width
    const constrainedWidth = Math.max(300, Math.min(maxWidth, newWidth));
    onResize(constrainedWidth);
  }, [isResizing, onResize]);

  const handleMouseUp = React.useCallback(() => {
    setIsResizing(false);
  }, []);

  useEffect(() => {
    if (isResizing) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    } else {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isResizing, handleMouseMove, handleMouseUp]);

  const handleCopyResponse = () => {
    if (response) {
      navigator.clipboard.writeText(response);
    }
  };

  const handleDownloadResponse = () => {
    if (response) {
      const blob = new Blob([response], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ai-response-${new Date().toISOString().slice(0, 19)}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }
  };

  if (!isVisible) return null;

  return (
    <div
      ref={panelRef}
      className="fixed top-0 right-0 h-screen bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 shadow-xl z-40 flex flex-col overflow-hidden"
      style={{ 
        width: `${Math.min(width, window.innerWidth * 0.6)}px`, // Ensure max 60% of screen
        maxWidth: '800px', // Reasonable maximum for readability
        minWidth: '300px' // Minimum for usability
      }}
    >
      {/* Resize handle */}
      <div
        className="absolute left-0 top-0 w-1 h-full cursor-col-resize bg-gray-200 dark:bg-gray-600 hover:bg-blue-500 dark:hover:bg-blue-400 transition-colors"
        onMouseDown={handleMouseDown}
      />

      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
          AI Response
        </h3>
        <div className="flex items-center space-x-2">
          {response && (
            <>
              <button
                onClick={handleCopyResponse}
                className="p-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
                title="Copy Response"
              >
                <Copy className="w-4 h-4" />
              </button>
              <button
                onClick={handleDownloadResponse}
                className="p-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
                title="Download Response"
              >
                <Download className="w-4 h-4" />
              </button>
            </>
          )}
          <button
            onClick={onClose}
            className="p-2 text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg"
            title="Close Panel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-6 max-w-none">
          {isLoading ? (
            <div className="flex items-center justify-center h-32">
              <div className="flex items-center space-x-3">
                <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
                <span className="text-gray-600 dark:text-gray-300 text-base">
                  Generating response...
                </span>
              </div>
            </div>
          ) : error ? (
            <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl p-6">
              <h4 className="text-red-800 dark:text-red-200 font-semibold mb-3 text-lg">
                Error
              </h4>
              <p className="text-red-700 dark:text-red-300 text-base leading-relaxed">
                {error}
              </p>
            </div>
          ) : response ? (
            <div className="prose prose-lg dark:prose-invert max-w-none">
              <div 
                className="whitespace-pre-wrap text-gray-900 dark:text-gray-100 leading-relaxed"
                style={{
                  fontSize: '15px',
                  lineHeight: '1.7',
                  fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
                }}
              >
                {response}
              </div>
            </div>
          ) : (
            <div className="text-center text-gray-500 dark:text-gray-400 py-12">
              <div className="max-w-sm mx-auto">
                <p className="text-base leading-relaxed mb-4">No response yet.</p>
                <p className="text-sm text-gray-400 dark:text-gray-500">Send a prompt to get started with AI assistance.</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AIResponsePanel;
