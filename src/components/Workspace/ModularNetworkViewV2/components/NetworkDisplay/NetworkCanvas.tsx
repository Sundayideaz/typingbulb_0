import React, { useRef, useState } from 'react';
import NetworkVisualization from '../../../../NetworkVisualization';
import { NetworkState, Project } from '../../../../../types';

interface NetworkCanvasProps {
  networkState: NetworkState | null;
  currentProject: Project | null;
  onNodeClick: (node: NetworkState['nodes'][0]) => void;
  zoomLevel?: number;
  showLabels?: boolean;
  className?: string;
  selectedLayer?: number;
  showInactive?: boolean;
  isMobileView?: boolean;
  // Overlay state for responsive sizing
  overlayOpen?: boolean;
  overlayWidth?: number;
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
  isMobileView = false,
  overlayOpen = false,
  overlayWidth = 400,
}) => {
  const [currentZoom, setCurrentZoom] = useState(zoomLevel);
  const [viewportDimensions, setViewportDimensions] = useState({ width: 0, height: 0 });
  const networkContainerRef = useRef<HTMLDivElement>(null);
  
  // Dynamic viewport sizing and responsive breakpoints
  React.useEffect(() => {
    const updateDimensions = () => {
      setViewportDimensions({
        width: window.innerWidth,
        height: window.innerHeight
      });
    };
    
    // Initial measurement
    updateDimensions();
    
    // Listen for resize events
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);
  
  // Calculate available width for network canvas (accounting for overlay)
  const availableWidth = overlayOpen && !isMobileView 
    ? Math.max(viewportDimensions.width - overlayWidth - 320, 400) // Account for overlay + left panel, min 400px
    : viewportDimensions.width;
  
  // Calculate available height (accounting for toolbar and metrics)
  const availableHeight = isMobileView 
    ? viewportDimensions.height - 60 // Mobile: toolbar only
    : viewportDimensions.height - 120; // Desktop: toolbar + metrics
  
  // Calculate responsive font size based on project setting and screen size
  const responsiveFontSize = React.useMemo(() => {
    // Get base font size from project settings (default: 6)
    const projectFontSize = currentProject?.settings?.fontSize || 6;
    
    if (isMobileView) {
      // Mobile uses 2/3 of the project font size
      return Math.max(2, Math.round(projectFontSize * 0.67));
    }
    
    // Desktop: Scale project font size based on available space
    const widthFactor = availableWidth / 1200; // Base width for scaling
    const heightFactor = availableHeight / 800; // Base height for scaling
    const combinedFactor = Math.min(widthFactor, heightFactor); // Use the more constraining dimension
    const scaledSize = Math.max(2, Math.min(projectFontSize * 2, projectFontSize * combinedFactor));
    
    return Math.round(scaledSize);
  }, [availableWidth, availableHeight, isMobileView, currentProject?.settings?.fontSize]);
  
  // Calculate responsive label width
  const responsiveLabelWidth = React.useMemo(() => {
    const baseWidth = 70;
    const widthFactor = availableWidth / 1200;
    return Math.max(50, Math.min(100, baseWidth * widthFactor));
  }, [availableWidth]);
  
  // Sync currentZoom with zoomLevel prop changes
  React.useEffect(() => {
    setCurrentZoom(zoomLevel);
  }, [zoomLevel]);
  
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
    <div className={`relative w-full h-full ${className}`} ref={networkContainerRef}>
      <NetworkVisualization
        key="network-visualization"
        nodes={filteredNodes}
        connections={filteredConnections}
        layers={currentProject?.settings?.layers || []}
        onNodeClick={onNodeClick}
        zoomLevel={currentZoom}
        onZoomChange={setCurrentZoom}
        showLabels={showLabels}
        fontSize={responsiveFontSize}
        labelWidth={responsiveLabelWidth}
        width={availableWidth}
        height={availableHeight}
        className=""
      />
      
      {/* Network Metrics Dashboard - HIDDEN per user request */}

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
