import React, { useState } from 'react';
import { MockDataProvider } from './MockDataProvider';
import SimpleModularNetworkViewWithMocks from './SimpleIndexWithMocks';
import { BaseNetworkState, BaseProject } from './types';
import { ThemeProvider } from '../../../contexts/ThemeContext';

// Mock data generators
const generateMockNodes = (count: number) => {
  const nodes = [];
  for (let i = 0; i < count; i++) {
    nodes.push({
      id: `node-${i}`,
      name: `Node ${i}`,
      keywords: [`keyword${i}`, `test${i}`],
      layer: i % 3, // Distribute across 3 layers (0, 1, 2)
      x: Math.random() * 800,
      y: Math.random() * 600,
      activated: i % 4 === 0, // Every 4th node is activated
      activationStrength: Math.random(),
      description: `Test node ${i} for Playwright testing`,
      createdAt: new Date(),
      lastActivated: i % 4 === 0 ? new Date() : undefined,
    });
  }
  return nodes;
};

const generateMockConnections = (nodeCount: number) => {
  const connections = [];
  for (let i = 0; i < nodeCount - 1; i++) {
    connections.push({
      id: `conn-${i}`,
      fromNodeId: `node-${i}`,
      toNodeId: `node-${i + 1}`,
      weight: Math.random(),
      activated: i % 3 === 0, // Every 3rd connection is activated
      createdAt: new Date(),
    });
  }
  // Add some random connections
  for (let i = 0; i < Math.floor(nodeCount / 2); i++) {
    const from = Math.floor(Math.random() * nodeCount);
    const to = Math.floor(Math.random() * nodeCount);
    if (from !== to) {
      connections.push({
        id: `conn-random-${i}`,
        fromNodeId: `node-${from}`,
        toNodeId: `node-${to}`,
        weight: Math.random(),
        activated: Math.random() > 0.7, // 30% chance of being activated
        createdAt: new Date(),
      });
    }
  }
  return connections;
};

const generateMockNetworkState = (nodeCount: number = 20): BaseNetworkState => {
  const nodes = generateMockNodes(nodeCount);
  const connections = generateMockConnections(nodeCount);
  
  return {
    nodes,
    connections,
    scenarios: [
      {
        id: 'scenario-1',
        name: 'Test Scenario',
        description: 'Playwright test scenario',
        keywords: ['test', 'playwright'],
        expectedNodes: nodes.slice(0, 5).map(n => n.id),
        createdAt: new Date(),
      }
    ],
    currentScenario: 'scenario-1',
    activationHistory: [
      {
        id: 'activation-1',
        timestamp: new Date(),
        keyword: 'test',
        activatedNodes: nodes.filter(n => n.activated).map(n => n.id),
        activationPath: ['node-0', 'node-4', 'node-8'],
        strength: 0.8,
      }
    ],
    metrics: {
      totalActivations: 5,
      averageActivationTime: 1200,
      mostActiveNodes: ['node-0', 'node-4', 'node-8'],
      connectionUtilization: 0.65,
      layerDistribution: {
        '0': 7,
        '1': 6,
        '2': 7,
      },
    },
  };
};

const generateMockProject = (): BaseProject => ({
  id: 'test-project-playwright',
  name: 'Playwright Test Project',
  description: 'Test project for automated Playwright testing',
  createdAt: new Date(),
  lastModified: new Date(),
  networkState: generateMockNetworkState(),
  settings: {
    theme: 'light' as const,
    visualizationMode: 'standard' as const,
    defaultLayer: 0,
    autoSave: true,
    nodeSize: 20,
    layers: [
      {
        id: 'layer-0',
        name: 'Input Layer',
        position: 0,
        color: '#3B82F6',
        description: 'Input layer for testing',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'layer-1',
        name: 'Processing Layer',
        position: 1,
        color: '#10B981',
        description: 'Processing layer for testing',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: 'layer-2',
        name: 'Output Layer',
        position: 2,
        color: '#F59E0B',
        description: 'Output layer for testing',
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ],
    keywordCategories: [
      {
        id: 'cat-1',
        name: 'Test Category',
        color: '#8B5CF6',
        description: 'Category for testing',
      }
    ],
  },
});

/**
 * Playwright Test Component with Mock Data
 * This component provides a controlled environment for testing
 * ModularNetworkView components with predictable dummy data
 */
const PlaywrightTestComponent: React.FC = () => {
  const [testScenario, setTestScenario] = useState<'small' | 'medium' | 'large'>('medium');
  const [showStats, setShowStats] = useState(true);

  const getNodeCount = () => {
    switch (testScenario) {
      case 'small': return 10;
      case 'medium': return 20;
      case 'large': return 50;
      default: return 20;
    }
  };

  const mockProject = generateMockProject();
  const mockNetworkState = generateMockNetworkState(getNodeCount());

  // Update project with current network state
  const testProject = {
    ...mockProject,
    networkState: mockNetworkState,
  };

  return (
    <div className="h-screen flex flex-col" data-testid="playwright-test-container">
      {/* Test Controls */}
      <div className="bg-gray-100 dark:bg-gray-800 p-4 border-b" data-testid="test-controls">
        <div className="flex items-center gap-4">
          <h1 className="text-lg font-semibold" data-testid="test-title">
            ModularNetworkView Playwright Test
          </h1>
          
          <div className="flex gap-2">
            <label className="text-sm">Scenario:</label>
            <select 
              value={testScenario} 
              onChange={(e) => setTestScenario(e.target.value as 'small' | 'medium' | 'large')}
              className="px-2 py-1 border rounded"
              data-testid="scenario-selector"
            >
              <option value="small">Small (10 nodes)</option>
              <option value="medium">Medium (20 nodes)</option>
              <option value="large">Large (50 nodes)</option>
            </select>
          </div>

          <button
            onClick={() => setShowStats(!showStats)}
            className="px-3 py-1 bg-blue-500 text-white rounded hover:bg-blue-600"
            data-testid="toggle-stats"
          >
            {showStats ? 'Hide' : 'Show'} Stats
          </button>
        </div>

        {showStats && (
          <div className="mt-2 text-sm text-gray-600 dark:text-gray-300" data-testid="test-stats">
            <span data-testid="node-count">Nodes: {mockNetworkState.nodes.length}</span>
            <span className="ml-4" data-testid="connection-count">Connections: {mockNetworkState.connections.length}</span>
            <span className="ml-4" data-testid="activated-count">
              Activated: {mockNetworkState.nodes.filter(n => n.activated).length}
            </span>
            <span className="ml-4" data-testid="layer-count">Layers: {testProject.settings.layers.length}</span>
          </div>
        )}
      </div>

      {/* ModularNetworkView Component */}
      <div className="flex-1" data-testid="modular-network-view">
        <ThemeProvider>
          <MockDataProvider networkState={mockNetworkState} currentProject={testProject}>
            <SimpleModularNetworkViewWithMocks />
          </MockDataProvider>
        </ThemeProvider>
      </div>
    </div>
  );
};

export default PlaywrightTestComponent;
