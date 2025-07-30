import React, { useState, useEffect } from 'react';
import { GripVertical } from 'lucide-react';
import layerService, { Layer } from '../../services/layerService';

/**
 * SimpleLayerManager component for Node Management view
 * Only allows reordering layers, not editing or deleting
 */
const SimpleLayerManager: React.FC = () => {
  const [layers, setLayers] = useState<Layer[]>([]);
  const [draggedLayer, setDraggedLayer] = useState<Layer | null>(null);
  const [dragOverLayerId, setDragOverLayerId] = useState<string | null>(null);

  // Subscribe to layer service changes
  useEffect(() => {
    // Initial load of layers from service
    const serviceLayers = layerService.getLayers();
    setLayers(serviceLayers);
    
    // Subscribe to layer changes
    const unsubscribe = layerService.subscribe(event => {
      console.log('📢 SimpleLayerManager: Received layer event:', event.type);
      setLayers(event.layers);
    });
    
    // Cleanup subscription
    return () => unsubscribe();
  }, []);

  // Handle drag start
  const handleDragStart = (layer: Layer) => {
    setDraggedLayer(layer);
  };

  // Handle drag over
  const handleDragOver = (e: React.DragEvent, layerId: string) => {
    e.preventDefault();
    setDragOverLayerId(layerId);
  };

  // Handle drop to reorder layers
  const handleDrop = (targetLayerId: string) => {
    if (!draggedLayer || targetLayerId === draggedLayer.id) {
      setDraggedLayer(null);
      setDragOverLayerId(null);
      return;
    }

    const sourceIndex = layers.findIndex(l => l.id === draggedLayer.id);
    const targetIndex = layers.findIndex(l => l.id === targetLayerId);
    
    if (sourceIndex === -1 || targetIndex === -1) return;
    
    // Create a copy of layers array
    const updatedLayers = [...layers];
    
    // Remove the dragged item
    const [removed] = updatedLayers.splice(sourceIndex, 1);
    
    // Insert the dragged item at the target position
    updatedLayers.splice(targetIndex, 0, removed);
    
    // Extract layer IDs in the new order
    const orderedIds = updatedLayers.map(layer => layer.id);
    
    // Update layers in the service using the reorderLayers API
    layerService.reorderLayers(orderedIds);
    
    // Reset drag state
    setDraggedLayer(null);
    setDragOverLayerId(null);
  };

  // Handle drag end
  const handleDragEnd = () => {
    setDraggedLayer(null);
    setDragOverLayerId(null);
  };

  // Get color dot style for a layer
  const getLayerColorStyle = (color: string) => {
    return {
      backgroundColor: color
    };
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center mb-2">
        <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200">Layer Order</h3>
        <div className="text-sm text-slate-500 dark:text-slate-400">
          Drag layers to reorder them
        </div>
      </div>
      
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
        {layers.length === 0 ? (
          <div className="p-4 text-center text-slate-500 dark:text-slate-400">
            No layers found.
          </div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-700">
            {layers
              .sort((a, b) => a.position - b.position)
              .map(layer => (
                <div
                  key={layer.id}
                  className={`p-3 flex items-center ${
                    dragOverLayerId === layer.id
                      ? 'bg-slate-100 dark:bg-slate-700/50'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-700/30'
                  } border-2 ${draggedLayer?.id === layer.id ? 'border-blue-400 dark:border-blue-500' : 'border-transparent'} rounded-md transition-colors cursor-grab active:cursor-grabbing`}
                  draggable
                  onDragStart={() => handleDragStart(layer)}
                  onDragOver={(e) => handleDragOver(e, layer.id)}
                  onDrop={() => handleDrop(layer.id)}
                  onDragEnd={handleDragEnd}
                >
                  <div className="cursor-move mr-2 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300">
                    <GripVertical className="w-5 h-5" />
                  </div>
                  
                  <div
                    className="w-5 h-5 rounded-full mr-3 border border-slate-200 dark:border-slate-600"
                    style={getLayerColorStyle(layer.color)}
                  />
                  
                  <div className="flex-1">
                    <span className="text-slate-800 dark:text-slate-200 font-medium">{layer.name}</span>
                  </div>
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default SimpleLayerManager;
