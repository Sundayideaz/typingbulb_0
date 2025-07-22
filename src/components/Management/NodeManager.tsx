import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Plus, Edit, Trash2, Save, X, Hash, Layers, Tag, Search } from 'lucide-react';
import { Node } from '../../types';
import { useNetworkState } from '../../hooks/useNetworkState';
import { useProjectManager } from '../../hooks/useProjectManager';
import layerService from '../../services/layerService';
import SimpleLayerManager from './SimpleLayerManager';

// Import the correct storage key constants and keyword types
import { STORAGE_KEY_KEYWORDS, STORAGE_KEY_CATEGORIES, DEFAULT_CATEGORIES } from './keyword/constants';
import { KeywordCategory, Keyword as KeywordType } from './keyword/types';

// Get keywords from project settings or localStorage

const getStoredKeywords = (project: { id: string; settings?: { keywords?: KeywordType[] } }) => {
  console.log('🔍 KEYWORDS: Loading keywords for node selector');
  try {
    // First try to get keywords from project settings
    if (project?.settings?.keywords && Array.isArray(project.settings.keywords)) {
      console.log('✅ KEYWORDS: Loaded', project.settings.keywords.length, 'keywords from project settings');
      return project.settings.keywords;
    }
    
    // Fallback to localStorage
    const storedKeywords = localStorage.getItem(STORAGE_KEY_KEYWORDS);
    if (storedKeywords) {
      const parsedKeywords = JSON.parse(storedKeywords);
      console.log('✅ KEYWORDS: Loaded', parsedKeywords.length, 'keywords from localStorage');
      return parsedKeywords;
    }
    
    console.warn('⚠️ KEYWORDS: No keywords found in project settings or localStorage');
    return [];
  } catch (error) {
    console.error('❌ Error loading keywords:', error);
    return [];
  }
};

