// NetworkView Helper Functions

import { TokenLimit, AIProvider, ViewMode } from '../types/networkView.types';
import { TOKEN_LIMITS, AI_PROVIDERS, STORAGE_KEYS, VALIDATION } from './constants';

// Token Limit Helpers
export const getTokenLimitValue = (limit: TokenLimit): number => {
  return TOKEN_LIMITS[limit];
};

export const getTokenLimitLabel = (limit: TokenLimit): string => {
  const labels = {
    quick: 'Quick',
    detailed: 'Detailed',
    comprehensive: 'Comprehensive',
  };
  return labels[limit];
};

export const getTokenLimitDescription = (limit: TokenLimit): string => {
  const descriptions = {
    quick: 'Fast responses (1000 tokens)',
    detailed: 'Balanced responses (2000 tokens)',
    comprehensive: 'Detailed analysis (3000 tokens)',
  };
  return descriptions[limit];
};

// AI Provider Helpers
export const getProviderConfig = (provider: AIProvider) => {
  return AI_PROVIDERS[provider];
};

export const getProviderName = (provider: AIProvider): string => {
  return AI_PROVIDERS[provider]?.name || provider;
};

export const getProviderIcon = (provider: AIProvider): string => {
  return AI_PROVIDERS[provider]?.icon || '🤖';
};

export const calculateTokenCost = (tokens: number, provider: AIProvider): number => {
  const config = AI_PROVIDERS[provider];
  return config ? tokens * config.costPerToken : 0;
};

// Local Storage Helpers
export const saveToStorage = <T>(key: string, value: T): void => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn('Failed to save to localStorage:', error);
  }
};

export const loadFromStorage = <T>(key: string, defaultValue: T): T => {
  try {
    const item = localStorage.getItem(key);
    return item ? JSON.parse(item) : defaultValue;
  } catch (error) {
    console.warn('Failed to load from localStorage:', error);
    return defaultValue;
  }
};

export const removeFromStorage = (key: string): void => {
  try {
    localStorage.removeItem(key);
  } catch (error) {
    console.warn('Failed to remove from localStorage:', error);
  }
};

// Validation Helpers
export const validateKeyword = (keyword: string): string | null => {
  if (!keyword || keyword.trim().length === 0) {
    return 'Keyword is required';
  }
  
  if (keyword.length < VALIDATION.KEYWORD.MIN_LENGTH) {
    return `Keyword must be at least ${VALIDATION.KEYWORD.MIN_LENGTH} character`;
  }
  
  if (keyword.length > VALIDATION.KEYWORD.MAX_LENGTH) {
    return `Keyword must be less than ${VALIDATION.KEYWORD.MAX_LENGTH} characters`;
  }
  
  if (!VALIDATION.KEYWORD.PATTERN.test(keyword)) {
    return 'Keyword contains invalid characters';
  }
  
  return null;
};

export const validateApiKey = (apiKey: string): string | null => {
  if (!apiKey || apiKey.trim().length === 0) {
    return 'API key is required';
  }
  
  if (apiKey.length < VALIDATION.API_KEY.MIN_LENGTH) {
    return 'API key is too short';
  }
  
  if (apiKey.length > VALIDATION.API_KEY.MAX_LENGTH) {
    return 'API key is too long';
  }
  
  return null;
};

export const validateZoomLevel = (zoom: number): string | null => {
  if (zoom < VALIDATION.ZOOM.MIN) {
    return `Zoom level must be at least ${VALIDATION.ZOOM.MIN}`;
  }
  
  if (zoom > VALIDATION.ZOOM.MAX) {
    return `Zoom level must be at most ${VALIDATION.ZOOM.MAX}`;
  }
  
  return null;
};

// Formatting Helpers
export const formatTokenCount = (tokens: number): string => {
  if (tokens < 1000) {
    return `${tokens} tokens`;
  }
  return `${(tokens / 1000).toFixed(1)}K tokens`;
};

export const formatCost = (cost: number): string => {
  if (cost < 0.01) {
    return `$${(cost * 1000).toFixed(2)}m`;
  }
  return `$${cost.toFixed(4)}`;
};

export const formatDuration = (ms: number): string => {
  if (ms < 1000) {
    return `${ms}ms`;
  }
  return `${(ms / 1000).toFixed(1)}s`;
};

export const formatPercentage = (value: number): string => {
  return `${Math.round(value * 100)}%`;
};

// Debounce Helper
export const debounce = <T extends (...args: any[]) => any>(
  func: T,
  delay: number
): ((...args: Parameters<T>) => void) => {
  let timeoutId: NodeJS.Timeout;
  
  return (...args: Parameters<T>) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
};

