import { supabase } from './supabase';
import { Project, NetworkState } from '../types';
import type { Node } from '../types';
import layerService from '../services/layerService';

// Supabase table name
const PROJECTS_TABLE = 'projects';

export interface SupabaseProject {
  id: string;
  name: string;
  description: string | null;
  nodes: string; // Stored as JSON string
  settings?: string; // Stored as JSON string
  user_id: string;
  created_at: string;
  updated_at: string;
}

class SupabaseProjectStorage {
  private currentUser: string | null = null;
  
  setCurrentUser(userId: string | null): void {
    console.log('Setting current user for Supabase project storage:', userId);
    this.currentUser = userId;
  }
  
  async getAllProjects(): Promise<Project[]> {
    if (!this.currentUser) {
      console.warn('No user ID set, returning empty projects list');
      return [];
    }
    
    try {
      const { data, error } = await supabase
        .from(PROJECTS_TABLE)
        .select('*')
        .eq('user_id', this.currentUser);
        
      if (error) {
        console.error('Error fetching projects:', error);
        return [];
      }
      
      // Convert Supabase projects to Project
      return (data || []).map(item => this.mapToProject(item));
    } catch (error) {
      console.error('Error getting projects:', error);
      return [];
    }
  }
  
  async getProject(projectId: string): Promise<Project | null> {
    try {
      const { data, error } = await supabase
        .from(PROJECTS_TABLE)
        .select('*')
        .eq('id', projectId)
        .single();
        
      if (error || !data) {
        console.error(`Error fetching project ${projectId}:`, error);
        return null;
      }
      
      return this.mapToProject(data);
    } catch (error) {
      console.error(`Error getting project ${projectId}:`, error);
      return null;
    }
  }
  
  async createProject(project: Omit<Project, 'id'>): Promise<Project> {
    try {
      // Allow demo mode for testing - use a demo user ID if not logged in
      const userId = this.currentUser || 'demo-user-for-testing';
      
      // Log the authentication state for debugging
      console.log('Creating project with auth state:', { userId, isLoggedIn: !!this.currentUser });
    
      const now = new Date();

      console.log('Creating project with networkState:', project.networkState);
      
      // Prepare the project data for Supabase - let Supabase generate the ID
      const supabaseProject = {
        name: project.name,
        description: project.description || '',
        nodes: JSON.stringify(project.networkState),
        settings: project.settings ? JSON.stringify(project.settings) : null,
        user_id: userId,
        created_at: now.toISOString(),
        updated_at: now.toISOString()
      };
      
      console.log('🚀 SUPABASE_CREATE: Inserting project into database:', { name: project.name, userId });
      
      const { data, error } = await supabase
        .from(PROJECTS_TABLE)
        .insert(supabaseProject)
        .select()
        .single();
        
      if (error) {
        console.error('❌ SUPABASE_CREATE_ERROR:', JSON.stringify(error, null, 2));
        throw new Error(`Failed to create project: ${error.message}`);
      }
      
      console.log('✅ SUPABASE_CREATE_SUCCESS: Project created with ID:', data.id);
      return this.mapToProject(data);
    } catch (error) {
      console.error('Error creating project:', error);
      throw error;
    }
  }
  
