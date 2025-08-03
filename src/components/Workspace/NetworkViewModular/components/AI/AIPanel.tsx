// AI Panel Component

import React, { useState, useRef, useEffect } from 'react';
import { 
  MessageSquare, X, Send, Loader2, Copy, Download, 
  Settings, Zap, Brain, ChevronDown, ChevronUp,
  User, Bot, AlertCircle, CheckCircle
} from 'lucide-react';
import { AIPanelProps } from '../../types/networkView.types';
import { useNetworkViewState } from '../../hooks/useNetworkViewState';
import { TokenLimitSelector } from '../Controls/TokenLimitSelector';

interface ChatMessage {
  id: string;
  type: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  isLoading?: boolean;
  error?: string;
  metadata?: {
    provider?: string;
    tokenCount?: number;
    cost?: number;
  };
}

export const AIPanel: React.FC<AIPanelProps> = ({
  isOpen,
  onToggle,
  width,
  onResize,
  className = '',
}) => {
  const { state, actions } = useNetworkViewState();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputMessage, setInputMessage] = useState('');
  const [isResizing, setIsResizing] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Handle resize
  const handleMouseDown = (e: React.MouseEvent) => {
    setIsResizing(true);
    const startX = e.clientX;
    const startWidth = width;

    const handleMouseMove = (e: MouseEvent) => {
      const deltaX = startX - e.clientX;
      const newWidth = Math.max(320, Math.min(800, startWidth + deltaX));
      onResize(newWidth);
    };

    const handleMouseUp = () => {
      setIsResizing(false);
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);
  };

  // Send message to AI
  const sendMessage = async () => {
    if (!inputMessage.trim() || state.isLoadingAI) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      type: 'user',
      content: inputMessage.trim(),
      timestamp: new Date(),
    };

    const loadingMessage: ChatMessage = {
      id: (Date.now() + 1).toString(),
      type: 'assistant',
      content: '',
      timestamp: new Date(),
      isLoading: true,
    };

    setMessages(prev => [...prev, userMessage, loadingMessage]);
    setInputMessage('');
    actions.setIsLoadingAI(true);

    try {
      // This would integrate with the AI service
      const response = await simulateAIResponse(inputMessage.trim());
      
      setMessages(prev => prev.map(msg => 
        msg.id === loadingMessage.id 
          ? {
              ...msg,
              content: response.content,
              isLoading: false,
              metadata: response.metadata,
            }
          : msg
      ));
    } catch (error) {
      setMessages(prev => prev.map(msg => 
        msg.id === loadingMessage.id 
          ? {
              ...msg,
              content: 'Sorry, I encountered an error processing your request.',
              isLoading: false,
              error: error instanceof Error ? error.message : 'Unknown error',
            }
          : msg
      ));
    } finally {
      actions.setIsLoadingAI(false);
    }
  };

  // Simulate AI response (replace with actual AI service)
  const simulateAIResponse = async (prompt: string): Promise<{
    content: string;
    metadata: { provider: string; tokenCount: number; cost: number };
  }> => {
    await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 2000));
    
    return {
      content: `Based on your query "${prompt}", I can help you analyze the network data. Here are some insights:\n\n• The network shows strong connections in the technology sector\n• Several key players are emerging in the AI space\n• Cross-sector partnerships are increasing\n\nWould you like me to dive deeper into any specific aspect?`,
      metadata: {
        provider: state.selectedAIProvider,
        tokenCount: Math.floor(Math.random() * 500) + 100,
        cost: Math.random() * 0.05,
      },
    };
  };

  // Handle keyboard shortcuts
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  // Copy message content
  const copyMessage = (content: string) => {
    navigator.clipboard.writeText(content);
    // Could add toast notification here
  };

  // Clear chat history
  const clearChat = () => {
    setMessages([]);
  };

  if (!isOpen) {
    return (
      <div className="w-12 bg-white dark:bg-slate-800 border-l border-slate-200 dark:border-slate-700 flex flex-col items-center py-4">
        <button
          onClick={onToggle}
          className="p-2 text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-lg transition-colors"
          title="Open AI Chat"
        >
          <MessageSquare className="w-5 h-5" />
        </button>
      </div>
    );
  }

  return (
    <aside 
      className={`
        bg-white dark:bg-slate-800 border-l border-slate-200 dark:border-slate-700 
        flex flex-col relative transition-all duration-200
        ${className}
      `}
      style={{ width }}
      data-testid="ai-panel"
    >
      {/* Resize Handle */}
      <div
        className={`
          absolute top-0 left-0 w-1 h-full cursor-col-resize transition-colors z-10
          ${isResizing 
            ? 'bg-blue-500 dark:bg-blue-400' 
            : 'bg-slate-300 dark:bg-slate-600 hover:bg-blue-500 dark:hover:bg-blue-400'
          }
        `}
        onMouseDown={handleMouseDown}
        title="Drag to resize"
      />

      {/* Header */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-700">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-2">
            <Brain className="w-5 h-5 text-blue-500" />
            <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-200">
              AI Assistant
            </h3>
          </div>
          <div className="flex items-center space-x-1">
            <button
              onClick={() => setShowSettings(!showSettings)}
              className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded transition-colors"
              title="AI Settings"
            >
              <Settings className="w-4 h-4" />
            </button>
            <button
              onClick={onToggle}
              className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded transition-colors"
              title="Close AI Panel"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* AI Provider & Status */}
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center space-x-2">
            <div className={`w-2 h-2 rounded-full ${state.isLoadingAI ? 'bg-yellow-400 animate-pulse' : 'bg-green-400'}`} />
            <span className="capitalize">{state.selectedAIProvider}</span>
          </div>
          <div className="flex items-center space-x-2">
            <span>{messages.filter(m => m.type === 'user').length} messages</span>
            {messages.length > 0 && (
              <button
                onClick={clearChat}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                title="Clear chat"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* Settings Panel */}
        {showSettings && (
          <div className="mt-3 p-3 bg-slate-50 dark:bg-slate-700 rounded-lg space-y-3">
            {/* AI Provider Selection */}
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                AI Provider
              </label>
              <select
                value={state.selectedAIProvider}
                onChange={(e) => actions.setSelectedAIProvider(e.target.value as any)}
                className="w-full px-2 py-1 text-xs bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-600 rounded focus:ring-1 focus:ring-blue-500"
              >
                <option value="openai">OpenAI GPT-4</option>
                <option value="claude">Anthropic Claude</option>
                <option value="perplexity">Perplexity AI</option>
                <option value="gemini">Google Gemini</option>
              </select>
            </div>

            {/* Token Limit */}
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
                Response Length
              </label>
              <TokenLimitSelector variant="compact" />
            </div>
          </div>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="text-center py-8">
            <Brain className="w-12 h-12 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
            <p className="text-sm text-slate-500 dark:text-slate-400 mb-2">
              Start a conversation with AI
            </p>
            <p className="text-xs text-slate-400 dark:text-slate-500">
              Ask questions about the network, request analysis, or get insights
            </p>
          </div>
        ) : (
          messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.type === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`
                  max-w-[80%] rounded-lg px-3 py-2 relative group
                  ${message.type === 'user'
                    ? 'bg-blue-500 text-white'
                    : message.error
                    ? 'bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800'
                    : 'bg-slate-100 dark:bg-slate-700 text-slate-800 dark:text-slate-200'
                  }
                `}
              >
                {/* Message Header */}
                <div className="flex items-center space-x-2 mb-1">
                  {message.type === 'user' ? (
                    <User className="w-3 h-3" />
                  ) : (
                    <Bot className="w-3 h-3" />
                  )}
                  <span className="text-xs opacity-75">
                    {message.timestamp.toLocaleTimeString()}
                  </span>
                  {message.error && <AlertCircle className="w-3 h-3 text-red-500" />}
                </div>

                {/* Message Content */}
                <div className="text-sm">
                  {message.isLoading ? (
                    <div className="flex items-center space-x-2">
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Thinking...</span>
                    </div>
                  ) : (
                    <div className="whitespace-pre-wrap">{message.content}</div>
                  )}
                </div>

                {/* Message Metadata */}
                {message.metadata && (
                  <div className="mt-2 pt-2 border-t border-slate-200 dark:border-slate-600 text-xs opacity-75">
                    <div className="flex items-center justify-between">
                      <span>{message.metadata.tokenCount} tokens</span>
                      <span>${message.metadata.cost.toFixed(4)}</span>
                    </div>
                  </div>
                )}

                {/* Message Actions */}
                <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => copyMessage(message.content)}
                    className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded"
                    title="Copy message"
                  >
                    <Copy className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input Area */}
      <div className="p-4 border-t border-slate-200 dark:border-slate-700">
        <div className="flex space-x-2">
          <div className="flex-1 relative">
            <textarea
              ref={inputRef}
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about the network, request analysis..."
              className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
              rows={2}
              disabled={state.isLoadingAI}
            />
            <div className="absolute bottom-2 right-2 text-xs text-slate-400">
              {inputMessage.length}/1000
            </div>
          </div>
          <button
            onClick={sendMessage}
            disabled={!inputMessage.trim() || state.isLoadingAI}
            className="px-3 py-2 bg-blue-500 hover:bg-blue-600 disabled:bg-slate-300 disabled:cursor-not-allowed text-white rounded-lg transition-colors flex items-center space-x-1"
            title="Send message"
          >
            {state.isLoadingAI ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </button>
        </div>

        {/* Quick Actions */}
        <div className="mt-2 flex flex-wrap gap-1">
          {[
            'Analyze network structure',
            'Find key influencers',
            'Identify clusters',
            'Suggest connections'
          ].map((action) => (
            <button
              key={action}
              onClick={() => setInputMessage(action)}
              className="px-2 py-1 text-xs bg-slate-100 dark:bg-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-600 rounded transition-colors"
              disabled={state.isLoadingAI}
            >
              {action}
            </button>
          ))}
        </div>
      </div>
    </aside>
  );
};

export default AIPanel;
