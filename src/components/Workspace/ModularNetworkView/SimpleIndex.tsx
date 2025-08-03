import React, { useEffect, useCallback } from 'react';
import { useNetworkState } from '../../../hooks/useNetworkState';
import { useProjectManager } from '../../../hooks/useProjectManager';
import { generateLLMPrompt } from '../../../utils/promptGenerator';
import { Node as NetworkNode } from '../../../types';

// Modular hooks
import { useNetworkViewState } from './hooks/useNetworkViewState';
import { useResponsiveLayout } from './hooks/useResponsiveLayout';

// Existing components (reuse what works)
import NetworkVisualization from '../../NetworkVisualization';
import NetworkControls from '../NetworkView/NetworkControls';

/**
 * Simplified Modular NetworkView - Working Version
 * This version focuses on core functionality with minimal changes
 * to ensure it works before adding complex features
 */
const SimpleModularNetworkView: React.FC = () => {
  // Core hooks
  const { currentProject } = useProjectManager();
  const { networkState, activateByKeyword, resetNetwork } = useNetworkState();
  
  // Modular state management
  const { state, actions } = useNetworkViewState();
  const layout = useResponsiveLayout();

  // Auto-generate prompt when network state changes
  useEffect(() => {
    if (networkState) {
      const activatedNodes = networkState.nodes.filter(node => node.activated);
      
      if (activatedNodes.length > 0 || (state.keyword && state.keyword.trim() !== '')) {
        const prompt = generateLLMPrompt(state.keyword, networkState);
        actions.setGeneratedPrompt(prompt);
        actions.setShowLLMPrompt(true);
      } else {
        actions.setGeneratedPrompt('');
        actions.setShowLLMPrompt(false);
      }
    }
  }, [state.keyword, networkState, actions]);

  // Handle node click
  const handleNodeClick = useCallback((node: NetworkNode) => {
    if (state.mode === 'interactive' && node.keywords.length > 0) {
      const keyword = node.keywords[0];
      actions.setKeyword(keyword);
      activateByKeyword(keyword);
    }
  }, [state.mode, actions, activateByKeyword]);

  // Handle reset
  const handleReset = useCallback(() => {
    resetNetwork();
    actions.setKeyword('');
    actions.setIsProcessing(false);
    actions.setGeneratedPrompt('');
    actions.setShowAIPanel(false);
    actions.setAIResponse('');
  }, [resetNetwork, actions]);

  // Simple send to LLM function
  const sendToLLM = useCallback(() => {
    console.log('Send to LLM called with prompt:', state.generatedPrompt);
    actions.setShowAIPanel(true);
    actions.setAIResponse('This is a simplified version. AI integration will be added in the next phase.');
  }, [state.generatedPrompt, actions]);

  return (
    <div className="h-full flex flex-col bg-gray-50 dark:bg-gray-900">
      {/* Simple Header */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-green-500 rounded-full"></div>
            <span className="text-sm font-medium text-gray-900 dark:text-white">
              🧪 Modular NetworkView - {currentProject?.name || 'No Project'}
            </span>
          </div>
          
          <div className="flex items-center space-x-2">
            <button
              onClick={() => actions.setShowLabels(!state.showLabels)}
              className="px-3 py-1 bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-300 rounded-lg text-sm"
            >
              {state.showLabels ? 'Hide Labels' : 'Show Labels'}
            </button>
            
            <button
              onClick={() => actions.setShowAIPanel(!state.showAIPanel)}
              className="px-3 py-1 bg-green-100 dark:bg-green-900 text-green-800 dark:text-green-300 rounded-lg text-sm"
            >
              {state.showAIPanel ? 'Hide AI' : 'Show AI'}
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Controls Panel */}
        <div 
          className="bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 overflow-y-auto"
          style={{ width: `${state.controlsPanelWidth}px` }}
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

        {/* Network Display */}
        <div className="flex-1 flex flex-col">
          <div className="flex-1 relative">
            <NetworkVisualization
              nodes={networkState?.nodes || []}
              connections={networkState?.connections || []}
              onNodeClick={handleNodeClick}
              showLabels={state.showLabels}
              hideLabelBackground={layout.isMobile}
              className="w-full h-full"
            />
            
            {/* Simple stats overlay */}
            <div className="absolute top-4 left-4 bg-white dark:bg-gray-800 bg-opacity-90 rounded-lg px-3 py-2 shadow-sm">
              <div className="text-xs text-gray-600 dark:text-gray-300">
                <div>Nodes: {networkState?.nodes?.length || 0}</div>
                <div>Connections: {networkState?.connections?.length || 0}</div>
                <div>Active: {networkState?.nodes?.filter(n => n.activated).length || 0}</div>
              </div>
            </div>
          </div>

          {/* Simple Prompt Panel */}
          {state.showLLMPrompt && (
            <div className="border-t border-gray-200 dark:border-gray-700 p-4 bg-blue-50 dark:bg-blue-900/20">
              <div className="flex items-center justify-between mb-2">
                <h4 className="text-sm font-medium text-blue-800 dark:text-blue-300">
                  Generated Prompt
                </h4>
                <div className="flex space-x-2">
                  <button
                    onClick={() => navigator.clipboard.writeText(state.generatedPrompt)}
                    className="px-2 py-1 bg-blue-100 dark:bg-blue-800 text-blue-800 dark:text-blue-200 rounded text-xs"
                  >
                    Copy
                  </button>
                  <button
                    onClick={sendToLLM}
                    className="px-2 py-1 bg-green-100 dark:bg-green-800 text-green-800 dark:text-green-200 rounded text-xs"
                  >
                    Send to AI
                  </button>
                </div>
              </div>
              <div className="text-xs text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-800 rounded p-2 max-h-32 overflow-y-auto">
                {state.generatedPrompt || 'No prompt generated yet.'}
              </div>
            </div>
          )}
        </div>

        {/* Simple AI Panel */}
        {state.showAIPanel && (
          <div 
            className="bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 overflow-y-auto"
            style={{ width: `${state.aiPanelWidth}px` }}
          >
            <div className="p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  AI Response
                </h3>
                <button
                  onClick={() => actions.setShowAIPanel(false)}
                  className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200"
                >
                  ×
                </button>
              </div>
              
              <div className="text-sm text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-700 rounded p-3">
                {state.aiResponse || 'No response yet. Send a prompt to get started.'}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SimpleModularNetworkView;
