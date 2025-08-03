// Simplified Modular NetworkView Component
import React, { useState } from 'react';

// Import modular components
import { PrimaryToolbar } from './components/Layout/PrimaryToolbar';
import { ControlsPanel } from './components/Controls/ControlsPanel';
import { AIPanel } from './components/AI/AIPanel';
import { NetworkCanvas } from './components/Network/NetworkCanvas';

interface SimpleModularNetworkViewProps {
  className?: string;
}

export const SimpleModularNetworkView: React.FC<SimpleModularNetworkViewProps> = ({
  className = '',
}) => {
  // Simple state management
  const [mode, setMode] = useState<'analysis' | 'interactive'>('analysis');
  const [showControlsPanel, setShowControlsPanel] = useState(true);
  const [showAIPanel, setShowAIPanel] = useState(false);

  // Mock project data
  const project = { name: 'Sample Project' };

  // Simple handlers
  const handleModeChange = (newMode: 'analysis' | 'interactive') => {
    setMode(newMode);
  };

  const handleAIToggle = () => {
    setShowAIPanel(!showAIPanel);
  };

  const handleSettingsOpen = () => {
    console.log('Settings opened');
  };

  const handleNodeClick = (node: any) => {
    console.log('Node clicked:', node);
  };

  const handleNodeHover = (node: any) => {
    console.log('Node hovered:', node);
  };

  const handleCanvasClick = () => {
    console.log('Canvas clicked');
  };

  return (
    <div className={`h-full flex flex-col bg-slate-50 dark:bg-slate-900 ${className}`}>
      {/* Primary Toolbar */}
      <PrimaryToolbar
        projectName={project.name}
        mode={mode}
        onModeChange={handleModeChange}
        onAIToggle={handleAIToggle}
        onSettingsOpen={handleSettingsOpen}
        className="flex-shrink-0"
      />

      {/* Main Content Area */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar - Controls Panel */}
        <ControlsPanel
          isOpen={showControlsPanel}
          onToggle={() => setShowControlsPanel(!showControlsPanel)}
          mode={mode}
          width={320}
          onResize={(width) => {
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
        <AIPanel
          isOpen={showAIPanel}
          width={400}
          onResize={(width) => {
            console.log('AI panel resized to:', width);
          }}
        />
      </div>
    </div>
  );
};

export default SimpleModularNetworkView;
