import React, { useState, useCallback } from 'react';
import { useNetworkState } from '../../../hooks/useNetworkState';
import { useProjectManager } from '../../../hooks/useProjectManager';

import NetworkViewHeader from './NetworkViewHeader';
import NetworkMetrics from './NetworkMetrics';
import NetworkVisualization from '../../NetworkVisualization';
import NetworkControls from './NetworkControls';
import NetworkFooter from './NetworkFooter';
import FullscreenView from './FullscreenView';
import AIPromptPanel from '../AIPromptPanel/AIPromptPanel';
// Removed ActivationControls import - using NetworkControls instead

const NetworkView: React.FC = () => {
  const { currentProject } = useProjectManager();
  const { networkState, resetNetwork, activationMode, toggleActivationMode } = useNetworkState();
  const [searchTerm, setSearchTerm] = useState('');
  const [showInactive, setShowInactive] = useState(true);
  const [selectedLayer, setSelectedLayer] = useState<number | null>(null);
  const [mode, setMode] = useState<'analysis' | 'interactive'>('interactive');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isControlsPanelCollapsed, setIsControlsPanelCollapsed] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1.0);
  const [showLabels, setShowLabels] = useState(true);
  // Removed unused showNodeDetails state

  // Comprehensive reset function that mimics the bottom panel reset
  const handleComprehensiveReset = useCallback(() => {
    resetNetwork();
    setSearchTerm('');
    // Note: keyword, selectedScenario, isProcessing, isTyping, generatedPrompt, 
    // showAIPanel, aiResponse, and layersVersion are handled in the main NetworkView.tsx
    // This function provides basic reset for the index view
  }, [resetNetwork]);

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

  if (!networkState) {
    return (
      <div className="p-6 text-center text-slate-500 dark:text-slate-400">
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p>Loading network state for {currentProject.name}...</p>
          </div>
        </div>
      </div>
    );
  }

  const filteredNodes = networkState.nodes.filter(node => {
    const matchesSearch = node.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         node.keywords.some(k => k.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesLayer = selectedLayer === null || node.layer === selectedLayer;
    const matchesActive = showInactive || node.activated;
    
    return matchesSearch && matchesLayer && matchesActive;
  });

  const filteredConnections = networkState.connections.filter(conn => {
    const fromNode = networkState.nodes.find(n => n.id === conn.fromNodeId);
    const toNode = networkState.nodes.find(n => n.id === conn.toNodeId);
    
    return filteredNodes.some(n => n.id === fromNode?.id) && 
           filteredNodes.some(n => n.id === toNode?.id);
  });

  const activeNodes = networkState.nodes.filter(n => n.activated);

  // Fullscreen component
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
      {networkState.nodes.length > 0 && (
        <NetworkMetrics networkState={networkState} activeNodes={activeNodes} />
      )}

      <div className="h-full flex">
        {/* Left Panel - Interactive Controls */}
        {mode === 'interactive' && (
          <NetworkControls 
            networkState={networkState}
            isCollapsed={isControlsPanelCollapsed}
            setIsCollapsed={setIsControlsPanelCollapsed}
            currentProject={currentProject}
            onReset={handleComprehensiveReset}
          />
        )}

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

            {/* AI Prompt Panel - Shows when nodes are activated */}
            {networkState.nodes.some(node => node.activated) && (
              <div className="border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                <AIPromptPanel
                  useBulbMode={true}
                  networkState={networkState}
                  onResponseReceived={(response) => {
                    console.log('AI Response received:', response);
                  }}
                />
              </div>
            )}
          </div>

          {/* Footer Stats */}
          <NetworkFooter 
            currentProject={currentProject}
            filteredNodes={filteredNodes}
            filteredConnections={filteredConnections}
            networkState={networkState}
          />
        </div>
      </div>
    </div>
  );
};

export default NetworkView;