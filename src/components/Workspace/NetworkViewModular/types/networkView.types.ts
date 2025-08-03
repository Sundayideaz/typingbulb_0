// NetworkView Type Definitions
export type ViewMode = 'analysis' | 'interactive';
export type TokenLimit = 'quick' | 'detailed' | 'comprehensive';
export type AIProvider = 'openai' | 'claude' | 'perplexity' | 'gemini';

// Network View Types - Core type definitions for the modular NetworkView

// ============================================================================
// CORE NETWORK TYPES
// ============================================================================

export interface NetworkNode {
  id: string;
  name: string;
  type: 'company' | 'sector' | 'connection';
  sector?: string;
  description?: string;
  tags?: string[];
  x?: number;
  y?: number;
  size?: number;
  color?: string;
  isActive?: boolean;
  isHighlighted?: boolean;
}

export interface NetworkConnection {
  id?: string;
  source: string;
  target: string;
  weight?: number;
  type?: string;
  strength?: number;
}

export interface NetworkData {
  nodes: NetworkNode[];
  connections: NetworkConnection[];
}

export interface NetworkStats {
  totalNodes: number;
  totalConnections: number;
  activeNodes: number;
  companiesCount: number;
  sectorsCount: number;
  averageConnections: number;
  networkDensity: number;
  clusteringCoefficient: number;
}

// ============================================================================
// COMPONENT PROPS TYPES
// ============================================================================

export interface NetworkCanvasProps {
  className?: string;
  nodes: NetworkNode[];
  connections: NetworkConnection[];
  nodeSize?: number;
  onNodeClick?: (node: NetworkNode) => void;
  onNodeHover?: (node: NetworkNode | null) => void;
  onCanvasClick?: (e: React.MouseEvent) => void;
  zoomLevel?: number;
  showLabels?: boolean;
  showConnections?: boolean;
  showGrid?: boolean;
  activationMode?: 'single' | 'multiple';
  hideLabelBackground?: boolean;
  fontSize?: number;
  labelWidth?: number;
}

export interface ActivationResult {
  success: boolean;
  keyword: string;
  activatedNodes: NetworkNode[];
  activatedConnections: NetworkConnection[];
  error?: string;
  stats: {
    totalActivated: number;
    companiesActivated: number;
    sectorsActivated: number;
    connectionsActivated: number;
    processingTime: number;
  };
}

export interface SearchResult {
  id: string;
  name: string;
  type: string;
  sector?: string;
  relevance: number;
  connectionCount: number;
  isActive: boolean;
  isHighlighted: boolean;
}

// Main NetworkView State Interface
export interface NetworkViewState {
  // UI State
  mode: ViewMode;
  showInactive: boolean;
  zoomLevel: number;
  showLabels: boolean;
  
  // Panel State
  showAIPanel: boolean;
  showControlsPanel: boolean;
  aiPanelWidth: number;
  controlsPanelWidth: number;
  isResizing: boolean;
  
  // AI State
  tokenLimit: TokenLimit;
  selectedAIProvider: AIProvider;
  aiResponse: string;
  isLoadingAI: boolean;
  aiError: string | null;
  
  // Input State
  keyword: string;
  searchTerm: string;
  selectedLayer: string | null;
  isProcessing: boolean;
  isTyping: boolean;
  
  // Mobile State
  isMobile: boolean;
  isMobileControlsOpen: boolean;
  
  // API Keys
  apiKeys: Record<AIProvider, string>;
  showApiKeyInput: boolean;
  
  // Advanced State
  activationMode: 'single' | 'multiple';
  selectedScenario: string;
  showLLMPrompt: boolean;
  generatedPrompt: string;
  promptCopied: boolean;
  useBulbMode: boolean;
}

