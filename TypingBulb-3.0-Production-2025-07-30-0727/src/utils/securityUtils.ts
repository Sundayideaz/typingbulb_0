import { Project } from '../types';

/**
 * Security utilities for enforcing privacy and access control
 */
export class SecurityUtils {
  /**
   * Extracts the user ID from a project using various property name patterns
   * @param project The project to extract the user ID from
   * @returns The user ID as a string, or null if not found
   */
  static extractUserId(project: any): string | null {
    if (!project) return null;
    
    // Try different property names that might contain the user ID
    if (typeof project.user_id === 'string') return project.user_id;
    if (typeof project.userId === 'string') return project.userId;
    if (typeof project.ownerId === 'string') return project.ownerId;
    if (typeof project.owner_id === 'string') return project.owner_id;
    
    return null;
  }

  /**
   * Enforces project privacy by filtering out projects not belonging to the current user
   * @param projects Array of projects to filter
   * @param currentUserId The current authenticated user's ID
   * @returns Array of projects belonging to the current user
   */
  static enforceProjectPrivacy<T extends Project | Record<string, any>>(
    projects: T[],
    currentUserId: string
  ): T[] {
    if (!Array.isArray(projects)) {
      console.error('🚨 Privacy enforcement failed: projects is not an array', projects);
      return [];
    }

    if (!currentUserId) {
      console.error('🚨 Privacy enforcement failed: no current user ID provided');
      return [];
    }

    const filteredProjects = projects.filter(project => {
      const projectUserId = this.extractUserId(project);
      
      if (!projectUserId) {
        console.warn('⚠️ Project missing user ID during privacy check:', project);
        return false;
      }
      
      const isOwnedByCurrentUser = projectUserId === currentUserId;
      
      if (!isOwnedByCurrentUser) {
        console.error('🚨 PRIVACY VIOLATION: Found project belonging to another user!', {
          projectId: project.id,
          projectUserId,
          currentUserId
        });
      }
      
      return isOwnedByCurrentUser;
    });

    console.log(`✅ Privacy enforcement: Filtered ${projects.length - filteredProjects.length} projects not belonging to current user`);
    return filteredProjects;
  }
}
