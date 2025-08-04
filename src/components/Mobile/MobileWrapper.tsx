import React, { useState, useEffect, useCallback } from 'react';
import { Send, Zap, Menu, X, Key } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { SharedAIService } from '../../services/sharedAIService';
import { useAIProvider } from '../Workspace/ModularNetworkView/hooks/useAIProvider';
import MobileAIResponse from './MobileAIResponse';

interface MobileWrapperProps {
  className?: string;
}

const MobileWrapper: React.FC<MobileWrapperProps> = ({ className = '' }) => {
  const { user } = useAuth();
  const { selectedProvider, currentApiKey } = useAIProvider();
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

  // Send to LLM function (using shared service with desktop functionality)
  const sendToLLM = useCallback(async () => {
    if (!query.trim()) {
      setAiResponse('Please enter a query to analyze.');
      setHasResponse(true);
      return;
    }

    if (!currentApiKey) {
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
        currentApiKey,
        query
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
  }, [query, currentApiKey, selectedProvider]);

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
  const handleSaveApiKey = () => {
    if (apiKey.trim()) {
      localStorage.setItem('openai_api_key', apiKey.trim());
      setShowApiKeyInput(false);
      setShowMenu(false);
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
      <header className="bg-white/90 dark:bg-slate-800/90 backdrop-blur-sm border-b border-slate-200 dark:border-slate-700 sticky top-0 z-50">
        <div className="flex items-center justify-between px-4 py-3">
          {/* Logo */}
          <div className="flex items-center space-x-3">
            <div className="p-2 bg-gradient-to-r from-blue-500 to-purple-600 rounded-xl">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-slate-100">
                TypingBulb
              </h1>
              <p className="text-xs text-slate-600 dark:text-slate-400">
                Lit-Up Your Ideas
              </p>
            </div>
          </div>

          {/* Menu Button */}
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"
          >
            {showMenu ? (
              <X className="w-6 h-6 text-slate-600 dark:text-slate-400" />
            ) : (
              <Menu className="w-6 h-6 text-slate-600 dark:text-slate-400" />
            )}
          </button>
        </div>

        {/* Mobile Menu */}
        {showMenu && (
          <div className="border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-4 py-3">
            <div className="space-y-2">
              <button
                onClick={handleNewQuery}
                className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300"
              >
                New Query
              </button>
              
              <button
                onClick={() => setShowApiKeyInput(!showApiKeyInput)}
                className="w-full text-left px-3 py-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 flex items-center space-x-2"
              >
                <Key className="w-4 h-4" />
                <span>{currentApiKey ? 'Update API Key' : 'Set API Key'}</span>
              </button>

              {/* API Key Input */}
              {showApiKeyInput && (
                <div className="px-3 py-2 space-y-3 bg-slate-50 dark:bg-slate-700 rounded-lg">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                      OpenAI API Key
                    </label>
                    <input
                      type="password"
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      placeholder="sk-..."
                      className="w-full px-2 py-1 text-sm border border-slate-300 dark:border-slate-600 rounded bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                    />
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={handleSaveApiKey}
                      disabled={!apiKey.trim()}
                      className="flex-1 px-2 py-1 text-xs bg-blue-500 hover:bg-blue-600 text-white rounded disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      Save
                    </button>
                    {currentApiKey && (
                      <button
                        onClick={handleRemoveApiKey}
                        className="px-2 py-1 text-xs bg-red-500 hover:bg-red-600 text-white rounded"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>
              )}
              
              <div className="text-xs text-slate-500 dark:text-slate-400 px-3 py-1 border-t border-slate-200 dark:border-slate-600 pt-2">
                {user ? `Signed in as ${user.email}` : 'Not signed in'}
                <div className="mt-1">
                  API Status: {currentApiKey ? 
                    <span className="text-green-600 dark:text-green-400">✓ Connected</span> : 
                    <span className="text-red-600 dark:text-red-400">✗ No API Key</span>
                  }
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
                  Lit-Up Your Ideas with AI-powered insights and analysis. Just ask your question below.
                </p>
              </div>
            </div>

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
