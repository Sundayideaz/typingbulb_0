import React from 'react';
import NetworkControls from '../../../NetworkView/NetworkControls';
import { MagicToolsBar } from '../MagicTools/MagicToolsBar';
import { NetworkState, Project } from '../../../../../types';
import { MagicToolsInputs } from '../../../../../utils/promptGenerator';

interface ControlsPanelProps {
  networkState: NetworkState | null;
  currentProject: Project | null;
  onReset: () => void;
  sendToLLM?: () => void;
  useBulbMode?: boolean;
  setUseBulbMode?: (mode: boolean) => void;
  compact?: boolean;
  setParentKeyword?: (keyword: string) => void;
  // Magic Tools props
  showAIEnhancementsPanel?: boolean;
  showResponseStructurePanel?: boolean;
  showEnhancedPromptPanel?: boolean;
  showRefinePanel?: boolean;
  onToggleAIEnhancements?: () => void;
  onToggleResponseStructure?: () => void;
  onToggleEnhancedPrompt?: () => void;
  onToggleRefine?: () => void;
  // Zoom controls
  zoomLevel?: number;
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  onResetZoom?: () => void;
  // Mobile awareness
  isMobileView?: boolean;
  // Magic Tools content for prompt preview
  magicToolsInputs?: MagicToolsInputs;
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
  sendToLLM,
  useBulbMode,
  setUseBulbMode,
  compact = false,
  setParentKeyword,
  // Magic Tools props
  showAIEnhancementsPanel,
  showResponseStructurePanel,
  showEnhancedPromptPanel,
  showRefinePanel,
  onToggleAIEnhancements,
  onToggleResponseStructure,
  onToggleEnhancedPrompt,
  onToggleRefine,
  // Zoom controls
  zoomLevel,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  // Mobile awareness
  isMobileView = false,
  // Magic Tools content
  magicToolsInputs,
}) => {
  console.log('🔧 ControlsPanel received props:', {
    onToggleAIEnhancements: !!onToggleAIEnhancements,
    onToggleResponseStructure: !!onToggleResponseStructure,
    onToggleEnhancedPrompt: !!onToggleEnhancedPrompt,
    showAIEnhancementsPanel,
    showResponseStructurePanel,
    showEnhancedPromptPanel
  });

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
    <div className={`h-full flex flex-col ${compact ? 'p-1' : 'p-2'}`}>
      {/* Header */}
      <div className={`${compact ? 'mb-1' : 'mb-2'}`}>
        <h3 className={`font-semibold text-gray-900 dark:text-gray-100 ${compact ? 'text-sm' : 'text-lg'}`}>
          Network Controls
        </h3>
        {!compact && (
          <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
            Manage your network visualization and interactions
          </p>
        )}
      </div>

      {/* Magic Tools Bar - Hidden on mobile, visible on desktop */}
      {useBulbMode !== undefined && setUseBulbMode && !isMobileView && (
        <div className="mb-4">
          <MagicToolsBar
            showAIEnhancementsPanel={showAIEnhancementsPanel || false}
            showResponseStructurePanel={showResponseStructurePanel || false}
            showEnhancedPromptPanel={showEnhancedPromptPanel || false}
            showRefinePanel={showRefinePanel || false}
            onToggleAIEnhancements={onToggleAIEnhancements || (() => {})}
            onToggleResponseStructure={onToggleResponseStructure || (() => {})}
            onToggleEnhancedPrompt={onToggleEnhancedPrompt || (() => {})}
            onToggleRefine={onToggleRefine || (() => {})}
            useBulbMode={useBulbMode}
            setUseBulbMode={setUseBulbMode}
          />
        </div>
      )}

      {/* Network Controls Integration */}
      <div className="flex-1 overflow-y-auto">
        <NetworkControls
          networkState={networkState}
          currentProject={projectForControls}
          onReset={onReset}
          sendToLLM={sendToLLM}
          useBulbMode={useBulbMode}
          setUseBulbMode={setUseBulbMode}
          setParentKeyword={setParentKeyword}
          showAIEnhancementsPanel={showAIEnhancementsPanel}
          showResponseStructurePanel={showResponseStructurePanel}
          showEnhancedPromptPanel={showEnhancedPromptPanel}
          onToggleAIEnhancements={onToggleAIEnhancements}
          onToggleResponseStructure={onToggleResponseStructure}
          onToggleEnhancedPrompt={onToggleEnhancedPrompt}
          zoomLevel={zoomLevel}
          onZoomIn={onZoomIn}
          onZoomOut={onZoomOut}
          onResetZoom={onResetZoom}
          isMobileView={isMobileView}
          magicToolsInputs={magicToolsInputs}
        />
      </div>

      {/* Quick Stats removed - metrics shown in dashboard */}
    </div>
  );
};
