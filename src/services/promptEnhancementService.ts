import { supabase } from '../utils/supabase';
import { v4 as uuidv4 } from 'uuid';

// Types
export interface PromptEnhancement {
  id: string;
  name: string;
  content: string;
  categoryId?: string;
  nodeIds: string[];
  createdAt: Date;
  updatedAt: Date;
  userId: string;
  projectId: string;
  isActive: boolean;
  tags: string[];
}

// Input type for saving enhancements
export interface PromptEnhancementInput {
  id?: string;
  name: string;
  content: string;
  categoryId?: string;
  nodeIds?: string[];
  isActive?: boolean;
  tags?: string[];
}

export interface PromptEnhancementCategory {
  id: string;
  name: string;
  description?: string;
  createdAt: Date;
  updatedAt: Date;
  userId: string;
}

/**
 * Service for managing prompt enhancements using Supabase
 */
class PromptEnhancementService {
  private static instance: PromptEnhancementService;
  private enhancements: Map<string, PromptEnhancement> = new Map();
  private categories: Map<string, PromptEnhancementCategory> = new Map();
  private subscribers: ((enhancements: PromptEnhancement[]) => void)[] = [];
  private currentProjectId: string | null = null;
  private currentUserId: string | null = null;

  private constructor() {
    // Private constructor for singleton
  }

  public static getInstance(): PromptEnhancementService {
    if (!PromptEnhancementService.instance) {
      PromptEnhancementService.instance = new PromptEnhancementService();
    }
    return PromptEnhancementService.instance;
  }

  /**
   * Set the current project and user context
   */
  public setContext(projectId: string, userId: string): void {
    this.currentProjectId = projectId;
    this.currentUserId = userId;
    this.loadEnhancements();
  }

  /**
   * Load prompt enhancements from Supabase
   */
  public async loadEnhancements(): Promise<void> {
    if (!this.currentProjectId || !this.currentUserId) {
      console.error('❌ Cannot load prompt enhancements: Missing project ID or user ID');
      return;
    }

    try {
      // Check if the prompt_enhancement_categories table exists
      try {
        // Load categories first
        const { data: categoryData, error: categoryError } = await supabase
          .from('prompt_enhancement_categories')
          .select('*')
          .eq('user_id', this.currentUserId);

        if (categoryError) {
          // Check if the error is because the table doesn't exist
          if (categoryError.message?.includes('does not exist') || categoryError.code === '42P01') {
            console.warn('⚠️ prompt_enhancement_categories table does not exist yet');
          } else {
            console.error('❌ Error loading prompt enhancement categories:', categoryError);
          }
        } else if (categoryData) {
          this.categories.clear();
          categoryData.forEach(category => {
            this.categories.set(category.id, {
              id: category.id,
              name: category.name,
              description: category.description,
              createdAt: new Date(category.created_at),
              updatedAt: new Date(category.updated_at),
              userId: category.user_id
            });
          });
        }
      } catch (error) {
        console.warn('⚠️ Could not load categories, table may not exist yet:', error);
      }

      // Check if the prompt_enhancements table exists
      try {
        // Then load enhancements
        const { data, error } = await supabase
          .from('prompt_enhancements')
          .select('*')
          .eq('project_id', this.currentProjectId)
          .eq('user_id', this.currentUserId);

        if (error) {
          // Check if the error is because the table doesn't exist
          if (error.message?.includes('does not exist') || error.code === '42P01') {
            console.warn('⚠️ prompt_enhancements table does not exist yet');
            return;
          } else {
            console.error('❌ Error loading prompt enhancements:', error);
            return;
          }
        }

        if (!data) {
          console.log('ℹ️ No prompt enhancements found');
          return;
        }

        this.enhancements.clear();
        data.forEach(item => {
          const enhancement: PromptEnhancement = {
            id: item.id,
            name: item.name,
            content: item.content,
            categoryId: item.category_id,
            nodeIds: item.node_ids || [],
            createdAt: new Date(item.created_at),
            updatedAt: new Date(item.updated_at),
            userId: item.user_id,
            projectId: item.project_id,
            isActive: item.is_active,
            tags: item.tags || []
          };
          this.enhancements.set(item.id, enhancement);
        });

        this.notifySubscribers();
      } catch (error) {
        console.warn('⚠️ Could not load enhancements, table may not exist yet:', error);
      }
    } catch (error) {
      console.error('❌ Error in loadEnhancements:', error);
    }
  }