// Action Types for State Management
export type NetworkViewAction =
  | { type: 'SET_MODE'; payload: ViewMode }
  | { type: 'SET_TOKEN_LIMIT'; payload: TokenLimit }
  | { type: 'SET_AI_PROVIDER'; payload: AIProvider }
  | { type: 'SET_KEYWORD'; payload: string }
  | { type: 'SET_SEARCH_TERM'; payload: string }
  | { type: 'SET_ZOOM_LEVEL'; payload: number }
  | { type: 'TOGGLE_SHOW_INACTIVE' }
  | { type: 'TOGGLE_SHOW_LABELS' }
  | { type: 'SET_SHOW_AI_PANEL'; payload: boolean }
  | { type: 'SET_SHOW_CONTROLS_PANEL'; payload: boolean }
  | { type: 'TOGGLE_AI_PANEL' }
  | { type: 'TOGGLE_CONTROLS_PANEL' }
  | { type: 'SET_AI_RESPONSE'; payload: string }
  | { type: 'SET_AI_LOADING'; payload: boolean }
  | { type: 'SET_AI_ERROR'; payload: string | null }
  | { type: 'SET_PROCESSING'; payload: boolean }
  | { type: 'SET_TYPING'; payload: boolean }
  | { type: 'SET_MOBILE'; payload: boolean }
  | { type: 'SET_API_KEY'; payload: { provider: AIProvider; key: string } }
  | { type: 'RESET_STATE' };

// Component Props Interfaces
export interface PrimaryToolbarProps {
  projectName: string;
  mode: ViewMode;
  onModeChange: (mode: ViewMode) => void;
  onAIToggle: () => void;
  onSettingsOpen: () => void;
  className?: string;
}

export interface ControlsPanelProps {
  isOpen: boolean;
  onToggle: () => void;
  mode: ViewMode;
  width: number;
  onResize: (width: number) => void;
  className?: string;
}

export interface TokenLimitSelectorProps {
  value: TokenLimit;
  onChange: (limit: TokenLimit) => void;
  className?: string;
}

export interface KeywordInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: (value: string) => void;
  isProcessing: boolean;
  isTyping: boolean;
  placeholder?: string;
  className?: string;
}

export interface AIPanelProps {
  isOpen: boolean;
  onClose: () => void;
  response: string;
  isLoading: boolean;
  error: string | null;
  width: number;
  onResize: (width: number) => void;
  className?: string;
}

export interface ViewControlsProps {
  showInactive: boolean;
  onToggleInactive: () => void;
  zoomLevel: number;
  onZoomChange: (level: number) => void;
  showLabels: boolean;
  onToggleLabels: () => void;
  activationMode: 'single' | 'multiple';
  onToggleActivationMode: () => void;
  className?: string;
}

// Service Interfaces
export interface AIServiceOptions {
  prompt: string;
  provider: AIProvider;
  tokenLimit: TokenLimit;
  apiKey: string;
}

export interface AIServiceResponse {
  content: string;
  cost: number;
  tokens: number;
  provider: AIProvider;
}

export interface NetworkServiceOptions {
  keyword: string;
  mode: ViewMode;
  activationMode: 'single' | 'multiple';
}

// Hook Return Types
export interface UseNetworkViewStateReturn {
  state: NetworkViewState;
  dispatch: React.Dispatch<NetworkViewAction>;
  actions: {
    setMode: (mode: ViewMode) => void;
    setTokenLimit: (limit: TokenLimit) => void;
    setAIProvider: (provider: AIProvider) => void;
    setKeyword: (keyword: string) => void;
    setSearchTerm: (term: string) => void;
    setZoomLevel: (level: number) => void;
    toggleShowInactive: () => void;
    toggleShowLabels: () => void;
    setShowAIPanel: (show: boolean) => void;
    setShowControlsPanel: (show: boolean) => void;
    toggleAIPanel: () => void;
    toggleControlsPanel: () => void;
    setAIResponse: (response: string) => void;
    setAILoading: (loading: boolean) => void;
    setAIError: (error: string | null) => void;
    setProcessing: (processing: boolean) => void;
    setTyping: (typing: boolean) => void;
    setMobile: (mobile: boolean) => void;
    setAPIKey: (provider: AIProvider, key: string) => void;
    resetState: () => void;
  };
}

export interface UseAIIntegrationReturn {
  sendToLLM: (prompt: string) => Promise<void>;
  generatePrompt: (keyword: string) => string;
  calculateCost: (response: AIServiceResponse) => number;
  isProviderConfigured: (provider: AIProvider) => boolean;
}

export interface UseKeywordHandlingReturn {
  handleKeywordActivation: (keyword: string) => Promise<void>;
  handleScenarioRun: (scenario: string) => Promise<void>;
  resetNetwork: () => void;
}

export interface UseResponsiveLayoutReturn {
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  screenSize: 'mobile' | 'tablet' | 'desktop';
  orientation: 'portrait' | 'landscape';
}
