import React, { useEffect, useCallback } from 'react';
import { useNetworkState } from '../../hooks/useNetworkState';
import { useProjectManager } from '../../hooks/useProjectManager';
import { generateLLMPrompt } from '../../utils/promptGenerator';
import { calculateLLMCost, LLMCostTracker } from '../../utils/llmCostCalculator';

// Modular components
import { useNetworkViewState } from './hooks/useNetworkViewState';
import { useAIProvider } from './hooks/useAIProvider';
import { useResponsiveLayout } from './hooks/useResponsiveLayout';
import { AIService } from './services/aiService';

// UI Components
import PrimaryToolbar from './components/Layout/PrimaryToolbar';
import ControlsPanel from './components/ControlPanel/ControlsPanel';
import NetworkCanvas from './components/NetworkDisplay/NetworkCanvas';
import AIResponsePanel from './components/AIPanel/AIResponsePanel';
import PromptGenerationPanel from './components/PromptPanel/PromptGenerationPanel';

// Types
import { Node as NetworkNode } from '../../types';
import { NetworkViewProps } from './types';

const ModularNetworkView: React.FC<NetworkViewProps> = ({
  className = '',
  onNodeClick,
  onKeywordChange
}) => {
  // Core hooks
  const { currentProject } = useProjectManager();
  const { networkState, activateByKeyword, resetNetwork } = useNetworkState();
  
  // Modular state management
  const { state, actions } = useNetworkViewState();
  const aiProvider = useAIProvider();
  const layout = useResponsiveLayout();
  
  // Services
  const aiService = AIService.getInstance();
  const costTracker = React.useMemo(() => new LLMCostTracker(), []);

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
      onKeywordChange?.(keyword);
    }
    onNodeClick?.(node);
  }, [state.mode, actions, activateByKeyword, onNodeClick, onKeywordChange]);

  // Handle reset
  const handleReset = useCallback(() => {
    resetNetwork();
    actions.setKeyword('');
    actions.setSelectedScenario('');
    actions.setIsProcessing(false);
    actions.setIsTyping(false);
    actions.setGeneratedPrompt('');
    actions.setShowAIPanel(false);
    actions.setAIResponse('');
  }, [resetNetwork, actions]);

  // Handle prompt copy
  const handleCopyPrompt = useCallback(() => {
    if (state.generatedPrompt) {
      navigator.clipboard.writeText(state.generatedPrompt);
      actions.setPromptCopied(true);
      setTimeout(() => actions.setPromptCopied(false), 2000);
    }
  }, [state.generatedPrompt, actions]);

  // Keyboard shortcuts for zoom
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Only handle zoom shortcuts when not in input fields
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }

      if (e.ctrlKey || e.metaKey) {
        switch (e.key) {
          case '=':
          case '+':
            e.preventDefault();
            actions.setZoomLevel(Math.min(state.zoomLevel * 1.2, 3));
            break;
          case '-':
            e.preventDefault();
            actions.setZoomLevel(Math.max(state.zoomLevel * 0.8, 0.1));
            break;
          case '0':
            e.preventDefault();
            actions.setZoomLevel(1);
            break;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [actions, state.zoomLevel]);

  // Enhanced prompt generation
  const generateEnhancedPrompt = useCallback((basePrompt: string): string => {
    if (!state.useBulbMode) return basePrompt;

    const structureRequirements = state.responseStructureItems
      .map(item => `• ${item}`)
      .join('\n');

    return `${basePrompt}

Follow professional formatting as if you are assisting a CEO.

Please structure your response as follows:

## Top Key Takeaways
[Prioritize future outlook insights]

## Financial Metrics
[ALWAYS compare vs previous quarter (-1Q) and same quarter previous year (-1Y) with historical context]

## Operational Metrics
[ALWAYS compare vs previous quarter (-1Q) and same quarter previous year (-1Y) with historical context]

## Recent News
[Most recent relevant developments]

## Analyst Comments
[Recent analyst commentary]

Response Requirements:
${structureRequirements}

## Sources
[All citations here - never inline]`;
  }, [state.useBulbMode, state.responseStructureItems]);

  // Send to AI
  const sendToLLM = useCallback(async () => {
    if (!state.generatedPrompt) return;

    const currentApiKey = aiProvider.currentApiKey;
    if (!currentApiKey) {
      actions.setShowApiKeyInput(true);
      actions.setAIResponse(`Please enter your ${aiProvider.providers[aiProvider.selectedProvider].name} API key to continue.`);
      actions.setShowAIPanel(true);
      actions.setPendingLLMRequest(true);
      return;
    }

    if (!aiProvider.validateApiKey(aiProvider.selectedProvider, currentApiKey)) {
      actions.setShowApiKeyInput(true);
      actions.setAIResponse(`Invalid API key format for ${aiProvider.providers[aiProvider.selectedProvider].name}.`);
      actions.setShowAIPanel(true);
      actions.setPendingLLMRequest(true);
      return;
    }

    actions.setPendingLLMRequest(false);
    actions.setShowApiKeyInput(false);
    actions.setIsLoadingAIResponse(true);
    actions.setShowAIPanel(true);

    try {
      const enhancedPrompt = generateEnhancedPrompt(state.generatedPrompt);
      
      const response = await aiService.sendPrompt(
        aiProvider.selectedProvider,
        currentApiKey,
        state.generatedPrompt,
        enhancedPrompt
      );

      actions.setAIResponse(response);

      // Calculate and track cost
      const costInfo = calculateLLMCost(aiProvider.selectedProvider, enhancedPrompt, response);
      costTracker.addCost(costInfo);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      actions.setAIResponse(`Sorry, there was an error processing your request: ${errorMessage}. Please try again.`);
    } finally {
      actions.setIsLoadingAIResponse(false);
    }
  }, [
    state.generatedPrompt,
    aiProvider,
    actions,
    generateEnhancedPrompt,
    aiService,
    costTracker
  ]);

  // Zoom controls
  const handleZoomIn = useCallback(() => {
    actions.setZoomLevel(Math.min(state.zoomLevel * 1.2, 3.0));
  }, [state.zoomLevel, actions]);

  const handleZoomOut = useCallback(() => {
    actions.setZoomLevel(Math.max(state.zoomLevel / 1.2, 0.1));
  }, [state.zoomLevel, actions]);

  return (
    <div className={`h-screen w-screen flex flex-col bg-gray-50 dark:bg-gray-900 overflow-hidden ${className}`}>
      {/* Primary Toolbar */}
      <PrimaryToolbar
        currentProject={currentProject}
        mode={state.mode}
        onModeChange={actions.setMode}
        isMobileControlsOpen={state.isMobileControlsOpen}
        onToggleMobileControls={() => actions.setIsMobileControlsOpen(!state.isMobileControlsOpen)}
        showLabels={state.showLabels}
        onToggleLabels={() => actions.setShowLabels(!state.showLabels)}
        zoomLevel={state.zoomLevel}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        showAIPanel={state.showAIPanel}
        onToggleAIPanel={() => actions.setShowAIPanel(!state.showAIPanel)}
        isMobile={layout.isMobile}
      />

      {/* Main Content Area - Viewport constrained */}
      <div className="flex-1 flex overflow-hidden h-full max-h-full">
        {/* Controls Panel - Responsive with collapse */}
        <div
          className={`relative overflow-hidden transition-all duration-300 ease-in-out ${
                layout.isMobile 
                  ? `fixed top-0 left-0 h-full z-50 transform transition-transform duration-300 ${
                      state.isMobileControlsOpen ? 'translate-x-0' : '-translate-x-full'
                    }` 
                  : state.controlsPanelCollapsed ? 'w-12' : ''
                } bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex-shrink-0`}
          style={{ 
            width: layout.isMobile 
              ? `${state.controlsPanelWidth}px` 
              : state.controlsPanelCollapsed 
                ? '48px' 
                : `clamp(250px, ${Math.max(15, Math.min(30, (100 - (state.showAIPanel ? 40 : 0)) * 0.3))}vw, 400px)`
          }}
        >
          {/* Collapse/Expand Button */}
          {!layout.isMobile && (
            <button
              onClick={() => actions.setControlsPanelCollapsed(!state.controlsPanelCollapsed)}
              className="absolute top-2 right-2 z-10 p-1 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded transition-colors"
              title={state.controlsPanelCollapsed ? 'Expand Panel' : 'Collapse Panel'}
            >
              <svg 
                className={`w-4 h-4 text-gray-600 dark:text-gray-300 transition-transform ${
                  state.controlsPanelCollapsed ? 'rotate-180' : ''
                }`} 
                fill="none" 
                stroke="currentColor" 
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          )}

          {/* Collapsed Panel Content */}
          {state.controlsPanelCollapsed ? (
            <div className="p-2 flex flex-col items-center space-y-2">
              <div className="text-xs font-semibold text-gray-600 dark:text-gray-400 transform -rotate-90 whitespace-nowrap">
                Controls
              </div>
            </div>
          ) : (
            <ControlsPanel
              networkState={networkState}
              currentProject={currentProject}
              onReset={handleReset}
              keyword={state.keyword}
              setKeyword={actions.setKeyword}
              isProcessing={state.isProcessing}
              setIsProcessing={actions.setIsProcessing}
              sendToLLM={sendToLLM}
              setShowAIPanel={actions.setShowAIPanel}
            />
          )}

          {/* Resize handle for desktop */}
          {!layout.isMobile && (
            <div
              className="absolute right-0 top-0 w-1 h-full cursor-col-resize bg-gray-200 dark:bg-gray-600 hover:bg-blue-500 dark:hover:bg-blue-400 transition-colors"
              onMouseDown={(e) => {
                e.preventDefault();
                actions.setIsControlsResizing(true);
              }}
            />
          )}
        </div>

        {/* Main Network Display Area - Responsive with minimum space */}
        <div 
          className="flex flex-col overflow-hidden relative flex-shrink-0"
          style={{ 
            width: layout.isMobile 
              ? `calc(100vw - ${state.isMobileControlsOpen ? state.controlsPanelWidth : 0}px)`
              : `clamp(200px, ${Math.max(20, Math.min(40, (100 - (state.showAIPanel ? 40 : 0) - (state.controlsPanelCollapsed ? 5 : 25))))}vw, 600px)`
          }}
        >
          {/* Network Canvas */}
          <div className="flex-1 relative">
            <NetworkCanvas
              networkState={networkState}
              currentProject={currentProject}
              onNodeClick={handleNodeClick}
              zoomLevel={state.zoomLevel}
              showLabels={state.showLabels}
              selectedLayer={state.selectedLayer}
              showInactive={state.showInactive}
              isMobile={layout.isMobile}
            />
            

          </div>

          {/* Zoom controls now handled within NetworkVisualization component */}

          {/* Prompt Generation Panel - Bottom */}
          {state.showLLMPrompt && (
            <div className="border-t border-gray-200 dark:border-gray-700 p-4">
              <PromptGenerationPanel
                prompt={state.generatedPrompt}
                onCopy={handleCopyPrompt}
                copied={state.promptCopied}
                useBulbMode={state.useBulbMode}
                onToggleBulbMode={() => actions.setUseBulbMode(!state.useBulbMode)}
                responseStructureItems={state.responseStructureItems}
                onUpdateStructure={actions.setResponseStructureItems}
              />
            </div>
          )}
          
          {/* Invisible Resize Divider for Network Canvas */}
          <div
            className="absolute top-0 right-0 w-2 h-full cursor-col-resize z-10 hover:bg-blue-500 hover:opacity-20 transition-all duration-200"
            onMouseDown={(e) => {
              e.preventDefault();
              actions.setIsNetworkCanvasResizing(true);
              
              const startX = e.clientX;
              const startWidth = state.networkCanvasWidth || 200;
              
              const handleMouseMove = (moveEvent: MouseEvent) => {
                const deltaX = moveEvent.clientX - startX;
                const newWidth = Math.max(200, Math.min(500, startWidth + deltaX));
                actions.setNetworkCanvasWidth(newWidth);
              };
              
              const handleMouseUp = () => {
                actions.setIsNetworkCanvasResizing(false);
                document.removeEventListener('mousemove', handleMouseMove);
                document.removeEventListener('mouseup', handleMouseUp);
              };
              
              document.addEventListener('mousemove', handleMouseMove);
              document.addEventListener('mouseup', handleMouseUp);
            }}
          />
        </div>

        {/* AI Response Panel - Right side with responsive width */}
        {state.showAIPanel && (
          <div 
            className="bg-white dark:bg-gray-800 border-l border-gray-200 dark:border-gray-700 flex-shrink-0 overflow-hidden"
            style={{
              width: layout.isMobile 
                ? '100vw' 
                : `clamp(300px, ${Math.max(30, Math.min(50, 100 - (state.controlsPanelCollapsed ? 5 : 25) - 25))}vw, 800px)`
            }}
          >
            <AIResponsePanel
              isVisible={true}
              onClose={() => actions.setShowAIPanel(false)}
              response={state.aiResponse}
              isLoading={state.isLoadingAIResponse}
              width={state.aiPanelWidth}
              onResize={actions.setAiPanelWidth}
            />
          </div>
        )}
      </div>

      {/* Mobile overlay backdrop */}
      {layout.isMobile && state.isMobileControlsOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-20"
          onClick={() => actions.setIsMobileControlsOpen(false)}
        />
      )}
    </div>
  );
};

export default ModularNetworkView;
