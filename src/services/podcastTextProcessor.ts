export interface PodcastScript {
  id: string;
  title: string;
  intro: string;
  takeaways: string[];
  conclusion: string;
  fullScript: string;
  originalResponse: string;
  createdAt: Date;
  duration?: number;
}

interface PodcastSettings {
  preambleTemplate: string;
  closingTemplate: string;
  voiceSettings: {
    rate: number;
    pitch: number;
    volume: number;
  };
  brandingSettings: {
    showName: string;
    tagline: string;
    disclaimer: string;
  };
}

export class PodcastTextProcessor {
  
  /**
   * Load podcast settings from localStorage with defaults
   */
  private static loadPodcastSettings(): PodcastSettings {
    const defaultSettings: PodcastSettings = {
      preambleTemplate: `Hi, this is {showName}. Here's what I found on your query.`,
      closingTemplate: `That's all for today's {showName} analysis. Remember, this information is for educational purposes only and should not be considered financial advice. Always do your own research before making investment decisions. Thanks for listening.`,
      voiceSettings: {
        rate: 0.9,
        pitch: 1.0,
        volume: 1.0
      },
      brandingSettings: {
        showName: 'The Lit-Up Pod',
        tagline: 'Your source for data-driven financial analysis',
        disclaimer: 'This information is for educational purposes only and should not be considered financial advice.'
      }
    };

    try {
      const savedSettings = localStorage.getItem('podcast_settings');
      if (savedSettings) {
        const parsed = JSON.parse(savedSettings);
        return { ...defaultSettings, ...parsed };
      }
    } catch (error) {
      console.error('Error loading podcast settings:', error);
    }

    return defaultSettings;
  }

  /**
   * Creates a clean, podcast-optimized version of AI response using LLM
   * Generates natural-sounding content with proper financial number pronunciation
   */
  static async createPodcastScript(aiResponse: string, companyName?: string): Promise<PodcastScript> {
    try {
      // Generate natural podcast content using LLM
      const podcastContent = await this.generateNaturalPodcastContent(aiResponse, companyName);
      
      const title = companyName 
        ? `${companyName} Analysis | The Lit-Up Pod` 
        : 'Market Analysis | The Lit-Up Pod';
      
      return {
        id: this.generateId(),
        title,
        intro: podcastContent.intro,
        takeaways: podcastContent.takeaways,
        conclusion: podcastContent.conclusion,
        fullScript: podcastContent.fullScript,
        originalResponse: aiResponse,
        createdAt: new Date()
      };
    } catch (error) {
      console.error('Error generating LLM podcast content, falling back to basic processing:', error);
      // Fallback to basic processing if LLM fails
      return this.createBasicPodcastScript(aiResponse, companyName);
    }
  }

