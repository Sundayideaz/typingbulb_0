import { useCallback, useReducer, useEffect } from 'react';
import { NetworkViewState, AIState, PromptState, UseNetworkViewStateReturn } from '../types';

// Initial state
const initialNetworkViewState: NetworkViewState = {
  // Network state
  searchTerm: '',
  showInactive: true,
  selectedLayer: null,
  mode: 'interactive',
  keyword: '',
  selectedScenario: '',
  
  // Processing state
  isProcessing: false,
  isTyping: false,
  
  // Panel state
  isMobileControlsOpen: false,
  showLLMPrompt: false,
  showAIPanel: false,
  showAIEnhancementsPanel: false,
  showResponseStructurePanel: false,
  showEnhancedPromptPanel: true,
  showApiKeyInput: false,
  
  // Layout state - Fixed canvas with resize dividers
  aiPanelWidth: 600, // Can take up to 50% of screen space
  controlsPanelWidth: 250, // Compact controls panel
  controlsPanelCollapsed: false, // Panel collapse state
  networkCanvasWidth: 200, // Compact default - users can resize up if needed
  isResizing: false,
  isControlsResizing: false,
  isNetworkCanvasResizing: false,
  
  // Network display state
  zoomLevel: 0.5, // Default 50% zoom
  showLabels: true,
  isMobile: false,
  isMobileView: false,
};

const initialAIState: AIState = {
  selectedProvider: 'openai',
  apiKeys: {},
  aiResponse: '',
  isLoadingAIResponse: false,
  pendingLLMRequest: false,
  useBulbMode: true,
};

const initialPromptState: PromptState = {
  generatedPrompt: '',
  promptCopied: false,
  responseStructureItems: [
    'Top takeaways first - prioritize future outlook insights',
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
  ],
  isEditingStructure: false,
  newStructureItem: '',
  newEnhancementName: '',
};

// Action types
type StateAction = 
  | { type: 'SET_SEARCH_TERM'; payload: string }
  | { type: 'SET_SHOW_INACTIVE'; payload: boolean }
  | { type: 'SET_SELECTED_LAYER'; payload: string | null }
  | { type: 'SET_MODE'; payload: 'analysis' | 'interactive' }
  | { type: 'SET_KEYWORD'; payload: string }
  | { type: 'SET_SELECTED_SCENARIO'; payload: string }
  | { type: 'SET_IS_PROCESSING'; payload: boolean }
  | { type: 'SET_IS_TYPING'; payload: boolean }
  | { type: 'SET_MOBILE_CONTROLS_OPEN'; payload: boolean }
  | { type: 'SET_SHOW_LLM_PROMPT'; payload: boolean }
  | { type: 'SET_SHOW_AI_PANEL'; payload: boolean }
  | { type: 'SET_SHOW_AI_ENHANCEMENTS_PANEL'; payload: boolean }
  | { type: 'SET_SHOW_RESPONSE_STRUCTURE_PANEL'; payload: boolean }
  | { type: 'SET_SHOW_ENHANCED_PROMPT_PANEL'; payload: boolean }
  | { type: 'SET_SHOW_API_KEY_INPUT'; payload: boolean }
  | { type: 'SET_AI_PANEL_WIDTH'; payload: number }
  | { type: 'SET_CONTROLS_PANEL_WIDTH'; payload: number }
  | { type: 'SET_CONTROLS_PANEL_COLLAPSED'; payload: boolean }
  | { type: 'SET_NETWORK_CANVAS_WIDTH'; payload: number }
  | { type: 'SET_IS_RESIZING'; payload: boolean }
  | { type: 'SET_IS_CONTROLS_RESIZING'; payload: boolean }
  | { type: 'SET_IS_NETWORK_CANVAS_RESIZING'; payload: boolean }
  | { type: 'SET_ZOOM_LEVEL'; payload: number }
  | { type: 'SET_SHOW_LABELS'; payload: boolean }
  | { type: 'SET_IS_MOBILE'; payload: boolean }
  | { type: 'SET_IS_MOBILE_VIEW'; payload: boolean }
  | { type: 'SET_SELECTED_PROVIDER'; payload: 'openai' | 'claude' | 'perplexity' | 'gemini' }
  | { type: 'SET_API_KEYS'; payload: Record<string, string> }
  | { type: 'SET_AI_RESPONSE'; payload: string }
  | { type: 'SET_IS_LOADING_AI_RESPONSE'; payload: boolean }
  | { type: 'SET_PENDING_LLM_REQUEST'; payload: boolean }
  | { type: 'SET_USE_BULB_MODE'; payload: boolean }
  | { type: 'SET_GENERATED_PROMPT'; payload: string }
  | { type: 'SET_PROMPT_COPIED'; payload: boolean }
  | { type: 'SET_RESPONSE_STRUCTURE_ITEMS'; payload: string[] }
  | { type: 'SET_IS_EDITING_STRUCTURE'; payload: boolean }
  | { type: 'SET_NEW_STRUCTURE_ITEM'; payload: string }
  | { type: 'SET_NEW_ENHANCEMENT_NAME'; payload: string }
  | { type: 'RESET_STATE' };

