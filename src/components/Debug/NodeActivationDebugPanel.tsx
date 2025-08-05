/**
 * Node Activation Debug Panel
 * 
 * A debugging component that shows real-time node activation logs and analytics.
 * Useful for testing and monitoring the node activation system.
 */

import React, { useState, useEffect } from 'react';
import { Activity, Eye, EyeOff, Download, Trash2, BarChart3 } from 'lucide-react';
import nodeActivationLogger from '../../services/nodeActivationLogger';

interface NodeActivationDebugPanelProps {
  isVisible?: boolean;
  onToggle?: () => void;
}

const NodeActivationDebugPanel: React.FC<NodeActivationDebugPanelProps> = ({
  isVisible = false,
  onToggle
}) => {
  const [sessionInfo, setSessionInfo] = useState(nodeActivationLogger.getSessionInfo());
  const [analytics, setAnalytics] = useState(nodeActivationLogger.getAnalytics());
  const [isExpanded, setIsExpanded] = useState(false);

  // Update session info and analytics every 2 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setSessionInfo(nodeActivationLogger.getSessionInfo());
      setAnalytics(nodeActivationLogger.getAnalytics());
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  const handleExportLogs = () => {
    const logs = nodeActivationLogger.exportLogs();
    const dataStr = JSON.stringify(logs, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = `node-activation-logs-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleClearLogs = () => {
    nodeActivationLogger.clearLogs();
    setSessionInfo(nodeActivationLogger.getSessionInfo());
    setAnalytics(nodeActivationLogger.getAnalytics());
  };

  if (!isVisible) {
    return (
      <button
        onClick={onToggle}
        className="fixed bottom-4 right-4 p-3 bg-blue-600 hover:bg-blue-700 text-white rounded-full shadow-lg transition-colors z-50"
        title="Show Node Activation Debug Panel"
      >
        <Activity className="w-5 h-5" />
      </button>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 w-96 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-xl z-50">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-200 dark:border-gray-700">
        <div className="flex items-center space-x-2">
          <Activity className="w-5 h-5 text-blue-600" />
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white">
            Node Activation Debug
          </h3>
        </div>
        <div className="flex items-center space-x-1">
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
            title={isExpanded ? "Collapse" : "Expand"}
          >
            <BarChart3 className="w-4 h-4 text-gray-600 dark:text-gray-400" />
          </button>
          <button
            onClick={onToggle}
            className="p-1 hover:bg-gray-100 dark:hover:bg-gray-700 rounded"
            title="Hide Panel"
          >
            <EyeOff className="w-4 h-4 text-gray-600 dark:text-gray-400" />
          </button>
        </div>
      </div>

      {/* Session Info */}
      <div className="p-4 space-y-3">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <span className="text-gray-600 dark:text-gray-400">Session:</span>
            <div className="font-mono text-xs text-gray-800 dark:text-gray-200 truncate">
              {sessionInfo.sessionId.split('_')[1]}
            </div>
          </div>
          <div>
            <span className="text-gray-600 dark:text-gray-400">Events:</span>
            <div className="font-semibold text-blue-600 dark:text-blue-400">
              {sessionInfo.eventCount}
            </div>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-3 gap-2 text-xs">
          <div className="bg-green-50 dark:bg-green-900/20 p-2 rounded">
            <div className="text-green-600 dark:text-green-400 font-semibold">
              {analytics.totalActivations}
            </div>
            <div className="text-green-700 dark:text-green-300">Activations</div>
          </div>
          <div className="bg-red-50 dark:bg-red-900/20 p-2 rounded">
            <div className="text-red-600 dark:text-red-400 font-semibold">
              {analytics.totalDeactivations}
            </div>
            <div className="text-red-700 dark:text-red-300">Deactivations</div>
          </div>
          <div className="bg-blue-50 dark:bg-blue-900/20 p-2 rounded">
            <div className="text-blue-600 dark:text-blue-400 font-semibold">
              {sessionInfo.sequenceCount}
            </div>
            <div className="text-blue-700 dark:text-blue-300">Sequences</div>
          </div>
        </div>

        {/* Expanded Analytics */}
        {isExpanded && (
          <div className="space-y-3 pt-3 border-t border-gray-200 dark:border-gray-700">
            {/* Most Active Nodes */}
            {analytics.mostActiveNodes.length > 0 && (
              <div>
                <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Most Active Nodes
                </h4>
                <div className="space-y-1">
                  {analytics.mostActiveNodes.slice(0, 3).map((node, index) => (
                    <div key={node.nodeId} className="flex justify-between text-xs">
                      <span className="text-gray-600 dark:text-gray-400 truncate">
                        {node.nodeId}
                      </span>
                      <span className="text-gray-800 dark:text-gray-200 font-semibold">
                        {node.count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Activation Patterns */}
            {Object.keys(analytics.activationPatterns).length > 0 && (
              <div>
                <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Activation Patterns
                </h4>
                <div className="space-y-1">
                  {Object.entries(analytics.activationPatterns).map(([pattern, count]) => (
                    <div key={pattern} className="flex justify-between text-xs">
                      <span className="text-gray-600 dark:text-gray-400 capitalize">
                        {pattern}
                      </span>
                      <span className="text-gray-800 dark:text-gray-200 font-semibold">
                        {count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Layer Distribution */}
            {Object.keys(analytics.layerDistribution).length > 0 && (
              <div>
                <h4 className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
                  Layer Distribution
                </h4>
                <div className="space-y-1">
                  {Object.entries(analytics.layerDistribution)
                    .sort(([,a], [,b]) => b - a)
                    .slice(0, 3)
                    .map(([layer, count]) => (
                    <div key={layer} className="flex justify-between text-xs">
                      <span className="text-gray-600 dark:text-gray-400 truncate">
                        {layer}
                      </span>
                      <span className="text-gray-800 dark:text-gray-200 font-semibold">
                        {count}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex space-x-2 pt-3 border-t border-gray-200 dark:border-gray-700">
          <button
            onClick={handleExportLogs}
            className="flex-1 flex items-center justify-center space-x-1 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs rounded transition-colors"
            disabled={sessionInfo.eventCount === 0}
          >
            <Download className="w-3 h-3" />
            <span>Export</span>
          </button>
          <button
            onClick={handleClearLogs}
            className="flex-1 flex items-center justify-center space-x-1 px-3 py-2 bg-red-600 hover:bg-red-700 text-white text-xs rounded transition-colors"
            disabled={sessionInfo.eventCount === 0}
          >
            <Trash2 className="w-3 h-3" />
            <span>Clear</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default NodeActivationDebugPanel;
