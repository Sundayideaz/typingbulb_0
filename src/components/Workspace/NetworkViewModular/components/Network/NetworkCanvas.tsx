// Network Canvas Component - Based on the original NetworkVisualization architecture

import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Maximize2, Minimize2 } from 'lucide-react';
import { NetworkCanvasProps, NetworkNode, NetworkConnection } from '../../types/networkView.types';
import { useNetworkViewState } from '../../hooks/useNetworkViewState';
import { useResponsiveLayout } from '../../hooks/useResponsiveLayout';

export const NetworkCanvas: React.FC<NetworkCanvasProps> = ({
  className = '',
  nodes = [],
  connections = [],
  nodeSize = 20,
  onNodeClick,
  onNodeHover,
  onCanvasClick,
  zoomLevel = 1,
  showLabels = true,
  showConnections = true,
  showGrid = true,
  activationMode = 'single',
  hideLabelBackground = false,
  fontSize = 9,
  labelWidth = 70
}) => {
  const { state } = useNetworkViewState();
  const { isMobile } = useResponsiveLayout();
  const canvasRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [panOffset, setPanOffset] = useState({ x: 0, y: 0 });
  const [currentZoom, setCurrentZoom] = useState(zoomLevel);

  // Handle zoom with mouse wheel
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (!canvasRef.current?.contains(e.target as Element)) return;
      
      e.preventDefault();
      const delta = e.deltaY > 0 ? 0.9 : 1.1;
      const newZoom = Math.max(0.1, Math.min(3, currentZoom * delta));
      setCurrentZoom(newZoom);
    };

    document.addEventListener('wheel', handleWheel, { passive: false });
    return () => document.removeEventListener('wheel', handleWheel);
  }, [currentZoom]);

  // Handle pan with mouse drag
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return; // Only left mouse button
    
    setIsDragging(true);
    setDragStart({ x: e.clientX - panOffset.x, y: e.clientY - panOffset.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    
    setPanOffset({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Handle touch gestures for mobile
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      const touch = e.touches[0];
      setIsDragging(true);
      setDragStart({ x: touch.clientX - panOffset.x, y: touch.clientY - panOffset.y });
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 1 && isDragging) {
      e.preventDefault();
      const touch = e.touches[0];
      setPanOffset({
        x: touch.clientX - dragStart.x,
        y: touch.clientY - dragStart.y,
      });
    }
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  // Zoom controls
  const handleZoomIn = () => {
    const newZoom = Math.min(state.zoomLevel * 1.2, 3);
    actions.setZoomLevel(newZoom);
  };

  const handleZoomOut = () => {
    const newZoom = Math.max(state.zoomLevel / 1.2, 0.1);
    actions.setZoomLevel(newZoom);
  };

  const handleResetView = () => {
    actions.setZoomLevel(1);
    setPanOffset({ x: 0, y: 0 });
  };

  // Fullscreen toggle
  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      canvasRef.current?.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  // Listen for fullscreen changes
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Actual network rendering using SVG
  const renderNetwork = () => {
    // Get network data from state or props
    const networkData = state.networkData || {};
    const nodes = networkData.nodes || [];
    const connections = networkData.connections || [];
    
    // Calculate dimensions for the network
    const width = 1000;
    const height = 800;
    const nodeSize = 20; // Default node size
    
    // Calculate node positions if not already set
    const nodesWithPositions = nodes.map(node => ({
      ...node,
      x: node.x || Math.random() * width,
      y: node.y || Math.random() * height
    }));
    
    // Get color for node based on type
    const getNodeColor = (node) => {
      if (node.activated) {
        return node.type === 'sector' ? '#10b981' : '#3b82f6';
      }
      return node.type === 'sector' ? '#64748b' : '#94a3b8';
    };
    
    // Get node size based on type and importance
    const getNodeSize = (node) => {
      const baseSize = nodeSize;
      const typeMultiplier = node.type === 'sector' ? 1.5 : 1;
      const activationMultiplier = node.activated ? 1.2 : 1;
      return baseSize * typeMultiplier * activationMultiplier;
    };
    
    // Get node label
    const getNodeLabel = (node) => {
      return node.label || node.name || node.id;
    };
    
    return (
      <div 
        className="w-full h-full relative overflow-hidden"
        style={{
          transform: `scale(${state.zoomLevel}) translate(${panOffset.x}px, ${panOffset.y}px)`,
          transformOrigin: 'center center',
        }}
      >
        {/* Grid Background */}
        {state.showGrid && (
          <div 
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage: `
                linear-gradient(to right, #e2e8f0 1px, transparent 1px),
                linear-gradient(to bottom, #e2e8f0 1px, transparent 1px)
              `,
              backgroundSize: '20px 20px',
            }}
          />
        )}

        {/* Network Visualization */}
        <svg 
          className="absolute inset-0 w-full h-full" 
          viewBox={`0 0 ${width} ${height}`}
          preserveAspectRatio="xMidYMid meet"
        >
          {/* Definitions for gradients and markers */}
          <defs>
            <radialGradient id="node-gradient" cx="50%" cy="50%" r="50%" fx="50%" fy="50%">
              <stop offset="0%" stopColor="#fff" stopOpacity="0.1" />
              <stop offset="100%" stopColor="#000" stopOpacity="0.3" />
            </radialGradient>
            
            <marker
              id="arrow"
              viewBox="0 0 10 10"
              refX="5"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#94a3b8" />
            </marker>
          </defs>
          
          {/* Connections */}
          {state.showConnections && connections.map(connection => {
            const source = nodesWithPositions.find(n => n.id === connection.source);
            const target = nodesWithPositions.find(n => n.id === connection.target);
            
            if (!source || !target) return null;
            
            const isActive = connection.activated || 
              (source.activated && target.activated);
            
            return (
              <line
                key={connection.id}
                x1={source.x}
                y1={source.y}
                x2={target.x}
                y2={target.y}
                stroke={isActive ? '#8b5cf6' : '#94a3b8'}
                strokeWidth={isActive ? 2 : 1}
                opacity={isActive ? 0.8 : 0.4}
                strokeDasharray={connection.type === 'indirect' ? '5,5' : ''}
                markerEnd={connection.directed ? 'url(#arrow)' : ''}
              />
            );
          })}
          
          {/* Nodes */}
          {nodesWithPositions.map(node => {
            const nodeSize = getNodeSize(node);
            const color = getNodeColor(node);
            
            return (
              <g 
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                onClick={() => onNodeClick?.(node)}
                onMouseEnter={() => onNodeHover?.(node)}
                style={{ cursor: 'pointer' }}
              >
                {/* Node circle */}
                <circle
                  r={nodeSize}
                  fill={color}
                  stroke={node.activated ? '#fff' : '#64748b'}
                  strokeWidth={node.activated ? 2 : 1}
                  opacity={node.activated ? 1 : 0.7}
                />
                
                {/* Node highlight effect for activated nodes */}
                {node.activated && (
                  <circle
                    r={nodeSize * 1.2}
                    fill="none"
                    stroke={color}
                    strokeWidth="1"
                    opacity="0.5"
                  />
                )}
                
                {/* Node labels */}
                {state.showLabels && (
                  <text
                    textAnchor="middle"
                    dy="0.3em"
                    fontSize={nodeSize * 0.7}
                    fill={node.activated ? '#fff' : '#1e293b'}
                    fontWeight={node.activated ? 'bold' : 'normal'}
                  >
                    {getNodeLabel(node).substring(0, 4)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
        
        {/* Extended Node Labels (outside the nodes) */}
        {state.showLabels && (
          <div className="absolute inset-0 pointer-events-none">
            {nodesWithPositions.map(node => (
              <div 
                key={`label-${node.id}`}
                className={`absolute text-xs ${node.activated ? 'text-slate-800 dark:text-slate-200' : 'text-slate-600 dark:text-slate-400'} font-medium`}
                style={{ 
                  left: `${node.x + getNodeSize(node) + 5}px`, 
                  top: `${node.y - 10}px`,
                  opacity: node.activated ? 1 : 0.7,
                  maxWidth: '120px',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis'
                }}
              >
                {node.name}
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div 
      ref={canvasRef}
      className={`
        relative bg-slate-50 dark:bg-slate-900 overflow-hidden
        ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}
        ${isFullscreen ? 'fixed inset-0 z-50' : ''}
        ${className}
      `}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onCanvasClick?.(e);
        }
      }}
      data-testid="network-canvas"
    >
      {/* Network Visualization */}
      {renderNetwork()}

      {/* Floating Controls */}
      <div className="absolute top-4 right-4 flex flex-col space-y-2">
        {/* Zoom Controls */}
        <div className="bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-slate-200 dark:border-slate-700 p-1">
          <button
            onClick={handleZoomIn}
            className="block p-2 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
            title="Zoom In"
            data-testid="zoom-in-canvas"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            onClick={handleZoomOut}
            className="block p-2 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
            title="Zoom Out"
            data-testid="zoom-out-canvas"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            onClick={handleResetView}
            className="block p-2 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
            title="Reset View"
            data-testid="reset-view-canvas"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Fullscreen Toggle */}
        <div className="bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-slate-200 dark:border-slate-700 p-1">
          <button
            onClick={toggleFullscreen}
            className="block p-2 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded transition-colors"
            title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
            data-testid="fullscreen-toggle"
          >
            {isFullscreen ? (
              <Minimize2 className="w-4 h-4" />
            ) : (
              <Maximize2 className="w-4 h-4" />
            )}
          </button>
        </div>
      </div>

      {/* Zoom Level Indicator */}
      <div className="absolute bottom-4 left-4 bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-slate-200 dark:border-slate-700 px-3 py-2">
        <div className="text-xs text-slate-600 dark:text-slate-400">
          Zoom: {Math.round(state.zoomLevel * 100)}%
        </div>
      </div>

      {/* Mode Indicator */}
      <div className="absolute top-4 left-4 bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-slate-200 dark:border-slate-700 px-3 py-2">
        <div className="flex items-center space-x-2">
          <div className={`w-2 h-2 rounded-full ${state.mode === 'interactive' ? 'bg-green-400' : 'bg-blue-400'}`} />
          <div className="text-xs text-slate-600 dark:text-slate-400 capitalize">
            {state.mode} Mode
          </div>
        </div>
      </div>

      {/* Loading Overlay */}
      {state.isProcessing && (
        <div className="absolute inset-0 bg-white/50 dark:bg-slate-900/50 flex items-center justify-center">
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-slate-200 dark:border-slate-700 p-4">
            <div className="flex items-center space-x-3">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
              <div className="text-sm text-slate-600 dark:text-slate-400">
                Processing network...
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Touch Instructions */}
      {isMobile && !isDragging && (
        <div className="absolute bottom-4 right-4 bg-black/75 text-white text-xs px-2 py-1 rounded">
          Pinch to zoom • Drag to pan
        </div>
      )}
    </div>
  );
};

export default NetworkCanvas;
