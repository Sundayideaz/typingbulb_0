import { supabase } from '../utils/supabase';
import { Keyword, KeywordCategory } from '../types';

/**
 * Enhanced Keyword Service for TypingBulb 6.0
 * Uses normalized database schema for better performance and scalability
 */
export class EnhancedKeywordService {
  
  /**
   * Search keywords with full-text search and filtering
   */
  async searchKeywords(
    projectId: string,
    searchTerm: string,
    categoryId?: string,
    limit: number = 50,
    offset: number = 0
  ): Promise<{
    keywords: Array<Keyword & { 
      categoryName: string; 
      categoryColor: string; 
      nodeCount: number; 
      rank: number;
    }>;
    total: number;
  }> {
    try {
      console.log('🔍 Searching keywords:', { projectId, searchTerm, categoryId, limit, offset });
      
      const { data, error } = await supabase.rpc('search_keywords', {
        p_project_id: projectId,
        p_search_term: searchTerm,
        p_category_id: categoryId || null,
        p_limit: limit,
        p_offset: offset
      });

      if (error) {
        console.error('❌ Error searching keywords:', error);
        throw error;
      }

      const keywords = (data || []).map((item: any) => ({
        id: item.keyword_id,
        text: item.keyword_text,
        description: item.keyword_description,
        categoryId: item.category_id,
        usageCount: item.usage_count,
        categoryName: item.category_name,
        categoryColor: item.category_color,
        nodeCount: parseInt(item.node_count),
        rank: parseFloat(item.rank)
      }));

      // Get total count for pagination
      const { count } = await supabase
        .from('keywords')
        .select('*', { count: 'exact', head: true })
        .eq('project_id', projectId)
        .eq('category_id', categoryId || undefined);

      console.log('✅ Found keywords:', keywords.length, 'Total:', count);
      return { keywords, total: count || 0 };
      
    } catch (error) {
      console.error('❌ Failed to search keywords:', error);
      return { keywords: [], total: 0 };
    }
  }

  /**
   * Search categories with keyword inclusion
   */
  async searchCategories(
    projectId: string,
    searchTerm: string,
    includeKeywords: boolean = true,
    limit: number = 50,
    offset: number = 0
  ): Promise<{
    categories: Array<KeywordCategory & { 
      keywordCount: number; 
      usageCount: number; 
      parentName?: string;
      gicsSector?: string;
      matchType: string;
    }>;
    total: number;
  }> {
    try {
      console.log('🔍 Searching categories:', { projectId, searchTerm, includeKeywords, limit, offset });
      
      const { data, error } = await supabase.rpc('search_categories', {
        p_project_id: projectId,
        p_search_term: searchTerm,
        p_include_keywords: includeKeywords,
        p_limit: limit,
        p_offset: offset
      });

      if (error) {
        console.error('❌ Error searching categories:', error);
        throw error;
      }

      const categories = (data || []).map((item: any) => ({
        id: item.category_id,
        name: item.category_name,
        description: item.category_description,
        color: item.category_color,
        keywordCount: item.keyword_count,
        usageCount: item.usage_count,
        parentName: item.parent_name,
        gicsSector: item.gics_sector,
        matchType: item.match_type
      }));

      // Get total count
      const { count } = await supabase
        .from('keyword_categories')
        .select('*', { count: 'exact', head: true })
        .eq('project_id', projectId);

      console.log('✅ Found categories:', categories.length, 'Total:', count);
      return { categories, total: count || 0 };
      
    } catch (error) {
      console.error('❌ Failed to search categories:', error);
      return { categories: [], total: 0 };
    }
  }

  /**
   * Get keywords by category with pagination
   */
  async getKeywordsByCategory(
    projectId: string,
    categoryId: string,
    limit: number = 100,
    offset: number = 0
  ): Promise<Keyword[]> {
    try {
      const { data, error } = await supabase
        .from('keywords')
        .select(`
          id,
          text,
          description,
          category_id,
          usage_count,
          created_at,
          updated_at,
          last_used
        `)
        .eq('project_id', projectId)
        .eq('category_id', categoryId)
        .order('usage_count', { ascending: false })
        .order('text')
        .range(offset, offset + limit - 1);

      if (error) {
        console.error('❌ Error getting keywords by category:', error);
        throw error;
      }

      return (data || []).map(item => ({
        id: item.id,
        text: item.text,
        description: item.description,
        categoryId: item.category_id,
        usageCount: item.usage_count
      }));
      
    } catch (error) {
      console.error('❌ Failed to get keywords by category:', error);
      return [];
    }
  }

