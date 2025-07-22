import { Project, Node } from '../types';

// Type for imported node data with optional properties
interface ImportedNodeData {
  id?: string;
  name?: string;
  keywords?: string[];
  layer?: number;
  x?: number;
  y?: number;
  activated?: boolean;
  activationStrength?: number;
  description?: string;
}
import { supabaseProjectStorage } from './supabaseProjectStorage';

// Interface for project storage operations
export interface IProjectStorage {
  getAllProjects(): Promise<Project[]>;
  getProject(projectId: string): Promise<Project | null>;
  createProject(project: Omit<Project, 'id'>): Promise<Project>;
  updateProject(projectId: string, updates: Partial<Project>): Promise<Project>;
  deleteProject(projectId: string): Promise<void>;
  getCurrentProjectId(): Promise<string | null>;
  setCurrentProject(projectId: string | null): Promise<void>;
  importProject(file: File): Promise<Project | null>;
  exportProject(projectId: string): Promise<void>;
  duplicateProject(projectId: string): Promise<Project | null>;
}

class ProjectStorageManager implements IProjectStorage {
  private currentUserId: string | null = null;

  // Set the current user ID for project isolation
  setCurrentUser(userId: string | null): void {
    console.log('Setting current user for project storage:', userId);
    this.currentUserId = userId;
    // Set the user ID in the Supabase project storage
    supabaseProjectStorage.setCurrentUser(userId);
  }

  async getAllProjects(): Promise<Project[]> {
    try {
      console.log('Getting projects for user:', this.currentUserId);
      const projects = await supabaseProjectStorage.getAllProjects();
      console.log('Found', projects.length, 'projects');
      return projects;
    } catch (error: unknown) {
      console.error('Failed to load projects:', error);
      return [];
    }
  }

  async getProject(projectId: string): Promise<Project | null> {
    try {
      return await supabaseProjectStorage.getProject(projectId);
    } catch (error) {
      console.error('Error getting project:', error);
      return null;
    }
  }

  async createProject(project: Omit<Project, 'id'>): Promise<Project> {
    try {
      // Create a new project in Supabase
      return await supabaseProjectStorage.createProject(project);
    } catch (error) {
      console.error('Error creating project:', error);
      throw error;
    }
  }

