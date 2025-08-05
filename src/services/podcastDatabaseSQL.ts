import { supabase } from '../utils/supabase';

export interface SavedPodcast {
  id: string;
  user_id: string;
  title: string;
  intro: string;
  takeaways: string[];
  conclusion: string;
  duration?: number;
  created_at: Date;
  updated_at: Date;
  play_count: number;
  is_favorite: boolean;
  tags: string[];
  company_name?: string;
  original_response: string;
}

export interface PodcastScript {
  title: string;
  intro: string;
  takeaways: string[];
  conclusion: string;
  duration?: number;
}

export interface PodcastFilters {
  favorites?: boolean;
  company?: string;
  tags?: string[];
  search?: string;
}

export interface PodcastStatistics {
  totalPodcasts: number;
  totalPlayCount: number;
  favoriteCount: number;
  averageDuration: number;
  topCompanies: { name: string; count: number }[];
  topTags: { name: string; count: number }[];
}

export class PodcastDatabaseSQL {
  /**
   * Save a new podcast to the database
   */
  static async savePodcast(
    podcastScript: PodcastScript, 
    companyName?: string,
    tags: string[] = []
  ): Promise<SavedPodcast> {
    try {
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) {
        throw new Error('User not authenticated');
      }

      const podcastData = {
        user_id: user.user.id,
        title: podcastScript.title,
        intro: podcastScript.intro,
        takeaways: podcastScript.takeaways,
        conclusion: podcastScript.conclusion,
        duration: podcastScript.duration,
        company_name: companyName,
        tags: tags,
        original_response: `${podcastScript.intro}\n\n${podcastScript.takeaways.join('\n\n')}\n\n${podcastScript.conclusion}`,
        play_count: 0,
        is_favorite: false
      };

      const { data, error } = await supabase
        .from('podcasts')
        .insert([podcastData])
        .select()
        .single();

      if (error) {
        console.error('Error saving podcast:', error);
        throw new Error(`Failed to save podcast: ${error.message}`);
      }

      return {
        ...data,
        created_at: new Date(data.created_at),
        updated_at: new Date(data.updated_at)
      } as SavedPodcast;
    } catch (error) {
      console.error('Error in savePodcast:', error);
      throw error;
    }
  }

  /**
   * Get all podcasts for the current user
   */
  static async getAllPodcasts(): Promise<SavedPodcast[]> {
    try {
      const { data, error } = await supabase
        .from('podcasts')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching podcasts:', error);
        throw new Error(`Failed to fetch podcasts: ${error.message}`);
      }

      return (data || []).map(podcast => ({
        ...podcast,
        created_at: new Date(podcast.created_at),
        updated_at: new Date(podcast.updated_at)
      })) as SavedPodcast[];
    } catch (error) {
      console.error('Error in getAllPodcasts:', error);
      return [];
    }
  }

  /**
   * Get a specific podcast by ID
   */
  static async getPodcast(id: string): Promise<SavedPodcast | null> {
    try {
      const { data, error } = await supabase
        .from('podcasts')
        .select('*')
        .eq('id', id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return null; // Not found
        }
        console.error('Error fetching podcast:', error);
        throw new Error(`Failed to fetch podcast: ${error.message}`);
      }

      return {
        ...data,
        created_at: new Date(data.created_at),
        updated_at: new Date(data.updated_at)
      } as SavedPodcast;
    } catch (error) {
      console.error('Error in getPodcast:', error);
      return null;
    }
  }

  /**
   * Update a podcast
   */
  static async updatePodcast(id: string, updates: Partial<SavedPodcast>): Promise<SavedPodcast | null> {
    try {
      const { data, error } = await supabase
        .from('podcasts')
        .update(updates)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        console.error('Error updating podcast:', error);
        throw new Error(`Failed to update podcast: ${error.message}`);
      }

      return {
        ...data,
        created_at: new Date(data.created_at),
        updated_at: new Date(data.updated_at)
      } as SavedPodcast;
    } catch (error) {
      console.error('Error in updatePodcast:', error);
      return null;
    }
  }

  /**
   * Delete a podcast
   */
  static async deletePodcast(id: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('podcasts')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('Error deleting podcast:', error);
        throw new Error(`Failed to delete podcast: ${error.message}`);
      }

      return true;
    } catch (error) {
      console.error('Error in deletePodcast:', error);
      return false;
    }
  }

  /**
   * Search podcasts with full-text search
   */
  static async searchPodcasts(query: string): Promise<SavedPodcast[]> {
    try {
      const { data, error } = await supabase
        .from('podcasts')
        .select('*')
        .textSearch('title,intro,conclusion,original_response', query)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error searching podcasts:', error);
        throw new Error(`Failed to search podcasts: ${error.message}`);
      }

      return (data || []).map(podcast => ({
        ...podcast,
        created_at: new Date(podcast.created_at),
        updated_at: new Date(podcast.updated_at)
      })) as SavedPodcast[];
    } catch (error) {
      console.error('Error in searchPodcasts:', error);
      return [];
    }
  }

  /**
   * Get filtered podcasts
   */
  static async getFilteredPodcasts(filters: PodcastFilters): Promise<SavedPodcast[]> {
    try {
      let query = supabase.from('podcasts').select('*');

      if (filters.favorites) {
        query = query.eq('is_favorite', true);
      }

      if (filters.company) {
        query = query.eq('company_name', filters.company);
      }

      if (filters.tags && filters.tags.length > 0) {
        query = query.contains('tags', filters.tags);
      }

      if (filters.search) {
        query = query.textSearch('title,intro,conclusion,original_response', filters.search);
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) {
        console.error('Error filtering podcasts:', error);
        throw new Error(`Failed to filter podcasts: ${error.message}`);
      }

      return (data || []).map(podcast => ({
        ...podcast,
        created_at: new Date(podcast.created_at),
        updated_at: new Date(podcast.updated_at)
      })) as SavedPodcast[];
    } catch (error) {
      console.error('Error in getFilteredPodcasts:', error);
      return [];
    }
  }

  /**
   * Record a podcast playback (increment play count)
   */
  static async recordPlayback(id: string): Promise<void> {
    try {
      const { error } = await supabase.rpc('increment_podcast_play_count', {
        podcast_id: id
      });

      if (error) {
        console.error('Error recording playback:', error);
        // Don't throw here as this is not critical
      }
    } catch (error) {
      console.error('Error in recordPlayback:', error);
    }
  }

  /**
   * Toggle favorite status
   */
  static async toggleFavorite(id: string): Promise<boolean> {
    try {
      // First get current status
      const podcast = await this.getPodcast(id);
      if (!podcast) return false;

      const newFavoriteStatus = !podcast.is_favorite;
      
      const { error } = await supabase
        .from('podcasts')
        .update({ is_favorite: newFavoriteStatus })
        .eq('id', id);

      if (error) {
        console.error('Error toggling favorite:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('Error in toggleFavorite:', error);
      return false;
    }
  }

  /**
   * Get podcast statistics
   */
  static async getStatistics(): Promise<PodcastStatistics> {
    try {
      const { data: podcasts, error } = await supabase
        .from('podcasts')
        .select('*');

      if (error) {
        console.error('Error fetching statistics:', error);
        throw new Error(`Failed to fetch statistics: ${error.message}`);
      }

      const totalPodcasts = podcasts?.length || 0;
      const totalPlayCount = podcasts?.reduce((sum, p) => sum + (p.play_count || 0), 0) || 0;
      const favoriteCount = podcasts?.filter(p => p.is_favorite).length || 0;
      const averageDuration = podcasts?.reduce((sum, p) => sum + (p.duration || 0), 0) / Math.max(totalPodcasts, 1) || 0;

      // Calculate top companies
      const companyCount: { [key: string]: number } = {};
      podcasts?.forEach(p => {
        if (p.company_name) {
          companyCount[p.company_name] = (companyCount[p.company_name] || 0) + 1;
        }
      });
      const topCompanies = Object.entries(companyCount)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 5);

      // Calculate top tags
      const tagCount: { [key: string]: number } = {};
      podcasts?.forEach(p => {
        p.tags?.forEach((tag: string) => {
          tagCount[tag] = (tagCount[tag] || 0) + 1;
        });
      });
      const topTags = Object.entries(tagCount)
        .map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      return {
        totalPodcasts,
        totalPlayCount,
        favoriteCount,
        averageDuration,
        topCompanies,
        topTags
      };
    } catch (error) {
      console.error('Error in getStatistics:', error);
      return {
        totalPodcasts: 0,
        totalPlayCount: 0,
        favoriteCount: 0,
        averageDuration: 0,
        topCompanies: [],
        topTags: []
      };
    }
  }

  /**
   * Export all podcasts for backup
   */
  static async exportPodcasts(): Promise<string> {
    try {
      const podcasts = await this.getAllPodcasts();
      return JSON.stringify(podcasts, null, 2);
    } catch (error) {
      console.error('Error in exportPodcasts:', error);
      throw error;
    }
  }

  /**
   * Import podcasts from backup (for migration purposes)
   */
  static async importPodcasts(jsonData: string): Promise<{ success: boolean; imported: number; errors: string[] }> {
    try {
      const podcasts = JSON.parse(jsonData) as SavedPodcast[];
      const errors: string[] = [];
      let imported = 0;

      for (const podcast of podcasts) {
        try {
          const podcastScript: PodcastScript = {
            title: podcast.title,
            intro: podcast.intro,
            takeaways: podcast.takeaways,
            conclusion: podcast.conclusion,
            duration: podcast.duration
          };

          await this.savePodcast(podcastScript, podcast.company_name, podcast.tags);
          imported++;
        } catch (error) {
          errors.push(`Failed to import podcast "${podcast.title}": ${error}`);
        }
      }

      return {
        success: errors.length === 0,
        imported,
        errors
      };
    } catch (error) {
      return {
        success: false,
        imported: 0,
        errors: [`Failed to parse import data: ${error}`]
      };
    }
  }
}
