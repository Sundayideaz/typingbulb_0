/**
 * Performance Monitor for TypingBulb 6.0
 * Comprehensive performance tracking and optimization
 */

interface PerformanceMetric {
  name: string;
  value: number;
  timestamp: number;
  category: 'database' | 'ui' | 'network' | 'memory' | 'cache' | 'search';
  metadata?: Record<string, any>;
}

interface PerformanceReport {
  timeRange: {
    start: Date;
    end: Date;
  };
  metrics: {
    database: PerformanceMetric[];
    ui: PerformanceMetric[];
    network: PerformanceMetric[];
    memory: PerformanceMetric[];
    cache: PerformanceMetric[];
    search: PerformanceMetric[];
  };
  summary: {
    totalOperations: number;
    averageResponseTime: number;
    slowestOperations: PerformanceMetric[];
    fastestOperations: PerformanceMetric[];
    errorRate: number;
    cacheHitRate: number;
  };
  recommendations: string[];
}

interface TimingResult {
  duration: number;
  result: any;
}

export class PerformanceMonitor {
  private metrics: PerformanceMetric[] = [];
  private readonly MAX_METRICS = 10000;
  private readonly SLOW_THRESHOLD = 1000; // 1 second
  private readonly MEMORY_CHECK_INTERVAL = 30000; // 30 seconds
  private memoryMonitorInterval?: NodeJS.Timeout;

  constructor() {
    this.startMemoryMonitoring();
    this.setupPerformanceObserver();
  }

  /**
   * Record a performance metric
   */
  record(
    name: string, 
    value: number, 
    category: PerformanceMetric['category'],
    metadata?: Record<string, any>
  ): void {
    const metric: PerformanceMetric = {
      name,
      value,
      timestamp: Date.now(),
      category,
      metadata
    };

    this.metrics.push(metric);

    // Keep metrics array size manageable
    if (this.metrics.length > this.MAX_METRICS) {
      this.metrics = this.metrics.slice(-this.MAX_METRICS * 0.8);
    }

    // Log slow operations
    if (value > this.SLOW_THRESHOLD) {
      console.warn(`🐌 Slow operation detected: ${name} took ${value}ms`, metadata);
    }

    // Log to console in development
    if (process.env.NODE_ENV === 'development') {
      console.log(`📊 Performance: ${name} = ${value}ms [${category}]`);
    }
  }