// Throttle Helper
export const throttle = <T extends (...args: any[]) => any>(
  func: T,
  delay: number
): ((...args: Parameters<T>) => void) => {
  let lastCall = 0;
  
  return (...args: Parameters<T>) => {
    const now = Date.now();
    if (now - lastCall >= delay) {
      lastCall = now;
      func(...args);
    }
  };
};

// DOM Helpers
export const copyToClipboard = async (text: string): Promise<boolean> => {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    // Fallback for older browsers
    const textArea = document.createElement('textarea');
    textArea.value = text;
    document.body.appendChild(textArea);
    textArea.select();
    const success = document.execCommand('copy');
    document.body.removeChild(textArea);
    return success;
  }
};

export const downloadAsFile = (content: string, filename: string, mimeType = 'text/plain'): void => {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export const getElementSize = (element: HTMLElement): { width: number; height: number } => {
  const rect = element.getBoundingClientRect();
  return {
    width: rect.width,
    height: rect.height,
  };
};

// Responsive Helpers
export const getBreakpoint = (width: number): 'mobile' | 'tablet' | 'desktop' | 'wide' => {
  if (width < 768) return 'mobile';
  if (width < 1024) return 'tablet';
  if (width < 1440) return 'desktop';
  return 'wide';
};

export const isMobile = (width: number): boolean => width < 768;
export const isTablet = (width: number): boolean => width >= 768 && width < 1024;
export const isDesktop = (width: number): boolean => width >= 1024;

// Color Helpers
export const hexToRgb = (hex: string): { r: number; g: number; b: number } | null => {
  const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
  return result
    ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16),
      }
    : null;
};

export const rgbToHex = (r: number, g: number, b: number): string => {
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
};

export const adjustOpacity = (color: string, opacity: number): string => {
  const rgb = hexToRgb(color);
  return rgb ? `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${opacity})` : color;
};

// Array Helpers
export const uniqueBy = <T>(array: T[], key: keyof T): T[] => {
  const seen = new Set();
  return array.filter(item => {
    const value = item[key];
    if (seen.has(value)) {
      return false;
    }
    seen.add(value);
    return true;
  });
};

export const groupBy = <T>(array: T[], key: keyof T): Record<string, T[]> => {
  return array.reduce((groups, item) => {
    const value = String(item[key]);
    groups[value] = groups[value] || [];
    groups[value].push(item);
    return groups;
  }, {} as Record<string, T[]>);
};

// Object Helpers
export const deepMerge = <T extends Record<string, any>>(target: T, source: Partial<T>): T => {
  const result = { ...target };
  
  for (const key in source) {
    if (source[key] && typeof source[key] === 'object' && !Array.isArray(source[key])) {
      result[key] = deepMerge(result[key] || {}, source[key]);
    } else {
      result[key] = source[key] as T[Extract<keyof T, string>];
    }
  }
  
  return result;
};

export const omit = <T extends Record<string, any>, K extends keyof T>(
  obj: T,
  keys: K[]
): Omit<T, K> => {
  const result = { ...obj };
  keys.forEach(key => delete result[key]);
  return result;
};

export const pick = <T extends Record<string, any>, K extends keyof T>(
  obj: T,
  keys: K[]
): Pick<T, K> => {
  const result = {} as Pick<T, K>;
  keys.forEach(key => {
    if (key in obj) {
      result[key] = obj[key];
    }
  });
  return result;
};

// Error Helpers
export const createError = (message: string, code?: string, details?: any): Error => {
  const error = new Error(message);
  (error as any).code = code;
  (error as any).details = details;
  return error;
};

export const isNetworkError = (error: any): boolean => {
  return error?.code === 'NETWORK_ERROR' || error?.message?.includes('network');
};

export const isRateLimitError = (error: any): boolean => {
  return error?.code === 'RATE_LIMIT_EXCEEDED' || error?.status === 429;
};

// Performance Helpers
export const measurePerformance = <T>(fn: () => T, label?: string): T => {
  const start = performance.now();
  const result = fn();
  const end = performance.now();
  
  if (label) {
    console.log(`${label}: ${end - start}ms`);
  }
  
  return result;
};

export const createLRUCache = <K, V>(maxSize: number) => {
  const cache = new Map<K, V>();
  
  return {
    get: (key: K): V | undefined => {
      if (cache.has(key)) {
        const value = cache.get(key)!;
        cache.delete(key);
        cache.set(key, value);
        return value;
      }
      return undefined;
    },
    set: (key: K, value: V): void => {
      if (cache.has(key)) {
        cache.delete(key);
      } else if (cache.size >= maxSize) {
        const firstKey = cache.keys().next().value;
        cache.delete(firstKey);
      }
      cache.set(key, value);
    },
    clear: (): void => {
      cache.clear();
    },
    size: (): number => {
      return cache.size;
    },
  };
};