  /**
   * Generates natural-sounding podcast content using LLM with proper financial pronunciation
   */
  private static async generateNaturalPodcastContent(aiResponse: string, companyName?: string): Promise<{
    intro: string;
    takeaways: string[];
    conclusion: string;
    fullScript: string;
  }> {
    const prompt = this.createPodcastPrompt(aiResponse, companyName);
    
    // Get API key from localStorage (same as main application)
    const apiKey = localStorage.getItem('openai_api_key');
    if (!apiKey) {
      throw new Error('OpenAI API key not found. Please set your API key in settings.');
    }
    
    // Use OpenAI API directly (same pattern as main application)
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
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
            content: 'You are a professional financial data presenter. Generate natural, conversational podcast scripts that present ONLY factual information without opinions, recommendations, or predictions. Optimize for text-to-speech with proper financial number pronunciation.'
          },
          {
            role: 'user',
            content: prompt
          }
        ],
        temperature: 0.7,
        max_tokens: 1500
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenAI API request failed: ${response.status} ${response.statusText} - ${errorText}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    
    if (!content) {
      throw new Error('No content received from OpenAI API');
    }

    return this.parseLLMResponse(content);
  }

  /**
   * Creates a detailed prompt for generating natural podcast content
   */
  private static createPodcastPrompt(aiResponse: string, companyName?: string): string {
    return `You are a professional podcast host for "The Lit-Up Pod" where breakthrough conversations illuminate new possibilities. Transform the following analysis into a natural, conversational podcast script optimized for text-to-speech.

IMPORTANT REQUIREMENTS:
1. Write numbers in a way that sounds natural when spoken:
   - "$1.2 billion" not "$1,200,000,000"
   - "twenty-three point five percent" not "23.5%"
   - "Q3 2024" as "third quarter twenty twenty-four"
   - "P/E ratio" as "price to earnings ratio"
   - "EBITDA" as "E-B-I-T-D-A"

2. Use conversational, natural language:
   - "Let's look at" instead of "We will analyze"
   - "What we see here is" instead of "It should be noted"
   - "The data shows" instead of "In conclusion"

3. Structure as:
   - Brief engaging intro (2-3 sentences)
   - 3-5 key takeaways as separate points (NO numbering - make each flow naturally)
   - Concise conclusion with disclaimer

4. CRITICAL: Stay purely factual and objective:
   - NO opinions, recommendations, or investment advice
   - NO words like "good", "bad", "excellent", "poor", "should", "recommend"
   - NO predictions about future performance
   - Only present data and facts as they are
   - Use neutral language: "increased", "decreased", "shows", "indicates"

5. Keep it professional but conversational and natural
6. Avoid jargon without explanation
7. Make it sound like a human host presenting facts, not opinions
8. Create smooth transitions between points
9. Each takeaway should flow naturally with varied starters:
   - "The data shows...", "We can see that...", "The numbers indicate..."
   - "Looking at the financials...", "The report reveals...", "According to the data..."
   - "Another key metric shows...", "The figures also indicate..."
10. Add natural pauses and breathing room in the script

Company: ${companyName || 'Market Analysis'}

Original Analysis:
${aiResponse}

Generate the podcast script in this exact JSON format:
{
  "intro": "Your engaging intro here",
  "takeaways": [
    "The data shows that revenue increased twenty-three percent this quarter...",
    "We can see that profit margins expanded from fifteen to eighteen percent...",
    "The numbers indicate they allocated two hundred million dollars to AI development..."
  ],
  "conclusion": "Your conclusion with disclaimer"
}`;
  }

  /**
   * Parses LLM response and extracts podcast components
   */
  private static parseLLMResponse(content: string): {
    intro: string;
    takeaways: string[];
    conclusion: string;
    fullScript: string;
  } {
    try {
      // Try to extract JSON from the response
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error('No JSON found in response');
      }

      const parsed = JSON.parse(jsonMatch[0]);
      
      const intro = parsed.intro || 'Welcome to The Lit-Up Pod.';
      const takeaways = Array.isArray(parsed.takeaways) ? parsed.takeaways : [];
      const conclusion = parsed.conclusion || 'Thank you for listening to The Lit-Up Pod.';
      
      const fullScript = this.assembleFullScript(intro, takeaways, conclusion);
      
      return { intro, takeaways, conclusion, fullScript };
    } catch (error) {
      console.error('Error parsing LLM response:', error);
      // Return fallback content
      return {
        intro: 'Welcome to The Lit-Up Pod, where breakthrough conversations illuminate new possibilities.',
        takeaways: ['Analysis is being processed.'],
        conclusion: 'Thank you for listening. Remember, this is not financial advice.',
        fullScript: 'Welcome to The Lit-Up Pod. Analysis is being processed. Thank you for listening.'
      };
    }
  }

  /**
   * Fallback method for basic podcast script generation
   */
  private static createBasicPodcastScript(aiResponse: string, companyName?: string): PodcastScript {
    const cleanedText = this.cleanTextForPodcast(aiResponse);
    const takeaways = this.extractTopTakeaways(cleanedText);
    
    const title = companyName 
      ? `${companyName} Analysis | The Lit-Up Pod` 
      : 'Market Analysis | The Lit-Up Pod';
    
    const intro = this.generateEngagingIntro(companyName);
    const conclusion = this.generateEngagingConclusion();
    const fullScript = this.assembleFullScript(intro, takeaways, conclusion);
    
    return {
      id: this.generateId(),
      title,
      intro,
      takeaways,
      conclusion,
      fullScript,
      originalResponse: aiResponse,
      createdAt: new Date()
    };
  }

  /**
   * Removes citations, formatting, and cleans text for speech
   */
  private static cleanTextForPodcast(text: string): string {
    return text
      // Remove citations like [1], [2], etc.
      .replace(/\[\d+\]/g, '')
      // Remove URLs
      .replace(/https?:\/\/[^\s]+/g, '')
      // Remove markdown formatting
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/#{1,6}\s*/g, '')
      // Remove bullet point markers but keep content
      .replace(/^[-*+]\s+/gm, '')
      // Clean up extra whitespace
      .replace(/\s+/g, ' ')
      .replace(/\n\s*\n/g, '\n')
      .trim();
  }

  /**
   * Extracts the most important takeaways from the response
   */
  private static extractTopTakeaways(cleanedText: string): string[] {
    const sentences = cleanedText.split(/[.!?]+/).filter(s => s.trim().length > 20);
    const takeaways: string[] = [];
    
    // Look for key financial indicators and insights
    const keywordPatterns = [
      /revenue|sales|income/i,
      /profit|margin|earnings/i,
      /growth|increase|decrease/i,
      /market|competition|industry/i,
      /risk|opportunity|challenge/i,
      /outlook|forecast|projection/i
    ];

    // Score sentences based on financial relevance
    const scoredSentences = sentences.map(sentence => {
      let score = 0;
      keywordPatterns.forEach(pattern => {
        if (pattern.test(sentence)) score += 1;
      });
      
      // Prefer sentences with numbers/percentages
      if (/\d+%|\$\d+|\d+\.\d+/i.test(sentence)) score += 2;
      
      // Prefer shorter, clearer sentences for podcast
      if (sentence.length < 150) score += 1;
      
      return { sentence: sentence.trim(), score };
    });

    // Get top 5-7 takeaways
    const topSentences = scoredSentences
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 7)
      .map(item => item.sentence);

    // Clean and format for speech
    topSentences.forEach(sentence => {
      if (sentence.length > 10) {
        const cleanSentence = this.formatForSpeech(sentence);
        takeaways.push(cleanSentence);
      }
    });

    return takeaways.slice(0, 5); // Limit to top 5 for podcast brevity
  }

  /**
   * Formats text specifically for natural speech
   */
  private static formatForSpeech(text: string): string {
    return text
      // Convert percentages to spoken form
      .replace(/(\d+)%/g, '$1 percent')
      // Convert currency to spoken form
      .replace(/\$(\d+)([BM]?)/g, (_, number, suffix) => {
        const suffixMap: { [key: string]: string } = {
          'B': ' billion dollars',
          'M': ' million dollars',
          '': ' dollars'
        };
        return number + (suffixMap[suffix] || ' dollars');
      })
      // Convert large numbers
      .replace(/(\d+),(\d+)/g, '$1 thousand $2')
      // Make ratios more speakable
      .replace(/(\d+):(\d+)/g, '$1 to $2')
      // Clean up any remaining formatting
      .replace(/[^\w\s.,!?-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Generates an engaging podcast intro
   */
  private static generateEngagingIntro(companyName?: string): string {
    // Create natural, conversational intros
    const generalIntros = [
      "Welcome to The Lit-Up Pod. Let's explore what the data reveals.",
      "Hi, this is The Lit-Up Pod. Here's what lit up in our analysis.",
      "Welcome to The Lit-Up Pod, where we think, link, and get lit up by insights.",
      "This is The Lit-Up Pod. Let's illuminate what we discovered."
    ];
    
    const companyIntros = [
      `Welcome to The Lit-Up Pod. Let's explore what lit up in our ${companyName} analysis.`,
      `This is The Lit-Up Pod. Here's what the ${companyName} data reveals.`,
      `Welcome to The Lit-Up Pod, where we illuminate insights about ${companyName}.`,
      `This is The Lit-Up Pod. Let's think through what we discovered about ${companyName}.`
    ];
    
    if (companyName) {
      const randomIndex = Math.floor(Math.random() * companyIntros.length);
      return companyIntros[randomIndex];
    }
    
    const randomIndex = Math.floor(Math.random() * generalIntros.length);
    return generalIntros[randomIndex];
  }

  /**
   * Generates a professional conclusion
   */
  private static generateEngagingConclusion(): string {
    const conclusions = [
      "Every great idea starts with a spark. Thanks for letting us be part of your thinking journey on The Lit-Up Pod. Go out there and light up the world with your ideas!",
      "That's a wrap on today's Lit-Up Pod. Remember, these insights are just the beginning - keep connecting ideas and discovering new possibilities.",
      "Thanks for getting lit up with us today. This is The Lit-Up Pod, where breakthrough conversations illuminate new possibilities. Think. Link. Lit-Up.",
      "Every insight starts with curiosity. Thanks for exploring these connections with us on The Lit-Up Pod. Keep thinking, keep linking, and stay lit up!"
    ];
    
    const randomIndex = Math.floor(Math.random() * conclusions.length);
    return conclusions[randomIndex];
  }

  /**
   * Assembles the complete podcast script
   */
  private static assembleFullScript(intro: string, takeaways: string[], conclusion: string): string {
    let script = intro + '\n\n';
    
    takeaways.forEach((takeaway, index) => {
      script += `Key insight number ${index + 1}: ${takeaway}\n\n`;
    });
    
    script += conclusion;
    return script;
  }

  /**
   * Generates a unique ID for the podcast
   */
  private static generateId(): string {
    return `podcast_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Estimates podcast duration based on script length
   */
  static estimateDuration(script: string): number {
    // Average speaking rate: ~150 words per minute
    const wordCount = script.split(/\s+/).length;
    const estimatedMinutes = Math.ceil(wordCount / 150);
    return estimatedMinutes;
  }

  /**
   * Validates if text is suitable for podcast conversion
   */
  static validateForPodcast(text: string): { isValid: boolean; reason?: string } {
    if (!text || text.trim().length < 100) {
      return { isValid: false, reason: 'Text too short for meaningful podcast' };
    }
    
    if (text.length > 10000) {
      return { isValid: false, reason: 'Text too long - consider summarizing first' };
    }
    
    // Check for financial content
    const hasFinancialContent = /revenue|profit|sales|earnings|growth|market|financial|analysis/i.test(text);
    if (!hasFinancialContent) {
      return { isValid: false, reason: 'Content does not appear to be financial analysis' };
    }
    
    return { isValid: true };
  }
}
