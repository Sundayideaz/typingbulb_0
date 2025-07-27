import React, { useState } from 'react';
import { FolderOpen, Monitor, TestTube, Database, Bug, BarChart3, ArrowLeft, Network, Link, Play, BookOpen, Menu, X, ChevronLeft, ChevronRight, Tag, Settings, PaintBucket } from 'lucide-react';
import { WorkspaceView } from '../../types';
import { ProjectsView, NetworkView, TestingView, StorageView, DebugView } from './index';
import { useProjectManager } from '../../hooks/useProjectManager';
import NodeManager from '../Management/NodeManager';
import ConnectionManager from '../Management/ConnectionManager';
import ScenarioManager from '../Management/ScenarioManager';
import KeywordCategoriesManager from '../Management/KeywordCategoriesManager';
import LayerManager from '../LayerManager';
import IntegrationGuide from '../Management/IntegrationGuide';
import ProjectSettingsView from '../Settings/ProjectSettingsView';
import ThemeToggle from '../ThemeToggle';
// Firebase connection indicator removed
import { useTheme } from '../../contexts/ThemeContext';


type ExtendedWorkspaceView = WorkspaceView | 'nodes' | 'connections' | 'scenarios' | 'integration-guide' | 'keyword-categories' | 'settings' | 'layers';

