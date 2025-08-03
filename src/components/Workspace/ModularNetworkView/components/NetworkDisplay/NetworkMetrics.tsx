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
  
  // Calculate metrics from networkState (with type safety)
  const activeNodes = (networkState as any)?.nodes?.filter((node: any) => node.activated) || [];
  const totalNodes = (networkState as any)?.nodes?.length || 0;
  const totalConnections = (networkState as any)?.connections?.length || 0;
  const totalActivations = (networkState as any)?.metrics?.totalActivations || 0;
  
  return (
    <div className="bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm border-b border-slate-200 dark:border-slate-700 p-3 flex-shrink-0 transition-colors duration-300">
      {/* Display all metrics in a responsive grid - adapts to available space */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-5 gap-3">
        <div className="bg-blue-50 dark:bg-blue-900/20 p-2 rounded-lg">
          <div className="text-xl font-bold text-blue-600 dark:text-blue-400">{totalNodes}</div>
          <div className="text-xs text-blue-700 dark:text-blue-300">Total Nodes</div>
        </div>
        
        <div className="bg-purple-50 dark:bg-purple-900/20 p-2 rounded-lg">
          <div className="text-xl font-bold text-purple-600 dark:text-purple-400">{totalConnections}</div>
          <div className="text-xs text-purple-700 dark:text-purple-300">Connections</div>
        </div>
        
        <div className="bg-green-50 dark:bg-green-900/20 p-2 rounded-lg">
          <div className="text-xl font-bold text-green-600 dark:text-green-400">{activeNodes.length}</div>
          <div className="text-xs text-green-700 dark:text-green-300">Active Nodes</div>
        </div>
        
        <div className="bg-orange-50 dark:bg-orange-900/20 p-2 rounded-lg">
          <div className="text-xl font-bold text-orange-600 dark:text-orange-400">{totalActivations}</div>
          <div className="text-xs text-orange-700 dark:text-orange-300">Activations</div>
        </div>
        
        <div className="bg-teal-50 dark:bg-teal-900/20 p-2 rounded-lg relative border-2 border-teal-500 shadow-md">
          <div className="text-xl font-bold text-teal-600 dark:text-teal-400">{layerCount}</div>
          <div className="text-xs text-teal-700 dark:text-teal-300">Layers</div>
        </div>
      </div>
    </div>
  );
};

export default NetworkMetrics;
