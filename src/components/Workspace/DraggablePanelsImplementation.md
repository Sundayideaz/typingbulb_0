# Implementing Drag-and-Drop for Pickles and Pepper Panels

This document provides a guide for implementing drag-and-drop functionality for the bullet points in the Pickles Panel (Response Structure) and Pepper Panel (AI Enhancements) in the NetworkView component.

## Implementation Steps

### 1. Add State and Helper Functions

Add the following state and helper functions to the NetworkView component:

```tsx
// State for drag and drop functionality
const [draggedItemIndex, setDraggedItemIndex] = useState<number | null>(null);

// Helper function for reordering structure items
const moveStructureItem = useCallback((fromIndex: number, toIndex: number) => {
  setResponseStructureItems(prev => {
    const newItems = [...prev];
    const [movedItem] = newItems.splice(fromIndex, 1);
    newItems.splice(toIndex, 0, movedItem);
    return newItems;
  });
}, []);

// Helper function for reordering AI enhancements
const moveEnhancement = useCallback((fromIndex: number, toIndex: number) => {
  setAiEnhancements(prev => {
    const newItems = [...prev];
    const [movedItem] = newItems.splice(fromIndex, 1);
    newItems.splice(toIndex, 0, movedItem);
    return newItems;
  });
}, []);
```

### 2. Update the Pickles Panel (Response Structure)

Replace the existing response structure items mapping in the edit mode with the following:

```tsx
{responseStructureItems.map((item, index) => (
  <div 
    key={index} 
    className={`flex items-center gap-2 ${draggedItemIndex === index ? 'opacity-50' : ''}`}
    draggable={true}
    onDragStart={(e) => {
      setDraggedItemIndex(index);
      e.dataTransfer.effectAllowed = 'move';
    }}
    onDragOver={(e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
    }}
    onDragEnter={(e) => {
      e.preventDefault();
      if (draggedItemIndex !== null && draggedItemIndex !== index) {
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
      if (draggedItemIndex !== null && draggedItemIndex !== index) {
        moveStructureItem(draggedItemIndex, index);
      }
      setDraggedItemIndex(null);
    }}
    onDragEnd={() => {
      setDraggedItemIndex(null);
    }}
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
```

### 3. Update the Pepper Panel (AI Enhancements)

Find the AI Enhancements section in the NetworkView component and update the mapping of AI enhancement items with the following:

```tsx
{aiEnhancements.map((enhancement, index) => (
  <div 
    key={enhancement.id} 
    className={`flex items-center gap-2 ${draggedItemIndex === index ? 'opacity-50' : ''}`}
    draggable={true}
    onDragStart={(e) => {
      setDraggedItemIndex(index);
      e.dataTransfer.effectAllowed = 'move';
    }}
    onDragOver={(e) => {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'move';
    }}
    onDragEnter={(e) => {
      e.preventDefault();
      if (draggedItemIndex !== null && draggedItemIndex !== index) {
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
      if (draggedItemIndex !== null && draggedItemIndex !== index) {
        moveEnhancement(draggedItemIndex, index);
      }
      setDraggedItemIndex(null);
    }}
    onDragEnd={() => {
      setDraggedItemIndex(null);
    }}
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
```

## Implementation Notes

1. The drag-and-drop functionality uses the HTML5 Drag and Drop API.
2. Visual feedback is provided during dragging:
   - The dragged item becomes semi-transparent (opacity: 0.50)
   - The drop target is highlighted with a darker background color
3. Each item has a drag handle icon (horizontal lines) to indicate it can be dragged.
4. The implementation maintains all existing functionality (editing, removing items) while adding the ability to reorder items.
