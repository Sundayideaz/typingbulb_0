import React, { useState, useEffect, useCallback } from 'react';
import { useNetworkState } from '../../../hooks/useNetworkState';
import { useProjectManager } from '../../../hooks/useProjectManager';
import { NetworkCanvas } from './components/NetworkDisplay/NetworkCanvas';
import NetworkMetrics from '../ModularNetworkView/components/NetworkDisplay/NetworkMetrics';
import ZoomControls from '../ModularNetworkView/components/NetworkDisplay/ZoomControls';
// import SearchAndFilter from '../ModularNetworkView/components/ControlPanel/SearchAndFilter'; // Removed - component is hidden
import MagicToolbar from '../ModularNetworkView/components/ControlPanel/MagicToolbar';
import AIEnhancementsPanel from '../ModularNetworkView/components/ControlPanel/AIEnhancementsPanel';
import ResponseStructurePanel from '../ModularNetworkView/components/ControlPanel/ResponseStructurePanel';
import EnhancedPromptPanel from '../ModularNetworkView/components/ControlPanel/EnhancedPromptPanel';
import { ControlsPanel } from './components/ControlPanel/ControlsPanel';
import { QiResponsePanel } from './components/AIPanel/QiResponsePanel';
import { NetworkViewState, AIState, PromptState } from '../ModularNetworkView/types';

import { PrimaryToolbar } from './components/Toolbar/PrimaryToolbar';
import { useResponsive } from './hooks/useResponsive';
import { supabase } from '../../../utils/supabase';
import { getCurrentUserId } from '../../../utils/authUtils';
import { generateLLMPrompt } from '../../../utils/promptGenerator';
import { Node, NetworkState, Project } from '../../../types';
import { useAIProvider } from '../ModularNetworkView/hooks/useAIProvider';
import { AIService } from '../ModularNetworkView/services/aiService';

/**
 * ModularNetworkView V2 - Auth Ready Version
 * 
 * Complete modular implementation with proper authentication handling:
 * - Handles authentication before loading state
 * - Ensures refresh token is available
 * - Falls back to mock data if authentication fails
 * - Provides loading states and error handling
 */
