import { GoogleGenerativeAI } from '@google/generative-ai';
import { AIProvider } from '../types';

// API Response Types
interface OpenAIResponseItem {
  type: string;
  content?: Array<{ text: string }>;
}

interface OpenAIResponsesAPIFormat {
  object: string;
  output_text?: string;
  output?: OpenAIResponseItem[];
}

// Mock response interface for compatibility
interface MockResponse {
  ok: boolean;
  status?: number;
  json: () => Promise<unknown>;
}

export class AIService {
  private static instance: AIService;

  public static getInstance(): AIService {
    if (!AIService.instance) {
      AIService.instance = new AIService();
    }
    return AIService.instance;
  }

  async sendPrompt(
    provider: AIProvider,
    apiKey: string,
    prompt: string,
    enhancedPrompt: string
  ): Promise<string> {
    // Suppress unused variable warning - prompt may be used for logging/debugging
    void prompt;
    
    if (!apiKey) {
      throw new Error(`API key required for ${provider}`);
    }

    try {
      let response: Response | MockResponse;

      switch (provider) {
        case 'openai':
          response = await this.callOpenAI(apiKey, enhancedPrompt);
          break;
        case 'claude':
          response = await this.callClaude(apiKey, enhancedPrompt);
          break;
        case 'perplexity':
          response = await this.callPerplexity(apiKey, enhancedPrompt);
          break;
        case 'gemini':
          response = await this.callGemini(apiKey, enhancedPrompt);
          break;
        default:
          throw new Error(`Unsupported AI provider: ${provider}`);
      }

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(`API returned ${response.status}: ${JSON.stringify(errorData)}`);
      }

      const data = await response.json();
      return this.parseResponse(provider, data);
    } catch (error) {
      console.error(`Error calling ${provider} API:`, error);
      throw error;
    }
  }

  private async callOpenAI(apiKey: string, prompt: string): Promise<Response> {
    // Try new Responses API first
    try {
      const response = await fetch('https://api.openai.com/v1/responses', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-4.1',
          tools: [
            {
              type: 'web_search_preview',
              search_context_size: 'medium'
            }
          ],
          input: prompt
        })
      });

      // If Responses API fails, fallback to chat completions
      if (!response.ok && response.status === 404) {
        return this.callOpenAIChatCompletions(apiKey, prompt);
      }

      return response;
    } catch (fetchError) {
      console.log('Responses API failed, falling back to chat completions:', fetchError);
      return this.callOpenAIChatCompletions(apiKey, prompt);
    }
  }

  private async callOpenAIChatCompletions(apiKey: string, prompt: string): Promise<Response> {
    return fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-4o',
        messages: [
          {
            role: 'system',
            content: 'You are a helpful assistant. When asked about current events, financial data, or recent information, please indicate if you need real-time data and suggest where the user can find the most current information.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 1000
      })
    });
  }

  private async callClaude(apiKey: string, prompt: string): Promise<Response> {
    return fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-3-5-sonnet-20241022',
        max_tokens: 1000,
        messages: [
          {
            role: 'user',
            content: prompt
          }
        ]
      })
    });
  }

  private async callPerplexity(apiKey: string, prompt: string): Promise<Response> {
    return fetch('https://api.perplexity.ai/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'llama-3.1-sonar-large-128k-online',
        messages: [
          {
            role: 'system',
            content: 'You are a helpful assistant with access to real-time web search. Always provide current, accurate information with sources when available.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 1000
      })
    });
  }

  private async callGemini(apiKey: string, prompt: string): Promise<MockResponse> {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-2.5-flash' });
    
    const geminiResponse = await model.generateContent(prompt);
    const geminiText = geminiResponse.response.text();
    
    // Create a mock response object to match the expected format
    return {
      ok: true,
      json: async () => ({ geminiText })
    };
  }

  private parseResponse(provider: AIProvider, data: unknown): string {
    switch (provider) {
      case 'openai':
        return this.parseOpenAIResponse(data);
      case 'claude':
        return this.parseClaudeResponse(data);
      case 'perplexity':
        return this.parsePerplexityResponse(data);
      case 'gemini':
        return this.parseGeminiResponse(data);
      default:
        throw new Error(`Unsupported provider response format: ${provider}`);
    }
  }

  private parseOpenAIResponse(data: unknown): string {
    // Handle Responses API format (has object: 'response')
    if ((data as OpenAIResponsesAPIFormat).object === 'response') {
      const responseData = data as OpenAIResponsesAPIFormat;
      // Try direct output_text first
      if (responseData.output_text) {
        return responseData.output_text;
      }
      // Try to extract from output array
      else if (responseData.output && Array.isArray(responseData.output)) {
        const messageItem = responseData.output.find((item: OpenAIResponseItem) => item.type === 'message');
        if (messageItem && messageItem.content && messageItem.content[0] && messageItem.content[0].text) {
          return messageItem.content[0].text;
        } else {
          throw new Error('Could not parse Responses API output format');
        }
      } else {
        throw new Error('Responses API format not recognized');
      }
    }
    // Fallback to traditional chat completions format
    else if (data.choices && data.choices[0] && data.choices[0].message) {
      return data.choices[0].message.content;
    }
    // Try to extract from response array format (legacy)
    else if (Array.isArray(data) && data.length > 0) {
      const messageItem = data.find((item: OpenAIResponseItem) => item.type === 'message');
      if (messageItem && messageItem.content && messageItem.content[0] && messageItem.content[0].text) {
        return messageItem.content[0].text;
      } else {
        throw new Error('Could not parse OpenAI response format');
      }
    } else {
      throw new Error('Could not parse OpenAI response format');
    }
  }

  private parseClaudeResponse(data: unknown): string {
    const claudeData = data as { content?: Array<{ text?: string }> };
    if (claudeData.content && claudeData.content[0] && claudeData.content[0].text) {
      return claudeData.content[0].text;
    } else {
      throw new Error('Invalid Claude response format');
    }
  }

  private parsePerplexityResponse(data: unknown): string {
    const perplexityData = data as { choices?: Array<{ message?: { content?: string } }> };
    if (perplexityData.choices && perplexityData.choices[0] && perplexityData.choices[0].message) {
      return perplexityData.choices[0].message.content || '';
    } else {
      throw new Error('Invalid Perplexity response format');
    }
  }

  private parseGeminiResponse(data: unknown): string {
    const geminiData = data as { geminiText?: string };
    if (geminiData.geminiText) {
      return geminiData.geminiText;
    } else {
      throw new Error('Invalid Gemini response format');
    }
  }
}
