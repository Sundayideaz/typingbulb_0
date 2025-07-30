import React, { useState } from 'react';
import { useAIPromptHandler } from '../../../hooks/useAIPromptHandler';
import { AIProvider, NetworkState } from '../../../types';
import { Send, Eye, EyeOff, Loader2, Settings } from 'lucide-react';

interface AIPromptPanelProps {
  useBulbMode: boolean;
  networkState?: NetworkState;
  onResponseReceived?: (response: string) => void;
}

export const AIPromptPanel: React.FC<AIPromptPanelProps> = ({
  useBulbMode,
  networkState,
  onResponseReceived
}) => {
  const [prompt, setPrompt] = useState('');
  const [showEnhancedPrompt, setShowEnhancedPrompt] = useState(false);
  
  const {
    aiResponse,
    isLoadingAIResponse,
    selectedAIProvider,
    setSelectedAIProvider,
    currentApiKey,
    setCurrentApiKey,
    showApiKeyInput,
    setShowApiKeyInput,
    sendPrompt,
    enhancePromptForMagicPanel,
    currentCost
  } = useAIPromptHandler({
    useBulbMode,
    networkState
  });

  const handleSendPrompt = () => {
    if (!prompt.trim()) return;
    sendPrompt(prompt);
    if (onResponseReceived && aiResponse) {
      onResponseReceived(aiResponse);
    }
  };

  return (
    <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm p-4 space-y-4 transition-colors duration-300">
      {/* Controls Header */}
      <div className="flex flex-wrap items-center gap-4">
        {/* AI Provider Selector */}
        <div className="flex items-center gap-2">
          <label htmlFor="ai-provider" className="text-sm font-medium text-slate-700 dark:text-slate-300">
            AI Provider:
          </label>
          <select 
            id="ai-provider"
            value={selectedAIProvider}
            onChange={(e) => setSelectedAIProvider(e.target.value as AIProvider)}
            className="px-3 py-1.5 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
          >
            <option value="openai">OpenAI (GPT-4o)</option>
            <option value="claude">Claude</option>
            <option value="gemini">Gemini</option>
            <option value="perplexity">Perplexity</option>
          </select>
        </div>
        
        {/* API Key Management */}
        {showApiKeyInput ? (
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <label htmlFor="api-key" className="text-sm font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap">
              API Key:
            </label>
            <input
              id="api-key"
              type="password"
              value={currentApiKey}
              onChange={(e) => setCurrentApiKey(e.target.value)}
              placeholder={`Enter ${selectedAIProvider} API key`}
              className="flex-1 px-3 py-1.5 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors"
            />
            <button 
              onClick={() => setShowApiKeyInput(false)}
              className="px-3 py-1.5 text-sm bg-blue-500 hover:bg-blue-600 text-white rounded-md transition-colors"
            >
              Save
            </button>
          </div>
        ) : !currentApiKey ? (
          <button 
            onClick={() => setShowApiKeyInput(true)}
            className="flex items-center gap-2 px-3 py-1.5 text-sm bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-md transition-colors"
          >
            <Settings className="w-4 h-4" />
            Set API Key
          </button>
        ) : null}
        
        {/* Enhancement Toggle */}
        {useBulbMode && (
          <button 
            onClick={() => setShowEnhancedPrompt(!showEnhancedPrompt)}
            className={`flex items-center gap-2 px-3 py-1.5 text-sm rounded-md transition-colors ${
              showEnhancedPrompt 
                ? 'bg-purple-500 hover:bg-purple-600 text-white' 
                : 'bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300'
            }`}
          >
            {showEnhancedPrompt ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            {showEnhancedPrompt ? 'Hide Charms' : 'Charms'}
          </button>
        )}
      </div>
      
      {/* Enhanced Prompt Preview */}
      {showEnhancedPrompt && useBulbMode && (
        <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg p-3">
          <h4 className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">Enhanced Prompt Preview:</h4>
          <pre className="text-xs text-slate-600 dark:text-slate-400 whitespace-pre-wrap overflow-x-auto max-h-60 overflow-y-auto">
            {prompt ? enhancePromptForMagicPanel(prompt) : 'Enter a prompt to see the enhanced version...'}
          </pre>
        </div>
      )}
      
      {/* Prompt Input */}
      <div className="space-y-3">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Enter your prompt here..."
          rows={4}
          className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-white placeholder-slate-500 dark:placeholder-slate-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-colors resize-vertical"
        />
        
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button 
              onClick={handleSendPrompt}
              disabled={isLoadingAIResponse || !prompt.trim() || !currentApiKey}
              className={`flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-md transition-colors ${
                isLoadingAIResponse || !prompt.trim() || !currentApiKey
                  ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                  : 'bg-blue-500 hover:bg-blue-600 text-white'
              }`}
            >
              {isLoadingAIResponse ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Sending...
                </>
              ) : (
                <>
                  <Send className="w-4 h-4" />
                  Send Prompt
                </>
              )}
            </button>
          </div>
          
          {currentCost && (
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Cost: ${currentCost.totalCost.toFixed(5)}
            </div>
          )}
        </div>
      </div>
      
      {/* Loading State */}
      {isLoadingAIResponse && (
        <div className="flex items-center justify-center gap-3 py-6 text-slate-600 dark:text-slate-400">
          <Loader2 className="w-5 h-5 animate-spin" />
          <p className="text-sm">Getting response from {selectedAIProvider}...</p>
        </div>
      )}
      
      {/* AI Response */}
      {aiResponse && (
        <div className="bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg p-4 space-y-3">
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">AI Response</h3>
          <div className="prose prose-sm max-w-none dark:prose-invert text-slate-700 dark:text-slate-300">
            {aiResponse.split('\n\n').map((paragraph, i) => {
              const trimmedParagraph = paragraph.trim();
              
              if (trimmedParagraph.startsWith('# ')) {
                return <h1 key={i} className="text-lg font-bold mb-3 text-slate-800 dark:text-slate-200">{trimmedParagraph.substring(2)}</h1>;
              }
              
              if (trimmedParagraph.startsWith('## ')) {
                return <h2 key={i} className="text-base font-semibold mb-2 text-slate-800 dark:text-slate-200">{trimmedParagraph.substring(3)}</h2>;
              }
              
              if (trimmedParagraph.startsWith('### ')) {
                return <h3 key={i} className="text-sm font-medium mb-2 text-slate-800 dark:text-slate-200">{trimmedParagraph.substring(4)}</h3>;
              }
              
              if (trimmedParagraph.length > 0) {
                return <p key={i} className="mb-3 last:mb-0 leading-relaxed">{trimmedParagraph}</p>;
              }
              
              return null;
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default AIPromptPanel;
