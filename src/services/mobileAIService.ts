/**
 * Mobile AI Service - Simplified AI integration for mobile interface
 */

interface AIResponse {
  success: boolean;
  response: string;
  error?: string;
}

export class MobileAIService {
  private static readonly API_ENDPOINT = 'https://api.openai.com/v1/chat/completions';

  /**
   * Get AI response for a financial query
   */
  static async getAnalysis(query: string): Promise<AIResponse> {
    try {
      // Get API key from localStorage
      const apiKey = localStorage.getItem('openai_api_key');
      
      if (!apiKey) {
        return {
          success: false,
          response: '',
          error: 'OpenAI API key not found. Please set your API key in the settings.'
        };
      }

      const response = await fetch(this.API_ENDPOINT, {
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
              content: `You are a professional financial analyst providing factual, data-driven analysis. 
              
              IMPORTANT GUIDELINES:
              - Provide factual, objective analysis only
              - NO investment advice or recommendations
              - NO opinions like "good", "bad", "excellent", "poor"
              - NO predictions about future performance
              - Use neutral language: "increased", "decreased", "shows", "indicates"
              - Focus on data, metrics, and observable trends
              - Include relevant financial ratios and metrics when applicable
              - Cite data sources when possible
              - Keep responses comprehensive but concise for mobile reading
              
              Format your response with clear sections and bullet points for mobile readability.`
            },
            {
              role: 'user',
              content: query
            }
          ],
          temperature: 0.3,
          max_tokens: 1500
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error?.message || `API request failed with status ${response.status}`);
      }

      const data = await response.json();
      const aiResponse = data.choices?.[0]?.message?.content;

      if (!aiResponse) {
        throw new Error('No response content received from AI');
      }

      return {
        success: true,
        response: aiResponse.trim()
      };

    } catch (error) {
      console.error('Mobile AI Service Error:', error);
      
      return {
        success: false,
        response: '',
        error: error instanceof Error ? error.message : 'An unexpected error occurred'
      };
    }
  }

  /**
   * Extract company name from query (simple heuristic)
   */
  static extractCompanyName(query: string): string {
    // Simple pattern matching for common company references
    const patterns = [
      /(?:analyze|analysis of|about|for)\s+([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)*)/i,
      /([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z]+)*)\s+(?:stock|shares|earnings|revenue)/i,
      /\b([A-Z]{2,5})\b/g // Ticker symbols
    ];

    for (const pattern of patterns) {
      const match = query.match(pattern);
      if (match && match[1]) {
        return match[1].trim();
      }
    }

    return '';
  }

  /**
   * Validate API key format
   */
  static validateApiKey(apiKey: string): boolean {
    return apiKey.startsWith('sk-') && apiKey.length > 20;
  }

  /**
   * Check if API key is available
   */
  static hasApiKey(): boolean {
    const apiKey = localStorage.getItem('openai_api_key');
    return apiKey ? this.validateApiKey(apiKey) : false;
  }
}
