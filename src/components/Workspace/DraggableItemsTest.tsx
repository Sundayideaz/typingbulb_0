import React, { useState, useCallback } from 'react';
import { X } from 'lucide-react';

// This is a test component to demonstrate the drag-and-drop functionality
// You can use this as a reference to implement the functionality in NetworkView.tsx

interface TestItem {
  id: string;
  text: string;
  enabled?: boolean;
}

export const DraggableItemsTest: React.FC = () => {
  // Sample state for structure items
  const [structureItems, setStructureItems] = useState<string[]>([
    'Include key points from the conversation',
    'Summarize the main arguments',
    'List action items and next steps'
  ]);
  
  // Sample state for AI enhancements
  const [aiEnhancements, setAiEnhancements] = useState<TestItem[]>([
    { id: '1', text: 'Improve clarity and conciseness', enabled: true },
    { id: '2', text: 'Add relevant examples', enabled: false },
    { id: '3', text: 'Ensure professional tone', enabled: true }
  ]);
  
  // State for drag and drop functionality
  const [draggedStructureIndex, setDraggedStructureIndex] = useState<number | null>(null);
  const [draggedEnhancementIndex, setDraggedEnhancementIndex] = useState<number | null>(null);
  
  // Function to handle reordering of structure items
  const moveStructureItem = useCallback((fromIndex: number, toIndex: number) => {
    setStructureItems(prev => {
      const newItems = [...prev];
      const [movedItem] = newItems.splice(fromIndex, 1);
      newItems.splice(toIndex, 0, movedItem);
      return newItems;
    });
  }, []);
  
  // Function to handle reordering of AI enhancements
  const moveEnhancement = useCallback((fromIndex: number, toIndex: number) => {
    setAiEnhancements(prev => {
      const newItems = [...prev];
      const [movedItem] = newItems.splice(fromIndex, 1);
      newItems.splice(toIndex, 0, movedItem);
      return newItems;
    });
  }, []);
  
  // Toggle AI enhancement
  const toggleAIEnhancement = useCallback((id: string) => {
    setAiEnhancements(prev => 
      prev.map(item => 
        item.id === id ? { ...item, enabled: !item.enabled } : item
      )
    );
  }, []);
  
  // Remove structure item
  const removeStructureItem = useCallback((index: number) => {
    setStructureItems(prev => prev.filter((_, i) => i !== index));
  }, []);
  
  // Remove enhancement
  const removeEnhancement = useCallback((id: string) => {
    setAiEnhancements(prev => prev.filter(item => item.id !== id));
  }, []);
  
  return (
    <div className="p-4 bg-slate-800 text-white">
      <h2 className="text-xl mb-4">Draggable Items Test</h2>
      
      {/* Pickles Panel (Response Structure) */}
      <div className="mb-6">
        <h3 className="text-lg mb-2">Response Structure Items</h3>
        <div className="space-y-2">
          {structureItems.map((item, index) => (
            <div 
              key={index} 
              className={`flex items-center gap-2 p-2 rounded ${draggedStructureIndex === index ? 'opacity-50' : ''} ${draggedStructureIndex !== null && draggedStructureIndex !== index ? 'border border-dashed border-slate-500' : ''}`}
              draggable={true}
              onDragStart={(e) => {
                setDraggedStructureIndex(index);
                e.dataTransfer.effectAllowed = 'move';
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
              }}
              onDragEnter={(e) => {
                e.preventDefault();
                if (draggedStructureIndex !== null && draggedStructureIndex !== index) {
                  e.currentTarget.classList.add('bg-slate-600');
                }
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                e.currentTarget.classList.remove('bg-slate-600');
              }}
              onDrop={(e) => {
                e.preventDefault();
                e.currentTarget.classList.remove('bg-slate-600');
                if (draggedStructureIndex !== null && draggedStructureIndex !== index) {
                  moveStructureItem(draggedStructureIndex, index);
                }
                setDraggedStructureIndex(null);
              }}
              onDragEnd={() => setDraggedStructureIndex(null)}
            >
              <div 
                className="cursor-move p-1 text-slate-400 hover:text-slate-200 transition-colors"
                title="Drag to reorder"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9h8M8 15h8" />
                </svg>
              </div>
              <input
                type="text"
                value={item}
                onChange={(e) => {
                  const newItems = [...structureItems];
                  newItems[index] = e.target.value;
                  setStructureItems(newItems);
                }}
                className="flex-1 px-2 py-1 text-xs bg-slate-700 border border-slate-600 rounded text-slate-200 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
              />
              <button
                onClick={() => removeStructureItem(index)}
                className="p-1 text-red-400 hover:text-red-300 transition-colors"
                title="Remove item"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      </div>
      
      {/* Pepper Panel (AI Enhancements) */}
      <div>
        <h3 className="text-lg mb-2">AI Enhancements</h3>
        <div className="space-y-2">
          {aiEnhancements.map((enhancement, index) => (
            <div 
              key={enhancement.id} 
              className={`flex items-center gap-2 p-2 rounded ${draggedEnhancementIndex === index ? 'opacity-50' : ''} ${draggedEnhancementIndex !== null && draggedEnhancementIndex !== index ? 'border border-dashed border-slate-500' : ''}`}
              draggable={true}
              onDragStart={(e) => {
                setDraggedEnhancementIndex(index);
                e.dataTransfer.effectAllowed = 'move';
              }}
              onDragOver={(e) => {
                e.preventDefault();
                e.dataTransfer.dropEffect = 'move';
              }}
              onDragEnter={(e) => {
                e.preventDefault();
                if (draggedEnhancementIndex !== null && draggedEnhancementIndex !== index) {
                  e.currentTarget.classList.add('bg-slate-600');
                }
              }}
              onDragLeave={(e) => {
                e.preventDefault();
                e.currentTarget.classList.remove('bg-slate-600');
              }}
              onDrop={(e) => {
                e.preventDefault();
                e.currentTarget.classList.remove('bg-slate-600');
                if (draggedEnhancementIndex !== null && draggedEnhancementIndex !== index) {
                  moveEnhancement(draggedEnhancementIndex, index);
                }
                setDraggedEnhancementIndex(null);
              }}
              onDragEnd={() => setDraggedEnhancementIndex(null)}
            >
              <div 
                className="cursor-move p-1 text-slate-400 hover:text-slate-200 transition-colors"
                title="Drag to reorder"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9h8M8 15h8" />
                </svg>
              </div>
              <div className="flex-1 flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={enhancement.enabled}
                  onChange={() => toggleAIEnhancement(enhancement.id)}
                  className="rounded border-slate-600 text-blue-500 focus:ring-blue-500"
                />
                <span className={`text-xs ${enhancement.enabled ? 'text-slate-200' : 'text-slate-400'}`}>
                  {enhancement.text}
                </span>
              </div>
              <button
                onClick={() => removeEnhancement(enhancement.id)}
                className="p-1 text-red-400 hover:text-red-300 transition-colors"
                title="Remove enhancement"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default DraggableItemsTest;
