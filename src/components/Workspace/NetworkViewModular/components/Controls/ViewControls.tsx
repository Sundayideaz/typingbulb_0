// View Controls Component

import React from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Eye, EyeOff, Tag, Layers, Grid, Move } from 'lucide-react';
import { ViewControlsProps } from '../../types/networkView.types';
import { useNetworkViewState } from '../../hooks/useNetworkViewState';

export const ViewControls: React.FC<ViewControlsProps> = ({
  className = '',
}) => {
  const { state, actions } = useNetworkViewState();

  const handleZoomIn = () => {
    const newZoom = Math.min(state.zoomLevel * 1.2, 3);
    actions.setZoomLevel(newZoom);
  };

  const handleZoomOut = () => {
    const newZoom = Math.max(state.zoomLevel / 1.2, 0.1);
    actions.setZoomLevel(newZoom);
  };

  const handleResetZoom = () => {
    actions.setZoomLevel(1);
  };

  const zoomPercentage = Math.round(state.zoomLevel * 100);

  return (
    <div className={`space-y-4 ${className}`} data-testid="view-controls">
      {/* Zoom Controls */}
      <div className="space-y-3">
        <h4 className="text-xs font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wide">
          Zoom & Pan
        </h4>
        
        <div className="flex items-center space-x-2">
          <button
            onClick={handleZoomOut}
            className="p-2 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
            title="Zoom Out"
            data-testid="zoom-out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          
          <div className="flex-1 text-center">
            <div className="text-sm font-medium text-slate-700 dark:text-slate-300">
              {zoomPercentage}%
            </div>
            <input
              type="range"
              min="10"
              max="300"
              value={zoomPercentage}
              onChange={(e) => actions.setZoomLevel(parseInt(e.target.value) / 100)}
              className="w-full h-1 bg-slate-200 dark:bg-slate-600 rounded-lg appearance-none cursor-pointer mt-1"
              data-testid="zoom-slider"
            />
          </div>
          
          <button
            onClick={handleZoomIn}
            className="p-2 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
            title="Zoom In"
            data-testid="zoom-in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>

        <button
          onClick={handleResetZoom}
          className="w-full flex items-center justify-center space-x-2 px-3 py-2 text-sm text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
          title="Reset Zoom"
          data-testid="reset-zoom"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset View</span>
        </button>
      </div>

      {/* Visibility Controls */}
      <div className="space-y-3">
        <h4 className="text-xs font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wide">
          Visibility
        </h4>
        
        <div className="space-y-2">
          {/* Show Inactive Nodes */}
          <div className="flex items-center justify-between">
            <label className="flex items-center space-x-2 text-sm text-slate-700 dark:text-slate-300">
              <EyeOff className="w-4 h-4" />
              <span>Inactive Nodes</span>
            </label>
            <button
              onClick={() => actions.setShowInactive(!state.showInactive)}
              className={`
                relative inline-flex h-6 w-11 items-center rounded-full transition-colors
                ${state.showInactive 
                  ? 'bg-blue-500 dark:bg-blue-600' 
                  : 'bg-slate-300 dark:bg-slate-600'
                }
              `}
              data-testid="toggle-inactive"
            >
              <span
                className={`
                  inline-block h-4 w-4 transform rounded-full bg-white transition-transform
                  ${state.showInactive ? 'translate-x-6' : 'translate-x-1'}
                `}
              />
            </button>
          </div>

          {/* Show Labels */}
          <div className="flex items-center justify-between">
            <label className="flex items-center space-x-2 text-sm text-slate-700 dark:text-slate-300">
              <Tag className="w-4 h-4" />
              <span>Node Labels</span>
            </label>
            <button
              onClick={() => actions.setShowLabels(!state.showLabels)}
              className={`
                relative inline-flex h-6 w-11 items-center rounded-full transition-colors
                ${state.showLabels 
                  ? 'bg-blue-500 dark:bg-blue-600' 
                  : 'bg-slate-300 dark:bg-slate-600'
                }
              `}
              data-testid="toggle-labels"
            >
              <span
                className={`
                  inline-block h-4 w-4 transform rounded-full bg-white transition-transform
                  ${state.showLabels ? 'translate-x-6' : 'translate-x-1'}
                `}
              />
            </button>
          </div>

          {/* Show Grid */}
          <div className="flex items-center justify-between">
            <label className="flex items-center space-x-2 text-sm text-slate-700 dark:text-slate-300">
              <Grid className="w-4 h-4" />
              <span>Grid</span>
            </label>
            <button
              onClick={() => actions.setShowGrid(!state.showGrid)}
              className={`
                relative inline-flex h-6 w-11 items-center rounded-full transition-colors
                ${state.showGrid 
                  ? 'bg-blue-500 dark:bg-blue-600' 
                  : 'bg-slate-300 dark:bg-slate-600'
                }
              `}
              data-testid="toggle-grid"
            >
              <span
                className={`
                  inline-block h-4 w-4 transform rounded-full bg-white transition-transform
                  ${state.showGrid ? 'translate-x-6' : 'translate-x-1'}
                `}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Layer Controls */}
      <div className="space-y-3">
        <h4 className="text-xs font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wide">
          Layers
        </h4>
        
        <div className="space-y-2">
          {/* Companies Layer */}
          <div className="flex items-center justify-between">
            <label className="flex items-center space-x-2 text-sm text-slate-700 dark:text-slate-300">
              <div className="w-3 h-3 rounded-full bg-blue-500"></div>
              <span>Companies</span>
            </label>
            <button
              onClick={() => actions.setShowCompanies(!state.showCompanies)}
              className={`
                relative inline-flex h-6 w-11 items-center rounded-full transition-colors
                ${state.showCompanies 
                  ? 'bg-blue-500 dark:bg-blue-600' 
                  : 'bg-slate-300 dark:bg-slate-600'
                }
              `}
              data-testid="toggle-companies"
            >
              <span
                className={`
                  inline-block h-4 w-4 transform rounded-full bg-white transition-transform
                  ${state.showCompanies ? 'translate-x-6' : 'translate-x-1'}
                `}
              />
            </button>
          </div>

          {/* Sectors Layer */}
          <div className="flex items-center justify-between">
            <label className="flex items-center space-x-2 text-sm text-slate-700 dark:text-slate-300">
              <div className="w-3 h-3 rounded-full bg-green-500"></div>
              <span>Sectors</span>
            </label>
            <button
              onClick={() => actions.setShowSectors(!state.showSectors)}
              className={`
                relative inline-flex h-6 w-11 items-center rounded-full transition-colors
                ${state.showSectors 
                  ? 'bg-green-500 dark:bg-green-600' 
                  : 'bg-slate-300 dark:bg-slate-600'
                }
              `}
              data-testid="toggle-sectors"
            >
              <span
                className={`
                  inline-block h-4 w-4 transform rounded-full bg-white transition-transform
                  ${state.showSectors ? 'translate-x-6' : 'translate-x-1'}
                `}
              />
            </button>
          </div>

          {/* Connections Layer */}
          <div className="flex items-center justify-between">
            <label className="flex items-center space-x-2 text-sm text-slate-700 dark:text-slate-300">
              <div className="w-3 h-3 rounded-full bg-purple-500"></div>
              <span>Connections</span>
            </label>
            <button
              onClick={() => actions.setShowConnections(!state.showConnections)}
              className={`
                relative inline-flex h-6 w-11 items-center rounded-full transition-colors
                ${state.showConnections 
                  ? 'bg-purple-500 dark:bg-purple-600' 
                  : 'bg-slate-300 dark:bg-slate-600'
                }
              `}
              data-testid="toggle-connections"
            >
              <span
                className={`
                  inline-block h-4 w-4 transform rounded-full bg-white transition-transform
                  ${state.showConnections ? 'translate-x-6' : 'translate-x-1'}
                `}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Layout Controls */}
      <div className="space-y-3">
        <h4 className="text-xs font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wide">
          Layout
        </h4>
        
        <div className="space-y-2">
          <select
            value={state.layoutType}
            onChange={(e) => actions.setLayoutType(e.target.value as any)}
            className="w-full px-3 py-2 text-sm bg-slate-100 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            data-testid="layout-selector"
          >
            <option value="force">Force Layout</option>
            <option value="circular">Circular</option>
            <option value="hierarchical">Hierarchical</option>
            <option value="grid">Grid</option>
          </select>

          <button
            onClick={() => actions.resetLayout()}
            className="w-full flex items-center justify-center space-x-2 px-3 py-2 text-sm text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
            title="Reset Layout"
            data-testid="reset-layout"
          >
            <Move className="w-4 h-4" />
            <span>Reset Layout</span>
          </button>
        </div>
      </div>

      {/* Animation Controls */}
      <div className="space-y-3">
        <h4 className="text-xs font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wide">
          Animation
        </h4>
        
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-700 dark:text-slate-300">Enable Animations</span>
            <button
              onClick={() => actions.setAnimationsEnabled(!state.animationsEnabled)}
              className={`
                relative inline-flex h-6 w-11 items-center rounded-full transition-colors
                ${state.animationsEnabled 
                  ? 'bg-blue-500 dark:bg-blue-600' 
                  : 'bg-slate-300 dark:bg-slate-600'
                }
              `}
              data-testid="toggle-animations"
            >
              <span
                className={`
                  inline-block h-4 w-4 transform rounded-full bg-white transition-transform
                  ${state.animationsEnabled ? 'translate-x-6' : 'translate-x-1'}
                `}
              />
            </button>
          </div>

          {state.animationsEnabled && (
            <div>
              <label className="block text-xs text-slate-600 dark:text-slate-400 mb-1">
                Animation Speed
              </label>
              <input
                type="range"
                min="0.5"
                max="2"
                step="0.1"
                value={state.animationSpeed}
                onChange={(e) => actions.setAnimationSpeed(parseFloat(e.target.value))}
                className="w-full h-1 bg-slate-200 dark:bg-slate-600 rounded-lg appearance-none cursor-pointer"
                data-testid="animation-speed"
              />
              <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mt-1">
                <span>Slow</span>
                <span>{state.animationSpeed}x</span>
                <span>Fast</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ViewControls;
