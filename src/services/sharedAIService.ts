import { AIService } from '../components/Workspace/ModularNetworkView/services/aiService';
import { AIProvider } from '../components/Workspace/ModularNetworkView/types';
import { generateLLMPromptForAI, MagicToolsInputs } from '../utils/promptGenerator';
import { NetworkState } from '../types';

/**
 * SharedAIService - Unified AI service for both desktop and mobile
 * 
 * This service provides the same enhanced prompt functionality used by the desktop
 * version, ensuring mobile gets the exact same AI experience as desktop.
 */
export class SharedAIService {
  private static instance: SharedAIService;

  public static getInstance(): SharedAIService {
    if (!SharedAIService.instance) {
      SharedAIService.instance = new SharedAIService();
    }
    return SharedAIService.instance;
  }



  /**
   * Enhanced query processing for mobile - MIRRORS DESKTOP EXACTLY
   * Uses the same generateLLMPromptForAI with Magic Tools integration
   */
  async processQuery(
    selectedProvider: AIProvider,
    currentApiKey: string,
    query: string,
    networkState?: NetworkState | null | undefined
  ): Promise<string> {
    if (!currentApiKey) {
      throw new Error('Please configure your AI provider API key to use Qi Response functionality.');
    }

    try {
      // Create Magic Tools inputs (same structure as desktop)
      const magicToolsInputs: MagicToolsInputs = {
        pepperContent: '', // Mobile doesn't have pepper content
        picklesContent: '', // Mobile doesn't have pickles content  
        charmsContent: '', // Charms content is auto-generated
        refineContent: '' // Mobile doesn't have refine content
      };
      
      // Use the same AI prompt generation as desktop with Magic Tools
      const aiPrompt = await generateLLMPromptForAI(
        query, // Use the query as the keyword
        networkState || null, // Pass the actual network state from mobile, ensuring null instead of undefined
        magicToolsInputs
      );
      
      console.log('🚀 MOBILE - Sending AI prompt with Magic Tools:', aiPrompt.substring(0, 300) + '...');
      
      // Send to AI using the same service as desktop
      const aiService = AIService.getInstance();
      const response = await aiService.sendPrompt(
        selectedProvider,
        currentApiKey,
        aiPrompt,
        aiPrompt
      );
      
      return response;
      
    } catch (error) {
      console.error('❌ MOBILE - AI Request failed:', error);
      throw error;
    }
  }
}
