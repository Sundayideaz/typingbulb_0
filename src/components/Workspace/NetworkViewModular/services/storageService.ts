// Storage Service - Handles data persistence and caching

import { NetworkViewState } from '../types/networkView.types';
import { STORAGE_KEYS } from '../utils/constants';

interface StorageItem<T> {
  value: T;
  timestamp: number;
  expiresAt?: number;
}

class StorageService {
  private cache = new Map<string, any>();

  /**
   * Save user preferences
   */
  savePreferences(preferences: Partial<NetworkViewState>): void {
    try {
      const existing = this.getPreferences();
      const updated = { ...existing, ...preferences };
      
      localStorage.setItem(
        STORAGE_KEYS.USER_PREFERENCES,
        JSON.stringify({
          value: updated,
          timestamp: Date.now(),
        })
      );

      // Update cache
      this.cache.set(STORAGE_KEYS.USER_PREFERENCES, updated);
    } catch (error) {
      console.error('Failed to save preferences:', error);
    }
  }

  /**
   * Load user preferences
   */
  getPreferences(): Partial<NetworkViewState> {
    try {
      // Check cache first
      if (this.cache.has(STORAGE_KEYS.USER_PREFERENCES)) {
        return this.cache.get(STORAGE_KEYS.USER_PREFERENCES);
      }

      const stored = localStorage.getItem(STORAGE_KEYS.USER_PREFERENCES);
      if (!stored) return {};

      const parsed: StorageItem<Partial<NetworkViewState>> = JSON.parse(stored);
      
      // Check if expired
      if (parsed.expiresAt && Date.now() > parsed.expiresAt) {
        localStorage.removeItem(STORAGE_KEYS.USER_PREFERENCES);
        return {};
      }

      // Cache the result
      this.cache.set(STORAGE_KEYS.USER_PREFERENCES, parsed.value);
      return parsed.value;
    } catch (error) {
      console.error('Failed to load preferences:', error);
      return {};
    }
  }

  /**
   * Save API keys securely
   */
  saveAPIKey(provider: string, apiKey: string): void {
    try {
      const key = `${provider}_api_key`;
      localStorage.setItem(key, apiKey);
    } catch (error) {
      console.error(`Failed to save API key for ${provider}:`, error);
    }
  }

  /**
   * Get API key
   */
  getAPIKey(provider: string): string | null {
    try {
      const key = `${provider}_api_key`;
      return localStorage.getItem(key);
    } catch (error) {
      console.error(`Failed to get API key for ${provider}:`, error);
      return null;
    }
  }

  /**
   * Remove API key
   */
  removeAPIKey(provider: string): void {
    try {
      const key = `${provider}_api_key`;
      localStorage.removeItem(key);
    } catch (error) {
      console.error(`Failed to remove API key for ${provider}:`, error);
    }
  }

  /**
   * Save search history
   */
  saveSearchHistory(query: string, results: any[]): void {
    try {
      const history = this.getSearchHistory();
      const newEntry = {
        query,
        results: results.slice(0, 5), // Store only top 5 results
        timestamp: Date.now(),
      };

      // Remove duplicate queries
      const filtered = history.filter(entry => entry.query !== query);
      
      // Add new entry and limit to 50 items
      const updated = [newEntry, ...filtered].slice(0, 50);

      localStorage.setItem(
        STORAGE_KEYS.SEARCH_HISTORY,
        JSON.stringify({
          value: updated,
          timestamp: Date.now(),
        })
      );

      // Update cache
      this.cache.set(STORAGE_KEYS.SEARCH_HISTORY, updated);
    } catch (error) {
      console.error('Failed to save search history:', error);
    }
  }

  /**
   * Get search history
   */
  getSearchHistory(): Array<{
    query: string;
    results: any[];
    timestamp: number;
  }> {
    try {
      // Check cache first
      if (this.cache.has(STORAGE_KEYS.SEARCH_HISTORY)) {
        return this.cache.get(STORAGE_KEYS.SEARCH_HISTORY);
      }

      const stored = localStorage.getItem(STORAGE_KEYS.SEARCH_HISTORY);
      if (!stored) return [];

      const parsed: StorageItem<any[]> = JSON.parse(stored);
      
      // Cache the result
      this.cache.set(STORAGE_KEYS.SEARCH_HISTORY, parsed.value);
      return parsed.value;
    } catch (error) {
      console.error('Failed to load search history:', error);
      return [];
    }
  }

