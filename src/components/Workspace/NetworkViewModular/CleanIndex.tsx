// Clean Modular NetworkView - Reduced Clutter Version

import React, { useState, useEffect } from 'react';
import { useNetworkState } from '../../../hooks/useNetworkState';
import { NetworkNode } from './types/networkView.types';

// Import clean modular components
import { CleanControlsPanel } from './components/Controls/CleanControlsPanel';
import { AIPanel } from './components/AI/AIPanel';
import { NetworkCanvas } from './components/Network/NetworkCanvas';
import { LoadingSpinner } from './components/Common/LoadingSpinner';
import { ErrorBoundary } from './components/Common/ErrorBoundary';

// Import services
import { storageService } from './services/storageService';

// Import hooks
import { useNetworkViewState } from './hooks/useNetworkViewState';

// Import the NetworkState type from our local types file
import { NetworkState } from './types/networkState.types';

interface CleanModularNetworkViewProps {
  className?: string;
  customNetworkState?: NetworkState; // Properly typed mock network state for testing
}

export const CleanModularNetworkView: React.FC<CleanModularNetworkViewProps> = ({
  className = '',
  customNetworkState,
}) => {
  // Use provided network state if available, otherwise use the hook
  const networkStateHook = useNetworkState();
  const networkState = customNetworkState || networkStateHook.networkState;
  const { state, actions } = useNetworkViewState();
  const panelWidth = { controls: 320, ai: 400 }; // Default widths
  const [isInitialized, setIsInitialized] = useState(false);
  
  // Simplified project data
  const project = { name: 'The Tube' };
  const projectLoading = false;

  // Initialize services
  useEffect(() => {
    const initializeServices = async () => {
      try {
        // Load minimal preferences
        const preferences = storageService.getPreferences();
        if (preferences?.tokenLimit) {
          actions.setTokenLimit(preferences.tokenLimit);
        }
        // Skip aiProvider for now as it's not in the state

        setIsInitialized(true);
      } catch (error) {
        console.error('Failed to initialize services:', error);
        setIsInitialized(true); // Continue anyway
      }
    };

    initializeServices();
  }, [actions]);

  // Handle AI panel toggle
  const handleAIToggle = () => {
    actions.setShowAIPanel(!state.showAIPanel);
  };

  // Handle settings (simplified)
  const handleSettingsOpen = () => {
    console.log('Settings opened');
  };

  if (projectLoading || !isInitialized) {
    return (
      <div className="flex items-center justify-center h-full">
        <LoadingSpinner size="lg" text="Loading network..." />
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className={`h-full flex flex-col bg-slate-50 dark:bg-slate-900 ${className}`}>
        
        {/* Simplified Toolbar */}
        <div className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 py-3 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center space-x-3">
            <h1 className="text-lg font-semibold text-slate-800 dark:text-slate-200">
              {project.name}
            </h1>
          </div>
          <div className="flex items-center space-x-3">
            <button
              onClick={handleAIToggle}
              className={`px-3 py-1.5 text-sm rounded-lg transition-colors ${
                state.showAIPanel
                  ? 'bg-blue-500 text-white'
                  : 'bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              AI Panel
            </button>
            <button
              onClick={handleSettingsOpen}
              className="p-2 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 rounded-lg"
            >
              Settings
            </button>
          </div>
        </div>

        {/* Main Content Area - Mobile Responsive Layout */}
        <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
          
          {/* Mobile Controls Toggle */}
          <div className="md:hidden bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-4 py-2">
            <button
              onClick={() => actions.setShowControlsPanel(!state.showControlsPanel)}
              className="flex items-center space-x-2 text-sm font-medium text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            >
              <span>Controls</span>
              <span className={`transform transition-transform ${state.showControlsPanel ? 'rotate-180' : ''}`}>▼</span>
            </button>
          </div>

          {/* Left Sidebar - Clean Controls with Token Limit (Mobile Responsive) */}
          <div className={`
            ${state.showControlsPanel ? 'block' : 'hidden'} md:block
            w-full md:w-auto md:flex-shrink-0
            ${state.showControlsPanel ? 'absolute md:relative z-20 md:z-auto' : ''}
            ${state.showControlsPanel ? 'inset-x-0 top-0 md:inset-auto' : ''}
          `}>
            <CleanControlsPanel
              isOpen={state.showControlsPanel}
              onToggle={() => actions.setShowControlsPanel(!state.showControlsPanel)}
              tokenLimit={state.tokenLimit}
              onTokenLimitChange={actions.setTokenLimit}
              width={panelWidth.controls}
              onResize={(width: number) => console.log('Controls panel resized:', width)}
            />
          </div>

          {/* Main Network Canvas */}
          <div className="flex-1 relative">
            <NetworkCanvas
              networkState={networkState}
              showLabels={state.showLabels}
              zoomLevel={state.zoomLevel}
              onNodeClick={(node: NetworkNode) => console.log('Node clicked:', node)}
              onCanvasClick={() => console.log('Canvas clicked')}
              className="w-full h-full"
            />
            
            {/* Network stats moved to controls panel - no bottom overlay */}
          </div>

          {/* Right Sidebar - AI Panel (Mobile Responsive) */}
          {state.showAIPanel && (
            <div className={`
              w-full md:w-auto md:flex-shrink-0
              ${state.showAIPanel ? 'absolute md:relative z-30 md:z-auto' : ''}
              ${state.showAIPanel ? 'inset-0 md:inset-auto' : ''}
              md:max-w-md
            `}>
              <AIPanel
                isOpen={state.showAIPanel}
                onClose={() => actions.setShowAIPanel(false)}
                response={state.aiResponse}
                isLoading={state.isLoadingAI}
                error={state.aiError}
                width={panelWidth.ai}
                onResize={(width) => console.log('AI panel resized:', width)}
              />
            </div>
          )}
        </div>
      </div>
    </ErrorBoundary>
  );
};

export default CleanModularNetworkView;
