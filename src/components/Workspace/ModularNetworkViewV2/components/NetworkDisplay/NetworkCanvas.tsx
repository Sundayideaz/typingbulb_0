import React from 'react';
import NetworkVisualization from '../../../../NetworkVisualization';
import { NetworkState, Project } from '../../../../../types';

interface NetworkCanvasProps {
  networkState: NetworkState | null;
  currentProject: Project | null;
  onNodeClick: (node: NetworkState['nodes'][0]) => void;
  zoomLevel: number;
  showLabels: boolean;
  className?: string;
  selectedLayer?: number;
  showInactive?: boolean;
}

/**
 * NetworkCanvas - Production Ready Network Visualization
 * 
 * Integrates with the real NetworkVisualization component
 * Handles filtering, layer management, and user interactions
 */
export const NetworkCanvas: React.FC<NetworkCanvasProps> = ({
  networkState,
  currentProject,
  onNodeClick,
  zoomLevel = 1,
  showLabels = true,
  className = '',
  selectedLayer,
  showInactive = true,
}) => {
  // Filter nodes based on layer and active status
  const filteredNodes = React.useMemo(() => {
    if (!networkState?.nodes) return [];
    
    let nodes = [...networkState.nodes];
    
    // Filter by layer if specified
    if (selectedLayer !== undefined && currentProject?.settings?.layers) {
      const layer = currentProject.settings.layers.find(l => l.position === selectedLayer);
      if (layer) {
        nodes = nodes.filter((node) => {
          return (typeof node.layer === 'string' && node.layer === layer.id) ||
                 (typeof node.layer === 'number' && node.layer === layer.position);
        });
      }
    }
    
    // Filter by active/inactive status
    if (!showInactive) {
      nodes = nodes.filter((node) => node.activated);
    }
    
    return nodes;
  }, [networkState?.nodes, selectedLayer, currentProject?.settings?.layers, showInactive]);

  // Filter connections based on filtered nodes
  const filteredConnections = React.useMemo(() => {
    if (!networkState?.connections || !filteredNodes.length) return [];
    
    const nodeIds = new Set(filteredNodes.map((node) => node.id));
    return networkState.connections.filter((conn) => 
      nodeIds.has(conn.fromNodeId) && nodeIds.has(conn.toNodeId)
    );
  }, [networkState?.connections, filteredNodes]);

  // Handle cases where data is not available
  if (!networkState || !currentProject) {
    return (
      <div className={`relative w-full h-full flex items-center justify-center ${className}`}>
        <div className="text-center">
          <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading network...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full ${className}`}>
      <NetworkVisualization
        nodes={filteredNodes}
        connections={filteredConnections}
        layers={currentProject?.settings?.layers || []}
        onNodeClick={onNodeClick}
        zoomLevel={zoomLevel}
        showLabels={showLabels}
        className="w-full h-full"
      />
      
      {/* Enhanced Network Metrics Dashboard */}
      <div className="absolute top-4 left-4 bg-white/90 dark:bg-slate-800/95 backdrop-blur-lg rounded-xl px-5 py-4 shadow-2xl border border-white/30 dark:border-slate-600/50">
        <div className="text-sm text-gray-700 dark:text-gray-300 space-y-1">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-indigo-500 rounded-full"></div>
            <span className="font-medium">Nodes: {filteredNodes.length}</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-gray-400 rounded-full"></div>
            <span className="font-medium">Connections: {filteredConnections.length}</span>
          </div>
          {selectedLayer !== undefined && (
            <div className="flex items-center space-x-2 pt-1 border-t border-gray-200 dark:border-gray-600">
              <div className="w-3 h-3 bg-purple-500 rounded-full"></div>
              <span className="font-medium">Layer: {selectedLayer}</span>
            </div>
          )}
        </div>
      </div>

      {/* Enhanced Performance indicator for large datasets */}
      {filteredNodes.length > 100 && (
        <div className="absolute top-20 right-4 bg-gradient-to-r from-yellow-400/80 to-orange-500/80 backdrop-blur-md text-white px-4 py-2 rounded-xl shadow-lg border border-yellow-300/20 text-sm font-medium">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
            <span>Large dataset ({filteredNodes.length} nodes)</span>
          </div>
        </div>
      )}
    </div>
  );
};
