import React, { useState, useEffect } from 'react';
import { Plus, Trash2, GripVertical, Edit, Check, X } from 'lucide-react';
import layerService, { Layer } from '../services/layerService';

/**
 * Unified LayerManager component that uses layerService as the single source of truth
 * This component replaces the previous separate LayerManager components in Management and Settings
 */
const LayerManager: React.FC = () => {
  const [layers, setLayers] = useState<Layer[]>([]);
  const [editingLayerId, setEditingLayerId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const [draggedLayer, setDraggedLayer] = useState<Layer | null>(null);
  const [dragOverLayerId, setDragOverLayerId] = useState<string | null>(null);

  // Subscribe to layer service changes
  useEffect(() => {
    // Initial load of layers from service
    const serviceLayers = layerService.getLayers();
    setLayers(serviceLayers);
    
    // Subscribe to layer changes
    const unsubscribe = layerService.subscribe(event => {
      console.log('📢 LayerManager: Received layer event:', event.type);
      setLayers(event.layers);
    });
    
    // Cleanup subscription
    return () => unsubscribe();
  }, []);

  // Add a new layer
  const handleAddLayer = () => {
    // Generate a random color in hex format
    const randomColor = `#${Math.floor(Math.random()*16777215).toString(16)}`;
    
    // Use the layerService.addLayer method with the correct parameters
    // The API expects (name, position?, color?, description?)
    layerService.addLayer(`Layer ${layers.length + 1}`, layers.length, randomColor);
  };

  // Delete a layer
  const handleDeleteLayer = (layerId: string) => {
    // Don't delete if it's the only layer
    if (layers.length <= 1) return;
    
    layerService.deleteLayer(layerId);
  };

  // Start editing a layer name
  const handleEditLayer = (layer: Layer) => {
    setEditingLayerId(layer.id);
    setEditingName(layer.name);
  };

  // Save edited layer name
  const handleSaveEdit = () => {
    if (!editingLayerId) return;
    
    // The updateLayer API expects (id, updates) where updates is a partial Layer object
    layerService.updateLayer(editingLayerId, { name: editingName });
    setEditingLayerId(null);
  };

  // Cancel editing
  const handleCancelEdit = () => {
    setEditingLayerId(null);
  };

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
    
    // Update layers in the service using the reorderLayers API which expects an array of IDs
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

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200">Layers</h3>
        <button
          onClick={handleAddLayer}
          className="flex items-center space-x-1 px-2 py-1 bg-blue-600 hover:bg-blue-700 text-white text-sm rounded transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Add Layer</span>
        </button>
      </div>
      
      <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
        {layers.length === 0 ? (
          <div className="p-4 text-center text-slate-500 dark:text-slate-400">
            No layers found. Add a layer to get started.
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
                      : ''
                  }`}
                  draggable
                  onDragStart={() => handleDragStart(layer)}
                  onDragOver={(e) => handleDragOver(e, layer.id)}
                  onDrop={() => handleDrop(layer.id)}
                  onDragEnd={handleDragEnd}
                >
                  <div className="cursor-move mr-2 text-slate-400 dark:text-slate-500">
                    <GripVertical className="w-4 h-4" />
                  </div>
                  
                  <div
                    className="w-4 h-4 rounded-full mr-3"
                    style={{ backgroundColor: layer.color }}
                  />
                  
                  {editingLayerId === layer.id ? (
                    <div className="flex-1 flex items-center">
                      <input
                        type="text"
                        value={editingName}
                        onChange={(e) => setEditingName(e.target.value)}
                        className="flex-1 px-2 py-1 border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-700 text-slate-800 dark:text-slate-200"
                        autoFocus
                      />
                      <button
                        onClick={handleSaveEdit}
                        className="ml-2 p-1 text-green-600 hover:text-green-700 dark:text-green-500 dark:hover:text-green-400"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                      <button
                        onClick={handleCancelEdit}
                        className="ml-1 p-1 text-red-600 hover:text-red-700 dark:text-red-500 dark:hover:text-red-400"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex-1 flex items-center justify-between">
                      <span className="text-slate-800 dark:text-slate-200">{layer.name}</span>
                      <div className="flex items-center space-x-1">
                        <button
                          onClick={() => handleEditLayer(layer)}
                          className="p-1 text-slate-400 hover:text-blue-600 dark:text-slate-500 dark:hover:text-blue-400"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        {layers.length > 1 && (
                          <button
                            onClick={() => handleDeleteLayer(layer.id)}
                            className="p-1 text-slate-400 hover:text-red-600 dark:text-slate-500 dark:hover:text-red-400"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default LayerManager;
