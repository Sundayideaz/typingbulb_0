import { useState, useEffect, useRef, useCallback } from 'react';
import { Project, NetworkState } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { projectStorage } from '../utils/projectStorage';
import layerService, { Layer } from '../services/layerService';

// Unified state manager that coordinates all components
class UnifiedStateManager {
  private static instance: UnifiedStateManager;
  private subscribers: Set<() => void> = new Set();
  private isInitialized = false;
  private initializationPromise: Promise<void> | null = null;
  private lastUserId: string | null = null;
  private notifyTimeout: NodeJS.Timeout | null = null;
  private syncTimeout: NodeJS.Timeout | null = null;
  
  private state: {
    projects: Project[];
    currentProject: Project | null;
    loading: boolean;
    syncStatus: 'synced' | 'syncing' | 'offline' | 'error';
    lastSyncTime: Date | null;
    pendingChanges: Map<string, Project>;
    lastUpdateSource: string;
    lastUpdateTimestamp: number;
  } = {
    projects: [],
    currentProject: null,
    loading: true,
    syncStatus: 'offline',
    lastSyncTime: null,
    pendingChanges: new Map(),
    lastUpdateSource: '',
    lastUpdateTimestamp: Date.now()
  };

  static getInstance(): UnifiedStateManager {
    if (!UnifiedStateManager.instance) {
      UnifiedStateManager.instance = new UnifiedStateManager();
    }
    return UnifiedStateManager.instance;
  }

  subscribe(callback: () => void) {
    this.subscribers.add(callback);
    return () => this.subscribers.delete(callback);
  }

  private notify() {
    // Debounce notifications to prevent excessive re-renders
    if (this.notifyTimeout) {
      clearTimeout(this.notifyTimeout);
    }
    this.notifyTimeout = setTimeout(() => {
      this.subscribers.forEach(callback => {
        try {
          callback();
        } catch (error) {
          console.error('Error in state subscriber:', error);
        }
      });
    }, 10);
  }

  getState() {
    return { ...this.state };
  }

  async initialize(userId?: string) {
    // Prevent multiple initializations
    if (this.isInitialized && this.lastUserId === userId) {
      return;
    }
    
    if (this.initializationPromise && this.lastUserId === userId) {
      return this.initializationPromise;
    }

    console.log('🚀 Initializing unified state manager for user:', userId || 'anonymous');
    
    this.initializationPromise = this.performInitialization(userId);
    return this.initializationPromise;
  }

  private async performInitialization(userId?: string) {
    this.state.loading = true;
    this.notify();

    try {
      // Load projects from Supabase storage
      try {
        this.state.syncStatus = 'syncing';
        this.notify();
        
        const cloudProjects = await projectStorage.getAllProjects();
        console.log('☁️ Loaded projects from Supabase:', cloudProjects.length);
        
        this.state.projects = cloudProjects;
        this.state.syncStatus = 'synced';
        this.state.lastSyncTime = new Date();
        
        // If we have projects, try to set the current project
        if (cloudProjects.length > 0) {
          // Try to get the current project ID from local storage
          const currentProjectId = await projectStorage.getCurrentProjectId();
          
          if (currentProjectId) {
            // Find the current project in the list
            const currentProject = cloudProjects.find(p => p.id === currentProjectId);
            if (currentProject) {
              this.state.currentProject = currentProject;
              
              // Initialize layerService with the current project's layers
              if (currentProject.settings?.layers) {
                console.log('📊 Initializing layerService with project layers:', currentProject.settings.layers.length);
                layerService.initialize(currentProject.settings.layers);
              } else {
                console.warn('⚠️ No layers found in current project settings, initializing with empty array');
                layerService.initialize([]);
              }
            } else {
              // Current project not found, use the first one
              this.state.currentProject = cloudProjects[0];
              await projectStorage.setCurrentProject(cloudProjects[0].id);
              
              // Initialize layerService with the first project's layers
              if (cloudProjects[0].settings?.layers) {
                console.log('📊 Initializing layerService with first project layers:', cloudProjects[0].settings.layers.length);
                layerService.initialize(cloudProjects[0].settings.layers);
              } else {
                console.warn('⚠️ No layers found in first project settings, initializing with empty array');
                layerService.initialize([]);
              }
            }
          } else {
            // No current project ID, use the first one
            this.state.currentProject = cloudProjects[0];
            await projectStorage.setCurrentProject(cloudProjects[0].id);
            
            // Initialize layerService with the first project's layers
            if (cloudProjects[0].settings?.layers) {
              console.log('📊 Initializing layerService with first project layers:', cloudProjects[0].settings.layers.length);
              layerService.initialize(cloudProjects[0].settings.layers);
            } else {
              console.warn('⚠️ No layers found in first project settings, initializing with empty array');
              layerService.initialize([]);
            }
          }
        }
        
        console.log('🔄 Loaded projects from Supabase, total:', cloudProjects.length);
      } catch (error) {
        console.error('❌ Failed to load projects from Supabase:', error);
        this.state.syncStatus = 'error';
      }

      this.state.loading = false;
      this.isInitialized = true;
      this.lastUserId = userId || null;
      this.notify();
      
      console.log('✅ Unified state initialized:', {
        projectsCount: this.state.projects.length,
        currentProject: this.state.currentProject?.name,
        syncStatus: this.state.syncStatus
      });
      
      // Log all project names for debugging
      console.log('📋 Available projects:', this.state.projects.map(p => p.name));
    } catch (error) {
      console.error('❌ Failed to initialize unified state:', error);
      this.state.loading = false;
      this.state.syncStatus = 'error';
      this.notify();
    } finally {
      this.initializationPromise = null;
    }
  }

