import React, { useState, useEffect } from 'react';
import { nodeInstructionsService, NodeInstruction } from '../../services/nodeInstructionsService';
import { Plus, Edit2, Trash2, Save, X } from 'lucide-react';

const NodeInstructionsAdmin: React.FC = () => {
  const [instructions, setInstructions] = useState<NodeInstruction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newInstruction, setNewInstruction] = useState({
    nodeName: '',
    instructionText: '',
    keywords: ''
  });

  useEffect(() => {
    loadInstructions();
  }, []);

  const loadInstructions = async () => {
    setIsLoading(true);
    try {
      const data = await nodeInstructionsService.fetchNodeInstructions();
      setInstructions(data);
    } catch (error) {
      console.error('Error loading instructions:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAdd = async () => {
    if (!newInstruction.nodeName || !newInstruction.instructionText) {
      alert('Please fill in node name and instruction text');
      return;
    }

    const keywords = newInstruction.keywords
      .split(',')
      .map(k => k.trim())
      .filter(k => k.length > 0);

    const result = await nodeInstructionsService.createNodeInstruction(
      newInstruction.nodeName,
      newInstruction.instructionText,
      keywords
    );

    if (result) {
      setInstructions([...instructions, result]);
      setNewInstruction({ nodeName: '', instructionText: '', keywords: '' });
      setShowAddForm(false);
    } else {
      alert('Error creating instruction');
    }
  };

  const handleUpdate = async (id: string, updates: Partial<NodeInstruction>) => {
    const result = await nodeInstructionsService.updateNodeInstruction(id, updates);
    if (result) {
      setInstructions(instructions.map(inst => 
        inst.id === id ? result : inst
      ));
      setEditingId(null);
    } else {
      alert('Error updating instruction');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this instruction?')) {
      return;
    }

    const success = await nodeInstructionsService.deleteNodeInstruction(id);
    if (success) {
      setInstructions(instructions.filter(inst => inst.id !== id));
    } else {
      alert('Error deleting instruction');
    }
  };

  if (isLoading) {
    return (
      <div className="p-6">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
        <p className="mt-2 text-slate-600">Loading node instructions...</p>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-200">
          Node Instructions Management
        </h1>
        <button
          onClick={() => setShowAddForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Instruction
        </button>
      </div>

      {/* Add Form */}
      {showAddForm && (
        <div className="mb-6 p-4 bg-slate-50 dark:bg-slate-800 rounded-lg border">
          <h3 className="text-lg font-medium mb-4">Add New Node Instruction</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Node Name</label>
              <input
                type="text"
                value={newInstruction.nodeName}
                onChange={(e) => setNewInstruction({...newInstruction, nodeName: e.target.value})}
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="e.g., earnings, financial, market"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Instruction Text</label>
              <textarea
                value={newInstruction.instructionText}
                onChange={(e) => setNewInstruction({...newInstruction, instructionText: e.target.value})}
                rows={3}
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="When answering this question, please focus on..."
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Keywords (comma-separated)</label>
              <textarea
                value={newInstruction.keywords}
                onChange={(e) => setNewInstruction({...newInstruction, keywords: e.target.value})}
                rows={2}
                className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="revenue, profit, cash flow, debt, equity"
              />
            </div>
            <div className="flex gap-2">
              <button
                onClick={handleAdd}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
              >
                <Save className="w-4 h-4" />
                Save
              </button>
              <button
                onClick={() => {
                  setShowAddForm(false);
                  setNewInstruction({ nodeName: '', instructionText: '', keywords: '' });
                }}
                className="flex items-center gap-2 px-4 py-2 bg-slate-600 text-white rounded-md hover:bg-slate-700 transition-colors"
              >
                <X className="w-4 h-4" />
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Instructions List */}
      <div className="space-y-4">
        {instructions.map((instruction) => (
          <div key={instruction.id} className="p-4 bg-white dark:bg-slate-800 rounded-lg border shadow-sm">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <h3 className="text-lg font-medium text-slate-800 dark:text-slate-200">
                    {instruction.node_name}
                  </h3>
                  <span className={`px-2 py-1 text-xs rounded-full ${
                    instruction.is_active 
                      ? 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                      : 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300'
                  }`}>
                    {instruction.is_active ? 'Active' : 'Inactive'}
                  </span>
                </div>
                
                {editingId === instruction.id ? (
                  <EditForm 
                    instruction={instruction}
                    onSave={(updates) => handleUpdate(instruction.id, updates)}
                    onCancel={() => setEditingId(null)}
                  />
                ) : (
                  <>
                    <p className="text-slate-600 dark:text-slate-400 mb-2">
                      {instruction.instruction_text}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {instruction.keywords.map((keyword, index) => (
                        <span 
                          key={index}
                          className="px-2 py-1 text-xs bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300 rounded"
                        >
                          {keyword}
                        </span>
                      ))}
                    </div>
                  </>
                )}
              </div>
              
              {editingId !== instruction.id && (
                <div className="flex gap-2 ml-4">
                  <button
                    onClick={() => setEditingId(instruction.id)}
                    className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors"
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => handleDelete(instruction.id)}
                    className="p-2 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {instructions.length === 0 && (
        <div className="text-center py-8 text-slate-500">
          No node instructions found. Add one to get started.
        </div>
      )}
    </div>
  );
};

interface EditFormProps {
  instruction: NodeInstruction;
  onSave: (updates: Partial<NodeInstruction>) => void;
  onCancel: () => void;
}

const EditForm: React.FC<EditFormProps> = ({ instruction, onSave, onCancel }) => {
  const [instructionText, setInstructionText] = useState(instruction.instruction_text);
  const [keywords, setKeywords] = useState(instruction.keywords.join(', '));
  const [isActive, setIsActive] = useState(instruction.is_active);

  const handleSave = () => {
    const keywordArray = keywords
      .split(',')
      .map(k => k.trim())
      .filter(k => k.length > 0);

    onSave({
      instruction_text: instructionText,
      keywords: keywordArray,
      is_active: isActive
    });
  };

  return (
    <div className="space-y-3">
      <div>
        <label className="block text-sm font-medium mb-1">Instruction Text</label>
        <textarea
          value={instructionText}
          onChange={(e) => setInstructionText(e.target.value)}
          rows={3}
          className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Keywords (comma-separated)</label>
        <textarea
          value={keywords}
          onChange={(e) => setKeywords(e.target.value)}
          rows={2}
          className="w-full px-3 py-2 border border-slate-300 rounded-md focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        />
      </div>
      <div className="flex items-center gap-2">
        <input
          type="checkbox"
          id="is-active"
          checked={isActive}
          onChange={(e) => setIsActive(e.target.checked)}
          className="rounded"
        />
        <label htmlFor="is-active" className="text-sm">Active</label>
      </div>
      <div className="flex gap-2">
        <button
          onClick={handleSave}
          className="flex items-center gap-2 px-3 py-1 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors text-sm"
        >
          <Save className="w-3 h-3" />
          Save
        </button>
        <button
          onClick={onCancel}
          className="flex items-center gap-2 px-3 py-1 bg-slate-600 text-white rounded-md hover:bg-slate-700 transition-colors text-sm"
        >
          <X className="w-3 h-3" />
          Cancel
        </button>
      </div>
    </div>
  );
};

export default NodeInstructionsAdmin;
