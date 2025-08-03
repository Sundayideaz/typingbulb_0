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
      
      {/* Network Stats Overlay */}
      <div className="absolute top-4 left-4 bg-white dark:bg-gray-800 bg-opacity-90 dark:bg-opacity-90 backdrop-blur-sm rounded-lg px-3 py-2 shadow-sm">
        <div className="text-xs text-gray-600 dark:text-gray-300">
          <div>Nodes: {filteredNodes.length}</div>
          <div>Connections: {filteredConnections.length}</div>
          {selectedLayer !== undefined && (
            <div>Layer: {selectedLayer}</div>
          )}
        </div>
      </div>

      {/* Performance indicator for large datasets */}
      {filteredNodes.length > 100 && (
        <div className="absolute top-4 right-4 bg-yellow-100 dark:bg-yellow-900 text-yellow-800 dark:text-yellow-200 px-2 py-1 rounded text-xs">
          Large dataset ({filteredNodes.length} nodes)
        </div>
      )}
    </div>
  );
};