const NodeManager: React.FC = () => {
  const { networkState, addNode, updateNode, deleteNode } = useNetworkState();
  const { currentProject } = useProjectManager();
  const [editingNode, setEditingNode] = useState<Node | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [showLayerManager, setShowLayerManager] = useState(false);
  
  // Confirmation dialog state for inline confirmation UI
  const [nodeToDelete, setNodeToDelete] = useState<Node | null>(null);
  
  // Handle node deletion with confirmation
  const handleDeleteNode = useCallback((node: Node) => {
    console.log('Delete requested for node:', node.id, node.name);
    
    // Ensure we have a valid node ID
    if (!node || !node.id) {
      console.error('Invalid node or node ID');
      return;
    }
    
    // Set the node to delete to show the inline confirmation UI
    setNodeToDelete(node);
  }, []);
  
  // Handle confirm delete action
  const handleConfirmDelete = useCallback(() => {
    if (!nodeToDelete) return;
    
    try {
      // Convert to string if it's not already
      const nodeId = String(nodeToDelete.id);
      console.log('Executing deleteNode for:', nodeId);
      deleteNode(nodeId);
      console.log('Node deleted successfully');
    } catch (error) {
      console.error('Error deleting node:', error);
    }
    
    // Reset state
    setNodeToDelete(null);
  }, [nodeToDelete, deleteNode]);
  
  // Handle cancel delete action
  const handleCancelDelete = useCallback(() => {
    console.log('Delete canceled');
    setNodeToDelete(null);
  }, []);
  
  // Render the inline confirmation dialog when nodeToDelete is set
  // No longer need layer form data as we're using the unified LayerManager component

  // Debug logging for nodes and layers - moved to top level to avoid conditional hook calls
  const nodeDebugInfo = useMemo(() => {
    if (!networkState || !networkState.nodes) return null;
    
    console.log('🔍 NODES: All nodes before filtering:', networkState.nodes);
    
    // Count nodes by layer for debugging
    const nodesByLayer = networkState.nodes.reduce((acc, node) => {
      const layerKey = typeof node.layer === 'string' ? node.layer : `numeric-${node.layer}`;
      acc[layerKey] = (acc[layerKey] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    console.log('🔍 NODES: Node count by layer ID/position:', nodesByLayer);
    
    // Check specifically for "Vericals" layer nodes
    const verticalsNodes = networkState.nodes.filter(node => {
      if (typeof node.layer === 'string') {
        return node.layer === 'vericals';
      } else if (typeof node.layer === 'number') {
        return node.layer === 1; // Position 1 is typically "Vericals"
      }
      return false;
    });
    
    console.log('🔍 VERICALS LAYER: Nodes with layer="vericals" or position=1:', verticalsNodes);
    return { nodesByLayer, verticalsNodes };
  }, [networkState]); // Include full networkState to fix dependency warning
  
  const [formData, setFormData] = useState({
    name: '',
    keywords: '',
    layer: '',
    description: '',
    keywordCategories: [] as string[] // Array of category IDs
  });
  // Use the imported KeywordType interface instead of redefining it
  // This ensures consistency with the rest of the application
  
  const [availableKeywords, setAvailableKeywords] = useState<KeywordType[]>([]);
  const [availableCategories, setAvailableCategories] = useState<KeywordCategory[]>([]);
  const [showKeywordSelector, setShowKeywordSelector] = useState(false);
  const [keywordSearchTerm, setKeywordSearchTerm] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');
  const [categorySearchTerm, setCategorySearchTerm] = useState('');
  const [showCategorySearch, setShowCategorySearch] = useState(false);
  
  // Get stored categories from project settings or localStorage
  const getStoredCategories = useCallback((project: { id: string; settings?: { keywordCategories?: KeywordCategory[] } }) => {
    console.log('🔍 CATEGORIES: Loading categories for node selector');
    try {
      // First try to get categories from project settings
      if (project?.settings?.keywordCategories && Array.isArray(project.settings.keywordCategories)) {
        console.log('✅ CATEGORIES: Loaded', project.settings.keywordCategories.length, 'categories from project settings');
        return project.settings.keywordCategories;
      }
      
      // Fallback to localStorage
      const storedCategories = localStorage.getItem(STORAGE_KEY_CATEGORIES);
      if (storedCategories) {
        const parsedCategories = JSON.parse(storedCategories);
        console.log('✅ CATEGORIES: Loaded', parsedCategories.length, 'categories from localStorage');
        return parsedCategories;
      }
      
      // Use default categories as last resort
      console.warn('⚠️ CATEGORIES: No categories found in project settings or localStorage, using defaults');
      return DEFAULT_CATEGORIES;
    } catch (error) {
      console.error('❌ Error loading categories:', error);
      return DEFAULT_CATEGORIES;
    }
  }, []);

  // Load available keywords and categories
  useEffect(() => {
    if (currentProject) {
      console.log('🔄 KEYWORDS: Loading keywords for current project', currentProject.id);
      setAvailableKeywords(getStoredKeywords(currentProject));
      
      // Also load categories
      const categories = getStoredCategories(currentProject);
      setAvailableCategories(categories);
      
      // If we have categories, set the default selected category to the first one
      if (categories.length > 0) {
        // Keep 'all' as default to show all keywords initially
        // But this ensures we have a valid category if user wants to filter
      }
    }
  }, [currentProject, getStoredCategories]);

  // Filter categories based on search term
  const filteredCategories = useMemo(() => {
    if (!categorySearchTerm.trim()) return availableCategories;
    
    const term = categorySearchTerm.toLowerCase();
    return availableCategories.filter(category => {
      // Search in category name and description
      const matchesName = category.name.toLowerCase().includes(term);
      const matchesDescription = category.description?.toLowerCase().includes(term) || false;
      
      // Also search in associated keywords
      const categoryKeywords = availableKeywords.filter(k => k.categoryId === category.id);
      const matchesKeywords = categoryKeywords.some(keyword => 
        keyword.text.toLowerCase().includes(term) ||
        keyword.description?.toLowerCase().includes(term)
      );
      
      return matchesName || matchesDescription || matchesKeywords;
    });
  }, [availableCategories, availableKeywords, categorySearchTerm]);

  const handleSave = () => {
    // Create keywordCategories object from selected category IDs
    const keywordCategoriesObj: { [categoryId: string]: string[] } = {};
    
    // Get all keywords from the form input
    const manuallyAddedKeywords = formData.keywords
      .split(',')
      .map(k => k.trim())
      .filter(k => k);
    
    // Initialize each selected category with its keywords
    formData.keywordCategories.forEach(categoryId => {
      // Find all keywords belonging to this category
      const categoryKeywords = availableKeywords
        .filter(keyword => keyword.categoryId === categoryId)
        .map(keyword => keyword.text);
      
      // Store these keywords in the category
      keywordCategoriesObj[categoryId] = categoryKeywords;
    });
    
    // If editing an existing node, preserve existing keywords in categories
    if (editingNode && editingNode.keywordCategories) {
      // Only keep categories that are still selected
      Object.entries(editingNode.keywordCategories).forEach(([categoryId, keywords]) => {
        if (formData.keywordCategories.includes(categoryId)) {
          keywordCategoriesObj[categoryId] = keywords;
        }
      });
    }
    
    // We don't automatically add category keywords to the node's keywords array
    // This ensures that nodes only activate for keywords explicitly added
    // or for keywords in their selected categories
    const nodeKeywords = manuallyAddedKeywords;
    
    if (editingNode) {
      updateNode(editingNode.id, {
        ...editingNode,
        name: formData.name,
        keywords: nodeKeywords, // Use only manually added keywords
        layer: formData.layer, // Layer is now always a string ID
        description: formData.description,
        keywordCategories: keywordCategoriesObj
      });
      setEditingNode(null);
    } else {
      addNode({
        name: formData.name,
        keywords: nodeKeywords, // Use only manually added keywords
        layer: formData.layer, // Layer is now always a string ID
        x: 100 + Math.random() * 300,
        y: 100 + Math.random() * 300,
        activated: false,
        activationStrength: 0,
        description: formData.description,
        keywordCategories: keywordCategoriesObj
      });
      setShowAddForm(false);
    }
    
    setFormData({ name: '', keywords: '', layer: '', description: '', keywordCategories: [] });
  };

  // Reset form when editing node changes
  useEffect(() => {
    if (editingNode) {
      // Extract category IDs from the node's keywordCategories object
      const categoryIds = editingNode.keywordCategories ? 
        Object.keys(editingNode.keywordCategories) : [];
        
      setFormData({
        name: editingNode.name || '',
        keywords: editingNode.keywords?.join(', ') || '',
        layer: typeof editingNode.layer === 'string' ? editingNode.layer : editingNode.layer.toString(),
        description: editingNode.description || '',
        keywordCategories: categoryIds
      });
      setShowAddForm(true);
    }
  }, [editingNode]);

  const handleCancel = () => {
    setEditingNode(null);
    setShowAddForm(false);
    setFormData({ name: '', keywords: '', layer: '', description: '', keywordCategories: [] });
  };
  
  // Handle edit node action
  const handleEdit = (node: Node) => {
    setEditingNode(node);
    // The useEffect will handle populating the form data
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

  const filteredKeywords = availableKeywords.filter(keyword => {
    // Apply category filter first
    if (selectedCategoryFilter !== 'all' && keyword.categoryId !== selectedCategoryFilter) {
      return false;
    }
    // Then apply search term filter
    return keyword.text.toLowerCase().includes(keywordSearchTerm.toLowerCase());
  });

  // Get layers from layerService which is the single source of truth
  const projectLayers = useMemo(() => {
    return layerService.getLayers();
  }, []);

  // Find unassigned nodes (nodes with empty or invalid layer values)
  const unassignedNodes = useMemo(() => {
    if (!networkState || !networkState.nodes) return [];
    
    return networkState.nodes.filter(node => {
      // Check for empty layer
      if (!node.layer && node.layer !== 0) return true;
      
      // Check for invalid string layer ID
      if (typeof node.layer === 'string' && node.layer.trim() === '') return true;
      
      // Check if the layer exists in project layers
      if (typeof node.layer === 'string') {
        return !projectLayers.some(layer => layer.id === node.layer);
      }
      
      // Check if numeric layer position exists
      if (typeof node.layer === 'number') {
        return !projectLayers.some(layer => layer.position === node.layer);
      }
      
      return false;
    });
  }, [networkState, projectLayers]);

  // Get layer names for dropdown
  const layerNames = useMemo(() => {
    // First try to use project layers
    if (projectLayers.length > 0) {
      const names = projectLayers.reduce((acc, layer) => {
        acc[layer.id] = layer.name;
        return acc;
      }, {} as Record<string, string>);
      console.log('🔍 LAYERS: Generated layer names mapping:', names);
      return names;
    }
    return {};
  }, [projectLayers]);
  
  // Generate layer colors dynamically
  const getLayerColorClass = useCallback((layerId: string): string => {
    const layer = projectLayers.find((l) => l.id === layerId);
    if (!layer || !layer.color) {
      // Fallback color if layer not found or has no color
      return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300';
    }
    
    // Convert hex color to tailwind-like classes
    const colorName = getColorNameFromHex(layer.color);
    return `bg-${colorName}-100 text-${colorName}-800 dark:bg-${colorName}-900/30 dark:text-${colorName}-300`;
  }, [projectLayers]);
  
  // Helper function to map hex colors to tailwind color names
  const getColorNameFromHex = (hex: string): string => {
    // Map of common colors to their tailwind names
    const colorMap: Record<string, string> = {
      '#3B82F6': 'blue',   // Blue
      '#8B5CF6': 'purple', // Purple
      '#EC4899': 'pink',   // Pink
      '#10B981': 'green',  // Green
      '#F59E0B': 'amber',  // Amber
      '#EF4444': 'red',    // Red
      '#6366F1': 'indigo', // Indigo
      '#14B8A6': 'teal'    // Teal
    };
    
    return colorMap[hex] || 'blue'; // Default to blue if not found
  };

  if (!networkState) {
    return <div className="p-6 text-center text-slate-500">Loading nodes...</div>;
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-white flex items-center">
          <Layers className="mr-2" /> Node Management
        </h2>
        <div className="flex space-x-3">
          <button
            onClick={() => setShowLayerManager(!showLayerManager)}
            className="px-4 py-2 bg-purple-500 hover:bg-purple-600 text-white rounded-lg flex items-center transition-colors"
          >
            <Layers className="mr-1" size={16} /> Reorder Layers
          </button>
          <button
            onClick={() => {
              setShowAddForm(true);
              setEditingNode(null);
              setFormData({
                name: '',
                keywords: '',
                layer: currentProject?.settings?.layers?.[0]?.id || '',
                description: '',
                keywordCategories: []
              });
            }}
            className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg flex items-center transition-colors"
          >
            <Plus className="mr-1" size={16} /> Add Node
          </button>
        </div>
      </div>
      
      {/* Layer Manager */}
      {showLayerManager && <SimpleLayerManager />}

      {/* Delete Confirmation */}
      {nodeToDelete && (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-4 mb-4 shadow-md">
          <div className="flex flex-col space-y-3">
            <div className="text-slate-800 dark:text-slate-200">
              <span className="font-medium">Are you sure you want to delete the node </span>
              <span className="font-bold">"{nodeToDelete.name}"</span>?
            </div>
            <div className="flex space-x-3">
              <button
                onClick={handleConfirmDelete}
                className="px-3 py-1.5 bg-red-500 hover:bg-red-600 text-white rounded-md text-sm transition-colors"
              >
                Delete
              </button>
              <button
                onClick={handleCancelDelete}
                className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 dark:bg-slate-700 dark:hover:bg-slate-600 text-slate-700 dark:text-slate-200 rounded-md text-sm transition-colors"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}


      {/* Add/Edit Form */}
      {showAddForm && (
        <div className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200">
              {editingNode ? 'Edit Node' : 'Add New Node'}
            </h3>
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
                Node Name
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-white"
                placeholder="Enter node name"
              />
            </div>
            
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Layer
              </label>
              <select
                value={formData.layer}
                onChange={(e) => setFormData({ ...formData, layer: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-white"
              >
                {projectLayers.length > 0 ? (
                  projectLayers.map(layer => (
                    <option key={layer.id} value={layer.id}>{layer.name}</option>
                  ))
                ) : (
                  Object.entries(layerNames).map(([value, name]) => (
                    <option key={value} value={value}>{name}</option>
                  ))
                )}
              </select>
            </div>
          </div>
          
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Keywords (comma-separated)
              </label>
              <div className="flex items-center space-x-2">
                <button
                  onClick={() => {
                    // Add all available keywords to the form
                    const allKeywordTexts = availableKeywords.map(kw => kw.text);
                    const existingKeywords = formData.keywords
                      .split(',')
                      .map(k => k.trim())
                      .filter(k => k);
                    const newKeywords = [...new Set([...existingKeywords, ...allKeywordTexts])];
                    setFormData({ ...formData, keywords: newKeywords.join(', ') });
                  }}
                  className="text-xs px-2 py-1 bg-green-600 text-white rounded hover:bg-green-700 transition-colors"
                  title="Add all available keywords"
                >
                  Select All Keywords
                </button>
                <button
                  onClick={() => {
                    // Clear all keywords from the form
                    setFormData({ ...formData, keywords: '' });
                  }}
                  className="text-xs px-2 py-1 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
                  title="Clear all keywords"
                >
                  Clear All
                </button>
                <button
                  onClick={() => setShowKeywordSelector(!showKeywordSelector)}
                  className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 flex items-center"
                >
                  <Tag className="w-3 h-3 mr-1" />
                  {showKeywordSelector ? 'Hide Selector' : 'Show Keyword Selector'}
                </button>
              </div>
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
                <div className="mb-2 space-y-2">
                  {/* Category Filter Dropdown */}
                  <div>
                    <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                      Filter by Category
                    </label>
                    <select
                      value={selectedCategoryFilter}
                      onChange={(e) => setSelectedCategoryFilter(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-white"
                    >
                      <option value="all">All Categories</option>
                      {/* Extract unique category IDs from keywords */}
                      {Array.from(new Set(availableKeywords.map(kw => kw.categoryId).filter(Boolean))).map(categoryId => {
                        // Find the category object from available categories
                        const category = availableCategories.find(c => c.id === categoryId);
                        return (
                          <option key={categoryId} value={categoryId}>
                            {category?.name || categoryId}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                  
                  {/* Search Input */}
                  <div>
                    <label className="block text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">
                      Search Keywords
                    </label>
                    <input
                      type="text"
                      value={keywordSearchTerm}
                      onChange={(e) => setKeywordSearchTerm(e.target.value)}
                      placeholder="Search keywords..."
                      className="w-full px-3 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>
                
                <div className="max-h-60 overflow-y-auto space-y-4">
                  {/* Get current keywords from the form */}
                  {(() => {
                    const currentKeywords = formData.keywords
                      .split(',')
                      .map(k => k.trim())
                      .filter(k => k);
                    
                    // Filter keywords that are already in the node
                    const nodeKeywords = filteredKeywords.filter(keyword => 
                      currentKeywords.includes(keyword.text)
                    );
                    
                    // Filter keywords that are not in the node
                    const availableKeywords = filteredKeywords.filter(keyword => 
                      !currentKeywords.includes(keyword.text)
                    );
                    
                    return (
                      <>
                        {/* Show keywords already in the node */}
                        {nodeKeywords.length > 0 && (
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <h4 className="text-xs font-medium text-slate-500 dark:text-slate-400">Currently Added Keywords:</h4>
                              <button
                                onClick={() => {
                                  // Clear all keywords from the form
                                  setFormData({ ...formData, keywords: '' });
                                }}
                                className="text-xs px-2 py-1 bg-red-600 text-white rounded hover:bg-red-700 transition-colors"
                                title="Remove all keywords"
                              >
                                Remove All
                              </button>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {nodeKeywords.map(keyword => (
                                <button
                                  key={keyword.id}
                                  onClick={() => {
                                    // Remove keyword from form
                                    const updatedKeywords = currentKeywords
                                      .filter(k => k !== keyword.text)
                                      .join(', ');
                                    setFormData({ ...formData, keywords: updatedKeywords });
                                  }}
                                  className="inline-flex items-center space-x-1 px-2 py-1 bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 text-xs rounded hover:bg-blue-200 dark:hover:bg-blue-800/40 transition-colors"
                                  title="Click to remove"
                                >
                                  <X className="w-3 h-3" />
                                  <span>{keyword.text}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                        
                        {/* Show available keywords */}
                        {availableKeywords.length > 0 ? (
                          <div>
                            <div className="flex items-center justify-between mb-2">
                              <h4 className="text-xs font-medium text-slate-500 dark:text-slate-400">Available Keywords:</h4>
                              <div className="flex space-x-2">
                                <button
                                  onClick={() => {
                                    // Add all available keywords to the form
                                    const allKeywordTexts = availableKeywords.map(kw => kw.text);
                                    const existingKeywords = formData.keywords
                                      .split(',')
                                      .map(k => k.trim())
                                      .filter(k => k);
                                    const newKeywords = [...new Set([...existingKeywords, ...allKeywordTexts])];
                                    setFormData({ ...formData, keywords: newKeywords.join(', ') });
                                  }}
                                  className="text-xs px-2 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                                  title="Add all available keywords"
                                >
                                  Select All
                                </button>
                                <button
                                  onClick={() => {
                                    // Clear all keywords from the form
                                    setFormData({ ...formData, keywords: '' });
                                  }}
                                  className="text-xs px-2 py-1 bg-gray-600 text-white rounded hover:bg-gray-700 transition-colors"
                                  title="Clear all keywords"
                                >
                                  Clear All
                                </button>
                              </div>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              {availableKeywords.map(keyword => (
                                <button
                                  key={keyword.id}
                                  onClick={() => addKeywordToForm(keyword.text)}
                                  className="inline-flex items-center space-x-1 px-2 py-1 bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-300 text-xs rounded hover:bg-slate-200 dark:hover:bg-slate-600 transition-colors"
                                  title="Click to add"
                                >
                                  <Plus className="w-3 h-3" />
                                  <span>{keyword.text}</span>
                                </button>
                              ))}
                            </div>
                          </div>
                        ) : nodeKeywords.length === 0 && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 text-center py-2">
                            {keywordSearchTerm ? 'No matching keywords found' : 'No keywords available'}
                          </p>
                        )}
                      </>
                    );
                  })()} 
                </div>
                
                <div className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Tip: Click a keyword to add it to the node. You can also type keywords directly in the field above.
                </div>
              </div>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Description (optional)
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-white dark:bg-slate-700 text-slate-900 dark:text-white resize-none"
              rows={3}
              placeholder="Describe the node's function..."
            />
          </div>
          
          {/* Keyword Categories Selector */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Associate Keyword Categories
              </label>
              <div className="flex items-center space-x-2">
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  <Tag className="w-3 h-3 inline mr-1" />
                  Select categories to enable keyword activation
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setShowCategorySearch(!showCategorySearch);
                    if (showCategorySearch) {
                      setCategorySearchTerm('');
                    }
                  }}
                  className="p-1 text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 transition-colors"
                  title="Search categories"
                >
                  <Search size={14} />
                </button>
              </div>
            </div>
            
            {/* Search Input */}
            {showCategorySearch && (
              <div className="mb-3">
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                    <Search className="h-3 w-3 text-slate-400" />
                  </div>
                  <input
                    type="text"
                    value={categorySearchTerm}
                    onChange={(e) => setCategorySearchTerm(e.target.value)}
                    className="w-full pl-8 pr-8 py-2 text-sm border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 placeholder-slate-500 dark:placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Search categories and keywords..."
                    autoFocus
                  />
                  {categorySearchTerm && (
                    <button
                      type="button"
                      onClick={() => setCategorySearchTerm('')}
                      className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>
              </div>
            )}
            <div className="border border-slate-200 dark:border-slate-700 rounded-lg p-3 bg-slate-50 dark:bg-slate-800/50 max-h-60 overflow-y-auto">
              {availableCategories.length === 0 ? (
                <div className="text-sm text-slate-500 dark:text-slate-400 p-2">
                  No categories available
                </div>
              ) : filteredCategories.length === 0 && categorySearchTerm ? (
                <div className="text-center py-6 text-slate-500 dark:text-slate-400">
                  <Search className="mx-auto h-8 w-8 mb-2 opacity-50" />
                  <p className="text-sm font-medium">No categories found</p>
                  <p className="text-xs">Try adjusting your search terms</p>
                  <button
                    type="button"
                    onClick={() => setCategorySearchTerm('')}
                    className="mt-2 text-xs text-blue-600 hover:text-blue-700 dark:text-blue-400 dark:hover:text-blue-300"
                  >
                    Clear search
                  </button>
                </div>
              ) : (
                <div className="space-y-2">
                  {/* Show count when filtered and Select All button */}
                  <div className="flex items-center justify-between mb-2 pb-2 border-b border-slate-200 dark:border-slate-600">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {categorySearchTerm ? (
                        <>Showing {filteredCategories.length} of {availableCategories.length} categories</>
                      ) : (
                        <>{availableCategories.length} categories available</>
                      )}
                    </div>
                    <div className="flex space-x-2">
                      <button
                        onClick={() => {
                          // Select all filtered categories
                          const allCategoryIds = filteredCategories.map(cat => cat.id);
                          const newSelectedCategories = [...new Set([...formData.keywordCategories, ...allCategoryIds])];
                          setFormData({ ...formData, keywordCategories: newSelectedCategories });
                        }}
                        className="text-xs px-2 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                        title="Select all visible categories"
                      >
                        Select All
                      </button>
                      <button
                        onClick={() => {
                          // Deselect all categories
                          setFormData({ ...formData, keywordCategories: [] });
                        }}
                        className="text-xs px-2 py-1 bg-gray-600 text-white rounded hover:bg-gray-700 transition-colors"
                        title="Deselect all categories"
                      >
                        Clear All
                      </button>
                    </div>
                  </div>
                  {filteredCategories.map((category) => (
                    <div key={category.id} className="flex items-center">
                      <input
                        type="checkbox"
                        id={`category-${category.id}`}
                        checked={formData.keywordCategories.includes(category.id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setFormData({
                              ...formData,
                              keywordCategories: [...formData.keywordCategories, category.id]
                            });
                          } else {
                            setFormData({
                              ...formData,
                              keywordCategories: formData.keywordCategories.filter(id => id !== category.id)
                            });
                          }
                        }}
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-slate-300 rounded"
                      />
                      <label
                        htmlFor={`category-${category.id}`}
                        className="ml-2 block text-sm text-slate-700 dark:text-slate-300"
                        style={{ 
                          borderLeft: `3px solid ${category.color || '#6366f1'}`,
                          paddingLeft: '8px'
                        }}
                      >
                        {category.name}
                      </label>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              <strong>Tip:</strong> Assigning categories to nodes enables keyword activation through category relationships
            </div>
          </div>
          
          <div className="flex space-x-3">
            <button
              onClick={handleSave}
              disabled={!formData.name.trim()}
              className="flex items-center space-x-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Save className="w-4 h-4" />
              <span>{editingNode ? 'Update' : 'Create'} Node</span>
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

      {/* Unassigned Nodes Section */}
      {unassignedNodes.length > 0 && (
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded-lg overflow-hidden mb-4">
          <div className="px-4 py-3 bg-red-100 dark:bg-red-900/30 border-b border-red-200 dark:border-red-800/50">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Layers className="w-5 h-5 text-red-600 dark:text-red-400" />
                <span className="font-semibold text-red-700 dark:text-red-400">Unassigned Nodes</span>
                <span className="text-sm text-red-600 dark:text-red-400 opacity-75">({unassignedNodes.length} nodes)</span>
              </div>
              <div className="text-sm text-red-600 dark:text-red-400">
                These nodes need to be assigned to a layer
              </div>
            </div>
          </div>
          
          <div className="divide-y divide-red-200 dark:divide-red-800/30">
            {unassignedNodes.map(node => (
              <div key={node.id} className="p-4 hover:bg-red-100/50 dark:hover:bg-red-900/40 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-2">
                      <h4 className="font-medium text-slate-800 dark:text-slate-200">{node.name}</h4>
                      {node.activated && (
                        <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 text-xs rounded-full">
                          Active
                        </span>
                      )}
                    </div>
                    
                    {node.description && (
                      <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{node.description}</p>
                    )}
                    
                    <div className="flex items-center space-x-4 mt-2">
                      <div className="flex items-center space-x-1 text-sm text-slate-500 dark:text-slate-400">
                        <Hash className="w-3 h-3" />
                        <span>{node.keywords.length} keywords</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex space-x-2">
                    <button
                      onClick={() => handleEdit(node)}
                      className="p-2 text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-full transition-colors"
                      title="Edit node"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteNode(node)}
                      className="p-2 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full transition-colors"
                      title="Delete node"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      
      {/* Nodes List */}
      <div className="grid gap-4">
        {/* Use nodeDebugInfo to avoid unused variable warning */}
        {nodeDebugInfo && (
          <div className="hidden">
            {/* This div is hidden but ensures nodeDebugInfo is used */}
            Debug info available: {Object.keys(nodeDebugInfo.nodesByLayer || {}).length} layers with nodes
          </div>
        )}
        
        {Object.entries(layerNames).map(([layerId, layerName]) => {
          // Log current layer being processed
          console.log(`🔍 LAYER RENDERING: Processing layer ${layerName} (ID: ${layerId})`);
          
          // Handle both string layer IDs and legacy numeric layer positions
          const layerNodes = networkState.nodes.filter(node => {
            if (typeof node.layer === 'string') {
              const match = node.layer === layerId;
              if (layerName === 'Vericals' || layerId === 'vericals') {
                console.log(`🔍 VERICALS CHECK: Node ${node.name}, layer=${node.layer}, comparing with layerId=${layerId}, result=${match}`);
              }
              return match;
            } else if (typeof node.layer === 'number') {
              // Find layer by position for legacy nodes
              const layer = projectLayers.find(l => l.id === layerId);
              const match = layer && layer.position === node.layer;
              if (layerName === 'Vericals' || layerId === 'vericals') {
                console.log(`🔍 VERICALS CHECK (numeric): Node ${node.name}, layer=${node.layer}, comparing with position=${layer?.position}, result=${match}`);
              }
              return match;
            }
            return false;
          });
          
          // Log nodes found for this layer
          console.log(`🔍 LAYER NODES: Found ${layerNodes.length} nodes for layer ${layerName} (ID: ${layerId})`);
          if (layerName === 'Vericals' || layerId === 'vericals') {
            console.log('🔍 VERICALS DETAIL: Nodes in this layer:', layerNodes);
          }
          
          return (
            <div key={layerId} className="bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg overflow-hidden">
              <div className={`px-4 py-3 ${getLayerColorClass(layerId)} border-b border-slate-200 dark:border-slate-700`}>
                <div className="flex items-center space-x-2">
                  <Layers className="w-5 h-5" />
                  <span className="font-semibold">{layerName}</span>
                  <span className="text-sm opacity-75">({layerNodes.length} nodes)</span>
                </div>
              </div>
              
              <div className="divide-y divide-slate-200 dark:divide-slate-700">
                {layerNodes.length === 0 ? (
                  <div className="p-4 text-center text-slate-500 dark:text-slate-400">
                    No nodes in this layer
                  </div>
                ) : (
                  layerNodes.map(node => (
                    <div key={node.id} className="p-4 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center space-x-2">
                            <h4 className="font-medium text-slate-800 dark:text-slate-200">{node.name}</h4>
                            {node.activated && (
                              <span className="px-2 py-1 bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300 text-xs rounded-full">
                                Active
                              </span>
                            )}
                          </div>
                          
                          {node.description && (
                            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{node.description}</p>
                          )}
                          
                          <div className="flex items-center space-x-4 mt-2">
                            <div className="flex items-center space-x-1 text-sm text-slate-500 dark:text-slate-400">
                              <Hash className="w-3 h-3" />
                              <span>{node.keywords.length} keywords</span>
                            </div>
                            
                            {node.keywords.length > 0 && (
                              <div className="flex flex-wrap gap-1">
                                {node.keywords.slice(0, 3).map(keyword => (
                                  <span key={keyword} className="px-2 py-1 bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-300 text-xs rounded">
                                    {keyword}
                                  </span>
                                ))}
                                {node.keywords.length > 3 && (
                                  <span className="text-xs text-slate-500 dark:text-slate-400">
                                    +{node.keywords.length - 3} more
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                        
                        <div className="flex items-center space-x-2 ml-4">
                          <button
                            onClick={() => handleEdit(node)}
                            className="p-2 text-slate-400 dark:text-slate-500 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          
                          <button
                            onClick={() => handleDeleteNode(node)}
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
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default NodeManager;