  async updateNetworkState(networkState: NetworkState, source: string = 'unknown') {
    if (!this.state.currentProject) {
      console.warn('No current project for network state update');
      return;
    }

    console.log(`🔄 Updating network state from ${source}`);
    this.state.lastUpdateSource = source;
    this.state.lastUpdateTimestamp = Date.now();
    
    const updatedProject = {
      ...this.state.currentProject,
      networkState,
      lastModified: new Date()
    };

    // Update in memory
    this.state.projects = this.state.projects.map(p => 
      p.id === this.state.currentProject!.id ? updatedProject : p
    );
    
    this.state.currentProject = updatedProject;

    // Save to Supabase
    try {
      await projectStorage.updateProject(updatedProject.id, updatedProject);
    } catch (error) {
      console.error('Failed to update project in storage:', error);
      this.state.syncStatus = 'error';
    }
    
    // Mark for sync if we have a user
    this.state.pendingChanges.set(updatedProject.id, updatedProject);
    
    this.notify();
    
    // Sync to database if available (debounced)
    this.debouncedSync();
  }

  private debouncedSync() {
    if (this.syncTimeout) {
      clearTimeout(this.syncTimeout);
    }
    
    this.syncTimeout = setTimeout(() => {
      this.syncPendingChanges();
    }, 1000); // 1 second debounce
  }

  private async syncPendingChanges() {
    if (this.state.pendingChanges.size === 0 || this.state.syncStatus === 'offline') {
      return;
    }

    this.state.syncStatus = 'syncing';
    this.notify();

    try {
      // Process all pending changes
      const pendingProjects = Array.from(this.state.pendingChanges.values());
      for (const project of pendingProjects) {
        try {
          await projectStorage.updateProject(project.id, project);
          this.state.pendingChanges.delete(project.id);
        } catch (error) {
          console.error(`Failed to sync project ${project.id}:`, error);
        }
      }
      
      this.state.syncStatus = 'synced';
      this.state.lastSyncTime = new Date();
      this.notify();
    } catch (error) {
      console.error('Sync failed:', error);
      this.state.syncStatus = 'error';
      this.notify();
    }
  }

  async switchProject(projectId: string) {
    console.log('🔄 Switching to project:', projectId);
    
    const project = this.state.projects.find(p => p.id === projectId);
    if (!project) {
      console.error('Project not found:', projectId);
      return;
    }

    // Initialize layerService with the project's layers
    if (project.settings?.layers) {
      console.log('📊 Initializing layerService with project layers:', project.settings.layers.length);
      layerService.initialize(project.settings.layers);
    } else {
      console.warn('⚠️ No layers found in project settings, initializing with empty array');
      layerService.initialize([]);
    }

    this.state.currentProject = project;
    await projectStorage.setCurrentProject(projectId);
    this.notify();
  }

  async createProject(name: string, description: string = '') {
    console.log('🆕 Creating project:', name);
    
    try {
      // No default layers - everything should be database-driven
      // Empty layers array to ensure visualization is blank when no layers exist
      const emptyLayers: Layer[] = [];

      const newProject = await projectStorage.createProject({
        name,
        description,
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
            layerDistribution: {},
          },
        },
        settings: {
          theme: 'light',
          visualizationMode: 'standard',
          defaultLayer: 0,
          autoSave: true,
          layers: emptyLayers, // Use empty layers array - fully database-driven
        },
        createdAt: new Date(),
        lastModified: new Date(),
      });
      
