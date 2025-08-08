import React, { useState, useEffect, useCallback } from 'react';
import { Send, Zap, Menu, X, Key } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { SharedAIService } from '../../services/sharedAIService';
import { useAIProvider } from '../Workspace/ModularNetworkView/hooks/useAIProvider';
import { useNetworkState } from '../../hooks/useNetworkState';
import MobileAIResponse from './MobileAIResponse';
import { useLocation } from 'react-router-dom';

interface MobileWrapperProps {
  className?: string;
}

const MobileWrapper: React.FC<MobileWrapperProps> = ({ className = '' }) => {
  const { user } = useAuth();
  const { selectedProvider, currentApiKey } = useAIProvider();
  const { networkState } = useNetworkState();
  const location = useLocation();
  const [query, setQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [aiResponse, setAiResponse] = useState('');
  const [hasResponse, setHasResponse] = useState(false);
  const [apiKey, setApiKey] = useState('');
  const [showApiKeyInput, setShowApiKeyInput] = useState(false);

  // Load API key on component mount
  useEffect(() => {
    const savedApiKey = localStorage.getItem('openai_api_key');
    if (savedApiKey) {
      setApiKey(savedApiKey);
    }
  }, []);

  // Read URL parameters to restore query from desktop redirect
  useEffect(() => {
    const urlParams = new URLSearchParams(location.search);
    const queryParam = urlParams.get('query');
    const promptParam = urlParams.get('prompt');
    const pepperParam = urlParams.get('pepper');
    const picklesParam = urlParams.get('pickles');
    const refineParam = urlParams.get('refine');
    
    if (queryParam) {
      console.log('📱 Restoring query from desktop redirect:', queryParam);
      setQuery(queryParam);
    }
    
    // Log other parameters for debugging (could be used for Magic Tools in future)
    if (promptParam) console.log('📝 Prompt parameter:', promptParam.substring(0, 100) + '...');
    if (pepperParam) console.log('🌶️ Pepper parameter:', pepperParam);
    if (picklesParam) console.log('🥒 Pickles parameter:', picklesParam);
    if (refineParam) console.log('🔧 Refine parameter:', refineParam);
  }, [location.search]);

  // Send to LLM function (using shared service with desktop functionality)
  const sendToLLM = useCallback(async () => {
    if (!query.trim()) {
      setAiResponse('Please enter a query to analyze.');
      setHasResponse(true);
      return;
    }

    // Check both currentApiKey (from provider) and local apiKey
    const effectiveApiKey = currentApiKey || apiKey;
    if (!effectiveApiKey) {
      setAiResponse('Please configure your AI provider API key to use Qi Response functionality.');
      setHasResponse(true);
      return;
    }
    
    try {
      setIsLoading(true);
      setHasResponse(false);
      setAiResponse('');
      
      // Use SharedAIService which mirrors desktop's enhanced prompt functionality
      const sharedAIService = SharedAIService.getInstance();
      const response = await sharedAIService.processQuery(
        selectedProvider,
        effectiveApiKey,
        query,
        networkState
      );
      
      setAiResponse(response);
      setHasResponse(true);
      
    } catch (error) {
      console.error('❌ AI Request failed:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
      setAiResponse(`Error: ${errorMessage}\n\nPlease check your API key and try again.`);
      setHasResponse(true);
    } finally {
      setIsLoading(false);
    }
  }, [query, currentApiKey, apiKey, selectedProvider, networkState]);

  // Handle query submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendToLLM();
  };

  // Clear response and reset
  const handleNewQuery = () => {
    setQuery('');
    setAiResponse('');
    setHasResponse(false);
  };

  // Handle API key save
  const handleSaveApiKey = async () => {
    if (apiKey.trim()) {
      localStorage.setItem('openai_api_key', apiKey.trim());
      setShowApiKeyInput(false);
      setShowMenu(false);
      
      // Auto-run query if there's a query from desktop redirect
      if (query.trim()) {
        console.log('🚀 API key saved - auto-running query from desktop redirect:', query);
        setTimeout(() => {
          sendToLLM();
        }, 100); // Small delay to ensure state updates
      }
    }
  };

  // Handle API key removal
  const handleRemoveApiKey = () => {
    localStorage.removeItem('openai_api_key');
    setApiKey('');
    setShowApiKeyInput(false);
  };

  return (
    <div className={`min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800 ${className}`}>
      {/* Mobile Header */}
      <header className="bg-gradient-to-r from-white via-white to-slate-50 dark:from-slate-900 dark:via-slate-900 dark:to-slate-800 backdrop-blur-xl border-b border-slate-200/50 dark:border-slate-700/50 sticky top-0 z-50 shadow-sm">
        <div className="flex items-center justify-between px-6 py-4">
          {/* Logo */}
          <div className="flex items-center space-x-4">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl blur-sm opacity-75"></div>
              <div className="relative p-3 bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl shadow-lg">
                <Zap className="w-7 h-7 text-white animate-pulse" />
              </div>
            </div>
            <div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 dark:from-slate-100 dark:to-slate-300 bg-clip-text text-transparent">
                TypingBulb
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">
                Lit-Up
              </p>
            </div>
          </div>

          {/* Status & Menu */}
          <div className="flex items-center space-x-3">
            {/* API Status Indicator */}
            <div className="flex items-center space-x-2">
              <div className={`w-2 h-2 rounded-full ${
                (currentApiKey || apiKey) 
                  ? 'bg-green-500 shadow-lg shadow-green-500/50' 
                  : 'bg-red-500 shadow-lg shadow-red-500/50'
              }`}></div>
              <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                {(currentApiKey || apiKey) ? 'Connected' : 'No API Key'}
              </span>
            </div>
            
            {/* Menu Button */}
            <button
              onClick={() => setShowMenu(!showMenu)}
              className="relative p-3 rounded-2xl bg-slate-100/80 dark:bg-slate-800/80 hover:bg-slate-200/80 dark:hover:bg-slate-700/80 transition-all duration-200 shadow-sm hover:shadow-md"
            >
              <div className="relative">
                {showMenu ? (
                  <X className="w-5 h-5 text-slate-700 dark:text-slate-300" />
                ) : (
                  <Menu className="w-5 h-5 text-slate-700 dark:text-slate-300" />
                )}
              </div>
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {showMenu && (
          <div className="border-t border-slate-200/50 dark:border-slate-700/50 bg-gradient-to-b from-white to-slate-50/50 dark:from-slate-900 dark:to-slate-800/50 backdrop-blur-xl px-6 py-4">
            <div className="space-y-3">
              <button
                onClick={handleNewQuery}
                className="w-full text-left px-4 py-3 rounded-xl bg-white/60 dark:bg-slate-800/60 hover:bg-white/80 dark:hover:bg-slate-700/80 text-slate-700 dark:text-slate-300 font-medium transition-all duration-200 shadow-sm hover:shadow-md border border-slate-200/50 dark:border-slate-700/50"
              >
                ✨ New Query
              </button>
              
              <button
                onClick={() => setShowApiKeyInput(!showApiKeyInput)}
                className="w-full text-left px-4 py-3 rounded-xl bg-white/60 dark:bg-slate-800/60 hover:bg-white/80 dark:hover:bg-slate-700/80 text-slate-700 dark:text-slate-300 font-medium transition-all duration-200 shadow-sm hover:shadow-md border border-slate-200/50 dark:border-slate-700/50 flex items-center space-x-3"
              >
                <div className="p-1.5 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg">
                  <Key className="w-3.5 h-3.5 text-white" />
                </div>
                <span>{(currentApiKey || apiKey) ? '🔄 Update API Key' : '🔑 Set API Key'}</span>
              </button>

              {/* API Key Input */}
              {showApiKeyInput && (
                <div className="mt-4 p-4 space-y-4 bg-gradient-to-br from-white/80 to-slate-50/80 dark:from-slate-800/80 dark:to-slate-900/80 backdrop-blur-sm rounded-2xl border border-slate-200/50 dark:border-slate-700/50 shadow-lg">
                  <div>
                    <label className="block text-sm font-semibold text-slate-800 dark:text-slate-200 mb-2 flex items-center space-x-2">
                      <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                      <span>OpenAI API Key</span>
                    </label>
                    <input
                      type="password"
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      placeholder="sk-proj-..."
                      className="w-full px-4 py-3 text-sm border border-slate-300/50 dark:border-slate-600/50 rounded-xl bg-white/90 dark:bg-slate-800/90 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all duration-200 shadow-sm"
                    />
                  </div>
                  <div className="flex space-x-3">
                    <button
                      onClick={handleSaveApiKey}
                      disabled={!apiKey.trim()}
                      className="flex-1 px-4 py-2.5 text-sm font-medium bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-md hover:shadow-lg flex items-center justify-center space-x-2"
                    >
                      <span>{query.trim() ? '🚀 Save & Run Query' : '💾 Save'}</span>
                    </button>
                    {(currentApiKey || apiKey) && (
                      <button
                        onClick={handleRemoveApiKey}
                        className="px-4 py-2.5 text-sm font-medium bg-red-500/90 hover:bg-red-600 text-white rounded-xl transition-all duration-200 shadow-md hover:shadow-lg"
                      >
                        🗑️
                      </button>
                    )}
                  </div>
                </div>
              )}
              
              <div className="mt-4 pt-4 border-t border-slate-200/30 dark:border-slate-700/30">
                <div className="text-xs text-slate-500 dark:text-slate-400 space-y-1">
                  <div className="flex items-center space-x-2">
                    <div className="w-1.5 h-1.5 bg-slate-400 rounded-full"></div>
                    <span>{user ? `👤 ${user.email}` : '🚫 Not signed in'}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <div className={`w-1.5 h-1.5 rounded-full ${
                      (currentApiKey || apiKey) ? 'bg-green-500' : 'bg-red-500'
                    }`}></div>
                    <span>
                      {(currentApiKey || apiKey) ? 
                        '🔗 API Connected' : 
                        '⚠️ API Key Required'
                      }
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 p-4 max-w-4xl mx-auto">

        {!hasResponse ? (
          /* Query Input Section */
          <div className="space-y-6">
            {/* Welcome Section */}
            <div className="text-center py-8">
              <div className="mb-6">
                <div className="inline-flex p-4 bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl mb-4">
                  <Zap className="w-12 h-12 text-white" />
                </div>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">
                  Welcome to TypingBulb
                </h2>
                <p className="text-slate-600 dark:text-slate-400 max-w-md mx-auto">
                  Lit-Up Your Ideas with intelligent insights and analysis. Just ask your question below.
                </p>
              </div>
            </div>

            {/* Query from Desktop Handoff Message */}
            {query.trim() && !currentApiKey && !apiKey && (
              <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl p-4 mb-6">
                <div className="flex items-start space-x-3">
                  <div className="flex-shrink-0">
                    <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                      <Zap className="w-4 h-4 text-white" />
                    </div>
                  </div>
                  <div className="flex-1">
                    <h3 className="text-sm font-medium text-blue-900 dark:text-blue-100 mb-1">
                      Query Ready from Desktop
                    </h3>
                    <p className="text-sm text-blue-700 dark:text-blue-300 mb-2">
                      Your query "{query}" is ready to run. Please set your API key first.
                    </p>
                    <p className="text-xs text-blue-600 dark:text-blue-400">
                      💡 Tap the menu (☰) → "Set API Key" → Enter your key → "Save & Run Query"
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Real-time Activation (mirroring main app) */}
            <div className="space-y-4">
              <div>
                <h4 className="font-medium text-slate-800 dark:text-slate-200 mb-1">Real-time Activation</h4>
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-3">
                  Type keywords to activate relevant analysis instantly
                </p>
              </div>
              
              <form onSubmit={handleSubmit} className="space-y-3">
                <div className="flex space-x-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && handleSubmit(e)}
                      placeholder="Start typing keywords..."
                      className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                      disabled={isLoading}
                    />
                    {isLoading && query.trim() && (
                      <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                        <div className="w-4 h-4 border-2 border-blue-500 dark:border-blue-400 border-t-transparent rounded-full animate-spin" />
                      </div>
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={!query.trim() || isLoading}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 active:bg-green-800 disabled:opacity-50 transition-colors touch-manipulation flex items-center justify-center"
                    title="Send to AI"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
              </form>
            </div>

            {/* Quick Examples */}
            <div className="space-y-3">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Try these examples:
              </p>
              <div className="grid gap-2">
                {[
                  "Analyze Apple's latest quarterly earnings",
                  "What's the current P/E ratio for Tesla?",
                  "Compare Microsoft vs Google revenue growth",
                  "Explain the recent Fed interest rate decision"
                ].map((example, index) => (
                  <button
                    key={index}
                    onClick={() => setQuery(example)}
                    className="text-left p-3 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg hover:border-blue-300 dark:hover:border-blue-600 transition-colors"
                    disabled={isLoading}
                  >
                    <span className="text-sm text-slate-700 dark:text-slate-300">
                      {example}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          /* Response Section */
          <div className="space-y-4">
            {/* Query Header */}
            <div className="bg-white dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 p-4">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <h3 className="font-medium text-slate-900 dark:text-slate-100 mb-2">
                    Your Query:
                  </h3>
                  <p className="text-slate-600 dark:text-slate-400 text-sm">
                    {query}
                  </p>
                </div>
                <button
                  onClick={handleNewQuery}
                  className="ml-4 px-3 py-1 text-sm bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-lg hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-colors"
                >
                  New Query
                </button>
              </div>
            </div>

            {/* AI Response */}
            <MobileAIResponse
              response={aiResponse}
              isLoading={isLoading}
            />
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-8 py-6 px-4 border-t border-slate-200 dark:border-slate-700 bg-white/50 dark:bg-slate-800/50">
        <div className="text-center">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            © 2024 TypingBulb. Lit-Up Your Ideas.
          </p>
          <p className="text-xs text-slate-400 dark:text-slate-500 mt-1">
            Not financial advice. For educational purposes only.
          </p>
        </div>
      </footer>
    </div>
  );
};

export default MobileWrapper;
