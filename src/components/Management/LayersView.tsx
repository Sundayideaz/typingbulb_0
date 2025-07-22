import React, { useMemo, useState, useEffect } from 'react';
import { Plus, Layers, Trash2 } from 'lucide-react';
import { useProjectManager } from '../../hooks/useProjectManager';
import layerService, { Layer } from '../../services/layerService';
import { Node } from '../../types';

const LayersView: React.FC = () => {
  const { currentProject } = useProjectManager();
  const [layers, setLayers] = useState<Layer[]>([]);
  const [layersWithNodes, setLayersWithNodes] = useState<Layer[]>([]);

  // Memoize nodes to avoid dependency changes on every render
  const nodes = useMemo(() => {
    return currentProject?.networkState?.nodes ?? [];
  }, [currentProject?.networkState?.nodes]);
  
  // Subscribe to layer service changes
  useEffect(() => {
    // Initial load of layers from service
    const serviceLayers = layerService.getLayers();
    setLayers(serviceLayers);
    
    // Calculate layers with nodes
    updateLayersWithNodes(serviceLayers, nodes);
    
    // Subscribe to layer changes
    const unsubscribe = layerService.subscribe(event => {
      console.log('📢 LayersView: Received layer event:', event.type);
      setLayers(event.layers);
      updateLayersWithNodes(event.layers, nodes);
    });
    
    // Cleanup subscription
    return () => unsubscribe();
  }, [nodes]);
  
  // Function to update layers with nodes
  const updateLayersWithNodes = (currentLayers: Layer[], currentNodes: Node[]) => {
    // Extract unique layer IDs from nodes, handling both string IDs and legacy numeric positions
    const layerIds = new Set<string>();
    
    currentNodes.forEach((node: Node) => {
      if (typeof node.layer === 'string') {
        layerIds.add(node.layer);
      } else if (typeof node.layer === 'number') {
        // Find corresponding layer ID for numeric position
        const layer = currentLayers.find(l => l.position === node.layer);
        if (layer) {
          layerIds.add(layer.id);
        }
      }
    });
    
    // Get layers that have nodes assigned to them
    const layersWithNodesResult = currentLayers
      .filter(layer => layerIds.has(layer.id))
      .sort((a: Layer, b: Layer) => a.position - b.position);
      
    setLayersWithNodes(layersWithNodesResult);
  };

  const handleAddLayer = async () => {
    // Get current layers from the service
    const currentLayers = layerService.getLayers();
    
    // Create a new layer with a random color
    const newLayer: Layer = {
      id: crypto.randomUUID(),
      name: `Layer ${currentLayers.length}`,
      position: currentLayers.length,
      color: `#${Math.floor(Math.random()*16777215).toString(16)}`,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    // Add the new layer using layerService
    layerService.addLayer(newLayer);
  };

  const handleRemoveLayer = async (layerId: string) => {
    // Get current layers from the service
    const currentLayers = layerService.getLayers();
    
    // Don't remove if it's the only layer
    if (currentLayers.length <= 1) return;
    
    // Delete the layer using layerService
    layerService.deleteLayer(layerId);
  };

  const layerColors = [
    'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
    'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
    'bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-300',
    'bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-300',
    'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
    'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
  ];

  const getLayerColor = (layerId: string) => {
    const layer = layers.find(l => l.id === layerId);
    if (!layer) return layerColors[0];
    
    // If layer has a color defined, use a tailwind class based on that color
    if (layer.color) {
      // Map hex colors to tailwind color names
      const colorMap: Record<string, string> = {
        '#3B82F6': 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
        '#8B5CF6': 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
        '#EC4899': 'bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-300',
        '#10B981': 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300',
        '#F59E0B': 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300',
        '#EF4444': 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300',
        '#6366F1': 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300',
        '#14B8A6': 'bg-teal-100 text-teal-800 dark:bg-teal-900/30 dark:text-teal-300'
      };
      
      return colorMap[layer.color] || layerColors[layer.position % layerColors.length];
    }
    
    // Fallback to position-based color
    return layerColors[layer.position % layerColors.length];
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200">Layer Management</h2>
          <p className="text-slate-600 dark:text-slate-400 mt-1">Add or remove hidden layers in your network</p>
        </div>
        <button
          onClick={handleAddLayer}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Add Hidden Layer</span>
        </button>
      </div>

      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
        <div className="divide-y divide-slate-200 dark:divide-slate-700">
          {layersWithNodes.length === 0 ? (
            <div className="p-4 text-center text-slate-500 dark:text-slate-400">
              No layers found. Add nodes to create layers.
            </div>
          ) : (
            layersWithNodes.map(layer => {
              // Handle both string layer IDs and legacy numeric positions
              const layerNodes = nodes.filter((node: Node) => {
                if (typeof node.layer === 'string') {
                  return node.layer === layer.id;
                } else if (typeof node.layer === 'number') {
                  return layer.position === node.layer;
                }
                return false;
              });
              
              // Allow deleting any layer as long as it's not the only one
              const isDeletable = layers.length > 1;
              
              return (
                <div key={layer.id} className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div className={`p-2 rounded-lg ${getLayerColor(layer.id)}`}>
                        <Layers className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="font-semibold text-slate-800 dark:text-slate-200">{layer.name}</h4>
                        <span className="text-sm text-slate-500 dark:text-slate-400">{layerNodes.length} nodes</span>
                      </div>
                    </div>
                    {isDeletable && (
                      <button
                        onClick={() => handleRemoveLayer(layer.id)}
                        className="p-2 text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                        title={`Delete ${layer.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default LayersView;
