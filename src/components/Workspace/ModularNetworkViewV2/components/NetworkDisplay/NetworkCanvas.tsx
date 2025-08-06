import React, { useRef, useState } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Target } from 'lucide-react';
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
}) => {
  const [currentZoom, setCurrentZoom] = useState(zoomLevel);
  const [centerKey, setCenterKey] = useState(0);
  const networkContainerRef = useRef<HTMLDivElement>(null);
  
  // Working zoom handlers that dispatch wheel events
  const handleZoomIn = () => {
    const container = networkContainerRef.current;
    if (container) {
      const svgElement = container.querySelector('svg');
      if (svgElement) {
        const rect = svgElement.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        
        const wheelEvent = new WheelEvent('wheel', {
          deltaY: -100, // Negative for zoom in
          clientX: centerX,
          clientY: centerY,
          bubbles: true,
          cancelable: true
        });
        
        svgElement.dispatchEvent(wheelEvent);
        setCurrentZoom(prev => Math.min(prev * 1.2, 4));
      }
    }
  };
  
  const handleZoomOut = () => {
    const container = networkContainerRef.current;
    if (container) {
      const svgElement = container.querySelector('svg');
      if (svgElement) {
        const rect = svgElement.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;
        
        const wheelEvent = new WheelEvent('wheel', {
          deltaY: 100, // Positive for zoom out
          clientX: centerX,
          clientY: centerY,
          bubbles: true,
          cancelable: true
        });
        
        svgElement.dispatchEvent(wheelEvent);
        setCurrentZoom(prev => Math.max(prev / 1.2, 0.1));
      }
    }
  };
  
  const handleResetZoom = () => {
    const container = networkContainerRef.current;
    if (container) {
      const svgElement = container.querySelector('svg');
      if (svgElement) {
        // Reset by setting zoom to 1 and refreshing the component
        setCurrentZoom(1);
        // Force re-render by updating key
        setTimeout(() => {
          const rect = svgElement.getBoundingClientRect();
          const centerX = rect.left + rect.width / 2;
          const centerY = rect.top + rect.height / 2;
          
          // Dispatch reset events
          for (let i = 0; i < 5; i++) {
            const wheelEvent = new WheelEvent('wheel', {
              deltaY: 0,
              clientX: centerX,
              clientY: centerY,
              bubbles: true,
              cancelable: true
            });
            svgElement.dispatchEvent(wheelEvent);
          }
        }, 100);
      }
    }
  };
  
  const handleCenterNetwork = () => {
    // Force re-render of NetworkVisualization to center it
    setCenterKey(prev => prev + 1);
  };
  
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
        key={`network-${centerKey}`}
        nodes={filteredNodes}
        connections={filteredConnections}
        layers={currentProject?.settings?.layers || []}
        onNodeClick={onNodeClick}
        zoomLevel={currentZoom}
        showLabels={showLabels}
        className="w-full h-full"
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

      {/* Modern Zoom Controls - Glass Morphism Design */}
      <div 
        className={`fixed right-6 flex flex-col ${isMobileView ? 'gap-1.5' : 'gap-2'} bg-white/80 dark:bg-slate-900/80 backdrop-blur-xl rounded-2xl shadow-2xl border border-slate-200/50 dark:border-slate-700/50 ${isMobileView ? 'p-2.5' : 'p-4'} z-[9999]`}
        style={{
          top: '350px',
          zIndex: 9999
        }}
      >
        {/* Zoom In */}
        <button
          onClick={handleZoomIn}
          className={`group relative ${isMobileView ? 'p-2.5' : 'p-3'} text-slate-700 dark:text-slate-300 hover:text-white rounded-xl transition-all duration-300 touch-manipulation overflow-hidden`}
          title="Zoom In"
        >
          <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-blue-600 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-xl"></div>
          <div className="absolute inset-0 bg-blue-500/10 group-hover:bg-transparent transition-colors duration-300 rounded-xl"></div>
          <ZoomIn className={`relative z-10 ${isMobileView ? 'w-4 h-4' : 'w-5 h-5'} transition-transform duration-200 group-hover:scale-110`} />
        </button>

        {/* Zoom Level Display */}
        <div className="relative px-3 py-2 text-xs font-bold text-slate-700 dark:text-slate-300 text-center bg-gradient-to-r from-slate-100/80 to-slate-200/80 dark:from-slate-800/80 dark:to-slate-700/80 rounded-lg border border-slate-200/50 dark:border-slate-600/50 backdrop-blur-sm">
          <div className="absolute inset-0 bg-gradient-to-r from-blue-500/5 to-purple-500/5 rounded-lg"></div>
          <span className="relative z-10">{Math.round(currentZoom * 100)}%</span>
        </div>

        {/* Zoom Out */}
        <button
          onClick={handleZoomOut}
          className={`${isMobileView ? 'p-2' : 'p-3'} text-gray-800 dark:text-gray-100 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-lg transition-all duration-200 touch-manipulation border border-transparent hover:border-blue-200 dark:hover:border-blue-700 font-medium`}
          title="Zoom Out"
        >
          <ZoomOut className={`${isMobileView ? 'w-3.5 h-3.5' : 'w-5 h-5'}`} />
        </button>

        {/* Reset Zoom */}
        <button
          onClick={handleResetZoom}
          className={`${isMobileView ? 'p-1.5' : 'p-3'} text-gray-800 dark:text-gray-100 hover:text-green-600 dark:hover:text-green-400 hover:bg-green-50 dark:hover:bg-green-900/30 rounded-lg transition-all duration-200 touch-manipulation border border-transparent hover:border-green-200 dark:hover:border-green-700 font-medium`}
          title="Reset Zoom"
        >
          <RotateCcw className={`${isMobileView ? 'w-3.5 h-3.5' : 'w-5 h-5'}`} />
        </button>

        {/* Center Network */}
        <button
          onClick={handleCenterNetwork}
          className={`${isMobileView ? 'p-1.5' : 'p-3'} text-gray-800 dark:text-gray-100 hover:text-purple-600 dark:hover:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-900/30 rounded-lg transition-all duration-200 touch-manipulation border border-transparent hover:border-purple-200 dark:hover:border-purple-700 font-medium`}
          title="Center Network"
        >
          <Target className={`${isMobileView ? 'w-3.5 h-3.5' : 'w-5 h-5'}`} />
        </button>
      </div>
    </div>
  );
};