  /**
   * Clear search history
   */
  clearSearchHistory(): void {
    try {
      localStorage.removeItem(STORAGE_KEYS.SEARCH_HISTORY);
      this.cache.delete(STORAGE_KEYS.SEARCH_HISTORY);
    } catch (error) {
      console.error('Failed to clear search history:', error);
    }
  }

  /**
   * Save AI conversation history
   */
  saveAIConversation(messages: any[]): void {
    try {
      const conversations = this.getAIConversations();
      const newConversation = {
        id: Date.now().toString(),
        messages,
        timestamp: Date.now(),
      };

      // Limit to 10 conversations
      const updated = [newConversation, ...conversations].slice(0, 10);

      localStorage.setItem(
        STORAGE_KEYS.AI_CONVERSATIONS,
        JSON.stringify({
          value: updated,
          timestamp: Date.now(),
        })
      );

      // Update cache
      this.cache.set(STORAGE_KEYS.AI_CONVERSATIONS, updated);
    } catch (error) {
      console.error('Failed to save AI conversation:', error);
    }
  }

  /**
   * Get AI conversations
   */
  getAIConversations(): Array<{
    id: string;
    messages: any[];
    timestamp: number;
  }> {
    try {
      // Check cache first
      if (this.cache.has(STORAGE_KEYS.AI_CONVERSATIONS)) {
        return this.cache.get(STORAGE_KEYS.AI_CONVERSATIONS);
      }

      const stored = localStorage.getItem(STORAGE_KEYS.AI_CONVERSATIONS);
      if (!stored) return [];

      const parsed: StorageItem<any[]> = JSON.parse(stored);
      
      // Cache the result
      this.cache.set(STORAGE_KEYS.AI_CONVERSATIONS, parsed.value);
      return parsed.value;
    } catch (error) {
      console.error('Failed to load AI conversations:', error);
      return [];
    }
  }

  /**
   * Save network state snapshot
   */
  saveNetworkSnapshot(name: string, state: any): void {
    try {
      const snapshots = this.getNetworkSnapshots();
      const newSnapshot = {
        id: Date.now().toString(),
        name,
        state,
        timestamp: Date.now(),
      };

      // Limit to 20 snapshots
      const updated = [newSnapshot, ...snapshots].slice(0, 20);

      localStorage.setItem(
        STORAGE_KEYS.NETWORK_SNAPSHOTS,
        JSON.stringify({
          value: updated,
          timestamp: Date.now(),
        })
      );

      // Update cache
      this.cache.set(STORAGE_KEYS.NETWORK_SNAPSHOTS, updated);
    } catch (error) {
      console.error('Failed to save network snapshot:', error);
    }
  }

  /**
   * Get network snapshots
   */
  getNetworkSnapshots(): Array<{
    id: string;
    name: string;
    state: any;
    timestamp: number;
  }> {
    try {
      // Check cache first
      if (this.cache.has(STORAGE_KEYS.NETWORK_SNAPSHOTS)) {
        return this.cache.get(STORAGE_KEYS.NETWORK_SNAPSHOTS);
      }

      const stored = localStorage.getItem(STORAGE_KEYS.NETWORK_SNAPSHOTS);
      if (!stored) return [];

      const parsed: StorageItem<any[]> = JSON.parse(stored);
      
      // Cache the result
      this.cache.set(STORAGE_KEYS.NETWORK_SNAPSHOTS, parsed.value);
      return parsed.value;
    } catch (error) {
      console.error('Failed to load network snapshots:', error);
      return [];
    }
  }

  /**
   * Delete network snapshot
   */
  deleteNetworkSnapshot(id: string): void {
    try {
      const snapshots = this.getNetworkSnapshots();
      const updated = snapshots.filter(snapshot => snapshot.id !== id);

      localStorage.setItem(
        STORAGE_KEYS.NETWORK_SNAPSHOTS,
        JSON.stringify({
          value: updated,
          timestamp: Date.now(),
        })
      );

      // Update cache
      this.cache.set(STORAGE_KEYS.NETWORK_SNAPSHOTS, updated);
    } catch (error) {
      console.error('Failed to delete network snapshot:', error);
    }
  }

