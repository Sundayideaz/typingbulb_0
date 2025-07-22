import { supabase } from '../utils/supabase';
import { Project, Layer } from '../types';

/**
 * Enhanced Project Service for TypingBulb 6.0
 * Handles projects with normalized schema and advanced analytics
 */
export class EnhancedProjectService {

  /**
   * Get all projects for a user with analytics
   */
  async getAllProjects(userId: string): Promise<Project[]> {
    try {
      console.log('🔍 Fetching projects with analytics for user:', userId);
      
      const { data, error } = await supabase
        .from('project_analytics')
        .select('*')
        .eq('user_id', userId)
        .order('updated_at', { ascending: false });

      if (error) {
        console.error('❌ Error fetching projects:', error);
        throw error;
      }

      return (data || []).map(item => ({
        id: item.id,
        name: item.name,
        description: '', // Will be fetched separately if needed
        createdAt: new Date(item.created_at),
        lastModified: new Date(item.updated_at),
        networkState: {
          nodes: [],
          connections: [],
          scenarios: [],
          activationHistory: [],
          metrics: {
            totalActivations: item.total_activations || 0,
            averageActivationTime: item.avg_keyword_usage || 0,
            mostActiveNodes: [],
            connectionUtilization: 0,
            layerDistribution: {}
          }
        },
        settings: {
          theme: 'light',
          visualizationMode: 'standard',
          defaultLayer: 0,
          autoSave: true,
          layers: [],
          keywordCategories: [],
          keywords: []
        }
      }));
      
    } catch (error) {
      console.error('❌ Failed to fetch projects:', error);
      return [];
    }
  }

  /**
   * Get a specific project with full details
   */
  async getProject(projectId: string, userId: string): Promise<Project | null> {
    try {
      console.log('🔍 Fetching project details:', projectId);
      
      // Get basic project info
      const { data: projectData, error: projectError } = await supabase
        .from('projects_v2')
        .select('*')
        .eq('id', projectId)
        .eq('user_id', userId)
        .single();

      if (projectError || !projectData) {
        console.error('❌ Error fetching project:', projectError);
        return null;
      }

      // Get layers
      const { data: layersData } = await supabase
        .from('layers')
        .select('*')
        .eq('project_id', projectId)
        .order('position');

      // Get categories
      const { data: categoriesData } = await supabase
        .from('keyword_categories')
        .select('*')
        .eq('project_id', projectId)
        .order('name');

      // Get keywords
      const { data: keywordsData } = await supabase
        .from('keywords')
        .select('*')
        .eq('project_id', projectId)
        .order('text');

      const layers: Layer[] = (layersData || []).map(layer => ({
        id: layer.id,
        name: layer.name,
        position: layer.position,
        color: layer.color,
        description: layer.description,
        createdAt: new Date(layer.created_at),
        updatedAt: new Date(layer.updated_at)
      }));

      const categories = (categoriesData || []).map(cat => ({
        id: cat.id,
        name: cat.name,
        description: cat.description,
        color: cat.color,
        parentId: cat.parent_id
      }));

      const keywords = (keywordsData || []).map(kw => ({
        id: kw.id,
        text: kw.text,
        description: kw.description,
        categoryId: kw.category_id,
        usageCount: kw.usage_count
      }));

      return {
        id: projectData.id,
        name: projectData.name,
        description: projectData.description || '',
        createdAt: new Date(projectData.created_at),
        lastModified: new Date(projectData.updated_at),
        networkState: {
          nodes: [], // Will be loaded separately by node service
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
          theme: 'light',
          visualizationMode: 'standard',
          defaultLayer: 0,
          autoSave: true,
          layers,
          keywordCategories: categories,
          keywords
        }
      };
      
    } catch (error) {
      console.error('❌ Failed to get project:', error);
      return null;
    }
  }

