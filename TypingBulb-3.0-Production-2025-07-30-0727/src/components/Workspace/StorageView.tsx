import React, { useState, useEffect } from 'react';
import { Download, Upload, Save, RotateCcw, Trash2, Archive, AlertCircle } from 'lucide-react';
import { useNetworkState } from '../../hooks/useNetworkState';
import { storage, Checkpoint } from '../../utils/storage';

const StorageView: React.FC = () => {
  const { networkState, createCheckpoint, restoreCheckpoint } = useNetworkState();
  const [checkpoints, setCheckpoints] = useState<Checkpoint[]>([]);
  const [checkpointName, setCheckpointName] = useState('');
  const [checkpointDescription, setCheckpointDescription] = useState('');
  const [showCreateForm, setShowCreateForm] = useState(false);

  useEffect(() => {
    setCheckpoints(storage.getCheckpoints());
  }, []);

  const handleCreateCheckpoint = () => {
    if (!checkpointName.trim()) return;
    
    const success = createCheckpoint(checkpointName, checkpointDescription);
    if (success) {
      setCheckpoints(storage.getCheckpoints());
      setCheckpointName('');
      setCheckpointDescription('');
      setShowCreateForm(false);
    }
  };

  const handleRestoreCheckpoint = (checkpointId: string) => {
    const success = restoreCheckpoint(checkpointId);
    if (success) {
      // Refresh the page to show restored state
      window.location.reload();
    }
  };

  const exportData = () => {
    if (!networkState) return;
    
    const data = {
      networkState,
      checkpoints,
      exportTimestamp: new Date().toISOString(),
      version: '1.0.0'
    };
    
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `typing-bulb-export-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importData = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = JSON.parse(e.target?.result as string);
        if (data.networkState) {
          storage.saveData(data.networkState);
          window.location.reload();
        }
      } catch (error) {
        console.error('Failed to import data:', error);
      }
    };
    reader.readAsText(file);
  };

  const clearAllData = () => {
    if (confirm('Are you sure you want to clear all data? This action cannot be undone.')) {
      storage.clearData();
      window.location.reload();
    }
  };

  const getStorageUsage = () => {
    let totalSize = 0;
    for (let key in localStorage) {
      if (key.startsWith('typing-bulb')) {
        totalSize += localStorage[key].length;
      }
    }
    return Math.round(totalSize / 1024); // KB
  };

  if (!networkState) {
    return <div className="p-6 text-center text-slate-500">Loading storage...</div>;
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Data Storage</h2>
          <p className="text-slate-600 mt-1">Manage your network data and checkpoints</p>
        </div>
        
        <div className="flex items-center space-x-3">
          <label className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer transition-colors">
            <Upload className="w-4 h-4" />
            <span>Import</span>
            <input
              type="file"
              accept=".json"
              onChange={importData}
              className="hidden"
            />
          </label>
          
          <button
            onClick={exportData}
            className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Export</span>
          </button>
        </div>
      </div>

      {/* Storage Overview */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-2xl font-bold text-slate-800">{networkState.nodes.length}</div>
          <div className="text-sm text-slate-600">Nodes Stored</div>
        </div>
        
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-2xl font-bold text-slate-800">{networkState.connections.length}</div>
          <div className="text-sm text-slate-600">Connections</div>
        </div>
        
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-2xl font-bold text-slate-800">{checkpoints.length}</div>
          <div className="text-sm text-slate-600">Checkpoints</div>
        </div>
        
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <div className="text-2xl font-bold text-slate-800">{getStorageUsage()}KB</div>
          <div className="text-sm text-slate-600">Storage Used</div>
        </div>
      </div>

      {/* Checkpoints */}
      <div className="bg-white border border-slate-200 rounded-lg">
        <div className="flex items-center justify-between px-4 py-3 border-b border-slate-200">
          <h3 className="text-lg font-semibold text-slate-800">Checkpoints</h3>
          <button
            onClick={() => setShowCreateForm(true)}
            className="flex items-center space-x-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Save className="w-4 h-4" />
            <span>Create Checkpoint</span>
          </button>
        </div>
        
        {showCreateForm && (
          <div className="p-4 border-b border-slate-200 bg-slate-50">
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Checkpoint Name
                </label>
                <input
                  type="text"
                  value={checkpointName}
                  onChange={(e) => setCheckpointName(e.target.value)}
                  placeholder="Enter checkpoint name"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Description (optional)
                </label>
                <textarea
                  value={checkpointDescription}
                  onChange={(e) => setCheckpointDescription(e.target.value)}
                  placeholder="Describe this checkpoint"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  rows={2}
                />
              </div>
              
              <div className="flex space-x-2">
                <button
                  onClick={handleCreateCheckpoint}
                  disabled={!checkpointName.trim()}
                  className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  <Save className="w-4 h-4" />
                  <span>Save Checkpoint</span>
                </button>
                
                <button
                  onClick={() => setShowCreateForm(false)}
                  className="px-4 py-2 bg-slate-300 text-slate-700 rounded-lg hover:bg-slate-400 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
        
        <div className="divide-y divide-slate-200">
          {checkpoints.length === 0 ? (
            <div className="p-8 text-center text-slate-500">
              <Archive className="w-12 h-12 mx-auto mb-4 opacity-30" />
              <p>No checkpoints created yet</p>
              <p className="text-sm mt-1">Create checkpoints to save your network state</p>
            </div>
          ) : (
            checkpoints.map(checkpoint => (
              <div key={checkpoint.id} className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2 mb-1">
                      <h4 className="font-medium text-slate-800">{checkpoint.name}</h4>
                      <span className="text-xs text-slate-500">
                        {checkpoint.timestamp.toLocaleString()}
                      </span>
                    </div>
                    
                    {checkpoint.description && (
                      <p className="text-sm text-slate-600 mb-2">{checkpoint.description}</p>
                    )}
                    
                    <div className="flex items-center space-x-4 text-sm text-slate-500">
                      <span>{checkpoint.networkState.nodes.length} nodes</span>
                      <span>{checkpoint.networkState.connections.length} connections</span>
                      <span>{checkpoint.networkState.scenarios.length} scenarios</span>
                    </div>
                  </div>
                  
                  <button
                    onClick={() => handleRestoreCheckpoint(checkpoint.id)}
                    className="flex items-center space-x-2 px-3 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Restore</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Data Management */}
      <div className="bg-white border border-slate-200 rounded-lg">
        <div className="px-4 py-3 border-b border-slate-200">
          <h3 className="text-lg font-semibold text-slate-800">Data Management</h3>
        </div>
        
        <div className="p-4 space-y-4">
          <div className="flex items-start space-x-3 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <AlertCircle className="w-5 h-5 text-yellow-600 mt-0.5" />
            <div>
              <h4 className="font-medium text-yellow-800">Data Persistence</h4>
              <p className="text-sm text-yellow-700 mt-1">
                Your network data is automatically saved to your browser's local storage. 
                Export your data regularly to prevent loss.
              </p>
            </div>
          </div>
          
          <div className="flex items-center justify-between p-4 border border-slate-200 rounded-lg">
            <div>
              <h4 className="font-medium text-slate-800">Clear All Data</h4>
              <p className="text-sm text-slate-600 mt-1">
                Remove all network data, checkpoints, and logs from local storage
              </p>
            </div>
            
            <button
              onClick={clearAllData}
              className="flex items-center space-x-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              <Trash2 className="w-4 h-4" />
              <span>Clear Data</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StorageView;