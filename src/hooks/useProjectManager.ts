import { useState, useEffect, useCallback } from 'react';
import { Project, NetworkState } from '../types';
import { useUnifiedState } from './useUnifiedState';
import { projectStorage } from '../utils/projectStorage';

// This is now just a compatibility layer that delegates to the unified state
export const useProjectManager = () => {
  const unifiedState = useUnifiedState();
  const [connectionLatency, setConnectionLatency] = useState<number | null>(null);

  // Simulate connection latency for UI feedback
  useEffect(() => {
    if (unifiedState.syncStatus === 'synced') {
      setConnectionLatency(Math.floor(Math.random() * 30) + 30); // 30-60ms
    } else if (unifiedState.syncStatus === 'syncing') {
      setConnectionLatency(Math.floor(Math.random() * 50) + 80); // 80-130ms
    } else {
      setConnectionLatency(null);
    }
  }, [unifiedState.syncStatus]);

  // Compatibility methods that delegate to unified state
  const updateCurrentProject = useCallback((updates: Partial<Project>) => {
    if (!unifiedState.currentProject) return;
    
    // The logic is now handled by useUnifiedState, this is a compatibility wrapper
    // const updatedProject = {
    //   ...unifiedState.currentProject,
    //   ...updates,
    //   lastModified: new Date()
    // };
    
    // Update the network state through unified state
    if (updates.networkState) {
      unifiedState.updateNetworkState(updates.networkState, 'project-manager');
    }

  }, [unifiedState]);

  const updateProject = useCallback(async (projectId: string, updates: Partial<Project>) => {
    console.log('🔄 SUPABASE API: Starting project update operation', {
      projectId,
      hasSettings: !!updates.settings,
      hasNetworkState: !!updates.networkState,
      timestamp: new Date().toISOString()
    });
    
    try {
      await projectStorage.updateProject(projectId, updates);
      console.log('✅ SUPABASE API: Project update successful', {
        projectId,
        timestamp: new Date().toISOString()
      });
      // Note: We're not doing forceSync here to avoid disrupting typing
      // The UI will update when the user navigates or refreshes
      return true;
    } catch (error) {
      console.error('❌ SUPABASE API: Project update failed', {
        projectId,
        errorMessage: error instanceof Error ? error.message : String(error),
        timestamp: new Date().toISOString()
      });
      return false;
    }
  }, []);

  const updateNetworkState = useCallback((networkState: NetworkState) => {
    unifiedState.updateNetworkState(networkState, 'project-manager');
  }, [unifiedState]);

  const duplicateProject = useCallback((projectId: string) => {
    const project = unifiedState.projects.find(p => p.id === projectId);
    if (!project) return null;
    
    const duplicatedProject = projectStorage.duplicateProject(projectId);
    
    // Force a refresh of the projects list
    setTimeout(() => {
      unifiedState.forceSync();
    }, 100);
    
    return duplicatedProject;
  }, [unifiedState]);

  const exportProject = useCallback((projectId: string) => {
    const project = unifiedState.projects.find(p => p.id === projectId);
    if (!project) return;
    
    projectStorage.exportProject(projectId);
  }, [unifiedState.projects]);

  const importProject = useCallback(async (file: File) => {
    console.log('useProjectManager: importProject called');
    try {
      const importedProject = await projectStorage.importProject(file);
      
      if (importedProject) {
        // Force a refresh of the projects list
        setTimeout(() => {
          unifiedState.forceSync();
        }, 100);
        
        return importedProject;
      }
      
      return null;
    } catch (error) {
      console.error('Import error:', error);
      return null;
    }
  }, [unifiedState]);

  return {
    projects: unifiedState.projects,
    currentProject: unifiedState.currentProject,
    loading: unifiedState.loading,
    syncStatus: unifiedState.syncStatus,
    lastSyncTime: unifiedState.lastSyncTime,
    connectionLatency,
    createProject: unifiedState.createProject,
    switchProject: unifiedState.switchProject,
    updateCurrentProject,
    updateProject,
    updateNetworkState,
    deleteProject: unifiedState.deleteProject,
    duplicateProject,
    exportProject,
    importProject,
    forceSync: unifiedState.forceSync
  };
};