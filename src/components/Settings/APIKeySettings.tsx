import React, { useState, useEffect, useMemo } from 'react';
import { X, Key, Check, AlertCircle, Globe, Zap } from 'lucide-react';

interface AIProvider {
  name: string;
  description: string;
  hasWebSearch: boolean;
  keyPrefix: string;
  placeholder: string;
}

interface APIKeySettingsProps {
  isOpen: boolean;
  onClose: () => void;
}

const APIKeySettings: React.FC<APIKeySettingsProps> = ({ isOpen, onClose }) => {
  const [apiKeys, setApiKeys] = useState<Record<string, string>>({});
  const [savedKeys, setSavedKeys] = useState<Record<string, boolean>>({});
  const [justSaved, setJustSaved] = useState<Record<string, boolean>>({});
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});

  // AI Provider configurations
  const aiProviders: Record<string, AIProvider> = useMemo(() => ({
    openai: {
      name: 'OpenAI GPT-4.1/4o',
      description: 'Latest OpenAI models with web search capabilities',
      hasWebSearch: true,
      keyPrefix: 'sk-',
      placeholder: 'sk-...'
    },
    claude: {
      name: 'Claude 3.5 Sonnet',
      description: 'Excellent for analysis, writing, and complex reasoning',
      hasWebSearch: false,
      keyPrefix: 'sk-ant-',
      placeholder: 'sk-ant-...'
    },
    perplexity: {
      name: 'Perplexity AI',
      description: 'Real-time web search and current information',
      hasWebSearch: true,
      keyPrefix: 'pplx-',
      placeholder: 'pplx-...'
    },
    gemini: {
      name: 'Google Gemini 2.5 Flash',
      description: 'Google\'s latest model with web search capabilities',
      hasWebSearch: true,
      keyPrefix: 'AIza',
      placeholder: 'AIza...'
    }
  }), []);

  // Load saved API keys on component mount
  useEffect(() => {
    const loadedKeys: Record<string, string> = {};
    const keyStatus: Record<string, boolean> = {};
    
    Object.keys(aiProviders).forEach(provider => {
      const savedKey = localStorage.getItem(`${provider}_api_key`) || '';
      loadedKeys[provider] = savedKey;
      keyStatus[provider] = !!savedKey;
    });
    
    setApiKeys(loadedKeys);
    setSavedKeys(keyStatus);
  }, [aiProviders]);

  const handleSaveKey = (provider: string) => {
    const key = apiKeys[provider]?.trim();
    if (!key) return;

    // Save to localStorage
    localStorage.setItem(`${provider}_api_key`, key);
    
    // Dispatch custom event to notify other components
    window.dispatchEvent(new CustomEvent('apiKeyUpdated', { 
      detail: { provider, hasKey: true } 
    }));
    
    // Update saved status
    setSavedKeys(prev => ({ ...prev, [provider]: true }));
    
    // Show temporary "just saved" feedback
    setJustSaved(prev => ({ ...prev, [provider]: true }));
    
    console.log(`🔑 API key saved for ${provider}`);
    
    // Reset "just saved" state after 2 seconds
    setTimeout(() => {
      setJustSaved(prev => ({ ...prev, [provider]: false }));
    }, 2000);
  };

  const handleClearKey = (provider: string) => {
    // Clear from localStorage
    localStorage.removeItem(`${provider}_api_key`);
    
    // Dispatch custom event to notify other components
    window.dispatchEvent(new CustomEvent('apiKeyUpdated', { 
      detail: { provider, hasKey: false } 
    }));
    
    // Clear from state
    setApiKeys(prev => ({ ...prev, [provider]: '' }));
    setSavedKeys(prev => ({ ...prev, [provider]: false }));
    
    console.log(`🔑 API key cleared for ${provider}`);
  };

  const handleKeyChange = (provider: string, value: string) => {
    setApiKeys(prev => ({ ...prev, [provider]: value }));
    // Reset saved status when key changes
    if (savedKeys[provider]) {
      setSavedKeys(prev => ({ ...prev, [provider]: false }));
    }
    // Reset "just saved" feedback when user starts typing
    if (justSaved[provider]) {
      setJustSaved(prev => ({ ...prev, [provider]: false }));
    }
  };

  const toggleShowKey = (provider: string) => {
    setShowKeys(prev => ({ ...prev, [provider]: !prev[provider] }));
  };

  const validateKey = (provider: string, key: string): boolean => {
    if (!key) return false;
    const expectedPrefix = aiProviders[provider].keyPrefix;
    return key.startsWith(expectedPrefix) && key.length > expectedPrefix.length + 5;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 rounded-lg shadow-xl border border-slate-200 dark:border-slate-700 w-full max-w-2xl max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200 dark:border-slate-700">
          <div className="flex items-center space-x-2">
            <Key className="w-5 h-5 text-blue-500" />
            <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200">
              API Key Settings
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-4 overflow-y-auto max-h-[calc(90vh-120px)]">
          <div className="mb-4">
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Configure your API keys for different AI providers. Keys are stored securely in your browser and never sent to our servers.
            </p>
          </div>

          <div className="space-y-6">
            {Object.entries(aiProviders).map(([provider, config]) => {
              const currentKey = apiKeys[provider] || '';
              const isSaved = savedKeys[provider];
              const isValid = validateKey(provider, currentKey);
              const showKey = showKeys[provider];
              const wasJustSaved = justSaved[provider];

              return (
                <div key={provider} className="border border-slate-200 dark:border-slate-700 rounded-lg p-4">
                  {/* Provider Header */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-2">
                      <div className="flex items-center space-x-2">
                        <h3 className="font-medium text-slate-800 dark:text-slate-200">
                          {config.name}
                        </h3>
                        {config.hasWebSearch && (
                          <span title="Web search enabled">
                            <Globe className="w-4 h-4 text-green-500" />
                          </span>
                        )}
                        {isSaved && (
                          <span title="API key saved">
                            <Check className="w-4 h-4 text-green-500" />
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {isSaved && (
                        <span className="text-xs bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 px-2 py-1 rounded">
                          Configured
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Description */}
                  <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">
                    {config.description}
                    {config.hasWebSearch && ' • Includes real-time web search'}
                  </p>

                  {/* API Key Input */}
                  <div className="space-y-2">
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                      API Key
                    </label>
                    <div className="flex space-x-2">
                      <div className="flex-1 relative">
                        <input
                          type={showKey ? 'text' : 'password'}
                          value={currentKey}
                          onChange={(e) => handleKeyChange(provider, e.target.value)}
                          placeholder={config.placeholder}
                          className={`w-full px-3 py-2 text-sm border rounded-md bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent ${
                            currentKey && !isValid 
                              ? 'border-red-300 dark:border-red-600' 
                              : 'border-slate-300 dark:border-slate-600'
                          }`}
                        />
                        {currentKey && (
                          <button
                            onClick={() => toggleShowKey(provider)}
                            className="absolute right-2 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                          >
                            {showKey ? '👁️' : '👁️‍🗨️'}
                          </button>
                        )}
                      </div>
                      
                      <button
                        onClick={() => handleSaveKey(provider)}
                        disabled={!currentKey || !isValid || wasJustSaved}
                        className={`px-3 py-2 text-sm rounded-md transition-colors ${
                          wasJustSaved 
                            ? 'bg-green-500 text-white'
                            : 'bg-blue-500 text-white hover:bg-blue-600'
                        } disabled:bg-slate-300 disabled:text-slate-500 dark:disabled:bg-slate-600 dark:disabled:text-slate-400`}
                      >
                        {wasJustSaved ? 'Saved!' : 'Save'}
                      </button>
                      
                      {isSaved && (
                        <button
                          onClick={() => handleClearKey(provider)}
                          className="px-3 py-2 text-sm bg-red-500 text-white rounded-md hover:bg-red-600 transition-colors"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    
                    {/* Validation Message */}
                    {currentKey && !isValid && (
                      <div className="flex items-center space-x-1 text-red-600 dark:text-red-400">
                        <AlertCircle className="w-4 h-4" />
                        <span className="text-xs">
                          Invalid API key format. Should start with "{config.keyPrefix}"
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Footer Info */}
          <div className="mt-6 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/30 rounded-lg">
            <div className="flex items-start space-x-2">
              <Zap className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5" />
              <div className="text-sm text-blue-800 dark:text-blue-300">
                <p className="font-medium mb-1">Security & Privacy</p>
                <p className="text-xs">
                  Your API keys are stored locally in your browser and are never transmitted to our servers. 
                  They are only used to make direct API calls to your chosen AI providers.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end space-x-2 p-4 border-t border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm bg-slate-500 text-white rounded-md hover:bg-slate-600 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default APIKeySettings;
