/**
 * Performance monitoring utilities
 */

// Configuration
const PERFORMANCE_LOG_SIZE = 100;
const PERFORMANCE_STORAGE_KEY = 'typing-bulb-performance-log';

// Performance entry structure
interface PerformanceEntry {
  operation: string;
  startTime: number;
  endTime: number;
  duration: number;
  timestamp: string;
  metadata?: Record<string, any>;
}

class PerformanceMonitor {
  private performanceLog: PerformanceEntry[] = [];
  private activeOperations: Map<string, number> = new Map();
  private initialized = false;

  constructor() {
    this.loadPerformanceLog();
  }

  /**
   * Initialize the performance monitor
   */
  initialize() {
    if (this.initialized) return;
    
    // Load existing performance log
    this.loadPerformanceLog();
    
    this.initialized = true;
    console.log('Performance monitor initialized');
  }

  /**
   * Start timing an operation
   */
  startOperation(operation: string, metadata?: Record<string, any>): string {
    const id = `${operation}_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    this.activeOperations.set(id, performance.now());
    return id;
  }

  /**
   * End timing an operation and log the result
   */
  endOperation(id: string, additionalMetadata?: Record<string, any>): PerformanceEntry | null {
    const startTime = this.activeOperations.get(id);
    if (startTime === undefined) {
      console.warn(`No active operation found with id: ${id}`);
      return null;
    }
    
    const endTime = performance.now();
    const duration = endTime - startTime;
    const operation = id.split('_')[0];
    
    const entry: PerformanceEntry = {
      operation,
      startTime,
      endTime,
      duration,
      timestamp: new Date().toISOString(),
      metadata: additionalMetadata
    };
    
    this.performanceLog.push(entry);
    this.activeOperations.delete(id);
    
    // Trim log if it gets too large
    if (this.performanceLog.length > PERFORMANCE_LOG_SIZE) {
      this.performanceLog = this.performanceLog.slice(-PERFORMANCE_LOG_SIZE);
    }
    
    // Save to localStorage
    this.savePerformanceLog();
    
    return entry;
  }

  /**
   * Measure the execution time of a function
   */
  measure<T>(operation: string, fn: () => T, metadata?: Record<string, any>): T {
    const id = this.startOperation(operation, metadata);
    try {
      const result = fn();
      this.endOperation(id);
      return result;
    } catch (error) {
      this.endOperation(id, { error: error instanceof Error ? error.message : 'Unknown error' });
      throw error;
    }
  }

  /**
   * Measure the execution time of an async function
   */
  async measureAsync<T>(operation: string, fn: () => Promise<T>, metadata?: Record<string, any>): Promise<T> {
    const id = this.startOperation(operation, metadata);
    try {
      const result = await fn();
      this.endOperation(id);
      return result;
    } catch (error) {
      this.endOperation(id, { error: error instanceof Error ? error.message : 'Unknown error' });
      throw error;
    }
  }

  /**
   * Load performance log from localStorage
   */
  private loadPerformanceLog() {
    try {
      const savedLog = localStorage.getItem(PERFORMANCE_STORAGE_KEY);
      if (savedLog) {
        this.performanceLog = JSON.parse(savedLog);
      }
    } catch (error) {
      console.error('Failed to load performance log:', error);
      this.performanceLog = [];
    }
  }

  /**
   * Save performance log to localStorage
   */
  private savePerformanceLog() {
    try {
      localStorage.setItem(PERFORMANCE_STORAGE_KEY, JSON.stringify(this.performanceLog));
    } catch (error) {
      console.error('Failed to save performance log:', error);
      
      // If storage is full, trim the log and try again
      if (error instanceof DOMException && 
          (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED')) {
        this.performanceLog = this.performanceLog.slice(-50); // Keep only the most recent 50 entries
        try {
          localStorage.setItem(PERFORMANCE_STORAGE_KEY, JSON.stringify(this.performanceLog));
        } catch (retryError) {
          console.error('Failed to save performance log even after reducing size:', retryError);
        }
      }
    }
  }

  /**
   * Get the performance log
   */
  getPerformanceLog(): PerformanceEntry[] {
    return [...this.performanceLog];
  }

  /**
   * Clear the performance log
   */
  clearPerformanceLog() {
    this.performanceLog = [];
    localStorage.removeItem(PERFORMANCE_STORAGE_KEY);
  }

  /**
   * Get performance statistics
   */
  getStatistics() {
    const operations = new Map<string, PerformanceEntry[]>();
    
    // Group by operation
    this.performanceLog.forEach(entry => {
      if (!operations.has(entry.operation)) {
        operations.set(entry.operation, []);
      }
      operations.get(entry.operation)!.push(entry);
    });
    
    // Calculate statistics for each operation
    const stats = Array.from(operations.entries()).map(([operation, entries]) => {
      const durations = entries.map(entry => entry.duration);
      const total = durations.reduce((sum, duration) => sum + duration, 0);
      const average = total / durations.length;
      const min = Math.min(...durations);
      const max = Math.max(...durations);
      
      return {
        operation,
        count: entries.length,
        average,
        min,
        max,
        total
      };
    });
    
    return stats;
  }
}

export const performanceMonitor = new PerformanceMonitor();

// Initialize on import
performanceMonitor.initialize();

/**
 * Decorator for measuring method performance
 */
export function measure(target: any, propertyKey: string, descriptor: PropertyDescriptor) {
  const originalMethod = descriptor.value;
  
  descriptor.value = function(...args: any[]) {
    return performanceMonitor.measure(
      `${target.constructor.name}.${propertyKey}`,
      () => originalMethod.apply(this, args),
      { args }
    );
  };
  
  return descriptor;
}

/**
 * Decorator for measuring async method performance
 */
export function measureAsync(target: any, propertyKey: string, descriptor: PropertyDescriptor) {
  const originalMethod = descriptor.value;
  
  descriptor.value = async function(...args: any[]) {
    return performanceMonitor.measureAsync(
      `${target.constructor.name}.${propertyKey}`,
      () => originalMethod.apply(this, args),
      { args }
    );
  };
  
  return descriptor;
}