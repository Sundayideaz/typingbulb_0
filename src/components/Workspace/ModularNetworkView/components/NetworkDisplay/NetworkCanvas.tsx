import React from 'react';
import NetworkVisualization from '../../../../NetworkVisualization';
import { NetworkNode, BaseNetworkState, BaseProject } from '../../types';

interface NetworkCanvasProps {
  networkState: BaseNetworkState | null;
  currentProject: BaseProject | null;
  onNodeClick: (node: NetworkNode) => void;
  zoomLevel: number;
  showLabels: boolean;
  selectedLayer: string | null;
  showInactive: boolean;
  isMobile: boolean;
  className?: string;
}

const NetworkCanvas: React.FC<NetworkCanvasProps> = ({
  networkState,
  currentProject,
  onNodeClick,
  zoomLevel,
  showLabels,
  selectedLayer,
  showInactive,
  isMobile,
  className = ''
}) => {
  // Filter nodes based on selected layer and visibility settings
  const filteredNodes = React.useMemo(() => {
    if (!networkState?.nodes) return [];
    
    let nodes = networkState.nodes;
    
    // Filter by layer if one is selected
    if (selectedLayer !== null && currentProject?.settings?.layers) {
      const layer = currentProject.settings.layers.find((l) => l.id === selectedLayer);
      if (layer) {
        nodes = nodes.filter((node: NetworkNode) => {
          return (typeof node.layer === 'string' && node.layer === layer.id) ||
                 (typeof node.layer === 'number' && node.layer === layer.position);
        });
      }
    }
    
    // Filter by active/inactive status
    if (!showInactive) {
      nodes = nodes.filter((node: NetworkNode) => node.activated);
    }
    
    return nodes;
  }, [networkState?.nodes, selectedLayer, currentProject?.settings?.layers, showInactive]);

  // Filter connections based on filtered nodes
  const filteredConnections = React.useMemo(() => {
    if (!networkState?.connections || !filteredNodes.length) return [];
    
    const nodeIds = new Set(filteredNodes.map((node: NetworkNode) => node.id));
    return networkState.connections.filter((conn) => 
      nodeIds.has(conn.fromNodeId) && nodeIds.has(conn.toNodeId)
    );
  }, [networkState?.connections, filteredNodes]);

  return (
    <div className={`relative w-full h-full ${className}`}>
      <NetworkVisualization
        nodes={filteredNodes}
        connections={filteredConnections}
        layers={currentProject?.settings?.layers || []}
        onNodeClick={onNodeClick}
        zoomLevel={zoomLevel}
        showLabels={showLabels}
        hideLabelBackground={!isMobile}
        className="w-full h-full"
      />
      
      {/* Network Stats Overlay */}
      <div className="absolute top-4 left-4 bg-white dark:bg-gray-800 bg-opacity-90 dark:bg-opacity-90 backdrop-blur-sm rounded-lg px-3 py-2 shadow-sm">
        <div className="text-xs text-gray-600 dark:text-gray-300">
          <div>Nodes: {filteredNodes.length}</div>
          <div>Connections: {filteredConnections.length}</div>
          <div>Zoom: {Math.round(zoomLevel * 100)}%</div>
        </div>
      </div>

      {/* Layer Info */}
      {selectedLayer && (
        <div className="absolute top-4 right-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg px-3 py-2">
          <div className="text-xs text-blue-800 dark:text-blue-300">
            Layer: {currentProject?.settings?.layers?.find((l) => l.id === selectedLayer)?.name || selectedLayer}
          </div>
        </div>
      )}
    </div>
  );
};

export default NetworkCanvas;
