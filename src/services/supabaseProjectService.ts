import { supabase } from '../utils/supabase';
import { Project, NetworkState, ProjectSettings, Layer } from '../types';
import { v4 as uuidv4 } from 'uuid';

/**
 * Service for managing projects using Supabase
 * This replaces the Firebase project storage functionality
 */
export class SupabaseProjectService {
  /**
   * Get all projects for a user
   */
  async getAllProjects(userId: string): Promise<Project[]> {
    try {
      console.log('🔍 Fetching all projects for user:', userId);
      
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .eq('user_id', userId)
        .order('last_modified', { ascending: false });
      
      if (error) {
        console.error('❌ Error fetching projects:', error);
        return [];
      }
      
      if (!data || data.length === 0) {
        console.log('ℹ️ No projects found for user');
        return [];
      }
      
      // Map Supabase data format to our Project type
      const projects: Project[] = data.map(item => {
        const defaultSettings = this.getDefaultSettings();
        const existingSettings = item.settings || {};
        
        // Ensure layers exist and are properly initialized
        const settings = {
          ...defaultSettings,
          ...existingSettings,
          layers: (existingSettings.layers && Array.isArray(existingSettings.layers) && existingSettings.layers.length > 0) 
            ? existingSettings.layers 
            : defaultSettings.layers
        };
        
        return {
          id: item.id,
          name: item.name,
          description: item.description || '',
          createdAt: new Date(item.created_at),
          lastModified: new Date(item.last_modified),
          networkState: item.network_state,
          settings: settings
        };
      });
      
      console.log(`✅ Fetched ${projects.length} projects`);
      return projects;
    } catch (error) {
      console.error('❌ Failed to fetch projects:', error);
      return [];
    }
  }
  
  /**
   * Get a specific project by ID
   */
  async getProject(projectId: string, userId: string): Promise<Project | null> {
    try {
      console.log(`🔍 Fetching project ${projectId} for user ${userId}`);
      
      const { data, error } = await supabase
        .from('projects')
        .select('*')
        .eq('id', projectId)
        .eq('user_id', userId)
        .single();
      
      if (error) {
        console.error(`❌ Error fetching project ${projectId}:`, error);
        return null;
      }
      
      if (!data) {
        console.log(`ℹ️ Project ${projectId} not found`);
        return null;
      }
      
      // Map Supabase data format to our Project type
      const defaultSettings = this.getDefaultSettings();
      const existingSettings = data.settings || {};
      
      // Ensure layers exist and are properly initialized
      const settings = {
        ...defaultSettings,
        ...existingSettings,
        layers: (existingSettings.layers && Array.isArray(existingSettings.layers) && existingSettings.layers.length > 0) 
          ? existingSettings.layers 
          : defaultSettings.layers
      };
      
      const project: Project = {
        id: data.id,
        name: data.name,
        description: data.description || '',
        createdAt: new Date(data.created_at),
        lastModified: new Date(data.last_modified),
        networkState: data.network_state,
        settings: settings
      };
      
      console.log(`✅ Fetched project: ${project.name}`);
      return project;
    } catch (error) {
      console.error(`❌ Failed to fetch project ${projectId}:`, error);
      return null;
    }
  }
  
  /**
   * Create a new project
   */
  async createProject(name: string, description: string, userId: string, layers?: Layer[]): Promise<Project | null> {
    try {
      console.log(`🔧 Creating new project "${name}" for user ${userId}`);
      
      const settings = this.getDefaultSettings();
      
      // Add layers to settings if provided
      if (layers && layers.length > 0) {
        settings.layers = layers;
      }
      
      const newProject: Project = {
        id: uuidv4(),
        name,
        description,
        createdAt: new Date(),
        lastModified: new Date(),
        networkState: this.getEmptyNetworkState(),
        settings: settings
      };
      
      const { error } = await supabase
        .from('projects')
        .insert({
          id: newProject.id,
          user_id: userId,
          name: newProject.name,
          description: newProject.description,
          network_state: newProject.networkState,
          settings: newProject.settings,
          created_at: newProject.createdAt.toISOString(),
          last_modified: newProject.lastModified.toISOString(),
          is_public: false
        });
      
      if (error) {
        console.error('❌ Error creating project:', error);
        return null;
      }
      
      console.log(`✅ Created new project: ${newProject.name} (${newProject.id})`);
      return newProject;
    } catch (error) {
      console.error('❌ Failed to create project:', error);
      return null;
    }
  }
  
