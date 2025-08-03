// AI Service - Handles all AI provider integrations

import { 
  AIProvider, 
  AIRequest, 
  AIResponse, 
  TokenLimit,
  AIServiceConfig,
  AIError
} from '../types/ai.types';
import { TOKEN_LIMITS } from '../utils/constants';
import { getFromLocalStorage } from '../utils/helpers';

class AIService {
  private config: AIServiceConfig;

  constructor(config: AIServiceConfig = {}) {
    this.config = {
      timeout: 30000,
      retries: 3,
      ...config,
    };
  }

  /**
   * Send a request to the specified AI provider
   */
  async sendRequest(request: AIRequest): Promise<AIResponse> {
    const { provider, prompt, tokenLimit, context } = request;
    
    try {
      // Get API key for the provider
      const apiKey = this.getAPIKey(provider);
      if (!apiKey) {
        throw new AIError(`No API key found for ${provider}`, 'MISSING_API_KEY');
      }

      // Build the enhanced prompt
      const enhancedPrompt = this.buildEnhancedPrompt(prompt, context);
      
      // Get token limit value
      const maxTokens = TOKEN_LIMITS[tokenLimit];

      // Route to appropriate provider
      switch (provider) {
        case 'openai':
          return await this.sendToOpenAI(enhancedPrompt, maxTokens, apiKey);
        case 'claude':
          return await this.sendToClaude(enhancedPrompt, maxTokens, apiKey);
        case 'perplexity':
          return await this.sendToPerplexity(enhancedPrompt, maxTokens, apiKey);
        case 'gemini':
          return await this.sendToGemini(enhancedPrompt, maxTokens, apiKey);
        default:
          throw new AIError(`Unsupported provider: ${provider}`, 'UNSUPPORTED_PROVIDER');
      }
    } catch (error) {
      if (error instanceof AIError) {
        throw error;
      }
      throw new AIError(
        `Failed to send request to ${provider}: ${error instanceof Error ? error.message : 'Unknown error'}`,
        'REQUEST_FAILED'
      );
    }
  }

  /**
   * Send request to OpenAI GPT-4
   */
  private async sendToOpenAI(prompt: string, maxTokens: number, apiKey: string): Promise<AIResponse> {
    const startTime = Date.now();
    
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages: [
          {
            role: 'system',
            content: 'You are an expert network analyst helping users understand complex business relationships and network structures.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: maxTokens,
      }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new AIError(
        error.error?.message || `OpenAI API error: ${response.status}`,
        'API_ERROR'
      );
    }

    const data = await response.json();
    const endTime = Date.now();

    return {
      content: data.choices[0]?.message?.content || 'No response generated',
      provider: 'openai',
      tokenCount: data.usage?.total_tokens || 0,
      cost: this.calculateCost('openai', data.usage?.total_tokens || 0),
      responseTime: endTime - startTime,
      metadata: {
        model: 'gpt-4o',
        finishReason: data.choices[0]?.finish_reason,
        usage: data.usage,
      },
    };
  }

  /**
   * Send request to Anthropic Claude
   */
  private async sendToClaude(prompt: string, maxTokens: number, apiKey: string): Promise<AIResponse> {
    const startTime = Date.now();
    
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model: 'claude-3-sonnet-20240229',
        max_tokens: maxTokens,
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new AIError(
        error.error?.message || `Claude API error: ${response.status}`,
        'API_ERROR'
      );
    }

    const data = await response.json();
    const endTime = Date.now();

