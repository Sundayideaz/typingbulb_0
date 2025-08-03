import React, { useState } from 'react';
import { X } from 'lucide-react';

interface DraggableStructureItemProps {
  item: string;
  index: number;
  updateItem: (index: number, value: string) => void;
  removeItem: (index: number) => void;
  moveItem: (fromIndex: number, toIndex: number) => void;
}

const DraggableStructureItem: React.FC<DraggableStructureItemProps> = ({
  item,
  index,
  updateItem,
  removeItem,
  moveItem
}) => {
  const [isDragging, setIsDragging] = useState(false);

  const handleDragStart = (e: React.DragEvent) => {
    setIsDragging(true);
    e.dataTransfer.setData('text/plain', index.toString());
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.currentTarget.classList.add('bg-slate-600');
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.currentTarget.classList.remove('bg-slate-600');
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.currentTarget.classList.remove('bg-slate-600');
    const fromIndex = parseInt(e.dataTransfer.getData('text/plain'), 10);
    if (fromIndex !== index) {
      moveItem(fromIndex, index);
    }
  };

  const handleDragEnd = () => {
    setIsDragging(false);
  };

  return (
    <div
      className={`flex items-center gap-2 ${isDragging ? 'opacity-50' : ''}`}
      draggable={true}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onDragEnd={handleDragEnd}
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
        onChange={(e) => updateItem(index, e.target.value)}
        className="flex-1 px-2 py-1 text-xs bg-slate-700 border border-slate-600 rounded text-slate-200 focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
      />
      <button
        onClick={() => removeItem(index)}
        className="p-1 text-red-400 hover:text-red-300 transition-colors"
        title="Remove item"
      >
        <X className="w-3 h-3" />
      </button>
    </div>
  );
};

export default DraggableStructureItem;
