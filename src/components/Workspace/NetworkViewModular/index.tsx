// Modular NetworkView Component - Main Orchestrator

import React, { useState, useEffect } from 'react';
import { useNetworkState } from '../../../hooks/useNetworkState';

// Import modular components
import { PrimaryToolbar } from './components/Layout/PrimaryToolbar';
import { ControlsPanel } from './components/Controls/ControlsPanel';
import { AIPanel } from './components/AI/AIPanel';
import { NetworkCanvas } from './components/Network/NetworkCanvas';

// Import services
import { networkService } from './services/networkService';
import { storageService } from './services/storageService';

// Import hooks
import { useNetworkViewState } from './hooks/useNetworkViewState';
import { useResponsiveLayout } from './hooks/useResponsiveLayout';

interface ModularNetworkViewProps {
  className?: string;
}

export const ModularNetworkView: React.FC<ModularNetworkViewProps> = ({
  className = '',
}) => {
  const { networkState } = useNetworkState();
  const { state, actions } = useNetworkViewState();
  const { panelWidth } = useResponsiveLayout();
  const [isInitialized, setIsInitialized] = useState(false);
  
  // Mock project data for now
  const project = { name: 'Sample Project' };
  const projectLoading = false;

  // Initialize services and load preferences
  useEffect(() => {
    const initializeServices = async () => {
      try {
        // Load user preferences
        const preferences = storageService.getPreferences();
        if (preferences) {
          Object.entries(preferences).forEach(([key, value]) => {
            const actionName = `set${key.charAt(0).toUpperCase() + key.slice(1)}`;
            if (actions[actionName as keyof typeof actions]) {
              (actions[actionName as keyof typeof actions] as any)(value);
            }
          });
        }

        // Initialize network service if we have network data
        if (networkState?.nodes && networkState?.connections) {
          await networkService.initializeNetwork({
            nodes: networkState.nodes as any,
            connections: networkState.connections as any,
          });
        }

        setIsInitialized(true);
      } catch (error) {
        console.error('Failed to initialize services:', error);
      }
    };

    initializeServices();
  }, [networkState, actions]);

  // Save preferences when state changes
  useEffect(() => {
    if (isInitialized) {
      const preferences = {
        mode: state.mode,
        tokenLimit: state.tokenLimit,
        selectedAIProvider: state.selectedAIProvider,
        showInactive: state.showInactive,
        showLabels: state.showLabels,
        zoomLevel: state.zoomLevel,
        showControlsPanel: state.showControlsPanel,
        showAIPanel: state.showAIPanel,
      };
      storageService.savePreferences(preferences);
    }
  }, [
    state.mode,
    state.tokenLimit,
    state.selectedAIProvider,
    state.showInactive,
    state.showLabels,
    state.zoomLevel,
    state.showControlsPanel,
    state.showAIPanel,
    isInitialized,
  ]);

  // Handle project loading
  useEffect(() => {
    if (project && !projectLoading && networkState) {
      // Initialize network data when project loads
      networkService.initializeNetwork({
        nodes: networkState.nodes as any || [],
        connections: networkState.connections as any || [],
      }).catch(error => {
        console.error('Failed to initialize network:', error);
      });
    }
  }, [project, projectLoading, networkState]);

  // Handle AI toggle
  const handleAIToggle = () => {
    actions.setShowAIPanel(!state.showAIPanel);
  };

  // Handle mode change
  const handleModeChange = (mode: 'analysis' | 'interactive') => {
    actions.setMode(mode);
  };

  // Handle settings
  const handleSettingsOpen = () => {
    // Open settings modal or panel
    console.log('Settings opened');
  };

  // Handle node interactions
  const handleNodeClick = (node: any) => {
    console.log('Node clicked:', node);
    // Could highlight connected nodes, show details, etc.
  };

  const handleNodeHover = (node: any) => {
    console.log('Node hovered:', node);
    // Could show tooltip, preview connections, etc.
  };

  const handleCanvasClick = () => {
    console.log('Canvas clicked');
    // Could clear selections, hide tooltips, etc.
  };

  if (projectLoading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        <span className="ml-3 text-slate-600 dark:text-slate-400">Loading project...</span>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200 mb-2">
            No Project Selected
          </h3>
          <p className="text-slate-600 dark:text-slate-400">
            Please select a project to view the network.
          </p>
        </div>
      </div>
    );
  }

  if (!isInitialized) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-500"></div>
        <span className="ml-3 text-slate-600 dark:text-slate-400">Initializing...</span>
      </div>
    );
  }

  return (
    <div className={`h-full flex flex-col bg-slate-50 dark:bg-slate-900 ${className}`}>
      {/* Primary Toolbar */}
      <PrimaryToolbar
        projectName={project.name}
        mode={state.mode}
        onModeChange={handleModeChange}
        onAIToggle={handleAIToggle}
        onSettingsOpen={handleSettingsOpen}
        className="flex-shrink-0"
      />

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar - Controls Panel */}
        <ControlsPanel
          isOpen={state.showControlsPanel}
          onToggle={() => actions.setShowControlsPanel(!state.showControlsPanel)}
          mode={state.mode}
          width={panelWidth.controls}
          onResize={(width) => {
            // Handle panel resize if needed
            console.log('Controls panel resized to:', width);
          }}
        />

        {/* Main Network Canvas */}
        <div className="flex-1 relative">
          <NetworkCanvas
            onNodeClick={handleNodeClick}
            onNodeHover={handleNodeHover}
            onCanvasClick={handleCanvasClick}
            className="h-full"
          />
        </div>

        {/* Right Sidebar - AI Panel */}
        {state.showAIPanel && (
          <AIPanel
            isOpen={state.showAIPanel}
            onClose={() => actions.setShowAIPanel(false)}
            response={state.aiResponse}
            isLoading={state.isLoadingAI}
            error={state.aiError}
            width={panelWidth.ai}
            onResize={(width) => console.log('AI panel resized:', width)}
          />
        )}
      </div>
    </div>
  );
};

export default ModularNetworkView;
