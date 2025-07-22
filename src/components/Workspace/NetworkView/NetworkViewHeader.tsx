import React from 'react';
import { Download, Eye, EyeOff, Filter, Search } from 'lucide-react';
import { Project, Node } from '../../../types';

interface NetworkViewHeaderProps {
  currentProject: Project;
  mode: 'analysis' | 'interactive';
  setMode: (mode: 'analysis' | 'interactive') => void;
  activeNodes: Node[];
  showInactive: boolean;
  setShowInactive: (show: boolean) => void;
  toggleFullscreen: () => void;
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  selectedLayer: number | null;
  setSelectedLayer: (layer: number | null) => void;
}

const NetworkViewHeader: React.FC<NetworkViewHeaderProps> = ({
  currentProject,
  mode,
  setMode,
  activeNodes,
  showInactive,
  setShowInactive,
  toggleFullscreen,
  searchTerm,
  setSearchTerm,
  selectedLayer,
  setSelectedLayer
}) => {
  const handleExport = () => {
    const data = {
      projectName: currentProject.name,
      nodes: currentProject.networkState.nodes,
      connections: currentProject.networkState.connections,
      timestamp: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentProject.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_network.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm border-b border-slate-200 dark:border-slate-700 p-4 flex-shrink-0 transition-colors duration-300">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between space-y-4 lg:space-y-0">
        <div className="flex items-center space-x-4">
          <div>
            <h2 className="text-lg lg:text-xl font-bold text-slate-800 dark:text-slate-200 break-words">
              {currentProject.name} - {mode === 'interactive' 
                ? 'Interactive Network' 
                : 'Network Analysis'
              }
            </h2>
            <p className="text-slate-600 dark:text-slate-400 text-sm">
              {mode === 'interactive' 
                ? 'Real-time neural network interaction' 
                : 'Static analysis and visualization'
              }
            </p>
          </div>
        </div>
        
        <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-3 sm:space-y-0 sm:space-x-3">
          {mode === 'interactive' && (
            <div className="flex items-center space-x-2 text-sm text-slate-600 dark:text-slate-400">
              <span>{activeNodes.length} active nodes</span>
            </div>
          )}
          
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setShowInactive(!showInactive)}
              className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-colors touch-manipulation ${
                showInactive 
                  ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 hover:bg-blue-200 dark:hover:bg-blue-800/50 active:bg-blue-300 dark:active:bg-blue-800' 
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 active:bg-slate-300 dark:active:bg-slate-600'
              }`}
            >
              {showInactive ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
              <span className="hidden sm:inline">Show All</span>
            </button>
            
            <button
              onClick={toggleFullscreen}
              className="flex items-center space-x-2 px-3 py-2 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 active:bg-slate-300 dark:active:bg-slate-600 rounded-lg transition-colors touch-manipulation"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M8 3H5a2 2 0 0 0-2 2v3m18 0V5a2 2 0 0 0-2-2h-3m0 18h3a2 2 0 0 0 2-2v-3M3 16v3a2 2 0 0 0 2 2h3" />
              </svg>
              <span className="hidden sm:inline">Fullscreen</span>
            </button>
            
            <button
              onClick={handleExport}
              className="flex items-center space-x-2 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 active:bg-green-800 transition-colors touch-manipulation"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Export</span>
            </button>
          </div>
        </div>
      </div>
      
      {/* Filters (Analysis Mode) */}
      {mode === 'analysis' && (
        <div className="flex flex-col sm:flex-row items-start sm:items-center space-y-4 sm:space-y-0 sm:space-x-4 mt-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-slate-400 dark:text-slate-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search nodes and keywords..."
              className="w-full pl-10 pr-4 py-2 border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
            />
          </div>
          
          <div className="flex items-center space-x-2">
            <Filter className="w-4 h-4 text-slate-400 dark:text-slate-500" />
            <select
              value={selectedLayer ?? ''}
              onChange={(e) => setSelectedLayer(e.target.value ? parseInt(e.target.value) : null)}
              className="px-3 py-2 border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
            >
              <option value="">All Layers</option>
              <option value="0">Input Layer</option>
              <option value="1">Hidden Layer 1</option>
              <option value="2">Hidden Layer 2</option>
              <option value="3">Output Layer</option>
            </select>
          </div>
        </div>
      )}
    </div>
  );
};

export default NetworkViewHeader;