  /**
   * Update an existing project
   */
  async updateProject(project: Project, userId: string): Promise<boolean> {
    try {
      console.log(`🔄 Updating project ${project.id} for user ${userId}`);
      
      // First check if the project exists in Supabase
      const { data: existingProject, error: fetchError } = await supabase
        .from('projects')
        .select('id, name')
        .eq('id', project.id)
        .eq('user_id', userId)
        .single();
      
      if (fetchError && fetchError.code !== 'PGRST116') { // PGRST116 is 'not found' error
        console.error(`❌ Error checking project existence ${project.id}:`, fetchError);
        return false;
      }
      
      if (!existingProject) {
        console.log(`⚠️ Project ${project.id} not found in Supabase, creating it instead`);
        // Project doesn't exist in Supabase, create it
        const { error: insertError } = await supabase
          .from('projects')
          .insert({
            id: project.id,
            user_id: userId,
            name: project.name,
            description: project.description,
            network_state: project.networkState,
            settings: project.settings,
            created_at: project.createdAt.toISOString(),
            last_modified: new Date().toISOString(),
            is_public: false
          });
        
        if (insertError) {
          console.error(`❌ Error creating missing project ${project.id}:`, insertError);
          return false;
        }
        
        console.log(`✅ Created missing project in Supabase: ${project.name} (${project.id})`);
        return true;
      }
      
      // Update the last modified timestamp
      project.lastModified = new Date();
      
      // Project exists, update it
      const { data, error } = await supabase
        .from('projects')
        .update({
          name: project.name,
          description: project.description,
          network_state: project.networkState,
          settings: project.settings,
          last_modified: project.lastModified.toISOString()
        })
        .eq('id', project.id)
        .eq('user_id', userId)
        .select();
      
      if (error) {
        console.error(`❌ Error updating project ${project.id}:`, error);
        return false;
      }
      
      if (!data || data.length === 0) {
        console.error(`❌ No rows updated for project ${project.id}`);
        return false;
      }
      
      console.log(`✅ Updated project in Supabase: ${project.name} (${project.id})`);
      console.log(`✅ Previous name: ${existingProject.name}, New name: ${project.name}`);
      return true;
    } catch (error) {
      console.error(`❌ Failed to update project ${project.id}:`, error);
      return false;
    }
  }
  
  /**
   * Delete a project
   */
  async deleteProject(projectId: string, userId: string): Promise<boolean> {
    try {
      console.log(`🗑️ Deleting project ${projectId} for user ${userId}`);
      
      const { error } = await supabase
        .from('projects')
        .delete()
        .eq('id', projectId)
        .eq('user_id', userId);
      
      if (error) {
        console.error(`❌ Error deleting project ${projectId}:`, error);
        return false;
      }
      
      console.log(`✅ Deleted project ${projectId}`);
      return true;
    } catch (error) {
      console.error(`❌ Failed to delete project ${projectId}:`, error);
      return false;
    }
  }
  
  /**
   * Duplicate a project
   */
  async duplicateProject(projectId: string, userId: string): Promise<Project | null> {
    try {
      console.log(`🔄 Duplicating project ${projectId} for user ${userId}`);
      
      // First, get the original project
      const originalProject = await this.getProject(projectId, userId);
      
      if (!originalProject) {
        console.error(`❌ Original project ${projectId} not found`);
        return null;
      }
      
      // Create a new project based on the original
      const duplicatedProject: Project = {
        id: uuidv4(),
        name: `${originalProject.name} (Copy)`,
        description: originalProject.description,
        createdAt: new Date(),
        lastModified: new Date(),
        networkState: JSON.parse(JSON.stringify(originalProject.networkState)), // Deep clone
        settings: JSON.parse(JSON.stringify(originalProject.settings)) // Deep clone
      };
      
      const { error } = await supabase
        .from('projects')
        .insert({
          id: duplicatedProject.id,
          user_id: userId,
          name: duplicatedProject.name,
          description: duplicatedProject.description,
          network_state: duplicatedProject.networkState,
          settings: duplicatedProject.settings,
          created_at: duplicatedProject.createdAt.toISOString(),
          last_modified: duplicatedProject.lastModified.toISOString(),
          is_public: false
        });
      
      if (error) {
        console.error('❌ Error duplicating project:', error);
        return null;
      }
      
      console.log(`✅ Duplicated project: ${duplicatedProject.name} (${duplicatedProject.id})`);
      return duplicatedProject;
    } catch (error) {
      console.error(`❌ Failed to duplicate project ${projectId}:`, error);
      return null;
    }
  }
  

  
  /**
   * Import a project from a file
   */
  async importProject(projectData: Record<string, unknown>, userId: string): Promise<Project | null> {
    try {
      console.log('📥 Importing project for user:', userId);
      
      // Generate a unique name to avoid duplicates
      const baseName = (projectData.name as string) || 'Imported Project';
      const newName = `${baseName} (Imported)`;
      
      // Create the new project
      const newProject: Project = {
        id: uuidv4(),
        name: newName,
        description: (projectData.description as string) || `Imported on ${new Date().toLocaleDateString()}`,
        createdAt: new Date(),
        lastModified: new Date(),
        networkState: (projectData.networkState as NetworkState) || this.getEmptyNetworkState(),
        settings: (projectData.settings as ProjectSettings) || this.getDefaultSettings()
      };
      
      const { error } = await supabase
        .from('projects')
        .insert({
          id: newProject.id,
          user_id: userId,
          name: newProject.name,
          description: newProject.description,
          network_state: newProject.networkState,
          settings: newProject.settings,
          created_at: newProject.createdAt.toISOString(),
          last_modified: newProject.lastModified.toISOString(),
          is_public: false
        });
      
      if (error) {
        console.error('❌ Error importing project:', error);
        return null;
      }
      
      console.log(`✅ Imported project: ${newProject.name}`);
      return newProject;
    } catch (error) {
      console.error('❌ Failed to import project:', error);
      return null;
    }
  }
  
