// Mock data for testing the modular NetworkView

import { NetworkData, NetworkNode, NetworkConnection, NetworkStats } from '../types/networkView.types';
import { NetworkState, Node, Connection } from '../types/networkState.types';

// Create mock nodes that match the expected Node type
const createMockNodes = (): Node[] => {
  const now = new Date();
  return [
    {
      id: 'apple',
      name: 'Apple Inc.',
      keywords: ['apple', 'iphone', 'mac', 'tech'],
      layer: 'technology',
      x: 100,
      y: 100,
      activated: true,
      activationStrength: 1,
      description: 'Consumer electronics and software company',
      createdAt: now,
      lastActivated: now,
      keywordCategories: {
        'company': ['apple', 'iphone'],
        'tech': ['mac', 'tech']
      },
      selectedCategories: ['company', 'tech'],
      activationCategory: 'company',
      activationCategoryName: 'Company',
      label: 'Apple Inc. (AAPL)',
      nodeType: 'company',
      metadata: {
        contextual_type: 'company',
        can_represent_companies: true,
        can_represent_sectors: false,
        sector_name: 'Technology'
      }
    },
    {
      id: 'microsoft',
      name: 'Microsoft',
      keywords: ['microsoft', 'windows', 'office', 'tech'],
      layer: 'technology',
      x: 200,
      y: 150,
      activated: true,
      activationStrength: 0.9,
      description: 'Software and cloud services company',
      createdAt: now,
      lastActivated: now,
      keywordCategories: {
        'company': ['microsoft', 'windows'],
        'tech': ['office', 'tech']
      },
      selectedCategories: ['company', 'tech'],
      activationCategory: 'company',
      activationCategoryName: 'Company',
      label: 'Microsoft Corp. (MSFT)',
      nodeType: 'company',
      metadata: {
        contextual_type: 'company',
        can_represent_companies: true,
        can_represent_sectors: false,
        sector_name: 'Technology'
      }
    },
    {
      id: 'amazon',
      name: 'Amazon',
      keywords: ['amazon', 'aws', 'retail', 'tech'],
      layer: 'technology',
      x: 150,
      y: 200,
      activated: true,
      activationStrength: 0.8,
      description: 'E-commerce and cloud computing company',
      createdAt: now,
      lastActivated: now,
      keywordCategories: {
        'company': ['amazon', 'aws'],
        'tech': ['retail', 'tech']
      },
      selectedCategories: ['company', 'tech'],
      activationCategory: 'company',
      activationCategoryName: 'Company',
      label: 'Amazon.com Inc. (AMZN)',
      nodeType: 'company',
      metadata: {
        contextual_type: 'company',
        can_represent_companies: true,
        can_represent_sectors: false,
        sector_name: 'Technology'
      }
    },
    {
      id: 'tech_sector',
      name: 'Technology',
      keywords: ['technology', 'tech', 'software', 'hardware'],
      layer: 'sectors',
      x: 175,
      y: 150,
      activated: true,
      activationStrength: 1,
      description: 'Technology sector companies',
      createdAt: now,
      lastActivated: now,
      keywordCategories: {
        'sectors': ['technology', 'tech', 'software', 'hardware']
      },
      selectedCategories: ['sectors'],
      activationCategory: 'sectors',
      activationCategoryName: 'Sectors',
      label: 'Technology Sector',
      nodeType: 'sector',
      metadata: {
        contextual_type: 'sector',
        can_represent_companies: false,
        can_represent_sectors: true,
        sector_name: 'Technology'
      }
    },
    {
      id: 'finance_sector',
      name: 'Finance',
      keywords: ['finance', 'banking', 'investment'],
      layer: 'sectors',
      x: 300,
      y: 250,
      activated: false,
      activationStrength: 0,
      description: 'Financial sector companies',
      createdAt: now,
      lastActivated: undefined,
      keywordCategories: {
        'sectors': ['finance', 'banking', 'investment']
      },
      selectedCategories: ['sectors'],
      activationCategory: undefined,
      activationCategoryName: undefined,
      label: 'Finance Sector',
      nodeType: 'sector',
      metadata: {
        contextual_type: 'sector',
        can_represent_companies: false,
        can_represent_sectors: true,
        sector_name: 'Finance'
      }
    }
  ];
};

// Create mock connections that match the expected Connection type
const createMockConnections = (): Connection[] => {
  const now = new Date();
  return [
    {
      id: 'apple-tech',
      fromNodeId: 'apple',
      toNodeId: 'tech_sector',
      weight: 1,
      activated: true,
      createdAt: now,
      activatesOnCategories: ['company', 'sectors']
    },
    {
      id: 'microsoft-tech',
      fromNodeId: 'microsoft',
      toNodeId: 'tech_sector',
      weight: 1,
      activated: true,
      createdAt: now,
      activatesOnCategories: ['company', 'sectors']
    },
    {
      id: 'amazon-tech',
      fromNodeId: 'amazon',
      toNodeId: 'tech_sector',
      weight: 1,
      activated: true,
      createdAt: now,
      activatesOnCategories: ['company', 'sectors']
    },
    {
      id: 'apple-microsoft',
      fromNodeId: 'apple',
      toNodeId: 'microsoft',
      weight: 0.7,
      activated: true,
      createdAt: now,
      activatesOnCategories: ['company']
    },
    {
      id: 'microsoft-amazon',
      fromNodeId: 'microsoft',
      toNodeId: 'amazon',
      weight: 0.6,
      activated: true,
      createdAt: now,
      activatesOnCategories: ['company']
    }
  ];
};

