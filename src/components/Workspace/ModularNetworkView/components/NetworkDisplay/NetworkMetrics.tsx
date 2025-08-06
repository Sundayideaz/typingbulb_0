import React, { useEffect, useState } from 'react';
import { NetworkViewState, AIState, PromptState } from '../../types';

interface NetworkMetricsProps {
  networkState: NetworkViewState & AIState & PromptState;
}

const NetworkMetrics: React.FC<NetworkMetricsProps> = ({ networkState }) => {
  const [layerCount, setLayerCount] = useState<number>(0);
  
  // Calculate layer count (simplified for now)
  useEffect(() => {
    // TODO: Integrate with layerService when available
    setLayerCount(5); // Default layer count
  }, []);
  
  // Calculate metrics from networkState (with proper typing)
  const nodes = networkState && 'nodes' in networkState ? networkState.nodes : [];
  const connections = networkState && 'connections' in networkState ? networkState.connections : [];
  const metrics = networkState && 'metrics' in networkState ? networkState.metrics : null;
  
  const activeNodes = Array.isArray(nodes) ? nodes.filter((node: { activated?: boolean }) => node.activated) : [];
  const totalNodes = Array.isArray(nodes) ? nodes.length : 0;
  const totalConnections = Array.isArray(connections) ? connections.length : 0;
  const totalActivations = metrics && typeof metrics === 'object' && 'totalActivations' in metrics ? (metrics as { totalActivations: number }).totalActivations : 0;
  
  return (
    <div className="bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm border-b border-slate-200 dark:border-slate-700 px-0.5 py-1 flex-shrink-0 transition-colors duration-300">
      {/* Display all metrics in a responsive grid - adapts to available space */}
      <div className="flex items-center gap-0.5 min-w-0 w-full overflow-hidden">
        <div className="w-16 bg-blue-50 dark:bg-blue-900/20 px-0.5 py-0.5 text-center">
          <div className="text-xs font-bold text-blue-600 dark:text-blue-400">{totalNodes}</div>
          <div className="text-xs text-blue-700 dark:text-blue-300 truncate">Nodes</div>
        </div>
        
        <div className="w-16 bg-purple-50 dark:bg-purple-900/20 px-0.5 py-0.5 text-center">
          <div className="text-xs font-bold text-purple-600 dark:text-purple-400">{totalConnections}</div>
          <div className="text-xs text-purple-700 dark:text-purple-300 truncate">Links</div>
        </div>
        
        <div className="w-16 bg-green-50 dark:bg-green-900/20 px-0.5 py-0.5 text-center">
          <div className="text-xs font-bold text-green-600 dark:text-green-400">{activeNodes.length}</div>
          <div className="text-xs text-green-700 dark:text-green-300 truncate">Active</div>
        </div>
        
        <div className="w-16 bg-orange-50 dark:bg-orange-900/20 px-0.5 py-0.5 text-center">
          <div className="text-xs font-bold text-orange-600 dark:text-orange-400">{totalActivations}</div>
          <div className="text-xs text-orange-700 dark:text-orange-300 truncate">Events</div>
        </div>
        
        <div className="w-16 bg-teal-50 dark:bg-teal-900/20 px-0.5 py-0.5 text-center border-t-2 border-teal-400">
          <div className="text-xs font-bold text-teal-600 dark:text-teal-400">{layerCount}</div>
          <div className="text-xs text-teal-700 dark:text-teal-300 truncate">Layers</div>
        </div>
      </div>
    </div>
  );
};

export default NetworkMetrics;
