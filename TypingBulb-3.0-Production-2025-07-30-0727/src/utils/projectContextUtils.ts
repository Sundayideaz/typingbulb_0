import { Project } from '../types';

/**
 * Get default project for new users
 */
export function getDefaultProject(): Project {
  const defaultProject: Project = {
    id: crypto.randomUUID(),
    name: 'My First Neural Network',
    description: 'A simple neural network to get started with TypingBulb',
    createdAt: new Date(),
    lastModified: new Date(),
    networkState: {
      nodes: [],
      connections: [],
      scenarios: [],
      activationHistory: [],
      metrics: {
        totalActivations: 0,
        averageActivationTime: 0,
        mostActiveNodes: [],
        connectionUtilization: 0,
        layerDistribution: { 0: 0, 1: 0, 2: 0, 3: 0 }
      }
    },
    settings: {
      theme: 'light',
      visualizationMode: 'standard',
      defaultLayer: 0,
      autoSave: true
    }
  };
  
  return defaultProject;
}
