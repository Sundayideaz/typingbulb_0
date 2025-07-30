import { supabase } from '../utils/supabase';
import { Node, Connection } from '../types';

/**
 * Enhanced Node Service for TypingBulb 6.0
 * Handles node operations with normalized database schema
 */
export class EnhancedNodeService {

  /**
   * Get all nodes for a project with their associations
   */
  async getNodes(projectId: string): Promise<Node[]> {
    try {
      const { data, error } = await supabase
        .from('nodes')
        .select(`
          id,
          name,
          description,
          x,
          y,
          activated,
          activation_strength,
          last_activated,
          created_at,
          updated_at,
          layer:layers(id, name, position, color),
          keywords:node_keywords(
            keyword:keywords(id, text, description, usage_count)
          ),
          categories:node_categories(
            category:keyword_categories(id, name, color, description)
          )
        `)
        .eq('project_id', projectId)
        .order('created_at');

      if (error) {
        console.error('❌ Error getting nodes:', error);
        throw error;
      }

      return (data || []).map(item => ({
        id: item.id,
        name: item.name,
        description: item.description,
        x: item.x,
        y: item.y,
        activated: item.activated,
        activationStrength: item.activation_strength,
        lastActivated: item.last_activated ? new Date(item.last_activated) : undefined,
        createdAt: new Date(item.created_at),
        layer: Array.isArray(item.layer) ? item.layer[0]?.name || 'Unknown' : item.layer?.name || 'Unknown',
        keywords: item.keywords?.map((k: any) => k.keyword.text) || [],
        selectedCategories: item.categories?.map((c: any) => c.category.id) || [],
        keywordCategories: this.buildKeywordCategories(item.keywords, item.categories)
      }));
      
    } catch (error) {
      console.error('❌ Failed to get nodes:', error);
      return [];
    }
  }

  /**
   * Get nodes by layer
   */
  async getNodesByLayer(projectId: string, layerId: string): Promise<Node[]> {
    try {
      const { data, error } = await supabase
        .from('nodes')
        .select(`
          id,
          name,
          description,
          x,
          y,
          activated,
          activation_strength,
          last_activated,
          layer:layers(id, name, position, color),
          keywords:node_keywords(
            keyword:keywords(id, text, description)
          ),
          categories:node_categories(
            category:keyword_categories(id, name, color)
          )
        `)
        .eq('project_id', projectId)
        .eq('layer_id', layerId)
        .order('name');

      if (error) {
        console.error('❌ Error getting nodes by layer:', error);
        throw error;
      }

      return (data || []).map(item => this.mapNodeFromDB(item));
      
    } catch (error) {
      console.error('❌ Failed to get nodes by layer:', error);
      return [];
    }
  }

  /**
   * Create a new node
   */
  async createNode(
    projectId: string,
    layerId: string,
    name: string,
    x: number = 0,
    y: number = 0,
    description?: string
  ): Promise<Node | null> {
    try {
      const { data, error } = await supabase
        .from('nodes')
        .insert({
          project_id: projectId,
          layer_id: layerId,
          name: name.trim(),
          description: description?.trim() || null,
          x,
          y
        })
        .select(`
          id,
          name,
          description,
          x,
          y,
          activated,
          activation_strength,
          created_at,
          layer:layers(name, position, color)
        `)
        .single();

      if (error) {
        console.error('❌ Error creating node:', error);
        throw error;
      }

      return this.mapNodeFromDB(data);
      
    } catch (error) {
      console.error('❌ Failed to create node:', error);
      return null;
    }
  }

  /**
   * Update a node
   */
  async updateNode(
    nodeId: string,
    updates: {
      name?: string;
      description?: string;
      x?: number;
      y?: number;
      layerId?: string;
    }
  ): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('nodes')
        .update({
          ...(updates.name && { name: updates.name.trim() }),
          ...(updates.description !== undefined && { description: updates.description?.trim() || null }),
          ...(updates.x !== undefined && { x: updates.x }),
          ...(updates.y !== undefined && { y: updates.y }),
          ...(updates.layerId && { layer_id: updates.layerId })
        })
        .eq('id', nodeId);

      if (error) {
        console.error('❌ Error updating node:', error);
        throw error;
      }

