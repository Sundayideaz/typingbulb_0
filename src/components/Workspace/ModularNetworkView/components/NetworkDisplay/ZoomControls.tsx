import React from 'react';
import { ZoomIn, ZoomOut, RotateCcw, Eye, EyeOff } from 'lucide-react';

interface ZoomControlsProps {
  zoomLevel: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  showLabels: boolean;
  onToggleLabels: () => void;
  className?: string;
}

const ZoomControls: React.FC<ZoomControlsProps> = ({
  zoomLevel,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  showLabels,
  onToggleLabels,
  className = ''
}) => {
  return (
    <div className={`absolute top-4 right-4 flex flex-col gap-2 bg-white dark:bg-gray-800 rounded-lg shadow-lg border border-gray-200 dark:border-gray-700 p-2 ${className}`}>
      {/* Zoom In */}
      <button
        onClick={onZoomIn}
        className="p-2 text-gray-600 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
        title="Zoom In"
      >
        <ZoomIn className="w-5 h-5" />
      </button>

      {/* Zoom Level Display */}
      <div className="px-2 py-1 text-xs font-medium text-gray-600 dark:text-gray-300 text-center border-y border-gray-200 dark:border-gray-600">
        {Math.round(zoomLevel * 100)}%
      </div>

      {/* Zoom Out */}
      <button
        onClick={onZoomOut}
        className="p-2 text-gray-600 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
        title="Zoom Out"
      >
        <ZoomOut className="w-5 h-5" />
      </button>

      {/* Reset Zoom */}
      <button
        onClick={onResetZoom}
        className="p-2 text-gray-600 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg transition-colors"
        title="Reset Zoom"
      >
        <RotateCcw className="w-5 h-5" />
      </button>

      {/* Toggle Labels */}
      <button
        onClick={onToggleLabels}
        className={`p-2 rounded-lg transition-colors ${
          showLabels
            ? 'text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/30'
            : 'text-gray-600 dark:text-gray-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-gray-100 dark:hover:bg-gray-700'
        }`}
        title={showLabels ? 'Hide Labels' : 'Show Labels'}
      >
        {showLabels ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
      </button>
    </div>
  );
};

export default ZoomControls;
