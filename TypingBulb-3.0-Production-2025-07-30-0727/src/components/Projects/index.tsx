import React, { useState, useMemo, useCallback } from 'react';
import { Plus } from 'lucide-react';
import { useProjectManager } from '../../hooks/useProjectManager';
import ProjectList from './ProjectList';
import CreateProjectForm from './CreateProjectForm';
import ProjectStats from './ProjectStats';
import { Project } from './ProjectItem';

// Define the ProjectManager interface to match the useProjectManager hook
interface ProjectManager {
  projects?: Project[];
  currentProject?: string | Project | null;
  loading?: boolean;
  syncStatus?: "synced" | "syncing" | "offline" | "error";
  lastSyncTime?: Date | null;
  createProject?: (name: string, description: string) => Promise<Project | null>;
  switchProject?: (id: string) => void;
  deleteProject?: (id: string) => void | Promise<boolean>;
  // The duplicateProject function can return Project | null directly (not in a Promise)
  duplicateProject?: (id: string) => void | Promise<Project | null> | Project | null;
  exportProject?: (id: string) => void | Promise<string>;
  // importProject accepts a File parameter, not a string
  importProject?: (file: File) => void | Promise<Project | null>;
  forceSync?: () => Promise<unknown>;
}

interface ProjectsViewProps {
  onProjectSelect?: (projectId: string) => void;
}

export const ProjectsView: React.FC<ProjectsViewProps> = ({ onProjectSelect }) => {
  // Basic state
  const [showCreateForm, setShowCreateForm] = useState(false);
  
  // Safely get project manager with error handling
  const projectManagerResult = useProjectManager();
  
  // Safely wrap projectManager in useMemo
  const projectManager = useMemo<ProjectManager>(() => {
    return projectManagerResult || {};
  }, [projectManagerResult]);
  
  // Safely extract projects with fallback to empty array
  const projects = useMemo<Project[]>(() => {
    return projectManager.projects || [];
  }, [projectManager.projects]);
  
  // Safe wrapper for createProject function
  const createProject = useCallback(async (name: string, description: string) => {
    if (projectManager.createProject) {
      try {
        return await projectManager.createProject(name, description);
      } catch (error) {
        console.error('Error creating project:', error);
        throw error;
      }
    }
    return null;
  }, [projectManager]);
  
  // Safe wrapper for switchProject function
  const switchProject = useCallback((id: string) => {
    if (projectManager.switchProject) {
      try {
        projectManager.switchProject(id);
        if (onProjectSelect) onProjectSelect(id);
      } catch (error) {
        console.error('Error switching project:', error);
      }
    }
  }, [projectManager, onProjectSelect]);
  
  // Handle project creation
  const handleCreateProject = useCallback(async (name: string, description: string) => {
    try {
      const newProject = await createProject(name, description);
      setShowCreateForm(false);
      
      if (newProject) {
        switchProject(newProject.id);
      }
      
      return newProject;
    } catch (error) {
      console.error('Error in handleCreateProject:', error);
      return null;
    }
  }, [createProject, switchProject]);

  // Safe wrapper for exportProject function
  const exportProject = useCallback(async (id: string): Promise<string> => {
    if (projectManager.exportProject) {
      try {
        const result = projectManager.exportProject(id);
        // Handle both void and Promise return types
        if (result instanceof Promise) {
          return await result;
        } else {
          // If it's void, we need to reject as the operation didn't return expected data
          console.error('Export function did not return a Promise');
          return Promise.reject(new Error('Export function did not return expected data'));
        }
      } catch (error) {
        console.error('Error in exportProject:', error);
        return Promise.reject(error);
      }
    }
    return Promise.reject(new Error('Export function not available'));
  }, [projectManager]);

  // Safe wrapper for duplicateProject function
  const duplicateProject = useCallback(async (id: string): Promise<Project | null> => {
    if (projectManager.duplicateProject) {
      try {
        const result = projectManager.duplicateProject(id);
        // Handle both void and Promise return types
        if (result instanceof Promise) {
          return await result;
        } else {
          // If it's void, return null as the operation didn't return a project
          return null;
        }
      } catch (error) {
        console.error('Error in duplicateProject:', error);
        return Promise.reject(error);
      }
    }
    return Promise.reject(new Error('Duplicate function not available'));
  }, [projectManager]);

  // Safe wrapper for deleteProject function
  const deleteProject = useCallback(async (id: string): Promise<boolean> => {
    if (projectManager.deleteProject) {
      try {
        const result = projectManager.deleteProject(id);
        // Handle both void and Promise return types
        if (result instanceof Promise) {
          return await result;
        } else {
          // If it's void, assume success (true) as the operation completed without errors
          return true;
        }
      } catch (error) {
        console.error('Error in deleteProject:', error);
        return Promise.reject(error);
      }
    }
    return Promise.reject(new Error('Delete function not available'));
  }, [projectManager]);

  return (
    <div className="projects-view">
      <div className="projects-header">
        <h2>Projects</h2>
        <button 
          className="create-project-button"
          onClick={() => setShowCreateForm(true)}
        >
          <Plus size={16} />
          <span>New Project</span>
        </button>
      </div>
      
      {/* Project statistics */}
      <ProjectStats projects={projects} />
      
      {/* Create project form */}
      {showCreateForm && (
        <CreateProjectForm 
          onSubmit={handleCreateProject}
          onCancel={() => setShowCreateForm(false)}
        />
      )}
      
      {/* Projects list */}
      <ProjectList
        projects={projects}
        currentProjectId={projectManager.currentProject ? String(projectManager.currentProject) : undefined}
        onSelectProject={switchProject}
        onExportProject={exportProject}
        onDuplicateProject={duplicateProject}
        onDeleteProject={deleteProject}
      />
    </div>
  );
};

export default ProjectsView;
