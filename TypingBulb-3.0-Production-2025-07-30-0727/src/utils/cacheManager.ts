/**
 * Cache Manager for TypingBulb 6.0
 * Intelligent caching system for performance optimization
 */

interface CacheItem<T> {
  data: T;
  timestamp: number;
  ttl: number;
  accessCount: number;
  lastAccessed: number;
}

interface CacheStats {
  hits: number;
  misses: number;
  evictions: number;
  totalRequests: number;
  hitRate: number;
}

export class CacheManager {
  private cache = new Map<string, CacheItem<any>>();
  private stats: CacheStats = {
    hits: 0,
    misses: 0,
    evictions: 0,
    totalRequests: 0,
    hitRate: 0
  };
  
  // Default TTL values (in milliseconds)
  private readonly DEFAULT_TTL = 5 * 60 * 1000; // 5 minutes
  private readonly MAX_CACHE_SIZE = 1000;
  private readonly CLEANUP_INTERVAL = 60 * 1000; // 1 minute
  
  constructor() {
    // Start periodic cleanup
    setInterval(() => this.cleanup(), this.CLEANUP_INTERVAL);
  }

  /**
   * Get data from cache or fetch using provided function
   */
  async get<T>(
    key: string, 
    fetcher: () => Promise<T>, 
    ttl: number = this.DEFAULT_TTL
  ): Promise<T> {
    this.stats.totalRequests++;
    
    const cached = this.cache.get(key);
    const now = Date.now();
    
    // Check if cached data is still valid
    if (cached && (now - cached.timestamp) < cached.ttl) {
      cached.accessCount++;
      cached.lastAccessed = now;
      this.stats.hits++;
      this.updateHitRate();
      
      console.log(`🎯 Cache HIT for key: ${key}`);
      return cached.data;
    }
    
    // Cache miss - fetch new data
    console.log(`❌ Cache MISS for key: ${key}`);
    this.stats.misses++;
    this.updateHitRate();
    
    try {
      const data = await fetcher();
      this.set(key, data, ttl);
      return data;
    } catch (error) {
      console.error(`❌ Error fetching data for key ${key}:`, error);
      throw error;
    }
  }

  /**
   * Set data in cache
   */
  set<T>(key: string, data: T, ttl: number = this.DEFAULT_TTL): void {
    const now = Date.now();
    
    // Evict old items if cache is full
    if (this.cache.size >= this.MAX_CACHE_SIZE) {
      this.evictLeastRecentlyUsed();
    }
    
    this.cache.set(key, {
      data,
      timestamp: now,
      ttl,
      accessCount: 1,
      lastAccessed: now
    });
    
    console.log(`💾 Cached data for key: ${key} (TTL: ${ttl}ms)`);
  }

  /**
   * Remove specific key from cache
   */
  delete(key: string): boolean {
    const deleted = this.cache.delete(key);
    if (deleted) {
      console.log(`🗑️ Removed key from cache: ${key}`);
    }
    return deleted;
  }

  /**
   * Clear all cache
   */
  clear(): void {
    this.cache.clear();
    this.resetStats();
    console.log('🧹 Cache cleared');
  }

  /**
   * Get cache statistics
   */
  getStats(): CacheStats {
    return { ...this.stats };
  }

  /**
   * Get cache size
   */
  size(): number {
    return this.cache.size;
  }

  /**
   * Check if key exists in cache
   */
  has(key: string): boolean {
    const cached = this.cache.get(key);
    if (!cached) return false;
    
    const now = Date.now();
    return (now - cached.timestamp) < cached.ttl;
  }

  /**
   * Get cached data without fetching (returns undefined if not cached or expired)
   */
  peek<T>(key: string): T | undefined {
    const cached = this.cache.get(key);
    if (!cached) return undefined;
    
    const now = Date.now();
    if ((now - cached.timestamp) >= cached.ttl) {
      this.cache.delete(key);
      return undefined;
    }
    
    return cached.data;
  }

  /**
   * Invalidate cache entries by pattern
   */
  invalidatePattern(pattern: string): number {
    let count = 0;
    const regex = new RegExp(pattern);
    
    for (const key of this.cache.keys()) {
      if (regex.test(key)) {
        this.cache.delete(key);
        count++;
      }
    }
    
    console.log(`🔄 Invalidated ${count} cache entries matching pattern: ${pattern}`);
    return count;
  }

  /**
   * Invalidate cache entries by prefix
   */
  invalidatePrefix(prefix: string): number {
    let count = 0;
    
    for (const key of this.cache.keys()) {
      if (key.startsWith(prefix)) {
        this.cache.delete(key);
        count++;
      }
    }
    
    console.log(`🔄 Invalidated ${count} cache entries with prefix: ${prefix}`);
    return count;
  }

  /**
   * Get cache keys
   */
  keys(): string[] {
    return Array.from(this.cache.keys());
  }

  /**
   * Get cache entries with metadata
   */
  entries(): Array<{ key: string; data: any; metadata: Omit<CacheItem<any>, 'data'> }> {
    const entries: Array<{ key: string; data: any; metadata: Omit<CacheItem<any>, 'data'> }> = [];
    
    for (const [key, item] of this.cache.entries()) {
      entries.push({
        key,
        data: item.data,
        metadata: {
          timestamp: item.timestamp,
          ttl: item.ttl,
          accessCount: item.accessCount,
          lastAccessed: item.lastAccessed
        }
      });
    }
    
    return entries;
  }

