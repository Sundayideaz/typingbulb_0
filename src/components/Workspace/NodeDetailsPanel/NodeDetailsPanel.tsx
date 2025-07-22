import React, { useState, useEffect, useCallback } from 'react';
import { Node } from '../../../types';
import './NodeDetailsPanel.css';
import { CategorySelector } from './CategorySelector';
import { KeywordCategorySelector } from './KeywordCategorySelector';
import { addKeywordToCategory, removeKeyword } from '../../../utils/keywordUtils';

interface NodeDetailsPanelProps {
  selectedNode: Node | null;
  onUpdateNode: (nodeId: string, updates: Partial<Node>) => void;
  onClose: () => void;
  availableKeywords: { id: string; text: string; categoryId: string }[];
  keywordCategories: { id: string; name: string; color: string }[];
}

export const NodeDetailsPanel: React.FC<NodeDetailsPanelProps> = ({
  selectedNode,
  onUpdateNode,
  onClose,
  availableKeywords,
  keywordCategories
}) => {
  const [nodeName, setNodeName] = useState('');
  const [nodeDescription, setNodeDescription] = useState('');
  const [selectedKeywords, setSelectedKeywords] = useState<string[]>([]);
  const [keywordInput, setKeywordInput] = useState('');
  const [isEditing, setIsEditing] = useState(false);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('');
  const [selectedNodeCategories, setSelectedNodeCategories] = useState<string[]>([]);

  // Reset form when selected node changes
  useEffect(() => {
    if (selectedNode) {
      setNodeName(selectedNode.name || '');
      setNodeDescription(selectedNode.description || '');
      setSelectedKeywords(selectedNode.keywords || []);
      setIsEditing(false);
      
      // Set default category if available
      if (keywordCategories.length > 0) {
        setSelectedCategoryId(keywordCategories[0].id);
      }
      
      // Set selected node categories
      const nodeCategories = selectedNode.keywordCategories ? 
        Object.keys(selectedNode.keywordCategories) : [];
      setSelectedNodeCategories(nodeCategories);
    }
  }, [selectedNode, keywordCategories]);

  const handleSave = useCallback(() => {
    if (!selectedNode) return;
    
    // Create a copy of the node's existing keywordCategories or initialize if not present
    const updatedKeywordCategories = selectedNode.keywordCategories ? 
      { ...selectedNode.keywordCategories } : {};
    
    // Ensure all selected categories exist in the keywordCategories object
    selectedNodeCategories.forEach(categoryId => {
      if (!updatedKeywordCategories[categoryId]) {
        updatedKeywordCategories[categoryId] = [];
      }
    });
    
    // Remove categories that are no longer selected
    Object.keys(updatedKeywordCategories).forEach(categoryId => {
      if (!selectedNodeCategories.includes(categoryId)) {
        delete updatedKeywordCategories[categoryId];
      }
    });
    
    // Update the node with both keywords array (for backward compatibility) and categorized keywords
    onUpdateNode(selectedNode.id, {
      name: nodeName,
      description: nodeDescription,
      keywords: selectedKeywords,
      keywordCategories: updatedKeywordCategories
    });
    
    setIsEditing(false);
  }, [selectedNode, nodeName, nodeDescription, selectedKeywords, selectedNodeCategories, onUpdateNode]);

  const handleAddKeyword = useCallback(() => {
    const keyword = keywordInput.trim();
    if (!keyword || selectedKeywords.includes(keyword)) return;
    
    if (!selectedNode) return;
    
    // Add to regular keywords array for backward compatibility
    setSelectedKeywords([...selectedKeywords, keyword]);
    
    // Add to categorized keywords
    const updatedNode = addKeywordToCategory(
      selectedNode,
      keyword,
      selectedCategoryId || 'uncategorized'
    );
    
    // Update the node with the new keywordCategories
    if (updatedNode.keywordCategories) {
      onUpdateNode(selectedNode.id, {
        keywordCategories: updatedNode.keywordCategories
      });
    }
    
    setKeywordInput('');
  }, [keywordInput, selectedKeywords, selectedNode, selectedCategoryId, onUpdateNode]);

  const handleRemoveKeyword = useCallback((keyword: string) => {
    if (!selectedNode) return;
    
    // Remove from regular keywords array for backward compatibility
    setSelectedKeywords(selectedKeywords.filter(k => k !== keyword));
    
    // Remove from categorized keywords
    const updatedNode = removeKeyword(selectedNode, keyword);
    
    // Update the node with the new keywordCategories
    if (updatedNode.keywordCategories) {
      onUpdateNode(selectedNode.id, {
        keywordCategories: updatedNode.keywordCategories
      });
    }
  }, [selectedKeywords, selectedNode, onUpdateNode]);

  const handleSelectExistingKeyword = useCallback((keyword: string) => {
    if (!selectedNode || selectedKeywords.includes(keyword)) return;
    
    // Add to regular keywords array for backward compatibility
    setSelectedKeywords([...selectedKeywords, keyword]);
    
    // Find the category of the selected keyword
    const keywordObj = availableKeywords.find(k => k.text === keyword);
    const categoryId = keywordObj?.categoryId || selectedCategoryId || 'uncategorized';
    
    // Add to categorized keywords
    const updatedNode = addKeywordToCategory(selectedNode, keyword, categoryId);
    
    // Update the node with the new keywordCategories
    if (updatedNode.keywordCategories) {
      onUpdateNode(selectedNode.id, {
        keywordCategories: updatedNode.keywordCategories
      });
    }
  }, [selectedKeywords, selectedNode, availableKeywords, selectedCategoryId, onUpdateNode]);

  if (!selectedNode) {
    return null;
  }

  return (
    <div className="bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-700 h-full flex flex-col">
      <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-700">
        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
          {isEditing ? 'Edit Node' : 'Node Details'}
        </h3>
        <button 
          className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors" 
          onClick={onClose}
        >
          ×
        </button>
      </div>
      
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Node Information */}
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Name:
            </label>
            {isEditing ? (
              <input
                type="text"
                value={nodeName}
                onChange={(e) => setNodeName(e.target.value)}
                placeholder="Node name"
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-500 dark:placeholder-slate-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            ) : (
              <div className="text-slate-900 dark:text-white font-medium">
                {selectedNode.name}
              </div>
            )}
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Description:
            </label>
            {isEditing ? (
              <textarea
                value={nodeDescription}
                onChange={(e) => setNodeDescription(e.target.value)}
                placeholder="Node description"
                rows={3}
                className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-500 dark:placeholder-slate-400 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 resize-none"
              />
            ) : (
              <div className="text-slate-700 dark:text-slate-300">
                {selectedNode.description || <em className="text-slate-500 dark:text-slate-400">No description</em>}
              </div>
            )}
          </div>
          
          <div className="info-group">
            <label>Layer:</label>
            <div className="info-value">{typeof selectedNode.layer === 'string' ? selectedNode.layer : `Layer ${selectedNode.layer}`}</div>
          </div>
          
          <div className="info-group">
            <label>Status:</label>
            <div className="info-value">
              <span className={`status-indicator ${selectedNode.activated ? 'active' : 'inactive'}`}>
                {selectedNode.activated ? 'Active' : 'Inactive'}
              </span>
            </div>
          </div>
          
          <div className="info-group">
            <label>Created:</label>
            <div className="info-value">
              {selectedNode.createdAt ? new Date(selectedNode.createdAt).toLocaleString() : 'Unknown'}
            </div>
          </div>
          
          {selectedNode.lastActivated && (
            <div className="info-group">
              <label>Last Activated:</label>
              <div className="info-value">
                {new Date(selectedNode.lastActivated).toLocaleString()}
              </div>
            </div>
          )}
        </div>
        
        <div>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            Keywords:
          </label>
          {isEditing ? (
            <div className="space-y-4">
              {/* Keyword Category Selector for Node Association */}
              <div>
                <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Associate Categories with Node:
                </h4>
                <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
                  Select categories to associate with this node. This enables keyword activation through categories.
                </p>
                <KeywordCategorySelector
                  categories={keywordCategories}
                  selectedCategories={selectedNodeCategories}
                  onToggleCategory={(categoryId) => {
                    setSelectedNodeCategories(prev => 
                      prev.includes(categoryId)
                        ? prev.filter(id => id !== categoryId)
                        : [...prev, categoryId]
                    );
                  }}
                />
              </div>
              
              {/* Category Selector for Adding Keywords */}
              <div>
                <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                  Add Individual Keywords:
                </h4>
                <CategorySelector
                  categories={keywordCategories}
                  selectedCategory={selectedCategoryId}
                  onSelectCategory={setSelectedCategoryId}
                />
              </div>
              
              <div className="flex">
                <input
                  type="text"
                  value={keywordInput}
                  onChange={(e) => setKeywordInput(e.target.value)}
                  className="flex-1 px-3 py-2 text-base border border-slate-300 rounded-l-md focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 dark:bg-slate-800 dark:border-slate-600 dark:text-white"
                  placeholder="Add keyword"
                  onKeyDown={(e) => e.key === 'Enter' && handleAddKeyword()}
                />
                <button
                  className="px-4 py-2 bg-indigo-600 text-white rounded-r-md hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 dark:bg-indigo-700 dark:hover:bg-indigo-800"
                  onClick={handleAddKeyword}
                >
                  Add
                </button>
              </div>
              
              {/* Keywords by Category */}
              {selectedNode && selectedNode.keywordCategories && Object.entries(selectedNode.keywordCategories).map(([categoryId, keywords]) => {
                const category = keywordCategories.find(c => c.id === categoryId);
                return (
                  <div key={categoryId} className="mb-4">
                    <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                      {category?.name || 'Uncategorized'}:
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {keywords.map((keyword, index) => (
                        <div 
                          key={index} 
                          className="flex items-center bg-indigo-100 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200 px-3 py-1 rounded-full text-sm"
                        >
                          {keyword}
                          <button 
                            className="ml-2 text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-200 focus:outline-none" 
                            onClick={() => handleRemoveKeyword(keyword)}
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
              
              {/* If no categorized keywords exist, show the regular keywords */}
              {(!selectedNode?.keywordCategories || Object.keys(selectedNode.keywordCategories).length === 0) && (
                <div className="flex flex-wrap gap-2">
                  {selectedKeywords.map((keyword, index) => (
                    <div 
                      key={index} 
                      className="flex items-center bg-indigo-100 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200 px-3 py-1 rounded-full text-sm"
                    >
                      {keyword}
                      <button 
                        className="ml-2 text-indigo-600 dark:text-indigo-400 hover:text-indigo-800 dark:hover:text-indigo-200 focus:outline-none" 
                        onClick={() => handleRemoveKeyword(keyword)}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              )}
              
              <div>
                <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Available Keywords:</h4>
                <div className="flex flex-wrap gap-2">
                  {availableKeywords
                    .filter(k => !selectedKeywords.includes(k.text))
                    .map((keyword, index) => (
                      <button
                        key={index}
                        className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-3 py-1 rounded-full text-sm hover:bg-slate-200 dark:hover:bg-slate-700"
                        onClick={() => handleSelectExistingKeyword(keyword.text)}
                      >
                        {keyword.text}
                      </button>
                    ))}
                </div>
              </div>
            </div>
          ) : (
            <div>
              {/* Display keywords by category when not editing */}
              {selectedNode && selectedNode.keywordCategories && Object.entries(selectedNode.keywordCategories).map(([categoryId, keywords]) => {
                const category = keywordCategories.find(c => c.id === categoryId);
                if (keywords.length === 0) return null;
                
                return (
                  <div key={categoryId} className="mb-4">
                    <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                      {category?.name || 'Uncategorized'}:
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {keywords.map((keyword, index) => (
                        <div 
                          key={index} 
                          className="bg-indigo-100 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200 px-3 py-1 rounded-full text-sm"
                        >
                          {keyword}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
              
              {/* If no categorized keywords exist, show the regular keywords */}
              {(!selectedNode?.keywordCategories || Object.keys(selectedNode.keywordCategories).length === 0) && (
                <div className="flex flex-wrap gap-2">
                  {selectedKeywords.length > 0 ? (
                    selectedKeywords.map((keyword, index) => (
                      <div 
                        key={index} 
                        className="bg-indigo-100 dark:bg-indigo-900 text-indigo-800 dark:text-indigo-200 px-3 py-1 rounded-full text-sm"
                      >
                        {keyword}
                      </div>
                    ))
                  ) : (
                    <p className="text-slate-500 dark:text-slate-400 italic">No keywords</p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      
      <div className="panel-footer">
        {isEditing ? (
          <>
            <button className="cancel-button" onClick={() => setIsEditing(false)}>Cancel</button>
            <button className="save-button" onClick={handleSave}>Save Changes</button>
          </>
        ) : (
          <button className="edit-button" onClick={() => setIsEditing(true)}>Edit Node</button>
        )}
      </div>
    </div>
  );
};

export default NodeDetailsPanel;
