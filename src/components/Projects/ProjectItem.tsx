import React, { useCallback } from 'react';
import { FolderOpen, Calendar, Trash2, Copy, Download } from 'lucide-react';

export interface Project {
  id: string;
  name: string;
  description?: string;
  createdAt?: string | Date;
  updatedAt?: string | Date;
  networkState?: {
    nodes?: unknown[] | null;
    connections?: unknown[] | null;
    scenarios?: unknown[] | null;
  } | null;
  settings?: {
    layers?: Array<{id: string; name: string; position: number; color: string; createdAt: Date}>;
    theme?: string;
    visualizationMode?: string;
    defaultLayer?: number;
    autoSave?: boolean;
  };
}

interface ProjectItemProps {
  project: Project;
  isActive: boolean;
  onSelect: (id: string) => void;
  onExport?: (id: string) => Promise<string>;
  onDuplicate?: (id: string) => Promise<Project | null>;
  onDelete?: (id: string) => Promise<boolean>;
}

export const ProjectItem: React.FC<ProjectItemProps> = ({
  project,
  isActive,
  onSelect,
  onExport,
  onDuplicate,
  onDelete
}) => {
  // Format date for display
  const formatDate = useCallback((date?: Date | string) => {
    if (!date) return 'Unknown';
    try {
      const dateObj = typeof date === 'string' ? new Date(date) : date;
      return dateObj.toLocaleDateString();
    } catch {
      return 'Invalid date';
    }
  }, []);

  // Handle export action
  const handleExport = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (onExport) {
      onExport(project.id)
        .then(data => {
          const blob = new Blob([data], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = `${project.name}.json`;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
        })
        .catch(error => console.error('Error exporting project:', error));
    }
  }, [project, onExport]);

  // Handle duplicate action
  const handleDuplicate = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (onDuplicate) {
      onDuplicate(project.id)
        .then(newProject => {
          if (newProject && onSelect) {
            onSelect(newProject.id);
          }
        })
        .catch(error => console.error('Error duplicating project:', error));
    }
  }, [project, onDuplicate, onSelect]);

  // Handle delete action
  const handleDelete = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (window.confirm(`Are you sure you want to delete "${project.name}"?`) && onDelete) {
      onDelete(project.id)
        .catch(error => console.error('Error deleting project:', error));
    }
  }, [project, onDelete]);

  return (
    <div 
      className={`project-item ${isActive ? 'active' : ''}`}
      onClick={() => onSelect(project.id)}
    >
      <div className="project-icon">
        <FolderOpen size={18} />
      </div>
      <div className="project-details">
        <div className="project-name">{project.name}</div>
        {project.description && (
          <div className="project-description">{project.description}</div>
        )}
        <div className="project-meta">
          <span className="project-date">
            <Calendar size={12} />
            {formatDate(project.updatedAt || project.createdAt)}
          </span>
          <div className="project-stats">
            <span>{project.networkState?.nodes?.length || 0} nodes</span>
            <span>{project.networkState?.connections?.length || 0} connections</span>
            <span>{project.settings?.layers?.length || 0} layers</span>
          </div>
        </div>
      </div>
      <div className="project-actions">
        {onExport && (
          <button 
            className="action-button"
            onClick={handleExport}
            title="Export Project"
          >
            <Download size={16} />
          </button>
        )}
        {onDuplicate && (
          <button 
            className="action-button"
            onClick={handleDuplicate}
            title="Duplicate Project"
          >
            <Copy size={16} />
          </button>
        )}
        {onDelete && (
          <button 
            className="action-button delete"
            onClick={handleDelete}
            title="Delete Project"
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>
    </div>
  );
};

export default ProjectItem;
