import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
// Zoom icons removed - zoom controls now handled by parent component
import { Node, Connection, Layer } from '../types';
import { useTheme } from '../contexts/ThemeContext';
import layerService from '../services/layerService';

interface NetworkVisualizationProps {
  nodes: Node[];
  connections: Connection[];
  layers?: Layer[];
  nodeSize?: number;
  onNodeClick?: (node: Node) => void;
  zoomLevel?: number;
  onZoomChange?: (zoomLevel: number) => void;
  showLabels?: boolean;
  activationMode?: 'single' | 'multiple';
  className?: string;
  hideLabelBackground?: boolean;
  // Enhanced responsive props to match desktop view
  fontSize?: number;
  labelWidth?: number;
  // Explicit dimensions for overlay-aware sizing
  width?: number;
  height?: number;
}

interface Transform {
  x: number;
  y: number;
  scale: number;
}

const NetworkVisualization: React.FC<NetworkVisualizationProps> = ({
  nodes,
  connections,
  layers,
  nodeSize = 9, // Ultra-refined minimal node size
  onNodeClick,
  zoomLevel = 1, // Zoom level controlled by parent component
  onZoomChange,
  showLabels = true, // TODO: Implement label visibility
  activationMode = 'single', // TODO: Implement activation mode
  className = '',
  hideLabelBackground = false,
  // Enhanced responsive props with defaults
  fontSize = 6,
  labelWidth = 70,
  // Explicit dimensions
  width,
  height
}) => {
  // Suppress unused variable warnings for props that may be used in future implementations
  void showLabels;
  void activationMode;
  void hideLabelBackground;
  void labelWidth;
  
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 300, height: 300 }); // Ultra-compact default, will be responsive
  const [transform, setTransform] = useState<Transform>({
    x: 0,
    y: 0,
    scale: zoomLevel // Initialize with the zoomLevel prop
  });
  
  // Sync external zoomLevel prop with internal transform state
  useEffect(() => {
    if (zoomLevel !== transform.scale) {
      setTransform(prev => ({
        ...prev,
        scale: zoomLevel
      }));
    }
  }, [zoomLevel, transform.scale]);
  
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const { theme } = useTheme();
  const [isInitialRender, setIsInitialRender] = useState(true);
  const [renderedNodesCount, setRenderedNodesCount] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  
  // Responsive node size based on canvas dimensions - ultra-compact (half size)
  const responsiveNodeSize = useMemo(() => {
    const baseWidth = Math.max(dimensions.width, 150);
    // Ultra-compact node sizing - always use minimum
    const scaledSize = 2; // Absolute minimum node radius
    console.log(`[NetworkVisualization] Node size: ${scaledSize}px (canvas: ${baseWidth}px)`);
    return scaledSize;
  }, [dimensions.width]);
  
  // Mouse event handlers for zoom and pan functionality
  const handleMouseDown = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
    if (e.button !== 0) return; // Only handle left mouse button
    e.preventDefault();
    setIsDragging(true);
    setDragStart({ x: e.clientX - transform.x, y: e.clientY - transform.y });
  }, [transform.x, transform.y]);

  const handleMouseMove = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
    if (!isDragging) return;
    e.preventDefault();
    const newX = e.clientX - dragStart.x;
    const newY = e.clientY - dragStart.y;
    setTransform(prev => ({ ...prev, x: newX, y: newY }));
  }, [isDragging, dragStart.x, dragStart.y]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  const handleWheel = useCallback((e: React.WheelEvent<SVGSVGElement>) => {
    e.preventDefault();
    
    // Get the mouse position relative to the SVG
    const rect = e.currentTarget.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;
    
    // Calculate zoom factor (negative deltaY means zoom in)
    const zoomFactor = e.deltaY > 0 ? 0.9 : 1.1;
    const newScale = Math.max(0.1, Math.min(3, transform.scale * zoomFactor));
    
    // Calculate new position to zoom towards mouse cursor
    const scaleChange = newScale / transform.scale;
    const newX = mouseX - (mouseX - transform.x) * scaleChange;
    const newY = mouseY - (mouseY - transform.y) * scaleChange;
    
    setTransform({
      x: newX,
      y: newY,
      scale: newScale
    });
    
    // Notify parent component of zoom change
    if (onZoomChange && newScale !== transform.scale) {
      onZoomChange(newScale);
    }
  }, [transform, onZoomChange]);

  // Suppress unused variable warnings - may be used for responsive features
  void isMobile;
  void nodeSize; // Using fixed minimum size instead
  void layers; // Hidden per user request
  
  // Professional color scheme for enterprise networks
  const getLayerColor = useCallback((layerId?: string | number) => {
    // For activated nodes, return the activated gradient
    if (layerId === -1) {
      return 'url(#activated-gradient)';
    }
    
    // Professional color palette - sophisticated and subtle
    const professionalColors = {
      primary: theme === 'dark' ? '#64748B' : '#475569',     // Slate - primary nodes
      secondary: theme === 'dark' ? '#6B7280' : '#4B5563',   // Gray - secondary nodes  
      accent: theme === 'dark' ? '#78716C' : '#57534E',      // Stone - accent nodes
      muted: theme === 'dark' ? '#71717A' : '#52525B',       // Zinc - muted nodes
      fallback: theme === 'dark' ? '#6B7280' : '#374151'     // Professional fallback
    };
    
    // Handle different layer ID types with sophisticated color mapping
    if (typeof layerId === 'string') {
      const layer = layerService.getLayer(layerId);
      if (layer) {
        // Use layer position to determine professional color
        const colorKeys = Object.keys(professionalColors);
        const colorIndex = (layer.position || 0) % (colorKeys.length - 1);
        return professionalColors[colorKeys[colorIndex] as keyof typeof professionalColors];
      }
    } else if (typeof layerId === 'number') {
      const layer = layerService.getLayerByPosition(layerId || 0);
      if (layer) {
        // Use position-based professional color selection
        const colorKeys = Object.keys(professionalColors);
        const colorIndex = layerId % (colorKeys.length - 1);
        return professionalColors[colorKeys[colorIndex] as keyof typeof professionalColors];
      }
    }
    
    // Sophisticated fallback color
    return professionalColors.fallback;
  }, [theme]);

  // Performance optimization: Only update dimensions when container size actually changes
  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        // Use actual container dimensions with very small minimum values for ultra-compact layout
        const newWidth = Math.max(rect.width, 150);
        const newHeight = Math.max(rect.height, 150);
        
        // Only update state if dimensions actually changed
        setDimensions(prev => {
          if (prev.width !== newWidth || prev.height !== newHeight) {
            return { width: newWidth, height: newHeight };
          }
          return prev;
        });
      }
    };
    
    // Initial update
    updateDimensions();
    
    // Set up resize observer
    const resizeObserver = new ResizeObserver(() => {
      // Use requestAnimationFrame to throttle updates
      window.requestAnimationFrame(() => {
        updateDimensions();
      });
    });
    
    if (containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }
    
    // Clean up
    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  // Mobile detection
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Calculate node positions based on layers using layerService
  const nodePositions = useMemo(() => {
    const positions = new Map<string, { x: number, y: number }>();
    const layerMap = new Map<string, Node[]>();
    const availableLayers = layerService.getLayers();
    
    // Group nodes by layer ID - only include nodes with valid layers
    nodes.forEach(node => {
      // Get the layer ID from the node, or find it by position if using legacy numeric layer
      let layerId: string | null = null;
      let validLayer = false;
      
      if (typeof node.layer === 'string') {
        // If node.layer is already a string ID, check if it's a valid layer
        const layer = layerService.getLayer(node.layer);
        if (layer) {
          layerId = node.layer;
          validLayer = true;
        }
      } else if (typeof node.layer === 'number') {
        // If node.layer is a number (legacy), try to find the layer by position
        const layerByPosition = layerService.getLayerByPosition(node.layer || 0);
        if (layerByPosition) {
          layerId = layerByPosition.id;
          validLayer = true;
        }
      }
      
      // Only add nodes with valid layers
      if (validLayer && layerId) {
        if (!layerMap.has(layerId)) {
          layerMap.set(layerId, []);
        }
        layerMap.get(layerId)?.push(node);
      } else {
        console.log(`Node ${node.id} (${node.name}) skipped - no valid layer assignment`);
      }
    });
    
    // Sort layers by their position using layerService
    const sortedLayers = Array.from(layerMap.keys()).sort((a, b) => {
      const layerA = availableLayers.find(l => l.id === a);
      const layerB = availableLayers.find(l => l.id === b);
      
      // Get positions for valid layers
      const posA = layerA?.position ?? 0;
      const posB = layerB?.position ?? 0;
      
      return posA - posB;
    });
    
    // Calculate positions for each node in each layer
    sortedLayers.forEach((layerId, layerIndex) => {
      const layerNodes = layerMap.get(layerId) || [];
      // Scale positioning based on canvas size - more compact for smaller canvases
      const layerWidth = dimensions.width * 0.85;
      const layerStartX = dimensions.width * 0.075;
      const layerSpacing = Math.min(120, dimensions.height / (sortedLayers.length + 1));
      const layerY = layerSpacing * (layerIndex + 1);
      
      layerNodes.forEach((node, nodeIndex) => {
        const nodeSpacing = layerWidth / (layerNodes.length + 1);
        const nodeX = layerStartX + nodeSpacing * (nodeIndex + 1);
        positions.set(node.id, { x: nodeX, y: layerY });
      });
    });
    
    return positions;
  }, [nodes, dimensions.width, dimensions.height]);

  // Handle node click
  const handleNodeClick = useCallback((node: Node) => {
    if (onNodeClick) {
      onNodeClick(node);
    }
  }, [onNodeClick]);


  // Performance optimization: Only update rendered nodes count when it changes
  useEffect(() => {
    const visibleNodesCount = nodes.filter(node => nodePositions.has(node.id)).length;
    setRenderedNodesCount(visibleNodesCount);
  }, [nodes, nodePositions]);

  // Performance optimization: Skip initial render if no nodes are positioned yet
  useEffect(() => {
    if (isInitialRender && renderedNodesCount > 0) {
      setIsInitialRender(false);
    }
  }, [isInitialRender, renderedNodesCount]);

  // Don't render anything until we have node positions
  if (isInitialRender && renderedNodesCount === 0) {
    return (
      <div className={`w-full h-full flex items-center justify-center ${className}`}>
        <div className="text-slate-400 dark:text-slate-600 animate-pulse">
          Initializing network visualization...
        </div>
      </div>
    );
  }

  // Check if layers exist in layerService - only render visualization if layers exist
  const availableLayers = layerService.getLayers();
  const hasLayers = availableLayers.length > 0;
  
  // Render a message when no layers exist (after all hooks are called)
  if (!hasLayers) {
    return (
      <div className={`flex items-center justify-center w-full h-full ${className}`}>
        <div className="text-center p-8 rounded-lg bg-slate-100 dark:bg-slate-800">
          <h3 className="text-lg font-medium mb-2">No Layers Available</h3>
          <p className="text-slate-600 dark:text-slate-400">
            Create a layer in the Layer Manager to start visualizing your network.
          </p>
        </div>
      </div>
    );
  }
  
  return (
    <div
      ref={containerRef}
      className={`relative flex flex-col overflow-hidden bg-slate-900 transition-all duration-500 ${className}`}
      style={{
        width: width ? `${width}px` : '100%',
        height: height ? `${height}px` : '100%',
        minHeight: '100%'
      }}
    >

      
      {/* Network visualization */}
      <svg
        ref={svgRef}
        className="network-visualization"
        width={width || '100%'}
        height={height || '100%'}
        preserveAspectRatio="xMidYMid meet"
        viewBox={`0 0 ${Math.max(dimensions.width, 1)} ${Math.max(dimensions.height, 1)}`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
      >
        {/* Definitions for filters and gradients */}
        <defs>
          {/* Professional subtle glow filter */}
          <filter id="glow" x="-80%" y="-80%" width="260%" height="260%">
            <feFlood floodColor={theme === 'dark' ? '#E2E8F0' : '#475569'} floodOpacity="0.4" result="floodFill" />
            <feComposite in="floodFill" in2="SourceAlpha" operator="in" result="coloredAlpha" />
            <feGaussianBlur in="coloredAlpha" stdDeviation="6" result="blur" />
            <feComponentTransfer in="blur" result="opacityAdjust">
              <feFuncA type="linear" slope="2.5" intercept="0" />
            </feComponentTransfer>
            <feMerge>
              <feMergeNode in="opacityAdjust" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          
          {/* Clean single-color blue gradient */}
          <radialGradient id="activated-gradient" cx="30%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#60A5FA" stopOpacity="1" />
            <stop offset="50%" stopColor="#3B82F6" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#1E40AF" stopOpacity="0.9" />
          </radialGradient>
          
          {/* Clean blue glow filter */}
          <filter id="activated-glow" x="-100%" y="-100%" width="300%" height="300%">
            <feFlood floodColor="#3B82F6" floodOpacity="0.7" result="blueGlow" />
            <feComposite in="blueGlow" in2="SourceAlpha" operator="in" result="coloredAlpha" />
            <feGaussianBlur in="coloredAlpha" stdDeviation="10" result="blur" />
            <feComponentTransfer in="blur" result="opacityAdjust">
              <feFuncA type="linear" slope="3" intercept="0" />
            </feComponentTransfer>
            <feMerge>
              <feMergeNode in="opacityAdjust" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          
          {/* Removed text outline filter for cleaner appearance */}
          
          {/* Dynamic gradients for layers */}
          {layerService.getLayers().map(layer => (
            <radialGradient 
              key={`gradient-${layer.id}`} 
              id={`gradient-${layer.id}`} 
              cx="0.5" 
              cy="0.5" 
              r="0.5" 
              fx="0.3" 
              fy="0.3"
            >
              <stop offset="0%" stopColor={layer.color} stopOpacity="0.8" />
              <stop offset="100%" stopColor={layer.color} stopOpacity="1" />
            </radialGradient>
          ))}
          
          <radialGradient id="activated-gradient" cx="0.5" cy="0.5" r="0.5" fx="0.3" fy="0.3">
            <stop offset="0%" stopColor={theme === 'dark' ? '#374151' : '#1F2937'} stopOpacity="1" />
            <stop offset="100%" stopColor={theme === 'dark' ? '#1F2937' : '#111827'} stopOpacity="1" />
          </radialGradient>
          
          {/* Special glow for activated nodes */}
          <filter id="activated-glow" x="-50%" y="-50%" width="200%" height="200%">
            <feFlood floodColor="#F97316" floodOpacity="0.7" result="floodFill" />
            <feComposite in="floodFill" in2="SourceAlpha" operator="in" result="coloredAlpha" />
            <feGaussianBlur in="coloredAlpha" stdDeviation="3" result="blur" />
            <feComponentTransfer in="blur" result="opacityAdjust">
              <feFuncA type="linear" slope="2.5" intercept="0" />
            </feComponentTransfer>
            <feMerge>
              <feMergeNode in="opacityAdjust" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        
        {/* Main group with transform for panning and zooming */}
        <g 
          transform={`translate(${transform.x}, ${transform.y}) scale(${transform.scale})`}
        >
          {/* Connections */}
          <g className="connections">
            {connections.map(connection => {
              const sourcePosition = nodePositions.get(connection.fromNodeId);
              const targetPosition = nodePositions.get(connection.toNodeId);
              
              if (!sourcePosition || !targetPosition) return null;
              
              // Calculate path
              const path = `M ${sourcePosition.x} ${sourcePosition.y} L ${targetPosition.x} ${targetPosition.y}`;
              
              return (
                <g key={`${connection.fromNodeId}-${connection.toNodeId}`}>
                  {/* Professional connection styling */}
                  <path
                    d={path}
                    fill="none"
                    stroke={theme === 'dark' ? '#475569' : '#64748B'}
                    strokeWidth="1.5"
                    strokeOpacity="0.3"
                    strokeDasharray={connection.activated ? "none" : "2,3"}
                    className="transition-all duration-700 ease-in-out"
                  />
                  {connection.activated && (
                    <>
                      <path
                        d={path}
                        fill="none"
                        stroke="#3B82F6"
                        strokeWidth="2.5"
                        strokeOpacity="0.8"
                        filter="url(#activated-glow)"
                        className="transition-all duration-500 ease-in-out"
                      />
                      
                      {/* Transparent flowing particles */}
                      <circle r="3" fill="#60A5FA" opacity="0.6">
                        <animateMotion dur="2s" repeatCount="indefinite" path={path} />
                        <animate attributeName="opacity" values="0;0.8;0" dur="2s" repeatCount="indefinite" />
                      </circle>
                      <circle r="2" fill="#93C5FD" opacity="0.4">
                        <animateMotion dur="2.5s" repeatCount="indefinite" path={path} begin="0.5s" />
                        <animate attributeName="opacity" values="0;0.6;0" dur="2.5s" repeatCount="indefinite" begin="0.5s" />
                      </circle>
                      <circle r="1.5" fill="#DBEAFE" opacity="0.3">
                        <animateMotion dur="3s" repeatCount="indefinite" path={path} begin="1s" />
                        <animate attributeName="opacity" values="0;0.4;0" dur="3s" repeatCount="indefinite" begin="1s" />
                      </circle>
                    </>
                  )}
                </g>
              );
            })}
          </g>

          {/* Nodes */}
          <g className="nodes">
            {nodes.map(node => {
              const position = nodePositions.get(node.id);
              if (!position) return null;
              
              return (
                <g
                  key={node.id}
                  className="cursor-pointer transition-all duration-300 touch-manipulation"
                  onClick={() => handleNodeClick(node)}
                  transform={`translate(${position.x}, ${position.y})`}
                >
                  {/* Drop shadow for depth */}
                  <circle
                    cx={2}
                    cy={2.5}
                    r={responsiveNodeSize + 1}
                    fill={theme === 'dark' ? 'rgba(0,0,0,0.4)' : 'rgba(0,0,0,0.15)'}
                    opacity="0.6"
                  />
                  <circle
                    cx={1}
                    cy={1.5}
                    r={responsiveNodeSize + 0.5}
                    fill={theme === 'dark' ? 'rgba(0,0,0,0.2)' : 'rgba(0,0,0,0.08)'}
                    opacity="0.8"
                  />
                  
                  {/* Node circle */}
                  <circle
                    cx={0}
                    cy={0}
                    r={responsiveNodeSize}
                    fill={node.activated ? 'url(#activated-gradient)' : getLayerColor(node.layer)}
                    className="node-circle"
                    filter={node.activated ? "url(#activated-glow)" : "url(#glow)"}
                    style={{
                      cursor: onNodeClick ? 'pointer' : 'default',
                      opacity: node.activated ? 1 : 0.85
                    }}
                    onClick={() => handleNodeClick(node)}
                  />
                  
                  {/* Professional glass highlight effect */}
                  <circle
                    cx={0}
                    cy={0}
                    r={responsiveNodeSize}
                    fill="none"
                    stroke={theme === 'dark' ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.4)'}
                    strokeWidth="1.5"
                    opacity="0.7"
                  />
                  
                  {/* Inner glass highlight */}
                  <circle
                    cx={-responsiveNodeSize * 0.3}
                    cy={-responsiveNodeSize * 0.3}
                    r={responsiveNodeSize * 0.4}
                    fill={theme === 'dark' ? 'rgba(255,255,255,0.1)' : 'rgba(255,255,255,0.6)'}
                    opacity="0.5"
                  />
                  
                  {/* Activation strength indicator */}
                  {node.activationStrength > 0 && (
                    <circle
                      cx={0}
                      cy={0}
                      r={responsiveNodeSize * 0.75 * node.activationStrength}
                      fill="none"
                      stroke="#ffffff"
                      strokeWidth="2"
                      opacity={0.6}
                      className="animate-pulse"
                    />
                  )}
                  
                  {/* No background for node labels as requested */}
                  
                  {/* Background for node label - hidden on mobile or when hideLabelBackground is true */}
                  {/* Removed background rectangles for cleaner look */}
                  
                  {/* Node label - enhanced with responsive sizing and text truncation */}
                  {showLabels && node.name && (
                    <text
                      x={0}
                      y={responsiveNodeSize + 15 + (fontSize / 2) + 2}
                      textAnchor="middle"
                      fill={theme === 'dark' ? '#ffffff' : '#1e293b'}
                      className="pointer-events-none"
                      style={{ 
                        fontSize: `${fontSize}px`, 
                        fontFamily: '"SF Pro Display", "Helvetica Neue", "Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", sans-serif',
                        fontWeight: '400',
                        letterSpacing: '-0.02em'
                      }}
                      dominantBaseline="middle"

                    >
                      {node.name.length > 15 ? `${node.name.substring(0, 15)}...` : node.name}
                    </text>
                  )}
                  
                  {/* Enhanced category labels for ALL activated nodes - matching desktop view */}
                  {showLabels && node.activated && node.activationCategoryName && node.activationCategoryName !== 'Unknown Category' && (() => {
                    // Skip Company node labels ONLY during sector searches (when Peers node has multiple companies AND Company node would show a different company)
                    if (node.name === 'Company') {
                      const peersNode = nodes.find(n => n.name === 'Peers' && n.activated && n.activationCategoryName);
                      const hasMultiplePeers = peersNode && peersNode.activationCategoryName && peersNode.activationCategoryName.includes(',');
                      
                      // Only skip Company label if:
                      // 1. Peers has multiple companies (sector search)
                      // 2. Company label is different from what user searched for (not the focus company)
                      if (hasMultiplePeers && peersNode.activationCategoryName) {
                        const companyInPeers = peersNode.activationCategoryName.split(',').map(c => c.trim()).includes(node.activationCategoryName);
                        if (companyInPeers) {
                          console.log('🧹 Skipping Company node label for sector search - company is already in Peers:', node.activationCategoryName);
                          return false; // Don't show Company label when it's already represented in Peers
                        }
                      }
                    }
                    return true; // Show label for individual company searches or when Company is not in Peers
                  })() && (
                    <>
                      {/* Removed category background for cleaner look */}
                      
                      {/* Category label text - responsive font size */}
                      <text
                        x={0}
                        y={responsiveNodeSize + 35 + (fontSize * 0.9 / 2) + 2}
                        textAnchor="middle"
                        fill="#ffffff"
                        className="pointer-events-none"
                        style={{ 
                          fontSize: `${fontSize * 0.9}px`, 
                          fontFamily: '"SF Pro Display", "Helvetica Neue", "Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", sans-serif',
                          fontWeight: '400',
                          letterSpacing: '-0.01em'
                        }}
                        dominantBaseline="middle"
  
                      >
                        {node.activationCategoryName.length > 25 ? `${node.activationCategoryName.substring(0, 25)}...` : node.activationCategoryName}
                      </text>
                      
                      {/* Multi-line support for Company nodes with multiple keywords - matching desktop view */}
                      {node.name === 'Company' && Array.isArray(node.keywords) && node.keywords.length > 1 && (
                        <>
                          {/* Removed keyword background for cleaner look */}
                          <text
                            x={0}
                            y={responsiveNodeSize + 55 + (fontSize * 0.9 / 2) + 2}
                            textAnchor="middle"
                            fill="#ffffff"
                            className="pointer-events-none"
                            style={{ 
                              fontSize: `${fontSize * 0.9}px`, 
                              fontFamily: '"SF Pro Display", "Helvetica Neue", "Inter", "system-ui", "-apple-system", "BlinkMacSystemFont", sans-serif',
                              fontWeight: '400',
                              letterSpacing: '-0.01em'
                            }}
                            dominantBaseline="middle"
      
                          >
                            {node.keywords[1].length > 25 ? `${node.keywords[1].substring(0, 25)}...` : node.keywords[1]}
                          </text>
                        </>
                      )}
                    </>
                  )}
                  
                  {/* No layer label inside nodes as requested */}
                </g>
              );
            })}
          </g>
          
          {/* Layer labels panel - HIDDEN per user request */}
        </g>
      </svg>
    </div>
  );
};

// Use React.memo to prevent unnecessary re-renders
export default React.memo(NetworkVisualization);
