import React from 'react';
import NetworkControls from '../../../NetworkView/NetworkControls';
import { ControlPanelProps } from '../../types';

const ControlsPanel: React.FC<ControlPanelProps> = ({
  networkState,
  currentProject,
  onReset,
  sendToLLM,
  onNodeClick,
  useBulbMode,
  setUseBulbMode,
  setParentKeyword,
  showAIEnhancementsPanel,
  showResponseStructurePanel,
  showEnhancedPromptPanel,
  onToggleAIEnhancements,
  onToggleResponseStructure,
  onToggleEnhancedPrompt
}) => {
  return (
    <div className="h-full bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 overflow-y-auto">
      <div className="p-4">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Interactive Controls
        </h3>
        
        {/* Use existing NetworkControls component */}
        {networkState && currentProject ? (
          <NetworkControls
            networkState={networkState}
            currentProject={currentProject}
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
          />
        ) : (
          <div className="text-gray-500 dark:text-gray-400">
            Loading network data...
          </div>
        )}
      </div>
    </div>
  );
};

export default ControlsPanel;