  async updateProject(projectId: string, updates: Partial<Project>): Promise<Project> {
    try {
      console.log('🔄 SUPABASE_UPDATE: Attempting to update project:', projectId);
      
      // First check if the project exists
      const { data: existingProject, error: checkError } = await supabase
        .from(PROJECTS_TABLE)
        .select('id')
        .eq('id', projectId)
        .single();
        
      if (checkError || !existingProject) {
        console.error('❌ SUPABASE_UPDATE_ERROR: Project not found in database:', projectId);
        throw new Error(`Project with ID ${projectId} does not exist in the database. This usually means the project was created locally but failed to sync to Supabase.`);
      }
      
      // Prepare the update data for Supabase
      const updateData: Record<string, unknown> = {
        updated_at: new Date().toISOString()
      };
      
      if (updates.name !== undefined) updateData.name = updates.name;
      if (updates.description !== undefined) updateData.description = updates.description;
      if (updates.networkState !== undefined) updateData.nodes = JSON.stringify(updates.networkState);
      
      // Ensure settings are properly handled with all required fields
      if (updates.settings !== undefined) {
        const settings = {
          ...updates.settings,
          // Ensure keywordDebounceDelay is always included with proper fallback
          keywordDebounceDelay: updates.settings.keywordDebounceDelay !== undefined ? updates.settings.keywordDebounceDelay : 500,
          // Preserve keyword categories and keywords if they exist
          keywordCategories: updates.settings.keywordCategories || [],
          keywords: updates.settings.keywords || [],
          // Ensure layers are always included
          layers: updates.settings.layers || []
        };
        
        // Log layer information for debugging
        console.log('💾 SUPABASE_UPDATE: Saving layers count:', settings.layers?.length || 0);
        if (settings.layers?.length > 0) {
          console.log('💾 SUPABASE_UPDATE: First layer ID:', settings.layers[0]?.id || 'unknown');
        }
        
        // Convert settings object to JSON string before saving to Supabase
        // This fixes the "[object Object]" parsing error
        updateData.settings = JSON.stringify(settings);
        console.log('💾 SUPABASE_UPDATE: Settings stringified for storage:', typeof updateData.settings);
        
        console.log('💾 SUPABASE_UPDATE: Saving settings with keywordDebounceDelay:', settings.keywordDebounceDelay);
        console.log('💾 SUPABASE_UPDATE: Saving keyword categories count:', settings.keywordCategories?.length || 0);
        console.log('💾 SUPABASE_UPDATE: Saving keywords count:', settings.keywords?.length || 0);
      }
      
      const { data, error } = await supabase
        .from(PROJECTS_TABLE)
        .update(updateData)
        .eq('id', projectId)
        .select()
        .single();
        
      if (error) {
        console.error(`❌ SUPABASE_UPDATE_ERROR: Failed to update project ${projectId}:`, error);
        throw error;
      }
      
      console.log('✅ SUPABASE_UPDATE_SUCCESS: Project updated successfully:', projectId);
      return this.mapToProject(data);
    } catch (error) {
      console.error(`Error updating project ${projectId}:`, error);
      throw error;
    }
  }
  
