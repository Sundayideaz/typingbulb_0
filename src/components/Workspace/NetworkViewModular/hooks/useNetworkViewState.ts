// Centralized State Management for NetworkView

import { useReducer, useCallback, useEffect } from 'react';
import { 
  NetworkViewState, 
  NetworkViewAction, 
  UseNetworkViewStateReturn,
  ViewMode,
  TokenLimit,
  AIProvider
} from '../types/networkView.types';
import { DEFAULT_VALUES, STORAGE_KEYS } from '../utils/constants';
import { saveToStorage, loadFromStorage } from '../utils/helpers';

// Initial State
const createInitialState = (): NetworkViewState => ({
  // UI State
  mode: loadFromStorage(STORAGE_KEYS.UI_PREFERENCES, DEFAULT_VALUES).mode || DEFAULT_VALUES.MODE,
  showInactive: DEFAULT_VALUES.SHOW_INACTIVE,
  zoomLevel: DEFAULT_VALUES.ZOOM_LEVEL,
  showLabels: DEFAULT_VALUES.SHOW_LABELS,
  
  // Panel State
  showAIPanel: false,
  showControlsPanel: true,
  aiPanelWidth: DEFAULT_VALUES.AI_PANEL_WIDTH,
  controlsPanelWidth: DEFAULT_VALUES.CONTROLS_PANEL_WIDTH,
  isResizing: false,
  
  // AI State
  tokenLimit: loadFromStorage(STORAGE_KEYS.TOKEN_LIMIT, DEFAULT_VALUES.TOKEN_LIMIT),
  selectedAIProvider: loadFromStorage(STORAGE_KEYS.AI_PROVIDER, DEFAULT_VALUES.AI_PROVIDER),
  aiResponse: '',
  isLoadingAI: false,
  aiError: null,
  
  // Input State
  keyword: '',
  searchTerm: '',
  selectedLayer: null,
  isProcessing: false,
  isTyping: false,
  
  // Mobile State
  isMobile: false,
  isMobileControlsOpen: false,
  
  // API Keys
  apiKeys: {
    openai: localStorage.getItem('openai_api_key') || '',
    claude: localStorage.getItem('claude_api_key') || '',
    perplexity: localStorage.getItem('perplexity_api_key') || '',
    gemini: localStorage.getItem('gemini_api_key') || '',
  },
  showApiKeyInput: false,
  
  // Advanced State
  activationMode: DEFAULT_VALUES.ACTIVATION_MODE,
  selectedScenario: '',
  showLLMPrompt: false,
  generatedPrompt: '',
  promptCopied: false,
  useBulbMode: true,
});

// State Reducer
const networkViewReducer = (state: NetworkViewState, action: NetworkViewAction): NetworkViewState => {
  switch (action.type) {
    case 'SET_MODE':
      return { ...state, mode: action.payload };
      
    case 'SET_TOKEN_LIMIT':
      return { ...state, tokenLimit: action.payload };
      
    case 'SET_AI_PROVIDER':
      return { ...state, selectedAIProvider: action.payload };
      
    case 'SET_KEYWORD':
      return { ...state, keyword: action.payload };
      
    case 'SET_SEARCH_TERM':
      return { ...state, searchTerm: action.payload };
      
    case 'SET_ZOOM_LEVEL':
      return { ...state, zoomLevel: action.payload };
      
    case 'TOGGLE_SHOW_INACTIVE':
      return { ...state, showInactive: !state.showInactive };
      
    case 'TOGGLE_SHOW_LABELS':
      return { ...state, showLabels: !state.showLabels };
      
    case 'SET_SHOW_AI_PANEL':
      return { ...state, showAIPanel: action.payload };
      
    case 'SET_SHOW_CONTROLS_PANEL':
      return { ...state, showControlsPanel: action.payload };
      
    case 'TOGGLE_AI_PANEL':
      return { ...state, showAIPanel: !state.showAIPanel };
      
    case 'TOGGLE_CONTROLS_PANEL':
      return { ...state, showControlsPanel: !state.showControlsPanel };
      
    case 'SET_AI_RESPONSE':
      return { ...state, aiResponse: action.payload, aiError: null };
      
    case 'SET_AI_LOADING':
      return { ...state, isLoadingAI: action.payload };
      
    case 'SET_AI_ERROR':
      return { ...state, aiError: action.payload, isLoadingAI: false };
      
    case 'SET_PROCESSING':
      return { ...state, isProcessing: action.payload };
      
    case 'SET_TYPING':
      return { ...state, isTyping: action.payload };
      
    case 'SET_MOBILE':
      return { ...state, isMobile: action.payload };
      
    case 'SET_API_KEY':
      return {
        ...state,
        apiKeys: {
          ...state.apiKeys,
          [action.payload.provider]: action.payload.key,
        },
      };
      
    case 'RESET_STATE':
      return createInitialState();
      
    default:
      return state;
  }
};

