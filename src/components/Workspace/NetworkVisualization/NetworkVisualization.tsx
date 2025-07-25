import React, { useRef, useState, useEffect, useMemo, useCallback } from 'react';
import * as d3 from 'd3';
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
}

export const NetworkVisualization: React.FC<NetworkVisualizationProps> = ({
  nodes,
  layers,
  visibleLayers,
  zoomLevel,
  showLabels,
  onNodeClick,
  onNodeDoubleClick,
  selectedNodeId
}) => {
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

  // Initialize zoom behavior
  useEffect(() => {
    if (!svgRef.current) return;
    
    const svg = d3.select(svgRef.current);
    
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 4])
      .on('zoom', (event: d3.D3ZoomEvent<SVGSVGElement, unknown>) => {
        setTransform({
          x: event.transform.x,
          y: event.transform.y,
          scale: event.transform.k
        });
      });
    
    svg.call(zoom);
    
    // Apply initial zoom level
    svg.call(zoom.transform, d3.zoomIdentity.scale(zoomLevel));
    
    return () => {
      svg.on('.zoom', null);
    };
  }, [zoomLevel]);

  // Update zoom when zoomLevel prop changes
  useEffect(() => {
    if (!svgRef.current) return;
    
    const svg = d3.select(svgRef.current);
    const zoom = d3.zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 4]);
    
    svg.transition()
      .duration(300)
      .call(zoom.transform, d3.zoomIdentity.scale(zoomLevel));
  }, [zoomLevel]);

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
                  r={isSelected ? 12 : 10}
                />
                
                {showLabels && node.name && (
                  <>
                    {/* Background rectangle for better readability */}
                    <rect
                      x={-60}
                      y={15}
                      width={120}
                      height={20}
                      rx={4}
                      className="node-label-background"
                    />
                    
                    {/* Node label */}
                    <text
                      className="node-label"
                      y={30}
                      filter="url(#text-outline)"
                    >
                      {node.name.length > 15 ? `${node.name.substring(0, 15)}...` : node.name}
                    </text>
                    
                    {/* Category label for activated nodes with category info */}
                    {node.activated && node.activationCategoryName && (
                      <>
                        <rect
                          x={-80}
                          y={40}
                          width={160}
                          height={18}
                          rx={3}
                          className="category-label-background"
                        />
                        <text
                          className="category-label"
                          y={53}
                          filter="url(#text-outline)"
                        >
                          {node.activationCategoryName.length > 25 ? `${node.activationCategoryName.substring(0, 25)}...` : node.activationCategoryName}
                        </text>
                        {/* Render second company name as a second row label if two companies are activated and this is a Company node */}
                        {node.name === 'Company' && node.activationCategoryName && Array.isArray(node.keywords) && node.keywords.length > 1 && (
                          <>
                            <rect
                              x={-80}
                              y={60}
                              width={160}
                              height={18}
                              rx={3}
                              className="category-label-background"
                            />
                            <text
                              className="category-label"
                              y={73}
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
