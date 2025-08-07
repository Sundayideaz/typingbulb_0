import React, { useState, useCallback } from 'react';
import { PrimaryToolbar } from './components/Toolbar/PrimaryToolbar';
import { QiResponsePanel } from './components/AIPanel/QiResponsePanel';
import { PromptGenerationPanel } from './components/PromptPanel/PromptGenerationPanel';
import { useResponsive } from './hooks/useResponsive';
import { NetworkState, Project, Node } from '../../../types';
import { AIProvider } from '../ModularNetworkView/types';

/**
 * ModularNetworkView V2 - Standalone Version
 * 
 * This is a standalone version that doesn't depend on authentication
 * or external data sources. Perfect for testing and demonstrations.
 */
const ModularNetworkViewStandalone: React.FC = () => {
  const { isMobile } = useResponsive();
  const [showAIPanel, setShowAIPanel] = useState(false);
  const [showPromptPanel, setShowPromptPanel] = useState(false);

  // Mock network state
  const mockNetworkState: NetworkState = {
    nodes: [
      { 
        id: '1', 
        name: 'Node 1',
        label: 'Node 1', 
        keywords: ['demo'],
        layer: 0,
        x: 100, 
        y: 100, 
        activated: true,
        activationStrength: 0.8,
        createdAt: new Date()
      },
      { 
        id: '2', 
        name: 'Node 2',
        label: 'Node 2', 
        keywords: ['test'],
        layer: 0,
        x: 200, 
        y: 150, 
        activated: true,
        activationStrength: 0.6,
        createdAt: new Date()
      },
      { 
        id: '3', 
        name: 'Node 3',
        label: 'Node 3', 
        keywords: ['sample'],
        layer: 1,
        x: 150, 
        y: 200, 
        activated: false,
        activationStrength: 0.0,
        createdAt: new Date()
      },
    ],
    connections: [
      { id: 'c1', fromNodeId: '1', toNodeId: '2', weight: 0.8, activated: true, createdAt: new Date() },
      { id: 'c2', fromNodeId: '2', toNodeId: '3', weight: 0.6, activated: true, createdAt: new Date() },
    ],
    scenarios: [],
    activationHistory: [],
    metrics: {
      totalActivations: 2,
      averageActivationTime: 150,
      mostActiveNodes: ['1', '2'],
      connectionUtilization: 0.7,
      layerDistribution: { '0': 2, '1': 1 }
    }
  };

  // Mock project
  const mockProject: Project = {
    id: 'demo-project',
    name: 'Demo Project',
    description: 'Demo project for standalone testing',
    createdAt: new Date(),
    lastModified: new Date(),
    networkState: mockNetworkState,
    settings: {
      layers: [
        { id: 'layer1', name: 'Layer 1', position: 0, color: '#3498db', createdAt: new Date(), updatedAt: new Date() },
        { id: 'layer2', name: 'Layer 2', position: 1, color: '#2ecc71', createdAt: new Date(), updatedAt: new Date() },
      ],
      // Removed non-existent properties and added required ones
      theme: 'dark',
      visualizationMode: 'standard',
      defaultLayer: 0,
      autoSave: true,
      nodeSize: 2,
      keywordCategories: []
    },
  };

  // Handle node selection - used in the network visualization
  const handleNodeClick = useCallback((node: Node) => {
    console.log('Node clicked:', node);
  }, []);

  // Handle network reset
  const handleReset = useCallback(() => {
    console.log('Network reset');
    setShowAIPanel(false);
    setShowPromptPanel(false);
  }, []);

  // Toggle panels
  const toggleAIPanel = useCallback(() => {
    setShowAIPanel(prev => !prev);
    if (showPromptPanel) setShowPromptPanel(false);
  }, [showPromptPanel]);

  const togglePromptPanel = useCallback(() => {
    setShowPromptPanel(prev => !prev);
    if (showAIPanel) setShowAIPanel(false);
  }, [showAIPanel]);
  
  // Suppress unused variable warning - may be used for future features
  void togglePromptPanel;

  return (
    <div className="h-full flex flex-col bg-gray-50 dark:bg-gray-900">
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center gap-3">
          <h1 className="text-xl font-semibold text-gray-900 dark:text-white">
            Network View
          </h1>
          <span className="px-2 py-1 text-xs font-medium bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded">
            Modular V2 - Standalone
          </span>
        </div>
        
        <PrimaryToolbar
          onToggleAI={toggleAIPanel}
          onReset={handleReset}
          showAIPanel={showAIPanel}
          isMobile={isMobile}
        />
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Panel - Controls (Desktop only) */}
        {!isMobile && (
          <div className="w-80 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 overflow-y-auto">
            <div className="p-4">
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-4">
                Network Controls
              </h3>
              
              {/* Mock Controls */}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Search
                  </label>
                  <input
                    type="text"
                    className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white"
                    placeholder="Search nodes..."
                  />
                </div>
                
                <div>
                  <label className="flex items-center">
                    <input
                      type="checkbox"
                      defaultChecked
                      className="rounded border-gray-300 dark:border-gray-600"
                    />
                    <span className="ml-2 text-sm text-gray-700 dark:text-gray-300">
                      Show inactive nodes
                    </span>
                  </label>
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Layer
                  </label>
                  <select className="w-full px-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md bg-white dark:bg-gray-700 text-gray-900 dark:text-white">
                    <option value="">All Layers</option>
                    <option value="0">Layer 1</option>
                    <option value="1">Layer 2</option>
                  </select>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Center - Network Visualization */}
        <div className="flex-1 relative">
          <div className="w-full h-full flex items-center justify-center bg-gray-100 dark:bg-gray-800">
            <div className="text-center">
              <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mb-4 mx-auto">
                <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </div>
              <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
                Network Visualization Ready
              </h3>
              <p className="text-gray-600 dark:text-gray-400 mb-4">
                This is a standalone demo of the ModularNetworkView V2 component.
              </p>
              <div className="text-sm text-gray-500 dark:text-gray-400">
                <div>Nodes: {mockNetworkState.nodes.length}</div>
                <div>Connections: {mockNetworkState.connections.length}</div>
                {/* Use the handleNodeClick function to demonstrate it's being used */}
                <button 
                  onClick={() => handleNodeClick(mockNetworkState.nodes[0])} 
                  className="mt-4 px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600"
                >
                  Test Node Click
                </button>
              </div>
            </div>
          </div>

          {/* Network Stats Overlay */}
          <div className="absolute top-4 left-4 bg-white dark:bg-gray-800 bg-opacity-90 dark:bg-opacity-90 backdrop-blur-sm rounded-lg px-3 py-2 shadow-sm">
            <div className="text-xs text-gray-600 dark:text-gray-300">
              <div>Demo Mode</div>
              <div>Status: Ready</div>
            </div>
          </div>
        </div>

        {/* Right Panel - AI/Prompt (when active) */}
        {(showAIPanel || showPromptPanel) && (
          <div className="w-96 bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700">
            {showAIPanel && (
              <QiResponsePanel
                networkState={mockNetworkState}
                currentProject={mockProject}
                onClose={() => setShowAIPanel(false)}
                isLoading={false}
                aiResponse=""
                currentApiKey=""
                selectedProvider={"openai" as AIProvider}
                aiProviders={{
                  openai: { name: 'OpenAI GPT-4', description: 'OpenAI models', hasWebSearch: true, keyPrefix: 'sk-' },
                  claude: { name: 'Claude 3.5', description: 'Anthropic Claude', hasWebSearch: false, keyPrefix: 'sk-ant-' },
                  perplexity: { name: 'Perplexity AI', description: 'Web search AI', hasWebSearch: true, keyPrefix: 'pplx-' },
                  gemini: { name: 'Google Gemini', description: 'Google AI', hasWebSearch: true, keyPrefix: 'AIza' }
                }}
                onProviderChange={() => {}}
                onApiKeyUpdate={() => {}}
              />
            )}
            {showPromptPanel && (
              <PromptGenerationPanel
                networkState={mockNetworkState}
                currentProject={mockProject}
                onClose={() => setShowPromptPanel(false)}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default ModularNetworkViewStandalone;
