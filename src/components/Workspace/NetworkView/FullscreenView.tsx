import React, { useState, useRef, useCallback } from 'react';
import { X, RotateCcw, Send, Copy, Check, Eye, EyeOff, BrainCircuit, Loader2 } from 'lucide-react';
import { Project, Node } from '../../../types';
import NetworkVisualization from '../NetworkVisualization';

interface AIProvider {
  name: string;
  description: string;
  hasWebSearch: boolean;
  keyPrefix: string;
}

interface FullscreenViewProps {
  filteredNodes: Node[];
  currentProject: Project;
  activeNodes: Node[];
  resetNetwork: () => void;
  toggleFullscreen: () => void;
  mode: 'analysis' | 'interactive';
  // AI Panel Props
  showAIPanel: boolean;
  setShowAIPanel: (show: boolean) => void;
  aiResponse: string;
  setAIResponse: (response: string) => void;
  isLoadingAIResponse: boolean;
  aiPanelWidth: number;
  setAiPanelWidth: (width: number) => void;
  setIsResizing: (resizing: boolean) => void;
  apiKeys: Record<string, string>;
  setApiKeys: (keys: Record<string, string>) => void;
  selectedAIProvider: 'openai' | 'claude' | 'perplexity' | 'gemini';
  setSelectedAIProvider: (provider: 'openai' | 'claude' | 'perplexity' | 'gemini') => void;
  showApiKeyInput: boolean;
  setShowApiKeyInput: (show: boolean) => void;
  useBulbMode: boolean;
  setUseBulbMode: (mode: boolean) => void;
  sendToLLM: () => void;
  aiProviders: Record<string, AIProvider>;
  generatedPrompt: string;
  setGeneratedPrompt: (prompt: string) => void;
  showEnhancedPrompt: boolean;
  setShowEnhancedPrompt: (show: boolean) => void;
  promptCopied: boolean;
  setPromptCopied: (copied: boolean) => void;
}