  /**
   * Create a new project with normalized schema
   */
  async createProject(
    userId: string,
    name: string,
    description: string = ''
  ): Promise<Project | null> {
    try {
      console.log('🆕 Creating new project:', name);
      
      // Create project
      const { data: projectData, error: projectError } = await supabase
        .from('projects_v2')
        .insert({
          user_id: userId,
          name: name.trim(),
          description: description.trim()
        })
        .select()
        .single();

      if (projectError || !projectData) {
        console.error('❌ Error creating project:', projectError);
        return null;
      }

      // Create default layers
      const defaultLayers = [
        { name: 'Input', position: 0, color: '#3B82F6' },
        { name: 'Hidden', position: 1, color: '#10B981' },
        { name: 'Output', position: 2, color: '#F59E0B' }
      ];

      const { data: layersData, error: layersError } = await supabase
        .from('layers')
        .insert(
          defaultLayers.map(layer => ({
            project_id: projectData.id,
            name: layer.name,
            position: layer.position,
            color: layer.color
          }))
        )
        .select();

      if (layersError) {
        console.error('❌ Error creating default layers:', layersError);
      }

      const layers: Layer[] = (layersData || []).map(layer => ({
        id: layer.id,
        name: layer.name,
        position: layer.position,
        color: layer.color,
        description: layer.description,
        createdAt: new Date(layer.created_at),
        updatedAt: new Date(layer.updated_at)
      }));

      return {
        id: projectData.id,
        name: projectData.name,
        description: projectData.description,
        createdAt: new Date(projectData.created_at),
        lastModified: new Date(projectData.updated_at),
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
          theme: 'light',
          visualizationMode: 'standard',
          defaultLayer: 0,
          autoSave: true,
          layers,
          keywordCategories: [],
          keywords: []
        }
      };
      
    } catch (error) {
      console.error('❌ Failed to create project:', error);
      return null;
    }
  }

  /**
   * Update a project
   */
  async updateProject(
    projectId: string,
    updates: {
      name?: string;
      description?: string;
    }
  ): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('projects_v2')
        .update({
          ...(updates.name && { name: updates.name.trim() }),
          ...(updates.description !== undefined && { description: updates.description.trim() })
        })
        .eq('id', projectId);

      if (error) {
        console.error('❌ Error updating project:', error);
        throw error;
      }

      return true;
      
    } catch (error) {
      console.error('❌ Failed to update project:', error);
      return false;
    }
  }

  /**
   * Delete a project and all associated data
   */
  async deleteProject(projectId: string): Promise<boolean> {
    try {
      // Due to CASCADE constraints, deleting the project will remove all associated data
      const { error } = await supabase
        .from('projects_v2')
        .delete()
        .eq('id', projectId);

      if (error) {
        console.error('❌ Error deleting project:', error);
        throw error;
      }

      return true;
      
    } catch (error) {
      console.error('❌ Failed to delete project:', error);
      return false;
    }
  }

  /**
   * Get comprehensive project analytics
   */
  async getProjectAnalytics(
    projectId: string,
    daysBack: number = 30
  ): Promise<{
    totalNodes: number;
    totalKeywords: number;
    totalCategories: number;
    totalConnections: number;
    totalActivations: number;
    avgActivationTime: number;
    mostUsedKeywords: Array<{ keyword: string; count: number }>;
    activationTrend: Array<{ date: string; count: number }>;
    layerDistribution: Array<{ layer: string; count: number }>;
    categoryDistribution: Array<{ category: string; keywordCount: number; usageCount: number }>;
  }> {
    try {
      console.log('📊 Getting project analytics:', { projectId, daysBack });
      
      const { data, error } = await supabase.rpc('get_project_analytics', {
        p_project_id: projectId,
        p_days_back: daysBack
      });

      if (error) {
        console.error('❌ Error getting project analytics:', error);
        throw error;
      }

      const result = data[0];
      
      return {
        totalNodes: result.total_nodes || 0,
        totalKeywords: result.total_keywords || 0,
        totalCategories: result.total_categories || 0,
        totalConnections: result.total_connections || 0,
        totalActivations: result.total_activations || 0,
        avgActivationTime: parseFloat(result.avg_activation_time) || 0,
        mostUsedKeywords: result.most_used_keywords || [],
        activationTrend: result.activation_trend || [],
        layerDistribution: result.layer_distribution || [],
        categoryDistribution: result.category_distribution || []
      };
      
    } catch (error) {
      console.error('❌ Failed to get project analytics:', error);
      return {
        totalNodes: 0,
        totalKeywords: 0,
        totalCategories: 0,
        totalConnections: 0,
        totalActivations: 0,
        avgActivationTime: 0,
        mostUsedKeywords: [],
        activationTrend: [],
        layerDistribution: [],
        categoryDistribution: []
      };
    }
  }

  /**
   * Get layers for a project
   */
  async getLayers(projectId: string): Promise<Layer[]> {
    try {
      const { data, error } = await supabase
        .from('layers')
        .select('*')
        .eq('project_id', projectId)
        .order('position');

      if (error) {
        console.error('❌ Error getting layers:', error);
        throw error;
      }

      return (data || []).map(layer => ({
        id: layer.id,
        name: layer.name,
        position: layer.position,
        color: layer.color,
        description: layer.description,
        createdAt: new Date(layer.created_at),
        updatedAt: new Date(layer.updated_at)
      }));
      
    } catch (error) {
      console.error('❌ Failed to get layers:', error);
      return [];
    }
  }

  /**
   * Create a new layer
   */
  async createLayer(
    projectId: string,
    name: string,
    position: number,
    color: string = '#3B82F6',
    description?: string
  ): Promise<Layer | null> {
    try {
      const { data, error } = await supabase
        .from('layers')
        .insert({
          project_id: projectId,
          name: name.trim(),
          position,
          color,
          description: description?.trim() || null
        })
        .select()
        .single();

      if (error) {
        console.error('❌ Error creating layer:', error);
        throw error;
      }

      return {
        id: data.id,
        name: data.name,
        position: data.position,
        color: data.color,
        description: data.description,
        createdAt: new Date(data.created_at),
        updatedAt: new Date(data.updated_at)
      };
      
    } catch (error) {
      console.error('❌ Failed to create layer:', error);
      return null;
    }
  }

  /**
   * Update a layer
   */
  async updateLayer(
    layerId: string,
    updates: {
      name?: string;
      position?: number;
      color?: string;
      description?: string;
    }
  ): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('layers')
        .update({
          ...(updates.name && { name: updates.name.trim() }),
          ...(updates.position !== undefined && { position: updates.position }),
          ...(updates.color && { color: updates.color }),
          ...(updates.description !== undefined && { description: updates.description?.trim() || null })
        })
        .eq('id', layerId);

      if (error) {
        console.error('❌ Error updating layer:', error);
        throw error;
      }

      return true;
      
    } catch (error) {
      console.error('❌ Failed to update layer:', error);
      return false;
    }
  }

  /**
   * Delete a layer (will fail if nodes exist in the layer)
   */
  async deleteLayer(layerId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('layers')
        .delete()
        .eq('id', layerId);

      if (error) {
        console.error('❌ Error deleting layer:', error);
        throw error;
      }

      return true;
      
    } catch (error) {
      console.error('❌ Failed to delete layer:', error);
      return false;
    }
  }

  /**
   * Migrate legacy project to new schema
   */
  async migrateLegacyProject(legacyProjectId: string): Promise<{
    success: boolean;
    newProjectId?: string;
    nodesMigrated: number;
    keywordsMigrated: number;
    categoriesMigrated: number;
    errorMessage?: string;
  }> {
    try {
      console.log('🔄 Migrating legacy project:', legacyProjectId);
      
      const { data, error } = await supabase.rpc('migrate_legacy_project', {
        p_legacy_project_id: legacyProjectId
      });

      if (error) {
        console.error('❌ Error migrating project:', error);
        throw error;
      }

      const result = data[0];
      console.log('✅ Migration completed:', result);

      return {
        success: result.success,
        newProjectId: result.new_project_id,
        nodesMigrated: result.nodes_migrated,
        keywordsMigrated: result.keywords_migrated,
        categoriesMigrated: result.categories_migrated,
        errorMessage: result.error_message
      };
      
    } catch (error) {
      console.error('❌ Failed to migrate project:', error);
      return {
        success: false,
        nodesMigrated: 0,
        keywordsMigrated: 0,
        categoriesMigrated: 0,
        errorMessage: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Get project usage statistics
   */
  async getProjectUsageStats(projectId: string): Promise<{
    dailyActivations: Array<{ date: string; count: number }>;
    topKeywords: Array<{ keyword: string; count: number }>;
    nodeActivationRates: Array<{ nodeId: string; nodeName: string; activationRate: number }>;
    categoryUsage: Array<{ categoryId: string; categoryName: string; usageCount: number }>;
  }> {
    try {
      // Get daily activations for the last 30 days
      const { data: activationData } = await supabase
        .from('activation_history')
        .select('created_at, keyword')
        .eq('project_id', projectId)
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
        .order('created_at');

      // Process daily activations
      const dailyMap = new Map<string, number>();
      (activationData || []).forEach(record => {
        const date = new Date(record.created_at).toISOString().split('T')[0];
        dailyMap.set(date, (dailyMap.get(date) || 0) + 1);
      });

      const dailyActivations = Array.from(dailyMap.entries())
        .map(([date, count]) => ({ date, count }))
        .sort((a, b) => a.date.localeCompare(b.date));

      // Get top keywords
      const keywordMap = new Map<string, number>();
      (activationData || []).forEach(record => {
        keywordMap.set(record.keyword, (keywordMap.get(record.keyword) || 0) + 1);
      });

      const topKeywords = Array.from(keywordMap.entries())
        .map(([keyword, count]) => ({ keyword, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      // Get category usage from keywords table
      const { data: categoryData } = await supabase
        .from('keywords')
        .select(`
          usage_count,
          category:keyword_categories(id, name)
        `)
        .eq('project_id', projectId);

      const categoryUsageMap = new Map<string, { name: string; count: number }>();
      (categoryData || []).forEach(record => {
        if (record.category) {
          const existing = categoryUsageMap.get(record.category.id) || { name: record.category.name, count: 0 };
          existing.count += record.usage_count;
          categoryUsageMap.set(record.category.id, existing);
        }
      });

      const categoryUsage = Array.from(categoryUsageMap.entries())
        .map(([categoryId, { name, count }]) => ({
          categoryId,
          categoryName: name,
          usageCount: count
        }))
        .sort((a, b) => b.usageCount - a.usageCount);

      return {
        dailyActivations,
        topKeywords,
        nodeActivationRates: [], // Would need more complex query
        categoryUsage
      };
      
    } catch (error) {
      console.error('❌ Failed to get project usage stats:', error);
      return {
        dailyActivations: [],
        topKeywords: [],
        nodeActivationRates: [],
        categoryUsage: []
      };
    }
  }

  /**
   * Clean up old activation history
   */
  async cleanupOldData(daysToKeep: number = 90): Promise<number> {
    try {
      const { data, error } = await supabase.rpc('cleanup_old_activation_history', {
        p_days_to_keep: daysToKeep
      });

      if (error) {
        console.error('❌ Error cleaning up old data:', error);
        throw error;
      }

      return data || 0;
      
    } catch (error) {
      console.error('❌ Failed to cleanup old data:', error);
      return 0;
    }
  }
}

export const enhancedProjectService = new EnhancedProjectService();
