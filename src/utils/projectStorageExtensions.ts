import { projectStorage } from './projectStorage';

// Add missing methods to the ProjectStorageManager
// This extends the existing projectStorage with methods needed by the ProjectContext
export const extendedProjectStorage = {
  ...projectStorage,
  
  // Set the current project ID in localStorage
  setCurrentProjectId(projectId: string): void {
    projectStorage.setCurrentProject(projectId);
  },
  
  // Clear the current project ID from localStorage
  clearCurrentProjectId(): void {
    localStorage.removeItem('typing-bulb-current-project');
  }
};
