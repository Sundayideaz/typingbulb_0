import React, { useState } from 'react';
import { X } from 'lucide-react';

interface Enhancement {
  id: string;
  name: string;
  enabled: boolean;
}

interface DraggableEnhancementItemProps {
  enhancement: Enhancement;
  index: number;
  toggleEnhancement: (id: string) => void;
  removeEnhancement: (id: string) => void;
  moveEnhancement: (fromIndex: number, toIndex: number) => void;
}

const DraggableEnhancementItem: React.FC<DraggableEnhancementItemProps> = ({
  enhancement,
  index,
  toggleEnhancement,
  removeEnhancement,
  moveEnhancement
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
      moveEnhancement(fromIndex, index);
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
      <div className="flex-1 flex items-center gap-2">
        <input
          type="checkbox"
          checked={enhancement.enabled}
          onChange={() => toggleEnhancement(enhancement.id)}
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
  );
};

export default DraggableEnhancementItem;
