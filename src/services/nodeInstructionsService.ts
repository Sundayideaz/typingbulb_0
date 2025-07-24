import { supabase } from '../utils/supabase';

export interface NodeInstruction {
  id: string;
  node_name: string;
  instruction_text: string;
  keywords: string[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

/**
 * Service for managing node-specific AI prompt instructions from Supabase
 */
export class NodeInstructionsService {
  private static instance: NodeInstructionsService;
  private cache: Map<string, NodeInstruction> = new Map();
  private cacheExpiry: number = 0;
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  static getInstance(): NodeInstructionsService {
    if (!NodeInstructionsService.instance) {
      NodeInstructionsService.instance = new NodeInstructionsService();
    }
    return NodeInstructionsService.instance;
  }

  /**
   * Fetch all active node instructions from Supabase
   */
  async fetchNodeInstructions(): Promise<NodeInstruction[]> {
    try {
      const { data, error } = await supabase
        .from('node_instructions')
        .select('*')
        .eq('is_active', true)
        .order('node_name');

      if (error) {
        console.error('Error fetching node instructions:', error);
        return [];
      }

      // Update cache
      this.cache.clear();
      data?.forEach((instruction: NodeInstruction) => {
        this.cache.set(instruction.node_name.toLowerCase(), instruction);
      });
      this.cacheExpiry = Date.now() + this.CACHE_DURATION;

      return data || [];
    } catch (error) {
      console.error('Error in fetchNodeInstructions:', error);
      return [];
    }
  }

  /**
   * Get instruction for a specific node name (with caching)
   */
  async getNodeInstruction(nodeName: string): Promise<NodeInstruction | null> {
    const normalizedName = nodeName.toLowerCase().trim();
    
    // Check cache first
    if (Date.now() < this.cacheExpiry && this.cache.has(normalizedName)) {
      return this.cache.get(normalizedName) || null;
    }

    // Refresh cache if expired or empty
    if (Date.now() >= this.cacheExpiry || this.cache.size === 0) {
      await this.fetchNodeInstructions();
    }

    return this.cache.get(normalizedName) || null;
  }

  /**
   * Get instructions for multiple node names
   */
  async getInstructionsForNodes(nodeNames: string[]): Promise<string[]> {
    const instructions: string[] = [];
    
    for (const nodeName of nodeNames) {
      const instruction = await this.getNodeInstruction(nodeName);
      if (instruction) {
        instructions.push(instruction.instruction_text);
      }
    }
    
    return instructions;
  }

  /**
   * Get all keywords for multiple node names
   */
  async getKeywordsForNodes(nodeNames: string[]): Promise<string[]> {
    const allKeywords = new Set<string>();
    
    for (const nodeName of nodeNames) {
      const instruction = await this.getNodeInstruction(nodeName);
      if (instruction && instruction.keywords) {
        instruction.keywords.forEach(keyword => allKeywords.add(keyword));
      }
    }
    
    return Array.from(allKeywords);
  }

  /**
   * Create a new node instruction
   */
  async createNodeInstruction(
    nodeName: string,
    instructionText: string,
    keywords: string[]
  ): Promise<NodeInstruction | null> {
    try {
      const { data, error } = await supabase
        .from('node_instructions')
        .insert({
          node_name: nodeName.toLowerCase(),
          instruction_text: instructionText,
          keywords: keywords,
          is_active: true
        })
        .select()
        .single();

      if (error) {
        console.error('Error creating node instruction:', error);
        return null;
      }

      // Update cache
      if (data) {
        this.cache.set(data.node_name.toLowerCase(), data);
      }

      return data;
    } catch (error) {
      console.error('Error in createNodeInstruction:', error);
      return null;
    }
  }

  /**
   * Update an existing node instruction
   */
  async updateNodeInstruction(
    id: string,
    updates: Partial<Pick<NodeInstruction, 'instruction_text' | 'keywords' | 'is_active'>>
  ): Promise<NodeInstruction | null> {
    try {
      const { data, error } = await supabase
        .from('node_instructions')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        console.error('Error updating node instruction:', error);
        return null;
      }

      // Update cache
      if (data) {
        this.cache.set(data.node_name.toLowerCase(), data);
      }

      return data;
    } catch (error) {
      console.error('Error in updateNodeInstruction:', error);
      return null;
    }
  }

  /**
   * Delete a node instruction
   */
  async deleteNodeInstruction(id: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('node_instructions')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('Error deleting node instruction:', error);
        return false;
      }

      // Remove from cache
      const instruction = Array.from(this.cache.values()).find(inst => inst.id === id);
      if (instruction) {
        this.cache.delete(instruction.node_name.toLowerCase());
      }

      return true;
    } catch (error) {
      console.error('Error in deleteNodeInstruction:', error);
      return false;
    }
  }

  /**
   * Clear the cache (useful for testing or manual refresh)
   */
  clearCache(): void {
    this.cache.clear();
    this.cacheExpiry = 0;
  }
}

// Export singleton instance
export const nodeInstructionsService = NodeInstructionsService.getInstance();
