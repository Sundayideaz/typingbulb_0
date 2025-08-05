import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { Node as NetworkNode } from '../../types';
import { useNetworkState } from '../../hooks/useNetworkState';
import { logActivation } from '../../utils/logger';
import { useProjectManager } from '../../hooks/useProjectManager';
import NetworkVisualization from '../../components/NetworkVisualization';
import NetworkMetrics from './NetworkView/NetworkMetrics';
import NetworkControls from './NetworkView/NetworkControls';
import EnhancedPromptDisplay from './NetworkView/EnhancedPromptDisplay';
import { Menu, X, Search, Filter, Eye, EyeOff, Download, MessageSquare, BrainCircuit, Loader2, Zap, Layers, Wand2, Play, CircleChevronRight } from 'lucide-react';
import SettingsButton from '../Settings/SettingsButton';
import MissingAPIKeyMessage from '../Settings/MissingAPIKeyMessage';
import LLMCostDisplay from '../AI/LLMCostDisplay';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { generateLLMPrompt, getActivatedNodesSummary } from '../../utils/promptGenerator';
import { calculateLLMCost, LLMCostTracker, LLMCostInfo } from '../../utils/llmCostCalculator';
import { promptEnhancementService, PromptEnhancementInput } from '../../services/promptEnhancementService';
import { v4 as uuidv4 } from 'uuid';
import { Layer } from '../../types';
import { useAuth } from '../../hooks/useAuth';

// API Response Types
interface OpenAIResponseItem {
  type: string;
  content?: Array<{ text: string }>;
}

interface OpenAIResponsesAPIFormat {
  object: string;
  output_text?: string;
  output?: OpenAIResponseItem[];
}

// NetworkControls component now handles keyword input with sector activation

