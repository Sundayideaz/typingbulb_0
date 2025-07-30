import React, { createContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { Project } from '../types';
import { supabaseProjectService } from '../services/supabaseProjectService';
import { useAuth } from './AuthContext';
import { projectStorage } from '../utils/projectStorage';

export interface ProjectContextType {
  projects: Project[];
  currentProject: Project | null;
  isLoading: boolean;
  error: string | null;
  loadProjects: () => Promise<void>;
  createProject: (name: string, description: string) => Promise<Project | null>;
  updateProject: (project: Project) => Promise<boolean>;
  deleteProject: (projectId: string) => Promise<boolean>;
  duplicateProject: (projectId: string) => Promise<Project | null>;
  setCurrentProject: (project: Project | null) => void;
  importProject: (projectData: Record<string, unknown>) => Promise<Project | null>;
  exportProject: (project: Project) => void;

}

export const ProjectContext = createContext<ProjectContextType | undefined>(undefined);

export const ProjectProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentProject, setCurrentProject] = useState<Project | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  // Load projects on initial render and when user changes
  // Use useCallback to prevent loadProjects from changing on every render
  const loadProjectsCallback = useCallback(async (): Promise<void> => {
    if (!user) return;
    
    try {
      setIsLoading(true);
      setError(null);
      
      // Clear projects first to prevent any data leakage during loading
      setProjects([]);
      setCurrentProject(null);
      
      // Load projects exclusively from Supabase for the current user
      const loadedProjects = await supabaseProjectService.getAllProjects(user.id);
      setProjects(loadedProjects);
      
      // Set current project
      if (loadedProjects.length > 0) {
        // Try to find the last used project from Supabase data
        // We're using a different localStorage key for cloud projects to avoid conflicts
        const cloudProjectKey = `typing-bulb-cloud-project-${user.id}`;
        const lastProjectId = localStorage.getItem(cloudProjectKey);
        const lastProject = lastProjectId 
          ? loadedProjects.find(p => p.id === lastProjectId) 
          : null;
        
        if (lastProject) {
          setCurrentProject(lastProject);
        } else {
          // Default to the most recently modified project
          const sortedProjects = [...loadedProjects].sort(
            (a, b) => b.lastModified.getTime() - a.lastModified.getTime()
          );
          setCurrentProject(sortedProjects[0]);
          localStorage.setItem(cloudProjectKey, sortedProjects[0].id);
        }
      } else {
        setCurrentProject(null);
      }
    } catch (err) {
      console.error('Error loading projects:', err);
      setError('Failed to load projects. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      // When user logs in, clear any locally stored current project ID
      // to prevent accessing potentially other users' data
      localStorage.removeItem('typing-bulb-current-project');
      
      // Load projects exclusively from Supabase
      loadProjectsCallback();
    } else {
      // If no user, use local projects
      const loadLocalProjects = async () => {
        const localProjects = await projectStorage.getAllProjects();
        setProjects(localProjects);
        
        // Set current project from localStorage
        const currentProjectId = localStorage.getItem('typing-bulb-current-project');
        if (currentProjectId) {
          const project = localProjects.find((p: Project) => p.id === currentProjectId);
          if (project) {
            setCurrentProject(project);
          } else if (localProjects.length > 0) {
            setCurrentProject(localProjects[0]);
            localStorage.setItem('typing-bulb-current-project', localProjects[0].id);
          }
        } else if (localProjects.length > 0) {
          setCurrentProject(localProjects[0]);
          localStorage.setItem('typing-bulb-current-project', localProjects[0].id);
        }
        
        setIsLoading(false);
      };
      
      loadLocalProjects();
    }
  }, [user, loadProjectsCallback]);

  // Use the loadProjectsCallback as the loadProjects function
  const loadProjects = loadProjectsCallback;

  // Helper function to set current project with proper storage key based on user
  const handleSetCurrentProject = (project: Project | null) => {
    setCurrentProject(project);
    if (project) {
      // Use different storage keys for logged-in vs anonymous users
      if (user) {
        // Store project ID with user ID to avoid conflicts
        localStorage.setItem(`typing-bulb-cloud-project-${user.id}`, project.id);
      } else {
        // Only store in the generic key if not logged in
        localStorage.setItem('typing-bulb-current-project', project.id);
      }
    } else {
      // Clear both storage locations when setting to null
      if (user) {
        localStorage.removeItem(`typing-bulb-cloud-project-${user.id}`);
      }
      localStorage.removeItem('typing-bulb-current-project');
    }
  };

  // Create a new project
  const createProject = async (name: string, description: string): Promise<Project | null> => {
    if (!user) {
      // Use local storage if no user
      setIsLoading(true);
      try {
        // Generate default layers with unique IDs and colors
        const defaultLayers = [
          {
            id: crypto.randomUUID(),
            name: 'Input Layer',
            position: 0,
            color: '#3B82F6', // Blue
            createdAt: new Date(),
          },
          {
            id: crypto.randomUUID(),
            name: 'Hidden Layer 1',
            position: 1,
            color: '#8B5CF6', // Purple
            createdAt: new Date(),
          },
          {
            id: crypto.randomUUID(),
            name: 'Hidden Layer 2',
            position: 2,
            color: '#EC4899', // Pink
            createdAt: new Date(),
          },
          {
            id: crypto.randomUUID(),
            name: 'Output Layer',
            position: 3,
            color: '#10B981', // Green
            createdAt: new Date(),
          },
        ];
        
        const newProjectData: Omit<Project, 'id'> = {
          name,
          description,
          createdAt: new Date(),
          lastModified: new Date(),
          networkState: {
            nodes: [],
            connections: [],
            scenarios: [],
            activationHistory: [],
            metrics: {
              totalActivations: 0,
              averageActivationTime: 0,
              mostActiveNodes: [],
              connectionUtilization: 0,
              layerDistribution: defaultLayers.reduce((acc, layer) => {
                acc[layer.position.toString()] = 0;
                return acc;
              }, {} as Record<string, number>),
            },
          },
          settings: {
            theme: 'light',
            visualizationMode: 'standard',
            defaultLayer: 0,
            autoSave: true,
            layers: defaultLayers,
          },
        };

        const newProject = await projectStorage.createProject(newProjectData);
        if (newProject) {
          setProjects([...projects, newProject]);
          handleSetCurrentProject(newProject);
        }
        return newProject;
      } catch (err) {
        console.error('Failed to create local project:', err);
        setError('Failed to create project. Please try again later.');
        return null;
      } finally {
        setIsLoading(false);
      }
    }
    
    try {
      setIsLoading(true);
      setError(null);
      
      // Generate default layers with unique IDs and colors for cloud projects too
      const defaultLayers = [
        {
          id: crypto.randomUUID(),
          name: 'Input Layer',
          position: 0,
          color: '#3B82F6', // Blue
          createdAt: new Date(),
        },
        {
          id: crypto.randomUUID(),
          name: 'Hidden Layer 1',
          position: 1,
          color: '#8B5CF6', // Purple
          createdAt: new Date(),
        },
        {
          id: crypto.randomUUID(),
          name: 'Hidden Layer 2',
          position: 2,
          color: '#EC4899', // Pink
          createdAt: new Date(),
        },
        {
          id: crypto.randomUUID(),
          name: 'Output Layer',
          position: 3,
          color: '#10B981', // Green
          createdAt: new Date(),
        },
      ];
      
      // Make sure user is not null before using it
      const userId = user?.id;
      if (!userId) {
        throw new Error('User ID is required to create a project');
      }
      
      // Call the updated createProject method with layers
      const newProject = await supabaseProjectService.createProject(name, description, userId, defaultLayers);
      
      if (newProject) {
        setProjects([...projects, newProject]);
        handleSetCurrentProject(newProject);
      }
      
      return newProject;
    } catch (err) {
      console.error('Failed to create project:', err);
      setError('Failed to create project. Please try again later.');
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  // Update an existing project
  const updateProject = async (project: Project): Promise<boolean> => {
    if (!user) {
      // Use local storage if no user
      await projectStorage.updateProject(project.id, project);
      setProjects(projects.map(p => p.id === project.id ? project : p));
      if (currentProject && currentProject.id === project.id) {
        handleSetCurrentProject(project);
      }
      return true;
    }
    
    try {
      setError(null);
      
      const success = await supabaseProjectService.updateProject(project, user.id);
      
      if (success) {
        setProjects(projects.map(p => p.id === project.id ? project : p));
        if (currentProject && currentProject.id === project.id) {
          handleSetCurrentProject(project);
        }
      }
      
      return success;
    } catch (err) {
      console.error('Failed to update project:', err);
      setError('Failed to update project. Please try again later.');
      return false;
    }
  };

  // Delete a project
  const deleteProject = async (projectId: string): Promise<boolean> => {
    if (!user) {
      // Use local storage if no user
      projectStorage.deleteProject(projectId);
      const updatedProjects = projects.filter(p => p.id !== projectId);
      setProjects(updatedProjects);
      
      // If the deleted project was the current project, set a new current project
      if (currentProject && currentProject.id === projectId) {
        if (updatedProjects.length > 0) {
          setCurrentProject(updatedProjects[0]);
          localStorage.setItem('typing-bulb-current-project', updatedProjects[0].id);
        } else {
          setCurrentProject(null);
          localStorage.removeItem('typing-bulb-current-project');
        }
      }
      
      return true;
    }
    
    try {
      setError(null);
      
      const success = await supabaseProjectService.deleteProject(projectId, user.id);
      
      if (success) {
        const updatedProjects = projects.filter(p => p.id !== projectId);
        setProjects(updatedProjects);
        
        // If the deleted project was the current project, set a new current project
        if (currentProject && currentProject.id === projectId) {
          if (updatedProjects.length > 0) {
            handleSetCurrentProject(updatedProjects[0]);
          } else {
            handleSetCurrentProject(null);
          }
        }
      }
      
      return success;
    } catch (err) {
      console.error('Failed to delete project:', err);
      setError('Failed to delete project. Please try again later.');
      return false;
    }
  };

  // Duplicate a project
  const duplicateProject = async (projectId: string): Promise<Project | null> => {
    if (!user) {
      // Use local storage if no user
      const projectToDuplicate = projects.find(p => p.id === projectId);
      if (!projectToDuplicate) return null;
      
      const duplicatedProject = await projectStorage.duplicateProject(projectId);
      if (duplicatedProject) {
        setProjects([...projects, duplicatedProject]);
        handleSetCurrentProject(duplicatedProject);
      }
      
      return duplicatedProject;
    }
    
    try {
      setIsLoading(true);
      setError(null);
      
      const duplicatedProject = await supabaseProjectService.duplicateProject(projectId, user.id);
      
      if (duplicatedProject) {
        setProjects([...projects, duplicatedProject]);
        handleSetCurrentProject(duplicatedProject);
      }
      
      return duplicatedProject;
    } catch (err) {
      console.error('Failed to duplicate project:', err);
      setError('Failed to duplicate project. Please try again later.');
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  // Import a project
  const importProject = async (projectData: Record<string, unknown>): Promise<Project | null> => {
    if (!user) {
      // Use local storage if no user
      const importedProject = await projectStorage.importProject(
        new File([JSON.stringify(projectData)], 'import.json', { type: 'application/json' })
      );
      
      if (importedProject) {
        setProjects([...projects, importedProject]);
        handleSetCurrentProject(importedProject);
      }
      
      return importedProject;
    }
    
    try {
      setIsLoading(true);
      setError(null);
      
      const importedProject = await supabaseProjectService.importProject(projectData, user.id);
      
      if (importedProject) {
        setProjects([...projects, importedProject]);
        handleSetCurrentProject(importedProject);
      }
      
      return importedProject;
    } catch (err) {
      console.error('Failed to import project:', err);
      setError('Failed to import project. Please try again later.');
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  // Export a project
  const exportProject = (project: Project): void => {
    projectStorage.exportProject(project.id);
  };

  const value = {
    projects,
    currentProject,
    isLoading,
    error,
    loadProjects,
    createProject,
    updateProject,
    deleteProject,
    duplicateProject,
    setCurrentProject: handleSetCurrentProject,
    importProject,
    exportProject
  };

  return (
    <ProjectContext.Provider value={value}>
      {children}
    </ProjectContext.Provider>
  );
};

// useProjects hook moved to separate file in src/hooks/useProjects.ts
