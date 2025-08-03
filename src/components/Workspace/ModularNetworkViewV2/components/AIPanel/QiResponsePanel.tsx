import React, { useRef, useEffect } from 'react';
import { X, Settings, Key, Loader2, Copy, Download, Sparkles } from 'lucide-react';
import { NetworkState, Project } from '../../../../../types';
import { AIProvider } from '../../../ModularNetworkView/types';

interface QiResponsePanelProps {
  onClose: () => void;
  networkState: NetworkState | null;
  currentProject: Project | null;
  // AI Integration props
  isLoading: boolean;
  aiResponse: string;
  currentApiKey: string;
  selectedProvider: AIProvider;
  aiProviders: Record<AIProvider, { name: string; description: string; hasWebSearch: boolean; keyPrefix: string }>;
  onProviderChange: (provider: AIProvider) => void;
  onApiKeyUpdate: (provider: AIProvider, key: string) => void;
  // Enhanced UI props
  width?: number;
  onResize?: (width: number) => void;
  // Dynamic content props
  takeawaysCount?: number;
}

/**
 * QiResponsePanel - AI Response Display Panel
 * 
 * Displays AI responses from the Qi Response service
 * Integrated with the sendToLLM functionality
 */
export const QiResponsePanel: React.FC<QiResponsePanelProps> = ({
  onClose,
  networkState,
  currentProject,
  isLoading,
  aiResponse,
  currentApiKey,
  selectedProvider,
  aiProviders,
  onProviderChange,
  onApiKeyUpdate,
  width = 500,
  onResize,
  takeawaysCount = 5
}) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const [isResizing, setIsResizing] = React.useState(false);
  const [showApiKeyInput, setShowApiKeyInput] = React.useState(!currentApiKey);
  const [tempApiKey, setTempApiKey] = React.useState(currentApiKey);

  // Handle panel resizing
  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
  };

  const handleMouseMove = React.useCallback((e: MouseEvent) => {
    if (!isResizing || !onResize) return;
    
    const newWidth = window.innerWidth - e.clientX;
    const constrainedWidth = Math.max(300, Math.min(800, newWidth));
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
    if (aiResponse) {
      navigator.clipboard.writeText(aiResponse);
    }
  };

  const handleDownloadResponse = () => {
    const blob = new Blob([aiResponse], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `qi-response-${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Dynamic takeaways replacement function
  const replaceDynamicTakeaways = (text: string): string => {
    // Replace "Top X Key Takeaways" patterns with dynamic count
    return text
      .replace(/Top \d+ Key Takeaways/gi, `Top ${takeawaysCount} Key Takeaways`)
      .replace(/Top \d+ Takeaways/gi, `Top ${takeawaysCount} Takeaways`)
      .replace(/🚀 Top \d+ Key Takeaways/gi, `🚀 Top ${takeawaysCount} Key Takeaways`)
      .replace(/## 🚀 Top \d+ Key Takeaways/gi, `## 🚀 Top ${takeawaysCount} Key Takeaways`);
  };

  // Enhanced markdown processing function
  const processMarkdown = (text: string): string => {
    return text
      // Bold text for headings and emphasis
      .replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-gray-900 dark:text-gray-100">$1</strong>')
      // Italic text (keep this for emphasis)
      .replace(/\*(.*?)\*/g, '<em class="italic text-gray-800 dark:text-gray-200">$1</em>')
      // Bullet points - compact spacing, normal weight text
      .replace(/^- (.*$)/gm, '<div class="flex items-start ml-2 text-gray-700 dark:text-gray-300"><span class="mr-2 mt-1">•</span><span>$1</span></div>')
      // Line breaks
      .replace(/\n/g, '<br />')
      // Clean up extra breaks
      .replace(/<br \/>\s*<br \/>/g, '<br /><br />');
  };

  // Enhanced response renderer with card headers
  const renderEnhancedResponse = (response: string) => {
    if (!response) return null;

    // Apply dynamic takeaways replacement
    const processedResponse = replaceDynamicTakeaways(response);
    const sections = processedResponse.split(/(?=^## )/gm).filter(section => section.trim());
    
    return sections.map((section, index) => {
      const lines = section.split('\n');
      const headerLine = lines[0];
      const content = lines.slice(1).join('\n').trim();
      
      // Check if this is a header section (starts with ##)
      if (headerLine.startsWith('## ')) {
        const headerText = headerLine.replace('## ', '').trim();
        
        // Define colors for different section types
        const getSectionColor = (header: string) => {
          if (header.includes('Takeaway') || header.includes('🚀')) {
            return 'from-blue-500 to-indigo-600';
          } else if (header.includes('Financial') || header.includes('💰')) {
            return 'from-green-500 to-emerald-600';
          } else if (header.includes('Operational') || header.includes('⚙️')) {
            return 'from-purple-500 to-violet-600';
          } else if (header.includes('Market') || header.includes('News') || header.includes('📰')) {
            return 'from-orange-500 to-red-600';
          } else if (header.includes('Expert') || header.includes('Analyst') || header.includes('🎯')) {
            return 'from-teal-500 to-cyan-600';
          } else if (header.includes('Sources')) {
            return 'from-gray-500 to-slate-600';
          }
          return 'from-indigo-500 to-purple-600';
        };
        
        return (
          <div key={index} className="space-y-3">
            {/* Card Header */}
            <div className={`bg-gradient-to-r ${getSectionColor(headerText)} rounded-xl p-4 shadow-lg`}>
              <h3 className="text-white font-bold text-xl flex items-center">
                {headerText}
              </h3>
            </div>
            
            {/* Card Content */}
            {content && (
              <div className="bg-white/50 dark:bg-gray-800/50 rounded-xl p-4 border border-gray-200/50 dark:border-gray-700/50 backdrop-blur-sm">
                <div className="prose dark:prose-invert max-w-none prose-lg">
                  <div 
                    className="text-gray-900 dark:text-gray-100 leading-relaxed text-lg"
                    dangerouslySetInnerHTML={{
                      __html: processMarkdown(content)
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        );
      } else {
        // Non-header content
        return (
          <div key={index} className="bg-white/50 dark:bg-gray-800/50 rounded-xl p-4 border border-gray-200/50 dark:border-gray-700/50 backdrop-blur-sm">
            <div className="prose dark:prose-invert max-w-none prose-lg">
              <div 
                className="text-gray-900 dark:text-gray-100 leading-relaxed text-lg font-medium"
                dangerouslySetInnerHTML={{
                  __html: processMarkdown(section)
                }}
              />
            </div>
          </div>
        );
      }
    });
  };

  // Generate network summary for context
  const networkSummary = React.useMemo(() => {
    if (!networkState) return 'No network data available';
    
    const nodeCount = networkState.nodes?.length || 0;
    const connectionCount = networkState.connections?.length || 0;
    const activeNodes = networkState.nodes?.filter(n => n.activated)?.length || 0;
    
    return `${nodeCount} nodes, ${connectionCount} connections, ${activeNodes} active`;
  }, [networkState]);

  const handleApiKeySubmit = () => {
    if (tempApiKey.trim()) {
      onApiKeyUpdate(selectedProvider, tempApiKey.trim());
      setShowApiKeyInput(false);
    }
  };

  const handleProviderChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newProvider = e.target.value as AIProvider;
    onProviderChange(newProvider);
    setTempApiKey('');
    setShowApiKeyInput(true);
  };

  return (
    <div
      ref={panelRef}
      className="fixed top-0 right-0 h-full bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 shadow-2xl z-40 flex flex-col transform transition-transform duration-300 ease-in-out"
      style={{ 
        width: `${width}px`,
        transform: 'translateX(0)' // Ensures panel slides in smoothly
      }}
    >
      {/* Resize handle */}
      {onResize && (
        <div
          className="absolute left-0 top-0 w-1 h-full cursor-col-resize bg-gradient-to-b from-blue-400 to-purple-500 hover:from-blue-500 hover:to-purple-600 transition-all duration-200 opacity-60 hover:opacity-100"
          onMouseDown={handleMouseDown}
        />
      )}
      {/* Modern Card Header */}
      <div className="p-6 bg-white dark:bg-gray-900">
        <div className="bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500 rounded-2xl p-6 shadow-xl">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="p-3 bg-white/20 backdrop-blur-sm rounded-xl shadow-lg">
                <Sparkles className="text-white" size={24} />
              </div>
              <div>
                <h3 className="font-bold text-white text-xl mb-1">Qi Response</h3>
                <span className="text-white/80 text-sm bg-white/20 backdrop-blur-sm px-3 py-1 rounded-full">
                  {aiProviders[selectedProvider]?.name}
                </span>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setShowApiKeyInput(!showApiKeyInput)}
                className="p-2 text-white/80 hover:text-white hover:bg-white/20 rounded-lg transition-all duration-200 hover:scale-110"
                title="API Settings"
              >
                <Settings size={16} className="hover:rotate-90 transition-transform duration-300" />
              </button>
              <button
                onClick={onClose}
                className="p-2 text-white/80 hover:text-white hover:bg-red-500/30 rounded-lg transition-all duration-200 hover:scale-110"
                title="Close Panel"
              >
                <X size={18} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modern API Configuration Card */}
      {showApiKeyInput && (
        <div className="p-6 bg-white dark:bg-gray-900">
          <div className="bg-gradient-to-br from-indigo-50 to-blue-50 dark:from-gray-800 dark:to-gray-900 rounded-2xl p-6 border border-indigo-200 dark:border-gray-700 shadow-lg">
            <div className="flex items-center mb-4">
              <div className="p-2 bg-gradient-to-br from-indigo-500 to-blue-500 rounded-lg mr-3">
                <Settings className="text-white w-5 h-5" />
              </div>
              <h4 className="text-lg font-semibold text-gray-900 dark:text-white">AI Configuration</h4>
            </div>
            
            <div className="grid gap-4">
              {/* Provider Selection Card */}
              <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3">
                  AI Provider
                </label>
                <select
                  value={selectedProvider}
                  onChange={handleProviderChange}
                  className="w-full px-4 py-3 text-sm border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200 hover:border-indigo-300"
                >
                  {Object.entries(aiProviders).map(([key, provider]) => (
                    <option key={key} value={key}>
                      {provider.name} {provider.hasWebSearch ? '🌐' : ''}
                    </option>
                  ))}
                </select>
              </div>
              
              {/* API Key Card */}
              <div className="bg-white dark:bg-gray-800 rounded-xl p-4 shadow-sm border border-gray-200 dark:border-gray-700">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-3 flex items-center">
                  <Key className="w-4 h-4 mr-2 text-indigo-500" />
                  API Key
                </label>
                <div className="flex space-x-3">
                  <input
                    type="password"
                    value={tempApiKey}
                    onChange={(e) => setTempApiKey(e.target.value)}
                    placeholder={`Enter your ${aiProviders[selectedProvider]?.name} API key`}
                    className="flex-1 px-4 py-3 text-sm border border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all duration-200 hover:border-indigo-300"
                  />
                  <button
                    onClick={handleApiKeySubmit}
                    disabled={!tempApiKey.trim()}
                    className="px-6 py-3 text-sm bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 disabled:from-gray-400 disabled:to-gray-400 text-white rounded-xl transition-all duration-200 font-medium shadow-lg hover:shadow-xl disabled:shadow-none transform hover:scale-105 disabled:scale-100"
                  >
                    Save
                  </button>
                </div>
                <div className="flex items-center mt-3 text-xs text-gray-500 dark:text-gray-400">
                  <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                  Your API key is stored locally and never sent to our servers.
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modern Network Context Card */}
      <div className="p-6 bg-white dark:bg-gray-900">
        <div className="bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-gray-800 dark:to-gray-900 rounded-2xl p-5 border border-emerald-200 dark:border-gray-700 shadow-lg">
          <div className="flex items-start space-x-3">
            <div className="p-2 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-lg flex-shrink-0">
              <Sparkles className="text-white w-4 h-4" />
            </div>
            <div className="flex-1">
              <h4 className="text-sm font-semibold text-gray-900 dark:text-white mb-2">Network Context</h4>
              <div className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
                <div className="bg-white/50 dark:bg-gray-800/50 rounded-lg p-3 backdrop-blur-sm">
                  {networkSummary}
                </div>
                {currentProject && (
                  <div className="mt-3 flex items-center space-x-2">
                    <div className="w-2 h-2 bg-emerald-500 rounded-full"></div>
                    <span className="text-xs font-medium text-emerald-700 dark:text-emerald-300">
                      Project: {currentProject.name}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modern Response Content Cards */}
      <div className="flex-1 overflow-y-auto p-6 bg-white dark:bg-gray-900">
        {isLoading ? (
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-gray-800 dark:to-gray-900 rounded-2xl p-8 border border-blue-200 dark:border-gray-700 shadow-lg">
            <div className="flex items-center justify-center space-x-4">
              <div className="relative">
                <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                <div className="absolute inset-0 w-8 h-8 border-2 border-blue-200 rounded-full animate-pulse"></div>
              </div>
              <div className="text-gray-700 dark:text-gray-300">
                <div className="font-semibold text-lg">Generating Response</div>
                <div className="text-sm text-blue-600 dark:text-blue-400 flex items-center">
                  <div className="w-2 h-2 bg-blue-500 rounded-full mr-2 animate-pulse"></div>
                  Analyzing with {aiProviders[selectedProvider]?.name}
                </div>
              </div>
            </div>
          </div>
        ) : aiResponse ? (
          <div className="bg-gradient-to-br from-slate-50 to-gray-50 dark:from-gray-800 dark:to-gray-900 rounded-2xl border border-gray-200 dark:border-gray-700 shadow-xl overflow-hidden">
            {/* Response Header */}
            <div className="bg-gradient-to-r from-emerald-500 to-teal-500 p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-white/20 backdrop-blur-sm rounded-lg">
                    <Sparkles className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h4 className="text-white font-semibold text-lg">AI Response</h4>
                    <div className="flex items-center space-x-2 mt-1">
                      <div className="w-2 h-2 bg-green-300 rounded-full animate-pulse"></div>
                      <span className="text-white/90 text-sm">Generated by {aiProviders[selectedProvider]?.name}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={handleCopyResponse}
                    className="p-3 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-xl transition-all duration-200 hover:scale-110 group border border-white/20"
                    title="Copy Response"
                  >
                    <Copy className="w-5 h-5 text-white group-hover:rotate-12 transition-transform" />
                  </button>
                  <button
                    onClick={handleDownloadResponse}
                    className="p-3 bg-white/10 hover:bg-white/20 backdrop-blur-sm rounded-xl transition-all duration-200 hover:scale-110 group border border-white/20"
                    title="Download Response"
                  >
                    <Download className="w-5 h-5 text-white group-hover:-translate-y-1 transition-transform" />
                  </button>
                </div>
              </div>
            </div>
            
            {/* Enhanced Response Content with Card Headers */}
            <div className="p-6 space-y-4">
              {renderEnhancedResponse(aiResponse)}
            </div>
            
            {/* Response Footer */}
            <div className="px-6 pb-4">
              <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                <div className="flex items-center space-x-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  <span>Response generated at {new Date().toLocaleTimeString()}</span>
                </div>
                <div className="flex items-center space-x-4">
                  <span>{aiResponse.length} characters</span>
                  <span>{aiResponse.split('\n').length} lines</span>
                </div>
              </div>
            </div>
          </div>
        ) : !currentApiKey ? (
          <div className="bg-gradient-to-br from-amber-50 to-orange-50 dark:from-gray-800 dark:to-gray-900 rounded-2xl p-8 border border-amber-200 dark:border-gray-700 shadow-lg">
            <div className="text-center">
              <div className="w-16 h-16 bg-gradient-to-br from-amber-400 to-orange-500 rounded-2xl mx-auto mb-4 flex items-center justify-center shadow-lg">
                <Key className="w-8 h-8 text-white" />
              </div>
              <h4 className="text-xl font-bold text-amber-800 dark:text-amber-200 mb-2">API Key Required</h4>
              <p className="text-amber-700 dark:text-amber-300 text-sm max-w-sm mx-auto leading-relaxed">
                Configure your AI provider API key above to unlock the power of Qi Response functionality.
              </p>
              <button
                onClick={() => setShowApiKeyInput(true)}
                className="mt-4 px-6 py-2 bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-xl font-medium shadow-lg hover:shadow-xl transition-all duration-200 hover:scale-105"
              >
                Configure API Key
              </button>
            </div>
          </div>
        ) : (
          <div className="bg-gradient-to-br from-violet-50 to-purple-50 dark:from-gray-800 dark:to-gray-900 rounded-2xl p-12 border border-violet-200 dark:border-gray-700 shadow-lg">
            <div className="text-center">
              <div className="w-24 h-24 bg-gradient-to-br from-violet-400 via-purple-500 to-pink-500 rounded-3xl mx-auto mb-6 flex items-center justify-center shadow-xl">
                <Sparkles className="w-12 h-12 text-white animate-pulse" />
              </div>
              <h3 className="text-2xl font-bold text-gray-800 dark:text-white mb-3">Ready for AI Magic</h3>
              <p className="text-gray-600 dark:text-gray-300 text-sm max-w-md mx-auto leading-relaxed mb-6">
                Your network is ready for analysis. Click the "Send to LLM" button to unlock insights with {aiProviders[selectedProvider]?.name}.
              </p>
              <div className="flex items-center justify-center space-x-2 text-xs text-violet-600 dark:text-violet-400">
                <div className="w-2 h-2 bg-violet-500 rounded-full animate-bounce"></div>
                <div className="w-2 h-2 bg-purple-500 rounded-full animate-bounce" style={{animationDelay: '0.1s'}}></div>
                <div className="w-2 h-2 bg-pink-500 rounded-full animate-bounce" style={{animationDelay: '0.2s'}}></div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
