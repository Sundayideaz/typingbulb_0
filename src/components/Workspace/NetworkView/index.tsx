import React, { useState, useEffect } from 'react'; // Cleaned up unused imports
import { useNetworkState } from '../../../hooks/useNetworkState';
import { useProjectManager } from '../../../hooks/useProjectManager';

import NetworkViewHeader from './NetworkViewHeader';
import NetworkMetrics from './NetworkMetrics';
import NetworkVisualization from '../../NetworkVisualization';
import NetworkFooter from './NetworkFooter';
import FullscreenView from './FullscreenView';
import EnhancedPromptDisplay from './EnhancedPromptDisplay';
import NetworkControls from './NetworkControls';
import { generateLLMPrompt } from '../../../utils/promptGenerator';
import type { Node, Connection, NetworkState } from '../../../types';
// Removed ActivationControls import - using NetworkControls instead

const NetworkView: React.FC = () => {
  // Remove unused variables and imports below as needed
  // Hooks must be called unconditionally at the top
  const { currentProject } = useProjectManager();
  const { networkState, resetNetwork, activationMode, toggleActivationMode } = useNetworkState();
  const [searchTerm, setSearchTerm] = useState('');
  const [showInactive, setShowInactive] = useState(true);
  const [selectedLayer, setSelectedLayer] = useState<number | null>(null);
  const [mode, setMode] = useState<'analysis' | 'interactive'>('interactive');
  const [isFullscreen, setIsFullscreen] = useState(false);

  // --- LLM Prompt State ---
  const [keyword, setKeyword] = useState('');
  const [generatedPrompt, setGeneratedPrompt] = useState('');
  const [showLLMPrompt, setShowLLMPrompt] = useState(false);
  const [showEnhancedPrompt, setShowEnhancedPrompt] = useState(false);
  const [promptCopied, setPromptCopied] = useState(false);

  // --- END LLM Prompt State ---
  // (All hooks are already declared above; duplicate declarations removed)


  const [zoomLevel, setZoomLevel] = useState(1.0);
  const [showLabels, setShowLabels] = useState(true);

  // --- Prompt Generation Effect ---
  useEffect(() => {
    if (networkState) {
      const activatedNodes = networkState.nodes.filter(node => node.activated);
      if (activatedNodes.length > 0 || (keyword && keyword.trim() !== '')) {
        const prompt = generateLLMPrompt(keyword, networkState);
        setGeneratedPrompt(prompt);
        setShowLLMPrompt(true);
      } else {
        setShowLLMPrompt(false);
        setGeneratedPrompt('');
      }
    }
  }, [keyword, networkState]);
  // --- END Prompt Generation Effect ---

  if (!currentProject) {
    return (
      <div className="p-6 text-center text-slate-500 dark:text-slate-400">
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p>Loading project...</p>
          </div>
        </div>
      </div>
    );
  }

    if (networkState) {
      const activatedNodes = networkState.nodes.filter(node => node.activated);
      if (activatedNodes.length > 0 || (keyword && keyword.trim() !== '')) {
        const prompt = generateLLMPrompt(keyword, networkState);
        setGeneratedPrompt(prompt);
        setShowLLMPrompt(true);
      } else {
        setShowLLMPrompt(false);
    const matchesSearch = node.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         node.keywords.some((k: string) => k.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesLayer = selectedLayer === null || node.layer === selectedLayer;
    const matchesActive = showInactive || node.activated;
    
    return matchesSearch && matchesLayer && matchesActive;
  }) || [];

  const filteredConnections = networkState?.connections?.filter((conn: Connection) => {
    const fromNode = networkState.nodes.find((n: Node) => n.id === conn.fromNodeId);
    const toNode = networkState.nodes.find((n: Node) => n.id === conn.toNodeId);
    
    return filteredNodes.some((n: Node) => n.id === fromNode?.id) && 
           filteredNodes.some((n: Node) => n.id === toNode?.id);
  }) || [];

  const activeNodes = networkState?.nodes?.filter((n: Node) => n.activated) || [];

  if (isFullscreen) {
    return (
      <FullscreenView 
        filteredNodes={filteredNodes}
        currentProject={currentProject}
        activeNodes={activeNodes}
        resetNetwork={resetNetwork}
        toggleFullscreen={() => setIsFullscreen(false)}
        mode={mode}
        // Default AI panel props to satisfy TypeScript
        showAIPanel={false}
        setShowAIPanel={() => {}}
        aiResponse=""
        setAIResponse={() => {}}
        isLoadingAIResponse={false}
        aiPanelWidth={400}
        setAiPanelWidth={() => {}}
        setIsResizing={() => {}}
        apiKeys={{}}
        setApiKeys={() => {}}
        selectedAIProvider="openai"
        setSelectedAIProvider={() => {}}
        showApiKeyInput={false}
        setShowApiKeyInput={() => {}}
        useBulbMode={false}
        setUseBulbMode={() => {}}
        sendToLLM={() => {}}
        aiProviders={{
          openai: { name: 'OpenAI', description: 'GPT-4', hasWebSearch: false, keyPrefix: 'sk-' },
          claude: { name: 'Claude', description: 'Claude 3', hasWebSearch: false, keyPrefix: 'sk-' },
          perplexity: { name: 'Perplexity', description: 'Perplexity AI', hasWebSearch: true, keyPrefix: 'pplx-' },
          gemini: { name: 'Gemini', description: 'Google Gemini', hasWebSearch: false, keyPrefix: 'AI' }
        }}
        generatedPrompt=""
        setGeneratedPrompt={() => {}}
        showEnhancedPrompt={false}
        setShowEnhancedPrompt={() => {}}
        promptCopied={false}
        setPromptCopied={() => {}}
      />
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <NetworkViewHeader 
        currentProject={currentProject}
        mode={mode}
        setMode={setMode}
        activeNodes={activeNodes}
        showInactive={showInactive}
        setShowInactive={setShowInactive}
        toggleFullscreen={() => setIsFullscreen(true)}
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        selectedLayer={selectedLayer}
        setSelectedLayer={setSelectedLayer}
      />

      {/* Network Metrics - Always displayed when nodes exist */}
      {(networkState?.nodes?.length ?? 0) > 0 && (
        <NetworkMetrics networkState={networkState!} activeNodes={activeNodes as import('../../../../types').Node[]} />
      )}

      <div className="h-full flex">
        {/* Controls Panel (left) */}
        <div className="hidden md:block w-60 bg-slate-50 dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
          <NetworkControls
            networkState={networkState!}
            isCollapsed={false}
            setIsCollapsed={() => {}}
            currentProject={currentProject}
            onReset={resetNetwork}
            setParentKeyword={setKeyword}
          />
        </div>
        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Simple zoom and view controls */}
          <div className="p-2 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <button 
                  className="flex items-center justify-center w-8 h-8 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors" 
                  onClick={() => setZoomLevel(Math.min(zoomLevel + 0.1, 2.0))}
                  title="Zoom In"
                >
                  <span className="text-sm font-bold">+</span>
                </button>
                <div className="text-sm font-medium text-slate-700 dark:text-slate-300 min-w-[3rem] text-center">
                  {Math.round(zoomLevel * 100)}%
                </div>
                <button 
                  className="flex items-center justify-center w-8 h-8 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors" 
                  onClick={() => setZoomLevel(Math.max(zoomLevel - 0.1, 0.5))}
                  title="Zoom Out"
                >
                  <span className="text-sm font-bold">-</span>
                </button>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setShowLabels(!showLabels)}
                  className={`px-3 py-1 text-xs rounded transition-colors ${
                    showLabels 
                      ? 'bg-blue-500 text-white' 
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Labels
                </button>
                <button
                  onClick={toggleActivationMode}
                  className={`px-3 py-1 text-xs rounded transition-colors ${
                    activationMode === 'multiple' 
                      ? 'bg-green-500 text-white' 
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {activationMode === 'multiple' ? 'Multi' : 'Single'}
                </button>
              </div>
            </div>
          </div>
          
          {/* Visualization and AI Panel Container */}
          <div className="flex-1 flex flex-col min-h-0">
            {/* Visualization */}
            <div className="flex-1 p-4 min-h-0">
              <NetworkVisualization
                nodes={filteredNodes}
                connections={filteredConnections}
                nodeSize={currentProject?.settings?.nodeSize}
                className="h-full w-full"
              />
            </div>

            {/* --- LLM Prompt Panel (Bottom) --- */}
            {showLLMPrompt && (
              <div className="border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-0">
                <div className="max-w-6xl mx-auto px-4 pt-3 pb-2">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-slate-700 dark:text-slate-300">Generated Prompt</span>
                      <button 
                        onClick={() => setShowEnhancedPrompt(!showEnhancedPrompt)}
                        className="ml-2 px-2 py-1 text-xs rounded bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 hover:bg-purple-200 dark:hover:bg-purple-800/50 transition-colors"
                        title="Show AI enhancements added to prompt"
                      >{showEnhancedPrompt ? 'Hide' : 'Show'} Enhancements</button>
                      <button
                        onClick={() => {
                          if (generatedPrompt) {
                            navigator.clipboard.writeText(generatedPrompt);
                            setPromptCopied(true);
                            setTimeout(() => setPromptCopied(false), 2000);
                          }
                        }}
                        className={`ml-2 px-2 py-1 text-xs rounded bg-blue-600 hover:bg-blue-700 text-white transition-colors ${promptCopied ? 'bg-green-600' : ''}`}
                        title="Copy prompt to clipboard"
                      >{promptCopied ? 'Copied!' : 'Copy Prompt'}</button>
                    </div>
                  </div>
                  <div className="mb-2">
                    <pre className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap overflow-x-auto max-h-40 overflow-y-auto bg-slate-50 dark:bg-slate-900 p-2 rounded border">{generatedPrompt}</pre>
                  </div>
                  {showEnhancedPrompt && (
                    <div className="mb-2">
                      <EnhancedPromptDisplay keyword={keyword} networkState={networkState!} generatedPrompt={generatedPrompt} />
                    </div>
                  )}
                  {/* Optionally, add send-to-LLM button here if needed */}
                </div>
              </div>
            )}
          </div>

          {/* Footer Stats */}
          <NetworkFooter 
            currentProject={currentProject}
            filteredNodes={filteredNodes}
            filteredConnections={filteredConnections}
            networkState={networkState!}
          />
        </div>
      </div>
    </div>
  );
};

export default NetworkView;