/**
 * Production-safe logging utility
 * Minimizes sensitive information exposure in production environments
 */

// Check if we're in production environment
const isProduction = import.meta.env.MODE === 'production' || 
                    import.meta.env.VITE_APP_ENV === 'production' ||
                    (typeof window !== 'undefined' && window.location.hostname !== 'localhost');

export enum LogLevel {
  ERROR = 'error',
  WARN = 'warn', 
  INFO = 'info',
  DEBUG = 'debug'
}

interface LogContext {
  [key: string]: string | number | boolean | string[] | number[] | undefined;
}

class Logger {
  private shouldLog(level: LogLevel): boolean {
    if (isProduction) {
      // In production, only log errors and warnings
      return level === LogLevel.ERROR || level === LogLevel.WARN;
    }
    return true; // Log everything in development
  }

  private sanitizeForProduction(message: string, context?: LogContext): { message: string; context?: LogContext } {
    if (!isProduction) {
      return { message, context };
    }

    // Remove sensitive information in production
    const sanitizedMessage = message
      .replace(/ticker.*?->/gi, 'company mapping')
      .replace(/\b[A-Z]{2,5}\b/g, '[TICKER]') // Replace potential ticker symbols
      .replace(/company.*?mapping.*?:/gi, 'company mapping:')
      .replace(/found.*?companies?.*?in.*?sector/gi, 'found companies in sector')
      .replace(/\b\d+ companies?\b/g, '[N] companies')
      .replace(/project.*?id.*?:/gi, 'project:')
      .replace(/user.*?id.*?:/gi, 'user:');

    // Remove sensitive context in production
    const sanitizedContext = context ? {
      ...context,
      // Remove specific company/ticker data
      ticker: context.ticker ? '[REDACTED]' : undefined,
      companyName: context.companyName ? '[REDACTED]' : undefined,
      companies: context.companies ? `[${Array.isArray(context.companies) ? context.companies.length : 'N'}] companies` : undefined,
      mappings: context.mappings ? `[${Array.isArray(context.mappings) ? context.mappings.length : 'N'}] mappings` : undefined
    } : undefined;

    return { message: sanitizedMessage, context: sanitizedContext };
  }

  error(message: string, context?: LogContext): void {
    if (!this.shouldLog(LogLevel.ERROR)) return;
    
    const { message: sanitizedMessage, context: sanitizedContext } = this.sanitizeForProduction(message, context);
    
    if (sanitizedContext) {
      console.error(`❌ ${sanitizedMessage}`, sanitizedContext);
    } else {
      console.error(`❌ ${sanitizedMessage}`);
    }
  }

  warn(message: string, context?: LogContext): void {
    if (!this.shouldLog(LogLevel.WARN)) return;
    
    const { message: sanitizedMessage, context: sanitizedContext } = this.sanitizeForProduction(message, context);
    
    if (sanitizedContext) {
      console.warn(`⚠️ ${sanitizedMessage}`, sanitizedContext);
    } else {
      console.warn(`⚠️ ${sanitizedMessage}`);
    }
  }

  info(message: string, context?: LogContext): void {
    if (!this.shouldLog(LogLevel.INFO)) return;
    
    const { message: sanitizedMessage, context: sanitizedContext } = this.sanitizeForProduction(message, context);
    
    if (sanitizedContext) {
      console.log(`ℹ️ ${sanitizedMessage}`, sanitizedContext);
    } else {
      console.log(`ℹ️ ${sanitizedMessage}`);
    }
  }

  debug(message: string, context?: LogContext): void {
    if (!this.shouldLog(LogLevel.DEBUG)) return;
    
    const { message: sanitizedMessage, context: sanitizedContext } = this.sanitizeForProduction(message, context);
    
    if (sanitizedContext) {
      console.log(`🔍 ${sanitizedMessage}`, sanitizedContext);
    } else {
      console.log(`🔍 ${sanitizedMessage}`);
    }
  }

  // Activation-specific logging
  activation(message: string, context?: LogContext): void {
    if (!this.shouldLog(LogLevel.INFO)) return;
    
    const { message: sanitizedMessage, context: sanitizedContext } = this.sanitizeForProduction(message, context);
    
    if (sanitizedContext) {
      console.log(`🚀 ${sanitizedMessage}`, sanitizedContext);
    } else {
      console.log(`🚀 ${sanitizedMessage}`);
    }
  }
}

// Export singleton instance
export const logger = new Logger();

// Export convenience functions
export const logError = (message: string, context?: LogContext) => logger.error(message, context);
export const logWarn = (message: string, context?: LogContext) => logger.warn(message, context);
export const logInfo = (message: string, context?: LogContext) => logger.info(message, context);
export const logDebug = (message: string, context?: LogContext) => logger.debug(message, context);
export const logActivation = (message: string, context?: LogContext) => logger.activation(message, context);
