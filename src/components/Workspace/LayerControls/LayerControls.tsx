import React from 'react';
import { Layer } from '../../../services/layerService';
import './LayerControls.css';

// Extended layer interface with node count
interface LayerWithNodeCount extends Layer {
  nodeCount?: number;
}

interface LayerControlsProps {
  layers: LayerWithNodeCount[];
  visibleLayers: string[];
  onToggleLayerVisibility: (layerId: string) => void;
  onSelectLayer: (layerId: string) => void;
  selectedLayerId?: string;
}

export const LayerControls: React.FC<LayerControlsProps> = ({
  layers,
  visibleLayers,
  onToggleLayerVisibility,
  onSelectLayer,
  selectedLayerId
}) => {
  // Sort layers by position
  const sortedLayers = [...layers].sort((a, b) => {
    // Use numeric position if available, otherwise use string ID for consistent ordering
    const posA = typeof a.position === 'number' ? a.position : parseInt(a.id, 36);
    const posB = typeof b.position === 'number' ? b.position : parseInt(b.id, 36);
    return posA - posB;
  });

  return (
    <div className="space-y-2">
      {sortedLayers.map(layer => {
        const isVisible = visibleLayers.includes(layer.id);
        const isSelected = selectedLayerId === layer.id;
        
        return (
          <div 
            key={layer.id} 
            className={`flex items-center justify-between p-2 rounded-lg cursor-pointer transition-colors ${
              isSelected 
                ? 'bg-blue-100 dark:bg-blue-900/30 border border-blue-200 dark:border-blue-800/30' 
                : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700'
            }`}
            onClick={() => onSelectLayer(layer.id)}
          >
            <div className="flex items-center space-x-2">
              <button 
                className={`w-4 h-4 rounded border-2 transition-colors ${
                  isVisible 
                    ? 'bg-blue-500 border-blue-500 text-white' 
                    : 'border-slate-300 dark:border-slate-600 hover:border-slate-400 dark:hover:border-slate-500'
                }`}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleLayerVisibility(layer.id);
                }}
                title={isVisible ? 'Hide Layer' : 'Show Layer'}
              >
                {isVisible && (
                  <svg className="w-2 h-2" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                )}
              </button>
              <div className="flex-1">
                <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
                  {layer.name}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-400">
                  Position: {layer.position} • Nodes: {layer.nodeCount || 0}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default LayerControls;