      // Initialize layerService with empty layers array
      console.log('📊 Initializing layerService with empty layers array for new project');
      layerService.initialize(emptyLayers);
      
      this.state.projects.push(newProject);
      this.state.currentProject = newProject;
      await projectStorage.setCurrentProject(newProject.id);
      
      this.notify();
      return newProject;
    } catch (error) {
      console.error('Failed to create project:', error);
      throw error;
    }
  }

  async deleteProject(projectId: string) {
    console.log('🗑️ Deleting project:', projectId);
    
    try {
      await projectStorage.deleteProject(projectId);
      this.state.projects = this.state.projects.filter(p => p.id !== projectId);
      
      if (this.state.currentProject?.id === projectId) {
        this.state.currentProject = this.state.projects[0] || null;
        if (this.state.currentProject) {
          await projectStorage.setCurrentProject(this.state.currentProject.id);
        }
      }
      
      this.state.pendingChanges.delete(projectId);
      this.notify();
    } catch (error) {
      console.error('Failed to delete project:', error);
      throw error;
    }
  }

  // Get the source of the last update
  getLastUpdateSource(): string {
    return this.state.lastUpdateSource;
  }

  // Get the timestamp of the last update
  getLastUpdateTimestamp(): number {
    return this.state.lastUpdateTimestamp;
  }

  // Force a sync to the database
  async forceSync(): Promise<boolean> {
    console.log('🔄 Force syncing state...');
    
    try {
      // Reload projects from Supabase
      const cloudProjects = await projectStorage.getAllProjects();
      this.state.projects = cloudProjects;
      
      // Update current project if needed
      const currentProjectId = await projectStorage.getCurrentProjectId();
      if (currentProjectId) {
        this.state.currentProject = cloudProjects.find(p => p.id === currentProjectId) || 
                                  (cloudProjects.length > 0 ? cloudProjects[0] : null);
      }
      
      this.notify();
      console.log('✅ Reloaded projects from Supabase:', cloudProjects.length);
      
      // Clear pending changes since we've just refreshed from the server
      this.state.pendingChanges.clear();
      this.state.syncStatus = 'synced';
      this.state.lastSyncTime = new Date();
      this.notify();
      return true;
    } catch (error) {
      console.error('Force sync failed:', error);
      this.state.syncStatus = 'error';
      this.notify();
      return false;
    }
  }

  // Cleanup method
  cleanup() {
    if (this.notifyTimeout) {
      clearTimeout(this.notifyTimeout);
    }
    if (this.syncTimeout) {
      clearTimeout(this.syncTimeout);
    }
  }
}

export const useUnifiedState = () => {
  const { user } = useAuth();
  const [, forceUpdate] = useState({});
  const managerRef = useRef<UnifiedStateManager>();
  const lastUserIdRef = useRef<string | undefined>();
  
  if (!managerRef.current) {
    managerRef.current = UnifiedStateManager.getInstance();
  }

  const manager = managerRef.current;

  // Subscribe to state changes
  useEffect(() => {
    const unsubscribe = manager.subscribe(() => {
      forceUpdate({});
    });
    return () => {
      unsubscribe();
    };
  }, [manager]);

  // Initialize only when user changes
  useEffect(() => {
    const currentUserId = user?.id;
    if (currentUserId !== lastUserIdRef.current) {
      lastUserIdRef.current = currentUserId;
      void manager.initialize(currentUserId);
    }
  }, [user?.id, manager]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      manager.cleanup();
    };
  }, [manager]);

  const state = manager.getState();

  const updateNetworkState = useCallback(async (networkState: NetworkState, source?: string) => {
    await manager.updateNetworkState(networkState, source);
  }, [manager]);

  const switchProject = useCallback(async (projectId: string) => {
    await manager.switchProject(projectId);
  }, [manager]);

  const createProject = useCallback(async (name: string, description?: string) => {
    return await manager.createProject(name, description);
  }, [manager]);

  const deleteProject = useCallback(async (projectId: string) => {
    await manager.deleteProject(projectId);
  }, [manager]);

  const getLastUpdateSource = useCallback(() => {
    return manager.getLastUpdateSource();
  }, [manager]);

  const getLastUpdateTimestamp = useCallback(() => {
    return manager.getLastUpdateTimestamp();
  }, [manager]);

  const forceSync = useCallback(async () => {
    return await manager.forceSync();
  }, [manager]);

  return {
    ...state,
    updateNetworkState,
    switchProject,
    createProject,
    deleteProject,
    getLastUpdateSource,
    getLastUpdateTimestamp,
    forceSync
  };
};