      return true;
      
    } catch (error) {
      console.error('❌ Failed to update node:', error);
      return false;
    }
  }

  /**
   * Delete a node
   */
  async deleteNode(nodeId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('nodes')
        .delete()
        .eq('id', nodeId);

      if (error) {
        console.error('❌ Error deleting node:', error);
        throw error;
      }

      return true;
      
    } catch (error) {
      console.error('❌ Failed to delete node:', error);
      return false;
    }
  }

  /**
   * Associate keywords with a node
   */
  async associateKeywords(nodeId: string, keywordIds: string[]): Promise<boolean> {
    try {
      // Remove existing associations
      await supabase
        .from('node_keywords')
        .delete()
        .eq('node_id', nodeId);

      // Add new associations
      if (keywordIds.length > 0) {
        const associations = keywordIds.map(keywordId => ({
          node_id: nodeId,
          keyword_id: keywordId
        }));

        const { error } = await supabase
          .from('node_keywords')
          .insert(associations);

        if (error) {
          console.error('❌ Error associating keywords:', error);
          throw error;
        }
      }

      return true;
      
    } catch (error) {
      console.error('❌ Failed to associate keywords:', error);
      return false;
    }
  }

  /**
   * Associate categories with a node
   */
  async associateCategories(nodeId: string, categoryIds: string[]): Promise<boolean> {
    try {
      // Remove existing associations
      await supabase
        .from('node_categories')
        .delete()
        .eq('node_id', nodeId);

      // Add new associations
      if (categoryIds.length > 0) {
        const associations = categoryIds.map(categoryId => ({
          node_id: nodeId,
          category_id: categoryId
        }));

        const { error } = await supabase
          .from('node_categories')
          .insert(associations);

        if (error) {
          console.error('❌ Error associating categories:', error);
          throw error;
        }
      }

      return true;
      
    } catch (error) {
      console.error('❌ Failed to associate categories:', error);
      return false;
    }
  }

  /**
   * Activate nodes by keyword using database function
   */
  async activateNodesByKeyword(
    projectId: string,
    keyword: string,
    activationMode: 'single' | 'multiple' = 'multiple',
    userId?: string
  ): Promise<{
    activatedNodeIds: string[];
    totalNodesActivated: number;
    totalConnectionsActivated: number;
    processingTime: number;
  }> {
    try {
      console.log('🎯 Activating nodes by keyword:', { projectId, keyword, activationMode });

      const { data, error } = await supabase.rpc('activate_nodes_by_keyword', {
        p_project_id: projectId,
        p_keyword: keyword,
        p_activation_mode: activationMode,
        p_user_id: userId || null
      });

      if (error) {
        console.error('❌ Error activating nodes:', error);
        throw error;
      }

      const result = data[0];
      console.log('✅ Nodes activated:', result);

      return {
        activatedNodeIds: result.activated_node_ids || [],
        totalNodesActivated: result.total_nodes_activated || 0,
        totalConnectionsActivated: result.total_connections_activated || 0,
        processingTime: result.processing_time_ms || 0
      };
      
    } catch (error) {
      console.error('❌ Failed to activate nodes:', error);
      return {
        activatedNodeIds: [],
        totalNodesActivated: 0,
        totalConnectionsActivated: 0,
        processingTime: 0
      };
    }
  }

  /**
   * Reset all node activations
   */
  async resetActivations(projectId: string): Promise<boolean> {
    try {
      const { error: nodesError } = await supabase
        .from('nodes')
        .update({ 
          activated: false, 
          activation_strength: 0 
        })
        .eq('project_id', projectId);

      if (nodesError) {
        console.error('❌ Error resetting node activations:', nodesError);
        throw nodesError;
      }

      const { error: connectionsError } = await supabase
        .from('connections')
        .update({ activated: false })
        .eq('project_id', projectId);

      if (connectionsError) {
        console.error('❌ Error resetting connection activations:', connectionsError);
        throw connectionsError;
      }

      return true;
      
    } catch (error) {
      console.error('❌ Failed to reset activations:', error);
      return false;
    }
  }

  /**
   * Get connections for a project
   */
  async getConnections(projectId: string): Promise<Connection[]> {
    try {
      const { data, error } = await supabase
        .from('connections')
        .select(`
          id,
          from_node_id,
          to_node_id,
          weight,
          activated,
          activates_on_categories,
          created_at,
          updated_at,
          from_node:nodes!connections_from_node_id_fkey(id, name),
          to_node:nodes!connections_to_node_id_fkey(id, name)
        `)
        .eq('project_id', projectId)
        .order('created_at');

      if (error) {
        console.error('❌ Error getting connections:', error);
        throw error;
      }

      return (data || []).map(item => ({
        id: item.id,
        fromNodeId: item.from_node_id,
        toNodeId: item.to_node_id,
        weight: item.weight,
        activated: item.activated,
        createdAt: new Date(item.created_at),
        activatesOnCategories: item.activates_on_categories || []
      }));
      
    } catch (error) {
      console.error('❌ Failed to get connections:', error);
      return [];
    }
  }

  /**
   * Create a connection between nodes
   */
  async createConnection(
    projectId: string,
    fromNodeId: string,
    toNodeId: string,
    weight: number = 0.5,
    activatesOnCategories: string[] = []
  ): Promise<Connection | null> {
    try {
      const { data, error } = await supabase
        .from('connections')
        .insert({
          project_id: projectId,
          from_node_id: fromNodeId,
          to_node_id: toNodeId,
          weight,
          activates_on_categories: activatesOnCategories
        })
        .select()
        .single();

      if (error) {
        console.error('❌ Error creating connection:', error);
        throw error;
      }

      return {
        id: data.id,
        fromNodeId: data.from_node_id,
        toNodeId: data.to_node_id,
        weight: data.weight,
        activated: data.activated,
        createdAt: new Date(data.created_at),
        activatesOnCategories: data.activates_on_categories || []
      };
      
    } catch (error) {
      console.error('❌ Failed to create connection:', error);
      return null;
    }
  }

  /**
   * Update a connection
   */
  async updateConnection(
    connectionId: string,
    updates: {
      weight?: number;
      activatesOnCategories?: string[];
    }
  ): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('connections')
        .update({
          ...(updates.weight !== undefined && { weight: updates.weight }),
          ...(updates.activatesOnCategories && { activates_on_categories: updates.activatesOnCategories })
        })
        .eq('id', connectionId);

      if (error) {
        console.error('❌ Error updating connection:', error);
        throw error;
      }

      return true;
      
    } catch (error) {
      console.error('❌ Failed to update connection:', error);
      return false;
    }
  }

  /**
   * Delete a connection
   */
  async deleteConnection(connectionId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('connections')
        .delete()
        .eq('id', connectionId);

      if (error) {
        console.error('❌ Error deleting connection:', error);
        throw error;
      }

      return true;
      
    } catch (error) {
      console.error('❌ Failed to delete connection:', error);
      return false;
    }
  }

  /**
   * Get activation history for analytics
   */
  async getActivationHistory(
    projectId: string,
    limit: number = 100,
    offset: number = 0
  ): Promise<any[]> {
    try {
      const { data, error } = await supabase
        .from('activation_history')
        .select(`
          id,
          keyword,
          activated_nodes,
          activation_mode,
          processing_time_ms,
          nodes_activated,
          connections_activated,
          created_at,
          scenario:scenarios(name)
        `)
        .eq('project_id', projectId)
        .order('created_at', { ascending: false })
        .range(offset, offset + limit - 1);

      if (error) {
        console.error('❌ Error getting activation history:', error);
        throw error;
      }

      return data || [];
      
    } catch (error) {
      console.error('❌ Failed to get activation history:', error);
      return [];
    }
  }

  /**
   * Get node analytics
   */
  async getNodeAnalytics(projectId: string): Promise<any[]> {
    try {
      const { data, error } = await supabase
        .from('node_analytics')
        .select('*')
        .eq('project_name', projectId) // Adjust based on view structure
        .order('activation_strength', { ascending: false })
        .limit(50);

      if (error) {
        console.error('❌ Error getting node analytics:', error);
        throw error;
      }

      return data || [];
      
    } catch (error) {
      console.error('❌ Failed to get node analytics:', error);
      return [];
    }
  }

  /**
   * Helper method to map database node to application Node type
   */
  private mapNodeFromDB(item: any): Node {
    return {
      id: item.id,
      name: item.name,
      description: item.description,
      x: item.x,
      y: item.y,
      activated: item.activated,
      activationStrength: item.activation_strength,
      lastActivated: item.last_activated ? new Date(item.last_activated) : undefined,
      createdAt: new Date(item.created_at),
      layer: item.layer?.name || 'Unknown',
      keywords: item.keywords?.map((k: any) => k.keyword?.text || k.text) || [],
      selectedCategories: item.categories?.map((c: any) => c.category?.id || c.id) || [],
      keywordCategories: this.buildKeywordCategories(item.keywords, item.categories)
    };
  }

  /**
   * Helper method to build keyword categories structure
   */
  private buildKeywordCategories(keywords: any[], categories: any[]): { [categoryId: string]: string[] } {
    const result: { [categoryId: string]: string[] } = {};
    
    // Group keywords by category
    if (keywords) {
      keywords.forEach(k => {
        const keyword = k.keyword || k;
        const categoryId = keyword.category_id || keyword.categoryId;
        if (categoryId) {
          if (!result[categoryId]) {
            result[categoryId] = [];
          }
          result[categoryId].push(keyword.text);
        }
      });
    }
    
    // Ensure all selected categories are represented
    if (categories) {
      categories.forEach(c => {
        const category = c.category || c;
        const categoryId = category.id;
        if (!result[categoryId]) {
          result[categoryId] = [];
        }
      });
    }
    
    return result;
  }
}

export const enhancedNodeService = new EnhancedNodeService();