// Reducer function
function networkViewReducer(
  state: NetworkViewState & AIState & PromptState,
  action: StateAction
): NetworkViewState & AIState & PromptState {
  switch (action.type) {
    case 'SET_SEARCH_TERM':
      return { ...state, searchTerm: action.payload };
    case 'SET_SHOW_INACTIVE':
      return { ...state, showInactive: action.payload };
    case 'SET_SELECTED_LAYER':
      return { ...state, selectedLayer: action.payload };
    case 'SET_MODE':
      return { ...state, mode: action.payload };
    case 'SET_KEYWORD':
      return { ...state, keyword: action.payload };
    case 'SET_SELECTED_SCENARIO':
      return { ...state, selectedScenario: action.payload };
    case 'SET_IS_PROCESSING':
      return { ...state, isProcessing: action.payload };
    case 'SET_IS_TYPING':
      return { ...state, isTyping: action.payload };
    case 'SET_MOBILE_CONTROLS_OPEN':
      return { ...state, isMobileControlsOpen: action.payload };
    case 'SET_SHOW_LLM_PROMPT':
      return { ...state, showLLMPrompt: action.payload };
    case 'SET_SHOW_AI_PANEL':
      return { ...state, showAIPanel: action.payload };
    case 'SET_SHOW_AI_ENHANCEMENTS_PANEL':
      return { ...state, showAIEnhancementsPanel: action.payload };
    case 'SET_SHOW_RESPONSE_STRUCTURE_PANEL':
      return { ...state, showResponseStructurePanel: action.payload };
    case 'SET_SHOW_ENHANCED_PROMPT_PANEL':
      return { ...state, showEnhancedPromptPanel: action.payload };
    case 'SET_SHOW_API_KEY_INPUT':
      return { ...state, showApiKeyInput: action.payload };
    case 'SET_AI_PANEL_WIDTH':
      return { ...state, aiPanelWidth: action.payload };
    case 'SET_CONTROLS_PANEL_WIDTH':
      return { ...state, controlsPanelWidth: action.payload };
    case 'SET_CONTROLS_PANEL_COLLAPSED':
      return { ...state, controlsPanelCollapsed: action.payload };
    case 'SET_NETWORK_CANVAS_WIDTH':
      return { ...state, networkCanvasWidth: action.payload };
    case 'SET_IS_RESIZING':
      return { ...state, isResizing: action.payload };
    case 'SET_IS_CONTROLS_RESIZING':
      return { ...state, isControlsResizing: action.payload };
    case 'SET_IS_NETWORK_CANVAS_RESIZING':
      return { ...state, isNetworkCanvasResizing: action.payload };
    case 'SET_ZOOM_LEVEL':
      return { ...state, zoomLevel: action.payload };
    case 'SET_SHOW_LABELS':
      return { ...state, showLabels: action.payload };
    case 'SET_IS_MOBILE':
      return { ...state, isMobile: action.payload };
    case 'SET_IS_MOBILE_VIEW':
      return { ...state, isMobileView: action.payload };
    case 'SET_SELECTED_PROVIDER':
      return { ...state, selectedProvider: action.payload };
    case 'SET_API_KEYS':
      return { ...state, apiKeys: action.payload };
    case 'SET_AI_RESPONSE':
      return { ...state, aiResponse: action.payload };
    case 'SET_IS_LOADING_AI_RESPONSE':
      return { ...state, isLoadingAIResponse: action.payload };
    case 'SET_PENDING_LLM_REQUEST':
      return { ...state, pendingLLMRequest: action.payload };
    case 'SET_USE_BULB_MODE':
      return { ...state, useBulbMode: action.payload };
    case 'SET_GENERATED_PROMPT':
      return { ...state, generatedPrompt: action.payload };
    case 'SET_PROMPT_COPIED':
      return { ...state, promptCopied: action.payload };
    case 'SET_RESPONSE_STRUCTURE_ITEMS':
      return { ...state, responseStructureItems: action.payload };
    case 'SET_IS_EDITING_STRUCTURE':
      return { ...state, isEditingStructure: action.payload };
    case 'SET_NEW_STRUCTURE_ITEM':
      return { ...state, newStructureItem: action.payload };
    case 'SET_NEW_ENHANCEMENT_NAME':
      return { ...state, newEnhancementName: action.payload };
    case 'RESET_STATE':
      return {
        ...initialNetworkViewState,
        ...initialAIState,
        ...initialPromptState,
      };
    default:
      return state;
  }
}

