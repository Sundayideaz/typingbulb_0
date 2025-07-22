import React, { useEffect, useState } from 'react';
import { NetworkState, Node } from '../../../types';
import { useProjectManager } from '../../../hooks/useProjectManager';
import layerService from '../../../services/layerService';

interface NetworkMetricsProps {
  networkState: NetworkState;
  activeNodes: Node[];
}

const NetworkMetrics: React.FC<NetworkMetricsProps> = ({ 
  networkState,
  activeNodes
}) => {
  // Get current project to access layer information
  const { currentProject } = useProjectManager();
  const [layerCount, setLayerCount] = useState<number>(0);
  
  // Calculate layer count whenever networkState or currentProject changes
  useEffect(() => {
    // Use layerService as the single source of truth for layer count
    const layers = layerService.getLayers();
    const count = layers.length;
    
    console.log('🔢 Layer count from layerService:', count);
    setLayerCount(count);
  }, [/* Only depend on layerService changes */]);
  
  // Debug log to check if layer information is available
  console.log('Current project settings:', currentProject?.settings);
  return (
    <div className="bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm border-b border-slate-200 dark:border-slate-700 p-3 flex-shrink-0 transition-colors duration-300">
      {/* Ensure we're using 5 columns to display all metrics */}
      <div className="grid grid-cols-5 gap-3">
        <div className="bg-blue-50 dark:bg-blue-900/20 p-2 rounded-lg">
          <div className="text-xl font-bold text-blue-600 dark:text-blue-400">{networkState.nodes.length}</div>
          <div className="text-xs text-blue-700 dark:text-blue-300">Total Nodes</div>
        </div>
        
        <div className="bg-purple-50 dark:bg-purple-900/20 p-2 rounded-lg">
          <div className="text-xl font-bold text-purple-600 dark:text-purple-400">{networkState.connections.length}</div>
          <div className="text-xs text-purple-700 dark:text-purple-300">Connections</div>
        </div>
        
        <div className="bg-green-50 dark:bg-green-900/20 p-2 rounded-lg">
          <div className="text-xl font-bold text-green-600 dark:text-green-400">{activeNodes.length}</div>
          <div className="text-xs text-green-700 dark:text-green-300">Active Nodes</div>
        </div>
        
        <div className="bg-orange-50 dark:bg-orange-900/20 p-2 rounded-lg">
          <div className="text-xl font-bold text-orange-600 dark:text-orange-400">{networkState.metrics.totalActivations}</div>
          <div className="text-xs text-orange-700 dark:text-orange-300">Activations</div>
        </div>
        
        <div className="bg-teal-50 dark:bg-teal-900/20 p-2 rounded-lg relative border-2 border-teal-500 shadow-md">
          <div className="text-xl font-bold text-teal-600 dark:text-teal-400">{layerCount}</div>
          <div className="text-xs text-teal-700 dark:text-teal-300 font-bold uppercase tracking-wide">Layers</div>
          {/* Add a more noticeable indicator */}
          <div className="absolute -top-1 -right-1 w-4 h-4 bg-teal-500 rounded-full animate-pulse shadow"></div>
          {/* Add a banner for extra visibility */}
          <div className="absolute -top-3 left-1/2 transform -translate-x-1/2 bg-teal-500 text-white text-xs px-2 py-0.5 rounded-full shadow-sm whitespace-nowrap">Layer Count</div>
        </div>
      </div>
    </div>
  );
};

export default NetworkMetrics;