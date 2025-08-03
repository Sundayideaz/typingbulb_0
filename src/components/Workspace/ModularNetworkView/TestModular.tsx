import React from 'react';
import { BaseNetworkState, BaseProject } from './types';

// Test component to verify modular types work
const TestModular: React.FC = () => {
  // Mock data for testing
  const mockNetworkState: BaseNetworkState = {
    nodes: [],
    connections: [],
    scenarios: [],
    activationHistory: [],
    metrics: {
      totalActivations: 0,
      averageActivationTime: 0,
      mostActiveNodes: [],
      connectionUtilization: 0,
      layerDistribution: {}
    }
  };

  const mockProject: BaseProject = {
    id: 'test-project',
    name: 'Test Project',
    description: 'Test project for modular components',
    createdAt: new Date(),
    lastModified: new Date(),
    networkState: mockNetworkState,
    settings: {
      theme: 'light' as const,
      visualizationMode: 'standard' as const,
      defaultLayer: 0,
      autoSave: true,
      layers: []
    }
  };

  return (
    <div className="p-4">
      <h2 className="text-xl font-bold mb-4">Modular NetworkView Test</h2>
      <div className="space-y-2">
        <p>Project: {mockProject.name}</p>
        <p>Nodes: {mockNetworkState.nodes.length}</p>
        <p>Connections: {mockNetworkState.connections.length}</p>
        <p className="text-green-600">✓ Types are working correctly!</p>
      </div>
    </div>
  );
};

export default TestModular;