  async updateProject(projectId: string, updates: Partial<Project>): Promise<Project> {
    try {
      return await supabaseProjectStorage.updateProject(projectId, updates);
    } catch (error) {
      console.error('Failed to update project:', error);
      throw new Error(`Failed to update project: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  async deleteProject(projectId: string): Promise<void> {
    try {
      await supabaseProjectStorage.deleteProject(projectId);

      // If the deleted project was the current one, set a new current project
      const currentProjectId = await this.getCurrentProjectId();
      if (currentProjectId === projectId) {
        // Get all projects after deletion
        const projects = await this.getAllProjects();
        // Set the first project as current, or null if no projects
        const newCurrentId = projects.length > 0 ? projects[0].id : null;
        await this.setCurrentProject(newCurrentId);
      }
    } catch (error) {
      console.error('Error deleting project:', error);
    }
  }

  async getCurrentProjectId(): Promise<string | null> {
    try {
      console.log(`Getting current project ID for user ${this.currentUserId}`);
      // Get current project ID from localStorage as a fallback
      if (this.currentUserId) {
        const key = `typing-bulb-current-project-${this.currentUserId}`;
        const id = localStorage.getItem(key);
        console.log(`Retrieved current project ID for user ${this.currentUserId}:`, id);
        return id;
      }
      return null;
    } catch (error) {
      console.error(`Failed to get current project ID for user ${this.currentUserId}:`, error);
      return null;
    }
  }

  async setCurrentProject(projectId: string | null): Promise<void> {
    console.log(`Setting current project for user ${this.currentUserId}:`, projectId);
    // Store current project ID in localStorage as a fallback since supabaseProjectStorage doesn't have this method
    try {
      if (this.currentUserId) {
        const key = `typing-bulb-current-project-${this.currentUserId}`;
        if (projectId) {
          localStorage.setItem(key, projectId);
        } else {
          localStorage.removeItem(key);
        }
      }
    } catch (error) {
      console.error('Error setting current project:', error);
    }
  }
  
  /**
   * Helper method to read a file as text
   */
  private async readFileAsText(file: File): Promise<string> {
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(reader.error);
      reader.readAsText(file);
    });
  }

  async importProject(file: File): Promise<Project | null> {
    try {
      // Read the file content
      const fileContent = await this.readFileAsText(file);
      const data = JSON.parse(fileContent);
      
      // Get existing projects to ensure unique name
      const existingProjects = await this.getAllProjects();
      
      // Determine the format and import accordingly
      if (Array.isArray(data)) {
        // Import from nodes array format
        return await supabaseProjectStorage.importFromNodesFormat(
          data,
          file.name.replace(/\.json$/, '') || 'Imported Project',
          existingProjects
        );
      } else if (Array.isArray(data.nodes)) {
        console.log('Importing project with scenarios:', data.scenarios);
        // Check if connections also exist in the data
        // If nodes and connections/scenarios exist, use the extended import format
        return await supabaseProjectStorage.importFromProjectComponents(
          data.nodes,
          data.connections || [], // Pass connections or an empty array
          data.scenarios || [], // Pass scenarios or an empty array
          data.projectName || data.name || 'Imported Project',
          existingProjects
        );
      } else if (data.networkState) {
        // Import from standard format
        return await supabaseProjectStorage.importFromStandardFormat(
          data,
          existingProjects
        );
      } else if (data.nodes && typeof data.nodes === 'object') {
        // Handle the_path_network.json format which might have nodes as an object
        const nodesArray = Object.values(data.nodes);
        
        // Map to proper Node structure with required fields
        const mappedNodes = nodesArray.map((unknownNode: unknown) => {
          // Cast to our imported node type with safe defaults
          const node = unknownNode as ImportedNodeData;
          
          const mappedNode: Node = {
            id: typeof node?.id === 'string' ? node.id : crypto.randomUUID(),
            name: typeof node?.name === 'string' ? node.name : 'Unnamed Node',
            keywords: Array.isArray(node?.keywords) ? node.keywords : [],
            layer: typeof node?.layer === 'number' ? node.layer : 0,
            x: typeof node?.x === 'number' ? node.x : 0,
            y: typeof node?.y === 'number' ? node.y : 0,
            activated: typeof node?.activated === 'boolean' ? node.activated : false,
            activationStrength: typeof node?.activationStrength === 'number' ? node.activationStrength : 0,
            description: typeof node?.description === 'string' ? node.description : '',
            createdAt: new Date()
          };
          
          return mappedNode;
        });
        
        return await supabaseProjectStorage.importFromNodesFormat(
          mappedNodes,
          data.name || 'Imported Path Network',
          existingProjects
        );
      } else {
        // Fallback for unknown format - create a minimal project
        console.warn('Unknown project format, creating minimal project', data);
        return await supabaseProjectStorage.importFromStandardFormat(
          {
            name: file.name.replace(/\.json$/, '') || 'Imported Project',
            description: 'Imported from unknown format',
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
                layerDistribution: {}
              }
            },
            settings: {
              autoSave: true,
              theme: 'light',
              visualizationMode: 'standard',
              defaultLayer: 0
            }
          },
          existingProjects
        );
      }
    } catch (error) {
      console.error('Error importing project:', error);
      
      // Check if this is an authentication error
      if (error instanceof Error && error.message.includes('not logged in')) {
        throw new Error('You must be logged in to import a project');
      }
      
      // For other errors, provide more detailed feedback
      if (error instanceof Error) {
        throw new Error(`Failed to import project: ${error.message}`);
      } else {
        throw new Error('Failed to import project due to an unknown error');
      }
    }
  }
  
  async duplicateProject(projectId: string): Promise<Project | null> {
    try {
      const projectToDuplicate = await this.getProject(projectId);
      if (!projectToDuplicate) {
        console.error('Project to duplicate not found:', projectId);
        return null;
      }

      const existingProjects = await this.getAllProjects();
      let newName = `Copy of ${projectToDuplicate.name}`;
      let nameExists = existingProjects.some(p => p.name === newName);
      let copyCount = 1;
      while (nameExists) {
        copyCount++;
        newName = `Copy (${copyCount}) of ${projectToDuplicate.name}`;
        nameExists = existingProjects.some(p => p.name === newName);
      }

      const { id: _, ...projectData } = projectToDuplicate; // eslint-disable-line @typescript-eslint/no-unused-vars

      const newProject: Omit<Project, 'id'> = {
        ...projectData,
        name: newName,
        createdAt: new Date(),
        lastModified: new Date(),
      };

      return await this.createProject(newProject);
    } catch (error) {
      console.error('Error duplicating project:', error);
      return null;
    }
  }

  async exportProject(projectId: string): Promise<void> {
    try {
      // Get the project to export
      const project = await this.getProject(projectId);
      if (!project) {
        throw new Error('Project not found');
      }
      
      // Create a JSON blob and trigger download
      const projectData = JSON.stringify(project, null, 2);
      const blob = new Blob([projectData], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      // Create a temporary link and trigger download
      const link = document.createElement('a');
      link.href = url;
      link.download = `${project.name.replace(/\s+/g, '_')}_export.json`;
      document.body.appendChild(link);
      link.click();
      
      // Clean up
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error exporting project:', error);
    }
  }
}

export const projectStorage = new ProjectStorageManager();