    return {
      content: data.content[0]?.text || 'No response generated',
      provider: 'claude',
      tokenCount: data.usage?.input_tokens + data.usage?.output_tokens || 0,
      cost: this.calculateCost('claude', data.usage?.input_tokens + data.usage?.output_tokens || 0),
      responseTime: endTime - startTime,
      metadata: {
        model: 'claude-3-sonnet-20240229',
        stopReason: data.stop_reason,
        usage: data.usage,
      },
    };
  }

  /**
   * Send request to Perplexity AI
   */
  private async sendToPerplexity(prompt: string, maxTokens: number, apiKey: string): Promise<AIResponse> {
    const startTime = Date.now();
    
    const response = await fetch('https://api.perplexity.ai/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'llama-3.1-sonar-large-128k-online',
        messages: [
          {
            role: 'system',
            content: 'You are an expert network analyst with access to real-time information.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: maxTokens,
      }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new AIError(
        error.error?.message || `Perplexity API error: ${response.status}`,
        'API_ERROR'
      );
    }

    const data = await response.json();
    const endTime = Date.now();

    return {
      content: data.choices[0]?.message?.content || 'No response generated',
      provider: 'perplexity',
      tokenCount: data.usage?.total_tokens || 0,
      cost: this.calculateCost('perplexity', data.usage?.total_tokens || 0),
      responseTime: endTime - startTime,
      metadata: {
        model: 'llama-3.1-sonar-large-128k-online',
        finishReason: data.choices[0]?.finish_reason,
        usage: data.usage,
      },
    };
  }

  /**
   * Send request to Google Gemini
   */
  private async sendToGemini(prompt: string, maxTokens: number, apiKey: string): Promise<AIResponse> {
    const startTime = Date.now();
    
    const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-pro:generateContent?key=${apiKey}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                text: prompt
              }
            ]
          }
        ],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: maxTokens,
        },
      }),
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new AIError(
        error.error?.message || `Gemini API error: ${response.status}`,
        'API_ERROR'
      );
    }

    const data = await response.json();
    const endTime = Date.now();

    const content = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No response generated';
    const tokenCount = this.estimateTokenCount(content); // Gemini doesn't provide token count

    return {
      content,
      provider: 'gemini',
      tokenCount,
      cost: this.calculateCost('gemini', tokenCount),
      responseTime: endTime - startTime,
      metadata: {
        model: 'gemini-pro',
        finishReason: data.candidates?.[0]?.finishReason,
        safetyRatings: data.candidates?.[0]?.safetyRatings,
      },
    };
  }

  /**
   * Build enhanced prompt with context
   */
  private buildEnhancedPrompt(prompt: string, context?: any): string {
    let enhancedPrompt = prompt;

    if (context) {
      enhancedPrompt = `Context: You are analyzing a network visualization with the following information:
- Current mode: ${context.mode || 'analysis'}
- Active nodes: ${context.activeNodes?.length || 0}
- Selected sectors: ${context.selectedSectors?.join(', ') || 'none'}
- Network stats: ${context.networkStats ? JSON.stringify(context.networkStats) : 'not available'}

User Query: ${prompt}

Please provide a detailed analysis based on the network context provided.`;
    }

    return enhancedPrompt;
  }

  /**
   * Get API key for provider from localStorage
   */
  private getAPIKey(provider: AIProvider): string | null {
    const keyMap = {
      openai: 'openai_api_key',
      claude: 'claude_api_key',
      perplexity: 'perplexity_api_key',
      gemini: 'gemini_api_key',
    };

    return getFromLocalStorage(keyMap[provider], null);
  }

  /**
   * Calculate cost based on provider and token count
   */
  private calculateCost(provider: AIProvider, tokenCount: number): number {
    // Approximate costs per 1K tokens (as of 2024)
    const costPer1KTokens = {
      openai: 0.03,      // GPT-4
      claude: 0.015,     // Claude-3 Sonnet
      perplexity: 0.02,  // Sonar Large
      gemini: 0.001,     // Gemini Pro
    };

    return (tokenCount / 1000) * costPer1KTokens[provider];
  }

  /**
   * Estimate token count for providers that don't return it
   */
  private estimateTokenCount(text: string): number {
    // Rough estimation: ~4 characters per token
    return Math.ceil(text.length / 4);
  }

  /**
   * Validate API key format
   */
  validateAPIKey(provider: AIProvider, apiKey: string): boolean {
    const patterns = {
      openai: /^sk-[a-zA-Z0-9]{48}$/,
      claude: /^sk-ant-[a-zA-Z0-9-_]{95}$/,
      perplexity: /^pplx-[a-zA-Z0-9]{56}$/,
      gemini: /^[a-zA-Z0-9-_]{39}$/,
    };

    return patterns[provider]?.test(apiKey) || false;
  }

  /**
   * Get provider status
   */
  async getProviderStatus(provider: AIProvider): Promise<{
    available: boolean;
    hasApiKey: boolean;
    error?: string;
  }> {
    const apiKey = this.getAPIKey(provider);
    
    if (!apiKey) {
      return {
        available: false,
        hasApiKey: false,
        error: 'No API key configured',
      };
    }

    if (!this.validateAPIKey(provider, apiKey)) {
      return {
        available: false,
        hasApiKey: true,
        error: 'Invalid API key format',
      };
    }

    // Could add actual API health check here
    return {
      available: true,
      hasApiKey: true,
    };
  }

  /**
   * Get usage statistics
   */
  getUsageStats(): {
    totalRequests: number;
    totalTokens: number;
    totalCost: number;
    providerBreakdown: Record<AIProvider, { requests: number; tokens: number; cost: number }>;
  } {
    const stats = getFromLocalStorage('ai_usage_stats', {
      totalRequests: 0,
      totalTokens: 0,
      totalCost: 0,
      providerBreakdown: {
        openai: { requests: 0, tokens: 0, cost: 0 },
        claude: { requests: 0, tokens: 0, cost: 0 },
        perplexity: { requests: 0, tokens: 0, cost: 0 },
        gemini: { requests: 0, tokens: 0, cost: 0 },
      },
    });

    return stats;
  }

  /**
   * Update usage statistics
   */
  private updateUsageStats(response: AIResponse): void {
    const stats = this.getUsageStats();
    
    stats.totalRequests++;
    stats.totalTokens += response.tokenCount;
    stats.totalCost += response.cost;
    
    const providerStats = stats.providerBreakdown[response.provider];
    providerStats.requests++;
    providerStats.tokens += response.tokenCount;
    providerStats.cost += response.cost;

    localStorage.setItem('ai_usage_stats', JSON.stringify(stats));
  }
}

// Export singleton instance
export const aiService = new AIService();
export default aiService;
