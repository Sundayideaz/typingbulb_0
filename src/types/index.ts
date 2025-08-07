export interface Layer {
  id: string;
  name: string;
  position: number;
  color: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Node {
  id: string;
  name: string;
  keywords: string[];
  layer: string | number; // Can be string ID or legacy number position
  x: number;
  y: number;
  activated: boolean;
  activationStrength: number;
  description?: string;
  createdAt: Date;
  lastActivated?: Date;
  // New property for categorized keywords
  keywordCategories?: {
    [categoryId: string]: string[];
  };
  // Selected keyword categories for this node
  selectedCategories?: string[];
  // Category that caused the current activation (for dynamic labels)
  activationCategory?: string;
  activationCategoryName?: string;
  // Label property for dynamic display (e.g., full company name for ticker nodes)
  label?: string;
  // Enhanced fields for contextual extraction
  nodeType?: string;
  metadata?: {
    contextual_type?: string;
    can_represent_companies?: boolean;
    can_represent_sectors?: boolean;
    sector_name?: string;
    [key: string]: unknown;
  };
  auto_generated?: boolean;
}

export interface Connection {
  id: string;
  fromNodeId: string;
  toNodeId: string;
  weight: number;
  activated: boolean;
  createdAt: Date;
  // New property for category-specific activation
  activatesOnCategories?: string[];
}

export interface Scenario {
  id: string;
  name: string;
  description: string;
  keywords: string[];
  expectedNodes: string[];
  createdAt: Date;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  createdAt: Date;
  lastModified: Date;
  networkState: NetworkState;
  settings: ProjectSettings;
}

export interface KeywordCategory {
  id: string;
  name: string;
  color: string;
  description?: string;
  parentId?: string | null;
}

export interface Keyword {
  id: string;
  text: string;
  categoryId: string;
  description?: string;
  usageCount: number;
}

export interface ProjectSettings {
  theme: 'light' | 'dark';
  visualizationMode: 'standard' | 'advanced';
  defaultLayer: number;
  autoSave: boolean;
  keywordDebounceDelay?: number; // Delay in milliseconds for keyword input debouncing (default: 500)
  nodeSize?: number; // Size of nodes in the network visualization (default: 20)
  fontSize?: number; // Font size for network node labels (default: 6)
  layers: Layer[];
  keywordCategories?: KeywordCategory[];
  keywords?: Keyword[];
}

export interface NetworkState {
  nodes: Node[];
  connections: Connection[];
  scenarios: Scenario[];
  currentScenario?: string;
  activationHistory: ActivationRecord[];
  metrics: NetworkMetrics;
}

export interface ActivationRecord {
  id: string;
  timestamp: Date;
  keyword: string;
  activatedNodes: string[];
  activationPath: string[];
  strength: number;
}

export interface NetworkMetrics {
  totalActivations: number;
  averageActivationTime: number;
  mostActiveNodes: string[];
  connectionUtilization: number;
  layerDistribution: { [key: string]: number }; // Key is the layer position as string
}

export type ViewMode = 'workspace' | 'tutorials' | 'analytics' | 'podcasts' | 'admin';
export type WorkspaceView = 'projects' | 'network' | 'testing' | 'storage' | 'debug';

// AI Provider types
export type AIProvider = 'openai' | 'claude' | 'perplexity' | 'gemini';

// Prompt Enhancement types
export interface PromptEnhancementInput {
  id?: string;
  user_id: string;
  project_id: string;
  node_id?: string;
  original_prompt: string;
  enhanced_prompt: string;
  ai_provider?: AIProvider;
  ai_model?: string;
  estimated_cost?: number;
  api_response_time?: number;
  web_search_used?: boolean;
  created_at?: string;
  updated_at?: string;
}

// Export UI component types
export * from './ui';