import React, { useState, useEffect } from 'react';
import { Plus, Trash2, ArrowRight, Save, X, Tag } from 'lucide-react';
import { useNetworkState } from '../../hooks/useNetworkState';
import { KeywordCategory } from '../../types';
import { useUnifiedState } from '../../hooks/useUnifiedState';

const ConnectionManager: React.FC = () => {
  const { networkState, addConnection, updateConnection, deleteConnection } = useNetworkState();
  const { currentProject } = useUnifiedState();
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    fromNodeId: '',
    toNodeId: '',
    weight: 0.5,
    activatesOnCategories: [] as string[]
  });
  const [keywordCategories, setKeywordCategories] = useState<KeywordCategory[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);

  // Load keyword categories from project settings
  useEffect(() => {
    if (currentProject?.settings?.keywordCategories) {
      setKeywordCategories(currentProject.settings.keywordCategories);
    }
  }, [currentProject]);

  const handleSave = () => {
    if (formData.fromNodeId && formData.toNodeId) {
      addConnection({
        fromNodeId: formData.fromNodeId,
        toNodeId: formData.toNodeId,
        weight: formData.weight,
        activated: false,
        activatesOnCategories: selectedCategories.length > 0 ? selectedCategories : undefined
      });
      setShowAddForm(false);
      setFormData({ fromNodeId: '', toNodeId: '', weight: 0.5, activatesOnCategories: [] });
      setSelectedCategories([]);
    }
  };

  const handleCancel = () => {
    setShowAddForm(false);
    setFormData({ fromNodeId: '', toNodeId: '', weight: 0.5, activatesOnCategories: [] });
    setSelectedCategories([]);
  };

  const getNodeName = (nodeId: string) => {
    const node = networkState?.nodes.find(n => n.id === nodeId);
    return node ? node.name : 'Unknown Node';
  };

  const getNodeLayer = (nodeId: string) => {
    const node = networkState?.nodes.find(n => n.id === nodeId);
    return node ? node.layer : -1;
  };

  const layerNames: Record<number, string> = {
    0: 'Input',
    1: 'Hidden 1',
    2: 'Hidden 2',
    3: 'Output'
  };

  // Group available nodes by layer for easier selection
  const nodesByLayer = networkState?.nodes.reduce((acc, node) => {
    const layer = node.layer.toString();
    if (!acc[layer]) acc[layer] = [];
    acc[layer].push(node);
    return acc;
  }, {} as Record<string, typeof networkState.nodes>) || {};

  if (!networkState) {
    return <div className="p-6 text-center text-slate-400">Loading connections...</div>;
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-200">Connection Management</h2>
          <p className="text-slate-400 mt-1">Define how data flows between nodes</p>
        </div>
        
        <button
          onClick={() => setShowAddForm(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Add Connection</span>
        </button>
      </div>

      {/* Add Form */}
      {showAddForm && (
        <div className="bg-slate-800 border border-slate-700 rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-200">Add New Connection</h3>
            <button
              onClick={handleCancel}
              className="p-2 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                From Node
              </label>
              <select
                value={formData.fromNodeId}
                onChange={(e) => setFormData({ ...formData, fromNodeId: e.target.value })}
                className="w-full px-3 py-2 border border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-slate-700 text-slate-200"
              >
                <option value="">Select source node</option>
                {Object.entries(nodesByLayer).map(([layer, nodes]) => (
                  <optgroup key={layer} label={layerNames[parseInt(layer) as keyof typeof layerNames]}>
                    {nodes.map(node => (
                      <option key={node.id} value={node.id}>
                        {node.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                To Node
              </label>
              <select
                value={formData.toNodeId}
                onChange={(e) => setFormData({ ...formData, toNodeId: e.target.value })}
                className="w-full px-3 py-2 border border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-slate-700 text-slate-200"
              >
                <option value="">Select target node</option>
                {Object.entries(nodesByLayer).map(([layer, nodes]) => (
                  <optgroup key={layer} label={layerNames[parseInt(layer) as keyof typeof layerNames]}>
                    {nodes.map(node => (
                      <option key={node.id} value={node.id}>
                        {node.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Weight ({formData.weight.toFixed(2)})
              </label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.1"
                value={formData.weight}
                onChange={(e) => setFormData({ ...formData, weight: parseFloat(e.target.value) })}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-slate-400 mt-1">
                <span>Weak</span>
                <span>Strong</span>
              </div>
            </div>
          </div>
          
          {/* Category Selection */}
          <div className="mt-4">
            <label className="block text-sm font-medium text-slate-300 mb-2">
              Activates on Categories
            </label>
            <div className="flex flex-wrap gap-2">
              {keywordCategories.length > 0 ? (
                keywordCategories.map((category) => (
                  <div 
                    key={category.id}
                    onClick={() => {
                      if (selectedCategories.includes(category.id)) {
                        setSelectedCategories(selectedCategories.filter(id => id !== category.id));
                      } else {
                        setSelectedCategories([...selectedCategories, category.id]);
                      }
                    }}
                    className={`px-3 py-1 rounded-full text-sm cursor-pointer flex items-center gap-1 ${selectedCategories.includes(category.id) 
                      ? 'bg-blue-600 text-white' 
                      : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
                    style={category.color ? { backgroundColor: selectedCategories.includes(category.id) ? category.color : undefined } : {}}
                  >
                    <Tag className="w-3 h-3" />
                    {category.name}
                  </div>
                ))
              ) : (
                <div className="text-slate-400 text-sm">
                  No categories defined. Connection will activate on all keywords.
                </div>
              )}
              
              {keywordCategories.length > 0 && (
                <div 
                  onClick={() => setSelectedCategories([])} 
                  className={`px-3 py-1 rounded-full text-sm cursor-pointer ${selectedCategories.length === 0 
                    ? 'bg-green-600 text-white' 
                    : 'bg-slate-700 text-slate-300 hover:bg-slate-600'}`}
                >
                  All Categories
                </div>
              )}
            </div>
            <p className="text-xs text-slate-400 mt-2">
              {selectedCategories.length > 0 
                ? 'Connection will only activate when keywords from selected categories are triggered.' 
                : 'Connection will activate on all keyword categories.'}
            </p>
          </div>
          
          <div className="flex space-x-3 mt-4">
            <button
              onClick={handleSave}
              disabled={!formData.fromNodeId || !formData.toNodeId}
              className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>Create Connection</span>
            </button>
            
            <button
              onClick={handleCancel}
              className="flex items-center space-x-2 px-4 py-2 bg-slate-300 text-slate-700 rounded-lg hover:bg-slate-400 transition-colors"
            >
              <X className="w-4 h-4" />
              <span>Cancel</span>
            </button>
          </div>
        </div>
      )}

      {/* Connections List */}
      <div className="bg-slate-800 border border-slate-700 rounded-lg overflow-hidden">
        <div className="px-4 py-3 bg-slate-700 border-b border-slate-600">
          <h3 className="font-semibold text-slate-200">
            Network Connections ({networkState.connections.length})
          </h3>
        </div>
        
        <div className="divide-y divide-slate-700">
          {networkState.connections.length === 0 ? (
            <div className="p-8 text-center text-slate-400">
              <ArrowRight className="w-12 h-12 mx-auto mb-4 opacity-30" />
              <p>No connections defined yet</p>
              <p className="text-sm mt-1">Create connections to establish data flow between nodes</p>
            </div>
          ) : (
            networkState.connections.map(connection => (
              <div key={connection.id} className="p-4 hover:bg-slate-700 transition-colors">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                      <div className="text-sm">
                        <span className="font-medium text-slate-200">
                          {getNodeName(connection.fromNodeId)}
                        </span>
                        <span className="text-slate-400 ml-1">
                          (Layer {getNodeLayer(connection.fromNodeId)})
                        </span>
                      </div>
                      
                      <ArrowRight className={`w-4 h-4 ${connection.activated ? 'text-blue-400' : 'text-slate-500'}`} />
                      
                      <div className="text-sm">
                        <span className="font-medium text-slate-200">
                          {getNodeName(connection.toNodeId)}
                        </span>
                        <span className="text-slate-400 ml-1">
                          (Layer {getNodeLayer(connection.toNodeId)})
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex items-center space-x-3">
                      <div className="flex items-center space-x-2">
                        <span className="text-xs text-slate-400">Weight:</span>
                        <div className="w-16 h-2 bg-slate-600 rounded-full overflow-hidden cursor-pointer" 
                          onClick={() => {
                            const newWeight = prompt('Enter new weight (0.0-1.0):', connection.weight.toString());
                            if (newWeight !== null) {
                              const parsedWeight = parseFloat(newWeight);
                              if (!isNaN(parsedWeight) && parsedWeight >= 0 && parsedWeight <= 1) {
                                updateConnection(connection.id, { weight: parsedWeight });
                              }
                            }
                          }}
                          title="Click to edit weight"
                        >
                          <div
                            className="h-full bg-blue-500 transition-all"
                            style={{ width: `${connection.weight * 100}%` }}
                          />
                        </div>
                        <span className="text-xs text-slate-300 font-mono cursor-pointer"
                          onClick={() => {
                            const newWeight = prompt('Enter new weight (0.0-1.0):', connection.weight.toString());
                            if (newWeight !== null) {
                              const parsedWeight = parseFloat(newWeight);
                              if (!isNaN(parsedWeight) && parsedWeight >= 0 && parsedWeight <= 1) {
                                updateConnection(connection.id, { weight: parsedWeight });
                              }
                            }
                          }}
                          title="Click to edit weight"
                        >
                          {connection.weight.toFixed(2)}
                        </span>
                      </div>
                      
                      {connection.activated && (
                        <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">
                          Active
                        </span>
                      )}
                      
                      {connection.activatesOnCategories && connection.activatesOnCategories.length > 0 && (
                        <div className="flex items-center gap-1">
                          <span className="text-xs text-slate-400">Categories:</span>
                          <div className="flex flex-wrap gap-1">
                            {connection.activatesOnCategories.map(categoryId => {
                              const category = keywordCategories.find(c => c.id === categoryId);
                              return (
                                <span 
                                  key={categoryId}
                                  className="px-2 py-0.5 text-xs rounded-full bg-slate-700 text-slate-300"
                                  style={category?.color ? { backgroundColor: category.color, color: '#fff' } : {}}
                                >
                                  {category?.name || categoryId}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <button
                    onClick={() => deleteConnection(connection.id)}
                    className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Connection Statistics */}
      <div className="grid grid-cols-4 gap-4">
        <div className="bg-slate-800 border border-slate-700 rounded-lg p-4">
          <div className="text-2xl font-bold text-slate-200">{networkState.connections.length}</div>
          <div className="text-sm text-slate-400">Total Connections</div>
        </div>
        
        <div className="bg-slate-800 border border-slate-700 rounded-lg p-4">
          <div className="text-2xl font-bold text-green-500">
            {networkState.connections.filter(c => c.activated).length}
          </div>
          <div className="text-sm text-slate-400">Currently Active</div>
        </div>
        
        <div className="bg-slate-800 border border-slate-700 rounded-lg p-4">
          <div className="text-2xl font-bold text-blue-500">
            {(networkState.connections.reduce((sum, c) => sum + c.weight, 0) / networkState.connections.length || 0).toFixed(2)}
          </div>
          <div className="text-sm text-slate-400">Average Weight</div>
        </div>
        
        <div className="bg-slate-800 border border-slate-700 rounded-lg p-4">
          <div className="text-2xl font-bold text-purple-500">
            {Math.round((networkState.connections.filter(c => c.activated).length / networkState.connections.length || 0) * 100)}%
          </div>
          <div className="text-sm text-slate-400">Utilization</div>
        </div>
      </div>
    </div>
  );
};

export default ConnectionManager;