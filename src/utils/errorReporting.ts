/**
 * Error reporting utility for capturing and handling errors
 */

// Configuration
const MAX_ERRORS = 100;
const ERROR_STORAGE_KEY = 'typing-bulb-error-log';

// Error log structure
interface ErrorLog {
  timestamp: string;
  message: string;
  stack?: string;
  componentStack?: string;
  url: string;
  userAgent: string;
  additionalInfo?: Record<string, any>;
}

class ErrorReporter {
  private errorLog: ErrorLog[] = [];
  private initialized = false;

  constructor() {
    this.loadErrorLog();
  }

  /**
   * Initialize the error reporter
   */
  initialize() {
    if (this.initialized) return;
    
    // Load existing errors
    this.loadErrorLog();
    
    // Set up global error handlers
    this.setupGlobalHandlers();
    
    this.initialized = true;
    console.log('Error reporter initialized');
  }

  /**
   * Set up global error handlers
   */
  private setupGlobalHandlers() {
    // This is just for logging - the actual handlers are in GlobalErrorHandler.tsx
    console.log('Global error handlers configured');
  }

  /**
   * Capture and log an error
   */
  captureError(error: Error, componentStack?: string, additionalInfo?: Record<string, any>) {
    const errorLog: ErrorLog = {
      timestamp: new Date().toISOString(),
      message: error.message || 'Unknown error',
      stack: error.stack,
      componentStack,
      url: window.location.href,
      userAgent: navigator.userAgent,
      additionalInfo
    };

    this.errorLog.push(errorLog);
    
    // Trim log if it gets too large
    if (this.errorLog.length > MAX_ERRORS) {
      this.errorLog = this.errorLog.slice(-MAX_ERRORS);
    }
    
    // Save to localStorage
    this.saveErrorLog();
    
    // Log to console
    console.error('Error captured:', error, {
      componentStack,
      additionalInfo
    });
  }

  /**
   * Load error log from localStorage
   */
  private loadErrorLog() {
    try {
      const savedLog = localStorage.getItem(ERROR_STORAGE_KEY);
      if (savedLog) {
        this.errorLog = JSON.parse(savedLog);
      }
    } catch (error) {
      console.error('Failed to load error log:', error);
      this.errorLog = [];
    }
  }

  /**
   * Save error log to localStorage
   */
  private saveErrorLog() {
    try {
      localStorage.setItem(ERROR_STORAGE_KEY, JSON.stringify(this.errorLog));
    } catch (error) {
      console.error('Failed to save error log:', error);
      
      // If storage is full, trim the log and try again
      if (error instanceof DOMException && 
          (error.name === 'QuotaExceededError' || error.name === 'NS_ERROR_DOM_QUOTA_REACHED')) {
        this.errorLog = this.errorLog.slice(-50); // Keep only the most recent 50 errors
        try {
          localStorage.setItem(ERROR_STORAGE_KEY, JSON.stringify(this.errorLog));
        } catch (retryError) {
          console.error('Failed to save error log even after reducing size:', retryError);
        }
      }
    }
  }

  /**
   * Get the error log
   */
  getErrorLog(): ErrorLog[] {
    return [...this.errorLog];
  }

  /**
   * Clear the error log
   */
  clearErrorLog() {
    this.errorLog = [];
    localStorage.removeItem(ERROR_STORAGE_KEY);
  }
}

export const errorReporter = new ErrorReporter();

// Initialize on import
errorReporter.initialize();

/**
 * Utility function to safely execute code and catch errors
 */
export function safeExecute<T>(fn: () => T, fallback: T, errorMessage = 'Operation failed'): T {
  try {
    return fn();
  } catch (error) {
    errorReporter.captureError(
      error instanceof Error ? error : new Error(errorMessage),
      undefined,
      { operation: fn.name || 'anonymous function' }
    );
    return fallback;
  }
}

/**
 * Utility function to safely execute async code and catch errors
 */
export async function safeExecuteAsync<T>(
  fn: () => Promise<T>,
  fallback: T,
  errorMessage = 'Async operation failed'
): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    errorReporter.captureError(
      error instanceof Error ? error : new Error(errorMessage),
      undefined,
      { operation: fn.name || 'anonymous async function' }
    );
    return fallback;
  }
}