/**
 * AI Configuration Service
 * 
 * Handles AI prompt generation, configuration, and enhancement logic.
 * Provides centralized AI prompt management for the application.
 */

export interface AIConfiguration {
  defaultTemplate: string;
  maxTokens: number;
  temperature: number;
  model: string;
}

export interface PromptTemplate {
  id: string;
  name: string;
  template: string;
  description?: string;
}

class AIConfigurationService {
  private static instance: AIConfigurationService;
  private configuration: AIConfiguration;
  private templates: PromptTemplate[];

  private constructor() {
    this.configuration = {
      defaultTemplate: `You are an AI assistant helping with data analysis and insights.

CRITICAL FORMATTING RULES:
- Do NOT include inline citations like [text](url) or (source.com)
- Do NOT use markdown links in your response
- Do NOT include parenthetical citations
- Present information cleanly without attribution links
- Only include a "Sources" section at the end if actual sources exist

{ENHANCED_CONTENT}

User Query: {USER_QUERY}

Please provide a comprehensive, well-structured response following the formatting rules above.`,
      maxTokens: 4000,
      temperature: 0.7,
      model: 'gpt-4'
    };

    this.templates = [
      {
        id: 'default',
        name: 'Default Analysis',
        template: this.configuration.defaultTemplate,
        description: 'Standard analysis template with citation prevention'
      }
    ];
  }

  public static getInstance(): AIConfigurationService {
    if (!AIConfigurationService.instance) {
      AIConfigurationService.instance = new AIConfigurationService();
    }
    return AIConfigurationService.instance;
  }

  /**
   * Generate enhanced prompt with formatting rules and content integration
   */
  async generateEnhancedPrompt(
    basePrompt: string,
    enhancedContent: string = '',
    useBulbMode: boolean = true
  ): Promise<string> {
    try {
      let template = this.configuration.defaultTemplate;
      
      // Apply bulb mode enhancements if enabled
      if (useBulbMode && enhancedContent) {
        template = template.replace('{ENHANCED_CONTENT}', enhancedContent);
      } else {
        template = template.replace('{ENHANCED_CONTENT}', '');
      }
      
      // Insert the user query
      template = template.replace('{USER_QUERY}', basePrompt);
      
      // Add additional formatting rules to prevent citations
      const formattingRules = `

ADDITIONAL FORMATTING REQUIREMENTS:
- Ensure clean, professional presentation
- No inline citations or markdown links
- Focus on factual, actionable insights
- Structure response with clear headings and bullet points where appropriate`;

      return template + formattingRules;
    } catch (error) {
      console.error('Error generating enhanced prompt:', error);
      return basePrompt; // Fallback to base prompt
    }
  }

  /**
   * Get current AI configuration
   */
  getConfiguration(): AIConfiguration {
    return { ...this.configuration };
  }

  /**
   * Update AI configuration
   */
  updateConfiguration(updates: Partial<AIConfiguration>): void {
    this.configuration = { ...this.configuration, ...updates };
  }

  /**
   * Get available prompt templates
   */
  getTemplates(): PromptTemplate[] {
    return [...this.templates];
  }

  /**
   * Add a new prompt template
   */
  addTemplate(template: PromptTemplate): void {
    this.templates.push(template);
  }

  /**
   * Update an existing template
   */
  updateTemplate(id: string, updates: Partial<PromptTemplate>): void {
    const index = this.templates.findIndex(t => t.id === id);
    if (index !== -1) {
      this.templates[index] = { ...this.templates[index], ...updates };
    }
  }

  /**
   * Delete a template
   */
  deleteTemplate(id: string): void {
    this.templates = this.templates.filter(t => t.id !== id);
  }

  /**
   * Get template by ID
   */
  getTemplate(id: string): PromptTemplate | undefined {
    return this.templates.find(t => t.id === id);
  }
}

export default AIConfigurationService;
