import { PodcastScript } from './podcastTextProcessor';

export interface SavedPodcast extends PodcastScript {
  playCount: number;
  lastPlayed?: Date;
  isFavorite: boolean;
  tags: string[];
  companyName?: string;
}

export class PodcastDatabase {
  private static readonly STORAGE_KEY = 'qi_podcasts';
  private static readonly MAX_PODCASTS = 50; // Limit storage

  /**
   * Save a podcast to local storage
   */
  static async savePodcast(podcast: PodcastScript, companyName?: string): Promise<SavedPodcast> {
    const savedPodcast: SavedPodcast = {
      ...podcast,
      playCount: 0,
      isFavorite: false,
      tags: this.generateTags(podcast.fullScript),
      companyName
    };

    const existingPodcasts = this.getAllPodcasts();
    
    // Check if podcast already exists (avoid duplicates)
    const existingIndex = existingPodcasts.findIndex(p => 
      p.title === podcast.title && 
      Math.abs(p.createdAt.getTime() - podcast.createdAt.getTime()) < 60000 // Within 1 minute
    );

    if (existingIndex >= 0) {
      // Update existing podcast
      existingPodcasts[existingIndex] = savedPodcast;
    } else {
      // Add new podcast
      existingPodcasts.unshift(savedPodcast);
      
      // Limit storage size
      if (existingPodcasts.length > this.MAX_PODCASTS) {
        existingPodcasts.splice(this.MAX_PODCASTS);
      }
    }

    this.savePodcastsToStorage(existingPodcasts);
    return savedPodcast;
  }