const WorkspaceInterface: React.FC = () => {
  const [activeView, setActiveView] = useState<ExtendedWorkspaceView>('projects');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { currentProject, loading } = useProjectManager();
  const { theme } = useTheme();

  const views = [
    // 1. Main Tools (Keep visible)
    { id: 'projects', name: 'Projects', icon: FolderOpen, description: 'Manage your projects', category: 'main' },
    { id: 'network', name: 'Network View', icon: Monitor, description: 'Interactive neural network', category: 'main' },
    { id: 'settings', name: 'Settings', icon: Settings, description: 'Project configuration', category: 'main' },
    
    // 2. Management (Removed problematic components)
    { id: 'keyword-categories', name: 'Keywords', icon: Tag, description: 'Manage keyword categories', category: 'management' },
    { id: 'layers', name: 'Layers', icon: PaintBucket, description: 'Manage network layers', category: 'management' },
    { id: 'nodes', name: 'Nodes', icon: Network, description: 'Detailed node management', category: 'management' },
    { id: 'connections', name: 'Connections', icon: Link, description: 'Define data flow paths', category: 'management' },
    { id: 'scenarios', name: 'Scenarios', icon: Play, description: 'Create test scenarios', category: 'management' },
    
    // 3. User Guide
    { id: 'integration-guide', name: 'User Guide', icon: BookOpen, description: 'How to use the application', category: 'guide' },
    
    // 4. Other Tools
    { id: 'testing', name: 'Testing Suite', icon: TestTube, description: 'Test and validate', category: 'other' },
    { id: 'debug', name: 'Debug Panel', icon: Bug, description: 'Advanced debugging', category: 'other' },
    { id: 'storage', name: 'Data Storage', icon: Database, description: 'Manage saved data', category: 'other' },

  ];

  const handleProjectSelect = (projectId: string) => {
    console.log('Project selected in WorkspaceInterface:', projectId);
    // When a project is selected, switch to network view
    setActiveView('network');
    setIsMobileSidebarOpen(false);
  };

  const handleViewChange = (view: ExtendedWorkspaceView) => {
    setActiveView(view);
    setIsMobileSidebarOpen(false);
  };

  const toggleSidebar = () => {
    setIsCollapsed(!isCollapsed);
  };

  const renderContent = () => {
    // Show loading state while projects are being loaded
    if (loading) {
      return (
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
            <p className="text-slate-600 dark:text-slate-400">Loading workspace...</p>
          </div>
        </div>
      );
    }

    switch (activeView) {
      case 'projects':
        return <ProjectsView onProjectSelect={handleProjectSelect} />;
      case 'network':
        return <NetworkView />;
      case 'testing':
        return <TestingView />;
      case 'storage':
        return <StorageView />;
      case 'debug':
        return <DebugView />;
      // Management views
      case 'integration-guide':
        return <IntegrationGuide />;
      case 'keyword-categories':
        return <KeywordCategoriesManager />;
      case 'layers':
        return <LayerManager />;
      case 'nodes':
        return <NodeManager />;
      case 'connections':
        return <ConnectionManager />;
      case 'scenarios':
        return <ScenarioManager />;
      case 'settings':
        return <ProjectSettingsView />;

      default:
        return <ProjectsView onProjectSelect={handleProjectSelect} />;
    }
  };

  // Show project requirement message if no project is selected and not on projects view
  const showProjectRequired = !loading && !currentProject && activeView !== 'projects' && activeView !== 'integration-guide';

  // Get views by category
  const mainViews = views.filter(v => v.category === 'main');
  const managementViews = views.filter(v => v.category === 'management');
  const guideViews = views.filter(v => v.category === 'guide');
  const otherViews = views.filter(v => v.category === 'other');

  const renderNavSection = (sectionViews: typeof views, title: string, gradient: string) => (
    <>
      {!isCollapsed && (
        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">{title}</div>
      )}
      {sectionViews.map(view => {
        const Icon = view.icon;
        const isDisabled = !loading && !currentProject && view.id !== 'projects' && view.id !== 'integration-guide';
        
        return (
          <div key={view.id} className="relative group">
            <button
              onClick={() => !isDisabled && handleViewChange(view.id as ExtendedWorkspaceView)}
              disabled={isDisabled}
              className={`w-full flex items-center ${isCollapsed ? 'justify-center px-2 py-3' : 'space-x-3 px-3 py-3'} rounded-lg transition-all touch-manipulation ${
                activeView === view.id
                  ? `bg-gradient-to-r ${gradient} text-white shadow-lg`
                  : isDisabled
                  ? 'text-slate-400 dark:text-slate-600 cursor-not-allowed opacity-50'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200 active:bg-slate-200 dark:active:bg-slate-700'
              }`}
            >
              <Icon className="w-5 h-5 flex-shrink-0" />
              {!isCollapsed && (
                <div className="text-left min-w-0 flex-1">
                  <div className="font-medium truncate">{view.name}</div>
                  <div className="text-xs opacity-75 truncate">{view.description}</div>
                </div>
              )}
            </button>
            
            {/* Tooltip for collapsed mode */}
            {isCollapsed && (
              <div className="absolute left-full ml-2 top-1/2 transform -translate-y-1/2 bg-slate-800 dark:bg-slate-700 text-white text-sm px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
                {view.name}
                <div className="absolute left-0 top-1/2 transform -translate-x-1 -translate-y-1/2 border-4 border-transparent border-r-slate-800 dark:border-r-slate-700"></div>
              </div>
            )}
          </div>
        );
      })}
    </>
  );

  return (
    <div className="h-full flex bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 transition-colors duration-300">
      {/* Mobile Sidebar Toggle */}
      <button
        onClick={() => setIsMobileSidebarOpen(true)}
        className="md:hidden fixed top-20 left-4 z-50 p-2 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg"
        aria-label="Open sidebar"
      >
        <Menu className="w-5 h-5 text-slate-600 dark:text-slate-300" />
      </button>

      {/* Mobile Sidebar Overlay */}
      {isMobileSidebarOpen && (
        <div 
          className="md:hidden fixed inset-0 bg-black bg-opacity-50 z-40"
          onClick={() => setIsMobileSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <div className={`
        fixed md:relative inset-y-0 left-0 z-50 md:z-auto
        ${isCollapsed ? 'w-16' : 'w-80 md:w-64 lg:w-72 xl:w-80'}
        bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm border-r border-slate-200 dark:border-slate-700
        transform transition-all duration-300 ease-in-out
        ${isMobileSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        overflow-y-auto flex-shrink-0
      `}>
        <div className={`${isCollapsed ? 'p-2' : 'p-4'} transition-all duration-300`}>
          {/* Mobile Close Button */}
          <div className="md:hidden flex items-center justify-between mb-4">
            <div className="flex items-center space-x-2">
              <div className="p-2 bg-gradient-to-r from-teal-500 to-blue-600 rounded-lg">
                <BarChart3 className="w-5 h-5 text-white" />
              </div>
              {!isCollapsed && (
                <div>
                  <h2 className="font-bold text-slate-800 dark:text-slate-200">Workspace</h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">Analysis & Tools</p>
                </div>
              )}
            </div>
            <button
              onClick={() => setIsMobileSidebarOpen(false)}
              className="p-2 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Desktop Header with Collapse Toggle */}
          <div className="hidden md:flex items-center justify-between mb-6">
            <div className="flex items-center space-x-2">
              <div className="p-2 bg-gradient-to-r from-teal-500 to-blue-600 rounded-lg">
                <BarChart3 className="w-5 h-5 text-white" />
              </div>
              {!isCollapsed && (
                <div>
                  <h2 className="font-bold text-slate-800 dark:text-slate-200">Workspace</h2>
                  <p className="text-xs text-slate-600 dark:text-slate-400">Analysis & Tools</p>
                </div>
              )}
            </div>
            <button
              onClick={toggleSidebar}
              className="p-1.5 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            >
              {isCollapsed ? (
                <ChevronRight className="w-4 h-4" />
              ) : (
                <ChevronLeft className="w-4 h-4" />
              )}
            </button>
          </div>
          
          {/* 1. Main Tools */}
          <nav className="space-y-2 mb-6">
            {renderNavSection(mainViews, 'Main Tools', 'from-teal-500 to-blue-600')}
          </nav>

          {/* 2. Management */}
          <nav className="space-y-2 mb-6">
            {renderNavSection(managementViews, 'Management', 'from-purple-500 to-pink-600')}
          </nav>

          {/* 3. User Guide */}
          <nav className="space-y-2 mb-6">
            {renderNavSection(guideViews, 'User Guide', 'from-green-500 to-teal-600')}
          </nav>

          {/* 4. Other Tools */}
          <nav className="space-y-2">
            {renderNavSection(otherViews, 'Other Tools', 'from-orange-500 to-red-600')}
          </nav>

          {/* Back to Projects Button (when project is selected and not on projects view) */}
          {currentProject && activeView !== 'projects' && !loading && (
            <div className={`mt-6 pt-4 border-t border-slate-200 dark:border-slate-700 ${isCollapsed ? 'px-0' : ''}`}>
              <div className="relative group">
                <button
                  onClick={() => handleViewChange('projects')}
                  className={`w-full flex items-center ${isCollapsed ? 'justify-center px-2 py-2' : 'space-x-2 px-3 py-2'} text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 active:bg-slate-200 dark:active:bg-slate-700 rounded-lg transition-colors touch-manipulation`}
                >
                  <ArrowLeft className="w-4 h-4 flex-shrink-0" />
                  {!isCollapsed && <span>Back to Projects</span>}
                </button>
                
                {/* Tooltip for collapsed mode */}
                {isCollapsed && (
                  <div className="absolute left-full ml-2 top-1/2 transform -translate-y-1/2 bg-slate-800 dark:bg-slate-700 text-white text-sm px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
                    Back to Projects
                    <div className="absolute left-0 top-1/2 transform -translate-x-1 -translate-y-1/2 border-4 border-transparent border-r-slate-800 dark:border-r-slate-700"></div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Theme Toggle (Mobile) */}
          {!isCollapsed && (
            <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-700 md:hidden">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  {theme === 'dark' ? 'Dark Mode' : 'Light Mode'}
                </span>
                <ThemeToggle size="sm" />
              </div>
            </div>
          )}

          {/* Connection Status removed */}

          {/* Quick Tip */}
          {!loading && !isCollapsed && (
            <div className="mt-6 p-3 bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-900/20 dark:to-pink-900/20 border border-purple-200 dark:border-purple-800/30 rounded-lg">
              <h3 className="text-sm font-semibold text-purple-800 dark:text-purple-300 mb-1">💡 Quick Tip</h3>
              <p className="text-xs text-purple-700 dark:text-purple-400 leading-relaxed">
                {activeView === 'integration-guide' && "Learn how to use the application effectively with our comprehensive guide."}
                {activeView === 'keyword-categories' && "Organize keywords into categories and easily apply them to nodes."}
                {activeView === 'nodes' && "Create nodes with relevant keywords to enable smart activation."}
                {activeView === 'connections' && "Higher weights (0.7-1.0) create stronger relationships between nodes."}
                {activeView === 'scenarios' && "Test scenarios help validate your network's behavior patterns."}
                {activeView === 'testing' && "Run comprehensive tests to validate your network behavior and performance."}
                {activeView === 'debug' && "Monitor network performance and troubleshoot issues with detailed logs."}
                {activeView === 'storage' && "Manage your data with checkpoints, backups, and export capabilities."}
                {activeView === 'settings' && "Configure your project settings and manage network layers."}
                {!['integration-guide', 'keyword-categories', 'nodes', 'connections', 'scenarios', 'testing', 'debug', 'storage', 'settings'].includes(activeView) && "Explore our organized workspace with main tools, management features, and advanced utilities."}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Expand Arrow for Collapsed Sidebar */}
      {isCollapsed && (
        <div className="hidden md:block fixed left-16 top-1/2 transform -translate-y-1/2 z-30">
          <button
            onClick={toggleSidebar}
            className="p-2 bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm border border-slate-200 dark:border-slate-700 rounded-r-lg shadow-lg hover:bg-white dark:hover:bg-slate-800 hover:shadow-xl transition-all duration-200 group"
            title="Expand sidebar"
            aria-label="Expand sidebar"
          >
            <ChevronRight className="w-4 h-4 text-slate-600 dark:text-slate-300 group-hover:text-slate-800 dark:group-hover:text-slate-100 transition-colors" />
          </button>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto md:ml-0">
        {showProjectRequired ? (
          <div className="flex items-center justify-center h-full p-4">
            <div className="text-center max-w-md">
              <FolderOpen className="w-16 h-16 mx-auto text-slate-300 dark:text-slate-600 mb-4" />
              <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200 mb-2">No Project Selected</h3>
              <p className="text-slate-600 dark:text-slate-400 mb-6">Please select a project to access this feature</p>
              <button
                onClick={() => handleViewChange('projects')}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 active:bg-blue-800 transition-colors touch-manipulation"
              >
                Go to Projects
              </button>
            </div>
          </div>
        ) : (
          renderContent()
        )}
      </div>

    </div>
  );
};

export default WorkspaceInterface;