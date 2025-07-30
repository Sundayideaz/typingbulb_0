import React, { useState, useEffect } from 'react';
import { Plus, Play, Trash2, Save, X, Hash, Target, Tag, Search } from 'lucide-react';
import { Scenario } from '../../types';
import { useNetworkState } from '../../hooks/useNetworkState';

// Get keywords from localStorage
const getStoredKeywords = () => {
  try {
    const storedKeywords = localStorage.getItem('typing-bulb-keywords');
    if (storedKeywords) {
      return JSON.parse(storedKeywords);
    }
    return [];
  } catch (error) {
    console.error('Error loading keywords:', error);
    return [];
  }
};

// Get categories from localStorage
const getStoredCategories = () => {
  try {
    const storedCategories = localStorage.getItem('typing-bulb-keyword-categories');
    if (storedCategories) {
      return JSON.parse(storedCategories);
    }
    return [];
  } catch (error) {
    console.error('Error loading categories:', error);
    return [];
  }
};

const ScenarioManager: React.FC = () => {
  const { networkState, addScenario, deleteScenario, runScenario } = useNetworkState();
  const [showAddForm, setShowAddForm] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    keywords: '',
    expectedNodes: [] as string[]
  });
  const [availableKeywords, setAvailableKeywords] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [showKeywordSelector, setShowKeywordSelector] = useState(false);
  const [keywordSearchTerm, setKeywordSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Load available keywords and categories
  useEffect(() => {
    setAvailableKeywords(getStoredKeywords());
    setCategories(getStoredCategories());
  }, []);

  const handleSave = () => {
    if (formData.name.trim()) {
      addScenario({
        name: formData.name,
        description: formData.description,
        keywords: formData.keywords.split(',').map(k => k.trim()).filter(k => k),
        expectedNodes: formData.expectedNodes
      });
      setShowAddForm(false);
      setFormData({ name: '', description: '', keywords: '', expectedNodes: [] });
    }
  };

  const handleCancel = () => {
    setShowAddForm(false);
    setFormData({ name: '', description: '', keywords: '', expectedNodes: [] });
  };

  const handleNodeToggle = (nodeId: string) => {
    setFormData(prev => ({
      ...prev,
      expectedNodes: prev.expectedNodes.includes(nodeId)
        ? prev.expectedNodes.filter(id => id !== nodeId)
        : [...prev.expectedNodes, nodeId]
    }));
  };

  const getNodeName = (nodeId: string) => {
    const node = networkState?.nodes.find(n => n.id === nodeId);
    return node ? node.name : 'Unknown Node';
  };

  const addKeywordToForm = (keyword: string) => {
    const currentKeywords = formData.keywords
      .split(',')
      .map(k => k.trim())
      .filter(k => k);
    
    // Don't add if already exists
    if (currentKeywords.includes(keyword)) return;
    
    const newKeywords = [...currentKeywords, keyword].join(', ');
    setFormData({ ...formData, keywords: newKeywords });
  };

  // Filter keywords based on search and category
  const filteredKeywords = availableKeywords.filter(keyword => {
    const matchesSearch = keyword.text.toLowerCase().includes(keywordSearchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || keyword.categoryId === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const layerNames = {
    0: 'Input',
    1: 'Hidden 1',
    2: 'Hidden 2',
    3: 'Output'
  };

  const layerColors = {
    0: 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300',
    1: 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300',
    2: 'bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-300',
    3: 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
  };

  if (!networkState) {
    return <div className="p-6 text-center text-slate-500">Loading scenarios...</div>;
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200">Scenario Management</h2>
          <p className="text-slate-600 dark:text-slate-400 mt-1">Create and manage test scenarios for your network</p>
        </div>
        
        <button
          onClick={() => setShowAddForm(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          <span>Add Scenario</span>
        </button>
      </div>

      {/* Add Form */}
      {showAddForm && (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">Create New Scenario</h3>
            <button
              onClick={handleCancel}
              className="p-2 text-slate-400 dark:text-slate-500 hover:text-slate-600 dark:hover:text-slate-400 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Scenario Name
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-white"
                placeholder="Enter scenario name"
              />
            </div>
            
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Keywords (comma-separated)
                </label>
                <button
                  onClick={() => setShowKeywordSelector(!showKeywordSelector)}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 flex items-center"
                >
                  <Tag className="w-3 h-3 mr-1" />
                  {showKeywordSelector ? 'Hide Selector' : 'Show Keyword Selector'}
                </button>
              </div>
              <input
                type="text"
                value={formData.keywords}
                onChange={(e) => setFormData({ ...formData, keywords: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-white"
                placeholder="keyword1, keyword2, keyword3"
              />
              
              {/* Keyword Selector */}
              {showKeywordSelector && (
                <div className="mt-2 border border-slate-200 dark:border-slate-700 rounded-lg p-3 bg-slate-50 dark:bg-slate-800/50">
                  <div className="flex items-center space-x-2 mb-2">
                    <div className="relative flex-1">
                      <Search className="absolute left-2 top-1/2 transform -translate-y-1/2 w-3 h-3 text-slate-400 dark:text-slate-500" />
                      <input
                        type="text"
                        value={keywordSearchTerm}
                        onChange={(e) => setKeywordSearchTerm(e.target.value)}
                        placeholder="Search keywords..."
                        className="w-full pl-7 pr-2 py-1 text-sm border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-white"
                      />
                    </div>
                    
                    <select
                      value={selectedCategory}
                      onChange={(e) => setSelectedCategory(e.target.value)}
                      className="px-2 py-1 text-sm border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-white"
                    >
                      <option value="all">All Categories</option>
                      {categories.map(category => (
                        <option key={category.id} value={category.id}>{category.name}</option>
                      ))}
                    </select>
                  </div>
                  
                  <div className="max-h-40 overflow-y-auto">
                    {filteredKeywords.length > 0 ? (
                      <div className="flex flex-wrap gap-2">
                        {filteredKeywords.map(keyword => (
                          <button
                            key={keyword.id}
                            onClick={() => addKeywordToForm(keyword.text)}
                            className="inline-flex items-center space-x-1 px-2 py-1 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs rounded hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                          >
                            <Plus className="w-3 h-3" />
                            <span>{keyword.text}</span>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-2">
                        {keywordSearchTerm ? 'No matching keywords found' : 'No keywords available'}
                      </p>
                    )}
                  </div>
                  
                  <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                    Tip: Click a keyword to add it to the scenario. You can also type keywords directly in the field above.
                  </div>
                </div>
              )}
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Description
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-white resize-none"
              rows={3}
              placeholder="Describe what this scenario tests..."
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Expected Active Nodes (optional)
            </label>
            <div className="grid grid-cols-4 gap-2 max-h-48 overflow-y-auto border border-slate-200 dark:border-slate-700 rounded-lg p-3 bg-white dark:bg-slate-700">
              {networkState.nodes.map(node => (
                <label key={node.id} className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.expectedNodes.includes(node.id)}
                    onChange={() => handleNodeToggle(node.id)}
                    className="rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500 bg-white dark:bg-slate-600"
                  />
                  <div className="flex items-center space-x-1">
                    <span className={`px-2 py-1 text-xs rounded ${layerColors[node.layer as keyof typeof layerColors]}`}>
                      L{node.layer}
                    </span>
                    <span className="text-sm text-slate-700 dark:text-slate-300 truncate">{node.name}</span>
                  </div>
                </label>
              ))}
            </div>
          </div>
          
          <div className="flex space-x-3">
            <button
              onClick={handleSave}
              disabled={!formData.name.trim()}
              className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>Create Scenario</span>
            </button>
            
            <button
              onClick={handleCancel}
              className="flex items-center space-x-2 px-4 py-2 bg-slate-300 dark:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-400 dark:hover:bg-slate-600 transition-colors"
            >
              <X className="w-4 h-4" />
              <span>Cancel</span>
            </button>
          </div>
        </div>
      )}

      {/* Scenarios List */}
      <div className="space-y-4">
        {networkState.scenarios.length === 0 ? (
          <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-8 text-center text-slate-500 dark:text-slate-400">
            <Target className="w-12 h-12 mx-auto mb-4 opacity-30" />
            <p>No scenarios created yet</p>
            <p className="text-sm mt-1">Create scenarios to test different network behaviors</p>
          </div>
        ) : (
          networkState.scenarios.map(scenario => (
            <div key={scenario.id} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">{scenario.name}</h3>
                    <span className="px-2 py-1 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 text-xs rounded">
                      {scenario.keywords.length} keywords
                    </span>
                  </div>
                  
                  <p className="text-slate-600 dark:text-slate-400 mb-4">{scenario.description}</p>
                  
                  <div className="space-y-3">
                    <div>
                      <div className="flex items-center space-x-2 mb-2">
                        <Hash className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                        <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Keywords:</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {scenario.keywords.map(keyword => (
                          <span key={keyword} className="px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300 text-sm rounded">
                            {keyword}
                          </span>
                        ))}
                      </div>
                    </div>
                    
                    {scenario.expectedNodes.length > 0 && (
                      <div>
                        <div className="flex items-center space-x-2 mb-2">
                          <Target className="w-4 h-4 text-slate-400 dark:text-slate-500" />
                          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">Expected Active Nodes:</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {scenario.expectedNodes.map(nodeId => (
                            <span key={nodeId} className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 text-sm rounded">
                              {getNodeName(nodeId)}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center space-x-2 ml-4">
                  <button
                    onClick={() => runScenario(scenario.id)}
                    className="flex items-center space-x-2 px-3 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                  >
                    <Play className="w-4 h-4" />
                    <span>Run</span>
                  </button>
                  
                  <button
                    onClick={() => deleteScenario(scenario.id)}
                    className="p-2 text-slate-400 dark:text-slate-500 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-4">
          <div className="text-2xl font-bold text-slate-800 dark:text-slate-200">{networkState.scenarios.length}</div>
          <div className="text-sm text-slate-600 dark:text-slate-400">Total Scenarios</div>
        </div>
        
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-4">
          <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
            {networkState.scenarios.reduce((sum, s) => sum + s.keywords.length, 0)}
          </div>
          <div className="text-sm text-slate-600 dark:text-slate-400">Total Keywords</div>
        </div>
        
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-4">
          <div className="text-2xl font-bold text-green-600 dark:text-green-400">
            {networkState.scenarios.reduce((sum, s) => sum + s.expectedNodes.length, 0)}
          </div>
          <div className="text-sm text-slate-600 dark:text-slate-400">Expected Activations</div>
        </div>
      </div>
    </div>
  );
};

export default ScenarioManager;