  /**
   * Time a function execution
   */
  async time<T>(
    name: string,
    category: PerformanceMetric['category'],
    fn: () => Promise<T>,
    metadata?: Record<string, any>
  ): Promise<TimingResult & { result: T }> {
    const startTime = performance.now();
    
    try {
      const result = await fn();
      const duration = performance.now() - startTime;
      
      this.record(name, duration, category, { ...metadata, success: true });
      
      return { duration, result };
    } catch (error) {
      const duration = performance.now() - startTime;
      
      this.record(name, duration, category, { 
        ...metadata, 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      
      throw error;
    }
  }

  /**
   * Time a synchronous function execution
   */
  timeSync<T>(
    name: string,
    category: PerformanceMetric['category'],
    fn: () => T,
    metadata?: Record<string, any>
  ): TimingResult & { result: T } {
    const startTime = performance.now();
    
    try {
      const result = fn();
      const duration = performance.now() - startTime;
      
      this.record(name, duration, category, { ...metadata, success: true });
      
      return { duration, result };
    } catch (error) {
      const duration = performance.now() - startTime;
      
      this.record(name, duration, category, { 
        ...metadata, 
        success: false, 
        error: error instanceof Error ? error.message : 'Unknown error'
      });
      
      throw error;
    }
  }

  /**
   * Start timing an operation (returns a function to end timing)
   */
  startTiming(
    name: string,
    category: PerformanceMetric['category'],
    metadata?: Record<string, any>
  ): () => void {
    const startTime = performance.now();
    
    return () => {
      const duration = performance.now() - startTime;
      this.record(name, duration, category, metadata);
    };
  }

  /**
   * Record database operation performance
   */
  recordDatabase(operation: string, duration: number, metadata?: Record<string, any>): void {
    this.record(`db:${operation}`, duration, 'database', metadata);
  }

  /**
   * Record UI operation performance
   */
  recordUI(component: string, operation: string, duration: number, metadata?: Record<string, any>): void {
    this.record(`ui:${component}:${operation}`, duration, 'ui', metadata);
  }

  /**
   * Record network operation performance
   */
  recordNetwork(endpoint: string, duration: number, metadata?: Record<string, any>): void {
    this.record(`network:${endpoint}`, duration, 'network', metadata);
  }

  /**
   * Record search operation performance
   */
  recordSearch(type: string, term: string, duration: number, resultCount: number): void {
    this.record(`search:${type}`, duration, 'search', {
      term,
      resultCount,
      resultsPerMs: resultCount / duration
    });
  }

  /**
   * Record cache operation performance
   */
  recordCache(operation: 'hit' | 'miss' | 'set' | 'evict', key: string, duration?: number): void {
    this.record(`cache:${operation}`, duration || 0, 'cache', { key });
  }

  /**
   * Get performance metrics
   */
  getMetrics(
    category?: PerformanceMetric['category'],
    timeRange?: { start: Date; end: Date }
  ): PerformanceMetric[] {
    let filtered = this.metrics;

    if (category) {
      filtered = filtered.filter(m => m.category === category);
    }

    if (timeRange) {
      const startTime = timeRange.start.getTime();
      const endTime = timeRange.end.getTime();
      filtered = filtered.filter(m => m.timestamp >= startTime && m.timestamp <= endTime);
    }

    return filtered;
  }

  /**
   * Generate performance report
   */
  generateReport(timeRange?: { start: Date; end: Date }): PerformanceReport {
    const metrics = this.getMetrics(undefined, timeRange);
    
    const categorizedMetrics = {
      database: metrics.filter(m => m.category === 'database'),
      ui: metrics.filter(m => m.category === 'ui'),
      network: metrics.filter(m => m.category === 'network'),
      memory: metrics.filter(m => m.category === 'memory'),
      cache: metrics.filter(m => m.category === 'cache'),
      search: metrics.filter(m => m.category === 'search')
    };

    const totalOperations = metrics.length;
    const averageResponseTime = totalOperations > 0 
      ? metrics.reduce((sum, m) => sum + m.value, 0) / totalOperations 
      : 0;

    const sortedByDuration = [...metrics].sort((a, b) => b.value - a.value);
    const slowestOperations = sortedByDuration.slice(0, 10);
    const fastestOperations = sortedByDuration.slice(-10).reverse();

    const errorCount = metrics.filter(m => m.metadata?.success === false).length;
    const errorRate = totalOperations > 0 ? (errorCount / totalOperations) * 100 : 0;

    const cacheMetrics = categorizedMetrics.cache;
    const cacheHits = cacheMetrics.filter(m => m.name === 'cache:hit').length;
    const cacheMisses = cacheMetrics.filter(m => m.name === 'cache:miss').length;
    const cacheHitRate = (cacheHits + cacheMisses) > 0 
      ? (cacheHits / (cacheHits + cacheMisses)) * 100 
      : 0;

    const recommendations = this.generateRecommendations(categorizedMetrics, {
      averageResponseTime,
      errorRate,
      cacheHitRate
    });

    return {
      timeRange: timeRange || {
        start: new Date(Math.min(...metrics.map(m => m.timestamp))),
        end: new Date(Math.max(...metrics.map(m => m.timestamp)))
      },
      metrics: categorizedMetrics,
      summary: {
        totalOperations,
        averageResponseTime,
        slowestOperations,
        fastestOperations,
        errorRate,
        cacheHitRate
      },
      recommendations
    };
  }

  /**
   * Generate performance recommendations
   */
  private generateRecommendations(
    metrics: PerformanceReport['metrics'],
    summary: { averageResponseTime: number; errorRate: number; cacheHitRate: number }
  ): string[] {
    const recommendations: string[] = [];

    // Database performance
    const dbMetrics = metrics.database;
    const slowDbOps = dbMetrics.filter(m => m.value > 500);
    if (slowDbOps.length > dbMetrics.length * 0.1) {
      recommendations.push('Consider optimizing database queries - 10%+ of operations are slow (>500ms)');
    }

    // Cache performance
    if (summary.cacheHitRate < 70) {
      recommendations.push(`Cache hit rate is low (${summary.cacheHitRate.toFixed(1)}%) - consider increasing cache TTL or size`);
    }

    // Error rate
    if (summary.errorRate > 5) {
      recommendations.push(`High error rate (${summary.errorRate.toFixed(1)}%) - investigate failing operations`);
    }

    // Search performance
    const searchMetrics = metrics.search;
    const slowSearches = searchMetrics.filter(m => m.value > 200);
    if (slowSearches.length > 0) {
      recommendations.push('Consider optimizing search operations - some searches are taking >200ms');
    }

    // UI performance
    const uiMetrics = metrics.ui;
    const slowUIUpdates = uiMetrics.filter(m => m.value > 100);
    if (slowUIUpdates.length > uiMetrics.length * 0.2) {
      recommendations.push('Consider optimizing UI updates - 20%+ of UI operations are slow (>100ms)');
    }

    // Memory usage
    const memoryMetrics = metrics.memory;
    const highMemoryUsage = memoryMetrics.filter(m => m.value > 100); // >100MB
    if (highMemoryUsage.length > 0) {
      recommendations.push('Monitor memory usage - some operations are using significant memory');
    }

    return recommendations;
  }

  /**
   * Clear all metrics
   */
  clear(): void {
    this.metrics = [];
    console.log('📊 Performance metrics cleared');
  }

  /**
   * Get current memory usage
   */
  getMemoryUsage(): Record<string, number> {
    if (typeof window !== 'undefined' && 'performance' in window && 'memory' in window.performance) {
      const memory = (window.performance as any).memory;
      return {
        used: memory.usedJSHeapSize,
        total: memory.totalJSHeapSize,
        limit: memory.jsHeapSizeLimit
      };
    }
    return {};
  }

  /**
   * Start memory monitoring
   */
  private startMemoryMonitoring(): void {
    if (typeof window === 'undefined') return;

    this.memoryMonitorInterval = setInterval(() => {
      const memory = this.getMemoryUsage();
      if (memory.used) {
        this.record('memory:usage', memory.used / (1024 * 1024), 'memory', {
          totalMB: memory.total / (1024 * 1024),
          limitMB: memory.limit / (1024 * 1024),
          usagePercent: (memory.used / memory.total) * 100
        });
      }
    }, this.MEMORY_CHECK_INTERVAL);
  }

  /**
   * Setup Performance Observer for web vitals
   */
  private setupPerformanceObserver(): void {
    if (typeof window === 'undefined' || !('PerformanceObserver' in window)) return;

    try {
      // Observe navigation timing
      const navObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.entryType === 'navigation') {
            const navEntry = entry as PerformanceNavigationTiming;
            this.record('navigation:domContentLoaded', navEntry.domContentLoadedEventEnd - navEntry.domContentLoadedEventStart, 'ui');
            this.record('navigation:load', navEntry.loadEventEnd - navEntry.loadEventStart, 'ui');
          }
        }
      });
      navObserver.observe({ entryTypes: ['navigation'] });

