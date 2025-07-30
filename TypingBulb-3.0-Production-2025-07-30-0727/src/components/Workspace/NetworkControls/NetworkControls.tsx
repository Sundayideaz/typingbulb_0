import React from 'react';
import './NetworkControls.css';

interface NetworkControlsProps {
  zoomLevel: number;
  setZoomLevel: (level: number) => void;
  onResetView: () => void;
  onToggleLabels: () => void;
  showLabels: boolean;
  onToggleActivationMode: () => void;
  activationMode: 'single' | 'multiple';
  onToggleNodeDetails: () => void;
  showNodeDetails: boolean;
}

export const NetworkControls: React.FC<NetworkControlsProps> = ({
  zoomLevel,
  setZoomLevel,
  onResetView,
  onToggleLabels,
  showLabels,
  onToggleActivationMode,
  activationMode,
  onToggleNodeDetails,
  showNodeDetails
}) => {
  const handleZoomIn = () => {
    setZoomLevel(Math.min(zoomLevel + 0.1, 2.0));
  };

  const handleZoomOut = () => {
    setZoomLevel(Math.max(zoomLevel - 0.1, 0.5));
  };

  return (
    <div className="space-y-3">
      {/* Zoom Controls */}
      <div className="flex items-center space-x-2">
        <button 
          className="flex items-center justify-center w-8 h-8 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors" 
          onClick={handleZoomIn}
          title="Zoom In"
        >
          <span className="text-sm font-bold">+</span>
        </button>
        <div className="text-sm font-medium text-slate-700 dark:text-slate-300 min-w-[3rem] text-center">
          {Math.round(zoomLevel * 100)}%
        </div>
        <button 
          className="flex items-center justify-center w-8 h-8 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors" 
          onClick={handleZoomOut}
          title="Zoom Out"
        >
          <span className="text-sm font-bold">-</span>
        </button>
      </div>
      
      {/* Control Buttons */}
      <div className="space-y-2">
        <button 
          className="w-full px-3 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors flex items-center justify-center" 
          onClick={onResetView}
          title="Reset View"
        >
          <span className="mr-2">⟳</span> Reset
        </button>
        
        <button 
          className={`w-full px-3 py-2 text-sm font-medium rounded-lg transition-colors flex items-center justify-center ${
            showLabels 
              ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300' 
              : 'text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'
          }`}
          onClick={onToggleLabels}
          title={showLabels ? "Hide Labels" : "Show Labels"}
        >
          <span className="mr-2">Aa</span> {showLabels ? 'Hide' : 'Show'} Labels
        </button>
        
        <button 
          className={`w-full px-3 py-2 text-sm font-medium rounded-lg transition-colors flex items-center justify-center ${
            activationMode === 'multiple' 
              ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300' 
              : 'text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'
          }`}
          onClick={onToggleActivationMode}
          title={activationMode === 'multiple' ? "Single Activation Mode" : "Multiple Activation Mode"}
        >
          <span className="mr-2">{activationMode === 'multiple' ? '⊞' : '⊡'}</span>
          {activationMode === 'multiple' ? 'Multi' : 'Single'} Mode
        </button>
        
        <button 
          className={`w-full px-3 py-2 text-sm font-medium rounded-lg transition-colors flex items-center justify-center ${
            showNodeDetails 
              ? 'bg-blue-100 dark:bg-blue-900 text-blue-700 dark:text-blue-300' 
              : 'text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700'
          }`}
          onClick={onToggleNodeDetails}
          title={showNodeDetails ? "Hide Node Details" : "Show Node Details"}
        >
          <span className="mr-2">ⓘ</span> {showNodeDetails ? 'Hide' : 'Show'} Details
        </button>
      </div>
    </div>
  );
};

export default NetworkControls;
