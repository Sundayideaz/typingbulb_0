// This file contains the implementation code for adding drag-and-drop functionality
// to the Pickles Panel (Response Structure) and Pepper Panel (AI Enhancements)
// in the NetworkView component.

import React, { useState, useCallback } from 'react';
import { X } from 'lucide-react';

// 1. Add these state variables to your NetworkView component
const [draggedStructureIndex, setDraggedStructureIndex] = useState<number | null>(null);
const [draggedEnhancementIndex, setDraggedEnhancementIndex] = useState<number | null>(null);

// 2. Add these helper functions to your NetworkView component
const moveStructureItem = useCallback((fromIndex: number, toIndex: number) => {
  setResponseStructureItems(prev => {
    const newItems = [...prev];
    const [movedItem] = newItems.splice(fromIndex, 1);
    newItems.splice(toIndex, 0, movedItem);
    return newItems;
  });
}, []);

const moveEnhancement = useCallback((fromIndex: number, toIndex: number) => {
  setAiEnhancements(prev => {
    const newItems = [...prev];
    const [movedItem] = newItems.splice(fromIndex, 1);
    newItems.splice(toIndex, 0, movedItem);
    return newItems;
  });
}, []);

// 3. Replace the existing Pickles Panel (Response Structure) items mapping with this code
// Find the section where responseStructureItems are mapped in edit mode
{responseStructureItems.map((item, index) => (
  <div 
    key={index} 
    className={`flex items-center gap-2 ${draggedStructureIndex === index ? 'opacity-50' : ''}`}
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
      onChange={(e) => updateStructureItem(index, e.target.value)}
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

// 4. Replace the existing Pepper Panel (AI Enhancements) items mapping with this code
// Find the section where aiEnhancements are mapped
{aiEnhancements.map((enhancement, index) => (
  <div 
    key={enhancement.id} 
    className={`flex items-center gap-2 ${draggedEnhancementIndex === index ? 'opacity-50' : ''}`}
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
        {enhancement.name}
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