// Custom Hook
export const useNetworkViewState = (): UseNetworkViewStateReturn => {
  const [state, dispatch] = useReducer(networkViewReducer, createInitialState());
  
  // Action Creators
  const actions = {
    setMode: useCallback((mode: ViewMode) => {
      dispatch({ type: 'SET_MODE', payload: mode });
    }, []),
    
    setTokenLimit: useCallback((limit: TokenLimit) => {
      dispatch({ type: 'SET_TOKEN_LIMIT', payload: limit });
      saveToStorage(STORAGE_KEYS.TOKEN_LIMIT, limit);
    }, []),
    
    setAIProvider: useCallback((provider: AIProvider) => {
      dispatch({ type: 'SET_AI_PROVIDER', payload: provider });
      saveToStorage(STORAGE_KEYS.AI_PROVIDER, provider);
    }, []),
    
    setKeyword: useCallback((keyword: string) => {
      dispatch({ type: 'SET_KEYWORD', payload: keyword });
    }, []),
    
    setSearchTerm: useCallback((term: string) => {
      dispatch({ type: 'SET_SEARCH_TERM', payload: term });
    }, []),
    
    setZoomLevel: useCallback((level: number) => {
      dispatch({ type: 'SET_ZOOM_LEVEL', payload: level });
    }, []),
    
    toggleShowInactive: useCallback(() => {
      dispatch({ type: 'TOGGLE_SHOW_INACTIVE' });
    }, []),
    
    toggleShowLabels: useCallback(() => {
      dispatch({ type: 'TOGGLE_SHOW_LABELS' });
    }, []),
    
    setShowAIPanel: useCallback((show: boolean) => {
      dispatch({ type: 'SET_SHOW_AI_PANEL', payload: show });
    }, []),
    
    setShowControlsPanel: useCallback((show: boolean) => {
      dispatch({ type: 'SET_SHOW_CONTROLS_PANEL', payload: show });
    }, []),
    
    toggleAIPanel: useCallback(() => {
      dispatch({ type: 'TOGGLE_AI_PANEL' });
    }, []),
    
    toggleControlsPanel: useCallback(() => {
      dispatch({ type: 'TOGGLE_CONTROLS_PANEL' });
    }, []),
    
    setAIResponse: useCallback((response: string) => {
      dispatch({ type: 'SET_AI_RESPONSE', payload: response });
    }, []),
    
    setAILoading: useCallback((loading: boolean) => {
      dispatch({ type: 'SET_AI_LOADING', payload: loading });
    }, []),
    
    setAIError: useCallback((error: string | null) => {
      dispatch({ type: 'SET_AI_ERROR', payload: error });
    }, []),
    
    setProcessing: useCallback((processing: boolean) => {
      dispatch({ type: 'SET_PROCESSING', payload: processing });
    }, []),
    
    setTyping: useCallback((typing: boolean) => {
      dispatch({ type: 'SET_TYPING', payload: typing });
    }, []),
    
    setMobile: useCallback((mobile: boolean) => {
      dispatch({ type: 'SET_MOBILE', payload: mobile });
    }, []),
    
    setAPIKey: useCallback((provider: AIProvider, key: string) => {
      dispatch({ type: 'SET_API_KEY', payload: { provider, key } });
      localStorage.setItem(`${provider}_api_key`, key);
    }, []),
    
    resetState: useCallback(() => {
      dispatch({ type: 'RESET_STATE' });
    }, []),
  };
  
  // Persist UI preferences
  useEffect(() => {
    const preferences = {
      mode: state.mode,
      showInactive: state.showInactive,
      showLabels: state.showLabels,
      zoomLevel: state.zoomLevel,
    };
    saveToStorage(STORAGE_KEYS.UI_PREFERENCES, preferences);
  }, [state.mode, state.showInactive, state.showLabels, state.zoomLevel]);
  
  // Persist panel widths
  useEffect(() => {
    const panelWidths = {
      aiPanelWidth: state.aiPanelWidth,
      controlsPanelWidth: state.controlsPanelWidth,
    };
    saveToStorage(STORAGE_KEYS.PANEL_WIDTHS, panelWidths);
  }, [state.aiPanelWidth, state.controlsPanelWidth]);
  
  return {
    state,
    dispatch,
    actions,
  };
};

// Selector Hooks for Performance Optimization
export const useNetworkViewMode = () => {
  const { state, actions } = useNetworkViewState();
  return {
    mode: state.mode,
    setMode: actions.setMode,
  };
};

export const useAIState = () => {
  const { state, actions } = useNetworkViewState();
  return {
    tokenLimit: state.tokenLimit,
    selectedAIProvider: state.selectedAIProvider,
    aiResponse: state.aiResponse,
    isLoadingAI: state.isLoadingAI,
    aiError: state.aiError,
    setTokenLimit: actions.setTokenLimit,
    setAIProvider: actions.setAIProvider,
    setAIResponse: actions.setAIResponse,
    setAILoading: actions.setAILoading,
    setAIError: actions.setAIError,
  };
};

export const useUIState = () => {
  const { state, actions } = useNetworkViewState();
  return {
    showInactive: state.showInactive,
    zoomLevel: state.zoomLevel,
    showLabels: state.showLabels,
    showAIPanel: state.showAIPanel,
    showControlsPanel: state.showControlsPanel,
    toggleShowInactive: actions.toggleShowInactive,
    setZoomLevel: actions.setZoomLevel,
    toggleShowLabels: actions.toggleShowLabels,
    toggleAIPanel: actions.toggleAIPanel,
    toggleControlsPanel: actions.toggleControlsPanel,
  };
};

export const useInputState = () => {
  const { state, actions } = useNetworkViewState();
  return {
    keyword: state.keyword,
    searchTerm: state.searchTerm,
    isProcessing: state.isProcessing,
    isTyping: state.isTyping,
    setKeyword: actions.setKeyword,
    setSearchTerm: actions.setSearchTerm,
    setProcessing: actions.setProcessing,
    setTyping: actions.setTyping,
  };
};