  async deleteProject(projectId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from(PROJECTS_TABLE)
        .delete()
        .eq('id', projectId);
        
      if (error) {
        console.error(`Error deleting project ${projectId}:`, error);
        throw error;
      }
    } catch (error) {
      console.error(`Error deleting project ${projectId}:`, error);
      throw error;
    }
  }
  
  // Helper methods for data conversion
  private mapToProject(project: SupabaseProject): Project {
    try {
      let networkState: NetworkState;
      
      // Default empty network state
      const defaultNetworkState: NetworkState = {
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
      };

      if (project.nodes) {
        const parsedData = JSON.parse(project.nodes);
        console.log('Mapping project, parsed data from DB:', parsedData);

        // Backwards compatibility check for old format (array of nodes)
        if (Array.isArray(parsedData)) {
          networkState = { ...defaultNetworkState, nodes: parsedData };
        } else if (parsedData && typeof parsedData === 'object' && ('nodes' in parsedData || 'connections' in parsedData)) {
          // New format (full NetworkState object)
          networkState = { ...defaultNetworkState, ...parsedData };
        } else {
          // Fallback for unknown or empty format
          networkState = defaultNetworkState;
        }
      } else {
        // If project.nodes is null or undefined
        networkState = defaultNetworkState;
      }
      
      // Parse settings from database or use defaults
      let settings;
      if (project.settings) {
        try {
          // Check if settings is already an object (happens when Supabase returns JSONB as object)
          if (typeof project.settings === 'object') {
            console.log('🔍 PARSE_SETTINGS: Settings already an object, no parsing needed');
            settings = project.settings;
          } else {
            // Parse string to object
            console.log('🔍 PARSE_SETTINGS: Parsing settings string:', typeof project.settings);
            settings = JSON.parse(project.settings);
          }
        } catch (error) {
          console.error('Error parsing project settings:', error);
          settings = null;
        }
      }
      
      // Default settings with empty layers array
      const defaultSettings = {
        autoSave: true,
        theme: 'light',
        visualizationMode: 'standard',
        defaultLayer: 0,
        keywordDebounceDelay: 500,
        keywordCategories: [],
        keywords: [],
        layers: []
      };
      
      // Merge settings with defaults
      const finalSettings = settings ? {
        ...defaultSettings,
        ...settings,
        // Ensure required arrays are always present
        keywordCategories: settings.keywordCategories || [],
        keywords: settings.keywords || [],
        layers: settings.layers || []
      } : defaultSettings;
      
      // Initialize LayerService with project layers
      if (finalSettings.layers && finalSettings.layers.length > 0) {
        layerService.initialize(finalSettings.layers);
      } else {
        // If no layers exist, initialize with empty array
        layerService.initialize([]);
      }
      
      return {
        id: project.id,
        name: project.name,
        description: project.description || '',
        networkState,
        settings: finalSettings,
        createdAt: new Date(project.created_at),
        lastModified: new Date(project.updated_at)
      };
    } catch (error) {
      console.error('Error parsing project data:', error);
      
      // Parse settings from database or use defaults (same logic as success case)
      let settings;
      if (project.settings) {
        try {
          settings = JSON.parse(project.settings);
        } catch (settingsError) {
          console.error('Error parsing project settings in fallback:', settingsError);
          settings = null;
        }
      }
      
      const fallbackSettings = settings ? {
        ...settings,
        // Ensure keywordDebounceDelay is set for existing projects
        keywordDebounceDelay: settings.keywordDebounceDelay || 500,
        // Ensure keyword categories and keywords are properly loaded
        keywordCategories: settings.keywordCategories || [],
        keywords: settings.keywords || [],
        // Ensure layers are properly loaded
        layers: settings.layers || []
      } : {
        autoSave: true,
        theme: 'light',
        visualizationMode: 'standard',
        defaultLayer: '',
        keywordDebounceDelay: 500,
        keywordCategories: [], // Initialize empty keyword categories array
        keywords: [], // Initialize empty keywords array
        layers: [] // Start with empty layers, they'll be managed by LayerService
      };
      
      // Return with empty network state if parsing fails
      return {
        id: project.id,
        name: project.name,
        description: project.description || '',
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
        settings: fallbackSettings,
        createdAt: new Date(project.created_at),
        lastModified: new Date(project.updated_at)
      };
    }
  }
  
  async importFromStandardFormat(projectData: Record<string, unknown>, existingProjects: Project[]): Promise<Project> {
    // Allow demo mode for testing - use a demo user ID if not logged in
    const userId = this.currentUser || 'demo-user-for-testing';
    
    // Log the authentication state for debugging
    console.log('Current authentication state:', { userId, isLoggedIn: !!this.currentUser });
    
    // Extract the base name without any suffix
    const baseName = typeof projectData.name === 'string' ? projectData.name : 'Imported Project';
    
    // Find a unique name by adding a numeric suffix if needed
    let newName = baseName; // Use the original name first
    let counter = 1;
    while (existingProjects.some(p => p.name === newName)) {
      newName = `${baseName} (${counter})`;
      counter++;
    }
    
    // Create the new project with the unique name
    const project: Omit<Project, 'id'> = {
      name: newName,
      description: typeof projectData.description === 'string' ? projectData.description : `Imported project ${newName}`,
      networkState: (projectData.networkState as NetworkState) || {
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
      createdAt: new Date(),
      lastModified: new Date(),
      settings: {
        autoSave: true,
        theme: 'light',
        visualizationMode: 'standard',
        defaultLayer: 0,
        keywordDebounceDelay: 500,
        keywordCategories: [],
        keywords: [],
        layers: [] // Start with empty layers, they'll be managed by LayerService
      }
    };
    
    return this.createProject(project);
  }
  
  async importFromNodesFormat(nodes: Node[], name: string, existingProjects: Project[]): Promise<Project> {
    // Allow demo mode for testing - use a demo user ID if not logged in
    const userId = this.currentUser || 'demo-user-for-testing';
    
    // Log the authentication state for debugging
    console.log('Current authentication state:', { userId, isLoggedIn: !!this.currentUser });
    
    // Extract the base name without any suffix
    const baseName = name || 'Imported Project';
    
    // Find a unique name by adding a numeric suffix if needed
    let newName = baseName; // Use the original name first
    let counter = 1;
    while (existingProjects.some(p => p.name === newName)) {
      newName = `${baseName} (${counter})`;
      counter++;
    }
    
    // Create the new project with the unique name
    const project: Omit<Project, 'id'> = {
      name: newName,
      description: `Imported project ${newName} from nodes`,
      networkState: {
        nodes,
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
      createdAt: new Date(),
      lastModified: new Date(),
      settings: {
        autoSave: true,
        theme: 'light',
        visualizationMode: 'standard',
        defaultLayer: 0,
        keywordDebounceDelay: 500,
        keywordCategories: [],
        keywords: [],
        layers: [] // Start with empty layers, they'll be managed by LayerService
      }
    };
    
    return this.createProject(project);
  }
}

export const supabaseProjectStorage = new SupabaseProjectStorage();