  /**
   * Save with expiration
   */
  saveWithExpiration<T>(key: string, value: T, expirationMs: number): void {
    try {
      const item: StorageItem<T> = {
        value,
        timestamp: Date.now(),
        expiresAt: Date.now() + expirationMs,
      };

      localStorage.setItem(key, JSON.stringify(item));
      this.cache.set(key, value);
    } catch (error) {
      console.error(`Failed to save ${key}:`, error);
    }
  }

  /**
   * Get with expiration check
   */
  getWithExpiration<T>(key: string): T | null {
    try {
      // Check cache first
      if (this.cache.has(key)) {
        return this.cache.get(key);
      }

      const stored = localStorage.getItem(key);
      if (!stored) return null;

      const parsed: StorageItem<T> = JSON.parse(stored);
      
      // Check if expired
      if (parsed.expiresAt && Date.now() > parsed.expiresAt) {
        localStorage.removeItem(key);
        this.cache.delete(key);
        return null;
      }

      // Cache the result
      this.cache.set(key, parsed.value);
      return parsed.value;
    } catch (error) {
      console.error(`Failed to get ${key}:`, error);
      return null;
    }
  }

  /**
   * Clear all stored data
   */
  clearAll(): void {
    try {
      // Clear specific keys
      Object.values(STORAGE_KEYS).forEach(key => {
        localStorage.removeItem(key);
      });

      // Clear API keys
      ['openai', 'claude', 'perplexity', 'gemini'].forEach(provider => {
        localStorage.removeItem(`${provider}_api_key`);
      });

      // Clear cache
      this.cache.clear();
    } catch (error) {
      console.error('Failed to clear storage:', error);
    }
  }

  /**
   * Get storage usage statistics
   */
  getStorageStats(): {
    used: number;
    available: number;
    percentage: number;
    itemCount: number;
  } {
    try {
      let totalSize = 0;
      let itemCount = 0;

      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key) {
          const value = localStorage.getItem(key);
          if (value) {
            totalSize += key.length + value.length;
            itemCount++;
          }
        }
      }

      // Estimate available space (most browsers limit to ~5-10MB)
      const estimatedLimit = 5 * 1024 * 1024; // 5MB
      const available = Math.max(0, estimatedLimit - totalSize);
      const percentage = (totalSize / estimatedLimit) * 100;

      return {
        used: totalSize,
        available,
        percentage: Math.min(100, percentage),
        itemCount,
      };
    } catch (error) {
      console.error('Failed to get storage stats:', error);
      return {
        used: 0,
        available: 0,
        percentage: 0,
        itemCount: 0,
      };
    }
  }

  /**
   * Export all data
   */
  exportAllData(): string {
    try {
      const data = {
        preferences: this.getPreferences(),
        searchHistory: this.getSearchHistory(),
        aiConversations: this.getAIConversations(),
        networkSnapshots: this.getNetworkSnapshots(),
        exportTimestamp: Date.now(),
      };

      return JSON.stringify(data, null, 2);
    } catch (error) {
      console.error('Failed to export data:', error);
      throw new Error('Failed to export data');
    }
  }

  /**
   * Import data
   */
  importData(jsonData: string): void {
    try {
      const data = JSON.parse(jsonData);

      if (data.preferences) {
        this.savePreferences(data.preferences);
      }

      if (data.searchHistory) {
        localStorage.setItem(
          STORAGE_KEYS.SEARCH_HISTORY,
          JSON.stringify({
            value: data.searchHistory,
            timestamp: Date.now(),
          })
        );
      }

      if (data.aiConversations) {
        localStorage.setItem(
          STORAGE_KEYS.AI_CONVERSATIONS,
          JSON.stringify({
            value: data.aiConversations,
            timestamp: Date.now(),
          })
        );
      }

      if (data.networkSnapshots) {
        localStorage.setItem(
          STORAGE_KEYS.NETWORK_SNAPSHOTS,
          JSON.stringify({
            value: data.networkSnapshots,
            timestamp: Date.now(),
          })
        );
      }

      // Clear cache to force reload
      this.cache.clear();
    } catch (error) {
      console.error('Failed to import data:', error);
      throw new Error('Failed to import data');
    }
  }

  /**
   * Check if storage is available
   */
  isStorageAvailable(): boolean {
    try {
      const testKey = '__storage_test__';
      localStorage.setItem(testKey, 'test');
      localStorage.removeItem(testKey);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    this.cache.clear();
  }
}

// Export singleton instance
export const storageService = new StorageService();
export default storageService;
