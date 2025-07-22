import React, { useState, useEffect } from 'react';
import { Bug, Activity, Clock, AlertTriangle, Info, X } from 'lucide-react';
import { useNetworkState } from '../../hooks/useNetworkState';
import { useProjectManager } from '../../hooks/useProjectManager';
import { storage, LogEntry } from '../../utils/storage';

const DebugView: React.FC = () => {
  const { networkState } = useNetworkState();
  const { currentProject } = useProjectManager();
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [selectedLogLevel, setSelectedLogLevel] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const updateLogs = () => {
      setLogs(storage.getLogs());
    };
    
    updateLogs();
    
    // Update logs every 2 seconds
    const interval = setInterval(updateLogs, 2000);
    return () => clearInterval(interval);
  }, []);

  const filteredLogs = logs.filter(log => {
    const matchesLevel = selectedLogLevel === 'all' || log.level === selectedLogLevel;
    const matchesSearch = log.message.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesLevel && matchesSearch;
  });

  const logLevelColors = {
    info: 'text-blue-600 bg-blue-50',
    warn: 'text-yellow-600 bg-yellow-50',
    error: 'text-red-600 bg-red-50',
    debug: 'text-gray-600 bg-gray-50'
  };

  const logLevelIcons = {
    info: Info,
    warn: AlertTriangle,
    error: X,
    debug: Bug
  };

  const getPerformanceMetrics = () => {
    if (!networkState || !networkState.nodes || !networkState.connections) return null;
    
    const activeNodes = networkState.nodes.filter(n => n.activated);
    const activeConnections = networkState.connections.filter(c => {
      const sourceNode = networkState.nodes.find(n => n.id === c.fromNodeId);
      const targetNode = networkState.nodes.find(n => n.id === c.toNodeId);
      return sourceNode?.activated && targetNode?.activated;
    });
    
    // Dynamic layers are used later for display in the UI
    
    return {
      nodeActivationRate: (activeNodes.length / networkState.nodes.length) * 100,
      connectionUtilization: (activeConnections.length / networkState.connections.length) * 100,
      averageActivationStrength: activeNodes.reduce((sum, n) => sum + n.activationStrength, 0) / (activeNodes.length || 1),
      layerDistribution: networkState.nodes.reduce((acc, node) => {
        acc[node.layer] = (acc[node.layer] || 0) + 1;
        return acc;
      }, {} as Record<number, number>)
    };
  };

  const clearLogs = () => {
    // This would require adding a method to the storage manager
    setLogs([]);
  };

  const metrics = getPerformanceMetrics();

  if (!networkState) {
    
    return <div className="p-6 text-center text-slate-500">Loading debug panel...</div>;
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Debug Panel</h2>
          <p className="text-slate-600 mt-1">Monitor network performance and system logs</p>
        </div>
        
        <button
          onClick={clearLogs}
          className="flex items-center space-x-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
        >
          <X className="w-4 h-4" />
          <span>Clear Logs</span>
        </button>
      </div>

      {/* Performance Metrics */}
      {metrics && (
        <div className="grid grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="flex items-center space-x-2 mb-2">
              <Activity className="w-5 h-5 text-blue-600" />
              <span className="font-medium text-slate-800">Node Activation</span>
            </div>
            <div className="text-2xl font-bold text-blue-600">
              {metrics.nodeActivationRate.toFixed(1)}%
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2 mt-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all"
                style={{ width: `${metrics.nodeActivationRate}%` }}
              />
            </div>
          </div>
          
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="flex items-center space-x-2 mb-2">
              <Activity className="w-5 h-5 text-green-600" />
              <span className="font-medium text-slate-800">Connection Usage</span>
            </div>
            <div className="text-2xl font-bold text-green-600">
              {metrics.connectionUtilization.toFixed(1)}%
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2 mt-2">
              <div
                className="bg-green-600 h-2 rounded-full transition-all"
                style={{ width: `${metrics.connectionUtilization}%` }}
              />
            </div>
          </div>
          
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="flex items-center space-x-2 mb-2">
              <Activity className="w-5 h-5 text-purple-600" />
              <span className="font-medium text-slate-800">Avg Strength</span>
            </div>
            <div className="text-2xl font-bold text-purple-600">
              {metrics.averageActivationStrength.toFixed(2)}
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2 mt-2">
              <div
                className="bg-purple-600 h-2 rounded-full transition-all"
                style={{ width: `${metrics.averageActivationStrength * 100}%` }}
              />
            </div>
          </div>
          
          <div className="bg-white border border-slate-200 rounded-lg p-4">
            <div className="flex items-center space-x-2 mb-2">
              <Clock className="w-5 h-5 text-orange-600" />
              <span className="font-medium text-slate-800">Total Activations</span>
            </div>
            <div className="text-2xl font-bold text-orange-600">
              {networkState.metrics.totalActivations}
            </div>
            <div className="text-sm text-slate-600 mt-1">
              Since last reset
            </div>
          </div>
        </div>
      )}

      {/* Network State Overview */}
      <div className="bg-white border border-slate-200 rounded-lg">
        <div className="px-4 py-3 border-b border-slate-200">
          <h3 className="text-lg font-semibold text-slate-800">Network State</h3>
        </div>
        
        <div className="p-4">
          <div className="grid grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium text-slate-800 mb-3">Layer Distribution</h4>
              <div className="space-y-2">
                {Object.entries(metrics?.layerDistribution || {}).map(([layer, count]) => {
                  // Find layer name from project settings
                  const layerObj = currentProject?.settings?.layers?.find(l => l.position.toString() === layer);
                  const layerName = layerObj ? layerObj.name : `Layer ${layer}`;
                  return (
                    <div key={layer} className="flex items-center justify-between">
                      <span className="text-sm text-slate-600">{layerName}:</span>
                      <span className="font-medium text-slate-800">{count} nodes</span>
                    </div>
                  );
                })}
              </div>
            </div>
            
            <div>
              <h4 className="font-medium text-slate-800 mb-3">Current Status</h4>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600">Active Nodes:</span>
                  <span className="font-medium text-slate-800">
                    {networkState.nodes.filter(n => n.activated).length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600">Active Connections:</span>
                  <span className="font-medium text-slate-800">
                    {networkState.connections.filter(c => c.activated).length}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-slate-600">Current Scenario:</span>
                  <span className="font-medium text-slate-800">
                    {networkState.currentScenario || 'None'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* System Logs */}
      <div className="bg-white border border-slate-200 rounded-lg">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
          <h3 className="text-lg font-semibold text-slate-800">System Logs</h3>
          
          <div className="flex items-center space-x-3">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search logs..."
              className="px-3 py-1 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            
            <select
              value={selectedLogLevel}
              onChange={(e) => setSelectedLogLevel(e.target.value)}
              className="px-3 py-1 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Levels</option>
              <option value="info">Info</option>
              <option value="warn">Warning</option>
              <option value="error">Error</option>
              <option value="debug">Debug</option>
            </select>
          </div>
        </div>
        
        <div className="max-h-96 overflow-y-auto">
          {filteredLogs.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              <Bug className="w-12 h-12 mx-auto mb-4 opacity-30" />
              <p>No logs found</p>
              <p className="text-sm mt-1">System logs will appear here as you use the application</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {filteredLogs.slice(0, 100).map(log => {
                const Icon = logLevelIcons[log.level];
                return (
                  <div key={log.id} className="p-3 hover:bg-slate-50 transition-colors">
                    <div className="flex items-start space-x-3">
                      <div className={`p-1 rounded ${logLevelColors[log.level]}`}>
                        <Icon className="w-3 h-3" />
                      </div>
                      
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2">
                          <span className="text-sm font-medium text-slate-800">{log.message}</span>
                          <span className="text-xs text-slate-500">
                            {log.timestamp.toLocaleTimeString()}
                          </span>
                        </div>
                        
                        {log.data && (
                          <pre className="text-xs text-slate-600 mt-1 bg-slate-100 p-2 rounded overflow-x-auto">
                            {JSON.stringify(log.data, null, 2)}
                          </pre>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DebugView;