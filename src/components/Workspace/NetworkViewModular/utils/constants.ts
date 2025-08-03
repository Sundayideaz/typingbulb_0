// NetworkView Constants

import { TokenLimitConfig, AIProviderConfig } from '../types/ai.types';
import { ViewMode, TokenLimit, AIProvider } from '../types/networkView.types';

// Token Limits Configuration
export const TOKEN_LIMITS: TokenLimitConfig = {
  quick: 1000,
  detailed: 2000,
  comprehensive: 3000,
};

// AI Provider Configurations
export const AI_PROVIDERS: AIProviderConfig = {
  openai: {
    id: 'openai',
    name: 'OpenAI GPT-4',
    icon: '🤖',
    baseUrl: 'https://api.openai.com/v1',
    models: ['gpt-4o', 'gpt-4', 'gpt-3.5-turbo'],
    maxTokens: 4096,
    costPerToken: 0.00003,
  },
  claude: {
    id: 'claude',
    name: 'Claude 3.5 Sonnet',
    icon: '🧠',
    baseUrl: 'https://api.anthropic.com/v1',
    models: ['claude-3-5-sonnet-20241022'],
    maxTokens: 4096,
    costPerToken: 0.00003,
  },
  perplexity: {
    id: 'perplexity',
    name: 'Perplexity AI',
    icon: '🔍',
    baseUrl: 'https://api.perplexity.ai',
    models: ['llama-3.1-sonar-small-128k-online'],
    maxTokens: 4096,
    costPerToken: 0.0000002,
  },
  gemini: {
    id: 'gemini',
    name: 'Google Gemini',
    icon: '💎',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    models: ['gemini-1.5-pro'],
    maxTokens: 4096,
    costPerToken: 0.0000125,
  },
};

// Default Values
export const DEFAULT_VALUES = {
  MODE: 'interactive' as ViewMode,
  TOKEN_LIMIT: 'detailed' as TokenLimit,
  AI_PROVIDER: 'openai' as AIProvider,
  ZOOM_LEVEL: 1.0,
  SHOW_INACTIVE: true,
  SHOW_LABELS: true,
  ACTIVATION_MODE: 'single' as 'single' | 'multiple',
  AI_PANEL_WIDTH: 480,
  CONTROLS_PANEL_WIDTH: 320,
  DEBOUNCE_DELAY: 300,
  ANIMATION_DURATION: 200,
};

// UI Constants
export const UI_CONSTANTS = {
  BREAKPOINTS: {
    MOBILE: 768,
    TABLET: 1024,
    DESKTOP: 1440,
  },
  PANEL_SIZES: {
    MIN_WIDTH: 280,
    MAX_WIDTH: 600,
    DEFAULT_WIDTH: 400,
  },
  TOUCH_TARGETS: {
    MIN_SIZE: 44,
    RECOMMENDED_SIZE: 48,
  },
  Z_INDEX: {
    DROPDOWN: 1000,
    MODAL: 1050,
    TOOLTIP: 1100,
    NOTIFICATION: 1150,
  },
};

// Animation Constants
export const ANIMATIONS = {
  DURATION: {
    FAST: 150,
    NORMAL: 200,
    SLOW: 300,
  },
  EASING: {
    EASE_IN: 'cubic-bezier(0.4, 0, 1, 1)',
    EASE_OUT: 'cubic-bezier(0, 0, 0.2, 1)',
    EASE_IN_OUT: 'cubic-bezier(0.4, 0, 0.2, 1)',
  },
};

// Color Palette
export const COLORS = {
  PRIMARY: {
    50: '#eff6ff',
    100: '#dbeafe',
    500: '#3b82f6',
    600: '#2563eb',
    700: '#1d4ed8',
    900: '#1e3a8a',
  },
  SECONDARY: {
    50: '#f8fafc',
    100: '#f1f5f9',
    500: '#64748b',
    600: '#475569',
    700: '#334155',
    900: '#0f172a',
  },
  SUCCESS: {
    50: '#f0fdf4',
    500: '#22c55e',
    600: '#16a34a',
  },
  WARNING: {
    50: '#fffbeb',
    500: '#f59e0b',
    600: '#d97706',
  },
  ERROR: {
    50: '#fef2f2',
    500: '#ef4444',
    600: '#dc2626',
  },
};

