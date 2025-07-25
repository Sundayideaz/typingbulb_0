import React, { useState, useEffect, useRef, useMemo, useCallback, memo } from 'react';
import { Node as NetworkNode } from '../../types';
import { useNetworkState } from '../../hooks/useNetworkState';
import { useProjectManager } from '../../hooks/useProjectManager';
import NetworkVisualization from '../../components/NetworkVisualization';
import NetworkMetrics from './NetworkView/NetworkMetrics';
import KeywordInput from './NetworkView/KeywordInput';
import { Menu, X, Search, ChevronLeft, ChevronRight, Filter, Eye, EyeOff, Download, MessageSquare, Copy, Check, Send, BrainCircuit, Loader2, Zap, Play, RotateCcw } from 'lucide-react';
import SettingsButton from '../Settings/SettingsButton';
import MissingAPIKeyMessage from '../Settings/MissingAPIKeyMessage';
import LLMCostDisplay from '../AI/LLMCostDisplay';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { generateLLMPrompt, getActivatedNodesSummary } from '../../utils/promptGenerator';
import { calculateLLMCost, LLMCostTracker, LLMCostInfo } from '../../utils/llmCostCalculator';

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

// Use React.memo to prevent re-renders when props haven't changed
const MemoizedKeywordInput = memo(KeywordInput);