// Create mock network data for the modular components
export const mockNodes: NetworkNode[] = [
  {
    id: 'apple',
    name: 'Apple Inc.',
    type: 'company',
    sector: 'Technology',
    description: 'Consumer electronics and software company',
    tags: ['tech', 'hardware', 'software'],
    x: 100,
    y: 100,
    size: 30,
    color: '#4CAF50',
    isActive: true,
    isHighlighted: false,
  },
  {
    id: 'microsoft',
    name: 'Microsoft',
    type: 'company',
    sector: 'Technology',
    description: 'Software and cloud services company',
    tags: ['tech', 'software', 'cloud'],
    x: 200,
    y: 150,
    size: 28,
    color: '#2196F3',
    isActive: true,
    isHighlighted: false,
  },
  {
    id: 'amazon',
    name: 'Amazon',
    type: 'company',
    sector: 'Technology',
    description: 'E-commerce and cloud computing company',
    tags: ['tech', 'retail', 'cloud'],
    x: 150,
    y: 200,
    size: 32,
    color: '#FF9800',
    isActive: true,
    isHighlighted: false,
  },
  {
    id: 'tech_sector',
    name: 'Technology',
    type: 'sector',
    description: 'Technology sector companies',
    x: 175,
    y: 150,
    size: 40,
    color: '#9C27B0',
    isActive: true,
    isHighlighted: false,
  },
  {
    id: 'finance_sector',
    name: 'Finance',
    type: 'sector',
    description: 'Financial sector companies',
    x: 300,
    y: 250,
    size: 35,
    color: '#3F51B5',
    isActive: false,
    isHighlighted: false,
  }
];

// Mock network connections for the modular components
export const mockConnections: NetworkConnection[] = [
  {
    id: 'apple-tech',
    source: 'apple',
    target: 'tech_sector',
    weight: 1,
    type: 'sector_membership',
    strength: 1,
  },
  {
    id: 'microsoft-tech',
    source: 'microsoft',
    target: 'tech_sector',
    weight: 1,
    type: 'sector_membership',
    strength: 1,
  },
  {
    id: 'amazon-tech',
    source: 'amazon',
    target: 'tech_sector',
    weight: 1,
    type: 'sector_membership',
    strength: 1,
  },
  {
    id: 'apple-microsoft',
    source: 'apple',
    target: 'microsoft',
    weight: 0.7,
    type: 'competition',
    strength: 0.7,
  },
  {
    id: 'microsoft-amazon',
    source: 'microsoft',
    target: 'amazon',
    weight: 0.6,
    type: 'competition',
    strength: 0.6,
  }
];

// Mock network data
export const mockNetworkData: NetworkData = {
  nodes: mockNodes,
  connections: mockConnections,
};

// Mock network stats
export const mockNetworkStats: NetworkStats = {
  totalNodes: mockNodes.length,
  totalConnections: mockConnections.length,
  activeNodes: mockNodes.filter(node => node.isActive).length,
  companiesCount: mockNodes.filter(node => node.type === 'company').length,
  sectorsCount: mockNodes.filter(node => node.type === 'sector').length,
  averageConnections: mockConnections.length / mockNodes.length,
  networkDensity: 0.65,
  clusteringCoefficient: 0.72,
};

// Create a mock NetworkState that matches the expected type
export const mockNetworkState: NetworkState = {
  nodes: createMockNodes(),
  connections: createMockConnections(),
  scenarios: [],
  currentScenario: undefined,
  activationHistory: [
    { id: '1', keyword: 'tech', timestamp: new Date(), activatedNodes: ['apple', 'microsoft', 'amazon', 'tech_sector'], activationPath: ['tech', 'apple', 'microsoft'], strength: 0.8 }
  ],
  metrics: {
    totalActivations: 5,
    averageActivationTime: 0.25,
    mostActiveNodes: ['apple', 'microsoft', 'tech_sector'],
    connectionUtilization: 0.8,
    layerDistribution: { '1': 3, '2': 2 }
  }
};

// Mock modular network state for the modular components
export const mockModularNetworkState = {
  nodes: mockNodes,
  connections: mockConnections,
  activeNodes: mockNodes.filter(node => node.isActive),
  activeConnections: mockConnections.filter(conn => 
    mockNodes.find(n => n.id === conn.source)?.isActive && 
    mockNodes.find(n => n.id === conn.target)?.isActive
  ),
  stats: mockNetworkStats,
  isLoading: false,
  error: null,
};
