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
import { NetworkState, Project } from '../../../types';

import { PrimaryToolbar } from './components/Toolbar/PrimaryToolbar';
import { useResponsive } from './hooks/useResponsive';
import { supabase } from '../../../utils/supabase';
import { getCurrentUserId } from '../../../utils/authUtils';
import { generateLLMPrompt } from '../../../utils/promptGenerator';
import { useAIProvider } from '../ModularNetworkView/hooks/useAIProvider';
import { AIService } from '../ModularNetworkView/services/aiService';
import AIConfigurationService from '../../../services/aiConfigurationService';
// import { Search, Send, RotateCcw } from 'lucide-react'; // Removed - using original ControlsPanel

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
        name: 'Apple',
        label: 'Apple Inc.', 
        keywords: ['apple', 'aapl', 'iphone', 'technology'],
        layer: 0,
        x: 100, 
        y: 100, 
        activated: false,
        activationStrength: 0.8,
        createdAt: new Date()
      },
      { 
        id: '2', 
        name: 'Google',
        label: 'Alphabet Inc.', 
        keywords: ['google', 'googl', 'alphabet', 'search'],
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
  
  // Copy functionality
  const [promptCopied, setPromptCopied] = useState(false);
  
  // Database-driven AI configuration (no more hardcoded values!)
  const [takeawaysCount, setTakeawaysCount] = useState(5);
  const [responseStructureItems, setResponseStructureItems] = useState<string[]>([]);
  const [isLoadingAIConfig, setIsLoadingAIConfig] = useState(true);
  
  // Magic Panel Enhanced Prompt content
  const [enhancedPromptContent, setEnhancedPromptContent] = useState(''); // Manual textarea input
  const [autoGeneratedPromptContent, setAutoGeneratedPromptContent] = useState(''); // Auto-generated content
  
  // Load AI configuration from database on component mount
  useEffect(() => {
    const loadAIConfiguration = async () => {
      try {
        setIsLoadingAIConfig(true);
        const aiConfigService = AIConfigurationService.getInstance();
        
        // Load configuration and structure items from database
        const [config, structureItems] = await Promise.all([
          aiConfigService.getActiveConfiguration(),
          aiConfigService.getResponseStructureItems()
        ]);
        
        if (config) {
          setTakeawaysCount(config.takeaways_count);
          console.log(`📊 Loaded takeaways count from database: ${config.takeaways_count}`);
        }
        
        if (structureItems.length > 0) {
          setResponseStructureItems(structureItems);
          console.log(`📋 Loaded ${structureItems.length} structure items from database`);
        }
        
      } catch (error) {
        console.error('❌ Failed to load AI configuration from database:', error);
        // Fallback to default values if database fails
        setTakeawaysCount(5);
        setResponseStructureItems([
          'Include specific financial metrics and percentages',
          'Compare with industry benchmarks',
          'Highlight key risks and opportunities',
          'Provide actionable insights',
          'Include relevant market context'
        ]);
      } finally {
        setIsLoadingAIConfig(false);
      }
    };
    
    loadAIConfiguration();
  }, []);
  
  // Explicitly mark unused variables to avoid lint warnings
  void setResponseStructureItems;
  void setTakeawaysCount;
  void isLoadingAIConfig; // Reserved for future loading state UI // Available for future UI controls
  
  // Note: Using the original ControlsPanel with NetworkControls for proper real-time input handling
  // The word-splitting logic should be implemented in the useNetworkState hook's activateByKeyword function
  
  // AI Enhancement panels state
  const [showAIEnhancementsPanel, setShowAIEnhancementsPanel] = useState(false);
  const [showResponseStructurePanel, setShowResponseStructurePanel] = useState(false);
  const [showEnhancedPromptPanel, setShowEnhancedPromptPanel] = useState(true);
  
  // Debug: Log panel state changes
  console.log('🔍 Panel States:', {
    showAIEnhancementsPanel,
    showResponseStructurePanel,
    showEnhancedPromptPanel
  });
  
  // Main AI Response Panel state (Qi Response Panel)
  const [showAIPanel, setShowAIPanel] = useState(false);
  
  // Handle node selection
  const handleNodeClick = React.useCallback((node: NetworkState['nodes'][0]) => {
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
      
      // Set a default keyword if none exists and we have activated nodes
      if (activatedNodes.length > 0 && (!keyword || keyword.trim() === '')) {
        const defaultKeyword = activatedNodes.length > 1 
          ? `Analysis of ${activatedNodes.length} activated nodes` 
          : `Analysis of ${activatedNodes[0].name}`;
        setKeyword(defaultKeyword);
      }
      
      // Generate prompt if we have activated nodes OR if we have any nodes at all (fallback)
      if (activatedNodes.length > 0 || (keyword && keyword.trim() !== '') || networkState.nodes.length > 0) {
        const currentKeyword = keyword || 'network analysis';
        const prompt = generateLLMPrompt(currentKeyword, networkState);
        // Generated prompt
        setGeneratedPrompt(prompt);
      } else {
        // No prompt generated
        setGeneratedPrompt('');
      }
    }
  }, [keyword, networkState]);
  
  // Database-driven enhanced prompt generation (no more hardcoded templates!)
  const generateEnhancedPrompt = useCallback(async (basePrompt: string): Promise<string> => {
    // Processing enhanced prompt content
    
    try {
      const aiConfigService = AIConfigurationService.getInstance();
      
      // Combine manual and auto-generated content
      const combinedContent = [autoGeneratedPromptContent, enhancedPromptContent]
        .filter(content => content.trim())
        .join('\n\n');
      
      // Combined content ready
      
      return await aiConfigService.generateEnhancedPrompt(
        basePrompt,
        combinedContent,
        useBulbMode
      );
    } catch (error) {
      console.error('❌ Failed to generate enhanced prompt from database:', error);
      
      // Fallback to basic prompt if database fails
      let finalPrompt = basePrompt;
      
      if (enhancedPromptContent.trim()) {
        finalPrompt = `${basePrompt}

🔮 **MAGIC PANEL ENHANCEMENT**
${enhancedPromptContent}

---
`;
      }
      
      return finalPrompt;
    }
  }, [useBulbMode, enhancedPromptContent, autoGeneratedPromptContent]);
  
  // Send to LLM function with real AI integration (matching original version)
  const sendToLLM = useCallback(async () => {
    // SendToLLM called
    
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
      
      const enhancedPrompt = await generateEnhancedPrompt(generatedPrompt);
      
      // Sending to AI
      
      const aiService = AIService.getInstance();
      const response = await aiService.sendPrompt(
        selectedProvider,
        currentApiKey,
        generatedPrompt,
        enhancedPrompt
      );
      
      setAIResponse(response);
      // AI Response received
      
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
  const handleCopyPrompt = React.useCallback(async () => {
    try {
      await navigator.clipboard.writeText(generatedPrompt);
      setPromptCopied(true);
      setTimeout(() => setPromptCopied(false), 2000);
      console.log('📋 Prompt copied to clipboard!');
    } catch (err) {
      console.error('Failed to copy prompt:', err);
    }
  }, [generatedPrompt]);

  // Handle AI panel toggle (state defined above with other panel states)
  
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
      {/* Primary Toolbar - Responsive to AI Panel */}
      <div 
        className="transition-all duration-300 ease-in-out"
        style={{
          marginRight: showAIPanel && !isMobileView ? `${aiPanelWidth}px` : '0px'
        }}
      >
        <PrimaryToolbar
          onToggleAI={() => setShowAIPanel(!showAIPanel)}
          onReset={handleReset}
          showAIPanel={showAIPanel}
          isMobile={isMobile}
        />
      </div>

      {/* Network Metrics - Responsive to AI Panel */}
      <div 
        className="transition-all duration-300 ease-in-out"
        style={{
          marginRight: showAIPanel && !isMobileView ? `${aiPanelWidth}px` : '0px'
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
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0">
        {/* Left Panel - Controls - Responsive */}
        <div className={`
          ${isMobileView 
            ? 'w-full border-b border-gray-200 dark:border-gray-700 max-h-48 overflow-y-auto' 
            : 'border-r border-gray-200 dark:border-gray-700 flex-shrink-0'
          } 
          flex flex-col relative transition-all duration-200 ease-in-out
        `}
        style={!isMobileView ? { width: `${leftPanelWidth}px` } : {}}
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
            <div className="flex-1 flex flex-col min-h-0">
              {/* Magic Toolbar - Always Visible */}
              <div className="flex-shrink-0">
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
              </div>
              
              {/* Scrollable Content Area */}
              <div className="flex-1 overflow-y-auto min-h-0">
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
                
                {/* Enhanced Prompt Panel - Integrated into Magic Tools */}
                <EnhancedPromptPanel
                  isVisible={showEnhancedPromptPanel}
                  onClose={() => setShowEnhancedPromptPanel(false)}
                  keyword={keyword}
                  networkState={networkState}
                  generatedPrompt={generatedPrompt}
                  useBulbMode={useBulbMode}
                  enhancedPromptContent={enhancedPromptContent}
                  onEnhancedPromptChange={setEnhancedPromptContent}
                  onAutoPromptGenerated={setAutoGeneratedPromptContent}
                />
                
                {/* Main Controls */}
                <div className="flex-1">
                  <ControlsPanel
                    networkState={networkState}
                    currentProject={currentProject}
                    onReset={handleReset}
                    sendToLLM={sendToLLM}
                    useBulbMode={useBulbMode}
                    setUseBulbMode={setUseBulbMode}
                    setParentKeyword={setKeyword}
                    showAIEnhancementsPanel={showAIEnhancementsPanel}
                    showResponseStructurePanel={showResponseStructurePanel}
                    showEnhancedPromptPanel={showEnhancedPromptPanel}
                    onToggleAIEnhancements={() => {
                      console.log('🔄 AuthReadyIndex onToggleAIEnhancements called!', {
                        current: showAIEnhancementsPanel,
                        willBecome: !showAIEnhancementsPanel
                      });
                      setShowAIPanel(false); // Close AI Response panel first
                      setShowAIEnhancementsPanel(!showAIEnhancementsPanel);
                      console.log('✅ AuthReadyIndex setShowAIEnhancementsPanel called!');
                    }}
                    onToggleResponseStructure={() => {
                      setShowAIPanel(false); // Close AI Response panel first
                      setShowResponseStructurePanel(!showResponseStructurePanel);
                    }}
                    onToggleEnhancedPrompt={() => {
                      setShowAIPanel(false); // Close AI Response panel first
                      setShowEnhancedPromptPanel(!showEnhancedPromptPanel);
                    }}
                    generatedPrompt={generatedPrompt}
                    promptCopied={promptCopied}
                    onCopyPrompt={handleCopyPrompt}
                  />
                </div>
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

        {/* Center - Network Visualization - Full Screen Responsive */}
        <div className={`
          flex-1 relative transition-all duration-300 ease-in-out min-w-0 min-h-0
          ${isMobileView ? 'order-1' : ''}
        `}
        style={{
          marginRight: showAIPanel && !isMobileView ? `${aiPanelWidth}px` : '0px',
          marginBottom: showAIPanel && isMobileView ? `${Math.min(aiPanelWidth, 300)}px` : '0px'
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
                  compact={true}
                />
              </div>
            </div>
          )}
        </div>

        {/* Right Panel - AI & Prompt Panels */}
        <div className="flex flex-col">
          {/* Enhanced Prompt Panel now integrated into Magic Tools panel */}
          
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

      {/* User ID indicator for debugging - HIDDEN */}
      {/* <div className="px-4 py-1 bg-gray-100 dark:bg-gray-800 text-xs text-gray-500 dark:text-gray-400">
        {userId ? `User: ${userId.substring(0, 8)}...` : 'No user authenticated'}
      </div> */}
    </div>
  );
};

export default AuthReadyModularNetworkView;
