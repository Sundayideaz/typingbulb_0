// Local type definitions for NetworkState to avoid import issues
// These match the types from src/types/index.ts but are defined locally for the modular components

export interface Node {
  id: string;
  name: string;
  keywords: string[];
  layer: string | number;
  x: number;
  y: number;
  activated: boolean;
  activationStrength: number;
  description?: string;
  createdAt: Date;
  lastActivated?: Date;
  keywordCategories?: {
    [categoryId: string]: string[];
  };
  selectedCategories?: string[];
  activationCategory?: string;
  activationCategoryName?: string;
  label?: string;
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
  layerDistribution: { [key: string]: number };
}

export interface NetworkState {
  nodes: Node[];
  connections: Connection[];
  scenarios: Scenario[];
  currentScenario?: string;
  activationHistory: ActivationRecord[];
  metrics: NetworkMetrics;
}
