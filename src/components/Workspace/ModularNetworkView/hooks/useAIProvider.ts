import { useState, useCallback, useEffect, useMemo } from 'react';
import { AIProvider, AIProviderConfig, UseAIProviderReturn } from '../types';

// AI Provider configurations
const AI_PROVIDERS: Record<AIProvider, AIProviderConfig> = {
  openai: {
    name: 'OpenAI GPT-4.1/4o',
    description: 'Latest OpenAI models with web search capabilities (auto-fallback)',
    hasWebSearch: true,
    keyPrefix: 'sk-'
  },
  claude: {
    name: 'Claude 3.5 Sonnet',
    description: 'Excellent for analysis, writing, and complex reasoning',
    hasWebSearch: false,
    keyPrefix: 'sk-ant-'
  },
  perplexity: {
    name: 'Perplexity AI',
    description: 'Real-time web search and current information',
    hasWebSearch: true,
    keyPrefix: 'pplx-'
  },
  gemini: {
    name: 'Google Gemini 2.5 Flash',
    description: 'Google\'s latest model with web search capabilities',
    hasWebSearch: true,
    keyPrefix: 'AIza'
  }
};

export const useAIProvider = (): UseAIProviderReturn => {
  const [selectedProvider, setSelectedProvider] = useState<AIProvider>('openai');
  const [apiKeys, setApiKeys] = useState<Record<string, string>>(() => {
    // Load saved API keys from localStorage
    const savedKeys: Record<string, string> = {};
    savedKeys.openai = localStorage.getItem('openai_api_key') || 
                     import.meta.env.VITE_OPENAI_API_KEY || 
                     import.meta.env.REACT_APP_OPENAI_API_KEY || '';
    savedKeys.claude = localStorage.getItem('claude_api_key') || '';
    savedKeys.perplexity = localStorage.getItem('perplexity_api_key') || '';
    savedKeys.gemini = localStorage.getItem('gemini_api_key') || '';
    return savedKeys;
  });

  // Get current API key for selected provider
  const currentApiKey = useMemo(() => 
    apiKeys[selectedProvider] || '', [apiKeys, selectedProvider]);

  // Function to refresh API keys from localStorage
  const refreshApiKeys = useCallback(() => {
    const savedKeys: Record<string, string> = {};
    savedKeys.openai = localStorage.getItem('openai_api_key') || 
                      import.meta.env.VITE_OPENAI_API_KEY || 
                      import.meta.env.REACT_APP_OPENAI_API_KEY || '';
    savedKeys.claude = localStorage.getItem('claude_api_key') || '';
    savedKeys.perplexity = localStorage.getItem('perplexity_api_key') || '';
    savedKeys.gemini = localStorage.getItem('gemini_api_key') || '';
    setApiKeys(savedKeys);
  }, []);

  // Validate API key format for a provider
  const validateApiKey = useCallback((provider: AIProvider, key: string): boolean => {
    const expectedPrefix = AI_PROVIDERS[provider].keyPrefix;
    return key.startsWith(expectedPrefix);
  }, []);

  // Listen for localStorage changes to refresh API keys
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key && e.key.endsWith('_api_key')) {
        refreshApiKeys();
      }
    };
    
    window.addEventListener('storage', handleStorageChange);
    
    // Also listen for custom events (for same-tab updates)
    const handleApiKeyUpdate = () => {
      refreshApiKeys();
    };
    
    window.addEventListener('apiKeyUpdated', handleApiKeyUpdate);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('apiKeyUpdated', handleApiKeyUpdate);
    };
  }, [refreshApiKeys]);

  // Update API keys when they change
  const updateApiKey = useCallback((provider: AIProvider, key: string) => {
    // Save to localStorage
    localStorage.setItem(`${provider}_api_key`, key);
    
    // Update state
    setApiKeys(prev => ({
      ...prev,
      [provider]: key
    }));

    // Dispatch custom event for same-tab updates
    window.dispatchEvent(new CustomEvent('apiKeyUpdated', {
      detail: { provider, hasKey: !!key }
    }));
  }, []);

  return {
    selectedProvider,
    apiKeys,
    currentApiKey,
    providers: AI_PROVIDERS,
    setSelectedProvider,
    refreshApiKeys,
    validateApiKey,
    updateApiKey,
  };
};
