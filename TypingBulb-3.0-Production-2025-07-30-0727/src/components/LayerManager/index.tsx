import React, { useState, useEffect } from 'react';
import { PaintBucket, PlusCircle, Trash2, ChevronUp, ChevronDown, Edit2, CheckCircle, Loader } from 'lucide-react';
import { useProjectManager } from '../../hooks/useProjectManager';
import layerService, { Layer, LayerEvent } from '../../services/layerService';

/**
 * Unified LayerManager component that serves as the single UI for managing layers
 * Uses layerService as the single source of truth
 */
const LayerManager: React.FC = () => {
  // State
  const [editingLayerId, setEditingLayerId] = useState<string | null>(null);
  const [newLayerName, setNewLayerName] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [layers, setLayers] = useState<Layer[]>([]);
  
  // Project management
  const { currentProject, loading, updateProject } = useProjectManager();
  const [projectLoaded, setProjectLoaded] = useState<boolean>(false);
  
  // Default colors for new layers
  const DEFAULT_COLORS = [
    '#3B82F6', // Blue
    '#8B5CF6', // Purple
    '#EC4899', // Pink
    '#10B981', // Green
    '#F59E0B', // Amber
    '#EF4444', // Red
    '#6366F1', // Indigo
    '#14B8A6', // Teal
  ];

  // Initialize layers from layerService when project changes
  useEffect(() => {
    setProjectLoaded(!!currentProject);
    
    if (currentProject?.id) {
      // Set the project ID in layerService for sync operations
      layerService.setProjectId(currentProject.id);
      
      // Get layers from layerService
      const serviceLayers = layerService.getLayers();
      setLayers(serviceLayers);
      
      console.log('🔄 LayerManager: Initialized with layers from service:', serviceLayers);
    } else {
      setLayers([]);
      layerService.setProjectId(null);
    }
  }, [currentProject]);

  // Subscribe to layer changes from layerService
  useEffect(() => {
    const handleLayerEvent = (event: LayerEvent) => {
      console.log('📢 LayerManager: Received layer event:', event.type);
      setLayers(event.layers);
    };
    
    // Subscribe to layer events
    const unsubscribe = layerService.subscribe(handleLayerEvent);
    
    // Cleanup subscription on unmount
    return () => {
      unsubscribe();
    };
  }, []);

  // Save layers to database and update nodes if needed
  const saveLayersToDatabase = async (updatedLayers: Layer[]) => {
    if (!currentProject || !updateProject) return;
    
    try {
      setIsSaving(true);
      setSaveSuccess(false);
      
      // Create a mapping of old layer positions to new positions
      const layerPositionMap = new Map<string, number>();
      
      // Compare old and new layer positions
      layers.forEach(oldLayer => {
        const newLayer = updatedLayers.find(l => l.id === oldLayer.id);
        if (newLayer && oldLayer.position !== newLayer.position) {
          layerPositionMap.set(oldLayer.position.toString(), newLayer.position);
        }
      });
      
      // Check if we need to update node layer values
      if (layerPositionMap.size > 0) {
        // Log layer position changes
        const positionChanges: Record<string, number> = {};
        layerPositionMap.forEach((newPos, oldPos) => {
          positionChanges[`${oldPos}`] = newPos;
        });
        console.log('🔄 Layer positions changed, updating node layer values:', positionChanges);
        
        // Update node layer values
        const updatedNodes = currentProject.networkState.nodes.map(node => {
          // Convert layer to string for Map lookup if it's a number
          const layerKey = typeof node.layer === 'number' ? node.layer.toString() : node.layer;
          const newPosition = layerPositionMap.get(layerKey);
          if (newPosition !== undefined) {
            // Ensure we return the same type (string or number) that was originally used
            return { ...node, layer: typeof node.layer === 'number' ? newPosition : newPosition.toString() };
          }
          return node;
        });
        
        // Update both layers and nodes
        await updateProject(currentProject.id, { 
          settings: {
            ...currentProject.settings,
            layers: updatedLayers
          },
          networkState: {
            ...currentProject.networkState,
            nodes: updatedNodes
          }
        });
        
        console.log('✅ Successfully updated layers and node positions in database', {
          projectId: currentProject.id,
          layerCount: updatedLayers.length,
          nodesUpdated: updatedNodes.filter(n => {
            const layerKey = typeof n.layer === 'number' ? n.layer.toString() : n.layer;
            return layerPositionMap.has(layerKey);
          }).length,
          timestamp: new Date().toISOString()
        });
      } else {
        // Only update layer settings (names, colors, etc.) without changing node positions
        await updateProject(currentProject.id, { 
          settings: {
            ...currentProject.settings,
            layers: updatedLayers
          }
        });
        
        console.log('✅ Successfully updated layer settings in database', {
          projectId: currentProject.id,
          layerCount: updatedLayers.length,
          timestamp: new Date().toISOString()
        });
      }
      
      // Show success message
      setIsSaving(false);
      setSaveSuccess(true);
      
      // Hide success message after 3 seconds
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (error) {
      console.error('❌ Error updating layers:', error);
      setIsSaving(false);
      alert('Failed to save layer changes. Please try again.');
    }
  };

  // Handle adding a new layer
  const handleAddLayer = () => {
    // Find the highest position number
    const maxPosition = layers.length > 0 
      ? Math.max(...layers.map(layer => layer.position))
      : -1;
    
    // Generate a color for the new layer
    const colorIndex = layers.length % DEFAULT_COLORS.length;
    
    // Create new layer and store the reference
    layerService.addLayer(
      `Layer ${maxPosition + 1}`,
      maxPosition + 1,
      DEFAULT_COLORS[colorIndex]
    );
    
    // Save to database
    saveLayersToDatabase(layerService.getLayers());
  };

  // Handle deleting a layer
  const handleDeleteLayer = (layerId: string) => {
    // Don't allow deleting if there are only 2 or fewer layers
    if (layers.length <= 2) {
      alert('You must have at least 2 layers (input and output).');
      return;
    }
    
    // Delete the layer
    layerService.deleteLayer(layerId);
    
    // Save to database
    saveLayersToDatabase(layerService.getLayers());
  };

  // Handle moving a layer up or down
  const handleMoveLayer = (layerId: string, direction: 'up' | 'down') => {
    // Get current layer positions
    const currentLayers = [...layers].sort((a, b) => a.position - b.position);
    const layerIndex = currentLayers.findIndex(layer => layer.id === layerId);

    if (layerIndex === -1) return;

    // Create new order of layer IDs
    const orderedIds = currentLayers.map(layer => layer.id);
    
    // Swap positions
    if (direction === 'up' && layerIndex > 0) {
      [orderedIds[layerIndex - 1], orderedIds[layerIndex]] = [orderedIds[layerIndex], orderedIds[layerIndex - 1]];
    } else if (direction === 'down' && layerIndex < currentLayers.length - 1) {
      [orderedIds[layerIndex + 1], orderedIds[layerIndex]] = [orderedIds[layerIndex], orderedIds[layerIndex + 1]];
    } else {
      return; // Already at the top or bottom, no change needed
    }
    
    // Reorder layers
    layerService.reorderLayers(orderedIds);
    
    // Save to database
    saveLayersToDatabase(layerService.getLayers());
  };

  // Handle editing a layer name
  const handleEditLayer = (layerId: string) => {
    setEditingLayerId(layerId);
    const layer = layers.find(l => l.id === layerId);
    if (layer) {
      setNewLayerName(layer.name);
    }
  };

  // Handle saving a layer name
  const handleSaveLayerName = (layerId: string) => {
    if (!newLayerName.trim()) {
      return;
    }
    
    // Update the layer
    layerService.updateLayer(layerId, { name: newLayerName.trim() });
    
    // Reset editing state
    setEditingLayerId(null);
    setNewLayerName('');
    
    // Save to database
    saveLayersToDatabase(layerService.getLayers());
  };

  // Handle changing a layer color
  const handleColorChange = (layerId: string, color: string) => {
    // Update the layer
    layerService.updateLayer(layerId, { color });
    
    // Save to database
    saveLayersToDatabase(layerService.getLayers());
  };

  // Sort layers by position for display
  const sortedLayers = [...layers].sort((a, b) => a.position - b.position);

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center">
            <PaintBucket className="mr-2" /> Layer Management
          </h2>
          {projectLoaded && currentProject && (
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Current project: <span className="font-medium text-blue-600 dark:text-blue-400">{currentProject.name}</span>
            </p>
          )}
        </div>
      </div>
      
      {!projectLoaded && !loading && (
        <div className="bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-700 rounded-lg p-4 mb-6">
          <p className="text-amber-800 dark:text-amber-200">
            Please select a project to manage its layers. Each project has its own set of layers.
          </p>
        </div>
      )}
      
      {loading && (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
          <span className="ml-2 text-slate-600 dark:text-slate-400">Loading project data...</span>
        </div>
      )}
      
      {projectLoaded && !loading && (
        <div className="bg-white dark:bg-slate-800 rounded-lg shadow-md p-6 border border-slate-200 dark:border-slate-700">
          {/* Project info banner */}
          <div className="mb-4 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
            <h3 className="font-medium text-blue-800 dark:text-blue-300 mb-1">Project: {currentProject?.name}</h3>
            <p className="text-sm text-blue-600 dark:text-blue-400">
              {Array.isArray(layers) ? 
                `${layers.length} layer${layers.length !== 1 ? 's' : ''}` : 
                'No layers defined'}
            </p>
          </div>
          
          {/* Layer Management UI */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200">
                  Network Layers
                </h3>
                {isSaving && (
                  <div className="flex items-center space-x-1 text-blue-600 dark:text-blue-400">
                    <Loader className="w-4 h-4 animate-spin" />
                    <span className="text-xs">Saving...</span>
                  </div>
                )}
                {saveSuccess && (
                  <div className="flex items-center space-x-1 text-green-600 dark:text-green-400">
                    <CheckCircle className="w-4 h-4" />
                    <span className="text-xs">Changes saved!</span>
                  </div>
                )}
              </div>
              <button
                onClick={handleAddLayer}
                disabled={isSaving}
                className="flex items-center space-x-1 px-3 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 hover:bg-blue-200 dark:hover:bg-blue-800/50 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Add Layer</span>
              </button>
            </div>
            
            <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 overflow-hidden">
              <div className="divide-y divide-slate-200 dark:divide-slate-700">
                {sortedLayers.map((layer) => (
                  <div key={layer.id} className="p-3 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <div 
                        className="w-4 h-4 rounded-full" 
                        style={{ backgroundColor: layer.color }}
                      />
                      
                      {editingLayerId === layer.id ? (
                        <div className="flex items-center space-x-2">
                          <input
                            type="text"
                            value={newLayerName}
                            onChange={(e) => setNewLayerName(e.target.value)}
                            className="px-2 py-1 border border-slate-300 dark:border-slate-600 rounded-md text-sm text-black dark:text-white font-medium bg-white dark:bg-slate-700"
                            autoFocus
                            onKeyPress={(e) => e.key === 'Enter' && handleSaveLayerName(layer.id)}
                          />
                          <button
                            onClick={() => handleSaveLayerName(layer.id)}
                            className="px-2 py-1 bg-blue-500 text-white text-xs rounded-md"
                          >
                            Save
                          </button>
                          <button
                            onClick={() => setEditingLayerId(null)}
                            className="px-2 py-1 bg-slate-300 dark:bg-slate-600 text-slate-700 dark:text-slate-300 text-xs rounded-md"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center space-x-2">
                          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                            {layer.name}
                          </span>
                          <button
                            onClick={() => handleEditLayer(layer.id)}
                            className="p-1 text-slate-500 hover:text-blue-500 dark:text-slate-400 dark:hover:text-blue-400"
                          >
                            <Edit2 className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      {/* Color picker */}
                      <div className="relative">
                        <input
                          type="color"
                          value={layer.color}
                          onChange={(e) => handleColorChange(layer.id, e.target.value)}
                          className="w-6 h-6 rounded cursor-pointer opacity-0 absolute inset-0"
                          title="Change layer color"
                        />
                        <div 
                          className="w-6 h-6 rounded border border-slate-300 dark:border-slate-600" 
                          style={{ backgroundColor: layer.color }}
                        />
                      </div>
                      
                      {/* Layer position controls */}
                      <div className="flex flex-col">
                        <button
                          onClick={() => handleMoveLayer(layer.id, 'up')}
                          disabled={layer.position === 0 || isSaving}
                          className="text-slate-500 hover:text-blue-500 dark:text-slate-400 dark:hover:text-blue-400 disabled:opacity-30 disabled:cursor-not-allowed"
                          title="Move layer up"
                        >
                          <ChevronUp className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleMoveLayer(layer.id, 'down')}
                          disabled={layer.position === sortedLayers.length - 1 || isSaving}
                          className="text-slate-500 hover:text-blue-500 dark:text-slate-400 dark:hover:text-blue-400 disabled:opacity-30 disabled:cursor-not-allowed"
                          title="Move layer down"
                        >
                          <ChevronDown className="w-4 h-4" />
                        </button>
                      </div>
                      
                      {/* Delete layer button */}
                      <button
                        onClick={() => handleDeleteLayer(layer.id)}
                        disabled={layers.length <= 2 || isSaving}
                        className="p-1 text-slate-500 hover:text-red-500 dark:text-slate-400 dark:hover:text-red-400 disabled:opacity-30 disabled:cursor-not-allowed"
                        title={layers.length <= 2 ? "Cannot delete - minimum 2 layers required" : "Delete layer"}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="mt-4 text-sm text-slate-500 dark:text-slate-400">
              <p>Note: Layers determine the position and color of nodes in the network visualization.</p>
              <p className="mt-1">Each project has its own set of layers. Changes made here will only affect the current project.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LayerManager;
