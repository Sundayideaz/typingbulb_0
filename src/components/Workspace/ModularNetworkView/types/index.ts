// Types for Modular NetworkView
import { Node as NetworkNode, NetworkState as BaseNetworkState, Project as BaseProject } from '../../../../types';

// Re-export commonly used types
export type { Node as NetworkNode, NetworkState as BaseNetworkState, Project as BaseProject } from '../../../../types';

// UI State Types
export interface NetworkViewState {
  // Network state
  searchTerm: string;
  showInactive: boolean;
  selectedLayer: string | null;
  mode: 'analysis' | 'interactive';
  keyword: string;
  selectedScenario: string;
  
  // Processing state
  isProcessing: boolean;
  isTyping: boolean;
  
  // Panel state
  isMobileControlsOpen: boolean;
  showLLMPrompt: boolean;
  showAIPanel: boolean;
  showAIEnhancementsPanel: boolean;
  showResponseStructurePanel: boolean;
  showEnhancedPromptPanel: boolean;
  showApiKeyInput: boolean;
  
  // Layout state
  aiPanelWidth: number;
  controlsPanelWidth: number;
  controlsPanelCollapsed: boolean;
  networkCanvasWidth: number;
  isResizing: boolean;
  isControlsResizing: boolean;
  isNetworkCanvasResizing: boolean;
  
  // Network display state
  zoomLevel: number;
  showLabels: boolean;
  isMobile: boolean;
  isMobileView: boolean;
}

// AI Provider Types
export type AIProvider = 'openai' | 'claude' | 'perplexity' | 'gemini';

export interface AIProviderConfig {
  name: string;
  description: string;
  hasWebSearch: boolean;
  keyPrefix: string;
}

export interface AIState {
  selectedProvider: AIProvider;
  apiKeys: Record<string, string>;
  aiResponse: string;
  isLoadingAIResponse: boolean;
  pendingLLMRequest: boolean;
  useBulbMode: boolean;
}

// Prompt Types
export interface PromptState {
  generatedPrompt: string;
  promptCopied: boolean;
  responseStructureItems: string[];
  isEditingStructure: boolean;
  newStructureItem: string;
  newEnhancementName: string;
}

// Enhancement Types
export interface AIEnhancement {
  id: string;
  name: string;
  enabled: boolean;
}

// Cost Tracking Types
export interface LLMCostInfo {
  provider: string;
  inputTokens: number;
  outputTokens: number;
  cost: number;
  timestamp: Date;
}

// Component Props Types
export interface NetworkViewProps {
  // Optional props for customization
  className?: string;
  onNodeClick?: (node: NetworkNode) => void;
  onKeywordChange?: (keyword: string) => void;
}

export interface ControlPanelProps {
  networkState: BaseNetworkState | null;
  currentProject: BaseProject | null;
  onReset: () => void;
  sendToLLM?: () => void;
  onNodeClick?: (node: any) => void;
  useBulbMode?: boolean;
  setUseBulbMode?: (mode: boolean) => void;
  setParentKeyword?: (keyword: string) => void;
  // Magic Tools panel states
  showAIEnhancementsPanel?: boolean;
  showResponseStructurePanel?: boolean;
  showEnhancedPromptPanel?: boolean;
  onToggleAIEnhancements?: () => void;
  onToggleResponseStructure?: () => void;
  onToggleEnhancedPrompt?: () => void;
}

export interface AIPanelProps {
  isVisible: boolean;
  onClose: () => void;
  response: string;
  isLoading: boolean;
  error?: string;
  width: number;
  onResize: (width: number) => void;
}

export interface PromptPanelProps {
  prompt: string;
  onCopy: () => void;
  copied: boolean;
  useBulbMode: boolean;
  onToggleBulbMode: () => void;
  responseStructureItems: string[];
  onUpdateStructure: (items: string[]) => void;
}

// Action Types for State Management
export interface NetworkViewActions {
  // UI Actions
  setSearchTerm: (term: string) => void;
  setShowInactive: (show: boolean) => void;
  setSelectedLayer: (layer: string | null) => void;
  setMode: (mode: 'analysis' | 'interactive') => void;
  setKeyword: (keyword: string) => void;
  setSelectedScenario: (scenario: string) => void;
  
  // Processing Actions
  setIsProcessing: (processing: boolean) => void;
  setIsTyping: (typing: boolean) => void;
  
  // Panel Actions
  setIsMobileControlsOpen: (open: boolean) => void;
  setShowLLMPrompt: (show: boolean) => void;
  setShowAIPanel: (show: boolean) => void;
  setShowAIEnhancementsPanel: (show: boolean) => void;
  setShowResponseStructurePanel: (show: boolean) => void;
  setShowEnhancedPromptPanel: (show: boolean) => void;
  setShowApiKeyInput: (show: boolean) => void;
  
  // Layout Actions
  setAiPanelWidth: (width: number) => void;
  setControlsPanelWidth: (width: number) => void;
  setControlsPanelCollapsed: (collapsed: boolean) => void;
  setNetworkCanvasWidth: (width: number) => void;
  setIsResizing: (resizing: boolean) => void;
  setIsControlsResizing: (resizing: boolean) => void;
  setIsNetworkCanvasResizing: (resizing: boolean) => void;
  
  // Network Display Actions
  setZoomLevel: (level: number) => void;
  setShowLabels: (show: boolean) => void;
  
  // AI Actions
  setSelectedProvider: (provider: AIProvider) => void;
  setApiKeys: (keys: Record<string, string>) => void;
  setAIResponse: (response: string) => void;
  setIsLoadingAIResponse: (loading: boolean) => void;
  setPendingLLMRequest: (pending: boolean) => void;
  setUseBulbMode: (bulb: boolean) => void;
  
  // Prompt Actions
  setGeneratedPrompt: (prompt: string) => void;
  setPromptCopied: (copied: boolean) => void;
  setResponseStructureItems: (items: string[]) => void;
  setIsEditingStructure: (editing: boolean) => void;
  setNewStructureItem: (item: string) => void;
  setNewEnhancementName: (name: string) => void;
}

// Hook Return Types
export interface UseNetworkViewStateReturn {
  state: NetworkViewState & AIState & PromptState;
  actions: NetworkViewActions;
}

export interface UseAIProviderReturn {
  selectedProvider: AIProvider;
  apiKeys: Record<string, string>;
  currentApiKey: string;
  providers: Record<AIProvider, AIProviderConfig>;
  setSelectedProvider: (provider: AIProvider) => void;
  refreshApiKeys: () => void;
  validateApiKey: (provider: AIProvider, key: string) => boolean;
  updateApiKey: (provider: AIProvider, key: string) => void;
}

export interface UsePromptGenerationReturn {
  generatedPrompt: string;
  enhancedPrompt: string;
  generatePrompt: (keyword: string, networkState: BaseNetworkState) => string;
  enhancePrompt: (prompt: string, useBulbMode: boolean) => string;
  savePromptEnhancement: (content: string) => Promise<string | undefined>;
}

export interface UseResponsiveLayoutReturn {
  isMobile: boolean;
  isMobileView: boolean;
  panelWidth: number;
  setPanelWidth: (width: number) => void;
  isResizing: boolean;
  setIsResizing: (resizing: boolean) => void;
  handleMouseDown: (e: React.MouseEvent) => void;
}
