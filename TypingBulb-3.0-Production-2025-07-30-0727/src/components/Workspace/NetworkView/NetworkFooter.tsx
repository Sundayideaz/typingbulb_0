import React from 'react';
import { Project, Node, Connection, NetworkState } from '../../../types';

interface NetworkFooterProps {
  currentProject: Project;
  filteredNodes: Node[];
  filteredConnections: Connection[];
  networkState: NetworkState;
}

const NetworkFooter: React.FC<NetworkFooterProps> = ({
  currentProject,
  filteredNodes,
  filteredConnections,
  networkState
}) => {
  return (
    <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm border-t border-slate-200 dark:border-slate-700 p-4 flex-shrink-0 transition-colors duration-300">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between text-sm text-slate-600 dark:text-slate-400 space-y-2 lg:space-y-0">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span>Project: <strong className="break-words">{currentProject.name}</strong></span>
          <span>•</span>
          <span>Showing {filteredNodes.length} of {networkState.nodes.length} nodes</span>
          <span>•</span>
          <span>{filteredConnections.length} connections</span>
          <span>•</span>
          <span>{filteredNodes.filter(n => n.activated).length} active</span>
        </div>
        
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span>Total Activations: {networkState.metrics.totalActivations}</span>
          <span>•</span>
          <span>
            Connection Utilization: {Math.round((filteredConnections.filter(c => c.activated).length / filteredConnections.length || 0) * 100)}%
          </span>
        </div>
      </div>
    </div>
  );
};

export default NetworkFooter;