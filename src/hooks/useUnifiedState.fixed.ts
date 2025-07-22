import { useState, useEffect, useCallback } from 'react';
import { Project, NetworkState } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { projectStorage } from '../utils/projectStorage';
// Cloud-only approach doesn't need local storage
// Cloud-only approach doesn't need local storage
import { supabase } from '../utils/supabase';

// Unified state manager that coordinates all components
class UnifiedStateManager {
  private static instance: UnifiedStateManager;
  private subscribers: Set<() => void> = new Set();
  private isInitialized = false;
  private initializationPromise: Promise<void> | null = null;
  // private lastUserId: string | null = null; // Unused variable
  
  private state: {
    projects: Project[];
    currentProject: Project | null;
    loading: boolean;
    syncStatus: 'synced' | 'syncing' | 'offline' | 'error';
    lastSyncTime: Date | null;
    pendingChanges: Map<string, unknown>;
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
  
  private notifyTimeout: NodeJS.Timeout | null = null;
  private syncTimeout: NodeJS.Timeout | null = null;
  
  private constructor() {}
  
  static getInstance(): UnifiedStateManager {
    if (!UnifiedStateManager.instance) {
      UnifiedStateManager.instance = new UnifiedStateManager();
    }
    return UnifiedStateManager.instance;
  }
  
  subscribe(callback: () => void) {
    this.subscribers.add(callback);
    return () => {
      this.subscribers.delete(callback);
    };
  }
  
  notify() {
    if (this.notifyTimeout) {
      clearTimeout(this.notifyTimeout);
    }
    
    this.notifyTimeout = setTimeout(() => {
      this.subscribers.forEach(callback => callback());
      this.notifyTimeout = null;
    }, 0);
  }
  
  getState() {
    return {
      projects: [...this.state.projects],
      currentProject: this.state.currentProject ? { ...this.state.currentProject } : null,
      loading: this.state.loading,
      syncStatus: this.state.syncStatus,
      lastSyncTime: this.state.lastSyncTime,
      lastUpdateSource: this.state.lastUpdateSource,
      lastUpdateTimestamp: this.state.lastUpdateTimestamp
    };
  }
  
  async initialize(userId?: string) {
    if (this.isInitialized) {
      return;
    }
    
    if (this.initializationPromise) {
      return this.initializationPromise;
    }
    
    this.initializationPromise = this.performInitialization(userId);
    await this.initializationPromise;
    this.isInitialized = true;
    this.initializationPromise = null;
  }
  
  private async performInitialization(userId?: string) {
    this.state.loading = true;
    this.notify();
    
    try {
      // Always load projects from local storage first to ensure we have something to show
      const localProjects = projectStorage.getAllProjects();
      console.log('📂 Loaded projects from local storage:', localProjects.length);
      
      let projects = [...localProjects];
      
      if (userId) {
        // Test production database connection
        try {
          const dbStatus = await Promise.race([
            databaseStorage.getConnectionStatus(),
            new Promise<{ connected: boolean; error: string }>((_, reject) => 
              setTimeout(() => reject(new Error('Database check timeout')), 3000)
            )
          ]);
          
          if (dbStatus.connected) {
            this.state.syncStatus = 'syncing';
            this.notify();
            
            // Load projects from the database
            const cloudProjects = await databaseStorage.loadUserProjects(userId);
            console.log('☁️ Loaded projects from cloud database:', cloudProjects.length);
            
            // Merge local and cloud projects, preferring cloud versions for duplicates
            const mergedProjects = this.mergeProjects(localProjects, cloudProjects);
            projects = mergedProjects;
            
            // Save any local projects that don't exist in the cloud
            for (const project of localProjects) {
              const cloudProject = cloudProjects.find(p => p.id === project.id);
              if (!cloudProject) {
                try {
                  await databaseStorage.saveProject(project, userId);
                } catch (error) {
                  console.error('❌ Failed to sync project to cloud:', project.name, error);
                }
              }
            }
            
            this.state.syncStatus = 'synced';
            this.state.lastSyncTime = new Date();
          } else {
            console.warn('⚠️ Database connection failed:', dbStatus.error);
            this.state.syncStatus = 'offline';
          }
        } catch (error) {
          console.error('❌ Error checking database connection:', error);
          this.state.syncStatus = 'offline';
        }
      } else {
        console.log('⚠️ No user ID provided, working in offline mode');
        this.state.syncStatus = 'offline';
      }
      
      // Update state with projects
      this.state.projects = projects;
      
      // Set current project to the first one if available and none is selected
      if (projects.length > 0 && !this.state.currentProject) {
        this.state.currentProject = projects[0];
      }
      
      this.state.loading = false;
      this.state.lastUpdateSource = 'initialization';
      this.state.lastUpdateTimestamp = Date.now();
      
      console.log('✅ Unified state initialized:', {
        projectsCount: this.state.projects.length,
        currentProject: this.state.currentProject?.name,
        syncStatus: this.state.syncStatus
      });
      
      console.log('📋 Available projects:', this.state.projects.map(p => p.name));
      
    } catch (error) {
      console.error('❌ Error initializing unified state:', error);
      this.state.loading = false;
      this.state.syncStatus = 'error';
    }
    
    this.notify();
  }
  
  private mergeProjects(localProjects: Project[], cloudProjects: Project[]): Project[] {
    const mergedProjects: Project[] = [];
    const processedIds = new Set<string>();
    
    // Add all cloud projects first (they take precedence)
    for (const cloudProject of cloudProjects) {
      mergedProjects.push(cloudProject);
      processedIds.add(cloudProject.id);
    }
    
    // Add local projects that don't exist in the cloud
    for (const localProject of localProjects) {
      if (!processedIds.has(localProject.id)) {
        mergedProjects.push(localProject);
        processedIds.add(localProject.id);
      }
    }
    
    return mergedProjects;
  }
  
  updateNetworkState(networkState: NetworkState, source: string = 'unknown') {
    // Update state based on network state
    this.state.lastUpdateSource = source;
    this.state.lastUpdateTimestamp = Date.now();
    
    // If the current project was updated, mark it as having pending changes
    if (networkState && typeof networkState === 'object' && networkState.currentProject && this.state.currentProject?.id === networkState.currentProject.id) {
      this.state.currentProject = networkState.currentProject;
      this.state.pendingChanges.set(networkState.currentProject.id, networkState.currentProject);
      
      // Save to local storage immediately
      projectStorage.saveProject(networkState.currentProject);
      
      // Debounce save to database
      this.debouncedSync();
    }
  }
  
  debouncedSync() {
    if (this.syncTimeout) {
      clearTimeout(this.syncTimeout);
    }
    
    this.syncTimeout = setTimeout(() => {
      this.syncPendingChanges();
      this.syncTimeout = null;
    }, 2000); // 2 second debounce
  }
  
  async syncPendingChanges() {
    if (this.state.pendingChanges.size === 0 || this.state.syncStatus === 'offline') {
      return;
    }
    
    this.state.syncStatus = 'syncing';
    this.notify();
    
    try {
      // Get the current user ID using modern Supabase methods
      let userId = null;
      
      try {
        // Try the modern Supabase session API
        const { data: { session } } = await supabase.auth.getSession();
        userId = session?.user?.id;
        
        if (!userId) {
          // Try getting the user directly
          const { data: { user } } = await supabase.auth.getUser();
          userId = user?.id;
          
          if (!userId) {
            // Fallback to localStorage methods
            const localStorageKeys = Object.keys(localStorage);
            const supabaseAuthKey = localStorageKeys.find(key => 
              key.startsWith('sb-') && key.includes('-auth-token')
            );
            
            if (supabaseAuthKey) {
              try {
                const authData = JSON.parse(localStorage.getItem(supabaseAuthKey) || '{}');
                userId = authData?.user?.id;
              } catch (e) {
                console.error('Failed to parse user data from new localStorage format:', e);
              }
            }
            
            if (!userId) {
              // Try the old format as last resort
              const userJson = localStorage.getItem('supabase.auth.token');
              if (userJson) {
                try {
                  const userData = JSON.parse(userJson);
                  userId = userData?.currentSession?.user?.id;
                } catch (e) {
                  console.error('Failed to parse user data from old localStorage format:', e);
                }
              }
            }
          }
        }
        
        if (userId) {
          console.log('🔑 Got user ID for sync:', userId);
        }
      } catch (e) {
        console.error('Error getting user ID:', e);
      }
      
      if (!userId) {
        console.warn('No user ID found, cannot sync to cloud');
        this.state.syncStatus = 'offline';
        this.notify();
        return;
      }
      
      // Test connection
      const status = await databaseStorage.getConnectionStatus();
      if (!status.connected) {
        this.state.syncStatus = 'error';
        this.notify();
        return;
      }
      
      // Save all pending changes
      const pendingProjects = Array.from(this.state.pendingChanges.values()) as Project[];
      
      for (const project of pendingProjects) {
        try {
          await databaseStorage.saveProject(project, userId);
          this.state.pendingChanges.delete(project.id);
        } catch (error) {
          console.error('❌ Failed to save project to database:', error);
          this.state.syncStatus = 'error';
          this.notify();
          return;
        }
      }
      
      this.state.syncStatus = 'synced';
      this.state.lastSyncTime = new Date();
      this.notify();
      
    } catch (error) {
      console.error('❌ Error syncing pending changes:', error);
      this.state.syncStatus = 'error';
      this.notify();
    }
  }
  
  switchProject(projectId: string) {
    const project = this.state.projects.find((p: Project) => p.id === projectId);
    if (project) {
      this.state.currentProject = project;
      this.state.lastUpdateSource = 'projectSwitch';
      this.state.lastUpdateTimestamp = Date.now();
      this.notify();
    }
  }
  
  createProject(name: string, description: string = '') {
    const newProject: Project = {
      id: crypto.randomUUID(),
      name,
      description,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      content: {
        nodes: [],
        edges: [],
        version: '1.0.0'
      }
    };
    
    this.state.projects.push(newProject);
    this.state.currentProject = newProject;
    this.state.pendingChanges.set(newProject.id, newProject);
    
    // Save to local storage
    projectStorage.saveProject(newProject);
    
    // Sync to database
    this.debouncedSync();
    
    this.state.lastUpdateSource = 'projectCreation';
    this.state.lastUpdateTimestamp = Date.now();
    this.notify();
    
    return newProject;
  }
  
  deleteProject(projectId: string) {
    const index = this.state.projects.findIndex(p => p.id === projectId);
    if (index !== -1) {
      const deletedProject = this.state.projects[index];
      this.state.projects.splice(index, 1);
      
      // If the current project was deleted, switch to another one
      if (this.state.currentProject?.id === projectId) {
        this.state.currentProject = this.state.projects.length > 0 ? this.state.projects[0] : null;
      }
      
      // Remove from pending changes if present
      this.state.pendingChanges.delete(projectId);
      
      // Delete from local storage
      projectStorage.deleteProject(projectId);
      
      // Attempt to delete from database if we have a user ID
      this.getUserId().then(userId => {
        if (userId) {
          databaseStorage.deleteProject(projectId, userId).catch(error => {
            console.error('❌ Failed to delete project from database:', error);
          });
        }
      });
      
      this.state.lastUpdateSource = 'projectDeletion';
      this.state.lastUpdateTimestamp = Date.now();
      this.notify();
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
  
  // Helper method to get the user ID using multiple methods
  private async getUserId(): Promise<string | null> {
    try {
      // Try the modern Supabase session API
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user?.id) {
        return session.user.id;
      }
      
      // Try getting the user directly
      const { data: { user } } = await supabase.auth.getUser();
      if (user?.id) {
        return user.id;
      }
      
      // Try the newer localStorage format
      const localStorageKeys = Object.keys(localStorage);
      const supabaseAuthKey = localStorageKeys.find(key => 
        key.startsWith('sb-') && key.includes('-auth-token')
      );
      
      if (supabaseAuthKey) {
        try {
          const authData = JSON.parse(localStorage.getItem(supabaseAuthKey) || '{}');
          if (authData?.user?.id) {
            return authData.user.id;
          }
        } catch (e) {
          console.error('Failed to parse user data from new localStorage format:', e);
        }
      }
      
      // Try the old format as last resort
      const userJson = localStorage.getItem('supabase.auth.token');
      if (userJson) {
        try {
          const userData = JSON.parse(userJson);
          if (userData?.currentSession?.user?.id) {
            return userData.currentSession.user.id;
          }
        } catch (e) {
          console.error('Failed to parse user data from old localStorage format:', e);
        }
      }
      
      return null;
    } catch (e) {
      console.error('Error getting user ID:', e);
      return null;
    }
  }
  
  // Force a sync to the database
  async forceSync(): Promise<boolean> {
    // First, reload projects from local storage
    const localProjects = projectStorage.getAllProjects();
    this.state.projects = localProjects;
    
    this.notify();
    console.log('✅ Reloaded projects from local storage:', localProjects.length);
    
    // Then attempt database sync if not in offline mode
    if (this.state.syncStatus === 'offline') {
      return false;
    }

    this.state.syncStatus = 'syncing';
    this.notify();

    try {
      // Get the current user ID using our robust helper method
      const userId = await this.getUserId();
      
      if (!userId) {
        console.warn('No user ID found, cannot sync to cloud');
        this.state.syncStatus = 'offline';
        this.notify();
        return false;
      }
      
      // Test connection
      const status = await databaseStorage.getConnectionStatus();
      if (!status.connected) {
        this.state.syncStatus = 'error';
        this.notify();
        return false;
      }
      
      // Load projects from the database
      const cloudProjects = await databaseStorage.loadUserProjects(userId);
      console.log('☁️ Loaded projects from cloud database:', cloudProjects.length);
      
      // Merge local and cloud projects, preferring cloud versions for duplicates
      const mergedProjects = this.mergeProjects(localProjects, cloudProjects);
      this.state.projects = mergedProjects;
      
      // Save any local projects that don't exist in the cloud
      for (const project of localProjects) {
        const cloudProject = cloudProjects.find(p => p.id === project.id);
        if (!cloudProject) {
          try {
            await databaseStorage.saveProject(project, userId);
          } catch (error) {
            console.error('❌ Failed to sync project to cloud:', project.name, error);
          }
        }
      }
      
      this.state.syncStatus = 'synced';
      this.state.lastSyncTime = new Date();
      this.notify();
      
      return true;
    } catch (error) {
      console.error('❌ Error forcing sync:', error);
      this.state.syncStatus = 'error';
      this.notify();
      
      return false;
    }
  }
  
  // Cleanup method
  cleanup() {
    if (this.notifyTimeout) {
      clearTimeout(this.notifyTimeout);
      this.notifyTimeout = null;
    }
    
    if (this.syncTimeout) {
      clearTimeout(this.syncTimeout);
      this.syncTimeout = null;
    }
  }
}

// React hook for using the unified state
export function useUnifiedState() {
  const [state, setState] = useState(() => UnifiedStateManager.getInstance().getState());
  const { user } = useAuth();
  
  // Initialize the state manager when the component mounts
  useEffect(() => {
    const manager = UnifiedStateManager.getInstance();
    
    // Subscribe to state changes
    const unsubscribe = manager.subscribe(() => {
      setState(manager.getState());
    });
    
    // Initialize the state manager with the user ID
    manager.initialize(user?.id).catch(error => {
      console.error('❌ Error initializing state manager:', error);
    });
    
    // Clean up on unmount
    return () => {
      unsubscribe();
      manager.cleanup();
    };
  }, [user]);
  
  // Callbacks for interacting with the state
  const updateNetworkState = useCallback((networkState: NetworkState, source: string = 'unknown') => {
    UnifiedStateManager.getInstance().updateNetworkState(networkState, source);
  }, []);
  
  const switchProject = useCallback((projectId: string) => {
    UnifiedStateManager.getInstance().switchProject(projectId);
  }, []);
  
  const createProject = useCallback((name: string, description: string = '') => {
    return UnifiedStateManager.getInstance().createProject(name, description);
  }, []);
  
  const deleteProject = useCallback((projectId: string) => {
    UnifiedStateManager.getInstance().deleteProject(projectId);
  }, []);
  
  const forceSync = useCallback(() => {
    return UnifiedStateManager.getInstance().forceSync();
  }, []);
  
  return {
    ...state,
    updateNetworkState,
    switchProject,
    createProject,
    deleteProject,
    forceSync
  };
}