const AuthReadyModularNetworkView: React.FC = () => {
  // Get network state from hooks
  const { networkState: realNetworkState, resetNetwork } = useNetworkState(); // This provides the actual network data
  const { currentProject: realCurrentProject } = useProjectManager();
  
  // Mock data fallback when real data is not available
  const mockNetworkState: NetworkState = {
    nodes: [
      { 
        id: '1', 
        name: 'Demo Node 1',
        label: 'Demo Node 1', 
        keywords: ['demo', 'test'],
        layer: 0,
        x: 100, 
        y: 100, 
        activated: true,
        activationStrength: 0.8,
        createdAt: new Date()
      },
      { 
        id: '2', 
        name: 'Demo Node 2',
        label: 'Demo Node 2', 
        keywords: ['sample', 'example'],
        layer: 0,
        x: 200, 
        y: 150, 
        activated: false,
        activationStrength: 0.6,
        createdAt: new Date()
      },
      { 
        id: '3', 
        name: 'Demo Node 3',
        label: 'Demo Node 3', 
        keywords: ['network', 'visualization'],
        layer: 1,
        x: 150, 
        y: 250, 
        activated: true,
        activationStrength: 0.9,
        createdAt: new Date()
      }
    ],
    connections: [
      { 
        id: 'c1', 
        fromNodeId: '1', 
        toNodeId: '2', 
        activated: true,
        weight: 0.7,
        createdAt: new Date()
      },
      { 
        id: 'c2', 
        fromNodeId: '2', 
        toNodeId: '3', 
        activated: false,
        weight: 0.5,
        createdAt: new Date()
      }
    ],
    scenarios: [],
    activationHistory: [],
    metrics: {
      totalActivations: 2,
      averageActivationTime: 150,
      mostActiveNodes: ['1', '3'],
      connectionUtilization: 0.5,
      layerDistribution: { '0': 2, '1': 1 }
    }
  };
  
  const mockCurrentProject: Project = {
    id: 'demo-project',
    name: 'Demo Project',
    description: 'Demo project for testing ModularNetworkView V2',
    networkState: mockNetworkState,
    settings: {
      layers: [
        { id: '0', name: 'Layer 0', position: 0, color: '#3B82F6', createdAt: new Date(), updatedAt: new Date() },
        { id: '1', name: 'Layer 1', position: 1, color: '#10B981', createdAt: new Date(), updatedAt: new Date() }
      ],
      theme: 'dark',
      visualizationMode: 'standard',
      defaultLayer: 0,
      autoSave: true
    },
    createdAt: new Date(),
    lastModified: new Date()
  };
  
  // Use real data if available, otherwise fall back to mock data
  const networkState = realNetworkState || mockNetworkState;
  const currentProject = realCurrentProject || mockCurrentProject;
  const { isMobile, isMobileView } = useResponsive();
  
  // AI Provider for Qi Response functionality
  const {
    selectedProvider,
    currentApiKey,
    providers: aiProviders,
    setSelectedProvider,
    updateApiKey
  } = useAIProvider();
  
  // AI Response state
  const [isLoadingAIResponse, setIsLoadingAIResponse] = useState(false);
  const [aiResponse, setAIResponse] = useState<string>('');
  const [aiPanelWidth, setAiPanelWidth] = useState(500);
  
  // Left Panel state
  const [leftPanelWidth, setLeftPanelWidth] = useState(320); // Default 320px (w-80)
  
  // Authentication and loading states
  const [isAuthenticating, setIsAuthenticating] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  
  // Additional state for enhanced features
  // const [searchTerm, setSearchTerm] = useState(''); // Unused - SearchAndFilter is hidden
  // const [showInactive, setShowInactive] = useState(true); // Unused - SearchAndFilter is hidden
  const [selectedLayer, setSelectedLayer] = useState<string | null>(null);
  const [zoomLevel, setZoomLevel] = useState(1.0);
  const [showLabels, setShowLabels] = useState(true);
  
  // Salt/NoSalt (AI Enhancement) functionality
  const [useBulbMode, setUseBulbMode] = useState(true);
  
  // Original version compatibility - user query and generated prompt
  const [keyword, setKeyword] = useState('');
  const [generatedPrompt, setGeneratedPrompt] = useState('');
  
  // 🎯 CUSTOMIZE TAKEAWAYS COUNT HERE - Change this number to modify takeaways count
  const [takeawaysCount, setTakeawaysCount] = useState(5); // Change to 10 for "Top 10 Takeaways"
  
  const [responseStructureItems, setResponseStructureItems] = useState<string[]>([
    'Include specific financial metrics and percentages',
    'Compare with industry benchmarks',
    'Highlight key risks and opportunities',
    'Provide actionable insights',
    'Include relevant market context'
  ]);
  
  // Explicitly mark unused setters to avoid lint warnings
  void setKeyword;
  void setResponseStructureItems;
  void setTakeawaysCount; // Available for future UI controls
  
  // AI Enhancement panels state
  const [showAIEnhancementsPanel, setShowAIEnhancementsPanel] = useState(false);
  const [showResponseStructurePanel, setShowResponseStructurePanel] = useState(false);
  const [showEnhancedPromptPanel, setShowEnhancedPromptPanel] = useState(true);
  
  // Handle node selection
  const handleNodeClick = React.useCallback((node: Node) => {
    // The original component might have had a setSelectedNode action
    // For now, we'll just log the node click
    console.log('Node clicked:', node);
  }, []);

  // Handle network reset
  const handleReset = React.useCallback(() => {
    // Call the actual network reset function
    if (resetNetwork) {
      console.log('🔄 Resetting network...');
      resetNetwork();
    }
    
    // Reset additional UI state
    // setSearchTerm(''); // Unused - SearchAndFilter is hidden
    setSelectedLayer(null);
    setZoomLevel(1.0);
    
    // Reset magic panel states
    setShowAIEnhancementsPanel(false);
    setShowResponseStructurePanel(false);
    setShowEnhancedPromptPanel(true); // Default to true like original
    
    console.log('✅ Network reset completed');
  }, [resetNetwork]);
  
  // Zoom controls handlers
  const handleZoomIn = React.useCallback(() => {
    setZoomLevel(prev => Math.min(prev * 1.2, 3.0));
  }, []);
  
  const handleZoomOut = React.useCallback(() => {
    setZoomLevel(prev => Math.max(prev / 1.2, 0.3));
  }, []);
  
  const handleResetZoom = React.useCallback(() => {
    setZoomLevel(1.0);
  }, []);
  
  // Auto-generate prompt when network state changes (matching original version)
  useEffect(() => {
    if (networkState) {
      const activatedNodes = networkState.nodes.filter(node => node.activated);
      
      console.log('🔍 Debug - Network state:', networkState);
      console.log('🔍 Debug - Total nodes:', networkState.nodes.length);
      console.log('🔍 Debug - Activated nodes:', activatedNodes.length);
      console.log('🔍 Debug - Keyword:', keyword);
      
      // Generate prompt if we have activated nodes OR if we have any nodes at all (fallback)
      if (activatedNodes.length > 0 || (keyword && keyword.trim() !== '') || networkState.nodes.length > 0) {
        const prompt = generateLLMPrompt(keyword || 'network analysis', networkState);
        console.log('🔍 Debug - Generated prompt:', prompt);
        setGeneratedPrompt(prompt);
      } else {
        console.log('🔍 Debug - No prompt generated - no activated nodes or keyword');
        setGeneratedPrompt('');
      }
    }
  }, [keyword, networkState]);
  
  // Enhanced prompt generation (matching original version)
  const generateEnhancedPrompt = useCallback((basePrompt: string): string => {
    if (!useBulbMode) return basePrompt;

    const structureRequirements = responseStructureItems
      .map(item => `• ${item}`)
      .join('\n');

    return `${basePrompt}

🎯 **EXECUTIVE BRIEF FORMAT** - Professional CEO-level analysis

Please structure your response with enhanced formatting:

## 🚀 Top ${takeawaysCount} Key Takeaways
[📈 Prioritize future outlook insights and strategic implications]
[🎯 Number each takeaway clearly (1-${takeawaysCount})]
[💡 Focus on actionable intelligence and market opportunities]

## 💰 Financial Performance Analysis
[📊 MANDATORY: Compare vs previous quarter (-1Q) and same quarter previous year (-1Y)]
[📈 Include growth rates, margins, and key financial ratios]
[🎯 Highlight trends and inflection points]

## ⚙️ Operational Excellence Metrics
[📊 MANDATORY: Compare vs previous quarter (-1Q) and same quarter previous year (-1Y)]
[🔧 Focus on efficiency, productivity, and operational KPIs]
[📈 Identify operational strengths and improvement areas]

## 📰 Market Intelligence & Recent Developments
[🗞️ Latest relevant news and market developments]
[🌍 Industry trends and competitive landscape]
[📅 Time-sensitive information and upcoming events]

## 🎯 Expert Analysis & Strategic Insights
[👨‍💼 Recent analyst commentary and expert opinions]
[🔮 Forward-looking statements and predictions]
[⚖️ Risk assessment and opportunity analysis]

Response Requirements:
${structureRequirements}

## Sources
[All citations here - never inline]`;
  }, [useBulbMode, responseStructureItems, takeawaysCount]);
  
  // Send to LLM function with real AI integration (matching original version)
  const sendToLLM = useCallback(async () => {
    console.log('🤖 SendToLLM called - generatedPrompt:', generatedPrompt);
    
    if (!generatedPrompt) {
      setShowAIPanel(true);
      setAIResponse('No prompt available. Please activate some nodes in the network or wait for the network to load.');
      return;
    }

    if (!currentApiKey) {
      setShowAIPanel(true);
      setAIResponse('Please configure your AI provider API key to use Qi Response functionality.');
      return;
    }
    
    try {
      setIsLoadingAIResponse(true);
      setShowAIPanel(true);
      setAIResponse('');
      
      const enhancedPrompt = generateEnhancedPrompt(generatedPrompt);
      
      console.log('🤖 Sending to AI with Salt mode:', useBulbMode);
      console.log('📝 Base prompt:', generatedPrompt);
      console.log('📝 Enhanced prompt:', enhancedPrompt);
      
      const aiService = AIService.getInstance();
      const response = await aiService.sendPrompt(
        selectedProvider,
        currentApiKey,
        generatedPrompt,
        enhancedPrompt
      );
      
      setAIResponse(response);
      console.log('✅ AI Response received:', response.substring(0, 100) + '...');
      
    } catch (error) {
      console.error('❌ AI Request failed:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      setAIResponse(`Error: ${errorMessage}\n\nPlease check your API key and try again.`);
    } finally {
      setIsLoadingAIResponse(false);
    }
  }, [generatedPrompt, useBulbMode, currentApiKey, selectedProvider, generateEnhancedPrompt]);
  
  // Magic panel toggle functions
  const handleToggleAIEnhancements = React.useCallback(() => {
    setShowAIEnhancementsPanel(!showAIEnhancementsPanel);
  }, [showAIEnhancementsPanel]);
  
  const handleToggleResponseStructure = React.useCallback(() => {
    setShowResponseStructurePanel(!showResponseStructurePanel);
  }, [showResponseStructurePanel]);
  
  const handleToggleEnhancedPrompt = React.useCallback(() => {
    setShowEnhancedPromptPanel(!showEnhancedPromptPanel);
  }, [showEnhancedPromptPanel]);
  
  // Copy prompt function
  const handleCopyPrompt = React.useCallback(() => {
    // TODO: Implement copy enhanced prompt functionality
    console.log('📋 Copying enhanced prompt...');
  }, []);

  // Handle AI panel toggle
  const [showAIPanel, setShowAIPanel] = React.useState(false);
  
  // Handle left panel resize
  const handleLeftPanelResize = useCallback((newWidth: number) => {
    const minWidth = 250; // Minimum width
    const maxWidth = 600; // Maximum width
    const constrainedWidth = Math.max(minWidth, Math.min(maxWidth, newWidth));
    setLeftPanelWidth(constrainedWidth);
  }, []);
  
  // Handle authentication on component mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        setIsAuthenticating(true);
        
        // First, check if we already have a session
        const { data: { session } } = await supabase.auth.getSession();
        
        if (!session) {
          console.log('No active session found, attempting to refresh token...');
          
          // Try to refresh the token if no active session
          const { data, error } = await supabase.auth.refreshSession();
          
          if (error) {
            console.error('Failed to refresh authentication token:', error.message);
            setAuthError('Authentication failed: ' + error.message);
            
            // For testing purposes, we'll continue without authentication
            // In production, you might want to redirect to login
            const id = await getCurrentUserId(true);
            setUserId(id);
          } else {
            console.log('Successfully refreshed authentication token');
            setUserId(data.user?.id || null);
          }
        } else {
          console.log('Active session found');
          setUserId(session.user.id);
        }
      } catch (error) {
        console.error('Authentication error:', error);
        setAuthError('An unexpected authentication error occurred');
      } finally {
        setIsAuthenticating(false);
      }
    };
    
    checkAuth();
  }, []);

  // Show loading state while authenticating
  if (isAuthenticating) {
    return (
      <div className="h-full flex items-center justify-center bg-white dark:bg-gray-900">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <h2 className="text-xl font-semibold text-gray-700 dark:text-gray-200">
            Authenticating...
          </h2>
          <p className="text-gray-500 dark:text-gray-400 mt-2">
            Preparing your network view
          </p>
        </div>
      </div>
    );
  }

  // Show error state if authentication failed
  if (authError && !userId) {
    return (
      <div className="h-full flex items-center justify-center bg-white dark:bg-gray-900">
        <div className="text-center max-w-md p-6 bg-white dark:bg-gray-800 rounded-lg shadow-lg">
          <div className="w-16 h-16 bg-red-100 dark:bg-red-900 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-red-600 dark:text-red-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-gray-700 dark:text-gray-200 mb-2">
            Authentication Error
          </h2>
          <p className="text-gray-500 dark:text-gray-400 mb-4">
            {authError}
          </p>
          <p className="text-gray-500 dark:text-gray-400 mb-4">
            The network view will continue to load with limited functionality.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-white dark:bg-gray-900 overflow-hidden">
      {/* Primary Toolbar */}
      <PrimaryToolbar
        onToggleAI={() => setShowAIPanel(!showAIPanel)}
        onReset={handleReset}
        showAIPanel={showAIPanel}
        isMobile={isMobile}
      />

      {/* Network Metrics - Responsive to AI Panel */}
      <div 
        className="transition-all duration-300 ease-in-out"
        style={{
          marginRight: showAIPanel ? `${aiPanelWidth}px` : '0px'
        }}
      >
        <NetworkMetrics networkState={{
          ...networkState,
          useBulbMode: useBulbMode,
          keyword: keyword,
          generatedPrompt: generatedPrompt,
          responseStructureItems: responseStructureItems,
          showLLMPrompt: true,
          promptCopied: false,
          isLoadingAIResponse: isLoadingAIResponse,
          aiResponse: aiResponse,
          showAIPanel: showAIPanel,
          pendingLLMRequest: false,
          showApiKeyInput: false
        } as unknown as NetworkViewState & AIState & PromptState} />
      </div>

      {/* Main Content Area - Full Screen Responsive */}
      <div className="flex-1 flex overflow-hidden min-h-0">
        {/* Left Panel - Controls (Desktop) - Resizable */}
        {!isMobileView && (
          <div 
            className="border-r border-gray-200 dark:border-gray-700 flex flex-col relative transition-all duration-200 ease-in-out"
            style={{ width: `${leftPanelWidth}px` }}
          >
            {/* Search and Filter - Hidden for cleaner interface */}
            {/* <div className="p-4 border-b border-gray-200 dark:border-gray-700">
              <SearchAndFilter
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                showInactive={showInactive}
                onToggleInactive={() => setShowInactive(!showInactive)}
                selectedLayer={selectedLayer}
                onLayerChange={setSelectedLayer}
                availableLayers={[]} // TODO: Get from layerService
              />
            </div> */}
            
            {/* Controls Panel */}
            <div className="flex-1 overflow-hidden flex flex-col">
              {/* Magic Toolbar */}
              <MagicToolbar
                useBulbMode={useBulbMode}
                showAIEnhancementsPanel={showAIEnhancementsPanel}
                showResponseStructurePanel={showResponseStructurePanel}
                showEnhancedPromptPanel={showEnhancedPromptPanel}
                onToggleAIEnhancements={handleToggleAIEnhancements}
                onToggleResponseStructure={handleToggleResponseStructure}
                onToggleEnhancedPrompt={handleToggleEnhancedPrompt}
                onCopyPrompt={handleCopyPrompt}
                setUseBulbMode={setUseBulbMode}
                onHideAll={() => {
                  setShowAIEnhancementsPanel(false);
                  setShowResponseStructurePanel(false);
                  setShowEnhancedPromptPanel(false);
                }}
              />
              
              {/* Magic Panels - Moved up for better visibility */}
              <AIEnhancementsPanel
                isVisible={showAIEnhancementsPanel}
                onClose={() => setShowAIEnhancementsPanel(false)}
              />
              
              <ResponseStructurePanel
                isVisible={showResponseStructurePanel}
                onClose={() => setShowResponseStructurePanel(false)}
                takeawaysCount={takeawaysCount}
                onTakeawaysCountChange={setTakeawaysCount}
              />
              
              <EnhancedPromptPanel
                isVisible={showEnhancedPromptPanel}
                onClose={() => setShowEnhancedPromptPanel(false)}
                keyword={""}
                networkState={networkState}
                generatedPrompt={""}
                useBulbMode={useBulbMode}
              />
              
              {/* Main Controls */}
              <div className="flex-1 overflow-hidden">
                <ControlsPanel
                  networkState={networkState}
                  currentProject={currentProject}
                  onReset={handleReset}
                  onNodeClick={handleNodeClick}
                  sendToLLM={sendToLLM}
                  useBulbMode={useBulbMode}
                  setUseBulbMode={setUseBulbMode}
                />
              </div>
            </div>
            
            {/* Resize Handle for Left Panel */}
            <div
              className="absolute right-0 top-0 w-1 h-full cursor-col-resize bg-gradient-to-b from-blue-400 to-purple-500 hover:from-blue-500 hover:to-purple-600 transition-all duration-200 opacity-60 hover:opacity-100 z-10"
              onMouseDown={(e) => {
                e.preventDefault();
                const startX = e.clientX;
                const startWidth = leftPanelWidth;
                
                const handleMouseMove = (e: MouseEvent) => {
                  const deltaX = e.clientX - startX;
                  const newWidth = startWidth + deltaX;
                  handleLeftPanelResize(newWidth);
                };
                
                const handleMouseUp = () => {
                  document.removeEventListener('mousemove', handleMouseMove);
                  document.removeEventListener('mouseup', handleMouseUp);
                };
                
                document.addEventListener('mousemove', handleMouseMove);
                document.addEventListener('mouseup', handleMouseUp);
              }}
            />
          </div>
        )}

        {/* Center - Network Visualization - Full Screen Responsive */}
        <div 
          className="flex-1 relative transition-all duration-300 ease-in-out min-w-0 min-h-0"
          style={{
            marginRight: showAIPanel ? `${aiPanelWidth}px` : '0px',
            marginLeft: !isMobileView ? '0px' : '0px' // Space already handled by flex layout
          }}
        >
          <NetworkCanvas
            networkState={networkState}
            currentProject={currentProject}
            onNodeClick={handleNodeClick}
            zoomLevel={zoomLevel}
            showLabels={showLabels}
            selectedLayer={selectedLayer ? parseInt(selectedLayer, 10) : undefined}
            showInactive={true} // Default to true since SearchAndFilter is hidden
            className="w-full h-full min-w-0 min-h-0"
          />
          
          {/* Zoom Controls */}
          <ZoomControls
            zoomLevel={zoomLevel}
            onZoomIn={handleZoomIn}
            onZoomOut={handleZoomOut}
            onResetZoom={handleResetZoom}
            showLabels={showLabels}
            onToggleLabels={() => setShowLabels(!showLabels)}
          />

          {/* Mobile Controls Overlay */}
          {isMobileView && (
            <div className="absolute bottom-4 left-4 right-4">
              <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-4 max-h-60 overflow-y-auto">
                <ControlsPanel
                  networkState={networkState}
                  currentProject={currentProject}
                  onReset={handleReset}
                  onNodeClick={handleNodeClick}
                  compact={true}
                />
              </div>
            </div>
          )}
        </div>

        {/* Right Panel - AI & Prompt Panels */}
        <div className="flex flex-col">
          {/* AI Response Panel - Supercool Resizable Overlay */}
          {showAIPanel && (
            <QiResponsePanel
              onClose={() => setShowAIPanel(false)}
              networkState={networkState}
              currentProject={currentProject}
              isLoading={isLoadingAIResponse}
              aiResponse={aiResponse}
              currentApiKey={currentApiKey}
              selectedProvider={selectedProvider}
              aiProviders={aiProviders}
              onProviderChange={setSelectedProvider}
              onApiKeyUpdate={updateApiKey}
              width={aiPanelWidth}
              onResize={setAiPanelWidth}
              takeawaysCount={takeawaysCount}
            />
          )}


        </div>
      </div>

      {/* User ID indicator for debugging */}
      <div className="px-4 py-1 bg-gray-100 dark:bg-gray-800 text-xs text-gray-500 dark:text-gray-400">
        {userId ? `User: ${userId.substring(0, 8)}...` : 'No user authenticated'}
      </div>
    </div>
  );
};

export default AuthReadyModularNetworkView;