  /**
   * Get empty network state for new projects
   */
  private getEmptyNetworkState(): NetworkState {
    return {
      nodes: [],
      connections: [],
      scenarios: [],
      activationHistory: [],
      metrics: {
        totalActivations: 0,
        averageActivationTime: 0,
        mostActiveNodes: [],
        connectionUtilization: 0,
        layerDistribution: { 0: 0, 1: 0, 2: 0, 3: 0 }
      }
    };
  }
  
  /**
   * Get default settings for new projects
   */
  private getDefaultSettings(): ProjectSettings {
    // Create default layers with unique IDs
    const defaultLayers = [
      {
        id: crypto.randomUUID(),
        name: 'Input Layer',
        position: 0,
        color: '#3B82F6', // Blue
        createdAt: new Date()
      },
      {
        id: crypto.randomUUID(),
        name: 'Hidden Layer 1',
        position: 1,
        color: '#8B5CF6', // Purple
        createdAt: new Date()
      },
      {
        id: crypto.randomUUID(),
        name: 'Hidden Layer 2',
        position: 2,
        color: '#EC4899', // Pink
        createdAt: new Date()
      },
      {
        id: crypto.randomUUID(),
        name: 'Output Layer',
        position: 3,
        color: '#10B981', // Green
        createdAt: new Date()
      }
    ];
    
    return {
      theme: 'light',
      visualizationMode: 'standard',
      defaultLayer: 0,
      autoSave: true,
      keywordDebounceDelay: 500, // Default debounce delay in milliseconds
      layers: defaultLayers,
      // Prevent automatic migration by providing empty arrays instead of undefined
      keywordCategories: [],
      keywords: []
    };
  }

  /**
   * Save the last selected project ID for a user
   * 
   * Note: This requires a 'user_preferences' table in the database with the following structure:
   * - user_id (UUID, primary key)
   * - last_selected_project_id (UUID)
   * - updated_at (timestamp)
   */
  async saveLastSelectedProjectId(projectId: string, userId: string): Promise<boolean> {
    try {
      console.log(`💾 Saving last selected project ${projectId} for user ${userId}`);
      
      // Save to session storage as a backup mechanism
      sessionStorage.setItem('last-selected-project-id', projectId);
      
      // Try to save to Supabase
      const { error } = await supabase
        .from('user_preferences')
        .upsert({
          user_id: userId,
          last_selected_project_id: projectId,
          updated_at: new Date().toISOString()
        }, { onConflict: 'user_id' });
      
      if (error) {
        // Log the error but don't fail the operation - we'll use session storage as fallback
        console.warn(`⚠️ Could not save project preference to cloud: ${error.message}`);
        console.log(`ℹ️ Project preference saved to session storage instead`);
        return true; // Return true since we have a fallback
      }
      
      console.log(`✅ Saved last selected project ${projectId} to cloud`);
      return true;
    } catch (error) {
      console.warn(`⚠️ Failed to save last selected project ${projectId}:`, error);
      console.log(`ℹ️ Using session storage fallback for project preference`);
      sessionStorage.setItem('last-selected-project-id', projectId);
      return true; // Return true since we have a fallback
    }
  }

  /**
   * Get the last selected project ID for a user
   * Uses both Supabase and session storage with Supabase as the primary source
   */
  async getLastSelectedProjectId(userId: string): Promise<string | null> {
    try {
      console.log(`🔍 Getting last selected project for user ${userId}`);
      
      // Try to get from Supabase first
      const { data, error } = await supabase
        .from('user_preferences')
        .select('last_selected_project_id')
        .eq('user_id', userId)
        .single();
      
      if (error) {
        console.log(`ℹ️ No last selected project found in cloud for user ${userId}`);
        
        // Try to get from session storage as fallback
        const sessionProjectId = sessionStorage.getItem('last-selected-project-id');
        if (sessionProjectId) {
          console.log(`💾 Found last selected project in session storage: ${sessionProjectId}`);
          return sessionProjectId;
        }
        
        return null;
      }
      
      if (!data || !data.last_selected_project_id) {
        console.log(`ℹ️ No last selected project found for user ${userId}`);
        return null;
      }
      
      console.log(`✅ Found last selected project ${data.last_selected_project_id}`);
      return data.last_selected_project_id;
    } catch (error) {
      console.error(`❌ Failed to get last selected project for user ${userId}:`, error);
      return null;
    }
  }
}

export const supabaseProjectService = new SupabaseProjectService();