const NetworkView: React.FC = () => {
  const { currentProject } = useProjectManager();
  const { networkState, activateByKeyword, runScenario, resetNetwork } = useNetworkState();
  const [searchTerm, setSearchTerm] = useState('');
  const [showInactive, setShowInactive] = useState(true);
  const [selectedLayer, setSelectedLayer] = useState<string | null>(null);
  const [mode, setMode] = useState<'analysis' | 'interactive'>('interactive');
  const [keyword, setKeyword] = useState('');
  const [selectedScenario, setSelectedScenario] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [isMobileControlsOpen, setIsMobileControlsOpen] = useState(false);
  const [isControlsPanelCollapsed, setIsControlsPanelCollapsed] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showLLMPrompt, setShowLLMPrompt] = useState(false);
  const [generatedPrompt, setGeneratedPrompt] = useState('');
  const [promptCopied, setPromptCopied] = useState(false);
  const [showEnhancedPrompt, setShowEnhancedPrompt] = useState(false);
  const [useBulbMode, setUseBulbMode] = useState(true); // Toggle for enhanced vs raw mode
  const [showAIPanel, setShowAIPanel] = useState(false);
  const [aiResponse, setAIResponse] = useState('');
  const [isLoadingAIResponse, setIsLoadingAIResponse] = useState(false);
  const [aiPanelWidth, setAiPanelWidth] = useState(480); // Default width in pixels
  const [isResizing, setIsResizing] = useState(false);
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
  
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);
  const [selectedAIProvider, setSelectedAIProvider] = useState<'openai' | 'claude' | 'perplexity' | 'gemini'>('openai');
  
  // Cost tracking
  const [currentCost, setCurrentCost] = useState<LLMCostInfo | null>(null);
  const [costTracker] = useState(() => new LLMCostTracker());
  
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
      const layerPositionsSignature = currentProject.settings.layers
        .map(layer => `${layer.id}:${layer.position}`)
        .sort()
        .join('|');
      
      console.log('Layer positions updated:', layerPositionsSignature);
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
        console.log('Project changed, resetting network view state for:', currentProject.name);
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



  const quickKeywords = useMemo(() => {
    if (!networkState || !networkState.nodes || networkState.nodes.length === 0) {
      return [];
    }
    
    const keywordCounts: { [key: string]: number } = {};
    
    networkState.nodes.forEach(node => {
      if (node.keywords && Array.isArray(node.keywords)) {
        node.keywords.forEach(keyword => {
          if (keyword && keyword.trim()) {
            keywordCounts[keyword.trim()] = (keywordCounts[keyword.trim()] || 0) + 1;
          }
        });
      }
    });
    
    // Sort by frequency and take top 6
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

  const handleKeywordActivation = useCallback(() => {
    if (keyword.trim()) {
      console.log('Manual keyword activation:', keyword);
      setIsProcessing(true);
      activateByKeyword(keyword.trim());
      
      if (processingTimeoutRef.current) {
        clearTimeout(processingTimeoutRef.current);
      }
      
      processingTimeoutRef.current = setTimeout(() => setIsProcessing(false), 1000);
    }
  }, [keyword, activateByKeyword, setIsProcessing]);

  // Auto-generate prompt whenever nodes are activated or keyword changes
  useEffect(() => {
    if (networkState) {
      const activatedNodes = networkState.nodes.filter(node => node.activated);
      
      // Always generate a prompt if there are activated nodes or a keyword
      if (activatedNodes.length > 0 || (keyword && keyword.trim() !== '')) {
        console.log('Generating prompt for:', keyword, 'with', activatedNodes.length, 'activated nodes');
        const prompt = generateLLMPrompt(keyword, networkState);
        console.log('Generated prompt:', prompt);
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
    console.log('Resetting network...');
    setIsProcessing(true);
    resetNetwork();
    setKeyword('');
    setSelectedScenario('');
    
    // Clear prompt and AI panel state
    setGeneratedPrompt('');
    setShowAIPanel(false);
    setAIResponse('');
    setPromptCopied(false);
    
    // Force a UI update by incrementing the layersVersion
    setLayersVersion(prev => prev + 1);
    
    // Clear processing state after a short delay
    if (processingTimeoutRef.current) {
      clearTimeout(processingTimeoutRef.current);
    }
    
    processingTimeoutRef.current = setTimeout(() => {
      setIsProcessing(false);
      console.log('Network reset complete');
    }, 1000);
  }, [resetNetwork, setLayersVersion]);

  const handleCopyPrompt = useCallback(() => {
    if (generatedPrompt) {
      navigator.clipboard.writeText(generatedPrompt);
      setPromptCopied(true);
      setTimeout(() => setPromptCopied(false), 2000);
    }
  }, [generatedPrompt]);
  
  // Function to send prompt to LLM and get response
  const sendToLLM = useCallback(async () => {
    if (!generatedPrompt) return;
    
    // If no API key is set for the selected provider, show the input field
    if (!currentApiKey) {
      setShowApiKeyInput(true);
      setAIResponse(`Please enter your ${aiProviders[selectedAIProvider].name} API key to continue.`);
      setShowAIPanel(true);
      return;
    }
    
    // Validate API key format for selected provider
    const expectedPrefix = aiProviders[selectedAIProvider].keyPrefix;
    if (!currentApiKey.startsWith(expectedPrefix)) {
      setShowApiKeyInput(true);
      setAIResponse(`Invalid API key format for ${aiProviders[selectedAIProvider].name}. Expected key to start with "${expectedPrefix}". Please check your API key.`);
      setShowAIPanel(true);
      return;
    }
    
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
        enhancedPrompt += '\n\n=== MANDATORY RESPONSE FORMAT - FOLLOW EXACTLY ===\n\nYou MUST structure your response in this EXACT format:\n\n## TOP 5 TAKEAWAYS\n[Numbered list 1-5, prioritizing future outlook insights]\n\n## FINANCIAL METRICS ANALYSIS\n[MANDATORY: Compare vs previous quarter (-1Q)]\n[MANDATORY: Compare vs same quarter previous year (-1Y)]\n\n## OPERATIONAL METRICS ANALYSIS\n[MANDATORY: Compare vs previous quarter (-1Q)]\n[MANDATORY: Compare vs same quarter previous year (-1Y)]\n\n## RECENT NEWS\n[Latest relevant news section]\n\n## ANALYST COMMENTS\n[Recent analyst commentary section]\n\n## Sources\n[ALL citations here - NEVER inline citations]\n\n=== END MANDATORY FORMAT ===\n\n⚠️ CRITICAL VALIDATION CHECKLIST - VERIFY BEFORE RESPONDING:\n✓ Exactly 5 numbered takeaways in TOP 5 TAKEAWAYS section\n✓ Financial metrics section includes both -1Q AND -1Y comparisons\n✓ Operational metrics section includes both -1Q AND -1Y comparisons\n✓ ALL citations are in Sources section ONLY (zero inline citations)\n✓ All section headers use ## markdown formatting\n\n🚨 FAILURE TO FOLLOW THIS FORMAT EXACTLY WILL RESULT IN AN UNUSABLE RESPONSE.\n\nREMINDER: You must follow the exact format above. Do not deviate from the structure. Include ALL mandatory sections.';
        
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
    } catch (error: unknown) {
      console.error('Error getting LLM response:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setAIResponse(`Sorry, there was an error processing your request: ${errorMessage}. Please try again.`);
    } finally {
      setIsLoadingAIResponse(false);
    }
  }, [generatedPrompt, currentApiKey, selectedAIProvider, aiProviders, setShowApiKeyInput, setAIResponse, setShowAIPanel, setIsLoadingAIResponse, useBulbMode, costTracker]);

  // Use a stable reference for the handleKeywordChange function to prevent re-renders
  const handleKeywordChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    
    // Update the keyword state immediately to reflect user input
    setKeyword(value);
    
    // Only update typing state if it's not already set
    if (!isTyping) {
      setIsTyping(true);
    }
    
    // Store references to the current values of functions and state
    // This prevents stale closures without requiring these in dependencies
    const currentActivateByKeyword = activateByKeyword;
    const currentResetNetwork = resetNetwork;
    
    // Clear any previous debounce
    if (debounceTimeoutRef.current) {
      clearTimeout(debounceTimeoutRef.current);
    }
    
    // Get the debounce delay from project settings or use default
    // Ensure we have a valid number by using a default of 500ms if the setting is missing or invalid
    const debounceDelay = 
      currentProject?.settings?.keywordDebounceDelay && 
      typeof currentProject.settings.keywordDebounceDelay === 'number' ? 
      currentProject.settings.keywordDebounceDelay : 500;
    
    // Set a new debounce with the delay from project settings
    debounceTimeoutRef.current = setTimeout(() => {
      // End typing state
      setIsTyping(false);
      
      if (value.trim()) {
        // Only set processing state if we're actually activating
        setIsProcessing(true);
        
        // Activate the keyword using the captured reference
        currentActivateByKeyword(value.trim());
        
        // Clear any existing processing timeout
        if (processingTimeoutRef.current) {
          clearTimeout(processingTimeoutRef.current);
        }
        
        // Set a timeout to clear processing state
        processingTimeoutRef.current = setTimeout(() => {
          setIsProcessing(false);
        }, Math.min(debounceDelay, 1000)); // Use debounce delay but cap at 1000ms for processing indicator
      } else {
        console.log('Clearing input, resetting network');
        currentResetNetwork();
        setIsProcessing(false);
      }
    }, debounceDelay); // Use the debounce delay from project settings
  }, [activateByKeyword, resetNetwork, isTyping, currentProject]); // Include all dependencies
  

  useEffect(() => {
    return () => {
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
      if (processingTimeoutRef.current) {
        clearTimeout(processingTimeoutRef.current);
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

  const handleQuickKeyword = (quickKeyword: string) => {
    setKeyword(quickKeyword);
    setIsProcessing(true);
    activateByKeyword(quickKeyword);
    
    if (processingTimeoutRef.current) {
      clearTimeout(processingTimeoutRef.current);
    }
    
    processingTimeoutRef.current = setTimeout(() => setIsProcessing(false), 1000);
  };

  const toggleControlsPanel = () => {
    setIsControlsPanelCollapsed(!isControlsPanelCollapsed);
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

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
      <div className="fixed inset-0 z-50 bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 flex">
        {/* Main Fullscreen Content */}
        <div className="flex-1 relative">
          {/* Fullscreen Header */}
          <div className="absolute top-4 left-4 right-4 z-10 flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <h2 className="text-xl font-bold text-white">
              {currentProject.name} - Interactive Network
            </h2>
            {mode === 'interactive' && (
              <div className="flex items-center space-x-2 text-sm text-slate-300">
                <span>{activeNodes.length} active nodes</span>
                {isProcessing && (
                  <div className="flex items-center space-x-1">
                    <div className="w-3 h-3 border-2 border-blue-400 border-t-transparent rounded-full animate-spin" />
                    <span className="text-blue-400">Processing</span>
                  </div>
                )}
              </div>
            )}
          </div>
          
          <div className="flex items-center space-x-2">
            <button
              onClick={handleReset}
              className="flex items-center space-x-2 px-3 py-2 bg-slate-700/80 hover:bg-slate-600/80 text-white rounded-lg transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset</span>
            </button>
            <button
              onClick={toggleFullscreen}
              className="flex items-center space-x-2 px-3 py-2 bg-slate-700/80 hover:bg-slate-600/80 text-white rounded-lg transition-colors"
            >
              <X className="w-4 h-4" />
              <span>Exit Fullscreen</span>
            </button>
          </div>
        </div>

        {/* Fullscreen Keyword Input */}
        {(mode === 'interactive') && (
          <div className="absolute top-20 left-4 right-4 z-10">
            <div className="max-w-md mx-auto">
              <div className="flex flex-col gap-2">
                <MemoizedKeywordInput 
                  keyword={keyword}
                  isProcessing={isProcessing}
                  isTyping={isTyping}
                  onKeywordChange={handleKeywordChange}
                  onKeywordActivation={handleKeywordActivation}
                />
                

              </div>
            </div>
          </div>
        )}

        {/* Quick Keywords - Vertical Layout on Left Side */}
        {(mode === 'interactive') && quickKeywords.length > 0 && (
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
            className="h-full w-full"
          />
        </div>
        
        {/* Fullscreen Prompt Controls - Bottom */}
        {showLLMPrompt && (
          <div className="absolute bottom-0 left-0 right-0 bg-slate-800/95 backdrop-blur-sm border-t border-slate-700 p-4 z-20">
            <div className="max-w-6xl mx-auto">
              {/* Prompt Summary */}
              <div className="mb-3 text-slate-300 text-sm">
                <p>{getActivatedNodesSummary(networkState)}</p>
              </div>
              
              {/* Prompt Controls Row */}
              <div className="flex items-center gap-4">
                {/* Bulb/NoBulb Mode Toggle */}
                <div className="flex bg-slate-700 rounded-lg p-1">
                  <button
                    onClick={() => setUseBulbMode(true)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-all ${
                      useBulbMode
                        ? 'bg-orange-500 text-white shadow-md'
                        : 'text-slate-300 hover:text-white hover:bg-slate-600'
                    }`}
                  >
                    🔥 Bulb
                  </button>
                  <button
                    onClick={() => setUseBulbMode(false)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm font-medium transition-all ${
                      !useBulbMode
                        ? 'bg-slate-500 text-white shadow-md'
                        : 'text-slate-300 hover:text-white hover:bg-slate-600'
                    }`}
                  >
                    📄 NoBulb
                  </button>
                </div>
                
                {/* Enhanced Prompt Toggle */}
                <button
                  onClick={() => setShowEnhancedPrompt(!showEnhancedPrompt)}
                  className="flex items-center gap-2 px-3 py-2 bg-slate-700 hover:bg-slate-600 text-slate-300 hover:text-white rounded-md text-sm transition-colors"
                >
                  <Eye className="w-4 h-4" />
                  <span>{showEnhancedPrompt ? 'Hide' : ''} Magic</span>
                </button>
                
                {/* Copy Prompt Button */}
                <button
                  onClick={handleCopyPrompt}
                  className={`flex items-center gap-2 px-3 py-2 rounded-md text-sm transition-colors ${
                    promptCopied
                      ? 'bg-green-600 text-white'
                      : 'bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
                >
                  {promptCopied ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Copied!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy Prompt</span>
                    </>
                  )}
                </button>
                
                {/* Send to AI Button */}
                <button
                  onClick={() => {
                    setShowAIPanel(true);
                    sendToLLM();
                  }}
                  disabled={!generatedPrompt || isLoadingAIResponse}
                  className={`flex items-center gap-2 px-4 py-2 rounded-md text-white font-medium transition-all ${
                    useBulbMode
                      ? 'bg-orange-500 hover:bg-orange-600 disabled:bg-orange-300'
                      : 'bg-slate-600 hover:bg-slate-700 disabled:bg-slate-400'
                  } disabled:cursor-not-allowed`}
                >
                  {isLoadingAIResponse ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Sending...</span>
                    </>
                  ) : (
                    <>
                      {useBulbMode ? '🔥' : '📄'}
                      <span>Send to AI</span>
                      <Send className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>
              
              {/* Enhanced Prompt Details */}
              {showEnhancedPrompt && (
                <div className="mt-4 p-3 bg-slate-900/50 rounded-lg border border-slate-600">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-sm font-medium text-slate-300">Enhancement Status:</span>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      useBulbMode
                        ? 'bg-orange-500/20 text-orange-300 border border-orange-500/30'
                        : 'bg-slate-500/20 text-slate-300 border border-slate-500/30'
                    }`}>
                      {useBulbMode ? 'Bulb Mode' : 'NoBulb Mode'}
                    </span>
                  </div>
                  {useBulbMode ? (
                    <div className="text-xs text-yellow-300 space-y-2">
                      <div className="bg-slate-800 rounded p-2 border border-purple-500/30">
                        <div className="font-medium mb-1">📋 Response Structure:</div>
                        <div className="ml-2 space-y-1">
                          <div>• Top 5 takeaways first - prioritize future outlook insights</div>
                          <div>• Logical section headers</div>
                          <div>• Clear, organized formatting</div>
                          <div>• Historical context for metrics</div>
                          <div>• ALWAYS compare financial metrics vs previous quarter (-1Q)</div>
                          <div>• ALWAYS compare financial metrics for same quarter from previous year (-1Y)</div>
                          <div>• ALWAYS compare operational metrics vs previous quarter (-1Q)</div>
                          <div>• ALWAYS compare operational metrics for same quarter from previous year (-1Y)</div>
                          <div>• Section showing most recent news</div>
                          <div>• Section showing most recent analyst comments</div>
                          <div>• Citations STRICTLY AND ALWAYS at the end under "Sources" section - never inline</div>
                        </div>
                      </div>
                      <div className="bg-slate-800 rounded p-2 border border-yellow-500/30">
                        <div className="font-medium mb-1">🌐 Web Search:</div>
                        <div className="ml-2">Real-time information with citations (when relevant)</div>
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-300 space-y-2">
                      <div className="bg-slate-800 rounded p-2 border border-slate-500/30">
                        <div className="font-medium mb-1">📄 Raw Mode Active:</div>
                        <div className="ml-2 space-y-1">
                          <div>• No TypingBulb enhancements applied</div>
                          <div>• Original query sent as-is to AI</div>
                          <div>• No structured formatting instructions</div>
                          <div>• No node-linked refinements</div>
                          <div>• Pure, unmodified prompt</div>
                        </div>
                      </div>
                      <div className="bg-slate-800 rounded p-2 border border-slate-500/30">
                        <div className="font-medium mb-1">💡 Tip:</div>
                        <div className="ml-2">Switch to Bulb mode to enable all TypingBulb enhancements and get structured, comprehensive responses.</div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
        
        </div>
        
        {/* Mobile Backdrop Overlay for Fullscreen */}
        {showAIPanel && (
          <div 
            className="md:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-30"
            onClick={() => setShowAIPanel(false)}
          />
        )}
        
        {/* AI Response Panel - Fullscreen */}
        {showAIPanel && (
          <div 
            ref={aiPanelRef}
            className={`
              fixed md:relative inset-y-0 right-0 z-40 md:z-auto
              w-full sm:w-96 md:w-auto
              border-l border-slate-200 dark:border-slate-700 
              bg-white/98 dark:bg-slate-900/98 backdrop-blur-md 
              flex-shrink-0 transition-all duration-300 overflow-hidden
              ${isResizing ? 'select-none' : ''}
              max-h-screen md:max-h-none flex flex-col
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
                  <h3 className="font-medium text-slate-800 dark:text-slate-200">AI Response</h3>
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
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col">
      {/* Mobile Controls Toggle */}
      {mode === 'interactive' && (
        <button
          onClick={() => setIsMobileControlsOpen(true)}
          className="md:hidden fixed top-20 right-4 z-50 p-2 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg"
          aria-label="Open controls"
        >
          <Menu className="w-5 h-5 text-slate-600 dark:text-slate-300" />
        </button>
      )}

      {/* Mobile Controls Overlay */}
      {isMobileControlsOpen && (
        <div className="md:hidden fixed inset-0 bg-black bg-opacity-50 z-40" onClick={() => setIsMobileControlsOpen(false)} />
      )}

      <div className="h-full flex">
        {/* Left Panel - Controls (only in interactive mode) */}
        {mode === 'interactive' && (
          <>
            {/* Collapsed Panel */}
            {isControlsPanelCollapsed && (
              <div className="hidden md:flex flex-col items-center w-12 bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm border-r border-slate-200 dark:border-slate-700 py-4">
                <button
                  onClick={toggleControlsPanel}
                  className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 active:bg-slate-200 dark:active:bg-slate-700 rounded-lg transition-colors mb-4"
                  title="Expand controls panel"
                  aria-label="Expand controls panel"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
                
                <div className="flex flex-col items-center space-y-4">
                  <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg">
                    <Zap className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  
                  <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                    <Play className="w-5 h-5 text-green-600 dark:text-green-400" />
                  </div>
                  
                  <div className="p-2 bg-slate-100 dark:bg-slate-800 rounded-lg">
                    <RotateCcw className="w-5 h-5 text-slate-600 dark:text-slate-400" />
                  </div>
                </div>
              </div>
            )}
            
            {/* Expanded Panel */}
            <div className={`
              fixed md:relative inset-y-0 left-0 z-50 md:z-auto
              ${isControlsPanelCollapsed ? 'w-16' : 'w-80 md:w-80 lg:w-96 xl:w-80'}
              bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm border-r border-slate-200 dark:border-slate-700
              transform transition-transform duration-300 ease-in-out
              ${isMobileControlsOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
              ${isControlsPanelCollapsed ? 'hidden md:hidden' : 'block'}
              overflow-y-auto flex-shrink-0
            `}>
              <div className={`${isControlsPanelCollapsed ? 'p-2' : 'p-4 md:p-6'} space-y-4 md:space-y-6`}>
                {/* Mobile Close Button */}
                <div className="md:hidden flex items-center justify-between mb-4">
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

                {/* Desktop Header with Collapse Button */}
                <div className="hidden md:flex items-center justify-between">
                  <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">Interactive Controls</h3>
                  <div className="flex items-center space-x-2">
                    <SettingsButton size="sm" />
                    <button
                      onClick={toggleControlsPanel}
                      className="p-1.5 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
                      title="Collapse panel"
                      aria-label="Collapse panel"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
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
                    {networkState.nodes.length} nodes • {networkState.connections.length} connections
                  </div>
                  {networkState.nodes.length === 0 && (
                    <div className="text-xs text-orange-600 dark:text-orange-400 mt-1 font-medium">
                      ⚠️ Empty project - add nodes in Management
                    </div>
                  )}
                </div>

                {/* Only show controls if project has nodes */}
                {networkState.nodes.length > 0 ? (
                  <>
                    {/* Keyword Input */}
                    <div className="space-y-4">
                      <div>
                        <h4 className="font-medium text-slate-800 dark:text-slate-200 mb-2">Real-time Activation</h4>
                        <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
                          Type keywords to activate relevant nodes instantly
                        </p>
                      </div>
                      
                      <div className="space-y-3">
                        <MemoizedKeywordInput
                          keyword={keyword}
                          isProcessing={isProcessing}
                          isTyping={isTyping}
                          onKeywordChange={handleKeywordChange}
                          onKeywordActivation={handleKeywordActivation}
                        />
                        
                        {/* Quick Keywords */}
                        <div className="space-y-2">
                          <p className="text-xs text-slate-500 dark:text-slate-400 font-medium">
                            Quick Keywords from {currentProject.name}:
                          </p>
                          <div className="flex flex-wrap gap-2 w-full">
                            {quickKeywords.length > 0 ? (
                              quickKeywords.map(quickKeyword => (
                                <button
                                  key={quickKeyword}
                                  onClick={() => handleQuickKeyword(quickKeyword)}
                                  className={`min-w-0 max-w-xs flex-shrink px-3 py-1 text-sm rounded-full transition-colors touch-manipulation truncate ${
                                    keyword === quickKeyword
                                      ? 'bg-blue-500 text-white'
                                      : 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 hover:bg-blue-200 dark:hover:bg-blue-800/50 active:bg-blue-300 dark:active:bg-blue-800'
                                  }`}
                                  style={{overflow: 'hidden', textOverflow: 'ellipsis'}}
                                  title={quickKeyword}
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
                              {activeNodes.length} nodes responding • {networkState.connections.filter(c => c.activated).length} connections active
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

                    {/* Scenarios */}
                    {networkState.scenarios.length > 0 && (
                      <div className="space-y-4">
                        <h4 className="font-medium text-slate-800 dark:text-slate-200">Test Scenarios</h4>
                        
                        <div className="space-y-2">
                          {networkState.scenarios.map(scenario => (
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

                    {/* Reset */}
                    <button
                      onClick={() => {
                        resetNetwork();
                        setKeyword('');
                        setSelectedScenario('');
                        setIsProcessing(false);
                        setIsTyping(false);
                        setGeneratedPrompt(''); // Clear any generated prompt
                        setShowAIPanel(false); // Hide AI panel if open
                        setAIResponse(''); // Clear any AI response
                        // Force UI update by incrementing layersVersion
                        setLayersVersion(prev => prev + 1);
                      }}
                      className="w-full flex items-center justify-center space-x-2 py-2 bg-slate-600 dark:bg-slate-700 text-white rounded-lg hover:bg-slate-700 dark:hover:bg-slate-600 active:bg-slate-800 dark:active:bg-slate-500 transition-colors touch-manipulation"
                    >
                      <RotateCcw className="w-4 h-4" />
                      <span>Reset Network</span>
                    </button>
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
            </div>
          </>
        )}

        {/* Expand Button for Collapsed Panel */}
        {mode === 'interactive' && isControlsPanelCollapsed && (
          <div className="hidden md:block fixed left-12 top-1/2 transform -translate-y-1/2 z-30">
            <button
              onClick={toggleControlsPanel}
              className="p-2 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm border border-slate-200 dark:border-slate-700 rounded-r-lg shadow-lg hover:bg-white dark:hover:bg-slate-800 hover:shadow-xl transition-all duration-200 group"
              title="Expand controls panel"
              aria-label="Expand controls panel"
            >
              <ChevronRight className="w-4 h-4 text-slate-600 dark:text-slate-300 group-hover:text-slate-800 dark:group-hover:text-slate-100 transition-colors" />
            </button>
          </div>
        )}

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
                  
                  <button
                    onClick={toggleFullscreen}
                    className="flex items-center space-x-2 px-3 py-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 active:bg-slate-300 dark:active:bg-slate-600 rounded-lg transition-colors touch-manipulation"
                  >
                    <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
                    </svg>
                    <span className="hidden sm:inline">Fullscreen</span>
                  </button>
                  
                  <button
                    onClick={() => {
                      const data = {
                        projectName: currentProject.name,
                        nodes: networkState.nodes,
                        connections: networkState.connections,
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
          {networkState.nodes.length > 0 && (
            <NetworkMetrics networkState={networkState} activeNodes={activeNodes} />
          )}

          {/* Visualization */}
          <div className="flex-1 p-4 min-h-0">
            <NetworkVisualization
              key={`network-visualization-${layersVersion}`}
              nodes={filteredNodes}
              connections={filteredConnections}
              layers={currentProject?.settings?.layers}
              nodeSize={currentProject?.settings?.nodeSize}
              onNodeClick={handleNodeClick}
              className="h-full w-full"
            />
          </div>

          {/* Footer Stats */}
          <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm border-t border-slate-200 dark:border-slate-700 p-4 flex-shrink-0 transition-colors duration-300">
            <div className="flex flex-col space-y-3">
              {/* Stats Row */}
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between text-sm text-slate-600 dark:text-slate-400 space-y-2 lg:space-y-0">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span>Project: <strong className="break-words">{currentProject.name}</strong></span>
                  <span>•</span>
                  <span>Showing {filteredNodes.length} of {networkState.nodes.length} nodes</span>
                  <span>•</span>
                  <span>{filteredConnections.length} connections</span>
                  <span>•</span>
                  <span>{filteredNodes.filter(n => n.activated).length} active</span>
                </div>
                
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span>Total Activations: {networkState.metrics.totalActivations}</span>
                  <span>•</span>
                  <span>
                    Connection Utilization: {Math.round((filteredConnections.filter(c => c.activated).length / filteredConnections.length || 0) * 100)}%
                  </span>
                </div>
              </div>
              
              {/* Prompt Area - Always shown when showLLMPrompt is true */}
              {showLLMPrompt && (
                <div className="border border-slate-200 dark:border-slate-700 rounded-lg bg-slate-50 dark:bg-slate-800/50 overflow-hidden">
                  <div className="flex items-center justify-between bg-slate-100 dark:bg-slate-800 px-4 py-2">
                    <div className="flex items-center">
                      <MessageSquare className="w-4 h-4 text-blue-500 dark:text-blue-400 mr-2" />
                      <span className="font-medium text-slate-700 dark:text-slate-300">Generated Prompt</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <button 
                        onClick={() => setShowEnhancedPrompt(!showEnhancedPrompt)}
                        className="flex items-center space-x-1 px-2 py-1 text-xs rounded-md bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 hover:bg-purple-200 dark:hover:bg-purple-800/50 transition-colors"
                        title="Show AI enhancements added to prompt"
                      >
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <span>{showEnhancedPrompt ? 'Hide' : ''} Magic</span>
                      </button>
                      <button 
                        onClick={handleCopyPrompt}
                        className="flex items-center space-x-1 px-2 py-1 text-xs rounded-md bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-600 transition-colors"
                        title="Copy prompt to clipboard"
                      >
                        {promptCopied ? (
                          <>
                            <Check className="w-3 h-3 text-green-500" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                      
                      {/* Bulb/NoBulb Mode Toggle */}
                      <div className="flex bg-slate-100 dark:bg-slate-800 rounded-md p-0.5">
                        <button
                          onClick={() => setUseBulbMode(true)}
                          className={`flex items-center space-x-1 px-2 py-1 text-xs rounded transition-colors ${
                            useBulbMode 
                              ? 'bg-yellow-500 text-white shadow-sm' 
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                          }`}
                          title="Enhanced mode with all TypingBulb refinements and node-linked improvements"
                        >
                          <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                            <path d="M9 21c0 .5.4 1 1 1h4c.6 0 1-.5 1-1v-1H9v1zm3-19C8.1 2 5 5.1 5 9c0 2.4 1.2 4.5 3 5.7V17c0 .5.4 1 1 1h6c.6 0 1-.5 1-1v-2.3c1.8-1.3 3-3.4 3-5.7 0-3.9-3.1-7-7-7z"/>
                          </svg>
                          <span>Bulb</span>
                        </button>
                        <button
                          onClick={() => setUseBulbMode(false)}
                          className={`flex items-center space-x-1 px-2 py-1 text-xs rounded transition-colors ${
                            !useBulbMode 
                              ? 'bg-slate-600 text-white shadow-sm' 
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                          }`}
                          title="Raw mode - send original query without any enhancements"
                        >
                          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                          </svg>
                          <span>NoBulb</span>
                        </button>
                      </div>
                      
                      <button 
                        onClick={sendToLLM}
                        className={`flex items-center space-x-1 px-2 py-1 text-xs rounded-md transition-colors ${
                          useBulbMode 
                            ? 'bg-yellow-500 hover:bg-yellow-600 text-white' 
                            : 'bg-slate-600 hover:bg-slate-700 text-white'
                        }`}
                        title={`Send to AI model ${useBulbMode ? '(Enhanced with TypingBulb refinements)' : '(Raw query only)'}`}
                      >
                        <Send className="w-3 h-3" />
                        <span>Send to AI {useBulbMode ? '🔥' : '📄'}</span>
                      </button>
                    </div>
                  </div>
                  <div className="p-3 max-h-32 overflow-y-auto">
                    <pre className="text-xs text-slate-700 dark:text-slate-300 whitespace-pre-wrap">{generatedPrompt}</pre>
                  </div>
                  
                  {/* Enhanced Prompt Details */}
                  {showEnhancedPrompt && (
                    <div className={`border-t border-slate-200 dark:border-slate-700 ${
                      useBulbMode 
                        ? 'bg-yellow-50 dark:bg-yellow-900/20' 
                        : 'bg-slate-50 dark:bg-slate-900/20'
                    }`}>
                      <div className="p-3">
                        <div className="flex items-center justify-between mb-2">
                          <div className="flex items-center">
                            {useBulbMode ? (
                              <svg className="w-4 h-4 text-yellow-600 dark:text-yellow-400 mr-2" fill="currentColor" viewBox="0 0 24 24">
                                <path d="M9 21c0 .5.4 1 1 1h4c.6 0 1-.5 1-1v-1H9v1zm3-19C8.1 2 5 5.1 5 9c0 2.4 1.2 4.5 3 5.7V17c0 .5.4 1 1 1h6c.6 0 1-.5 1-1v-2.3c1.8-1.3 3-3.4 3-5.7 0-3.9-3.1-7-7-7z"/>
                              </svg>
                            ) : (
                              <svg className="w-4 h-4 text-slate-600 dark:text-slate-400 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                              </svg>
                            )}
                            <span className={`text-sm font-medium ${
                              useBulbMode 
                                ? 'text-yellow-800 dark:text-yellow-200' 
                                : 'text-slate-800 dark:text-slate-200'
                            }`}>
                              {useBulbMode ? 'TypingBulb Enhancements Active 🔥' : 'Raw Mode - No Enhancements 📄'}
                            </span>
                          </div>
                          <span className={`text-xs px-2 py-1 rounded ${
                            useBulbMode 
                              ? 'bg-yellow-200 dark:bg-yellow-800 text-yellow-800 dark:text-yellow-200' 
                              : 'bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200'
                          }`}>
                            {useBulbMode ? 'Bulb Mode' : 'NoBulb Mode'}
                          </span>
                        </div>
                        {useBulbMode ? (
                          <div className="text-xs text-yellow-700 dark:text-yellow-300 space-y-2">
                          <div className="bg-white dark:bg-slate-800 rounded p-2 border border-purple-200 dark:border-purple-700">
                            <div className="font-medium mb-1">📋 Response Structure:</div>
                            <div className="ml-2 space-y-1">
                              <div>• Top 5 takeaways first - prioritize future outlook insights</div>
                              <div>• Logical section headers</div>
                              <div>• Clear, organized formatting</div>
                              <div>• Historical context for metrics</div>
                              <div>• ALWAYS compare financial metrics vs previous quarter (-1Q)</div>
                              <div>• ALWAYS compare financial metrics for same quarter from previous year (-1Y)</div>
                              <div>• ALWAYS compare operational metrics vs previous quarter (-1Q)</div>
                              <div>• ALWAYS compare operational metrics for same quarter from previous year (-1Y)</div>
                              <div>• Section showing most recent news</div>
                              <div>• Section showing most recent analyst comments</div>
                              <div>• Citations STRICTLY AND ALWAYS at the end under "Sources" section - never inline</div>
                            </div>
                          </div>
                          <div className="bg-white dark:bg-slate-800 rounded p-2 border border-yellow-200 dark:border-yellow-700">
                            <div className="font-medium mb-1">🌐 Web Search:</div>
                            <div className="ml-2">Real-time information with citations (when relevant)</div>
                          </div>
                        </div>
                        ) : (
                          <div className="text-xs text-slate-700 dark:text-slate-300 space-y-2">
                            <div className="bg-white dark:bg-slate-800 rounded p-2 border border-slate-200 dark:border-slate-700">
                              <div className="font-medium mb-1">📄 Raw Mode Active:</div>
                              <div className="ml-2 space-y-1">
                                <div>• No TypingBulb enhancements applied</div>
                                <div>• Original query sent as-is to AI</div>
                                <div>• No structured formatting instructions</div>
                                <div>• No node-linked refinements</div>
                                <div>• Pure, unmodified prompt</div>
                              </div>
                            </div>
                            <div className="bg-white dark:bg-slate-800 rounded p-2 border border-slate-200 dark:border-slate-700">
                              <div className="font-medium mb-1">💡 Tip:</div>
                              <div className="ml-2">Switch to Bulb mode to enable all TypingBulb enhancements and get structured, comprehensive responses.</div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
        
        {/* Mobile Backdrop Overlay */}
        {showAIPanel && (
          <div 
            className="md:hidden fixed inset-0 bg-black/50 backdrop-blur-sm z-30"
            onClick={() => setShowAIPanel(false)}
          />
        )}
        
        {/* AI Response Panel - Responsive Overlay */}
        {showAIPanel && (
          <div 
            ref={aiPanelRef}
            className={`
              fixed md:relative inset-y-0 right-0 z-40 md:z-auto
              w-full sm:w-96 md:w-auto
              border-l border-slate-200 dark:border-slate-700 
              bg-white/98 dark:bg-slate-900/98 backdrop-blur-md 
              flex-shrink-0 transition-all duration-300 overflow-hidden
              ${isResizing ? 'select-none' : ''}
              max-h-screen md:max-h-none flex flex-col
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
                  <h3 className="font-medium text-slate-800 dark:text-slate-200">AI Response</h3>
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
                      <p>🔥 Use Bulb mode for enhanced responses</p>
                      <p>📄 Use NoBulb mode for raw queries</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default NetworkView;