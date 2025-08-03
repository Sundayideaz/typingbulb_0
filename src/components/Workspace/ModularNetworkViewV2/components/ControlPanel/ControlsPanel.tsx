import React from 'react';
import NetworkControls from '../../../NetworkView/NetworkControls';
import { NetworkState, Project } from '../../../../../types';

interface ControlsPanelProps {
  networkState: NetworkState | null;
  currentProject: Project | null;
  onReset: () => void;
  onNodeClick?: (node: any) => void;
  sendToLLM?: () => void;
  useBulbMode?: boolean;
  setUseBulbMode?: (mode: boolean) => void;
  compact?: boolean;
}

/**
 * ControlsPanel - Production Ready Controls Integration
 * 
 * Wraps the existing NetworkControls component with proper integration
 * Handles both desktop and mobile layouts
 */
export const ControlsPanel: React.FC<ControlsPanelProps> = ({
  networkState,
  currentProject,
  onReset,
  onNodeClick,
  sendToLLM,
  useBulbMode,
  setUseBulbMode,
  compact = false,
}) => {
  // Handle cases where data is not available
  if (!networkState || !currentProject) {
    return (
      <div className={`p-4 ${compact ? 'space-y-2' : 'space-y-4'}`}>
        <div className="text-center">
          <div className="w-6 h-6 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
          <p className="text-sm text-gray-600 dark:text-gray-400">Loading controls...</p>
        </div>
      </div>
    );
  }

  // Prepare project data for NetworkControls
  const projectForControls = {
    id: currentProject.id,
    name: currentProject.name,
  };

  return (
    <div className={`h-full flex flex-col ${compact ? 'p-2' : 'p-4'}`}>
      {/* Header */}
      <div className={`${compact ? 'mb-2' : 'mb-4'}`}>
        <h3 className={`font-semibold text-gray-900 dark:text-gray-100 ${compact ? 'text-sm' : 'text-lg'}`}>
          Network Controls
        </h3>
        {!compact && (
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
            Manage your network visualization and interactions
          </p>
        )}
      </div>

      {/* Network Controls Integration */}
      <div className="flex-1 overflow-y-auto">
        <NetworkControls
          networkState={networkState}
          currentProject={projectForControls}
          onReset={onReset}
          sendToLLM={sendToLLM}
          useBulbMode={useBulbMode}
          setUseBulbMode={setUseBulbMode}
        />
      </div>

      {/* Quick Stats */}
      <div className={`border-t border-gray-200 dark:border-gray-700 pt-2 ${compact ? 'mt-2' : 'mt-4'}`}>
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="text-center">
            <div className="font-semibold text-blue-600 dark:text-blue-400">
              {networkState.nodes?.length || 0}
            </div>
            <div className="text-gray-600 dark:text-gray-400">Nodes</div>
          </div>
          <div className="text-center">
            <div className="font-semibold text-green-600 dark:text-green-400">
              {networkState.connections?.length || 0}
            </div>
            <div className="text-gray-600 dark:text-gray-400">Connections</div>
          </div>
        </div>
      </div>
    </div>
  );
};