  /**
   * Cleanup expired entries
   */
  private cleanup(): void {
    const now = Date.now();
    let cleanedCount = 0;
    
    for (const [key, item] of this.cache.entries()) {
      if ((now - item.timestamp) >= item.ttl) {
        this.cache.delete(key);
        cleanedCount++;
      }
    }
    
    if (cleanedCount > 0) {
      console.log(`🧹 Cleaned up ${cleanedCount} expired cache entries`);
    }
  }

  /**
   * Evict least recently used item
   */
  private evictLeastRecentlyUsed(): void {
    let oldestKey = '';
    let oldestTime = Date.now();
    
    for (const [key, item] of this.cache.entries()) {
      if (item.lastAccessed < oldestTime) {
        oldestTime = item.lastAccessed;
        oldestKey = key;
      }
    }
    
    if (oldestKey) {
      this.cache.delete(oldestKey);
      this.stats.evictions++;
      console.log(`🗑️ Evicted LRU cache entry: ${oldestKey}`);
    }
  }

  /**
   * Update hit rate statistics
   */
  private updateHitRate(): void {
    this.stats.hitRate = this.stats.totalRequests > 0 
      ? (this.stats.hits / this.stats.totalRequests) * 100 
      : 0;
  }

  /**
   * Reset statistics
   */
  private resetStats(): void {
    this.stats = {
      hits: 0,
      misses: 0,
      evictions: 0,
      totalRequests: 0,
      hitRate: 0
    };
  }
}

/**
 * Specialized cache keys for different data types
 */
export const CacheKeys = {
  // Project-related
  project: (projectId: string) => `project:${projectId}`,
  projects: (userId: string) => `projects:${userId}`,
  projectAnalytics: (projectId: string, days: number) => `analytics:${projectId}:${days}`,
  
  // Keyword-related
  keywords: (projectId: string, categoryId?: string) => 
    `keywords:${projectId}${categoryId ? `:${categoryId}` : ''}`,
  keywordSearch: (projectId: string, term: string, categoryId?: string) => 
    `search:keywords:${projectId}:${term}${categoryId ? `:${categoryId}` : ''}`,
  
  // Category-related
  categories: (projectId: string) => `categories:${projectId}`,
  categorySearch: (projectId: string, term: string) => `search:categories:${projectId}:${term}`,
  categoryHierarchy: (projectId: string) => `hierarchy:${projectId}`,
  
  // Node-related
  nodes: (projectId: string, layerId?: string) => 
    `nodes:${projectId}${layerId ? `:${layerId}` : ''}`,
  nodeAnalytics: (projectId: string) => `analytics:nodes:${projectId}`,
  
  // Connection-related
  connections: (projectId: string) => `connections:${projectId}`,
  
  // Layer-related
  layers: (projectId: string) => `layers:${projectId}`,
  
  // History and analytics
  activationHistory: (projectId: string, limit: number, offset: number) => 
    `history:${projectId}:${limit}:${offset}`,
  usageStats: (projectId: string) => `stats:${projectId}`
};

/**
 * TTL constants for different data types
 */
export const CacheTTL = {
  // Short-lived (frequently changing data)
  ACTIVATION_STATE: 30 * 1000, // 30 seconds
  SEARCH_RESULTS: 2 * 60 * 1000, // 2 minutes
  
  // Medium-lived (moderately changing data)
  KEYWORDS: 5 * 60 * 1000, // 5 minutes
  CATEGORIES: 5 * 60 * 1000, // 5 minutes
  NODES: 5 * 60 * 1000, // 5 minutes
  
  // Long-lived (rarely changing data)
  PROJECTS: 10 * 60 * 1000, // 10 minutes
  LAYERS: 15 * 60 * 1000, // 15 minutes
  PROJECT_ANALYTICS: 15 * 60 * 1000, // 15 minutes
  
  // Very long-lived (static-like data)
  USER_PREFERENCES: 30 * 60 * 1000, // 30 minutes
  SYSTEM_CONFIG: 60 * 60 * 1000 // 1 hour
};

// Global cache instance
export const cacheManager = new CacheManager();

/**
 * Decorator for caching method results
 */
export function cached(keyGenerator: (...args: any[]) => string, ttl?: number) {
  return function (target: any, propertyName: string, descriptor: PropertyDescriptor) {
    const method = descriptor.value;
    
    descriptor.value = async function (...args: any[]) {
      const cacheKey = keyGenerator(...args);
      
      return cacheManager.get(
        cacheKey,
        () => method.apply(this, args),
        ttl
      );
    };
    
    return descriptor;
  };
}

/**
 * Cache invalidation helper
 */
export class CacheInvalidator {
  /**
   * Invalidate all project-related cache entries
   */
  static invalidateProject(projectId: string): void {
    cacheManager.invalidatePattern(`.*:${projectId}.*`);
  }
  
  /**
   * Invalidate user-related cache entries
   */
  static invalidateUser(userId: string): void {
    cacheManager.invalidatePrefix(`projects:${userId}`);
  }
  
  /**
   * Invalidate search cache entries
   */
  static invalidateSearches(projectId: string): void {
    cacheManager.invalidatePrefix(`search:.*:${projectId}`);
  }
  
  /**
   * Invalidate analytics cache entries
   */
  static invalidateAnalytics(projectId: string): void {
    cacheManager.invalidatePrefix(`analytics:${projectId}`);
    cacheManager.invalidatePrefix(`stats:${projectId}`);
  }
}

console.log('🎯 Cache Manager initialized with intelligent caching and LRU eviction');