  /**
   * Save a prompt enhancement to Supabase
   */
  public async saveEnhancement(enhancement: PromptEnhancementInput): Promise<string> {
    if (!this.currentProjectId || !this.currentUserId) {
      throw new Error('Cannot save prompt enhancement: Missing project ID or user ID');
    }

    try {
      const id = enhancement.id || uuidv4();
      const now = new Date();

      try {
        const { error } = await supabase
          .from('prompt_enhancements')
          .upsert({
            id,
            name: enhancement.name,
            content: enhancement.content,
            category_id: enhancement.categoryId,
            node_ids: enhancement.nodeIds || [],
            user_id: this.currentUserId,
            project_id: this.currentProjectId,
            is_active: enhancement.isActive !== undefined ? enhancement.isActive : true,
            tags: enhancement.tags || [],
            created_at: enhancement.id ? undefined : now.toISOString(),
            updated_at: now.toISOString()
          });

        if (error) {
          // Check if the error is because the table doesn't exist
          if (error.message?.includes('does not exist') || error.code === '42P01') {
            console.warn('⚠️ prompt_enhancements table does not exist yet. The enhancement will be stored locally but not in the database.');
          } else {
            console.error('❌ Error saving prompt enhancement:', error);
            // Don't throw here, we'll still update the local cache
          }
        }
      } catch (dbError) {
        console.warn('⚠️ Could not save to database, table may not exist yet:', dbError);
        // Continue to update local cache
      }

      // Update local cache regardless of database success
      const savedEnhancement: PromptEnhancement = {
        id,
        name: enhancement.name,
        content: enhancement.content,
        categoryId: enhancement.categoryId,
        nodeIds: enhancement.nodeIds || [],
        userId: this.currentUserId,
        projectId: this.currentProjectId,
        isActive: enhancement.isActive !== undefined ? enhancement.isActive : true,
        tags: enhancement.tags || [],
        createdAt: enhancement.id ? (this.enhancements.get(id)?.createdAt || now) : now,
        updatedAt: now
      };

      this.enhancements.set(id, savedEnhancement);
      this.notifySubscribers();

      return id;
    } catch (error) {
      console.error('❌ Error in saveEnhancement:', error);
      throw error;
    }
  }

  /**
   * Delete a prompt enhancement
   */
  public async deleteEnhancement(enhancementId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('prompt_enhancements')
        .delete()
        .eq('id', enhancementId);

      if (error) {
        console.error('❌ Error deleting prompt enhancement:', error);
        throw error;
      }

      // Update local cache
      this.enhancements.delete(enhancementId);
      this.notifySubscribers();
    } catch (error) {
      console.error('❌ Error in deleteEnhancement:', error);
      throw error;
    }
  }

  /**
   * Get all prompt enhancements
   */
  public getAllEnhancements(): PromptEnhancement[] {
    return Array.from(this.enhancements.values());
  }

  /**
   * Get a specific prompt enhancement by ID
   */
  public getEnhancement(enhancementId: string): PromptEnhancement | undefined {
    return this.enhancements.get(enhancementId);
  }

  /**
   * Get prompt enhancements for specific nodes
   */
  public getEnhancementsForNode(nodeId: string): PromptEnhancement[] {
    return this.getAllEnhancements().filter(
      enhancement => enhancement.nodeIds.includes(nodeId)
    );
  }

  /**
   * Tag a prompt enhancement with nodes
   */
  public async tagEnhancementWithNodes(
    enhancementId: string, 
    nodeIds: string[]
  ): Promise<void> {
    const enhancement = this.enhancements.get(enhancementId);
    if (!enhancement) {
      throw new Error(`Enhancement with ID ${enhancementId} not found`);
    }

    // Create a set to ensure unique node IDs
    const uniqueNodeIds = Array.from(new Set([...enhancement.nodeIds, ...nodeIds]));
    
    // Update the enhancement
    await this.saveEnhancement({
      ...enhancement,
      nodeIds: uniqueNodeIds
    });
  }

  /**
   * Remove node tags from a prompt enhancement
   */
  public async removeNodeTagsFromEnhancement(
    enhancementId: string, 
    nodeIds: string[]
  ): Promise<void> {
    const enhancement = this.enhancements.get(enhancementId);
    if (!enhancement) {
      throw new Error(`Enhancement with ID ${enhancementId} not found`);
    }

    // Filter out the node IDs to remove
    const filteredNodeIds = enhancement.nodeIds.filter(
      id => !nodeIds.includes(id)
    );
    
    // Update the enhancement
    await this.saveEnhancement({
      ...enhancement,
      nodeIds: filteredNodeIds
    });
  }

  /**
   * Subscribe to changes in prompt enhancements
   */
  public subscribe(callback: (enhancements: PromptEnhancement[]) => void): () => void {
    this.subscribers.push(callback);
    // Immediately notify with current state
    callback(this.getAllEnhancements());
    
    // Return unsubscribe function
    return () => {
      this.subscribers = this.subscribers.filter(cb => cb !== callback);
    };
  }

  /**
   * Notify all subscribers of changes
   */
  private notifySubscribers(): void {
    const enhancements = this.getAllEnhancements();
    this.subscribers.forEach(callback => callback(enhancements));
  }
}

export const promptEnhancementService = PromptEnhancementService.getInstance();