  /**
   * Get all categories for a project
   */
  async getCategories(projectId: string): Promise<KeywordCategory[]> {
    try {
      const { data, error } = await supabase
        .from('keyword_categories')
        .select(`
          id,
          name,
          description,
          color,
          parent_id,
          keyword_count,
          usage_count,
          gics_sector,
          gics_industry_group,
          gics_industry,
          gics_sub_industry,
          gics_code
        `)
        .eq('project_id', projectId)
        .order('name');

      if (error) {
        console.error('❌ Error getting categories:', error);
        throw error;
      }

      return (data || []).map(item => ({
        id: item.id,
        name: item.name,
        description: item.description,
        color: item.color,
        parentId: item.parent_id
      }));
      
    } catch (error) {
      console.error('❌ Failed to get categories:', error);
      return [];
    }
  }

  /**
   * Create a new keyword
   */
  async createKeyword(
    projectId: string,
    categoryId: string,
    text: string,
    description?: string
  ): Promise<Keyword | null> {
    try {
      const { data, error } = await supabase
        .from('keywords')
        .insert({
          project_id: projectId,
          category_id: categoryId,
          text: text.trim(),
          description: description?.trim() || null
        })
        .select()
        .single();

      if (error) {
        console.error('❌ Error creating keyword:', error);
        throw error;
      }

      // Update category keyword count
      await this.updateCategoryKeywordCount(categoryId);

      return {
        id: data.id,
        text: data.text,
        description: data.description,
        categoryId: data.category_id,
        usageCount: data.usage_count
      };
      
    } catch (error) {
      console.error('❌ Failed to create keyword:', error);
      return null;
    }
  }

  /**
   * Update a keyword
   */
  async updateKeyword(
    keywordId: string,
    updates: { text?: string; description?: string; categoryId?: string }
  ): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('keywords')
        .update({
          ...(updates.text && { text: updates.text.trim() }),
          ...(updates.description !== undefined && { description: updates.description?.trim() || null }),
          ...(updates.categoryId && { category_id: updates.categoryId })
        })
        .eq('id', keywordId);

      if (error) {
        console.error('❌ Error updating keyword:', error);
        throw error;
      }

