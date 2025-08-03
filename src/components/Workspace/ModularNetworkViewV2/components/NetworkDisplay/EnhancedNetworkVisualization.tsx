import React, { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import { Node, Connection, Layer } from '../../../../../types';
import { useTheme } from '../../../../../contexts/ThemeContext';

interface EnhancedNetworkVisualizationProps {
  nodes: Node[];
  connections: Connection[];
  layers?: Layer[];
  nodeSize?: number;
  onNodeClick?: (node: Node) => void;
  zoomLevel?: number;
  showLabels?: boolean;
  className?: string;
  fontSize?: number;
  labelWidth?: number;
}

interface Transform {
  x: number;
  y: number;
  scale: number;
}

const EnhancedNetworkVisualization: React.FC<EnhancedNetworkVisualizationProps> = ({
  nodes,
  connections,
  layers,
  nodeSize = 24,
  onNodeClick,
  zoomLevel = 1,
  showLabels = true,
  className = '',
  fontSize = 11,
  labelWidth = 80
}) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const [transform, setTransform] = useState<Transform>({
    x: 0,
    y: 0,
    scale: 1
  });
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const { theme } = useTheme();

  // Sync external zoomLevel with internal transform
  useEffect(() => {
    if (zoomLevel !== transform.scale) {
      setTransform(prev => ({
        ...prev,
        scale: zoomLevel
      }));
    }
  }, [zoomLevel, transform.scale]);

  // Handle container resize
  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        const { width, height } = containerRef.current.getBoundingClientRect();
        setDimensions({ width, height });
      }
    };

    updateDimensions();
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  // Calculate node positions using force-directed layout
  const nodePositions = useMemo(() => {
    const positions = new Map<string, { x: number; y: number }>();
    const centerX = dimensions.width / 2;
    const centerY = dimensions.height / 2;
    const radius = Math.min(dimensions.width, dimensions.height) * 0.3;

    nodes.forEach((node, index) => {
      if (nodes.length === 1) {
        positions.set(node.id, { x: centerX, y: centerY });
      } else {
        const angle = (index / nodes.length) * 2 * Math.PI;
        const x = centerX + Math.cos(angle) * radius;
        const y = centerY + Math.sin(angle) * radius;
        positions.set(node.id, { x, y });
      }
    });

    return positions;
  }, [nodes, dimensions]);

  // Get connected nodes for hover effects
  const getConnectedNodes = useCallback((nodeId: string) => {
    const connected = new Set<string>();
    connections.forEach(conn => {
      if (conn.fromNodeId === nodeId) connected.add(conn.toNodeId);
      if (conn.toNodeId === nodeId) connected.add(conn.fromNodeId);
    });
    return connected;
  }, [connections]);

  // Enhanced node styling based on state
  const getNodeStyle = useCallback((node: Node, isHovered: boolean, isSelected: boolean, isConnected: boolean) => {
    const baseSize = nodeSize * transform.scale;
    const hoverScale = isHovered ? 1.3 : isConnected ? 1.1 : 1;
    const size = baseSize * hoverScale;

    let fill = '#6366f1'; // Default indigo
    let stroke = '#4f46e5';
    let strokeWidth = 2;

    if (node.activated) {
      fill = '#10b981'; // Emerald for activated
      stroke = '#059669';
    }

    if (isSelected) {
      stroke = '#f59e0b'; // Amber for selected
      strokeWidth = 3;
    }

    if (isHovered) {
      strokeWidth = 4;
    }

    return {
      fill,
      stroke,
      strokeWidth,
      size,
      filter: isHovered || isSelected ? 'url(#glow)' : undefined,
      opacity: hoveredNode && !isHovered && !isConnected ? 0.3 : 1
    };
  }, [nodeSize, transform.scale, hoveredNode]);

  // Enhanced connection styling
  const getConnectionStyle = useCallback((conn: Connection) => {
    const isHighlighted = hoveredNode && 
      (conn.fromNodeId === hoveredNode || conn.toNodeId === hoveredNode);
    
    return {
      stroke: isHighlighted ? '#f59e0b' : (theme === 'dark' ? '#6b7280' : '#9ca3af'),
      strokeWidth: isHighlighted ? 3 : 2,
      opacity: hoveredNode && !isHighlighted ? 0.2 : 0.6,
      filter: isHighlighted ? 'url(#connectionGlow)' : undefined
    };
  }, [hoveredNode, theme]);

  // Handle node interactions
  const handleNodeClick = useCallback((node: Node) => {
    setSelectedNode(node.id);
    onNodeClick?.(node);
  }, [onNodeClick]);

  const handleNodeMouseEnter = useCallback((nodeId: string) => {
    setHoveredNode(nodeId);
  }, []);

  const handleNodeMouseLeave = useCallback(() => {
    setHoveredNode(null);
  }, []);

  // Pan and zoom handlers
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    if (e.target === svgRef.current) {
      setIsDragging(true);
      setDragStart({ x: e.clientX - transform.x, y: e.clientY - transform.y });
    }
  }, [transform]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (isDragging) {
      setTransform(prev => ({
        ...prev,
        x: e.clientX - dragStart.x,
        y: e.clientY - dragStart.y
      }));
    }
  }, [isDragging, dragStart]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  return (
    <div 
      ref={containerRef}
      className={`relative w-full h-full overflow-hidden bg-gradient-to-br from-slate-50 to-slate-100 dark:from-gray-900 dark:to-gray-800 ${className}`}
      style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
    >
      <svg
        ref={svgRef}
        width={dimensions.width}
        height={dimensions.height}
        className="w-full h-full"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        {/* Enhanced Gradients and Filters */}
        <defs>
          {/* Node glow effect */}
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="4" result="coloredBlur"/>
            <feMerge> 
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>

          {/* Connection glow effect */}
          <filter id="connectionGlow" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
            <feMerge> 
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>

          {/* Glassmorphism gradient for nodes */}
          <radialGradient id="glassGradient" cx="30%" cy="30%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.3)" />
            <stop offset="100%" stopColor="rgba(255,255,255,0.1)" />
          </radialGradient>

          {/* Activated node gradient */}
          <radialGradient id="activatedGradient" cx="30%" cy="30%">
            <stop offset="0%" stopColor="#34d399" />
            <stop offset="100%" stopColor="#10b981" />
          </radialGradient>
        </defs>

        {/* Transform group for pan and zoom */}
        <g transform={`translate(${transform.x}, ${transform.y}) scale(${transform.scale})`}>
          {/* Render connections first (behind nodes) */}
          {connections.map((conn, index) => {
            const fromPos = nodePositions.get(conn.fromNodeId);
            const toPos = nodePositions.get(conn.toNodeId);
            
            if (!fromPos || !toPos) return null;

            const style = getConnectionStyle(conn);
            
            return (
              <g key={`connection-${index}`}>
                {/* Connection line with enhanced styling */}
                <line
                  x1={fromPos.x}
                  y1={fromPos.y}
                  x2={toPos.x}
                  y2={toPos.y}
                  stroke={style.stroke}
                  strokeWidth={style.strokeWidth}
                  opacity={style.opacity}
                  filter={style.filter}
                  className="transition-all duration-300 ease-in-out"
                />
                
                {/* Animated flow particles for highlighted connections */}
                {style.filter && (
                  <circle r="3" fill={style.stroke} opacity="0.8">
                    <animateMotion
                      dur="2s"
                      repeatCount="indefinite"
                      path={`M ${fromPos.x} ${fromPos.y} L ${toPos.x} ${toPos.y}`}
                    />
                  </circle>
                )}
              </g>
            );
          })}

          {/* Render nodes */}
          {nodes.map((node) => {
            const position = nodePositions.get(node.id);
            if (!position) return null;

            const isHovered = hoveredNode === node.id;
            const isSelected = selectedNode === node.id;
            const connectedNodes = getConnectedNodes(node.id);
            const isConnected = hoveredNode ? connectedNodes.has(hoveredNode) : false;
            const style = getNodeStyle(node, isHovered, isSelected, isConnected);

            return (
              <g 
                key={node.id}
                className="transition-all duration-300 ease-in-out cursor-pointer"
                onMouseEnter={() => handleNodeMouseEnter(node.id)}
                onMouseLeave={handleNodeMouseLeave}
                onClick={() => handleNodeClick(node)}
              >
                {/* Node shadow for depth */}
                <circle
                  cx={position.x + 2}
                  cy={position.y + 2}
                  r={style.size / 2}
                  fill="rgba(0,0,0,0.1)"
                  opacity={style.opacity}
                />
                
                {/* Main node circle */}
                <circle
                  cx={position.x}
                  cy={position.y}
                  r={style.size / 2}
                  fill={style.fill}
                  stroke={style.stroke}
                  strokeWidth={style.strokeWidth}
                  opacity={style.opacity}
                  filter={style.filter}
                  className="transition-all duration-300 ease-in-out"
                />
                
                {/* Glassmorphism overlay */}
                <circle
                  cx={position.x}
                  cy={position.y}
                  r={style.size / 2 - 2}
                  fill="url(#glassGradient)"
                  opacity={style.opacity}
                  pointerEvents="none"
                />

                {/* Node label */}
                {showLabels && (
                  <g opacity={style.opacity}>
                    {/* Label background with glassmorphism */}
                    <rect
                      x={position.x - labelWidth / 2}
                      y={position.y + style.size / 2 + 8}
                      width={labelWidth}
                      height={fontSize + 6}
                      fill="rgba(255,255,255,0.9)"
                      stroke="rgba(255,255,255,0.3)"
                      strokeWidth="1"
                      rx="6"
                      className="backdrop-blur-sm"
                    />
                    
                    {/* Label text */}
                    <text
                      x={position.x}
                      y={position.y + style.size / 2 + fontSize + 10}
                      textAnchor="middle"
                      fontSize={fontSize}
                      fill={theme === 'dark' ? '#1f2937' : '#374151'}
                      fontWeight="500"
                      className="pointer-events-none select-none"
                    >
                      {node.name.length > 12 ? `${node.name.substring(0, 12)}...` : node.name}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </g>
      </svg>

      {/* 3D Toggle Button (Coming Soon) */}
      <div className="absolute top-4 right-4">
        <button
          className="px-4 py-2 bg-gradient-to-r from-indigo-500 to-purple-600 text-white rounded-lg shadow-lg backdrop-blur-sm bg-opacity-90 hover:from-indigo-600 hover:to-purple-700 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
          disabled
          title="3D View - Coming Soon!"
        >
          <span className="text-sm font-medium">3D View</span>
          <span className="ml-2 text-xs opacity-75">Soon</span>
        </button>
      </div>

      {/* Enhanced network info overlay */}
      <div className="absolute bottom-4 left-4 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm rounded-xl px-4 py-3 shadow-lg border border-white/20 dark:border-gray-700/20">
        <div className="text-sm text-gray-700 dark:text-gray-300 space-y-1">
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-indigo-500 rounded-full"></div>
            <span>Nodes: {nodes.length}</span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-3 h-3 bg-gray-400 rounded-full"></div>
            <span>Connections: {connections.length}</span>
          </div>
          {hoveredNode && (
            <div className="flex items-center space-x-2 pt-1 border-t border-gray-200 dark:border-gray-600">
              <div className="w-3 h-3 bg-amber-500 rounded-full animate-pulse"></div>
              <span className="font-medium">Node Selected</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default EnhancedNetworkVisualization;
