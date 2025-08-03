import React, { useCallback } from 'react';
import { generateLLMPrompt } from '../../../utils/promptGenerator';
import { Node as NetworkNode } from '../../../types';

// Modular hooks
import { useNetworkViewState } from './hooks/useNetworkViewState';
import { useResponsiveLayout } from './hooks/useResponsiveLayout';

// Mock data hooks
import { useMockNetworkState, useMockProjectManager } from './MockDataProvider';

// Existing components (reuse what works)
import NetworkVisualization from '../../NetworkVisualization';
import NetworkControls from '../NetworkView/NetworkControls';

/**
 * Simplified Modular NetworkView with Mock Data - For Playwright Testing
 * This version uses mock data providers instead of real hooks
 */
const SimpleModularNetworkViewWithMocks: React.FC = () => {
  // Mock data hooks
  const { currentProject } = useMockProjectManager();
  const { networkState, resetNetwork } = useMockNetworkState();

  // Modular state management
  const { state, actions } = useNetworkViewState();
  const { isMobile, isMobileView, panelWidth } = useResponsiveLayout();

  // Handlers
  const handleNodeClick = useCallback((node: NetworkNode) => {
    console.log('Node clicked:', node.name);
    // For now, just log the node click since setSelectedNode doesn't exist in actions
    // actions.setSelectedNode(node.id);
  }, []);

  const handleReset = useCallback(() => {
    resetNetwork();
    // actions.resetState(); // TODO: Fix type issue
    console.log('Reset called');
  }, [resetNetwork]);

  const sendToLLM = useCallback(() => {
    if (!networkState || !currentProject) return;
    
    const prompt = generateLLMPrompt('test-keyword', networkState);
    console.log('Generated prompt:', prompt);
    actions.setGeneratedPrompt(prompt);
  }, [networkState, currentProject, actions]);

  // Loading state
  if (!networkState || !currentProject) {
    return (
      <div className="h-screen flex items-center justify-center" data-testid="loading-state">
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading mock data...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen flex flex-col bg-gray-50 dark:bg-gray-900" data-testid="simple-modular-network-view">
      {/* Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 p-4" data-testid="header">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-semibold text-gray-900 dark:text-white" data-testid="project-name">
              {currentProject.name}
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400" data-testid="project-description">
              {currentProject.description}
            </p>
          </div>
          <div className="flex items-center gap-2" data-testid="header-controls">
            <span className="text-sm text-gray-500" data-testid="node-count">
              {networkState.nodes.length} nodes
            </span>
            <span className="text-sm text-gray-500" data-testid="connection-count">
              {networkState.connections.length} connections
            </span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex">
        {/* Controls Panel */}
        {!isMobileView && (
          <div 
            className="bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 overflow-y-auto"
            style={{ width: panelWidth }}
            data-testid="controls-panel"
          >
            <div className="p-4">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Interactive Controls
              </h3>
              
              {/* Reuse existing NetworkControls */}
              {networkState && currentProject && (
                <NetworkControls
                  networkState={networkState}
                  currentProject={currentProject}
                  onReset={handleReset}
                  sendToLLM={sendToLLM}
                />
              )}
            </div>
          </div>
        )}

        {/* Network Visualization */}
        <div className="flex-1 relative" data-testid="network-visualization">
          <NetworkVisualization
            nodes={networkState.nodes}
            connections={networkState.connections}
            layers={currentProject.settings.layers}
            onNodeClick={handleNodeClick}
            zoomLevel={state.zoomLevel}
            showLabels={state.showLabels}
            className="w-full h-full"
          />

          {/* Network Stats Overlay */}
          <div className="absolute top-4 left-4 bg-white dark:bg-gray-800 rounded-lg shadow-lg p-3" data-testid="network-stats">
            <div className="text-sm space-y-1">
              <div className="font-medium text-gray-900 dark:text-white">Network Stats</div>
              <div className="text-gray-600 dark:text-gray-400">
                Active: {networkState.nodes.filter(n => n.activated).length}
              </div>
              <div className="text-gray-600 dark:text-gray-400">
                Total Activations: {networkState.metrics.totalActivations}
              </div>
              <div className="text-gray-600 dark:text-gray-400">
                Avg Time: {networkState.metrics.averageActivationTime}ms
              </div>
            </div>
          </div>

          {/* Mobile Controls */}
          {isMobileView && (
            <div className="absolute bottom-4 left-4 right-4" data-testid="mobile-controls">
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4">
                <div className="flex items-center justify-between">
                  <button
                    onClick={handleReset}
                    className="px-4 py-2 bg-red-500 text-white rounded hover:bg-red-600"
                    data-testid="mobile-reset-button"
                  >
                    Reset
                  </button>
                  <button
                    onClick={sendToLLM}
                    className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
                    data-testid="mobile-llm-button"
                  >
                    Send to AI
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Debug Info (only in development) */}
      {process.env.NODE_ENV === 'development' && (
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border-t border-yellow-200 dark:border-yellow-800 p-2" data-testid="debug-info">
          <div className="text-xs text-yellow-800 dark:text-yellow-200">
            Debug: isMobile={isMobile.toString()}, isMobileView={isMobileView.toString()}, panelWidth={panelWidth}
          </div>
        </div>
      )}
    </div>
  );
};

export default SimpleModularNetworkViewWithMocks;
