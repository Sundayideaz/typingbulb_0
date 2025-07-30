import React, { useRef, useState, useEffect, useMemo, useCallback } from 'react';
import { Node } from '../../../types';
import { Layer } from '../../../services/layerService';
import './NetworkVisualization.css';

interface NetworkVisualizationProps {
  nodes: Node[];
  layers: Layer[];
  visibleLayers: string[];
  zoomLevel: number;
  showLabels: boolean;
  onNodeClick: (node: Node) => void;
  onNodeDoubleClick?: (node: Node) => void;
  selectedNodeId?: string;
  // Responsive sizing props for mobile auto-shrinking
  nodeRadius?: number;
  fontSize?: number;
  labelWidth?: number;
  hideLabelBackground?: boolean; // Allow hiding label backgrounds
}

export const NetworkVisualization: React.FC<NetworkVisualizationProps> = ({
  nodes,
  layers,
  visibleLayers,
  zoomLevel,
  showLabels,
  onNodeClick,
  onNodeDoubleClick,
  selectedNodeId,
  // Responsive sizing props with defaults
  nodeRadius = 10,
  fontSize = 14,
  labelWidth = 120,
  hideLabelBackground = false
}) => {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });

  // Filter nodes by visible layers
  const visibleNodes = useMemo(() => {
    if (!nodes || !layers || !visibleLayers) return [];
    
    return nodes.filter(node => {
      // Handle both string-based layerId and legacy numeric layer position
      const nodeLayerId = typeof node.layer === 'string' 
        ? node.layer 
        : layers.find(l => l.position === node.layer)?.id;
      
      return nodeLayerId && visibleLayers.includes(nodeLayerId);
    });
  }, [nodes, layers, visibleLayers]);

  // Calculate node positions based on layers
  const nodePositions = useMemo(() => {
    if (!visibleNodes || !layers) return new Map();
    
    const positions = new Map();
    const layerMap = new Map(layers.map(layer => [layer.id, layer]));
    
    visibleNodes.forEach(node => {
      // Find the layer for this node
      let layer;
      if (typeof node.layer === 'string') {
        layer = layerMap.get(node.layer);
      } else {
        layer = layers.find(l => l.position === node.layer);
      }
      
      if (!layer) return;
      
      // Calculate position based on layer
      const layerPosition = layer.position || 0;
      const layerNodeCount = visibleNodes.filter(n => {
        if (typeof n.layer === 'string') {
          return n.layer === layer.id;
        } else {
          return n.layer === layer.position;
        }
      }).length;
      
      // Calculate node index within its layer
      let nodeIndex = 0;
      visibleNodes.forEach((n, idx) => {
        if ((typeof n.layer === 'string' && n.layer === layer.id) || 
            (typeof n.layer === 'number' && n.layer === layer.position)) {
          if (n.id === node.id) {
            nodeIndex = idx;
          }
        }
      });
      
      // Calculate x and y positions
      const x = dimensions.width * 0.5 + (layerPosition - 2) * 200; // Center layer 2
      const y = dimensions.height * 0.5 + (nodeIndex - layerNodeCount / 2) * 80;
      
      positions.set(node.id, { x, y });
    });
    
    return positions;
  }, [visibleNodes, layers, dimensions]);

  // Update dimensions when container size changes
  useEffect(() => {
    if (!containerRef.current) return;
    
    const resizeObserver = new ResizeObserver(entries => {
      if (entries[0]) {
        const { width, height } = entries[0].contentRect;
        setDimensions({ width, height });
      }
    });
    
    resizeObserver.observe(containerRef.current);
    
    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  // Initialize custom zoom behavior without passive event listeners
  useEffect(() => {
    if (!svgRef.current) return;
    
    const svgElement = svgRef.current;
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
    let lastDistance = 0;
    
    // Custom wheel zoom handler
    const wheelHandler = (event: WheelEvent) => {
      if (event.ctrlKey) return; // Allow browser zoom with Ctrl+wheel
      try {
        event.preventDefault();
      } catch {
        // Ignore preventDefault error in passive event listeners
      }
      
      const rect = svgElement.getBoundingClientRect();
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      
      const scaleFactor = event.deltaY > 0 ? 0.9 : 1.1;
      const newScale = Math.max(0.1, Math.min(4, transform.scale * scaleFactor));
      
      // Calculate new position to zoom towards mouse position
      const mouseX = event.clientX - rect.left;
      const mouseY = event.clientY - rect.top;
      
      const newX = transform.x - (mouseX - centerX) * (newScale - transform.scale) / transform.scale;
      const newY = transform.y - (mouseY - centerY) * (newScale - transform.scale) / transform.scale;
      
      setTransform({
        x: newX,
        y: newY,
        scale: newScale
      });
    };
    
    // Custom mouse drag handlers
    const mouseDownHandler = (event: MouseEvent) => {
      if (event.button !== 0) return; // Only left mouse button
      event.preventDefault();
      isDragging = true;
      lastX = event.clientX;
      lastY = event.clientY;
      svgElement.style.cursor = 'grabbing';
    };
    
    const mouseMoveHandler = (event: MouseEvent) => {
      if (!isDragging) return;
      event.preventDefault();
      
      const deltaX = event.clientX - lastX;
      const deltaY = event.clientY - lastY;
      
      setTransform(prev => ({
        x: prev.x + deltaX,
        y: prev.y + deltaY,
        scale: prev.scale
      }));
      
      lastX = event.clientX;
      lastY = event.clientY;
    };
    
    const mouseUpHandler = (event: MouseEvent) => {
      if (isDragging) {
        event.preventDefault();
        isDragging = false;
        svgElement.style.cursor = 'grab';
      }
    };
    
    // Custom touch handlers for mobile
    const touchStartHandler = (event: TouchEvent) => {
      // Don't call preventDefault() here as it's often blocked by passive listeners
      // Instead, handle the event without trying to prevent default behavior
      
      if (event.touches.length === 1) {
        // Single touch - start dragging
        isDragging = true;
        lastX = event.touches[0].clientX;
        lastY = event.touches[0].clientY;
      } else if (event.touches.length === 2) {
        // Two touches - start pinch zoom
        isDragging = false;
        const touch1 = event.touches[0];
        const touch2 = event.touches[1];
        lastDistance = Math.sqrt(
          Math.pow(touch2.clientX - touch1.clientX, 2) +
          Math.pow(touch2.clientY - touch1.clientY, 2)
        );
      }
    };
    
    const touchMoveHandler = (event: TouchEvent) => {
      // Handle the event without trying to prevent default behavior
      // This avoids passive event listener errors
      
      if (event.touches.length === 1 && isDragging) {
        // Single touch drag
        const deltaX = event.touches[0].clientX - lastX;
        const deltaY = event.touches[0].clientY - lastY;
        
        setTransform(prev => ({
          x: prev.x + deltaX,
          y: prev.y + deltaY,
          scale: prev.scale
        }));
        
        lastX = event.touches[0].clientX;
        lastY = event.touches[0].clientY;
      } else if (event.touches.length === 2) {
        // Two touch pinch zoom
        const touch1 = event.touches[0];
        const touch2 = event.touches[1];
        const currentDistance = Math.sqrt(
          Math.pow(touch2.clientX - touch1.clientX, 2) +
          Math.pow(touch2.clientY - touch1.clientY, 2)
        );
        
        if (lastDistance > 0) {
          const scaleFactor = currentDistance / lastDistance;
          const newScale = Math.max(0.1, Math.min(4, transform.scale * scaleFactor));
          
          setTransform(prev => ({
            ...prev,
            scale: newScale
          }));
        }
        
        lastDistance = currentDistance;
      }
    };
    
    const touchEndHandler = () => {
      // No need to call preventDefault() here
      isDragging = false;
      lastDistance = 0;
    };
    
    // Add mouse event listeners with non-passive option
    svgElement.addEventListener('wheel', wheelHandler, { passive: false });
    svgElement.addEventListener('mousedown', mouseDownHandler, { passive: false });
    svgElement.addEventListener('mousemove', mouseMoveHandler, { passive: false });
    svgElement.addEventListener('mouseup', mouseUpHandler, { passive: false });
    svgElement.addEventListener('mouseleave', mouseUpHandler, { passive: false });
    
    // Add touch event listeners - accept passive behavior for better performance
    // This avoids the console warnings about preventDefault in passive listeners
    svgElement.addEventListener('touchstart', touchStartHandler);
    svgElement.addEventListener('touchmove', touchMoveHandler);
    svgElement.addEventListener('touchend', touchEndHandler);
    
    // Set initial cursor
    svgElement.style.cursor = 'grab';
    
    // Apply initial zoom level
    setTransform(prev => ({ ...prev, scale: zoomLevel }));
    
    return () => {
      svgElement.removeEventListener('wheel', wheelHandler);
      svgElement.removeEventListener('mousedown', mouseDownHandler);
      svgElement.removeEventListener('mousemove', mouseMoveHandler);
      svgElement.removeEventListener('mouseup', mouseUpHandler);
      svgElement.removeEventListener('mouseleave', mouseUpHandler);
      svgElement.removeEventListener('touchstart', touchStartHandler);
      svgElement.removeEventListener('touchmove', touchMoveHandler);
      svgElement.removeEventListener('touchend', touchEndHandler);
      svgElement.style.cursor = '';
    };
  }, [zoomLevel, transform.scale, transform.x, transform.y]);

  // Zoom level is now handled by the custom zoom implementation above

  // Handle node click
  const handleNodeClick = useCallback((node: Node) => {
    onNodeClick(node);
  }, [onNodeClick]);

  // Handle node double click
  const handleNodeDoubleClick = useCallback((node: Node) => {
    if (onNodeDoubleClick) {
      onNodeDoubleClick(node);
    }
  }, [onNodeDoubleClick]);

  // Create SVG filter for text outline
  const svgFilter = useMemo(() => {
    return (
      <defs>
        <filter id="text-outline" x="-50%" y="-50%" width="200%" height="200%">
          <feFlood floodColor="white" result="outside-color" />
          <feMorphology in="SourceAlpha" operator="dilate" radius="1" result="expanded" />
          <feComposite in="outside-color" in2="expanded" operator="in" result="text-outline" />
          <feComposite in="SourceGraphic" in2="text-outline" operator="over" />
        </filter>
      </defs>
    );
  }, []);

  return (
    <div ref={containerRef} className="network-visualization">
      <svg ref={svgRef} width="100%" height="100%">
        
        {svgFilter}
        <g
          transform={`translate(${transform.x}, ${transform.y}) scale(${transform.scale})`}
          className="network-container"
        >
          {/* Draw connections between nodes */}
          {visibleNodes.map(node => {
            // Skip nodes without valid positions
            if (!nodePositions.has(node.id)) return null;
            
            // Draw connections to other nodes
            const sourcePos = nodePositions.get(node.id);
            
            // For simplicity, we'll connect nodes to the next layer
            // In a real implementation, you'd use actual connection data
            return visibleNodes.map(targetNode => {
              // Skip self-connections
              if (targetNode.id === node.id) return null;
              
              // Skip nodes without valid positions
              if (!nodePositions.has(targetNode.id)) return null;
              
              const targetPos = nodePositions.get(targetNode.id);
              
              // Only connect to nodes in adjacent layers
              const sourceLayer = typeof node.layer === 'string' 
                ? layers.find(l => l.id === node.layer)?.position 
                : node.layer;
              
              const targetLayer = typeof targetNode.layer === 'string'
                ? layers.find(l => l.id === targetNode.layer)?.position
                : targetNode.layer;
              
              if (!sourceLayer || !targetLayer || Math.abs(sourceLayer - targetLayer) !== 1) {
                return null;
              }
              
              return (
                <line
                  key={`${node.id}-${targetNode.id}`}
                  x1={sourcePos.x}
                  y1={sourcePos.y}
                  x2={targetPos.x}
                  y2={targetPos.y}
                  className={`node-connection ${
                    node.activated && targetNode.activated ? 'active' : 'inactive'
                  }`}
                />
              );
            });
          })}
          
          {/* Draw nodes */}
          {visibleNodes.map(node => {
            // Skip nodes without valid positions
            if (!nodePositions.has(node.id)) return null;
            
            const { x, y } = nodePositions.get(node.id);
            const isSelected = node.id === selectedNodeId;
            
            if (node.name === 'Company') {
              console.log('[NetworkVisualization] Company node:', node);
              if (node.activated) {
                console.log('[NetworkVisualization] Company node is activated. activationCategoryName:', node.activationCategoryName, 'keywords:', node.keywords);
              }
            }
            return (
              <g
                key={node.id}
                className={`node-group ${node.activated ? 'active' : 'inactive'} ${isSelected ? 'selected' : ''}`}
                transform={`translate(${x}, ${y})`}
                onClick={() => handleNodeClick(node)}
                onDoubleClick={() => handleNodeDoubleClick(node)}
              >
                <circle
                  className="node-circle"
                  r={isSelected ? nodeRadius + 2 : nodeRadius}
                />
                
                {showLabels && node.name && (
                  <>
                    {/* Background rectangle for better readability - responsive */}
                    {!(isMobile || hideLabelBackground) && (
                      <rect
                        x={-labelWidth / 2}
                        y={15}
                        width={labelWidth}
                        height={Math.max(16, fontSize + 4)}
                        rx={4}
                        className="node-label-background"
                      />
                    )}
                    
                    {/* Node label - responsive font size */}
                    <text
                      className="node-label"
                      y={30}
                      fontSize={fontSize}
                      filter="url(#text-outline)"
                    >
                      {node.name.length > 15 ? `${node.name.substring(0, 15)}...` : node.name}
                    </text>
                    
                    {/* Category label for activated nodes with category info */}
                    {node.activated && node.activationCategoryName && (
                      <>
                        <rect
                          x={-labelWidth * 0.67}
                          y={40}
                          width={labelWidth * 1.33}
                          height={Math.max(16, fontSize + 2)}
                          rx={3}
                          className="category-label-background"
                        />
                        <text
                          className="category-label"
                          y={53}
                          fontSize={fontSize * 0.9}
                          filter="url(#text-outline)"
                        >
                          {node.activationCategoryName.length > 25 ? `${node.activationCategoryName.substring(0, 25)}...` : node.activationCategoryName}
                        </text>
                        {/* Render second company name as a second row label if two companies are activated and this is a Company node */}
                        {node.name === 'Company' && node.activationCategoryName && Array.isArray(node.keywords) && node.keywords.length > 1 && (
                          <>
                            <rect
                              x={-labelWidth * 0.67}
                              y={60}
                              width={labelWidth * 1.33}
                              height={Math.max(16, fontSize + 2)}
                              rx={3}
                              className="category-label-background"
                            />
                            <text
                              className="category-label"
                              y={73}
                              fontSize={fontSize * 0.9}
                              filter="url(#text-outline)"
                            >
                              {node.keywords[1].length > 25 ? `${node.keywords[1].substring(0, 25)}...` : node.keywords[1]}
                            </text>
                          </>
                        )}
                      </>
                    )}
                  </>
                )}
              </g>
            );
          })}
        </g>
      </svg>
    </div>
  );
};

export default NetworkVisualization;
