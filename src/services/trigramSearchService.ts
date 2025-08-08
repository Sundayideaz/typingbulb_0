// Simple Trigram Search Service for TypingBulb
// Pure PostgreSQL, no external dependencies

import { supabase } from "../utils/supabase";

export interface SearchResult {
  id: string;
  name: string;
  description: string | null;
  similarityScore: number;
  type: 'node' | 'keyword' | 'category' | 'connected';
  connectionPath?: string;
}

export class TrigramSearchService {
  /**
   * Simple search across nodes, keywords, and categories
   */
  static async search(
    query: string,
    projectId: string,
    maxResults: number = 20
  ): Promise<SearchResult[]> {
    try {
      console.log('🔍 TrigramSearchService.search called:', { query, projectId, maxResults });
      const { data, error } = await supabase.rpc('search_typingbulb', {
        search_query: query,
        project_uuid: projectId,
        max_results: maxResults
      });

      console.log('🔍 Raw Supabase response:', { data, error });

      if (error) {
        console.error('Trigram search error:', error);
        return [];
      }

      // Handle the case where Supabase returns composite type as string
      return data?.map((item: any) => {
        // If the data comes as a composite type string, parse it
        if (typeof item.search_typingbulb === 'string') {
          const match = item.search_typingbulb.match(/^\(([^,]+),([^,]+),"?([^"]*)"?,([^,]+),([^)]+)\)$/);
          if (match) {
            return {
              id: match[1],
              name: match[2],
              description: match[3] || null,
              similarityScore: parseFloat(match[4]),
              type: match[5] as SearchResult['type']
            };
          }
        }
        
        // Fallback to direct property access if available
        return {
          id: item.result_id || item.id,
          name: item.result_name || item.name,
          description: item.result_description || item.description,
          similarityScore: item.similarity_score || 0,
          type: (item.result_type || item.type || 'node') as SearchResult['type']
        };
      }).filter(Boolean) || [];
    } catch (error) {
      console.error('Search service error:', error);
      return [];
    }
  }

  /**
   * Network-aware search that includes connected nodes
   */
  static async searchWithConnections(
    query: string,
    projectId: string,
    includeConnected: boolean = true,
    maxResults: number = 20
  ): Promise<SearchResult[]> {
    try {
      const { data, error } = await supabase.rpc('search_with_connections', {
        search_query: query.trim(),
        project_uuid: projectId,
        include_connected: includeConnected,
        max_results: maxResults
      });

      if (error) {
        console.error('Network search error:', error);
        return [];
      }

      return (data || []).map((row: {
        result_id: string;
        result_name: string;
        result_description: string | null;
        similarity_score: number;
        result_type: string;
        connection_path: string | null;
      }) => ({
        id: row.result_id,
        name: row.result_name,
        description: row.result_description,
        similarityScore: row.similarity_score,
        type: row.result_type as SearchResult['type'],
        connectionPath: row.connection_path
      }));
    } catch (error) {
      console.error('Network search service error:', error);
      return [];
    }
  }

  /**
   * Quick search for autocomplete/suggestions
   */
  static async quickSearch(
    query: string,
    projectId: string
  ): Promise<SearchResult[]> {
    if (query.length < 2) return [];
    
    return this.search(query, projectId, 5);
  }

  /**
   * Search with similarity threshold
   */
  static async searchWithThreshold(
    query: string,
    projectId: string,
    minSimilarity: number = 0.3
  ): Promise<SearchResult[]> {
    const results = await this.search(query, projectId, 50);
    return results.filter(r => r.similarityScore >= minSimilarity);
  }
}
