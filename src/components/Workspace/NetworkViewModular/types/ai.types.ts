// AI Integration Type Definitions

export interface LLMProvider {
  id: string;
  name: string;
  icon: string;
  baseUrl: string;
  models: string[];
  maxTokens: number;
  costPerToken: number;
}

export interface TokenLimitConfig {
  quick: number;
  detailed: number;
  comprehensive: number;
}

export interface AIProviderConfig {
  openai: LLMProvider;
  claude: LLMProvider;
  perplexity: LLMProvider;
  gemini: LLMProvider;
}

export interface PromptTemplate {
  id: string;
  name: string;
  template: string;
  variables: string[];
  category: 'analysis' | 'interactive' | 'general';
}

export interface AIRequest {
  id: string;
  prompt: string;
  provider: string;
  model: string;
  tokenLimit: number;
  temperature: number;
  timestamp: Date;
}

export interface AIResponse {
  id: string;
  requestId: string;
  content: string;
  provider: string;
  model: string;
  tokensUsed: number;
  cost: number;
  duration: number;
  timestamp: Date;
  error?: string;
}

export interface CostTracker {
  totalCost: number;
  requestCount: number;
  tokenCount: number;
  costByProvider: Record<string, number>;
  lastReset: Date;
}

export interface PromptEnhancement {
  originalPrompt: string;
  enhancedPrompt: string;
  enhancements: string[];
  confidence: number;
}

// OpenAI Specific Types
export interface OpenAIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface OpenAIRequest {
  model: string;
  messages: OpenAIMessage[];
  max_tokens: number;
  temperature: number;
  stream?: boolean;
}

export interface OpenAIResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: OpenAIMessage;
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

// Claude Specific Types
export interface ClaudeRequest {
  model: string;
  max_tokens: number;
  messages: Array<{
    role: 'user' | 'assistant';
    content: string;
  }>;
  temperature?: number;
}

export interface ClaudeResponse {
  id: string;
  type: string;
  role: string;
  content: Array<{
    type: string;
    text: string;
  }>;
  model: string;
  stop_reason: string;
  stop_sequence: string | null;
  usage: {
    input_tokens: number;
    output_tokens: number;
  };
}

// Gemini Specific Types
export interface GeminiRequest {
  contents: Array<{
    parts: Array<{
      text: string;
    }>;
  }>;
  generationConfig: {
    maxOutputTokens: number;
    temperature: number;
  };
}

export interface GeminiResponse {
  candidates: Array<{
    content: {
      parts: Array<{
        text: string;
      }>;
    };
    finishReason: string;
    index: number;
    safetyRatings: Array<{
      category: string;
      probability: string;
    }>;
  }>;
  usageMetadata: {
    promptTokenCount: number;
    candidatesTokenCount: number;
    totalTokenCount: number;
  };
}

// Error Types
export interface AIError {
  code: string;
  message: string;
  provider: string;
  timestamp: Date;
  details?: any;
}

export type AIErrorCode = 
  | 'INVALID_API_KEY'
  | 'RATE_LIMIT_EXCEEDED'
  | 'INSUFFICIENT_QUOTA'
  | 'MODEL_NOT_AVAILABLE'
  | 'NETWORK_ERROR'
  | 'TIMEOUT'
  | 'INVALID_REQUEST'
  | 'UNKNOWN_ERROR';