      // Observe paint timing
      const paintObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          this.record(`paint:${entry.name}`, entry.startTime, 'ui');
        }
      });
      paintObserver.observe({ entryTypes: ['paint'] });

      // Observe largest contentful paint
      const lcpObserver = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          this.record('lcp', entry.startTime, 'ui', {
            element: (entry as any).element?.tagName
          });
        }
      });
      lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });

    } catch (error) {
      console.warn('Failed to setup performance observers:', error);
    }
  }

  /**
   * Stop monitoring
   */
  destroy(): void {
    if (this.memoryMonitorInterval) {
      clearInterval(this.memoryMonitorInterval);
    }
  }

  /**
   * Export metrics as CSV
   */
  exportMetrics(): string {
    const headers = ['timestamp', 'name', 'value', 'category', 'metadata'];
    const rows = this.metrics.map(m => [
      new Date(m.timestamp).toISOString(),
      m.name,
      m.value.toString(),
      m.category,
      JSON.stringify(m.metadata || {})
    ]);

    return [headers, ...rows].map(row => row.join(',')).join('\n');
  }
}

/**
 * Performance decorator for methods
 */
export function monitored(category: PerformanceMetric['category']) {
  return function (target: any, propertyName: string, descriptor: PropertyDescriptor) {
    const method = descriptor.value;
    
    descriptor.value = async function (...args: any[]) {
      const methodName = `${target.constructor.name}.${propertyName}`;
      return performanceMonitor.time(methodName, category, () => method.apply(this, args));
    };
    
    return descriptor;
  };
}

/**
 * Performance utilities
 */
export class PerformanceUtils {
  /**
   * Debounce function with performance tracking
   */
  static debounce<T extends (...args: any[]) => any>(
    func: T,
    wait: number,
    name: string
  ): T {
    let timeout: NodeJS.Timeout;
    let callCount = 0;
    
    return ((...args: any[]) => {
      callCount++;
      clearTimeout(timeout);
      
      timeout = setTimeout(() => {
        const endTiming = performanceMonitor.startTiming(`debounced:${name}`, 'ui', {
          callCount,
          waitTime: wait
        });
        
        try {
          func.apply(this, args);
        } finally {
          endTiming();
          callCount = 0;
        }
      }, wait);
    }) as T;
  }

  /**
   * Throttle function with performance tracking
   */
  static throttle<T extends (...args: any[]) => any>(
    func: T,
    limit: number,
    name: string
  ): T {
    let inThrottle: boolean;
    let callCount = 0;
    
    return ((...args: any[]) => {
      callCount++;
      
      if (!inThrottle) {
        const endTiming = performanceMonitor.startTiming(`throttled:${name}`, 'ui', {
          callCount,
          limit
        });
        
        try {
          func.apply(this, args);
        } finally {
          endTiming();
        }
        
        inThrottle = true;
        setTimeout(() => {
          inThrottle = false;
          callCount = 0;
        }, limit);
      }
    }) as T;
  }

  /**
   * Measure component render time
   */
  static measureRender(componentName: string): () => void {
    return performanceMonitor.startTiming(`render:${componentName}`, 'ui');
  }
}

// Global performance monitor instance
export const performanceMonitor = new PerformanceMonitor();

// Cleanup on page unload
if (typeof window !== 'undefined') {
  window.addEventListener('beforeunload', () => {
    performanceMonitor.destroy();
  });
}

console.log('📊 Performance Monitor initialized with comprehensive tracking and optimization recommendations');