const FullscreenView: React.FC<FullscreenViewProps> = ({
  filteredNodes,
  currentProject,
  activeNodes,
  resetNetwork,
  toggleFullscreen,
  mode,
  showAIPanel,
  setShowAIPanel,
  aiResponse,
  setAIResponse,
  isLoadingAIResponse,
  aiPanelWidth,
  setAiPanelWidth,
  setIsResizing,
  apiKeys,
  setApiKeys,
  selectedAIProvider,
  setSelectedAIProvider,
  showApiKeyInput,
  setShowApiKeyInput,
  useBulbMode,
  setUseBulbMode,
  sendToLLM,
  aiProviders,
  generatedPrompt,
  setGeneratedPrompt,
  showEnhancedPrompt,
  setShowEnhancedPrompt,
  promptCopied,
  setPromptCopied
}) => {
  const [isGeneratingPrompt, setIsGeneratingPrompt] = useState(false);
  const aiPanelRef = useRef<HTMLDivElement>(null);
  const currentApiKey = apiKeys[selectedAIProvider] || '';

  // Generate prompt from active nodes
  const handleGeneratePrompt = useCallback(async () => {
    if (activeNodes.length === 0) {
      setGeneratedPrompt('No active nodes to generate prompt from. Please activate some nodes first.');
      return;
    }

    setIsGeneratingPrompt(true);
    try {
      // Create a simple prompt from active nodes since we don't have the full network state
      const nodeNames = activeNodes.map(node => node.name).join(', ');
      const nodeKeywords = activeNodes.flatMap(node => node.keywords || []).join(', ');
      
      const prompt = `Based on the following activated nodes and their keywords, please provide analysis:\n\nActivated Nodes: ${nodeNames}\n\nRelevant Keywords: ${nodeKeywords}\n\nPlease analyze these concepts and provide insights.`;
      
      setGeneratedPrompt(prompt);
    } catch (error) {
      console.error('Error generating prompt:', error);
      setGeneratedPrompt('Error generating prompt. Please try again.');
    } finally {
      setIsGeneratingPrompt(false);
    }
  }, [activeNodes, setGeneratedPrompt]);

  // Copy prompt to clipboard
  const handleCopyPrompt = useCallback(async () => {
    if (!generatedPrompt) return;
    
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setPromptCopied(true);
      setTimeout(() => setPromptCopied(false), 2000);
    } catch (error) {
      console.error('Failed to copy prompt:', error);
    }
  }, [generatedPrompt, setPromptCopied]);

  // Handle AI panel resize
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    setIsResizing(true);
    
    const handleMouseMove = (e: MouseEvent) => {
      const newWidth = window.innerWidth - e.clientX;
      const minWidth = 320;
      const maxWidth = Math.min(800, window.innerWidth * 0.4);
      const constrainedWidth = Math.max(minWidth, Math.min(maxWidth, newWidth));
      setAiPanelWidth(constrainedWidth);
    };
    
    const handleMouseUp = () => {
      setIsResizing(false);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
    
    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  }, [setIsResizing, setAiPanelWidth]);

  return (
    <div className="fixed inset-0 z-50 flex bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
      {/* Main Content Area */}
      <div className={`flex-1 flex flex-col ${showAIPanel ? 'mr-0' : ''}`}>
        {/* Fullscreen Header */}
        <div className="flex items-center justify-between p-4">
          <div className="flex items-center space-x-4">
            <h2 className="text-xl font-bold text-white">
              {currentProject.name} - Interactive Network
            </h2>
            {mode === 'interactive' && (
              <div className="flex items-center space-x-2 text-sm text-slate-300">
                <span>{activeNodes.length} active nodes</span>
              </div>
            )}
          </div>
          
          <div className="flex items-center space-x-2">
            <button
              onClick={resetNetwork}
              className="flex items-center space-x-2 px-3 py-2 bg-slate-700/80 hover:bg-slate-600/80 text-white rounded-lg transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset</span>
            </button>
            <button
              onClick={toggleFullscreen}
              className="flex items-center space-x-2 px-3 py-2 bg-slate-700/80 hover:bg-slate-600/80 text-white rounded-lg transition-colors"
            >
              <X className="w-4 h-4" />
              <span>Exit Fullscreen</span>
            </button>
          </div>
        </div>

        {/* Network Visualization */}
        <div className="flex-1 overflow-hidden">
          <NetworkVisualization
            nodes={filteredNodes}
            layers={currentProject?.settings?.layers ?? []}
            visibleLayers={currentProject?.settings?.layers?.map(l => l.id) ?? []}
            zoomLevel={1}
            showLabels={true}
            onNodeClick={() => {}}
            hideLabelBackground={true}
          />
        </div>

        {/* Bottom Prompt Controls */}
        {mode === 'interactive' && activeNodes.length > 0 && (
          <div className="p-4 bg-slate-800/50 backdrop-blur-sm border-t border-slate-700">
            <div className="max-w-4xl mx-auto">
              {/* Prompt Generation */}
              <div className="bg-slate-800/80 rounded-lg border border-slate-700">
                <div className="p-3 border-b border-slate-700">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-medium text-white">AI Prompt Generator</h3>
                    <div className="flex items-center space-x-2">
                      <button
                        onClick={handleGeneratePrompt}
                        disabled={isGeneratingPrompt || activeNodes.length === 0}
                        className="flex items-center space-x-1 px-2 py-1 text-xs bg-blue-500 hover:bg-blue-600 disabled:bg-slate-600 text-white rounded-md transition-colors"
                      >
                        {isGeneratingPrompt ? (
                          <Loader2 className="w-3 h-3 animate-spin" />
                        ) : (
                          <BrainCircuit className="w-3 h-3" />
                        )}
                        <span>{isGeneratingPrompt ? 'Generating...' : 'Generate Prompt'}</span>
                      </button>
                      
                      {generatedPrompt && (
                        <>
                          <button
                            onClick={() => setShowEnhancedPrompt(!showEnhancedPrompt)}
                            className="flex items-center space-x-1 px-2 py-1 text-xs text-slate-300 hover:text-white transition-colors"
                          >
                            {showEnhancedPrompt ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                            <span>{showEnhancedPrompt ? 'Hide' : ''} Magic</span>
                          </button>
                          
                          <button
                            onClick={handleCopyPrompt}
                            className="flex items-center space-x-1 px-2 py-1 text-xs text-slate-300 hover:text-white transition-colors"
                          >
                            {promptCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                            <span>{promptCopied ? 'Copied!' : 'Copy Prompt'}</span>
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                  
                  {/* Bulb/NoBulb Toggle and Send Button */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <span className="text-xs text-slate-400">Mode:</span>
                      <div className="flex bg-slate-700 rounded-lg p-1">
                        <button
                          onClick={() => setUseBulbMode(true)}
                          className={`flex items-center space-x-1 px-2 py-1 text-xs rounded transition-colors ${
                            useBulbMode 
                              ? 'bg-yellow-500 text-white shadow-sm' 
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M9 21c0 .5.4 1 1 1h4c.6 0 1-.5 1-1v-1H9v1zm3-19C8.1 2 5 5.1 5 9c0 2.4 1.2 4.5 3 5.7V17c0 .5.4 1 1 1h6c.6 0 1-.5 1-1v-2.3c1.8-1.3 3-3.4 3-5.7 0-3.9-3.1-7-7-7z"/>
                          </svg>
                          <span>Bulb</span>
                        </button>
                        <button
                          onClick={() => setUseBulbMode(false)}
                          className={`flex items-center space-x-1 px-2 py-1 text-xs rounded transition-colors ${
                            !useBulbMode 
                              ? 'bg-slate-600 text-white shadow-sm' 
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                          <span>NoBulb</span>
                        </button>
                      </div>
                    </div>
                    
                    <button 
                      onClick={() => {
                        sendToLLM();
                        setShowAIPanel(true);
                      }}
                      disabled={!generatedPrompt}
                      className={`flex items-center space-x-1 px-3 py-1 text-xs rounded-md transition-colors ${
                        useBulbMode 
                          ? 'bg-yellow-500 hover:bg-yellow-600 text-white' 
                          : 'bg-slate-600 hover:bg-slate-700 text-white'
                      } disabled:bg-slate-700 disabled:text-slate-400`}
                    >
                      <Send className="w-3 h-3" />
                      <span>Send to AI {useBulbMode ? '🔥' : '📄'}</span>
                    </button>
                  </div>
                </div>
                
                {generatedPrompt && (
                  <div className="p-3 max-h-32 overflow-y-auto">
                    <pre className="text-xs text-slate-300 whitespace-pre-wrap">{generatedPrompt}</pre>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* AI Response Panel */}
      {showAIPanel && (
        <>
          {/* Mobile Backdrop */}
          <div 
            className="md:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-40"
            onClick={() => setShowAIPanel(false)}
          />
          
          {/* AI Panel */}
          <div 
            ref={aiPanelRef}
            className={`${
              showAIPanel ? 'translate-x-0' : 'translate-x-full'
            } fixed md:relative top-0 right-0 h-full bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-700 transition-transform duration-300 ease-in-out z-50 md:z-auto flex flex-col`}
            style={{ 
              width: window.innerWidth < 768 ? '100%' : `${aiPanelWidth}px`
            }}
          >
            {/* Resize Handle - Desktop Only */}
            <div 
              className="hidden md:block absolute left-0 top-0 w-1 h-full bg-slate-300 dark:bg-slate-600 hover:bg-blue-500 dark:hover:bg-blue-400 cursor-col-resize transition-colors"
              onMouseDown={handleMouseDown}
            />
            
            {/* Panel Header */}
            <div className="flex items-center justify-between p-3 md:p-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50">
              <div className="flex items-center space-x-2">
                <BrainCircuit className="w-5 h-5 text-blue-500" />
                <h3 className="text-base md:text-lg font-semibold text-slate-800 dark:text-slate-200">AI Response</h3>
                <div className="hidden md:block text-xs text-slate-500 dark:text-slate-400">
                  {aiPanelWidth}px
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                {currentApiKey && (
                  <button 
                    onClick={() => {
                      const newKeys = { ...apiKeys };
                      newKeys[selectedAIProvider] = '';
                      setApiKeys(newKeys);
                      localStorage.removeItem(`${selectedAIProvider}_api_key`);
                      setShowApiKeyInput(true);
                      setAIResponse(`API key cleared. Please enter your ${aiProviders[selectedAIProvider].name} API key to continue.`);
                    }}
                    className="text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200"
                    title="Reset API Key"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 12H9v4a2 2 0 01-2 2H4a2 2 0 01-2-2v-3c0-1.1.9-2 2-2h3.764l4.35-4.35A6 6 0 0119 9z" />
                    </svg>
                  </button>
                )}
                <button
                  onClick={() => setShowAIPanel(false)}
                  className="md:hidden p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors bg-slate-200 dark:bg-slate-700 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
                <button
                  onClick={() => setShowAIPanel(false)}
                  className="hidden md:block p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            
            {/* API Key Input */}
            {(showApiKeyInput || !currentApiKey) && (
              <div className="p-3 md:p-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50">
                <div className="mb-3">
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Choose AI Provider:
                  </label>
                  <select
                    value={selectedAIProvider}
                    onChange={(e) => setSelectedAIProvider(e.target.value as 'openai' | 'claude' | 'perplexity' | 'gemini')}
                    className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {Object.entries(aiProviders).map(([key, provider]) => (
                      <option key={key} value={key}>
                        {provider.name} {provider.hasWebSearch ? '🌐' : ''} {apiKeys[key] ? '✅' : '🔑'}
                      </option>
                    ))}
                  </select>
                  <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {aiProviders[selectedAIProvider].description}
                    {aiProviders[selectedAIProvider].hasWebSearch && ' • Includes real-time web search'}
                  </div>
                </div>
                
                <div className="mb-2 text-sm text-slate-600 dark:text-slate-400">
                  Enter your {aiProviders[selectedAIProvider].name} API key:
                </div>
                <div className="flex space-x-2">
                  <input
                    type="password"
                    value={currentApiKey}
                    onChange={(e) => {
                      const newKeys = { ...apiKeys };
                      newKeys[selectedAIProvider] = e.target.value;
                      setApiKeys(newKeys);
                    }}
                    placeholder={aiProviders[selectedAIProvider].keyPrefix + '...'}
                    className="flex-1 px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <button
                    onClick={() => {
                      if (currentApiKey && currentApiKey.trim()) {
                        localStorage.setItem(`${selectedAIProvider}_api_key`, currentApiKey.trim());
                        setShowApiKeyInput(false);
                        sendToLLM();
                      }
                    }}
                    className="px-3 py-2 text-sm bg-blue-500 text-white rounded-md hover:bg-blue-600 transition-colors"
                    disabled={!currentApiKey || currentApiKey.trim() === ''}
                  >
                    Save
                  </button>
                </div>
                <div className="mt-2 text-xs text-slate-500 dark:text-slate-500">
                  Your API key is stored only in your browser and never sent to our servers.
                </div>
              </div>
            )}
            
            {/* Content */}
            <div className="flex-grow p-3 md:p-4 overflow-y-auto">
              {isLoadingAIResponse ? (
                <div className="flex flex-col items-center justify-center h-full space-y-4">
                  <Loader2 className="w-8 h-8 md:w-12 md:h-12 animate-spin text-blue-500" />
                  <div className="text-center space-y-2">
                    <p className="text-sm md:text-base font-medium text-slate-700 dark:text-slate-300">
                      Analyzing with {aiProviders[selectedAIProvider].name}...
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {useBulbMode ? 'Enhanced analysis with TypingBulb refinements' : 'Raw query analysis'}
                    </p>
                  </div>
                </div>
              ) : aiResponse ? (
                <div className="prose prose-sm md:prose-base max-w-none dark:prose-invert">
                  {aiResponse.split('\n\n').map((paragraph, i) => {
                    const trimmedParagraph = paragraph.trim();
                    
                    if (trimmedParagraph.startsWith('# ')) {
                      return <h1 key={i} className="text-xl md:text-2xl font-bold mb-4 text-slate-800 dark:text-slate-200">{trimmedParagraph.substring(2)}</h1>;
                    }
                    
                    if (trimmedParagraph.startsWith('## ')) {
                      return <h2 key={i} className="text-lg md:text-xl font-semibold mb-3 text-slate-800 dark:text-slate-200">{trimmedParagraph.substring(3)}</h2>;
                    }
                    
                    if (trimmedParagraph.startsWith('### ')) {
                      return <h3 key={i} className="text-base md:text-lg font-medium mb-2 text-slate-800 dark:text-slate-200">{trimmedParagraph.substring(4)}</h3>;
                    }
                    
                    if (trimmedParagraph.startsWith('•') || trimmedParagraph.startsWith('-') || trimmedParagraph.startsWith('*')) {
                      return (
                        <div key={i} className="mb-2 ml-4">
                          <p className="mb-0">{trimmedParagraph}</p>
                        </div>
                      );
                    }
                    
                    if (trimmedParagraph.length > 0) {
                      return <p key={i} className="mb-4 last:mb-0 leading-relaxed">{trimmedParagraph}</p>;
                    }
                    
                    return null;
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-center space-y-4 text-slate-500 dark:text-slate-400">
                  <div className="w-16 h-16 md:w-20 md:h-20 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center">
                    <BrainCircuit className="w-8 h-8 md:w-10 md:h-10" />
                  </div>
                  <div className="space-y-2">
                    <h3 className="text-lg font-medium text-slate-700 dark:text-slate-300">Ready for AI Analysis</h3>
                    <p className="text-sm max-w-xs">
                      Generate a prompt from activated nodes and send it to your preferred AI provider for analysis.
                    </p>
                  </div>
                  <div className="text-xs text-slate-400 dark:text-slate-500 space-y-1">
                    <p>💡 Activate nodes by typing keywords</p>
                    <p>🔥 Use Bulb mode for enhanced responses</p>
                    <p>📄 Use NoBulb mode for raw queries</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default FullscreenView;