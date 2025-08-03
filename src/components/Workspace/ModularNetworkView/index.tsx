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
    <div className={`h-full flex flex-col bg-gray-50 dark:bg-gray-900 ${className}`}>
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

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Controls Panel - Desktop always visible, Mobile overlay */}
        <div
          className={`${
            layout.isMobile
              ? `fixed top-16 left-0 h-[calc(100vh-4rem)] z-30 transform transition-transform ${
                  state.isMobileControlsOpen ? 'translate-x-0' : '-translate-x-full'
                }`
              : 'relative'
          } bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700`}
          style={{ width: `${state.controlsPanelWidth}px` }}
        >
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

        {/* Main Network Display Area */}
        <div className="flex-1 flex flex-col overflow-hidden">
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
        </div>

        {/* AI Response Panel - Right side */}
        <AIResponsePanel
          isVisible={state.showAIPanel}
          onClose={() => actions.setShowAIPanel(false)}
          response={state.aiResponse}
          isLoading={state.isLoadingAIResponse}
          width={state.aiPanelWidth}
          onResize={actions.setAiPanelWidth}
        />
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
