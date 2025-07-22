// LLM Cost Calculator
// Pricing as of January 2025 (prices may change)

export interface LLMCostInfo {
  provider: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  inputCost: number;
  outputCost: number;
  totalCost: number;
  currency: string;
}

export interface LLMPricing {
  inputPricePerToken: number;
  outputPricePerToken: number;
  model: string;
}

// Current pricing (per 1M tokens)
export const LLM_PRICING: Record<string, LLMPricing> = {
  'openai': {
    inputPricePerToken: 0.0025 / 1000000, // $2.50 per 1M input tokens
    outputPricePerToken: 0.01 / 1000000,  // $10.00 per 1M output tokens
    model: 'GPT-4o'
  },
  'claude': {
    inputPricePerToken: 0.003 / 1000000,  // $3.00 per 1M input tokens
    outputPricePerToken: 0.015 / 1000000, // $15.00 per 1M output tokens
    model: 'Claude 3.5 Sonnet'
  },
  'perplexity': {
    inputPricePerToken: 0.002 / 1000000,  // $2.00 per 1M input tokens
    outputPricePerToken: 0.002 / 1000000, // $2.00 per 1M output tokens
    model: 'Perplexity AI'
  },
  'gemini': {
    inputPricePerToken: 0.00125 / 1000000, // $1.25 per 1M input tokens
    outputPricePerToken: 0.005 / 1000000,  // $5.00 per 1M output tokens
    model: 'Gemini 2.5 Flash'
  }
};

/**
 * Estimate token count from text (rough approximation)
 * 1 token ≈ 4 characters for English text
 */
export function estimateTokenCount(text: string): number {
  if (!text) return 0;
  // More accurate estimation: consider words, punctuation, etc.
  const words = text.trim().split(/\s+/).length;
  const chars = text.length;
  
  // Rough estimation: 1 token per 4 characters, but at least 1 token per word
  return Math.max(Math.ceil(chars / 4), words);
}

/**
 * Calculate LLM inference cost
 */
export function calculateLLMCost(
  provider: string,
  inputText: string,
  outputText: string
): LLMCostInfo {
  const pricing = LLM_PRICING[provider];
  
  if (!pricing) {
    return {
      provider,
      model: 'Unknown',
      inputTokens: 0,
      outputTokens: 0,
      inputCost: 0,
      outputCost: 0,
      totalCost: 0,
      currency: 'USD'
    };
  }

  const inputTokens = estimateTokenCount(inputText);
  const outputTokens = estimateTokenCount(outputText);
  
  const inputCost = inputTokens * pricing.inputPricePerToken;
  const outputCost = outputTokens * pricing.outputPricePerToken;
  const totalCost = inputCost + outputCost;

  return {
    provider,
    model: pricing.model,
    inputTokens,
    outputTokens,
    inputCost,
    outputCost,
    totalCost,
    currency: 'USD'
  };
}

/**
 * Format cost for display
 */
export function formatCost(cost: number, currency: string = 'USD'): string {
  if (cost < 0.001) {
    return `<$0.001`;
  }
  
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: 3,
    maximumFractionDigits: 4
  }).format(cost);
}

/**
 * Get cost breakdown text
 */
export function getCostBreakdown(costInfo: LLMCostInfo): string {
  const { inputTokens, outputTokens, inputCost, outputCost, totalCost, currency } = costInfo;
  
  return `Input: ${inputTokens.toLocaleString()} tokens (${formatCost(inputCost, currency)}) + Output: ${outputTokens.toLocaleString()} tokens (${formatCost(outputCost, currency)}) = ${formatCost(totalCost, currency)}`;
}

/**
 * Session cost tracking
 */
export class LLMCostTracker {
  private sessionCosts: LLMCostInfo[] = [];
  
  addCost(costInfo: LLMCostInfo): void {
    this.sessionCosts.push(costInfo);
  }
  
  getSessionTotal(): number {
    return this.sessionCosts.reduce((total, cost) => total + cost.totalCost, 0);
  }
  
  getSessionCosts(): LLMCostInfo[] {
    return [...this.sessionCosts];
  }
  
  clearSession(): void {
    this.sessionCosts = [];
  }
  
  getProviderTotal(provider: string): number {
    return this.sessionCosts
      .filter(cost => cost.provider === provider)
      .reduce((total, cost) => total + cost.totalCost, 0);
  }
}
