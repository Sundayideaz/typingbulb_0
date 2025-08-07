import React, { useState, useEffect } from 'react';
import { useProjectManager } from '../../hooks/useProjectManager';
import { useTheme } from '../../contexts/ThemeContext';
import { Settings, RotateCcw } from 'lucide-react';
import LayerManager from '../LayerManager';

const ProjectSettingsView: React.FC = () => {
  const { currentProject, updateProject, forceSync } = useProjectManager();
  const { theme, toggleTheme } = useTheme();
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [debounceDelay, setDebounceDelay] = useState<number>(500); // Default to 500ms
  
  // Initialize debounce delay from project settings when project changes
  useEffect(() => {
    console.log('Project settings changed:', currentProject?.settings);
    console.log('Current keywordDebounceDelay:', currentProject?.settings?.keywordDebounceDelay);
    
    if (currentProject?.settings?.keywordDebounceDelay !== undefined) {
      console.log('Setting debounceDelay state to:', currentProject.settings.keywordDebounceDelay);
      setDebounceDelay(currentProject.settings.keywordDebounceDelay);
    } else {
      console.log('Using default debounceDelay: 500ms');
      setDebounceDelay(500); // Default value
    }
  }, [currentProject?.id, currentProject?.settings]);

  if (!currentProject) {
    return (
      <div className="flex items-center justify-center h-full p-4">
        <div className="text-center max-w-md">
          <Settings className="w-16 h-16 mx-auto text-slate-300 dark:text-slate-600 mb-4" />
          <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200 mb-2">No Project Selected</h3>
          <p className="text-slate-600 dark:text-slate-400 mb-6">Please select a project to access settings</p>
        </div>
      </div>
    );
  }

  // Layer management is now handled by the unified LayerManager component
  // which directly interacts with layerService

  const saveProjectSettings = async (updatedProject: typeof currentProject) => {
    try {
      setSaveMessage(null);
      
      // Ensure settings object has all required properties
      const completeSettings = {
        ...updatedProject.settings,
        // Set default value if keywordDebounceDelay is missing
        keywordDebounceDelay: updatedProject.settings.keywordDebounceDelay || 500
      };
      
      // Create a final project object with complete settings
      const finalProject = {
        ...updatedProject,
        settings: completeSettings
      };
      
      console.log('Saving project settings:', finalProject.settings);
      
      // Make sure we pass the project ID to updateProject
      await updateProject(finalProject.id, finalProject);
      
      // Force project context to refresh so other components see changes immediately
      forceSync();
      console.log('🔄 PROJECT_SYNC: Forced project context refresh - changes should persist across views');
      
      setSaveMessage({
        type: 'success',
        text: 'Settings saved successfully'
      });
      
      // Clear success message after 3 seconds
      setTimeout(() => {
        setSaveMessage(null);
      }, 3000);
    } catch (error) {
      console.error('Error saving project settings:', error);
      setSaveMessage({
        type: 'error',
        text: 'Failed to save settings. Please try again.'
      });
    }
  };

  return (
    <div className="h-full overflow-y-auto bg-slate-50 dark:bg-slate-900 transition-colors">
      <div className="max-w-4xl mx-auto p-4 md:p-6 lg:p-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-100">
              Project Settings
            </h1>
            <p className="text-slate-600 dark:text-slate-400">
              Configure {currentProject.name}
            </p>
          </div>
          
          {saveMessage && (
            <div className={`px-4 py-2 rounded-lg text-sm ${
              saveMessage.type === 'success' 
                ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300' 
                : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
            }`}>
              {saveMessage.text}
            </div>
          )}
        </div>
        
        {/* Settings Sections */}
        <div className="space-y-8">
          {/* General Settings */}
          <section className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="p-4 md:p-6 border-b border-slate-200 dark:border-slate-700">
              <h2 className="text-lg font-medium text-slate-800 dark:text-slate-200">
                General Settings
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Basic project configuration options
              </p>
            </div>
            
            <div className="p-4 md:p-6 space-y-4">
              {/* Theme Setting */}
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-medium text-slate-800 dark:text-slate-200">
                    Application Theme
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Choose between light and dark mode
                  </p>
                </div>
                <div className="flex items-center">
                  <button
                    onClick={toggleTheme}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                      theme === 'dark' ? 'bg-blue-600' : 'bg-slate-200 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        theme === 'dark' ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                  <span className="ml-2 text-sm text-slate-600 dark:text-slate-400">
                    {theme === 'dark' ? 'Dark' : 'Light'}
                  </span>
                </div>
              </div>
              
              {/* Auto-save Setting */}
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-medium text-slate-800 dark:text-slate-200">
                    Auto-save Changes
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400">
                    Automatically save changes to your project
                  </p>
                </div>
                <div className="flex items-center">
                  <button
                    onClick={() => {
                      if (!currentProject) return;
                      
                      const updatedProject = {
                        ...currentProject,
                        settings: {
                          ...currentProject.settings,
                          autoSave: !currentProject.settings.autoSave
                        }
                      };
                      
                      saveProjectSettings(updatedProject);
                    }}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 ${
                      currentProject.settings.autoSave ? 'bg-blue-600' : 'bg-slate-200 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        currentProject.settings.autoSave ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                  <span className="ml-2 text-sm text-slate-600 dark:text-slate-400">
                    {currentProject.settings.autoSave ? 'On' : 'Off'}
                  </span>
                </div>
              </div>

              {/* Keyword Debounce Delay Slider */}
              <div className="pt-2">
                <div>
                  <h3 className="font-medium text-slate-800 dark:text-slate-200">
                    Keyword Input Sensitivity
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">
                    Adjust how quickly the network responds to your typing
                  </p>
                </div>
                <div className="flex flex-col space-y-2">
                  <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
                    <span>Fast (200ms)</span>
                    <span>Medium (500ms)</span>
                    <span>Slow (1000ms)</span>
                  </div>
                  
                  {/* Slider with tick marks */}
                  <div className="relative">
                    <input
                      type="range"
                      min="200"
                      max="1000"
                      step="100"
                      value={debounceDelay}
                      onChange={(e) => {
                        if (!currentProject) return;
                        
                        // Get the new debounce delay value
                        const newDebounceDelay = parseInt(e.target.value);
                        console.log('Setting debounce delay to:', newDebounceDelay);
                        
                        // Update local state immediately for responsive UI
                        setDebounceDelay(newDebounceDelay);
                        
                        // Create a copy of the current project with the updated setting
                        const updatedProject = {
                          ...currentProject,
                          settings: {
                            ...currentProject.settings,
                            keywordDebounceDelay: newDebounceDelay
                          }
                        };
                        
                        // Save the updated project settings
                        saveProjectSettings(updatedProject);
                      }}
                      className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-600 z-10 relative"
                    />
                    
                    {/* Tick marks */}
                    <div className="absolute w-full flex justify-between px-1 -mt-3 pointer-events-none">
                      {[200, 300, 400, 500, 600, 700, 800, 900, 1000].map((value) => (
                        <div key={value} className="flex flex-col items-center">
                          <div className="h-2 w-0.5 bg-slate-400 dark:bg-slate-500"></div>
                          <span className="text-xs text-slate-500 dark:text-slate-400 mt-1">{value}ms</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  <div className="text-center text-sm font-medium text-slate-700 dark:text-slate-300">
                    Selected: {debounceDelay}ms
                  </div>
                </div>
              </div>
            </div>
          </section>
          
          {/* Visualization Settings */}
          <section className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="p-4 md:p-6 border-b border-slate-200 dark:border-slate-700">
              <h2 className="text-lg font-medium text-slate-800 dark:text-slate-200">
                Visualization Settings
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Customize how the network visualization appears
              </p>
            </div>
            
            <div className="p-4 md:p-6 space-y-4">
              {/* Node Size Slider */}
              <div className="pt-2">
                <div>
                  <h3 className="font-medium text-slate-800 dark:text-slate-200">
                    Node Size
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">
                    Adjust the size of nodes in the network visualization
                  </p>
                </div>
                <div className="flex flex-col space-y-2">
                  <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
                    <span>Small (5px)</span>
                    <span>Default (20px)</span>
                    <span>Large (30px)</span>
                  </div>
                  
                  {/* Slider with tick marks */}
                  <div className="relative">
                    <input
                      type="range"
                      min="5"
                      max="30"
                      step="1"
                      value={currentProject.settings.nodeSize || 20}
                      onChange={(e) => {
                        if (!currentProject) return;
                        
                        // Get the new node size value
                        const newNodeSize = parseInt(e.target.value);
                        console.log('Setting node size to:', newNodeSize);
                        
                        // Create a copy of the current project with the updated setting
                        const updatedProject = {
                          ...currentProject,
                          settings: {
                            ...currentProject.settings,
                            nodeSize: newNodeSize
                          }
                        };
                        
                        // Save the updated project settings
                        saveProjectSettings(updatedProject);
                      }}
                      className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-600 z-10 relative"
                    />
                    
                    {/* Tick marks */}
                    <div className="absolute w-full flex justify-between px-1 -mt-3 pointer-events-none">
                      {[5, 10, 15, 20, 25, 30].map((value) => (
                        <div key={value} className="flex flex-col items-center">
                          <div className="h-2 w-0.5 bg-slate-400 dark:bg-slate-500"></div>
                          <span className="text-xs text-slate-500 dark:text-slate-400 mt-1">{value}px</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  <div className="text-center text-sm font-medium text-slate-700 dark:text-slate-300">
                    Selected: {currentProject.settings.nodeSize || 20}px
                  </div>
                </div>
              </div>
              
              {/* Font Size Slider */}
              <div className="pt-2">
                <div>
                  <h3 className="font-medium text-slate-800 dark:text-slate-200">
                    Label Font Size
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mb-2">
                    Adjust the size of text labels on network nodes
                  </p>
                </div>
                <div className="flex flex-col space-y-2">
                  <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 px-1">
                    <span>Small (3px)</span>
                    <span>Default (6px)</span>
                    <span>Large (12px)</span>
                  </div>
                  
                  {/* Slider with tick marks */}
                  <div className="relative">
                    <input
                      type="range"
                      min="3"
                      max="12"
                      step="1"
                      value={currentProject.settings.fontSize || 6}
                      onChange={(e) => {
                        if (!currentProject) return;
                        
                        // Get the new font size value
                        const newFontSize = parseInt(e.target.value);
                        console.log('Setting font size to:', newFontSize);
                        
                        // Create a copy of the current project with the updated setting
                        const updatedProject = {
                          ...currentProject,
                          settings: {
                            ...currentProject.settings,
                            fontSize: newFontSize
                          }
                        };
                        
                        // Save the updated project settings
                        saveProjectSettings(updatedProject);
                      }}
                      className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-600 z-10 relative"
                    />
                    
                    {/* Tick marks */}
                    <div className="absolute w-full flex justify-between px-1 -mt-3 pointer-events-none">
                      {[3, 6, 9, 12].map((value) => (
                        <div key={value} className="flex flex-col items-center">
                          <div className="h-2 w-0.5 bg-slate-400 dark:bg-slate-500"></div>
                          <span className="text-xs text-slate-500 dark:text-slate-400 mt-1">{value}px</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  
                  <div className="text-center text-sm font-medium text-slate-700 dark:text-slate-300">
                    Selected: {currentProject.settings.fontSize || 6}px
                  </div>
                </div>
              </div>
            </div>
          </section>
          
          {/* Network Layers */}
          <section className="bg-white dark:bg-slate-800 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 overflow-hidden">
            <div className="p-4 md:p-6 border-b border-slate-200 dark:border-slate-700">
              <h2 className="text-lg font-medium text-slate-800 dark:text-slate-200">
                Network Layers
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Manage the layers in your neural network
              </p>
            </div>
            
            <div className="p-4 md:p-6">
              <LayerManager />
            </div>
          </section>
          
          {/* Reset Button */}
          <div className="flex justify-end">
            <button
              onClick={() => {
                if (window.confirm('Are you sure you want to reset all settings to default? This cannot be undone.')) {
                  // Reset logic would go here
                  alert('This feature is not yet implemented.');
                }
              }}
              className="flex items-center space-x-2 px-4 py-2 bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-300 dark:hover:bg-slate-600 rounded-lg transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset to Default</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ProjectSettingsView;