// Main hook
export const useNetworkViewState = (): UseNetworkViewStateReturn => {
  const [state, dispatch] = useReducer(networkViewReducer, {
    ...initialNetworkViewState,
    ...initialAIState,
    ...initialPromptState,
  });

  // Mobile detection
  useEffect(() => {
    const checkMobile = () => {
      const isMobile = window.innerWidth < 768;
      dispatch({ type: 'SET_IS_MOBILE', payload: isMobile });
      dispatch({ type: 'SET_IS_MOBILE_VIEW', payload: isMobile });
    };
    
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Action creators
  const actions = {
    // UI Actions
    setSearchTerm: useCallback((term: string) => 
      dispatch({ type: 'SET_SEARCH_TERM', payload: term }), []),
    setShowInactive: useCallback((show: boolean) => 
      dispatch({ type: 'SET_SHOW_INACTIVE', payload: show }), []),
    setSelectedLayer: useCallback((layer: string | null) => 
      dispatch({ type: 'SET_SELECTED_LAYER', payload: layer }), []),
    setMode: useCallback((mode: 'analysis' | 'interactive') => 
      dispatch({ type: 'SET_MODE', payload: mode }), []),
    setKeyword: useCallback((keyword: string) => 
      dispatch({ type: 'SET_KEYWORD', payload: keyword }), []),
    setSelectedScenario: useCallback((scenario: string) => 
      dispatch({ type: 'SET_SELECTED_SCENARIO', payload: scenario }), []),
    
    // Processing Actions
    setIsProcessing: useCallback((processing: boolean) => 
      dispatch({ type: 'SET_IS_PROCESSING', payload: processing }), []),
    setIsTyping: useCallback((typing: boolean) => 
      dispatch({ type: 'SET_IS_TYPING', payload: typing }), []),
    
    // Panel Actions
    setIsMobileControlsOpen: useCallback((open: boolean) => 
      dispatch({ type: 'SET_MOBILE_CONTROLS_OPEN', payload: open }), []),
    setShowLLMPrompt: useCallback((show: boolean) => 
      dispatch({ type: 'SET_SHOW_LLM_PROMPT', payload: show }), []),
    setShowAIPanel: useCallback((show: boolean) => 
      dispatch({ type: 'SET_SHOW_AI_PANEL', payload: show }), []),
    setShowAIEnhancementsPanel: useCallback((show: boolean) => 
      dispatch({ type: 'SET_SHOW_AI_ENHANCEMENTS_PANEL', payload: show }), []),
    setShowResponseStructurePanel: useCallback((show: boolean) => 
      dispatch({ type: 'SET_SHOW_RESPONSE_STRUCTURE_PANEL', payload: show }), []),
    setShowEnhancedPromptPanel: useCallback((show: boolean) => 
      dispatch({ type: 'SET_SHOW_ENHANCED_PROMPT_PANEL', payload: show }), []),
    setShowApiKeyInput: useCallback((show: boolean) => 
      dispatch({ type: 'SET_SHOW_API_KEY_INPUT', payload: show }), []),
    
    // Layout Actions
    setAiPanelWidth: useCallback((width: number) => 
      dispatch({ type: 'SET_AI_PANEL_WIDTH', payload: width }), []),
    setControlsPanelWidth: useCallback((width: number) => 
      dispatch({ type: 'SET_CONTROLS_PANEL_WIDTH', payload: width }), []),
    setControlsPanelCollapsed: useCallback((collapsed: boolean) => 
      dispatch({ type: 'SET_CONTROLS_PANEL_COLLAPSED', payload: collapsed }), []),
    setNetworkCanvasWidth: useCallback((width: number) => 
      dispatch({ type: 'SET_NETWORK_CANVAS_WIDTH', payload: width }), []),
    setIsResizing: useCallback((resizing: boolean) => 
      dispatch({ type: 'SET_IS_RESIZING', payload: resizing }), []),
    setIsControlsResizing: useCallback((resizing: boolean) => 
      dispatch({ type: 'SET_IS_CONTROLS_RESIZING', payload: resizing }), []),
    setIsNetworkCanvasResizing: useCallback((resizing: boolean) => 
      dispatch({ type: 'SET_IS_NETWORK_CANVAS_RESIZING', payload: resizing }), []),
    
    // Network Display Actions
    setZoomLevel: useCallback((level: number) => 
      dispatch({ type: 'SET_ZOOM_LEVEL', payload: level }), []),
    setShowLabels: useCallback((show: boolean) => 
      dispatch({ type: 'SET_SHOW_LABELS', payload: show }), []),
    
    // AI Actions
    setSelectedProvider: useCallback((provider: 'openai' | 'claude' | 'perplexity' | 'gemini') => 
      dispatch({ type: 'SET_SELECTED_PROVIDER', payload: provider }), []),
    setApiKeys: useCallback((keys: Record<string, string>) => 
      dispatch({ type: 'SET_API_KEYS', payload: keys }), []),
    setAIResponse: useCallback((response: string) => 
      dispatch({ type: 'SET_AI_RESPONSE', payload: response }), []),
    setIsLoadingAIResponse: useCallback((loading: boolean) => 
      dispatch({ type: 'SET_IS_LOADING_AI_RESPONSE', payload: loading }), []),
    setPendingLLMRequest: useCallback((pending: boolean) => 
      dispatch({ type: 'SET_PENDING_LLM_REQUEST', payload: pending }), []),
    setUseBulbMode: useCallback((bulb: boolean) => 
      dispatch({ type: 'SET_USE_BULB_MODE', payload: bulb }), []),
    
    // Prompt Actions
    setGeneratedPrompt: useCallback((prompt: string) => 
      dispatch({ type: 'SET_GENERATED_PROMPT', payload: prompt }), []),
    setPromptCopied: useCallback((copied: boolean) => 
      dispatch({ type: 'SET_PROMPT_COPIED', payload: copied }), []),
    setResponseStructureItems: useCallback((items: string[]) => 
      dispatch({ type: 'SET_RESPONSE_STRUCTURE_ITEMS', payload: items }), []),
    setIsEditingStructure: useCallback((editing: boolean) => 
      dispatch({ type: 'SET_IS_EDITING_STRUCTURE', payload: editing }), []),
    setNewStructureItem: useCallback((item: string) => 
      dispatch({ type: 'SET_NEW_STRUCTURE_ITEM', payload: item }), []),
    setNewEnhancementName: useCallback((name: string) => 
      dispatch({ type: 'SET_NEW_ENHANCEMENT_NAME', payload: name }), []),
    
    // Reset action
    resetState: useCallback(() => 
      dispatch({ type: 'RESET_STATE' }), []),
  };

  return {
    state,
    actions,
  };
};