      return true;
      
    } catch (error) {
      console.error('❌ Failed to update keyword:', error);
      return false;
    }
  }

  /**
   * Delete a keyword
   */
  async deleteKeyword(keywordId: string): Promise<boolean> {
    try {
      // Get keyword info for category count update
      const { data: keyword } = await supabase
        .from('keywords')
        .select('category_id')
        .eq('id', keywordId)
        .single();

      const { error } = await supabase
        .from('keywords')
        .delete()
        .eq('id', keywordId);

      if (error) {
        console.error('❌ Error deleting keyword:', error);
        throw error;
      }

      // Update category keyword count
      if (keyword) {
        await this.updateCategoryKeywordCount(keyword.category_id);
      }

      return true;
      
    } catch (error) {
      console.error('❌ Failed to delete keyword:', error);
      return false;
    }
  }

  /**
   * Create a new category
   */
  async createCategory(
    projectId: string,
    name: string,
    color: string = '#10B981',
    description?: string,
    parentId?: string
  ): Promise<KeywordCategory | null> {
    try {
      const { data, error } = await supabase
        .from('keyword_categories')
        .insert({
          project_id: projectId,
          name: name.trim(),
          color,
          description: description?.trim() || null,
          parent_id: parentId || null
        })
        .select()
        .single();

      if (error) {
        console.error('❌ Error creating category:', error);
        throw error;
      }

      return {
        id: data.id,
        name: data.name,
        description: data.description,
        color: data.color,
        parentId: data.parent_id
      };
      
    } catch (error) {
      console.error('❌ Failed to create category:', error);
      return null;
    }
  }

  /**
   * Update a category
   */
  async updateCategory(
    categoryId: string,
    updates: { name?: string; description?: string; color?: string; parentId?: string }
  ): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('keyword_categories')
        .update({
          ...(updates.name && { name: updates.name.trim() }),
          ...(updates.description !== undefined && { description: updates.description?.trim() || null }),
          ...(updates.color && { color: updates.color }),
          ...(updates.parentId !== undefined && { parent_id: updates.parentId || null })
        })
        .eq('id', categoryId);

      if (error) {
        console.error('❌ Error updating category:', error);
        throw error;
      }

      return true;
      
    } catch (error) {
      console.error('❌ Failed to update category:', error);
      return false;
    }
  }

  /**
   * Delete a category and optionally move keywords to another category
   */
  async deleteCategory(categoryId: string, moveKeywordsTo?: string): Promise<boolean> {
    try {
      // Move keywords if specified
      if (moveKeywordsTo) {
        await supabase
          .from('keywords')
          .update({ category_id: moveKeywordsTo })
          .eq('category_id', categoryId);
      }

      const { error } = await supabase
        .from('keyword_categories')
        .delete()
        .eq('id', categoryId);

      if (error) {
        console.error('❌ Error deleting category:', error);
        throw error;
      }

      // Update keyword count for target category if keywords were moved
      if (moveKeywordsTo) {
        await this.updateCategoryKeywordCount(moveKeywordsTo);
      }

      return true;
      
    } catch (error) {
      console.error('❌ Failed to delete category:', error);
      return false;
    }
  }

  /**
   * Batch import GICS data
   */
  async batchImportGICSData(
    projectId: string,
    categories: KeywordCategory[],
    keywords: Keyword[]
  ): Promise<{
    success: boolean;
    categoriesImported: number;
    keywordsImported: number;
    processingTime: number;
    errorMessage?: string;
  }> {
    try {
      console.log('📊 Starting GICS batch import:', { 
        projectId, 
        categoriesCount: categories.length, 
        keywordsCount: keywords.length 
      });

      const { data, error } = await supabase.rpc('batch_import_gics_data', {
        p_project_id: projectId,
        p_categories: JSON.stringify(categories),
        p_keywords: JSON.stringify(keywords)
      });

      if (error) {
        console.error('❌ Error in batch import:', error);
        throw error;
      }

      const result = data[0];
      console.log('✅ GICS import completed:', result);

      return {
        success: result.success,
        categoriesImported: result.categories_imported,
        keywordsImported: result.keywords_imported,
        processingTime: result.processing_time_ms,
        errorMessage: result.error_message
      };
      
    } catch (error) {
      console.error('❌ Failed GICS batch import:', error);
      return {
        success: false,
        categoriesImported: 0,
        keywordsImported: 0,
        processingTime: 0,
        errorMessage: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Get keyword analytics
   */
  async getKeywordAnalytics(projectId: string): Promise<any[]> {
    try {
      const { data, error } = await supabase
        .from('keyword_analytics')
        .select('*')
        .eq('project_name', projectId) // This would need to be adjusted based on view structure
        .order('usage_count', { ascending: false })
        .limit(100);

      if (error) {
        console.error('❌ Error getting keyword analytics:', error);
        throw error;
      }

      return data || [];
      
    } catch (error) {
      console.error('❌ Failed to get keyword analytics:', error);
      return [];
    }
  }

  /**
   * Update category keyword count (internal helper)
   */
  private async updateCategoryKeywordCount(categoryId: string): Promise<void> {
    try {
      const { data: count } = await supabase
        .from('keywords')
        .select('*', { count: 'exact', head: true })
        .eq('category_id', categoryId);

      await supabase
        .from('keyword_categories')
        .update({ keyword_count: count || 0 })
        .eq('id', categoryId);
        
    } catch (error) {
      console.error('❌ Failed to update category keyword count:', error);
    }
  }

  /**
   * Increment keyword usage count
   */
  async incrementKeywordUsage(keywordId: string): Promise<void> {
    try {
      // First get current usage count
      const { data: keyword } = await supabase
        .from('keywords')
        .select('usage_count')
        .eq('id', keywordId)
        .single();
      
      // Then update with incremented count
      await supabase
        .from('keywords')
        .update({ 
          usage_count: (keyword?.usage_count || 0) + 1,
          last_used: new Date().toISOString()
        })
        .eq('id', keywordId);
        
    } catch (error) {
      console.error('❌ Failed to increment keyword usage:', error);
    }
  }

  /**
   * Get category hierarchy (parent-child relationships)
   */
  async getCategoryHierarchy(projectId: string): Promise<any[]> {
    try {
      const { data, error } = await supabase
        .from('keyword_categories')
        .select(`
          id,
          name,
          description,
          color,
          parent_id,
          keyword_count,
          usage_count,
          gics_sector,
          gics_industry_group,
          gics_industry,
          gics_sub_industry
        `)
        .eq('project_id', projectId)
        .order('name');

      if (error) {
        console.error('❌ Error getting category hierarchy:', error);
        throw error;
      }

      // Build hierarchy tree
      const categories = data || [];
      const categoryMap = new Map();
      const rootCategories: any[] = [];

      // First pass: create map
      categories.forEach(cat => {
        categoryMap.set(cat.id, { ...cat, children: [] });
      });

      // Second pass: build hierarchy
      categories.forEach(cat => {
        const category = categoryMap.get(cat.id);
        if (cat.parent_id) {
          const parent = categoryMap.get(cat.parent_id);
          if (parent) {
            parent.children.push(category);
          } else {
            rootCategories.push(category);
          }
        } else {
          rootCategories.push(category);
        }
      });

      return rootCategories;
      
    } catch (error) {
      console.error('❌ Failed to get category hierarchy:', error);
      return [];
    }
  }
}

export const enhancedKeywordService = new EnhancedKeywordService();