  /**
   * Get all saved podcasts
   */
  static getAllPodcasts(): SavedPodcast[] {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (!stored) return [];

      const podcasts = JSON.parse(stored) as SavedPodcast[];
      
      // Convert date strings back to Date objects
      return podcasts.map(podcast => ({
        ...podcast,
        createdAt: new Date(podcast.createdAt),
        lastPlayed: podcast.lastPlayed ? new Date(podcast.lastPlayed) : undefined
      }));
    } catch (error) {
      console.error('Error loading podcasts:', error);
      return [];
    }
  }

  /**
   * Get podcast by ID
   */
  static getPodcastById(id: string): SavedPodcast | null {
    const podcasts = this.getAllPodcasts();
    return podcasts.find(p => p.id === id) || null;
  }

  /**
   * Delete a podcast
   */
  static deletePodcast(id: string): boolean {
    const podcasts = this.getAllPodcasts();
    const filteredPodcasts = podcasts.filter(p => p.id !== id);
    
    if (filteredPodcasts.length < podcasts.length) {
      this.savePodcastsToStorage(filteredPodcasts);
      return true;
    }
    return false;
  }

  /**
   * Update podcast play count and last played time
   */
  static recordPlayback(id: string): void {
    const podcasts = this.getAllPodcasts();
    const podcastIndex = podcasts.findIndex(p => p.id === id);
    
    if (podcastIndex >= 0) {
      podcasts[podcastIndex].playCount += 1;
      podcasts[podcastIndex].lastPlayed = new Date();
      this.savePodcastsToStorage(podcasts);
    }
  }

  /**
   * Toggle favorite status
   */
  static toggleFavorite(id: string): boolean {
    const podcasts = this.getAllPodcasts();
    const podcastIndex = podcasts.findIndex(p => p.id === id);
    
    if (podcastIndex >= 0) {
      podcasts[podcastIndex].isFavorite = !podcasts[podcastIndex].isFavorite;
      this.savePodcastsToStorage(podcasts);
      return podcasts[podcastIndex].isFavorite;
    }
    return false;
  }

  /**
   * Search podcasts by title, company, or content
   */
  static searchPodcasts(query: string): SavedPodcast[] {
    const podcasts = this.getAllPodcasts();
    const lowercaseQuery = query.toLowerCase();
    
    return podcasts.filter(podcast => 
      podcast.title.toLowerCase().includes(lowercaseQuery) ||
      podcast.companyName?.toLowerCase().includes(lowercaseQuery) ||
      podcast.fullScript.toLowerCase().includes(lowercaseQuery) ||
      podcast.tags.some(tag => tag.toLowerCase().includes(lowercaseQuery))
    );
  }

  /**
   * Get podcasts by filters
   */
  static getFilteredPodcasts(filters: {
    favorites?: boolean;
    company?: string;
    dateRange?: { start: Date; end: Date };
    tags?: string[];
  }): SavedPodcast[] {
    let podcasts = this.getAllPodcasts();

    if (filters.favorites) {
      podcasts = podcasts.filter(p => p.isFavorite);
    }

    if (filters.company) {
      podcasts = podcasts.filter(p => 
        p.companyName?.toLowerCase().includes(filters.company!.toLowerCase())
      );
    }

    if (filters.dateRange) {
      podcasts = podcasts.filter(p => 
        p.createdAt >= filters.dateRange!.start && 
        p.createdAt <= filters.dateRange!.end
      );
    }

    if (filters.tags && filters.tags.length > 0) {
      podcasts = podcasts.filter(p => 
        filters.tags!.some(tag => p.tags.includes(tag))
      );
    }

    return podcasts;
  }

  /**
   * Get podcast statistics
   */
  static getStatistics(): {
    totalPodcasts: number;
    totalPlayCount: number;
    favoriteCount: number;
    averageDuration: number;
    topCompanies: { name: string; count: number }[];
    topTags: { tag: string; count: number }[];
  } {
    const podcasts = this.getAllPodcasts();
    
    const totalPlayCount = podcasts.reduce((sum, p) => sum + p.playCount, 0);
    const favoriteCount = podcasts.filter(p => p.isFavorite).length;
    
    const durations = podcasts
      .filter(p => p.duration)
      .map(p => p.duration!);
    const averageDuration = durations.length > 0 
      ? durations.reduce((sum, d) => sum + d, 0) / durations.length 
      : 0;

    // Top companies
    const companyCount: { [key: string]: number } = {};
    podcasts.forEach(p => {
      if (p.companyName) {
        companyCount[p.companyName] = (companyCount[p.companyName] || 0) + 1;
      }
    });
    const topCompanies = Object.entries(companyCount)
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Top tags
    const tagCount: { [key: string]: number } = {};
    podcasts.forEach(p => {
      p.tags.forEach(tag => {
        tagCount[tag] = (tagCount[tag] || 0) + 1;
      });
    });
    const topTags = Object.entries(tagCount)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return {
      totalPodcasts: podcasts.length,
      totalPlayCount,
      favoriteCount,
      averageDuration,
      topCompanies,
      topTags
    };
  }

  /**
   * Export podcasts to JSON
   */
  static exportPodcasts(): string {
    const podcasts = this.getAllPodcasts();
    return JSON.stringify(podcasts, null, 2);
  }

  /**
   * Import podcasts from JSON
   */
  static importPodcasts(jsonData: string): { success: boolean; imported: number; errors: string[] } {
    try {
      const importedPodcasts = JSON.parse(jsonData) as SavedPodcast[];
      const existingPodcasts = this.getAllPodcasts();
      const errors: string[] = [];
      let imported = 0;

      importedPodcasts.forEach((podcast, index) => {
        try {
          // Validate podcast structure
          if (!podcast.id || !podcast.title || !podcast.fullScript) {
            errors.push(`Podcast ${index + 1}: Missing required fields`);
            return;
          }

          // Check for duplicates
          const exists = existingPodcasts.some(p => p.id === podcast.id);
          if (!exists) {
            existingPodcasts.push({
              ...podcast,
              createdAt: new Date(podcast.createdAt),
              lastPlayed: podcast.lastPlayed ? new Date(podcast.lastPlayed) : undefined
            });
            imported++;
          }
        } catch (error) {
          errors.push(`Podcast ${index + 1}: ${error}`);
        }
      });

      this.savePodcastsToStorage(existingPodcasts);
      return { success: true, imported, errors };
    } catch (error) {
      return { success: false, imported: 0, errors: [`Invalid JSON format: ${error}`] };
    }
  }

  /**
   * Clear all podcasts (with confirmation)
   */
  static clearAllPodcasts(): boolean {
    try {
      localStorage.removeItem(this.STORAGE_KEY);
      return true;
    } catch (error) {
      console.error('Error clearing podcasts:', error);
      return false;
    }
  }

  /**
   * Generate relevant tags from podcast content
   */
  private static generateTags(content: string): string[] {
    const tags: string[] = [];
    const lowercaseContent = content.toLowerCase();

    // Financial keywords
    const financialTerms = [
      'revenue', 'profit', 'earnings', 'growth', 'market', 'sales',
      'margin', 'cash', 'debt', 'equity', 'investment', 'risk',
      'forecast', 'analysis', 'performance', 'valuation'
    ];

    financialTerms.forEach(term => {
      if (lowercaseContent.includes(term)) {
        tags.push(term);
      }
    });

    // Industry indicators
    const industries = [
      'technology', 'healthcare', 'finance', 'retail', 'energy',
      'manufacturing', 'real estate', 'automotive', 'aerospace'
    ];

    industries.forEach(industry => {
      if (lowercaseContent.includes(industry)) {
        tags.push(industry);
      }
    });

    // Sentiment indicators
    if (/positive|strong|good|excellent|improved/i.test(content)) {
      tags.push('positive');
    }
    if (/negative|weak|poor|declined|challenging/i.test(content)) {
      tags.push('negative');
    }
    if (/stable|steady|consistent|maintained/i.test(content)) {
      tags.push('stable');
    }

    return [...new Set(tags)]; // Remove duplicates
  }

  /**
   * Save podcasts array to localStorage
   */
  private static savePodcastsToStorage(podcasts: SavedPodcast[]): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(podcasts));
    } catch (error) {
      console.error('Error saving podcasts to storage:', error);
      // Handle storage quota exceeded
      if (error instanceof DOMException && error.code === 22) {
        // Remove oldest podcasts and try again
        const reducedPodcasts = podcasts.slice(0, Math.floor(podcasts.length * 0.8));
        try {
          localStorage.setItem(this.STORAGE_KEY, JSON.stringify(reducedPodcasts));
        } catch (secondError) {
          console.error('Failed to save even reduced podcasts:', secondError);
        }
      }
    }
  }
}