// Keyboard Shortcuts
export const KEYBOARD_SHORTCUTS = {
  TOGGLE_AI_PANEL: 'cmd+k',
  TOGGLE_CONTROLS: 'cmd+/',
  ZOOM_IN: 'cmd+=',
  ZOOM_OUT: 'cmd+-',
  RESET_ZOOM: 'cmd+0',
  SEARCH: 'cmd+f',
  SAVE: 'cmd+s',
  EXPORT: 'cmd+e',
};

// Local Storage Keys
export const STORAGE_KEYS = {
  TOKEN_LIMIT: 'networkview_token_limit',
  AI_PROVIDER: 'networkview_ai_provider',
  PANEL_WIDTHS: 'networkview_panel_widths',
  UI_PREFERENCES: 'networkview_ui_preferences',
  API_KEYS: 'networkview_api_keys',
  THEME: 'networkview_theme',
};

// API Endpoints
export const API_ENDPOINTS = {
  OPENAI: {
    CHAT: '/chat/completions',
    MODELS: '/models',
  },
  CLAUDE: {
    MESSAGES: '/messages',
  },
  PERPLEXITY: {
    CHAT: '/chat/completions',
  },
  GEMINI: {
    GENERATE: '/models/gemini-1.5-pro:generateContent',
  },
};

// Error Messages
export const ERROR_MESSAGES = {
  INVALID_API_KEY: 'Invalid API key. Please check your configuration.',
  RATE_LIMIT_EXCEEDED: 'Rate limit exceeded. Please try again later.',
  NETWORK_ERROR: 'Network error. Please check your connection.',
  TIMEOUT: 'Request timed out. Please try again.',
  UNKNOWN_ERROR: 'An unexpected error occurred.',
  MISSING_KEYWORD: 'Please enter a keyword to activate.',
  INVALID_TOKEN_LIMIT: 'Invalid token limit selected.',
  PROVIDER_NOT_CONFIGURED: 'AI provider not configured. Please add your API key.',
};

// Success Messages
export const SUCCESS_MESSAGES = {
  NETWORK_ACTIVATED: 'Network successfully activated.',
  PROMPT_COPIED: 'Prompt copied to clipboard.',
  SETTINGS_SAVED: 'Settings saved successfully.',
  EXPORT_COMPLETE: 'Network data exported successfully.',
};

// Validation Rules
export const VALIDATION = {
  KEYWORD: {
    MIN_LENGTH: 1,
    MAX_LENGTH: 100,
    PATTERN: /^[a-zA-Z0-9\s\-_]+$/,
  },
  API_KEY: {
    MIN_LENGTH: 10,
    MAX_LENGTH: 200,
  },
  ZOOM: {
    MIN: 0.1,
    MAX: 3.0,
    STEP: 0.1,
  },
  PANEL_WIDTH: {
    MIN: 280,
    MAX: 800,
  },
};

// Feature Flags
export const FEATURES = {
  ENABLE_VOICE_INPUT: false,
  ENABLE_KEYBOARD_SHORTCUTS: true,
  ENABLE_ANALYTICS: true,
  ENABLE_OFFLINE_MODE: false,
  ENABLE_COLLABORATION: false,
  ENABLE_EXPORT: true,
  ENABLE_THEMES: true,
};

// Performance Settings
export const PERFORMANCE = {
  DEBOUNCE_DELAY: 300,
  THROTTLE_DELAY: 100,
  MAX_HISTORY_ITEMS: 50,
  MAX_CACHE_SIZE: 100,
  LAZY_LOAD_THRESHOLD: 0.1,
};

// Accessibility
export const A11Y = {
  FOCUS_VISIBLE_OUTLINE: '2px solid #3b82f6',
  SCREEN_READER_ONLY: 'sr-only',
  HIGH_CONTRAST_RATIO: 4.5,
  REDUCED_MOTION_QUERY: '(prefers-reduced-motion: reduce)',
};