const NetworkView: React.FC = () => {
  const { currentProject } = useProjectManager();
  const { networkState, activateByKeyword, runScenario, resetNetwork, activationMode, toggleActivationMode } = useNetworkState();
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [showInactive, setShowInactive] = useState(true);
  const [selectedLayer, setSelectedLayer] = useState<string | null>(null);
  const [mode, setMode] = useState<'analysis' | 'interactive'>('interactive');
  const [keyword, setKeyword] = useState('');
  const [selectedScenario, setSelectedScenario] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [isMobileControlsOpen, setIsMobileControlsOpen] = useState(false);
  // Controls panel is always expanded - no state needed
  const [showLLMPrompt, setShowLLMPrompt] = useState(false);
  const [generatedPrompt, setGeneratedPrompt] = useState('');
  const [promptCopied, setPromptCopied] = useState(false);

  const [useBulbMode, setUseBulbMode] = useState(true); // Toggle for enhanced vs raw mode
  const [isMobile, setIsMobile] = useState(false);
  

  const [showAIPanel, setShowAIPanel] = useState(false);
  const [aiResponse, setAIResponse] = useState('');
  const [isLoadingAIResponse, setIsLoadingAIResponse] = useState(false);
  const [aiPanelWidth, setAiPanelWidth] = useState(480); // Default width in pixels

  const [isResizing, setIsResizing] = useState(false);
  // Interactive Controls panel resize state
  const [controlsPanelWidth, setControlsPanelWidth] = useState(480);
  const [isControlsResizing, setIsControlsResizing] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1.0);
  const [showLabels, setShowLabels] = useState(true);
  // Multi-provider API key management
  const [apiKeys, setApiKeys] = useState<Record<string, string>>(() => {
    const savedKeys: Record<string, string> = {};
    
    // Load saved API keys from localStorage
    savedKeys.openai = localStorage.getItem('openai_api_key') || import.meta.env.VITE_OPENAI_API_KEY || import.meta.env.REACT_APP_OPENAI_API_KEY || '';
    savedKeys.claude = localStorage.getItem('claude_api_key') || '';
    savedKeys.perplexity = localStorage.getItem('perplexity_api_key') || '';
    savedKeys.gemini = localStorage.getItem('gemini_api_key') || '';
    
    return savedKeys;
  });
  
  // Function to refresh API keys from localStorage
  const refreshApiKeys = useCallback(() => {
    const savedKeys: Record<string, string> = {};
    savedKeys.openai = localStorage.getItem('openai_api_key') || import.meta.env.VITE_OPENAI_API_KEY || import.meta.env.REACT_APP_OPENAI_API_KEY || '';
    savedKeys.claude = localStorage.getItem('claude_api_key') || '';
    savedKeys.perplexity = localStorage.getItem('perplexity_api_key') || '';
    savedKeys.gemini = localStorage.getItem('gemini_api_key') || '';
    setApiKeys(savedKeys);
    console.log('🔑 API keys refreshed from localStorage');
  }, []);
  
  // Track if we're waiting for an API key to retry LLM request
  const [pendingLLMRequest, setPendingLLMRequest] = useState(false);
  
  // Panel collapse/expand state - Show Charms panel by default
  const [showAIEnhancementsPanel, setShowAIEnhancementsPanel] = useState(false);
  const [showResponseStructurePanel, setShowResponseStructurePanel] = useState(false);
  const [showEnhancedPromptPanel, setShowEnhancedPromptPanel] = useState(true);
  
  // Editable response structure state
  const [isEditingStructure, setIsEditingStructure] = useState(false);
  const [responseStructureItems, setResponseStructureItems] = useState([
    'Top 5 takeaways first - prioritize future outlook insights',
    'Logical section headers',
    'Clear, organized formatting',
    'Historical context for metrics',
    'Always include percentage changes for metrics',
    'ALWAYS compare financial metrics vs previous quarter (-1Q)',
    'ALWAYS compare financial metrics for same quarter from previous year (-1Y)',
    'ALWAYS compare operational metrics vs previous quarter (-1Q)',
    'ALWAYS compare operational metrics for same quarter from previous year (-1Y)',
    'Section showing most recent news',
    'Section showing most recent analyst comments',
    'Citations STRICTLY AND ALWAYS at the end under "Sources" section - never inline'
  ]);
  const [newStructureItem, setNewStructureItem] = useState('');
  const [newEnhancementName, setNewEnhancementName] = useState('');

  // Mobile detection
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);
  
  // Mobile keyword activation function will be declared after sendToLLM
  
  // Cleanup timeout on unmount
  useEffect(() => {
    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
    };
  }, []);
  
  // AI Enhancements state
  const [aiEnhancements, setAiEnhancements] = useState([
    { id: 'ceo-formatting', name: 'Professional CEO-level formatting structure', enabled: true },
    { id: 'financial-metrics', name: 'Mandatory financial metrics comparisons (-1Q, -1Y)', enabled: true },
    { id: 'node-instructions', name: 'Database-driven node-specific instructions', enabled: true },
    { id: 'web-search', name: '🌐 Web Search: Real-time information with citations (when relevant)', enabled: true }
  ]);
  
  // Helper functions for AI enhancements
  const toggleAIEnhancement = useCallback((id: string) => {
    setAiEnhancements(prev => 
      prev.map(enhancement => 
        enhancement.id === id 
          ? { ...enhancement, enabled: !enhancement.enabled }
          : enhancement
      )
    );
  }, []);
  
  const addCustomEnhancement = useCallback((name: string) => {
    if (name.trim()) {
      const newEnhancement = {
        id: `custom-${Date.now()}`,
        name: name.trim(),
        enabled: true
      };
      setAiEnhancements(prev => [...prev, newEnhancement]);
    }
  }, []);
  
  const removeEnhancement = useCallback((id: string) => {
    setAiEnhancements(prev => prev.filter(enhancement => enhancement.id !== id));
  }, []);
  
  // Helper functions for managing response structure
  const addStructureItem = useCallback(() => {
    if (newStructureItem.trim()) {
      setResponseStructureItems(prev => [...prev, newStructureItem.trim()]);
      setNewStructureItem('');
    }
  }, [newStructureItem]);
  
  const removeStructureItem = useCallback((index: number) => {
    setResponseStructureItems(prev => prev.filter((_, i) => i !== index));
  }, []);
  
  const updateStructureItem = useCallback((index: number, newValue: string) => {
    setResponseStructureItems(prev => prev.map((item, i) => i === index ? newValue : item));
  }, []);
  
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);
  const [selectedAIProvider, setSelectedAIProvider] = useState<'openai' | 'claude' | 'perplexity' | 'gemini'>('openai');
  
  // Cost tracking
  const [currentCost, setCurrentCost] = useState<LLMCostInfo | null>(null);
  const [costTracker] = useState(() => new LLMCostTracker());
  
  // Mobile detection for hiding quick keyword cards
  const [isMobileView, setIsMobileView] = useState(false);
  
  useEffect(() => {
    const checkMobile = () => setIsMobileView(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);
  
  // Get current API key for selected provider
  const currentApiKey = apiKeys[selectedAIProvider] || '';
  
  // AI Provider configurations
  const aiProviders = useMemo(() => ({
    openai: {
      name: 'OpenAI GPT-4.1/4o',
      description: 'Latest OpenAI models with web search capabilities (auto-fallback)',
      hasWebSearch: true,
      keyPrefix: 'sk-'
    },
    claude: {
      name: 'Claude 3.5 Sonnet',
      description: 'Excellent for analysis, writing, and complex reasoning',
      hasWebSearch: false,
      keyPrefix: 'sk-ant-'
    },
    perplexity: {
      name: 'Perplexity AI',
      description: 'Real-time web search and current information',
      hasWebSearch: true,
      keyPrefix: 'pplx-'
    },
    gemini: {
      name: 'Google Gemini 2.5 Flash',
      description: 'Google\'s latest model with web search capabilities',
      hasWebSearch: true,
      keyPrefix: 'AIza'
    }
  }), []);
  
  const debounceTimeoutRef = useRef<NodeJS.Timeout>();
  const processingTimeoutRef = useRef<NodeJS.Timeout>();

  const aiPanelRef = useRef<HTMLDivElement>(null);

  // Track the current project ID to detect actual project changes
  const previousProjectIdRef = useRef<string | null>(null);
  
  // Track layers to detect changes
  const [layersVersion, setLayersVersion] = useState(0);
  
  // Update layersVersion when layers change
  useEffect(() => {
    if (currentProject?.settings?.layers) {
      // Create a string representation of layer positions to detect rearrangement
      setLayersVersion(prev => prev + 1);
      
      // Validate selectedLayer against current layers
      if (selectedLayer !== null) {
        // Check if the selected layer ID still exists in the layers array
        const layerExists = currentProject.settings.layers.some(
          (layer) => layer.id === selectedLayer
        );
        
        if (!layerExists) {
          // Reset to 'All Layers' if the selected layer no longer exists
          console.log('Selected layer no longer exists, resetting to All Layers');
          setSelectedLayer(null);
        }
      }
    }
  }, [currentProject?.settings?.layers, selectedLayer]);
  
  // Reset state ONLY when the actual project changes (not just on state updates)
  useEffect(() => {
    if (currentProject) {
      const currentProjectId = currentProject.id;
      
      // Only reset if the project ID has actually changed
      if (previousProjectIdRef.current !== currentProjectId) {
    
        setKeyword('');
        setSelectedScenario('');
        setIsProcessing(false);
        setIsTyping(false);
        setSearchTerm('');
        setSelectedLayer(null);
        
        // Clear any pending timeouts
        if (debounceTimeoutRef.current) {
          clearTimeout(debounceTimeoutRef.current);
        }
        if (processingTimeoutRef.current) {
          clearTimeout(processingTimeoutRef.current);
        }
        
        // Update the previous project ID reference
        previousProjectIdRef.current = currentProjectId;
      }
    }
  }, [currentProject]);

  // Interactive Controls panel resize handlers
  const handleControlsMouseDown = useCallback((e: React.MouseEvent) => {
    console.log('Controls resize handle clicked');
    e.preventDefault();
    setIsControlsResizing(true);
  }, []);

  const handleControlsMouseMove = useCallback((e: MouseEvent) => {
    if (!isControlsResizing) return;
    
    const newWidth = e.clientX;
    // Constrain width between 300px and 800px
    const constrainedWidth = Math.max(300, Math.min(800, newWidth));
    console.log('Resizing controls panel to:', constrainedWidth);
    setControlsPanelWidth(constrainedWidth);
  }, [isControlsResizing]);

  const handleControlsMouseUp = useCallback(() => {
    setIsControlsResizing(false);
  }, []);

  // Add global mouse event listeners for controls panel resizing
  useEffect(() => {
    if (isControlsResizing) {
      document.addEventListener('mousemove', handleControlsMouseMove);
      document.addEventListener('mouseup', handleControlsMouseUp);
      document.body.style.cursor = 'col-resize';
      document.body.style.userSelect = 'none';
    } else {
      document.removeEventListener('mousemove', handleControlsMouseMove);
      document.removeEventListener('mouseup', handleControlsMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    }

    return () => {
      document.removeEventListener('mousemove', handleControlsMouseMove);
      document.removeEventListener('mouseup', handleControlsMouseUp);
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };
  }, [isControlsResizing, handleControlsMouseMove, handleControlsMouseUp]);

  const quickKeywords = useMemo(() => {
    if (!networkState || !networkState?.nodes || networkState?.nodes.length === 0) {
      return [];
    }
    
    const keywordCounts: { [key: string]: number } = {};
    networkState?.nodes.forEach(node => {
      if (node.keywords && Array.isArray(node.keywords)) {
        node.keywords.forEach(keyword => {
          if (keyword && keyword.trim()) {
            keywordCounts[keyword.trim()] = (keywordCounts[keyword.trim()] || 0) + 1;
          }
        });
      }
    });
    const sortedKeywords = Object.entries(keywordCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 6)
      .map(([keyword]) => keyword);
    
    return sortedKeywords;
  }, [networkState]);

  const handleNodeClick = useCallback((node: NetworkNode) => {
    if (mode === 'interactive' && node.keywords.length > 0) {
      setKeyword(node.keywords[0]);
      activateByKeyword(node.keywords[0]);
    }
  }, [mode, activateByKeyword, setKeyword]);

  // Simple activation function - just use keyword activation
  // NetworkControls handles the complex universal activation logic
  const performUniversalActivation = useCallback(async (input: string) => {
    logActivation('NetworkView activation - delegating to keyword activation', { inputLength: input.length });
    await activateByKeyword(input);
  }, [activateByKeyword]);

  // handleKeywordActivation removed - now handled by NetworkControls component

  // Debug effect to track keyword state changes
  useEffect(() => {

  }, [keyword]);

  // Auto-generate prompt whenever nodes are activated or keyword changes
  useEffect(() => {
    if (networkState) {
      const activatedNodes = networkState?.nodes.filter(node => node.activated);
      
      // Always generate a prompt if there are activated nodes or a keyword
      if (activatedNodes.length > 0 || (keyword && keyword.trim() !== '')) {
    
        const prompt = generateLLMPrompt(keyword, networkState);
    
        setGeneratedPrompt(prompt);
        
        // Always show the prompt area when we have activated nodes or a keyword
        setShowLLMPrompt(true);
      } else {
        setGeneratedPrompt('');
        setShowLLMPrompt(false);
      }
    }
  }, [keyword, networkState]);
  

  const handleReset = useCallback(() => {
    resetNetwork();
    setKeyword('');
    setSelectedScenario('');
    setIsProcessing(false);
    setIsTyping(false);
    setGeneratedPrompt('');
    setShowAIPanel(false);
    setAIResponse('');
    setLayersVersion(prev => prev + 1);
  }, [resetNetwork, setLayersVersion]);

  const handleCopyPrompt = useCallback(() => {
    if (generatedPrompt) {
      navigator.clipboard.writeText(generatedPrompt);
      setPromptCopied(true);
      setTimeout(() => setPromptCopied(false), 2000);
    }
  }, [generatedPrompt]);

  // Function to save prompt enhancement to Supabase with node associations
  const savePromptEnhancement = useCallback(async (content: string): Promise<string | undefined> => {
    console.log('\n🚀 ===== PROMPT ENHANCEMENT SAVE ATTEMPT =====');
    console.log('📋 Initial Checks:');
    console.log('  - Current Project:', currentProject ? '✅ Available' : '❌ Missing');
    console.log('  - Network State:', networkState ? '✅ Available' : '❌ Missing');
    console.log('  - User Auth:', user ? '✅ Authenticated' : '❌ Not Authenticated');
    

    

    
    if (!currentProject || !networkState) {
      console.warn('❌ SAVE FAILED: Missing project or network state');
      return undefined;
    }
    
    try {
      console.log('\n🔄 Starting prompt enhancement save process...');
      
      // Set context for the prompt enhancement service using real user ID from authentication
      if (!user?.id) {
        console.warn('❌ SAVE FAILED: User not authenticated');
        console.log('💡 Make sure you are logged in to save prompt enhancements');
        return undefined;
      }
      
      const userId = user.id;
      console.log('✅ User authenticated, setting service context...');
      promptEnhancementService.setContext(currentProject.id, userId);
      
      // Find Hidden Layer 2 for node tagging from project settings
      const hiddenLayer2 = currentProject.settings?.layers?.find((layer: Layer) => layer.name === 'Hidden Layer 2');
      if (!hiddenLayer2 || !networkState?.nodes) {
        console.warn('⚠️ Hidden Layer 2 not found or no nodes available for tagging');
        return undefined;
      }
      
      // Get active nodes in Hidden Layer 2
      const activeNodesInHiddenLayer2 = networkState?.nodes.filter(node => {
        const isInHiddenLayer2 = (typeof node.layer === 'string' && node.layer === hiddenLayer2.id) || 
                                (typeof node.layer === 'number' && node.layer === hiddenLayer2.position);
        return isInHiddenLayer2 && node.activated === true;
      });
      
      const activeNodeIds = activeNodesInHiddenLayer2.map(node => node.id);
      
      console.log('📊 Prompt Enhancement Details:');
      console.log('  - Content length:', content.length, 'characters');
      console.log('  - Hidden Layer 2 ID:', hiddenLayer2.id);
      console.log('  - Total nodes in Hidden Layer 2:', networkState?.nodes.filter(node => 
        (typeof node.layer === 'string' && node.layer === hiddenLayer2.id) || 
        (typeof node.layer === 'number' && node.layer === hiddenLayer2.position)
      ).length);
      console.log('  - Active nodes in Hidden Layer 2:', activeNodesInHiddenLayer2.length);
      console.log('  - Active node IDs:', activeNodeIds);
      
      if (activeNodeIds.length === 0) {
        console.log('ℹ️ No active nodes in Hidden Layer 2 to tag prompt with');
        return undefined;
      }
      
      // Create enhancement input
      const enhancementInput: PromptEnhancementInput = {
        id: uuidv4(),
        name: `AI Prompt - ${new Date().toLocaleString()}`,
        content,
        nodeIds: activeNodeIds,
        tags: ['financial-metrics', 'operational-metrics', useBulbMode ? 'bulb-mode' : 'raw-mode']
      };
      
      console.log('💾 Saving prompt enhancement with data:', {
        id: enhancementInput.id,
        name: enhancementInput.name,
        contentPreview: content.substring(0, 100) + '...',
        nodeCount: activeNodeIds.length,
        tags: enhancementInput.tags
      });
      
      // Save the enhancement
      console.log('\n💾 ATTEMPTING DATABASE SAVE...');
      console.log('🔄 Calling promptEnhancementService.saveEnhancement()...');
      
      const enhancementId = await promptEnhancementService.saveEnhancement(enhancementInput);
      
      console.log('\n📊 SAVE RESULT:');
      if (enhancementId) {
        console.log('✅ SUCCESS! Prompt enhancement saved to Supabase!');
        console.log('🎉 ===== SAVE SUCCESSFUL =====');
        console.log('🏷️ Enhancement Details:');
        console.log('  - Enhancement ID:', enhancementId);
        console.log('  - User ID:', userId);
        console.log('  - Project ID:', currentProject.id);
        console.log('  - Tagged with nodes:', activeNodeIds);
        console.log('  - Mode:', useBulbMode ? 'Bulb Mode (Enhanced)' : 'Raw Mode');
        console.log('  - Tags:', enhancementInput.tags);
        console.log('📊 Database: Row inserted successfully');
        console.log('🔐 RLS: User authentication worked');
        console.log('✅ ===== VERIFICATION COMPLETE =====\n');
      } else {
        console.warn('❌ SAVE FAILED: Service returned undefined ID');
        console.log('🚨 This could indicate:');
        console.log('  - Database connection issue');
        console.log('  - RLS policy blocking the save');
        console.log('  - Service error (check service logs)');
        console.log('❌ ===== SAVE FAILED =====\n');
      }
      
      return enhancementId;
    } catch (error) {
      console.error('❌ Error saving prompt enhancement:', error);
      return undefined;
    }
  }, [currentProject, networkState, useBulbMode, user]);

  // Function to send prompt to LLM and get response
  const sendToLLM = useCallback(async () => {
    if (!generatedPrompt) return;
    
    // If no API key is set for the selected provider, show the input field
    if (!currentApiKey) {
      setShowApiKeyInput(true);
      setAIResponse(`Please enter your ${aiProviders[selectedAIProvider].name} API key to continue.`);
      setShowAIPanel(true);
      setPendingLLMRequest(true); // Mark that we're waiting for an API key
      console.log('🔑 Waiting for API key to be configured...');
      return;
    }
    
    // Validate API key format for selected provider
    const expectedPrefix = aiProviders[selectedAIProvider].keyPrefix;
    if (!currentApiKey.startsWith(expectedPrefix)) {
      setShowApiKeyInput(true);
      setAIResponse(`Invalid API key format for ${aiProviders[selectedAIProvider].name}. Expected key to start with "${expectedPrefix}". Please check your API key.`);
      setShowAIPanel(true);
      setPendingLLMRequest(true); // Mark that we're waiting for a valid API key
      console.log('🔑 Waiting for valid API key format...');
      return;
    }
    
    // Clear pending request state since we have a valid API key
    setPendingLLMRequest(false);
    
    // If we have an API key, make sure the input is hidden
    setShowApiKeyInput(false);
    
    setIsLoadingAIResponse(true);
    setShowAIPanel(true);
    
    try {
      console.log('Sending prompt to OpenAI API...');
      
      // Check if the prompt might need current information
      const needsCurrentInfo = /\b(current|recent|latest|today|2024|2025|earnings|stock|price|news)\b/i.test(generatedPrompt);
      
      let enhancedPrompt = generatedPrompt;
      
      // Apply enhancements only in Bulb mode
      if (useBulbMode) {
        // Add formatting instructions for better response structure
        const structureRequirements = responseStructureItems.map(item => `• ${item}`).join('\n');
        enhancedPrompt += `\n\nFollow professional formatting as if you are assisting a CEO.\n\nPlease structure your response as follows:\n\n## Top 5 Takeaways\n[Prioritize future outlook insights]\n\n## Financial Metrics\n[ALWAYS compare vs previous quarter (-1Q) and same quarter previous year (-1Y) with historical context]\n\n## Operational Metrics\n[ALWAYS compare vs previous quarter (-1Q) and same quarter previous year (-1Y) with historical context]\n\n## Recent News\n[Most recent relevant developments]\n\n## Analyst Comments\n[Recent analyst commentary]\n\nResponse Requirements:\n${structureRequirements}\n\n## Sources\n[All citations here - never inline]`;
        
        if (needsCurrentInfo) {
          enhancedPrompt += '\n\nNote: If this question requires current/real-time information, please indicate what specific current data would be needed and suggest reliable sources where the user can find the most up-to-date information.';
        }
      }
      // In NoBulb mode, use the raw prompt without any enhancements
      
      // Log the enhanced prompt for debugging
      console.log('=== ENHANCED PROMPT BEING SENT TO AI ===');
      console.log(enhancedPrompt);
      console.log('=== END ENHANCED PROMPT ===');
      
      // Call the appropriate AI API based on selected provider
      let response;
      
      if (selectedAIProvider === 'openai') {
        // Try new Responses API first
        try {
          response = await fetch('https://api.openai.com/v1/responses', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${currentApiKey}`
            },
            body: JSON.stringify({
              model: 'gpt-4.1',
              tools: [
                {
                  type: 'web_search_preview',
                  search_context_size: 'medium'
                }
              ],
              input: enhancedPrompt
            })
          });
          
          // If Responses API fails, fallback to chat completions
          if (!response.ok && response.status === 404) {
            console.log('Responses API not available, falling back to chat completions');
            response = await fetch('https://api.openai.com/v1/chat/completions', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${currentApiKey}`
              },
              body: JSON.stringify({
                model: 'gpt-4o',
                messages: [
                  {
                    role: 'system',
                    content: 'You are a helpful assistant. When asked about current events, financial data, or recent information, please indicate if you need real-time data and suggest where the user can find the most current information.'
                  },
                  {
                    role: 'user',
                    content: enhancedPrompt
                  }
                ],
                temperature: 0.7,
                max_tokens: 1000
              })
            });
          }
        } catch (fetchError) {
          console.log('Responses API failed, falling back to chat completions:', fetchError);
          response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${currentApiKey}`
            },
            body: JSON.stringify({
              model: 'gpt-4o',
              messages: [
                {
                  role: 'system',
                  content: 'You are a helpful assistant. When asked about current events, financial data, or recent information, please indicate if you need real-time data and suggest where the user can find the most current information.'
                },
                {
                  role: 'user',
                  content: enhancedPrompt
                }
              ],
              temperature: 0.7,
              max_tokens: 1000
            })
          });
        }
      } else if (selectedAIProvider === 'claude') {
        response = await fetch('https://api.anthropic.com/v1/messages', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${currentApiKey}`,
            'anthropic-version': '2023-06-01'
          },
          body: JSON.stringify({
            model: 'claude-3-5-sonnet-20241022',
            max_tokens: 1000,
            messages: [
              {
                role: 'user',
                content: enhancedPrompt
              }
            ]
          })
        });
      } else if (selectedAIProvider === 'perplexity') {
        response = await fetch('https://api.perplexity.ai/chat/completions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${currentApiKey}`
          },
          body: JSON.stringify({
            model: 'llama-3.1-sonar-large-128k-online',
            messages: [
              {
                role: 'system',
                content: 'You are a helpful assistant with access to real-time web search. Always provide current, accurate information with sources when available.'
              },
              {
                role: 'user',
                content: enhancedPrompt
              }
            ],
            temperature: 0.7,
            max_tokens: 1000
          })
        });
      } else if (selectedAIProvider === 'gemini') {
        // Use the official Google Generative AI SDK
        const genAI = new GoogleGenerativeAI(currentApiKey);
        const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
        
        const geminiResponse = await model.generateContent(enhancedPrompt);
        const geminiText = geminiResponse.response.text();
        
        // Create a mock response object to match the expected format
        response = {
          ok: true,
          json: async () => ({ geminiText })
        } as Response;
      } else {
        throw new Error(`Unsupported AI provider: ${selectedAIProvider}`);
      }
      
      if (!response || !response.ok) {
        const errorData = await response?.json().catch(() => ({}));
        console.error('AI API error:', response?.status, errorData);
        throw new Error(`API returned ${response?.status}: ${JSON.stringify(errorData)}`);
      }
      
      const data = await response.json();
      console.log('AI API Response:', JSON.stringify(data, null, 2));
      let aiResponse: string;
      
      // Handle different response formats
      if (selectedAIProvider === 'openai') {
        console.log('OpenAI Response Structure:', JSON.stringify(data, null, 2));
        
        // Handle Responses API format (has object: 'response')
        if ((data as OpenAIResponsesAPIFormat).object === 'response') {
          const responseData = data as OpenAIResponsesAPIFormat;
          // Try direct output_text first
          if (responseData.output_text) {
            aiResponse = responseData.output_text;
            console.log('Using Responses API output_text format');
          }
          // Try to extract from output array
          else if (responseData.output && Array.isArray(responseData.output)) {
            const messageItem = responseData.output.find((item: OpenAIResponseItem) => item.type === 'message');
            if (messageItem && messageItem.content && messageItem.content[0] && messageItem.content[0].text) {
              aiResponse = messageItem.content[0].text;
              console.log('Using Responses API output array format with citations');
            } else {
              console.error('Could not find message in Responses API output:', responseData.output);
              throw new Error('Could not parse Responses API output format. Check console for details.');
            }
          } else {
            console.error('Responses API format not recognized:', responseData);
            throw new Error('Responses API format not recognized. Check console for details.');
          }
        }
        // Fallback to traditional chat completions format
        else if (data.choices && data.choices[0] && data.choices[0].message) {
          aiResponse = data.choices[0].message.content;
          console.log('Using fallback chat completions format');
        }
        // Try to extract from response array format (legacy)
        else if (Array.isArray(data) && data.length > 0) {
          const messageItem = data.find((item: OpenAIResponseItem) => item.type === 'message');
          if (messageItem && messageItem.content && messageItem.content[0] && messageItem.content[0].text) {
            aiResponse = messageItem.content[0].text;
            console.log('Using legacy response array format with citations');
          } else {
            console.error('OpenAI Response Debug:', data);
            throw new Error('Could not parse OpenAI response format. Check console for details.');
          }
        } else {
          console.error('OpenAI Response Debug:', data);
          throw new Error('Could not parse OpenAI response format. Check console for details.');
        }
      } else if (selectedAIProvider === 'perplexity') {
        if (data.choices && data.choices[0] && data.choices[0].message) {
          aiResponse = data.choices[0].message.content;
        } else {
          throw new Error('Invalid Perplexity response format');
        }
      } else if (selectedAIProvider === 'claude') {
        if (data.content && data.content[0] && data.content[0].text) {
          aiResponse = data.content[0].text;
        } else {
          throw new Error('Invalid Claude response format');
        }
      } else if (selectedAIProvider === 'gemini') {
        if (data.geminiText) {
          aiResponse = data.geminiText;
        } else {
          console.error('Gemini response structure:', data);
          throw new Error('Invalid Gemini response format. Check console for details.');
        }
      } else {
        aiResponse = 'Unsupported provider response format';
      }
      
      setAIResponse(aiResponse);
      console.log('Received response from OpenAI API');
      
      // Calculate and track cost
      const costInfo = calculateLLMCost(selectedAIProvider, enhancedPrompt, aiResponse);
      setCurrentCost(costInfo);
      costTracker.addCost(costInfo);
      console.log('Query cost:', costInfo);
      
      // Save prompt enhancement to Supabase (only for enhanced prompts in Bulb mode)
      console.log('\n🔍 CHECKING SAVE CONDITIONS...');
      console.log('  - Bulb Mode:', useBulbMode ? '✅ ON' : '❌ OFF');
      console.log('  - Enhanced Prompt:', enhancedPrompt !== generatedPrompt ? '✅ YES' : '❌ NO');
      console.log('  - Original Prompt Length:', generatedPrompt.length);
      console.log('  - Enhanced Prompt Length:', enhancedPrompt.length);
      
      if (useBulbMode && enhancedPrompt !== generatedPrompt) {
        console.log('✅ CONDITIONS MET: Proceeding with save...');
        console.log('🚀 TRIGGERING SAVE FUNCTION...');
        try {
          const enhancementId = await savePromptEnhancement(enhancedPrompt);
          if (enhancementId) {
            console.log('🎉 FINAL RESULT: Enhanced prompt saved successfully!');
            console.log('🏷️ Final Enhancement ID:', enhancementId);
          } else {
            console.log('⚠️ FINAL RESULT: Enhanced prompt not saved');
            console.log('💡 Reason: Likely no active nodes in Hidden Layer 2');
          }
        } catch (saveError) {
          console.error('❌ FINAL RESULT: Failed to save enhanced prompt');
          console.error('🚨 Save Error Details:', saveError);
          // Don't throw error - this shouldn't break the AI response flow
        }
      } else {
        console.log('ℹ️ Skipping prompt save:', useBulbMode ? 'No enhancement applied' : 'Raw mode active');
      }
    } catch (error: unknown) {
      console.error('Error getting LLM response:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setAIResponse(`Sorry, there was an error processing your request: ${errorMessage}. Please try again.`);
    } finally {
      setIsLoadingAIResponse(false);
    }
  }, [generatedPrompt, currentApiKey, selectedAIProvider, aiProviders, setShowApiKeyInput, setAIResponse, setShowAIPanel, setPendingLLMRequest, setIsLoadingAIResponse, useBulbMode, responseStructureItems, costTracker, savePromptEnhancement]);

  // Auto-generate prompt when keyword or networkState changes (mobile framework pattern)
  useEffect(() => {
    if (networkState) {
      const activatedNodes = networkState?.nodes.filter(node => node.activated);
      if (activatedNodes.length > 0 || (keyword && keyword.trim() !== '')) {
  
        const prompt = generateLLMPrompt(keyword, networkState);
        setGeneratedPrompt(prompt);
        setShowLLMPrompt(true);
      }
    }
  }, [keyword, networkState]);

  // Listen for localStorage changes to refresh API keys
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key && e.key.endsWith('_api_key')) {
        console.log('🔑 API key updated in localStorage, refreshing...');
        refreshApiKeys();
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    
    // Also listen for custom events (for same-tab updates)
    const handleApiKeyUpdate = (event: Event) => {
      const customEvent = event as CustomEvent<{ provider: string; hasKey: boolean }>;
      console.log('🔑 API key updated via custom event, refreshing...');
      refreshApiKeys();
      
      // If we were waiting for an API key and one was just added, retry the LLM request
      if (pendingLLMRequest && customEvent.detail?.hasKey && customEvent.detail?.provider === selectedAIProvider) {
        console.log('🔄 API key available, retrying LLM request...');
        setPendingLLMRequest(false);
        // Small delay to ensure state is updated
        setTimeout(() => {
          sendToLLM();
        }, 100);
      }
    };
    
    window.addEventListener('apiKeyUpdated', handleApiKeyUpdate);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('apiKeyUpdated', handleApiKeyUpdate);
    };
  }, [refreshApiKeys, pendingLLMRequest, selectedAIProvider, sendToLLM]);

  // handleKeywordChangeInternal removed - now handled by NetworkControls component
  
  // handleKeywordChange removed - now handled by NetworkControls component
  
  // Mobile keyword activation function
  const handleKeywordActivation = useCallback(async (targetKeyword: string) => {
    if (!targetKeyword.trim()) return;
    
    setIsProcessing(true);
    
    try {
      console.log('🎯 Mobile keyword activation:', targetKeyword);
      await activateByKeyword(targetKeyword);
      
      // Note: Auto-trigger removed - AI response should only trigger when user clicks Go/Send button
      console.log('✅ Keyword activated successfully. Use Go/Send button to trigger AI response.');
    } catch (error) {
      console.error('❌ Mobile keyword activation failed:', error);
    } finally {
      setIsProcessing(false);
    }
  }, [activateByKeyword, setIsProcessing]);

  useEffect(() => {
    const debounceTimeout = debounceTimeoutRef.current;
    const processingTimeout = processingTimeoutRef.current;
    
    return () => {
      if (debounceTimeout) {
        clearTimeout(debounceTimeout);
      }
      if (processingTimeout) {
        clearTimeout(processingTimeout);
      }
    };
  }, [currentProject]);

  const handleScenarioRun = () => {
    if (selectedScenario) {
      console.log('Running scenario:', selectedScenario);
      setIsProcessing(true);
      runScenario(selectedScenario);
      
      if (processingTimeoutRef.current) {
        clearTimeout(processingTimeoutRef.current);
      }
      
      processingTimeoutRef.current = setTimeout(() => setIsProcessing(false), 3000);
    }
  };

  const handleQuickKeyword = async (quickKeyword: string) => {
    setKeyword(quickKeyword);
    setIsProcessing(true);
    await performUniversalActivation(quickKeyword);
    
    if (processingTimeoutRef.current) {
      clearTimeout(processingTimeoutRef.current);
    }
    
    processingTimeoutRef.current = setTimeout(() => setIsProcessing(false), 1000);
  };

  // Controls panel is always expanded - no toggle function needed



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

  const filteredNodes = networkState?.nodes.filter(node => {
    const matchesSearch = node.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (node.keywords && Array.isArray(node.keywords) && 
                          node.keywords.some(k => k?.toLowerCase().includes(searchTerm.toLowerCase())));
    
    // Handle both string layer IDs and legacy numeric layer positions
    const matchesLayer = selectedLayer === null || 
                        (typeof node.layer === 'string' && node.layer === selectedLayer) || 
                        (typeof node.layer === 'number' && 
                         currentProject?.settings?.layers?.find(l => l.id === selectedLayer)?.position === node.layer);
    
    const matchesActive = showInactive || node.activated;
    
    return matchesSearch && matchesLayer && matchesActive;
  });

  const filteredConnections = networkState?.connections.filter(conn => {
    const fromNode = networkState?.nodes.find(n => n.id === conn.fromNodeId);
    const toNode = networkState?.nodes.find(n => n.id === conn.toNodeId);
    
    return filteredNodes.some(n => n.id === fromNode?.id) && 
           filteredNodes.some(n => n.id === toNode?.id);
  });

  const activeNodes = networkState?.nodes?.filter(n => n?.activated) || [];

  // Fullscreen component
  if (false && window.location.hash === "#fullscreen") { // Disabled fullscreen mode
    return (
      <div className="fixed inset-0 z-[9999] bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950" style={{isolation: 'isolate', contain: 'layout style paint', position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, overflow: 'hidden'}}>
        <div className="flex h-full">
        {/* Controls Panel - Same as regular view */}
        {mode === 'interactive' && (
          <div className="w-80 bg-slate-800/95 backdrop-blur-sm border-r border-slate-700 flex-shrink-0 overflow-hidden">
            <div className="h-full flex flex-col">
              {/* Header */}
              <div className="p-4 border-b border-slate-700 flex items-center justify-between">
                <h3 className="font-semibold text-slate-200">Network Controls</h3>
                <div className="flex items-center space-x-2">
                  <button
                    onClick={toggleFullscreen}
                    className="p-2 text-slate-400 hover:text-slate-200 hover:bg-slate-700 rounded-md transition-colors"
                    title="Exit fullscreen"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Controls Content */}
              <div className="flex-1 overflow-y-auto p-4 space-y-6">
                {currentProject && networkState?.nodes && networkState?.nodes.length > 0 ? (
                  <>


                    {/* Current Activation Status */}
                    {keyword && activeNodes.length > 0 && (
                      <div className="p-3 bg-green-900/20 border border-green-800/30 rounded-lg">
                        <div className="flex items-center space-x-2 mb-1">
                          <Zap className="w-4 h-4 text-green-400" />
                          <span className="text-sm font-medium text-green-300 break-words">
                            Active: "{keyword}"
                          </span>
                        </div>
                        <div className="text-xs text-green-400">
                          {activeNodes.length}N • {networkState?.connections.filter(c => c.activated).length}C
                        </div>
                      </div>
                    )}

                    {/* No matches indicator */}
                    {keyword && activeNodes.length === 0 && !isProcessing && !isTyping && (
                      <div className="p-3 bg-yellow-900/20 border border-yellow-800/30 rounded-lg">
                        <div className="flex items-center space-x-2 mb-1">
                          <Search className="w-4 h-4 text-yellow-400" />
                          <span className="text-sm font-medium text-yellow-300 break-words">
                            No matches for "{keyword}"
                          </span>
                        </div>
                        <div className="text-xs text-yellow-400">
                          Try different keywords or check node configurations
                        </div>
                      </div>
                    )}

                    {/* Quick Keywords */}
                    {quickKeywords.length > 0 && (
                      <div>
                        <h4 className="text-sm font-medium text-slate-300 mb-2">Quick Keywords</h4>
                        <div className="grid grid-cols-1 gap-2">
                          {quickKeywords.map(quickKeyword => (
                            <button
                              key={quickKeyword}
                              onClick={() => handleQuickKeyword(quickKeyword)}
                              className={`px-3 py-2 text-sm rounded-lg transition-colors text-left ${
                                keyword === quickKeyword
                                  ? 'bg-blue-500 text-white'
                                  : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                              }`}
                            >
                              {quickKeyword}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Reset button removed - using header reset button instead */}
                  </>
                ) : (
                  <div className="text-center py-8">
                    <h3 className="text-lg font-medium text-slate-200 mb-2">Empty Project</h3>
                    <p className="text-slate-400 mb-4">This project doesn't have any nodes yet.</p>
                    <p className="text-sm text-slate-500">Go to Management to add nodes, connections, and scenarios.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Panel is always expanded in fullscreen mode */}

        {/* Main Fullscreen Content */}
        <div className="flex-1 relative">
          {/* Fullscreen Header */}
          <div className="absolute top-4 left-4 right-4 z-10 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            {/* Removed duplicate stats display that was showing behind input field */}
            {isProcessing && (
              <div className="flex items-center space-x-1">
                <div className="w-3 h-3 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
                <span className="text-blue-400">Processing</span>
              </div>
            )}
          </div>
          
          <div className="flex items-center space-x-2">
            <button
              onClick={toggleFullscreen}
              className="p-2 bg-slate-700/80 hover:bg-slate-600/80 text-white rounded-lg transition-colors"
              title="Exit Fullscreen"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* PROMINENT FULLSCREEN QUERY INPUT - TOP OF SCREEN */}
        <div className="absolute top-20 left-1/2 transform -translate-x-1/2 z-30 w-full max-w-2xl px-4">
          <div className="bg-slate-800/95 backdrop-blur-sm border-2 border-slate-600 rounded-xl p-4 shadow-2xl">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400" />
              <input
                type="text"
                value={keyword}
                onChange={(e) => {
                  setKeyword(e.target.value);
                  console.log('⌨️ Typing:', e.target.value);
                }}
                onKeyPress={async (e) => {
                  if (e.key === 'Enter' && keyword.trim() && !isProcessing) {
                    e.preventDefault();
                    console.log('🔍 Fullscreen Enter pressed, activating keyword:', keyword.trim());
                    setIsProcessing(true);
                    try {
                      await activateByKeyword(keyword.trim());
                      console.log('✅ Keyword activation completed');
                    } catch (error) {
                      console.error('❌ Keyword activation failed:', error);
                    } finally {
                      setIsProcessing(false);
                    }
                  }
                }}
                placeholder="🔍 Type company, sector, or topic to activate network nodes..."
                className="w-full pl-12 pr-24 py-3 text-lg border-2 border-slate-600 bg-slate-900/80 text-white placeholder-slate-400 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all duration-200"
                autoComplete="off"
                autoCorrect="off"
                spellCheck="false"
                autoCapitalize="off"
              />
              
              {/* Go/Send Button */}
              <button
                onClick={async () => {
                  if (keyword.trim() && !isProcessing) {
                    console.log('⚡ Fullscreen Go button clicked, activating keyword:', keyword.trim());
                    setIsProcessing(true);
                    try {
                      await activateByKeyword(keyword.trim());
                      console.log('✅ Keyword activation completed, triggering AI response');
                      
                      // Trigger AI response
                      setTimeout(() => {
                        setShowAIPanel(true);
                        if (sendToLLM) sendToLLM();
                      }, 300);
                    } catch (error) {
                      console.error('❌ Keyword activation failed:', error);
                    } finally {
                      setIsProcessing(false);
                    }
                  }
                }}
                disabled={!keyword.trim() || isProcessing}
                className={`absolute right-3 top-1/2 transform -translate-y-1/2 px-4 py-2 rounded-lg text-sm font-medium flex items-center transition-colors ${
                  keyword?.trim() && !isProcessing
                    ? 'bg-blue-600 text-white hover:bg-blue-700 shadow-lg' 
                    : 'bg-slate-600 text-slate-400'
                }`}
              >
                {isProcessing ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                    <span>Processing</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-4 h-4 mr-2" />
                    <span>Go</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Quick Keywords - Vertical Layout on Left Side - Hidden on mobile */}
        {(mode === 'interactive') && quickKeywords.length > 0 && !isMobileView && (
          <div className="absolute left-4 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-2 max-h-[80vh] overflow-y-auto py-4 px-2">
            {quickKeywords.map(quickKeyword => (
              <button
                key={quickKeyword}
                onClick={() => handleQuickKeyword(quickKeyword)}
                className={`px-3 py-2 text-sm rounded-lg transition-colors w-36 text-left ${
                  keyword === quickKeyword
                    ? 'bg-blue-500 text-white'
                    : 'bg-slate-700/80 text-slate-300 hover:bg-slate-600/80'
                }`}
              >
                {quickKeyword}
              </button>
            ))}
          </div>
        )}
        
        {/* Fullscreen Visualization */}
        <div className="absolute inset-0 pt-32 pb-24">
          <NetworkVisualization
            nodes={filteredNodes}
            connections={filteredConnections}
            layers={currentProject?.settings?.layers}
            nodeSize={currentProject?.settings?.nodeSize}
            onNodeClick={handleNodeClick}
            zoomLevel={zoomLevel}
            showLabels={showLabels}
            className="h-full w-full"
            hideLabelBackground={true}
            fontSize={isMobile ? 8 : 9}
            labelWidth={isMobile ? 60 : 70}
          />
        </div>
        
        {/* Keyword Input for Fullscreen - Reorganized with input on top */}
        <div className="absolute bottom-4 left-4 right-4 z-40">
          {/* Compact Network Stats - Single Row */}
          <div className="bg-slate-800/80 backdrop-blur-sm text-xs text-slate-300 py-1 px-3 flex items-center justify-center space-x-3 rounded-lg mb-2">
            <span>{currentProject?.name}</span>
            <span>•</span>
            <span>{filteredNodes.length} n</span>
            <span>•</span>
            <span>{filteredConnections.length} c</span>
            <span>•</span>
            <span>{filteredNodes.filter(n => n.activated).length} a</span>
            <span>•</span>
            <span>{Math.round((filteredConnections.filter(c => c.activated).length / filteredConnections.length || 0) * 100)}% CU</span>
          </div>
          

          
          {/* Action Buttons Row - Now below the input */}
          <div className="flex items-center space-x-3">
            {/* Buttons on the complete left */}
            <div className="flex items-center space-x-2">
              {/* Activation Mode Toggle (ICON ONLY) */}
              <div className="flex bg-slate-700 rounded-lg p-1">
                <button
                  onClick={() => setUseBulbMode(true)}
                  className={`flex items-center gap-1 px-2 py-1.5 rounded-md text-xl font-medium transition-all ${
                    useBulbMode
                      ? 'bg-orange-500 text-white shadow-md'
                      : 'text-slate-300 hover:text-white hover:bg-slate-600'
                  }`}
                  title="Salt Mode"
                >
                  <span>🧂</span>
                </button>
                <button
                  onClick={() => setUseBulbMode(false)}
                  className={`flex items-center gap-1 px-2 py-1.5 rounded-md text-xl font-medium transition-all ${
                    !useBulbMode
                      ? 'bg-slate-500 text-white shadow-md'
                      : 'text-slate-300 hover:text-white hover:bg-slate-600'
                  }`}
                  title="NoSalt Mode"
                >
                  <span>🥛</span>
                </button>
              </div>

              {/* Pepper Button (AI Enhancements) - Hidden in fullscreen mode */}
              {useBulbMode && !false && (
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setShowAIPanel(false); // Explicitly close AI Response panel
                    setShowAIEnhancementsPanel(!showAIEnhancementsPanel);
                  }}
                  className={`p-2 rounded-md transition-colors text-xl ${
                    showAIEnhancementsPanel
                      ? 'bg-slate-800 text-white'
                      : 'bg-slate-600 hover:bg-slate-700 text-white'
                  }`}
                  title="Pepper (AI Enhancements)"
                >
                  <span>🌶️</span>
                </button>
              )}
              
              {/* Pickles Button (Response Structure) - Hidden in fullscreen mode */}
              {useBulbMode && !false && (
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setShowAIPanel(false); // Explicitly close AI Response panel
                    setShowResponseStructurePanel(!showResponseStructurePanel);
                  }}
                  className={`p-2 rounded-md transition-colors text-xl ${
                    showResponseStructurePanel
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-600 hover:bg-slate-700 text-white'
                  }`}
                  title="Pickles (Response Structure)"
                >
                  <span>🥒</span>
                </button>
              )}
              
              {/* Charms Button (Magic) - Hidden in fullscreen mode */}
              {useBulbMode && !false && (
                <button
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setShowAIPanel(false); // Explicitly close AI Response panel
                    setShowEnhancedPromptPanel(!showEnhancedPromptPanel);
                  }}
                  className={`p-2 rounded-md transition-colors text-xl ${
                    showEnhancedPromptPanel
                      ? 'bg-purple-600 text-white'
                      : 'bg-slate-600 hover:bg-slate-700 text-white'
                  }`}
                  title="Charms (Magic)"
                >
                  <span>🪄</span>
                </button>
              )}

              {/* Copy Prompt Button */}
              <button
                onClick={handleCopyPrompt}
                className={`p-2 rounded-md transition-colors text-xl ${
                  promptCopied
                    ? 'bg-green-600 text-white'
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                }`}
                title="Copy Prompt"
              >
                <span>{promptCopied ? '🎉' : '📋'}</span>
              </button>

              {/* Generate Prompt Button (ICON ONLY) */}
              <button
                onClick={() => {
                  setShowAIEnhancementsPanel(false);
                  setShowResponseStructurePanel(false);
                  setShowEnhancedPromptPanel(false);
                  setShowAIPanel(true);
                  sendToLLM();
                }}
                disabled={!generatedPrompt || isLoadingAIResponse}
                className="p-2 rounded-md bg-slate-800 hover:bg-slate-700 text-white disabled:bg-slate-900 disabled:cursor-not-allowed"
                title="Send to AI"
              >
                {isLoadingAIResponse ? <Loader2 className="w-7 h-7 animate-spin text-white" /> : <CircleChevronRight className="w-7 h-7 stroke-[2.5px] text-white" />}
              </button>
            </div>
            
            {/* Spacer to maintain layout - Input moved to top */}
            <div className="flex-grow"></div>
          </div>
        </div>

        {/* Fullscreen Prompt Controls - Bottom - DISABLED to prevent duplication */}
        {(process.env.NODE_ENV === 'never') && showLLMPrompt && false && (
          <div className="absolute bottom-0 left-0 right-0 bg-slate-800/95 backdrop-blur-sm border-t border-slate-700 p-4 z-20">
            <div className="max-w-6xl mx-auto">
              {/* Prompt Summary */}
              <div className="mb-3 text-slate-300 text-sm">
                <p>{networkState ? getActivatedNodesSummary(networkState) : ''}</p>
              </div>
              
              {/* Prompt Controls Row - All buttons on the left */}
              <div className="flex items-center gap-2 justify-start overflow-hidden">
                {/* All Control Buttons on the Left */}
                <div className="flex items-center gap-2">
                  {/* Salt/NoSalt Mode Toggle */}
                  <div className="flex bg-slate-700 rounded-lg p-1">
                    <button
                      onClick={() => setUseBulbMode(true)}
                      className={`flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium transition-all ${
                        useBulbMode
                          ? 'bg-slate-800 text-white shadow-md'
                          : 'text-slate-300 hover:text-white hover:bg-slate-600'
                      }`}
                      title="Salt Mode"
                    >
                      <span>🧂</span>
                    </button>
                    <button
                      onClick={() => setUseBulbMode(false)}
                      className={`flex items-center gap-1 px-2 py-1.5 rounded-md text-xs font-medium transition-all ${
                        !useBulbMode
                          ? 'bg-slate-500 text-white shadow-md'
                          : 'text-slate-300 hover:text-white hover:bg-slate-600'
                      }`}
                      title="NoSalt Mode"
                    >
                      <span>🚫</span>
                    </button>
                  </div>
                  
                  {/* Pepper Button (AI Enhancements) */}
                  {useBulbMode && (
                    <button
                      onClick={() => setShowAIEnhancementsPanel(!showAIEnhancementsPanel)}
                      className={`flex items-center px-2 py-1.5 rounded-md text-xs transition-colors ${
                        showAIEnhancementsPanel
                          ? 'bg-orange-600 text-white'
                          : 'bg-slate-600 hover:bg-slate-700 text-white'
                      }`}
                      title="Pepper (AI Enhancements)"
                    >
                      <span>🚀</span>
                    </button>
                  )}
                  
                  {/* Pickles Button (Response Structure) */}
                  {useBulbMode && (
                    <button
                      onClick={() => setShowResponseStructurePanel(!showResponseStructurePanel)}
                      className={`flex items-center px-2 py-1.5 rounded-md text-xs transition-colors ${
                        showResponseStructurePanel
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-600 hover:bg-slate-700 text-white'
                      }`}
                      title="Pickles (Response Structure)"
                    >
                      <span>🥒</span>
                    </button>
                  )}
                  
                  {/* Charms Button (Magic) */}
                  {useBulbMode && (
                    <button
                      onClick={() => setShowEnhancedPromptPanel(!showEnhancedPromptPanel)}
                      className={`flex items-center px-2 py-1.5 rounded-md text-xs transition-colors ${
                        showEnhancedPromptPanel
                          ? 'bg-purple-600 text-white'
                          : 'bg-slate-600 hover:bg-slate-700 text-white'
                      }`}
                      title="Charms (Magic)"
                    >
                      <span>🪄</span>
                    </button>
                  )}
                  
                  {/* Copy Prompt Button */}
                  <button
                    onClick={handleCopyPrompt}
                    className={`flex items-center px-2 py-1.5 rounded-md text-xs transition-colors ${
                      promptCopied
                        ? 'bg-green-600 text-white'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                    title="Copy Prompt"
                  >
                    <span>{promptCopied ? '🎉' : '📝'}</span>
                  </button>
                  
                  {/* Send to AI Button */}
                  <button
                    onClick={() => {
                      setShowAIEnhancementsPanel(false);
                      setShowResponseStructurePanel(false);
                      setShowEnhancedPromptPanel(false);
                      setShowAIPanel(true);
                      // Ensure we stay in interactive mode to keep controls visible
                      setMode('interactive');
                      sendToLLM();
                    }}
                    disabled={!generatedPrompt || isLoadingAIResponse}
                    className={`flex items-center px-2 py-1.5 rounded-md text-xs font-medium transition-all ${
                      useBulbMode
                        ? 'bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300'
                        : 'bg-slate-600 hover:bg-slate-700 disabled:bg-slate-400'
                    } disabled:cursor-not-allowed text-white`}
                    title="Send to AI (Qi Go)"
                  >
                    {isLoadingAIResponse ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <span>✈️</span>
                    )}
                  </button>
                </div>
                
                {/* Mobile Keyword Input moved to bottom of screen */}
              </div>
              
              {/* AI Enhancements Panel */}
              {useBulbMode && showAIEnhancementsPanel && (
                <div className="mt-4 bg-gradient-to-r from-orange-900/20 to-purple-900/20 rounded-lg border border-orange-500/30">
                  <div className="flex items-center justify-between p-3 cursor-pointer" onClick={() => setShowAIEnhancementsPanel(!showAIEnhancementsPanel)}>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-orange-300">🔥 Pepper Panel - AI Enhancements Added</span>
                    </div>
                    <button className="text-orange-300 hover:text-orange-200 transition-colors">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  </div>
                  <div className="px-3 pb-3 space-y-2 text-xs text-slate-300">
                    {aiEnhancements.map((enhancement) => (
                      <div key={enhancement.id} className="flex items-center gap-2 group">
                        <button
                          onClick={() => toggleAIEnhancement(enhancement.id)}
                          className={`flex-shrink-0 w-4 h-4 rounded border-2 flex items-center justify-center transition-all ${
                            enhancement.enabled
                              ? 'bg-green-500 border-green-500 text-white'
                              : 'border-slate-400 hover:border-green-400'
                          }`}
                        >
                          {enhancement.enabled && (
                            <svg className="w-2 h-2" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                          )}
                        </button>
                        <span className={`flex-1 transition-colors ${
                          enhancement.enabled
                            ? 'text-slate-300'
                            : 'text-slate-500 line-through'
                        }`}>
                          {enhancement.name}
                        </span>
                        {enhancement.id.startsWith('custom-') && (
                          <button
                            onClick={() => removeEnhancement(enhancement.id)}
                            className="opacity-0 group-hover:opacity-100 p-1 text-red-400 hover:text-red-300 transition-all"
                            title="Remove custom enhancement"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))}
                    <div className="flex items-center gap-2 mt-3">
                      <input
                        type="text"
                        value={newEnhancementName}
                        onChange={(e) => setNewEnhancementName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addCustomEnhancement(newEnhancementName);
                            setNewEnhancementName('');
                          }
                        }}
                        placeholder="Add custom enhancement..."
                        className="flex-1 px-2 py-1 text-xs bg-slate-700 border border-slate-600 rounded text-slate-200 placeholder-slate-400 focus:ring-1 focus:ring-green-500 focus:border-green-500"
                      />
                      <button
                        onClick={() => {
                          addCustomEnhancement(newEnhancementName);
                          setNewEnhancementName('');
                        }}
                        className="px-2 py-1 text-xs bg-green-600 hover:bg-green-700 text-white rounded transition-colors"
                      >
                        Add
                      </button>
                    </div>
                    <div className="mt-3 pt-2 border-t border-slate-600 text-xs text-slate-400">
                      <span className="font-medium">{aiEnhancements.filter(e => e.enabled).length} of {aiEnhancements.length} enhancements active</span>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Response Structure Panel */}
              {useBulbMode && showResponseStructurePanel && (
                <div className="mt-4 bg-slate-800/50 rounded-lg border border-slate-600">
                  <div className="flex items-center justify-between p-3">
                    <div className="flex items-center gap-2 cursor-pointer" onClick={() => setShowResponseStructurePanel(!showResponseStructurePanel)}>
                      <span className="text-sm font-medium text-slate-300">📋 Pickles Panel - Response Structure Requirements</span>
                      <button className="text-slate-400 hover:text-slate-200 transition-colors">
                        {showResponseStructurePanel ? (
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        ) : (
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        )}
                      </button>
                    </div>
                    {showResponseStructurePanel && (
                      <button
                        onClick={() => setIsEditingStructure(!isEditingStructure)}
                        className="text-xs px-2 py-1 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded transition-colors"
                      >
                        {isEditingStructure ? 'Done' : 'Edit'}
                      </button>
                    )}
                  </div>
                  {showResponseStructurePanel && (
                    <div className="px-3 pb-3">
                      {isEditingStructure ? (
                        <div className="space-y-2">
                          {responseStructureItems.map((item, index) => (
                            <div key={index} className="flex items-center gap-2">
                              <input
                                type="text"
                                value={item}
                                onChange={(e) => updateStructureItem(index, e.target.value)}
                                className="flex-1 px-2 py-1 text-xs bg-slate-700 border border-slate-600 rounded text-slate-200 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                              />
                              <button
                                onClick={() => removeStructureItem(index)}
                                className="p-1 text-red-400 hover:text-red-300 transition-colors"
                                title="Remove item"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                          <div className="flex items-center gap-2 mt-3">
                            <input
                              type="text"
                              value={newStructureItem}
                              onChange={(e) => setNewStructureItem(e.target.value)}
                              onKeyPress={(e) => e.key === 'Enter' && addStructureItem()}
                              placeholder="Add new requirement..."
                              className="flex-1 px-2 py-1 text-xs bg-slate-700 border border-slate-600 rounded text-slate-200 placeholder-slate-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                            />
                            <button
                              onClick={addStructureItem}
                              className="px-2 py-1 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded transition-colors"
                            >
                              Add
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          {responseStructureItems.map((item, index) => (
                            <div key={index} className="flex items-start">
                              <span className="text-blue-400 mr-2 text-xs mt-0.5">•</span>
                              <span className="text-xs text-slate-300 leading-relaxed">{item}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
              
              {/* Charms Panel */}
              {useBulbMode && showEnhancedPromptPanel && (
                <div className="mt-4 bg-slate-900/50 rounded-lg border border-slate-600">
                  <div className="flex items-center justify-between p-3 cursor-pointer" onClick={() => setShowEnhancedPromptPanel(!showEnhancedPromptPanel)}>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-300">✨ Charms Panel - Enhanced Prompt</span>
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        useBulbMode
                          ? 'bg-orange-500/20 text-orange-300 border border-orange-500/30'
                          : 'bg-slate-500/20 text-slate-300 border border-slate-500/30'
                      }`}>
                        {useBulbMode ? 'Salt Mode' : 'NoSalt Mode'}
                      </span>
                    </div>
                    <button className="text-slate-400 hover:text-slate-200 transition-colors">
                      {showEnhancedPromptPanel ? (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      ) : (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      )}
                    </button>
                  </div>
                  {showEnhancedPromptPanel && (
                    <div className="px-3 pb-3">
                      {networkState ? (
                        <EnhancedPromptDisplay 
                          keyword={keyword}
                          networkState={networkState}
                          generatedPrompt={generatedPrompt}
                        />
                      ) : null}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
        
        {/* AI Response Panel - Fullscreen (hidden in fullscreen mode) */}
        {showAIPanel && !false && !showAIEnhancementsPanel && !showResponseStructurePanel && !showEnhancedPromptPanel && (
          <div 
            ref={aiPanelRef}
            className="flex-shrink-0 bg-slate-800/95 backdrop-blur-sm border-l border-slate-700 overflow-hidden flex flex-col"
            style={{ 
              width: `${Math.min(Math.max(aiPanelWidth, 320), 600)}px`,
              minWidth: '320px',
              maxWidth: '600px'
            }}
          >
            {/* Resize Handle - Desktop Only */}
            <div 
              className={`hidden md:block absolute left-0 top-0 bottom-0 w-1 cursor-col-resize transition-colors z-10 ${
                isResizing 
                  ? 'bg-blue-500 dark:bg-blue-400' 
                  : 'bg-slate-300 dark:bg-slate-600 hover:bg-blue-500 dark:hover:bg-blue-400'
              }`}
              onMouseDown={(e) => {
                // Only allow resizing on desktop
                if (window.innerWidth < 768) return;
                
                setIsResizing(true);
                const startX = e.clientX;
                const startWidth = aiPanelWidth;
                const maxWidth = Math.min(800, window.innerWidth * 0.4);
                
                const handleMouseMove = (e: MouseEvent) => {
                  const deltaX = startX - e.clientX;
                  const newWidth = Math.max(320, Math.min(maxWidth, startWidth + deltaX));
                  setAiPanelWidth(newWidth);
                };
                
                const handleMouseUp = () => {
                  setIsResizing(false);
                  document.removeEventListener('mousemove', handleMouseMove);
                  document.removeEventListener('mouseup', handleMouseUp);
                };
                
                document.addEventListener('mousemove', handleMouseMove);
                document.addEventListener('mouseup', handleMouseUp);
              }}
            />
            
            {/* Resize Indicator - Desktop Only */}
            <div className="hidden md:block absolute left-1 top-1/2 transform -translate-y-1/2 text-slate-400 dark:text-slate-500 text-xs pointer-events-none">
              ⋮⋮
            </div>
            <div className="flex flex-col h-full">
              {/* AI Panel Header */}
              <div className="bg-slate-50/90 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-700 p-3 flex items-center justify-between sticky top-0 z-10 backdrop-blur-sm">
                <div className="flex items-center">
                  <BrainCircuit className="w-5 h-5 text-blue-500 mr-2" />
                  <h3 className="font-medium text-slate-800 dark:text-slate-200">Qi Response</h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400 hidden md:inline ml-2">({Math.round(aiPanelWidth)}px)</span>
                </div>
                <div className="flex items-center space-x-2">
                  {/* Reset API Key Button */}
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
                    className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors bg-slate-200 dark:bg-slate-700 rounded-lg"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
              
              {/* API Key Input */}
              {(showApiKeyInput || !currentApiKey) && (
                <div className="p-3 md:p-4 border-b border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50">
                  {/* AI Provider Selector */}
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
                  </div>
                  
                  <div className="mb-3">
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                      {aiProviders[selectedAIProvider].name} API Key:
                    </label>
                    <input
                      type="password"
                      value={apiKeys[selectedAIProvider] || ''}
                      onChange={(e) => {
                        const newKeys = { ...apiKeys };
                        newKeys[selectedAIProvider] = e.target.value;
                        setApiKeys(newKeys);
                        localStorage.setItem(`${selectedAIProvider}_api_key`, e.target.value);
                      }}
                      placeholder={`Enter your ${aiProviders[selectedAIProvider].name} API key`}
                      className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Your API key is stored only in your browser and never sent to our servers.
                  </div>
                </div>
              )}
              
              {/* Content */}
              <div className="flex-grow p-3 md:p-4 overflow-y-auto" style={{ isolation: 'isolate', contain: 'layout style paint' }}>
                {/* ONLY AI Response content should be rendered here - NO enhancement panels */}
                {isLoadingAIResponse ? (
                  <div className="flex flex-col items-center justify-center h-full space-y-3 text-slate-500 dark:text-slate-400">
                    <div className="animate-spin">
                      <Loader2 className="w-6 h-6 md:w-8 md:h-8" />
                    </div>
                    <p className="text-sm md:text-base">Generating response...</p>
                  </div>
                ) : aiResponse && !showAIEnhancementsPanel && !showResponseStructurePanel && !showEnhancedPromptPanel ? (
                  <div className="prose prose-sm dark:prose-invert max-w-none">
                    {aiResponse.split('\n').map((paragraph, i) => {
                      const trimmedParagraph = paragraph.trim();
                      if (trimmedParagraph) {
                        return (
                          <p key={i} className="mb-4 leading-relaxed">
                            {trimmedParagraph}
                          </p>
                        );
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
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
        
        {/* AI Response Panel - Fullscreen (hidden in fullscreen mode) */}
        {showAIPanel && !false && !showAIEnhancementsPanel && !showResponseStructurePanel && !showEnhancedPromptPanel && (
          <div 
            className="w-96 border-l border-slate-700 bg-slate-800/95 backdrop-blur-sm flex-shrink-0 flex flex-col h-full"
            style={{ 
              width: `${Math.min(Math.max(aiPanelWidth, 320), 600)}px`,
              minWidth: '320px',
              maxWidth: '600px'
            }}
          >
            <div className="bg-slate-700/50 border-b border-slate-600 p-3 flex items-center justify-between">
              <div className="flex items-center">
                <BrainCircuit className="w-5 h-5 text-blue-400 mr-2" />
                <h3 className="font-medium text-slate-200">Qi Response</h3>
              </div>
              <button
                onClick={() => setShowAIPanel(false)}
                className="p-1 text-slate-400 hover:text-slate-200 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-grow p-4 overflow-y-auto" style={{ isolation: 'isolate', contain: 'layout style paint' }}>
              {/* ONLY AI Response content should be rendered here - NO enhancement panels */}
              {isLoadingAIResponse ? (
                <div className="flex flex-col items-center justify-center h-full space-y-3 text-slate-400">
                  <Loader2 className="w-8 h-8 animate-spin" />
                  <p>Generating response...</p>
                </div>
              ) : aiResponse && !showAIEnhancementsPanel && !showResponseStructurePanel && !showEnhancedPromptPanel ? (
                <div className="prose prose-sm prose-invert max-w-none text-slate-300">
                  {aiResponse.split('\n').map((paragraph, i) => {
                    const trimmed = paragraph.trim();
                    if (trimmed.length > 0) {
                      return <p key={i} className="mb-3">{trimmed}</p>;
                    }
                    return null;
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-full text-center space-y-4 text-slate-400">
                  <BrainCircuit className="w-16 h-16" />
                  <div>
                    <h3 className="text-lg font-medium text-slate-300 mb-2">Ready for AI Analysis</h3>
                    <p className="text-sm">Generate a prompt and send it to your AI provider.</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
        </div>
        
        {/* Qi Response Panel - Fullscreen (now in flex layout) */}
        {showAIPanel && !showAIEnhancementsPanel && !showResponseStructurePanel && !showEnhancedPromptPanel && (
          <div
            className="flex-shrink-0 bg-slate-800/95 backdrop-blur-sm border-l border-slate-700 flex flex-col h-full shadow-2xl"
            style={{
              width: aiPanelWidth ? `${Math.min(Math.max(aiPanelWidth, 320), Math.min(800, window.innerWidth * 0.4))}px` : '480px',
              minWidth: '320px',
              maxWidth: '800px',
              transition: isResizing ? 'none' : 'width 0.15s cubic-bezier(.4,0,.2,1)'
            }}
          >
            {/* Resize Handle - Desktop Only */}
            <div
              className={`hidden md:block absolute left-0 top-0 bottom-0 w-1 cursor-col-resize transition-colors z-10 ${
                isResizing
                  ? 'bg-blue-500 dark:bg-blue-400'
                  : 'bg-slate-300 dark:bg-slate-600 hover:bg-blue-500 dark:hover:bg-blue-400'
              }`}
              onMouseDown={(e) => {
                if (window.innerWidth < 768) return;
                setisResizing(true);
                const startX = e.clientX;
                const startWidth = aiPanelWidth;
                const maxWidth = Math.min(800, window.innerWidth * 0.4);
                const handleMouseMove = (e: MouseEvent) => {
                  const deltaX = startX - e.clientX;
                  const newWidth = Math.max(320, Math.min(maxWidth, startWidth + deltaX));
                  setAiPanelWidth(newWidth);
                  localStorage.setItem('fullscreen_ai_panel_width', String(newWidth));
                };
                const handleMouseUp = () => {
                  setisResizing(false);
                  document.removeEventListener('mousemove', handleMouseMove);
                  document.removeEventListener('mouseup', handleMouseUp);
                };
                document.addEventListener('mousemove', handleMouseMove);
                document.addEventListener('mouseup', handleMouseUp);
              }}
            />
            {/* Resize Indicator - Desktop Only */}
            <div className="hidden md:block absolute left-1 top-1/2 transform -translate-y-1/2 text-slate-400 dark:text-slate-500 text-xs pointer-events-none">
              ⋮⋮
            </div>
            {/* Header */}
            <div className="bg-slate-50/90 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-700 p-3 flex items-center justify-between sticky top-0 z-10 backdrop-blur-sm">
              <div className="flex items-center">
                <BrainCircuit className="w-5 h-5 text-blue-500 mr-2" />
                <h3 className="font-medium text-slate-800 dark:text-slate-200">Qi Response</h3>
                <span className="text-xs text-slate-500 dark:text-slate-400 hidden md:inline ml-2">({Math.round(aiPanelWidth)}px)</span>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setShowAIPanel(false)}
                  className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors bg-slate-200 dark:bg-slate-700 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            {/* Content */}
            <div className="flex-grow p-3 md:p-4 overflow-y-auto" style={{ isolation: 'isolate', contain: 'layout style paint' }}>
              {isLoadingAIResponse ? (
                <div className="flex flex-col items-center justify-center h-full space-y-3 text-slate-500 dark:text-slate-400">
                  <div className="animate-spin">
                    <Loader2 className="w-6 h-6 md:w-8 md:h-8" />
                  </div>
                  <p className="text-sm md:text-base">Generating response...</p>
                </div>
              ) : aiResponse && !showAIEnhancementsPanel && !showResponseStructurePanel && !showEnhancedPromptPanel ? (
                <div className="prose prose-sm dark:prose-invert max-w-none">
                  {aiResponse.split('\n').map((paragraph, i) => {
                    const trimmedParagraph = paragraph.trim();
                    if (trimmedParagraph) {
                      return (
                        <p key={i} className="mb-4 leading-relaxed">
                          {trimmedParagraph}
                        </p>
                      );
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
                </div>
              )}
            </div>
          </div>
        )}

        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Mobile Controls Toggle */}
      {mode === 'interactive' && !false && !showAIPanel && (
        <button
          onClick={() => setIsMobileControlsOpen(true)}
          className="md:hidden fixed top-20 left-4 z-50 p-2 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg"
          aria-label="Open controls"
        >
          <Menu className="w-5 h-5 text-slate-600 dark:text-slate-300" />
        </button>
      )}

      {/* Mobile Controls Overlay */}
      {isMobileControlsOpen && !false && (
        <div className="md:hidden fixed inset-0 bg-black bg-opacity-50 z-40" onClick={() => setIsMobileControlsOpen(false)} />
      )}

      <div className="h-full flex">
        {/* Left Panel - Controls (only in interactive mode) */}
        {mode === 'interactive' && (
          <>
            {/* Panel is always expanded - no collapsed state */}
            
            {/* Always Expanded Panel */}
            <div 
              className={`
                fixed md:relative inset-y-0 left-0 z-50 md:z-auto
                bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm border-r border-slate-200 dark:border-slate-700
                transform transition-transform duration-300 ease-in-out
                ${isMobileControlsOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
                block
                overflow-y-auto flex-shrink-0 relative
              `}
              style={{ 
                width: `${controlsPanelWidth}px` 
              }}
            >
              <div className="p-2 md:p-6 space-y-2 md:space-y-6">
                {/* Mobile Close Button */}
                <div className="md:hidden flex items-center justify-between mb-2">
                  <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">Interactive Mode</h3>
                  <button
                    onClick={() => setIsMobileControlsOpen(false)}
                    className="p-2 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 rounded-lg"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {/* Mode Toggle - MOVED TO TOP */}
                <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-800/50 rounded-lg p-3">
                  <h3 className="text-base font-medium text-slate-800 dark:text-slate-200">Interaction Mode</h3>
                  <div className="flex bg-slate-100 dark:bg-slate-800 rounded-lg p-1">
                    <button
                      onClick={() => setMode('interactive')}
                      className={`px-3 py-1 text-sm rounded-md transition-colors touch-manipulation ${
                        mode === 'interactive' 
                          ? 'bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200 shadow-sm' 
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      Interactive
                    </button>
                    <button
                      onClick={() => setMode('analysis')}
                      className={`px-3 py-1 text-sm rounded-md transition-colors touch-manipulation ${
                        (mode as string) === 'analysis' 
                          ? 'bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200 shadow-sm' 
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      Analysis
                    </button>
                  </div>
                </div>

                {/* Desktop Header - Always Expanded */}
                <div className="hidden md:flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">Interactive Controls</h3>
                  <div className="flex items-center space-x-2">
                    <SettingsButton size="sm" />
                  </div>
                </div>

                {/* Project Info */}
                <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/30 rounded-lg p-3">
                  <div className="flex items-center space-x-2 mb-1">
                    <Zap className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                    <span className="text-sm font-medium text-blue-800 dark:text-blue-300">Current Project</span>
                  </div>
                  <div className="text-sm text-slate-800 dark:text-slate-200 font-semibold break-words">{currentProject.name}</div>
                  <div className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                    {networkState?.nodes.length} nodes • {networkState?.connections.length} connections
                  </div>
                  {networkState?.nodes.length === 0 && (
                    <div className="text-xs text-orange-600 dark:text-orange-400 mt-1 font-medium">
                      ⚠️ Empty project - add nodes in Management
                    </div>
                  )}
                </div>

                {/* Only show controls if project has nodes */}
                {networkState?.nodes.length > 0 ? (
                  <>
                    {/* Keyword Input */}
                    <div className="space-y-4">
                      <div style={{ display: 'none' }}>
                        <h4 className="font-medium text-slate-800 dark:text-slate-200 mb-2">Real-time Activation</h4>
                        <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                          Type keywords to activate relevant nodes instantly
                        </p>
                      </div>
                      
                      <div className="space-y-3">
                        <NetworkControls 
                          networkState={networkState}
                          currentProject={currentProject}
                          onReset={handleReset}
                          // LLM Framework props (adopted from mobile)
                          sendToLLM={sendToLLM}
                          useBulbMode={useBulbMode}
                          setUseBulbMode={setUseBulbMode}
                          // Parent keyword state for auto-prompt generation
                          setParentKeyword={setKeyword}
                        />
                        
                        {/* AI Panel Toggle Buttons - Always visible, disabled in NoSalt mode */}
                        <div className="flex flex-wrap gap-2 mt-3">
                          <button
                            onClick={() => useBulbMode && setShowAIEnhancementsPanel(!showAIEnhancementsPanel)}
                            disabled={!useBulbMode}
                            className={`flex items-center gap-1 px-3 py-1.5 text-xs rounded-full transition-all ${
                              !useBulbMode 
                                ? 'bg-slate-500/20 text-slate-500 cursor-not-allowed opacity-50'
                                : showAIEnhancementsPanel
                                  ? 'bg-orange-500 text-white'
                                  : 'bg-orange-500/20 text-orange-300 hover:bg-orange-500/30'
                            }`}
                          >
                            <Zap className="w-3 h-3" />
                            <span>Pepper</span>
                          </button>
                          
                          <button
                            onClick={() => useBulbMode && setShowResponseStructurePanel(!showResponseStructurePanel)}
                            disabled={!useBulbMode}
                            className={`flex items-center gap-1 px-3 py-1.5 text-xs rounded-full transition-all ${
                              !useBulbMode 
                                ? 'bg-slate-500/20 text-slate-500 cursor-not-allowed opacity-50'
                                : showResponseStructurePanel
                                  ? 'bg-green-500 text-white'
                                  : 'bg-green-500/20 text-green-300 hover:bg-green-500/30'
                            }`}
                          >
                            <Layers className="w-3 h-3" />
                            <span>Pickles</span>
                          </button>
                          
                          <button
                            onClick={() => useBulbMode && setShowEnhancedPromptPanel(!showEnhancedPromptPanel)}
                            disabled={!useBulbMode}
                            className={`flex items-center gap-1 px-3 py-1.5 text-xs rounded-full transition-all ${
                              !useBulbMode 
                                ? 'bg-slate-500/20 text-slate-500 cursor-not-allowed opacity-50'
                                : showEnhancedPromptPanel
                                  ? 'bg-purple-500 text-white'
                                  : 'bg-purple-500/20 text-purple-300 hover:bg-purple-500/30'
                            }`}
                          >
                            <Wand2 className="w-3 h-3" />
                            <span>Charms</span>
                          </button>
                            
                            {/* Copy Button */}
                            <button 
                              onClick={handleCopyPrompt}
                              className="flex items-center gap-1 px-3 py-1.5 text-xs rounded-full transition-all bg-blue-500/20 text-blue-300 hover:bg-blue-500/30"
                              title="Copy prompt to clipboard"
                            >
                              <span className="text-sm">{promptCopied ? '🎉' : '📋'}</span>
                              <span>Copy</span>
                            </button>
                            
                            {/* Salt/NoSalt Toggle */}
                            <div className="flex bg-slate-700/50 rounded-full p-0.5">
                              <button
                                onClick={() => setUseBulbMode(true)}
                                className={`flex items-center gap-1 px-3 py-1 text-xs rounded-full transition-all ${
                                  useBulbMode 
                                    ? 'bg-yellow-500 text-white' 
                                    : 'text-yellow-300 hover:text-yellow-200'
                                }`}
                                title="Enhanced mode with all TypingBulb refinements"
                              >
                                <span className="text-sm">🧂</span>
                                <span>Salt</span>
                              </button>
                              <button
                                onClick={() => setUseBulbMode(false)}
                                className={`flex items-center gap-1 px-3 py-1 text-xs rounded-full transition-all ${
                                  !useBulbMode 
                                    ? 'bg-slate-500 text-white' 
                                    : 'text-slate-300 hover:text-slate-200'
                                }`}
                                title="Raw mode - send original query without enhancements"
                              >
                                <span className="text-sm">🥛</span>
                                <span>NoSalt</span>
                              </button>
                            </div>
                          </div>
                        
                        {/* Quick Keywords - Hidden on mobile - DUPLICATE HIDDEN */}
                        <div className="hidden md:block space-y-2" style={{ display: 'none' }}>
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                            Quick Keywords from {currentProject.name}:
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {quickKeywords.length > 0 ? (
                              quickKeywords.map(quickKeyword => (
                                <button
                                  key={quickKeyword}
                                  onClick={() => handleQuickKeyword(quickKeyword)}
                                  className={`px-2 py-0.5 text-xs rounded-full transition-colors touch-manipulation ${
                                    keyword === quickKeyword
                                      ? 'bg-blue-500 text-white'
                                      : 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 hover:bg-blue-200 dark:hover:bg-blue-800/50 active:bg-blue-300 dark:active:bg-blue-800'
                                  }`}
                                >
                                  {quickKeyword}
                                </button>
                              ))
                            ) : (
                              <p className="text-xs text-slate-400 dark:text-slate-500 italic">
                                No keywords found in current project nodes
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Current Activation Status */}
                        {keyword && activeNodes.length > 0 && (
                          <div className="p-3 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800/30 rounded-lg">
                            <div className="flex items-center space-x-2 mb-1">
                              <Zap className="w-4 h-4 text-green-600 dark:text-green-400" />
                              <span className="text-sm font-medium text-green-800 dark:text-green-300 break-words">
                                Active: "{keyword}"
                              </span>
                            </div>
                            <div className="text-xs text-green-700 dark:text-green-400">
                              {activeNodes.length}N • {networkState?.connections.filter(c => c.activated).length}C
                            </div>
                          </div>
                        )}

                        {/* No matches indicator */}
                        {keyword && activeNodes.length === 0 && !isProcessing && !isTyping && (
                          <div className="p-3 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800/30 rounded-lg">
                            <div className="flex items-center space-x-2 mb-1">
                              <Search className="w-4 h-4 text-yellow-600 dark:text-yellow-400" />
                              <span className="text-sm font-medium text-yellow-800 dark:text-yellow-300 break-words">
                                No matches for "{keyword}"
                              </span>
                            </div>
                            <div className="text-xs text-yellow-700 dark:text-yellow-400">
                              Try different keywords or check node configurations
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Scenarios - DUPLICATE HIDDEN */}
                    {networkState?.scenarios.length > 0 && (
                      <div className="space-y-4" style={{ display: 'none' }}>
                        <h4 className="font-medium text-slate-800 dark:text-slate-200">Test Scenarios</h4>
                        
                        <div className="space-y-2">
                          {networkState?.scenarios.map(scenario => (
                            <div
                              key={scenario.id}
                              className={`p-3 border rounded-lg cursor-pointer transition-all touch-manipulation ${
                                selectedScenario === scenario.id
                                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 dark:border-blue-700'
                                  : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 active:bg-slate-50 dark:active:bg-slate-800/50'
                              }`}
                              onClick={() => setSelectedScenario(scenario.id)}
                            >
                              <div className="font-medium text-slate-800 dark:text-slate-200 break-words">{scenario.name}</div>
                              <div className="text-sm text-slate-600 dark:text-slate-400 break-words">{scenario.description}</div>
                              <div className="flex flex-wrap gap-1 mt-2">
                                {scenario.keywords.map(kw => (
                                  <span key={kw} className="px-2 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-xs rounded">
                                    {kw}
                                  </span>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                        
                        <button
                          onClick={handleScenarioRun}
                          disabled={!selectedScenario || isProcessing}
                          className="w-full flex items-center justify-center space-x-2 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 active:bg-green-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors touch-manipulation"
                        >
                          {isProcessing && selectedScenario ? (
                            <>
                              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                              <span>Running...</span>
                            </>
                          ) : (
                            <>
                              <Play className="w-4 h-4" />
                              <span>Run Scenario</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}


                  </>
                ) : (
                  /* Empty project message */
                  <div className="text-center py-8">
                    <div className="w-16 h-16 mx-auto mb-4 opacity-30">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-slate-400 dark:text-slate-500">
                        <circle cx="12" cy="12" r="3"/>
                        <path d="M12 1v6m0 6v6"/>
                        <path d="m21 12-6-3-6 3-6-3"/>
                      </svg>
                    </div>
                    <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200 mb-2">Empty Project</h3>
                    <p className="text-slate-600 dark:text-slate-400 mb-4">This project doesn't have any nodes yet.</p>
                    <p className="text-sm text-slate-500 dark:text-slate-500">Go to Management to add nodes, connections, and scenarios.</p>
                  </div>
                )}
              </div>
              
              {/* AI Enhancements Panel */}
              {useBulbMode && showAIEnhancementsPanel && (
                <div className="mt-4 bg-gradient-to-r from-orange-900/20 to-purple-900/20 rounded-lg border border-orange-500/30">
                  <div className="flex items-center justify-between p-3 cursor-pointer" onClick={() => setShowAIEnhancementsPanel(!showAIEnhancementsPanel)}>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-orange-300">🔥 Pepper Panel - AI Enhancements Added</span>
                    </div>
                    <button className="text-orange-300 hover:text-orange-200 transition-colors">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                      </svg>
                    </button>
                  </div>
                  <div className="px-3 pb-3 space-y-2 text-xs text-slate-300">
                    {aiEnhancements.map((enhancement) => (
                      <div key={enhancement.id} className="flex items-center gap-2 group">
                        <button
                          onClick={() => toggleAIEnhancement(enhancement.id)}
                          className={`flex-shrink-0 w-4 h-4 rounded border-2 flex items-center justify-center transition-all ${
                            enhancement.enabled
                              ? 'bg-green-500 border-green-500 text-white'
                              : 'border-slate-400 hover:border-green-400'
                          }`}
                        >
                          {enhancement.enabled && (
                            <svg className="w-2 h-2" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                            </svg>
                          )}
                        </button>
                        <span className={`flex-1 transition-colors ${
                          enhancement.enabled
                            ? 'text-slate-300'
                            : 'text-slate-500 line-through'
                        }`}>
                          {enhancement.name}
                        </span>
                        {enhancement.id.startsWith('custom-') && (
                          <button
                            onClick={() => removeEnhancement(enhancement.id)}
                            className="opacity-0 group-hover:opacity-100 p-1 text-red-400 hover:text-red-300 transition-all"
                            title="Remove custom enhancement"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ))}
                    <div className="flex items-center gap-2 mt-3">
                      <input
                        type="text"
                        value={newEnhancementName}
                        onChange={(e) => setNewEnhancementName(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            addCustomEnhancement(newEnhancementName);
                            setNewEnhancementName('');
                          }
                        }}
                        placeholder="Add custom enhancement..."
                        className="flex-1 px-2 py-1 text-xs bg-slate-700 border border-slate-600 rounded text-slate-200 placeholder-slate-400 focus:ring-1 focus:ring-green-500 focus:border-green-500"
                      />
                      <button
                        onClick={() => {
                          addCustomEnhancement(newEnhancementName);
                          setNewEnhancementName('');
                        }}
                        className="px-2 py-1 text-xs bg-green-600 hover:bg-green-700 text-white rounded transition-colors"
                      >
                        Add
                      </button>
                    </div>
                    <div className="mt-3 pt-2 border-t border-slate-600 text-xs text-slate-400">
                      <span className="font-medium">{aiEnhancements.filter(e => e.enabled).length} of {aiEnhancements.length} enhancements active</span>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Response Structure Panel */}
              {useBulbMode && showResponseStructurePanel && (
                <div className="mt-4 bg-slate-800/50 rounded-lg border border-slate-600">
                  <div className="flex items-center justify-between p-3">
                    <div className="flex items-center gap-2 cursor-pointer" onClick={() => setShowResponseStructurePanel(!showResponseStructurePanel)}>
                      <span className="text-sm font-medium text-slate-300">📋 Pickles Panel - Response Structure Requirements</span>
                      <button className="text-slate-400 hover:text-slate-200 transition-colors">
                        {showResponseStructurePanel ? (
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        ) : (
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        )}
                      </button>
                    </div>
                    {showResponseStructurePanel && (
                      <button
                        onClick={() => setIsEditingStructure(!isEditingStructure)}
                        className="text-xs px-2 py-1 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded transition-colors"
                      >
                        {isEditingStructure ? 'Done' : 'Edit'}
                      </button>
                    )}
                  </div>
                  {showResponseStructurePanel && (
                    <div className="px-3 pb-3">
                      {isEditingStructure ? (
                        <div className="space-y-2">
                          {responseStructureItems.map((item, index) => (
                            <div key={index} className="flex items-center gap-2">
                              <input
                                type="text"
                                value={item}
                                onChange={(e) => updateStructureItem(index, e.target.value)}
                                className="flex-1 px-2 py-1 text-xs bg-slate-700 border border-slate-600 rounded text-slate-200 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                              />
                              <button
                                onClick={() => removeStructureItem(index)}
                                className="p-1 text-red-400 hover:text-red-300 transition-colors"
                                title="Remove item"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                          <div className="flex items-center gap-2 mt-3">
                            <input
                              type="text"
                              value={newStructureItem}
                              onChange={(e) => setNewStructureItem(e.target.value)}
                              onKeyPress={(e) => e.key === 'Enter' && addStructureItem()}
                              placeholder="Add new requirement..."
                              className="flex-1 px-2 py-1 text-xs bg-slate-700 border border-slate-600 rounded text-slate-200 placeholder-slate-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                            />
                            <button
                              onClick={addStructureItem}
                              className="px-2 py-1 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded transition-colors"
                            >
                              Add
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-1">
                          {responseStructureItems.map((item, index) => (
                            <div key={index} className="flex items-start">
                              <span className="text-blue-400 mr-2 text-xs mt-0.5">•</span>
                              <span className="text-xs text-slate-300 leading-relaxed">{item}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
              
              {/* Charms Panel */}
              {useBulbMode && showEnhancedPromptPanel && (
                <div className="mt-4 bg-slate-900/50 rounded-lg border border-slate-600">
                  <div className="flex items-center justify-between p-3 cursor-pointer" onClick={() => setShowEnhancedPromptPanel(!showEnhancedPromptPanel)}>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-slate-300">✨ Charms Panel - Enhanced Prompt</span>
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        useBulbMode
                          ? 'bg-orange-500/20 text-orange-300 border border-orange-500/30'
                          : 'bg-slate-500/20 text-slate-300 border border-slate-500/30'
                      }`}>
                        {useBulbMode ? 'Salt Mode' : 'NoSalt Mode'}
                      </span>
                    </div>
                    <button className="text-slate-400 hover:text-slate-200 transition-colors">
                      {showEnhancedPromptPanel ? (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                        </svg>
                      ) : (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                        </svg>
                      )}
                    </button>
                  </div>
                  {showEnhancedPromptPanel && (
                    <div className="px-3 pb-3">
                      {networkState ? (
                        <EnhancedPromptDisplay 
                          keyword={keyword}
                          networkState={networkState}
                          generatedPrompt={generatedPrompt}
                        />
                      ) : null}
                    </div>
                  )}
                </div>
              )}
              
              {/* Resize Handle - Always Available */}
                <div
                  className="absolute top-0 right-0 w-2 h-full bg-slate-200 dark:bg-slate-700 hover:bg-blue-500 cursor-col-resize transition-colors z-10"
                  onMouseDown={handleControlsMouseDown}
                  title="Drag to resize panel"
                >
                  <div className="absolute top-1/2 right-0 transform -translate-y-1/2 w-1 h-12 bg-slate-400 dark:bg-slate-500 rounded-l-sm" />
                </div>
            </div>
          </>
        )}

        {/* Panel is always expanded - no expand button needed */}

        {/* Main Content */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Header */}
          <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm border-b border-slate-200 dark:border-slate-700 p-4 flex-shrink-0 transition-colors duration-300">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
              <div className="flex items-center space-x-4">
                <div>
                  <h2 className="text-lg lg:text-xl font-bold text-slate-800 dark:text-slate-200 break-words">
                    {currentProject.name} - {mode === 'interactive' 
                      ? 'Interactive Network' 
                      : 'Network Analysis'
                    }
                  </h2>
                  <p className="text-slate-600 dark:text-slate-400 text-sm">
                    {mode === 'interactive' 
                      ? 'Real-time neural network interaction' 
                      : 'Static analysis and visualization'
                    }
                  </p>
                </div>

              </div>
              
              <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-3 sm:space-y-0 sm:space-x-3">
                {/* Mobile Real-time Activation - Only show on mobile and when interactive */}
                {mode === 'interactive' && isMobile && (
                  <div className="w-full sm:w-auto">
                    <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/30 rounded-lg p-3">
                      <div className="flex items-center space-x-2 mb-2">
                        <Zap className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                        <span className="text-sm font-medium text-blue-800 dark:text-blue-300">Real-time Activation</span>
                      </div>
                      <div className="flex space-x-2">
                        <div className="relative flex-1">
                          <input
                            type="text"
                            value={keyword}
                            onChange={(e) => {
                              setKeyword(e.target.value);
                              // Clear existing timeout
                              if (debounceTimeoutRef.current) {
                                clearTimeout(debounceTimeoutRef.current);
                              }
                              // Set typing state
                              setIsTyping(true);
                              // Debounced activation
                              debounceTimeoutRef.current = setTimeout(() => {
                                setIsTyping(false);
                                if (e.target.value.trim()) {
                                  handleKeywordActivation(e.target.value.trim());
                                }
                              }, 300);
                            }}
                            onKeyPress={(e) => {
                              if (e.key === 'Enter' && keyword.trim()) {
                                if (debounceTimeoutRef.current) {
                                  clearTimeout(debounceTimeoutRef.current);
                                }
                                setIsTyping(false);
                                handleKeywordActivation(keyword.trim());
                              }
                            }}
                            placeholder="Type keywords..."
                            className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                          />
                          {(isProcessing || isTyping) && keyword.trim() && (
                            <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                              <div className="w-4 h-4 border-2 border-blue-500 dark:border-blue-400 border-t-transparent rounded-full animate-spin" />
                            </div>
                          )}
                        </div>
                        <button
                          onClick={async () => {
                            if (keyword.trim()) {
                              if (debounceTimeoutRef.current) {
                                clearTimeout(debounceTimeoutRef.current);
                              }
                              setIsTyping(false);
                              
                              // First activate the keyword
                              await handleKeywordActivation(keyword.trim());
                              
                              // Then trigger AI response (this is the Go/Send behavior)
                              if (sendToLLM && setShowAIPanel) {
                                setTimeout(() => {
                                  setShowAIPanel(true);
                                  sendToLLM();
                                }, 300);
                              }
                            }
                          }}
                          disabled={!keyword.trim() || isProcessing}
                          className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 transition-colors touch-manipulation"
                        >
                          <Zap className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                )}
                
                {mode === 'interactive' && (
                  <div className="flex items-center space-x-2 text-sm text-slate-600 dark:text-slate-400">
                    <span>{activeNodes.length} active nodes</span>
                    {isProcessing && (
                      <div className="flex items-center space-x-1">
                        <div className="w-3 h-3 border-2 border-blue-500 dark:border-blue-400 border-t-transparent rounded-full animate-spin" />
                        <span className="text-blue-600 dark:text-blue-400">Processing</span>
                      </div>
                    )}
                  </div>
                )}
                
                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setShowInactive(!showInactive)}
                    className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors touch-manipulation ${
                      showInactive 
                        ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 hover:bg-blue-200 dark:hover:bg-blue-800/50 active:bg-blue-300 dark:active:bg-blue-800' 
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 active:bg-slate-300 dark:active:bg-slate-600'
                    }`}
                  >
                    {showInactive ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                    <span className="hidden sm:inline">Show All</span>
                  </button>
                  

                  {/* Zoom Controls */}
                  <div className="flex items-center space-x-1 bg-slate-100 dark:bg-slate-800 rounded-lg p-1">
                    <button 
                      className="flex items-center justify-center w-8 h-8 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors" 
                      onClick={() => setZoomLevel(Math.max(zoomLevel - 0.1, 0.5))} 
                      title="Zoom Out"
                    >
                      <span className="text-sm font-bold">−</span>
                    </button>
                    <span className="text-xs text-slate-600 dark:text-slate-400 px-2 min-w-[3rem] text-center">
                      {Math.round(zoomLevel * 100)}%
                    </span>
                    <button 
                      className="flex items-center justify-center w-8 h-8 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors" 
                      onClick={() => setZoomLevel(Math.min(zoomLevel + 0.1, 2.0))} 
                      title="Zoom In"
                    >
                      <span className="text-sm font-bold">+</span>
                    </button>
                  </div>
                  
                  {/* View Controls */}
                  <div className="flex items-center space-x-1 bg-slate-100 dark:bg-slate-800 rounded-lg p-1">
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
                  
                  <button
                    onClick={() => {
                      const data = {
                        projectName: currentProject.name,
                        nodes: networkState?.nodes,
                        connections: networkState?.connections,
                        timestamp: new Date().toISOString()
                      };
                      
                      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `${currentProject.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_network.json`;
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                    className="flex items-center space-x-2 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 active:bg-green-800 transition-colors touch-manipulation"
                  >
                    <Download className="w-4 h-4" />
                    <span className="hidden sm:inline">Export</span>
                  </button>
                </div>
              </div>
            </div>
            
            {/* Filters (Analysis Mode) */}
            {mode === 'analysis' && (
              <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-4 sm:space-y-0 sm:space-x-4 mt-4">
                <div className="relative flex-1 max-w-md">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search nodes and keywords..."
                    className="w-full pl-10 pr-4 py-2 border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
                  />
                </div>
                
                <div className="flex items-center space-x-2">
                  <Filter className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                  <select
                    value={selectedLayer ?? ''}
                    onChange={(e) => setSelectedLayer(e.target.value || null)}
                    className="w-full sm:w-48 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 rounded-md shadow-sm pl-3 pr-10 py-2 text-left cursor-default focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                  >
                    <option value="">All Layers</option>
                    {currentProject?.settings?.layers?.map((layer) => (
                      <option key={layer.id} value={layer.id}>
                        {layer.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Network Metrics - Using the NetworkMetrics component */}
          {networkState?.nodes.length > 0 && (
            <NetworkMetrics networkState={networkState} activeNodes={activeNodes} />
          )}

          {/* Visualization */}
          <div className="flex-1 p-4 min-h-0">
            {false ? (
              <NetworkVisualization
                key={`fullscreen-vis-${layersVersion}`}
                nodes={filteredNodes}
                connections={filteredConnections}
                layers={currentProject?.settings?.layers}
                nodeSize={currentProject?.settings?.nodeSize}
                onNodeClick={handleNodeClick}
                zoomLevel={zoomLevel}
                showLabels={showLabels}
                className="h-full w-full"
                hideLabelBackground={true}
                fontSize={isMobile ? 8 : 9}
                labelWidth={isMobile ? 60 : 70}
              />
            ) : (
              <NetworkVisualization
                key={`network-visualization-${layersVersion}`}
                nodes={filteredNodes}
                connections={filteredConnections}
                layers={currentProject?.settings?.layers}
                nodeSize={currentProject?.settings?.nodeSize}
                onNodeClick={handleNodeClick}
                zoomLevel={zoomLevel}
                showLabels={showLabels}
                className="h-full w-full"
                hideLabelBackground={isMobile}
                fontSize={isMobile ? 8 : 9}
                labelWidth={isMobile ? 60 : 70}
              />
            )}
          </div>

          {/* Footer Stats */}
          <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm border-t border-slate-200 dark:border-slate-700 p-4 flex-shrink-0 transition-colors duration-300">
            <div className="flex flex-col space-y-3">
              {/* Stats Row */}
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between text-sm text-slate-600 dark:text-slate-400 space-y-2 lg:space-y-0">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span>Project: <strong className="break-words">{currentProject.name}</strong></span>
                  <span>•</span>
                  <span>Showing {filteredNodes.length} of {networkState?.nodes.length} nodes</span>
                  <span>•</span>
                  <span>{filteredConnections.length} connections</span>
                  <span>•</span>
                  <span>{filteredNodes.filter(n => n.activated).length} active</span>
                </div>
                
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span>Total Activations: {networkState?.metrics.totalActivations}</span>
                  <span>•</span>
                  <span>
                    Connection Utilization: {Math.round((filteredConnections.filter(c => c.activated).length / filteredConnections.length || 0) * 100)}%
                  </span>
                </div>
              </div>
              
              {/* Prompt Area - HIDDEN - Moved to top controls */}
              {false && showLLMPrompt && !false && (
                <div className="hidden md:block border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800/50 overflow-hidden">
                  <div className="flex items-center justify-between bg-slate-100 dark:bg-slate-800 px-4 py-2">
                    <div className="flex items-center">
                      <MessageSquare className="w-4 h-4 text-blue-500 dark:text-blue-400 mr-2" />
                      <span className="font-medium text-slate-700 dark:text-slate-300">Generated Prompt</span>
                    </div>
                    <div className="flex items-center flex-wrap gap-2 sm:gap-3 md:gap-4 justify-start overflow-hidden">

                      <button 
                        onClick={handleCopyPrompt}
                        className="flex items-center space-x-1 px-2 py-1 text-xs rounded-md bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
                        title="Copy prompt to clipboard"
                      >
                        <span className="text-sm">{promptCopied ? '🎉' : '📋'}</span>
                      </button>
                      
                      {/* Bulb/NoBulb Mode Toggle - Responsive */}
                      <div className="flex bg-slate-100 dark:bg-slate-800 rounded-md p-0.5 min-w-0 flex-shrink-0">
                        <button
                          onClick={() => setUseBulbMode(true)}
                          className={`flex items-center gap-1 sm:gap-2 px-1.5 sm:px-2 py-1 text-xs rounded transition-colors min-w-0 flex-shrink-0 ${
                            useBulbMode 
                              ? 'bg-slate-800 text-white shadow-sm' 
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                          }`}
                          title="Enhanced mode with all TypingBulb refinements and node-linked improvements"
                        >
                          <span className="text-sm">🧂</span>
                        </button>
                        <button
                          onClick={() => setUseBulbMode(false)}
                          className={`flex items-center gap-1 sm:gap-2 px-1.5 sm:px-2 py-1 text-xs rounded transition-colors min-w-0 flex-shrink-0 ${
                            !useBulbMode 
                              ? 'bg-slate-600 text-white shadow-sm' 
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                          }`}
                          title="Raw mode - send original query without any enhancements"
                        >
                          <span className="text-sm">🥛</span>
                        </button>
                      </div>
                      
                      {/* AI Enhancements Panel Toggle - Responsive */}
                      {useBulbMode && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setShowAIPanel(false); // Explicitly close AI Response panel
                            setShowAIEnhancementsPanel(!showAIEnhancementsPanel);
                          }}
                          className={`flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-1.5 sm:py-2 rounded-md text-xs sm:text-sm transition-colors min-w-0 flex-shrink-0 ${
                            showAIEnhancementsPanel
                              ? 'bg-slate-800 text-white'
                              : 'bg-slate-600 hover:bg-slate-700 text-white'
                          }`}
                        >
                          <span className="text-sm">🌶️</span>
                        </button>
                      )}
                      
                      {/* Response Structure Panel Toggle - Responsive */}
                      {useBulbMode && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setShowAIPanel(false); // Explicitly close AI Response panel
                            setShowResponseStructurePanel(!showResponseStructurePanel);
                          }}
                          className={`flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-1.5 sm:py-2 rounded-md text-xs sm:text-sm transition-colors min-w-0 flex-shrink-0 ${
                            showResponseStructurePanel
                              ? 'bg-slate-800 text-white'
                              : 'bg-slate-600 hover:bg-slate-700 text-white'
                          }`}
                        >
                          <span className="text-sm">🥒</span>
                        </button>
                      )}
                      
                      {/* Charms Button (Magic) - Responsive */}
                      {useBulbMode && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setShowAIPanel(false); // Explicitly close AI Response panel
                            setShowEnhancedPromptPanel(!showEnhancedPromptPanel);
                          }}
                          className={`flex items-center gap-1 sm:gap-2 px-2 sm:px-3 py-1.5 sm:py-2 rounded-md text-xs sm:text-sm transition-colors min-w-0 flex-shrink-0 ${
                            showEnhancedPromptPanel
                              ? 'bg-slate-800 text-white'
                              : 'bg-slate-600 hover:bg-slate-700 text-white'
                          }`}
                        >
                          <span className="text-sm">🪄</span>
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="p-3 max-h-32 overflow-y-auto">
                    <pre className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{generatedPrompt}</pre>
                  </div>
                  
                  {/* Enhanced Prompt Details - Hidden duplicate, use Interactive Controls panel instead */}
                  {false && useBulbMode && (
                    <div className={`border-t border-slate-200 dark:border-slate-700 ${
                      useBulbMode 
                        ? 'bg-yellow-50 dark:bg-yellow-900/20' 
                        : 'bg-slate-50 dark:bg-slate-900/20'
                    }`}>
                      <div className="p-3">
                        <div className="flex items-center justify-between mb-2 cursor-pointer" onClick={() => setShowEnhancedPromptPanel(!showEnhancedPromptPanel)}>
                          <div className="flex items-center gap-2">
                            <span className={`text-sm font-medium ${
                              useBulbMode 
                                ? 'text-yellow-800 dark:text-yellow-200' 
                                : 'text-slate-800 dark:text-slate-200'
                            }`}>
                              ✨ Magic Panel - Enhanced Prompt
                            </span>
                            <span className={`text-xs px-2 py-1 rounded ${
                              useBulbMode 
                                ? 'bg-yellow-200 dark:bg-yellow-800 text-yellow-800 dark:text-yellow-200' 
                                : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                            }`}>
                              {useBulbMode ? 'Salt Mode' : 'NoSalt Mode'}
                            </span>
                          </div>
                          <button className={`${
                            useBulbMode 
                              ? 'text-yellow-700 dark:text-yellow-300 hover:text-yellow-600 dark:hover:text-yellow-200' 
                              : 'text-slate-700 dark:text-slate-300 hover:text-slate-600 dark:hover:text-slate-200'
                          } transition-colors`}>
                            {showEnhancedPromptPanel ? (
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                              </svg>
                            ) : (
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                              </svg>
                            )}
                          </button>
                        </div>
                        {showEnhancedPromptPanel && (
                          <EnhancedPromptDisplay 
                            keyword={keyword}
                            networkState={networkState}
                            generatedPrompt={generatedPrompt}
                          />
                        )}

                      </div>
                    </div>
                  )}
                  
                  {/* AI Enhancements Panel - Hidden duplicate, use Interactive Controls panel instead */}
                  {false && useBulbMode && showAIEnhancementsPanel && (
                    <div className="border-t border-slate-200 dark:border-slate-700 bg-orange-50 dark:bg-orange-900/20">
                      <div className="p-3">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-slate-700 dark:text-slate-300">🔥 AI Enhancements</span>
                          </div>
                          <button 
                            onClick={() => setShowAIEnhancementsPanel(false)}
                            className="text-orange-700 dark:text-orange-300 hover:text-orange-600 dark:hover:text-orange-200 transition-colors"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          </button>
                        </div>
                        <div className="space-y-2">
                          <div className="text-xs text-orange-700 dark:text-orange-300">
                            <strong>Active Enhancements:</strong>
                          </div>
                          <ul className="text-xs text-orange-600 dark:text-orange-400 space-y-1 ml-4">
                            <li>• Node-specific instructions</li>
                            <li>• Context-aware prompting</li>
                            <li>• Enhanced keyword integration</li>
                            <li>• Network topology awareness</li>
                          </ul>
                        </div>
                      </div>
                    </div>
                  )}
                  {/* Response Structure Panel - Hidden duplicate, use Interactive Controls panel instead */}
                  {false && useBulbMode && showResponseStructurePanel && (
                    <div className="border-t border-slate-200 dark:border-slate-700 bg-blue-50 dark:bg-blue-900/20">
                      <div className="p-3">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium text-blue-800 dark:text-blue-200">📋 Response Structure</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => setIsEditingStructure(!isEditingStructure)}
                              className="text-xs px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white rounded transition-colors"
                            >
                              {isEditingStructure ? 'Done' : 'Edit'}
                            </button>
                            <button 
                              onClick={() => setShowResponseStructurePanel(false)}
                              className="text-blue-700 dark:text-blue-300 hover:text-blue-600 dark:hover:text-blue-200 transition-colors"
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                              </svg>
                            </button>
                          </div>
                        </div>
                        <div className="space-y-2">
                          {isEditingStructure ? (
                            <div className="space-y-2">
                              {responseStructureItems.map((item, index) => (
                                <div key={index} className="flex items-center gap-2">
                                  <input
                                    type="text"
                                    value={item}
                                    onChange={(e) => updateStructureItem(index, e.target.value)}
                                    className="flex-1 px-2 py-1 text-xs bg-white dark:bg-slate-700 border border-blue-200 dark:border-blue-600 rounded text-slate-900 dark:text-slate-200 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                                  />
                                  <button
                                    onClick={() => removeStructureItem(index)}
                                    className="flex items-center justify-center w-6 h-6 bg-red-600 hover:bg-red-700 text-white rounded transition-colors"
                                    title="Delete this item"
                                  >
                                    <X className="w-3 h-3" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <div className="space-y-2">
                              {responseStructureItems.map((item, index) => (
                                <div key={index} className="flex items-center gap-2 text-xs">
                                  <span className="text-blue-700 dark:text-blue-300">•</span>
                                  <span className="text-blue-600 dark:text-blue-400">{item}</span>
                                </div>
                              ))}
                            </div>
                          )}
                          {isEditingStructure && (
                            <div className="mt-2 space-y-2">
                              <input
                                type="text"
                                value={newStructureItem}
                                onChange={(e) => setNewStructureItem(e.target.value)}
                                placeholder="Add new structure item..."
                                className="w-full px-2 py-1 text-xs border border-blue-200 dark:border-blue-700 rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
                                onKeyPress={(e) => {
                                  if (e.key === 'Enter' && newStructureItem.trim()) {
                                    setResponseStructureItems([...responseStructureItems, newStructureItem.trim()]);
                                    setNewStructureItem('');
                                  }
                                }}
                              />
                              <div className="flex gap-2">
                                <button
                                  onClick={() => {
                                    if (newStructureItem.trim()) {
                                      setResponseStructureItems([...responseStructureItems, newStructureItem.trim()]);
                                      setNewStructureItem('');
                                    }
                                  }}
                                  className="px-2 py-1 text-xs bg-blue-600 text-white rounded hover:bg-blue-700"
                                >
                                  Add
                                </button>
                                <button
                                  onClick={() => setIsEditingStructure(false)}
                                  className="px-2 py-1 text-xs bg-slate-600 text-white rounded hover:bg-slate-700"
                                >
                                  Done
                                </button>
                              </div>
                            </div>
                          )}
                          {!isEditingStructure && (
                            <button
                              onClick={() => setIsEditingStructure(true)}
                              className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-500 dark:hover:text-blue-300"
                            >
                              ✏️ Edit Structure
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
        
        {/* AI Response Panel - Responsive Overlay */}
        {showAIPanel && !false && (
          <>
            {/* Mobile Backdrop Overlay */}
            <div 
              className="md:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-[59]"
              onClick={() => setShowAIPanel(false)}
            />
            
            {/* AI Panel */}
          <div 
            ref={aiPanelRef}
            className={`
              fixed md:static inset-y-0 right-0 z-[60] md:z-auto
              w-full sm:w-96 md:w-auto
              border-l border-slate-200 dark:border-slate-700 
              bg-white/98 dark:bg-slate-900/98 backdrop-blur-md 
              flex-shrink-0 transition-all duration-300 overflow-hidden
              ${isResizing ? 'select-none' : ''}
              h-screen md:h-full flex flex-col
              shadow-2xl md:shadow-none
            `}
            style={{ 
              width: window.innerWidth >= 768 ? `${Math.min(Math.max(aiPanelWidth, 320), Math.min(800, window.innerWidth * 0.4))}px` : '100%',
              minWidth: window.innerWidth >= 768 ? '320px' : '100%',
              maxWidth: window.innerWidth >= 768 ? `${Math.min(800, window.innerWidth * 0.4)}px` : '100%'
            }}
          >
            {/* Resize Handle - Desktop Only */}
            <div 
              className={`hidden md:block absolute left-0 top-0 bottom-0 w-1 cursor-col-resize transition-colors z-10 ${
                isResizing 
                  ? 'bg-blue-500 dark:bg-blue-400' 
                  : 'bg-slate-300 dark:bg-slate-600 hover:bg-blue-500 dark:hover:bg-blue-400'
              }`}
              onMouseDown={(e) => {
                // Only allow resizing on desktop
                if (window.innerWidth < 768) return;
                
                setIsResizing(true);
                const startX = e.clientX;
                const startWidth = aiPanelWidth;
                const maxWidth = Math.min(800, window.innerWidth * 0.4);
                
                const handleMouseMove = (e: MouseEvent) => {
                  const deltaX = startX - e.clientX;
                  const newWidth = Math.max(320, Math.min(maxWidth, startWidth + deltaX));
                  setAiPanelWidth(newWidth);
                };
                
                const handleMouseUp = () => {
                  setIsResizing(false);
                  document.removeEventListener('mousemove', handleMouseMove);
                  document.removeEventListener('mouseup', handleMouseUp);
                };
                
                document.addEventListener('mousemove', handleMouseMove);
                document.addEventListener('mouseup', handleMouseUp);
              }}
            />
            
            {/* Resize Indicator - Desktop Only */}
            <div className="hidden md:block absolute left-1 top-1/2 transform -translate-y-1/2 text-slate-400 dark:text-slate-500 text-xs pointer-events-none">
              ⋮⋮
            </div>
            <div className="flex flex-col h-full">
              {/* AI Panel Header */}
              <div className="bg-slate-50/90 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-700 p-3 flex items-center justify-between sticky top-0 z-10 backdrop-blur-sm">
                <div className="flex items-center">
                  <BrainCircuit className="w-5 h-5 text-blue-500 mr-2" />
                  <h3 className="font-medium text-slate-800 dark:text-slate-200">Qi Response</h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400 hidden md:inline ml-2">({Math.round(aiPanelWidth)}px)</span>
                </div>
                <div className="flex items-center space-x-2">
                  {/* Reset API Key Button */}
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
                  {/* Mobile: Prominent close button */}
                  <button
                    onClick={() => setShowAIPanel(false)}
                    className="md:hidden p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors bg-slate-200 dark:bg-slate-700 rounded-lg"
                  >
                    <X className="w-5 h-5" />
                  </button>
                  {/* Desktop: Compact close button */}
                  <button
                    onClick={() => setShowAIPanel(false)}
                    className="hidden md:block p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                
                {/* Keyword Input in AI Panel */}
                <div className="mt-3 flex items-center space-x-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={keyword}
                      onChange={(e) => {
                        setKeyword(e.target.value);
                        // Set typing state for visual feedback
                        setIsTyping(true);
                        setTimeout(() => setIsTyping(false), 1500);
                      }}
                      onKeyPress={async (e) => {
                        if (e.key === 'Enter' && keyword.trim() && !isProcessing) {
                          // Activate keyword only (no AI response auto-trigger)
                          await handleKeywordActivation(keyword.trim());
                        }
                      }}
                      placeholder="Enter new keywords..."
                      className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-slate-900 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    />
                    {(isProcessing || isTyping) && keyword.trim() && (
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                        <div className="w-4 h-4 border-2 border-blue-500 dark:border-blue-400 border-t-transparent rounded-full animate-spin" />
                      </div>
                    )}
                  </div>
                  <button
                    onClick={async () => {
                      if (keyword.trim() && !isProcessing) {
                        // First activate the keyword
                        await handleKeywordActivation(keyword.trim());
                        
                        // Then trigger new AI response
                        if (sendToLLM) {
                          setTimeout(() => {
                            sendToLLM();
                          }, 300);
                        }
                      }
                    }}
                    disabled={!keyword.trim() || isProcessing}
                    className="px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 transition-colors"
                    title="Activate keyword and generate new response"
                  >
                    <Zap className="w-4 h-4" />
                  </button>
                </div>
              </div>
              
              {/* Missing API Key Message */}
              {!currentApiKey && (
                <div className="border-b border-slate-200 dark:border-slate-700">
                  <MissingAPIKeyMessage 
                    providerName={aiProviders[selectedAIProvider].name}
                    className="py-6"
                  />
                </div>
              )}
              
              {/* Cost Display */}
              {currentCost && (
                <div className="p-3 md:p-4 border-b border-slate-200 dark:border-slate-700">
                  <LLMCostDisplay 
                    costInfo={currentCost}
                    sessionTotal={costTracker.getSessionTotal()}
                  />
                </div>
              )}
              
              {/* AI Enhancements Panel Toggle - Regular View */}
              {useBulbMode && !showAIEnhancementsPanel && !showAIPanel && (
                <div className="border-b border-slate-200 dark:border-slate-700">
                  <button
                    onClick={() => setShowAIEnhancementsPanel(true)}
                    className="w-full text-left px-3 py-2 text-xs text-orange-600 dark:text-orange-300 hover:text-orange-500 dark:hover:text-orange-200 bg-orange-50 dark:bg-orange-900/10 hover:bg-orange-100 dark:hover:bg-orange-900/20 transition-colors"
                  >
                    🔥 Show AI Enhancements
                  </button>
                </div>
              )}
              
              {/* AI Enhancements Panel - Regular View - Only show when expanded */}
              {useBulbMode && showAIEnhancementsPanel && (
                <div className="border-b border-slate-200 dark:border-slate-700">
                  <div className="bg-gradient-to-r from-orange-500/10 to-red-500/10 dark:from-orange-400/10 dark:to-red-400/10">
                    <div className="flex items-center justify-between p-3 cursor-pointer" onClick={() => setShowAIEnhancementsPanel(!showAIEnhancementsPanel)}>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">🔥 AI Enhancements Added</span>
                      </div>
                      <button className="text-slate-400 hover:text-slate-200 transition-colors">
                        {showAIEnhancementsPanel ? (
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                          </svg>
                        ) : (
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        )}
                      </button>
                    </div>
                    {showAIEnhancementsPanel && (
                      <div className="px-3 pb-3 space-y-2 text-xs text-slate-300">
                        {aiEnhancements.map((enhancement) => (
                          <div key={enhancement.id} className="flex items-center gap-2 group">
                            <button
                              onClick={() => toggleAIEnhancement(enhancement.id)}
                              className={`flex-shrink-0 w-4 h-4 rounded border-2 flex items-center justify-center transition-all ${
                                enhancement.enabled
                                  ? 'bg-green-500 border-green-500 text-white'
                                  : 'border-slate-400 hover:border-green-400'
                              }`}
                            >
                              {enhancement.enabled && (
                                <svg className="w-2 h-2" fill="currentColor" viewBox="0 0 20 20">
                                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                                </svg>
                              )}
                            </button>
                            <span className={`flex-1 transition-colors ${
                              enhancement.enabled
                                ? 'text-slate-300'
                                : 'text-slate-500 line-through'
                            }`}>
                              {enhancement.name}
                            </span>
                            {enhancement.id.startsWith('custom-') && (
                              <button
                                onClick={() => removeEnhancement(enhancement.id)}
                                className="opacity-0 group-hover:opacity-100 p-1 text-red-400 hover:text-red-300 transition-all"
                                title="Remove custom enhancement"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            )}
                          </div>
                        ))}
                        
                        <div className="flex items-center gap-2 mt-3">
                          <input
                            type="text"
                            value={newEnhancementName}
                            onChange={(e) => setNewEnhancementName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                addCustomEnhancement(newEnhancementName);
                                setNewEnhancementName('');
                              }
                            }}
                            placeholder="Add custom enhancement..."
                            className="flex-1 px-2 py-1 text-xs bg-slate-700 border border-slate-600 rounded text-slate-200 placeholder-slate-400 focus:ring-1 focus:ring-green-500 focus:border-green-500"
                          />
                          <button
                            onClick={() => {
                              addCustomEnhancement(newEnhancementName);
                              setNewEnhancementName('');
                            }}
                            className="px-2 py-1 text-xs bg-green-600 hover:bg-green-700 text-white rounded transition-colors"
                          >
                            Add
                          </button>
                        </div>
                        <div className="mt-3 pt-2 border-t border-slate-600 text-xs text-slate-400">
                          <span className="font-medium">{aiEnhancements.filter(e => e.enabled).length} of {aiEnhancements.length} enhancements active</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
              
              {/* Editable Response Structure Panel - Regular View - Only show when expanded */}
              {useBulbMode && showResponseStructurePanel && (
                <div className="border-b border-slate-200 dark:border-slate-700">
                  <div className="bg-slate-800/50">
                    <div className="flex items-center justify-between p-3">
                      <div className="flex items-center gap-2 cursor-pointer" onClick={() => setShowResponseStructurePanel(!showResponseStructurePanel)}>
                        <span className="text-sm font-medium text-slate-300">Response Structure Requirements</span>
                        <button className="text-slate-400 hover:text-slate-200 transition-colors">
                          {showResponseStructurePanel ? (
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                            </svg>
                          ) : (
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                            </svg>
                          )}
                        </button>
                      </div>
                      {showResponseStructurePanel && (
                        <button
                          onClick={() => setIsEditingStructure(!isEditingStructure)}
                          className="text-xs px-2 py-1 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded transition-colors"
                        >
                          {isEditingStructure ? 'Done' : 'Edit'}
                        </button>
                      )}
                    </div>
                    {showResponseStructurePanel && (
                      <div className="px-3 pb-3">
                        {isEditingStructure ? (
                          <div className="space-y-2">
                            {responseStructureItems.map((item, index) => (
                              <div key={index} className="flex items-center gap-2">
                                <input
                                  type="text"
                                  value={item}
                                  onChange={(e) => updateStructureItem(index, e.target.value)}
                                  className="flex-1 px-2 py-1 text-xs bg-slate-700 border border-slate-600 rounded text-slate-200 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                                />
                                <button
                                  onClick={() => removeStructureItem(index)}
                                  className="flex items-center justify-center w-6 h-6 bg-red-600 hover:bg-red-700 text-white rounded transition-colors"
                                  title="Delete this item"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                            
                            <div className="flex items-center gap-2 mt-3">
                              <input
                                type="text"
                                value={newStructureItem}
                                onChange={(e) => setNewStructureItem(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    addStructureItem();
                                  }
                                }}
                                placeholder="Add new requirement..."
                                className="flex-1 px-2 py-1 text-xs bg-slate-700 border border-slate-600 rounded text-slate-200 placeholder-slate-400 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                              />
                              <button
                                onClick={addStructureItem}
                                className="px-2 py-1 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded transition-colors"
                              >
                                Add
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="space-y-1 text-xs text-slate-300">
                            {responseStructureItems.map((item, index) => (
                              <div key={index} className="flex items-start gap-2">
                                <span className="text-slate-400 mt-0.5">•</span>
                                <span>{item}</span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
              
              {/* Content */}
              <div className="flex-grow p-3 md:p-4 overflow-y-auto">
                {isLoadingAIResponse ? (
                  <div className="flex flex-col items-center justify-center h-full space-y-3 text-slate-500 dark:text-slate-400">
                    <div className="animate-spin">
                      <Loader2 className="w-6 h-6 md:w-8 md:h-8" />
                    </div>
                    <p className="text-sm md:text-base">Generating response...</p>
                  </div>
                ) : aiResponse ? (
                  <div className="prose prose-sm dark:prose-invert max-w-none">
                    {aiResponse.split('\n').map((paragraph, i) => {
                      // Enhanced formatting for structured content
                      const trimmedParagraph = paragraph.trim();
                      
                      // Check if it's a numbered takeaway
                      if (/^\d+\./.test(trimmedParagraph)) {
                        return (
                          <div key={i} className="mb-3 p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg border-l-4 border-blue-500">
                            <p className="mb-0 font-medium text-blue-900 dark:text-blue-100">{trimmedParagraph}</p>
                          </div>
                        );
                      }
                      
                      // Check if it's a section header (starts with ##, ###, or is all caps)
                      if (trimmedParagraph.startsWith('##') || trimmedParagraph.startsWith('###') || 
                          (trimmedParagraph.length > 0 && trimmedParagraph === trimmedParagraph.toUpperCase() && trimmedParagraph.length < 50)) {
                        return (
                          <h3 key={i} className="text-2xl font-extrabold text-slate-900 dark:text-slate-100 mt-8 mb-4 pb-3 border-b-2 border-slate-400 dark:border-slate-500 tracking-tight">
                            {trimmedParagraph.replace(/^#+\s*/, '')}
                          </h3>
                        );
                      }
                      
                      // Check if it's a bullet point
                      if (trimmedParagraph.startsWith('•') || trimmedParagraph.startsWith('-') || trimmedParagraph.startsWith('*')) {
                        return (
                          <div key={i} className="mb-2 ml-4">
                            <p className="mb-0">{trimmedParagraph}</p>
                          </div>
                        );
                      }
                      
                      // Regular paragraph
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
                      <p>🧂 Use Salt mode for enhanced responses</p>
                      <p>📄 Use NoSalt mode for raw queries</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
          </>
        )}
      </div>
      
      {/* Mobile Keyword Input - Only shown on mobile and not in fullscreen mode AND when top input is not available */}
      {mode !== "interactive" && (
        <div className="md:hidden">
          <div className="fixed bottom-0 left-0 right-0 bg-slate-800 border-t border-slate-600 z-[100] p-3">
            {/* Node Activation Summary */}
            <div className="text-xs text-slate-500 dark:text-slate-400 mb-2">
              {networkState?.nodes?.filter(node => node.activated)?.length > 0 ? (
                `${networkState?.nodes.filter(node => node.activated).length}N`
              ) : '0N'}
            </div>
            
            <div className="flex items-center space-x-2">
              <div className="relative flex-1">
                <input
                  type="text"
                  value={keyword}
                  onChange={(e) => {
                    console.log('Mobile input change:', e.target.value);
                    setKeyword(e.target.value);
                    // Only set typing state if there's actual input
                    if (e.target.value.trim()) {
                      setIsTyping(true);
                      setTimeout(() => setIsTyping(false), 1500);
                    } else {
                      setIsTyping(false);
                    }
                  }}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && keyword.trim() && !isProcessing) {
                      // Show the AI panel when activating keyword
                      setShowAIPanel(true);
                      // Set processing state
                      setIsProcessing(true);
                      // Call activateByKeyword function
                      activateByKeyword(keyword).then(() => {
                        // Reset processing state after activation completes
                        setIsProcessing(false);
                        // Generate and send prompt to LLM automatically
                        console.log('Activation successful, generating prompt...');
                        // Use setTimeout to ensure the activation state is fully updated
                        setTimeout(() => {
                          sendToLLM();
                        }, 300);
                      }).catch(error => {
                        console.error('Error activating keyword:', error);
                        setIsProcessing(false);
                      });
                    }
                  }}
                  placeholder="Type company or topic..."
                  className="w-full px-4 py-3 bg-slate-700 border border-slate-600 text-white placeholder-slate-400 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all text-base"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck="false"
                  autoCapitalize="off"
                />
                {(isProcessing || isTyping) && keyword.trim() && (
                  <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                    <div className="w-4 h-4 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
                  </div>
                )}
              </div>
              
              <button
                onClick={() => {
                  if (!isProcessing && keyword?.trim()) {
                    console.log('Activating keyword:', keyword);
                    // Show the AI panel when activating keyword
                    setShowAIPanel(true);
                    // Set processing state
                    setIsProcessing(true);
                    // Call performUniversalActivation function
                    activateByKeyword(keyword).then(() => {
                      // Reset processing state after activation completes
                      setIsProcessing(false);
                      // Generate and send prompt to LLM automatically
                      console.log('Activation successful, generating prompt...');
                      // Use setTimeout to ensure the activation state is fully updated
                      setTimeout(() => {
                        sendToLLM();
                      }, 300);
                    }).catch(error => {
                      console.error('Error activating keyword:', error);
                      setIsProcessing(false);
                    });
                  }
                }}
                className={`px-3 py-2 rounded-lg text-sm font-medium flex items-center ${keyword?.trim() ? 'bg-slate-800 text-white' : 'bg-slate-600 text-slate-400'}`}
                disabled={isProcessing || !keyword?.trim()}
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="animate-spin mr-1 h-4 w-4" />
                    <span>Processing</span>
                  </>
                ) : (
                  <>
                    <span>Qi Go</span>
                  </>
                )}
              </button>
            </div>
            
            {/* Mode Toggle - Salt/NoSalt */}
            <div className="flex items-center mt-2 space-x-2">
              <div className="flex bg-slate-700 rounded-lg p-1">
                <button
                  onClick={() => setUseBulbMode(true)}
                  className={`flex items-center gap-1 px-2 py-1 rounded-md text-sm font-medium transition-all ${
                    useBulbMode
                      ? 'bg-orange-500 text-white shadow-md'
                      : 'text-slate-300 hover:text-white hover:bg-slate-600'
                  }`}
                  title="Salt Mode"
                >
                  <span>🧂</span>
                </button>
                <button
                  onClick={() => setUseBulbMode(false)}
                  className={`flex items-center gap-1 px-2 py-1 rounded-md text-sm font-medium transition-all ${
                    !useBulbMode
                      ? 'bg-slate-500 text-white shadow-md'
                      : 'text-slate-300 hover:text-white hover:bg-slate-600'
                  }`}
                  title="NoSalt Mode"
                >
                  <span>🚫</span>
                </button>
              </div>
            </div>
          </div>
          <div className="h-32"></div>
        </div>
      )}
    </div>
  );
};

export default NetworkView;
