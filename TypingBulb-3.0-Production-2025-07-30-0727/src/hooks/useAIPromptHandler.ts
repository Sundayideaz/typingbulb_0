import { useState, useCallback, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { promptEnhancementService } from '../services/promptEnhancementService';
import { calculateLLMCost } from '../utils/llmCostCalculator';
import { AIProvider, NetworkState, Node } from '../types';
import { PromptEnhancementInput } from '../services/promptEnhancementService';
import { generateLLMPromptForAI } from '../utils/promptGenerator';

interface AIPromptHandlerProps {
  useBulbMode: boolean;
  networkState?: NetworkState;
}

interface CostInfo {
  provider: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  inputCost: number;
  outputCost: number;
  totalCost: number;
  currency: string;
}

// OpenAI API response types
interface OpenAIResponseItem {
  type: string;
  content?: Array<{ text: string }>;
}

interface OpenAIResponsesAPIFormat {
  object: string;
  output_text?: string;
  output?: OpenAIResponseItem[];
}

export function useAIPromptHandler({ useBulbMode, networkState }: AIPromptHandlerProps) {
  const [aiResponse, setAIResponse] = useState<string>('');
  const [isLoadingAIResponse, setIsLoadingAIResponse] = useState<boolean>(false);
  const [selectedAIProvider, setSelectedAIProvider] = useState<AIProvider>('openai');
  const [currentApiKey, setCurrentApiKey] = useState<string>('');
  const [showApiKeyInput, setShowApiKeyInput] = useState<boolean>(false);
  const [enhancedPrompt, setEnhancedPrompt] = useState<string>('');
  const [currentCost, setCurrentCost] = useState<CostInfo | null>(null);

  // Load API key from localStorage on component mount
  useEffect(() => {
    const savedKey = localStorage.getItem(`${selectedAIProvider}_api_key`);
    if (savedKey) {
      setCurrentApiKey(savedKey);
      setShowApiKeyInput(false);
    } else {
      setShowApiKeyInput(true);
    }
  }, [selectedAIProvider]);

  // Save API key to localStorage when it changes
  useEffect(() => {
    if (currentApiKey) {
      localStorage.setItem(`${selectedAIProvider}_api_key`, currentApiKey);
    }
  }, [currentApiKey, selectedAIProvider]);

  // Function to enhance the prompt with formatting instructions
  const enhancePrompt = useCallback((prompt: string): string => {
    if (!useBulbMode) return prompt;
    
    let enhanced = prompt;
    
    // Extract sector and peer information from activated nodes
    let sectorName = '';
    let peerCompanies = '';
    let companyName = '';
    
    console.log('🔍 PROMPT ENHANCEMENT DEBUG:');
    console.log('NetworkState exists:', !!networkState);
    console.log('NetworkState nodes count:', networkState?.nodes?.length || 0);
    
    if (networkState?.nodes) {
      // Find all activated nodes
      const activatedNodes = networkState.nodes.filter(node => node.activated);
      console.log('Total activated nodes:', activatedNodes.length);
      
      // Find activated nodes with category information
      const activatedNodesWithCategory = networkState.nodes.filter(node => node.activated && node.activationCategoryName);
      console.log('Activated nodes with category:', activatedNodesWithCategory.length);
      
      // Log all activated nodes for debugging
      activatedNodes.forEach(node => {
        console.log(`- ${node.name}: activated=${node.activated}, category=${node.activationCategoryName}`);
      });
      
      // Extract sector information from Sectors node
      const sectorsNode = activatedNodesWithCategory.find(node => node.name === 'Sectors');
      if (sectorsNode?.activationCategoryName) {
        sectorName = sectorsNode.activationCategoryName;
        console.log('✅ Found sector:', sectorName);
      }
      
      // Extract peer companies from Peers node
      const peersNode = activatedNodesWithCategory.find(node => node.name === 'Peers');
      if (peersNode?.activationCategoryName) {
        peerCompanies = peersNode.activationCategoryName;
        console.log('✅ Found peers:', peerCompanies);
      }
      
      // Extract company name from Company node
      const companyNode = activatedNodesWithCategory.find(node => node.name === 'Company');
      if (companyNode?.activationCategoryName) {
        companyName = companyNode.activationCategoryName;
        console.log('✅ Found company:', companyName);
      }
    }
    
    // Add sector and peer context to the prompt if available
    if (sectorName || peerCompanies || companyName) {
      enhanced += '\n\n=== CONTEXTUAL INFORMATION ===\n';
      
      if (companyName) {
        enhanced += `\nFocus Company: ${companyName}`;
      }
      
      if (sectorName) {
        enhanced += `\nSector Context: ${sectorName} sector`;
      }
      
      if (peerCompanies) {
        enhanced += `\nPeer Companies: ${peerCompanies}`;
      }
      
      enhanced += '\n=== END CONTEXTUAL INFORMATION ===\n';
    }
    
    // For the regular prompt view, we only show contextual information
    // All mandatory formatting instructions are hidden and only shown in Magic panel
    
    return enhanced;
  }, [useBulbMode, networkState]);

  // Function to enhance the prompt for AI API calls (includes citations requirement)
  const enhancePromptForAI = useCallback((prompt: string): string => {
    // First get the base enhanced prompt (contextual information only)
    let aiEnhanced = enhancePrompt(prompt);
    
    if (!useBulbMode) return aiEnhanced;
    
    // Add instructional context that was removed from user view
    if (networkState?.nodes) {
      const activatedNodesWithCategory = networkState.nodes.filter(node => node.activated && node.activationCategoryName);
      
      const sectorsNode = activatedNodesWithCategory.find(node => node.name === 'Sectors');
      if (sectorsNode?.activationCategoryName) {
        const sectorName = sectorsNode.activationCategoryName;
        aiEnhanced = aiEnhanced.replace(
          `Sector Context: ${sectorName} sector`,
          `Sector Context: ${sectorName} sector\n\nPlease include recent developments and trends in the ${sectorName} sector in your analysis.`
        );
      }
      
      const peersNode = activatedNodesWithCategory.find(node => node.name === 'Peers');
      if (peersNode?.activationCategoryName) {
        const peerCompanies = peersNode.activationCategoryName;
        aiEnhanced = aiEnhanced.replace(
          `Peer Companies: ${peerCompanies}`,
          `Peer Companies: ${peerCompanies}\n\nPlease include comparative analysis with peer companies: ${peerCompanies}.`
        );
      }
    }
    
    // Extract sector and peer information for AI-specific sections
    let sectorName = '';
    let peerCompanies = '';
    
    if (networkState?.nodes) {
      const activatedNodesWithCategory = networkState.nodes.filter(node => node.activated && node.activationCategoryName);
      
      const sectorsNode = activatedNodesWithCategory.find(node => node.name === 'Sectors');
      if (sectorsNode?.activationCategoryName) {
        sectorName = sectorsNode.activationCategoryName;
      }
      
      const peersNode = activatedNodesWithCategory.find(node => node.name === 'Peers');
      if (peersNode?.activationCategoryName) {
        peerCompanies = peersNode.activationCategoryName;
      }
    }
    
    // Check if the prompt might need current information
    const needsCurrentInfo = /\b(current|recent|latest|today|2024|2025|earnings|stock|price|news)\b/i.test(prompt);
    
    // Add all the mandatory formatting instructions for AI calls
    aiEnhanced += '\n\n=== MANDATORY RESPONSE FORMAT - FOLLOW EXACTLY ===\n\n🚨 MANDATORY: Citations STRICTLY AND ALWAYS at the end under "Sources" section - never inline\n\nYou MUST structure your response in this EXACT format:\n\n## TOP 5 TAKEAWAYS\n[Numbered list 1-5, prioritizing future outlook insights]\n\n## FINANCIAL METRICS ANALYSIS\n[MANDATORY: Compare vs previous quarter (-1Q)]\n[MANDATORY: Compare vs same quarter previous year (-1Y)]\n\n## OPERATIONAL METRICS ANALYSIS\n[MANDATORY: Compare vs previous quarter (-1Q)]\n[MANDATORY: Compare vs same quarter previous year (-1Y)]\n\n## RECENT NEWS\n[Latest relevant news section]\n\n## ANALYST COMMENTS\n[Recent analyst commentary section]';
    
    // Add sector-specific section if sector information is available
    if (sectorName) {
      aiEnhanced += `\n\n## ${sectorName.toUpperCase()} SECTOR DEVELOPMENTS\n[Recent developments and trends in the ${sectorName} sector]`;
    }
    
    // Add peer comparison section if peer information is available
    if (peerCompanies) {
      aiEnhanced += `\n\n## PEER COMPARISON\n[Comparative analysis with: ${peerCompanies}]`;
    }
    
    aiEnhanced += '\n\n## Sources\n[ALL citations here - NEVER inline citations]\n\n=== END MANDATORY FORMAT ===\n\n⚠️ CRITICAL VALIDATION CHECKLIST - VERIFY BEFORE RESPONDING:\n✓ Exactly 5 numbered takeaways in TOP 5 TAKEAWAYS section\n✓ Financial metrics section includes both -1Q AND -1Y comparisons\n✓ Operational metrics section includes both -1Q AND -1Y comparisons';
    
    if (sectorName) {
      aiEnhanced += `\n✓ ${sectorName.toUpperCase()} SECTOR DEVELOPMENTS section included`;
    }
    
    if (peerCompanies) {
      aiEnhanced += '\n✓ PEER COMPARISON section included';
    }
    
    aiEnhanced += '\n✓ ALL citations are in Sources section ONLY (zero inline citations)\n✓ All section headers use ## markdown formatting\n\n🚨 FAILURE TO FOLLOW THIS FORMAT EXACTLY WILL RESULT IN AN UNUSABLE RESPONSE.\n\nREMINDER: You must follow the exact format above. Do not deviate from the structure. Include ALL mandatory sections.';
    
    if (needsCurrentInfo) {
      aiEnhanced += '\n\nNote: If this question requires current/real-time information, please indicate what specific current data would be needed and suggest reliable sources where the user can find the most up-to-date information.';
    }
    
    return aiEnhanced;
  }, [enhancePrompt, useBulbMode, networkState]);

  // Function to save the enhanced prompt to Supabase
  const savePromptEnhancement = useCallback(async (content: string): Promise<string | undefined> => {
    console.log('🔍 SAVE PROMPT ENHANCEMENT - Starting...');
    console.log('📊 Bulb Mode Active:', useBulbMode);
    console.log('🌐 Network State Available:', !!networkState);
    
    if (!useBulbMode || !networkState) {
      console.log('❌ SAVE CANCELLED - Bulb mode inactive or no network state');
      return undefined;
    }
    
    try {
      // Find the Hidden Layer 2 - layers are in project settings, not networkState
      // For now, we'll skip this check since we don't have access to project settings here
      // const hiddenLayer2 = projectSettings?.layers?.find(layer => layer.name === 'Hidden Layer 2');
      
      if (!networkState.nodes) {
        console.log('❌ SAVE CANCELLED - No nodes available in network state');
        return undefined;
      }
      
      console.log('📋 Total nodes in network:', networkState.nodes.length);
      
      // Find active nodes in Hidden Layer 2 (position 2 or layer name)
      const activeNodesInHiddenLayer2 = networkState.nodes.filter((node: Node) => {
        // Check for both string-based layerId and legacy numeric layer position
        const isInHiddenLayer2 = 
          (typeof node.layer === 'string' && node.layer.includes('Hidden Layer 2')) || 
          (typeof node.layer === 'number' && node.layer === 2);
        
        return isInHiddenLayer2 && node.activated === true;
      });
      
      // Get active node IDs
      const activeNodeIds = activeNodesInHiddenLayer2.map(node => node.id);
      
      console.log('🎯 Active nodes in Hidden Layer 2:', activeNodesInHiddenLayer2.length);
      console.log('🔍 Active node IDs:', activeNodeIds);
      
      if (activeNodeIds.length === 0) {
        console.log('❌ SAVE CANCELLED - No active nodes in Hidden Layer 2 found');
        return undefined;
      }
      
      // Create enhancement input
      const enhancementInput: PromptEnhancementInput = {
        id: uuidv4(),
        name: `AI Prompt - ${new Date().toLocaleString()}`,
        content,
        nodeIds: activeNodeIds,
        tags: ['financial-metrics', 'operational-metrics', 'bulb-mode']
      };
      
      console.log('💾 ATTEMPTING DATABASE SAVE...');
      console.log('📝 Enhancement Input:', {
        id: enhancementInput.id,
        name: enhancementInput.name,
        contentLength: enhancementInput.content.length,
        nodeIds: enhancementInput.nodeIds,
        tags: enhancementInput.tags
      });
      
      // Save the enhancement
      const enhancementId = await promptEnhancementService.saveEnhancement(enhancementInput);
      
      console.log('✅ Saved prompt enhancement with ID:', enhancementId);
      console.log('📌 Tagged with nodes:', activeNodeIds);
      
      return enhancementId;
    } catch (error) {
      console.error('❌ Error saving prompt enhancement:', error);
      return undefined;
    }
  }, [useBulbMode, networkState]);

  // Function to send the prompt to the AI provider
  const sendPrompt = useCallback(async (prompt: string) => {
    if (!prompt.trim()) return;
    
    // If we have no API key, show the input
    if (!currentApiKey) {
      setShowApiKeyInput(true);
      return;
    }
    
    // If we have an API key, make sure the input is hidden
    setShowApiKeyInput(false);
    
    setIsLoadingAIResponse(true);
    
    try {
      console.log('Sending prompt to AI API...');
      
      // First check if this prompt came from network generation and needs mandatory instructions
      let basePrompt = prompt;
      if (networkState && prompt.includes('=== CONTEXTUAL INFORMATION ===')) {
        // Extract the original query from the prompt
        const queryMatch = prompt.match(/^Question: (.+?)\n/);
        if (queryMatch) {
          const originalQuery = queryMatch[1];
          // Regenerate with AI-specific mandatory instructions
          basePrompt = await generateLLMPromptForAI(originalQuery, networkState);
        }
      }
      
      // Enhance the prompt for AI call (includes citations requirement)
      const processedPrompt = enhancePromptForAI(basePrompt);
      setEnhancedPrompt(processedPrompt);
      
      // Log the enhanced prompt for debugging
      console.log('=== ENHANCED PROMPT BEING SENT TO AI ===');
      console.log(processedPrompt);
      console.log('=== END ENHANCED PROMPT ===');
      
      // Save the enhanced prompt to Supabase if in Bulb Mode
      if (useBulbMode) {
        console.log('💾 ATTEMPTING TO SAVE ENHANCED PROMPT TO DATABASE...');
        const savedId = await savePromptEnhancement(processedPrompt);
        if (savedId) {
          console.log('✅ PROMPT SAVED TO DATABASE with ID:', savedId);
        } else {
          console.log('❌ PROMPT SAVE FAILED or was skipped');
        }
      } else {
        console.log('ℹ️ SKIPPING DATABASE SAVE - Bulb mode not active');
      }
      
      // Call the appropriate AI API based on selected provider
      let response;
      let data;
      let responseText = '';
      
      if (selectedAIProvider === 'openai') {
        // Try new Responses API first
        try {
          response = await fetch('https://api.openai.com/v1/responses', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${currentApiKey}`
            },
            body: JSON.stringify({
              model: 'gpt-4.1',
              tools: [
                {
                  type: 'web_search_preview',
                  search_context_size: 'medium'
                }
              ],
              input: processedPrompt
            })
          });
          
          // If Responses API fails, fallback to chat completions
          if (!response.ok && response.status === 404) {
            console.log('Responses API not available, falling back to chat completions');
            response = await fetch('https://api.openai.com/v1/chat/completions', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${currentApiKey}`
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
                    content: processedPrompt
                  }
                ]
              })
            });
          }
        } catch (error) {
          console.error('Error with OpenAI API:', error);
          throw new Error('Failed to connect to OpenAI API. Please check your internet connection and API key.');
        }
        
        if (!response.ok) {
          const errorData = await response.json();
          throw new Error(`OpenAI API Error: ${errorData.error?.message || 'Unknown error'}`);
        }
        
        data = await response.json();
        
        // Parse the response based on the format
        if ((data as OpenAIResponsesAPIFormat).object === 'response') {
          const responseData = data as OpenAIResponsesAPIFormat;
          if (responseData.output_text) {
            responseText = responseData.output_text;
            console.log('Using Responses API output_text format');
          } else if (responseData.output) {
            const messageItem = responseData.output.find((item: OpenAIResponseItem) => item.type === 'message');
            if (messageItem && messageItem.content && messageItem.content[0] && messageItem.content[0].text) {
              responseText = messageItem.content[0].text;
              console.log('Using Responses API output array format');
            } else {
              console.error('OpenAI Response Debug:', responseData);
              throw new Error('Could not parse OpenAI response format. Check console for details.');
            }
          } else {
            console.error('OpenAI Response Debug:', responseData);
            throw new Error('Could not parse OpenAI response format. Check console for details.');
          }
        } else if (data.choices && data.choices[0] && data.choices[0].message) {
          // Standard chat completions format
          responseText = data.choices[0].message.content;
          console.log('Using standard chat completions format');
        } else if (Array.isArray(data)) {
          // Legacy format
          const messageItem = data.find((item: OpenAIResponseItem) => item.type === 'message');
          if (messageItem && messageItem.content && messageItem.content[0] && messageItem.content[0].text) {
            responseText = messageItem.content[0].text;
            console.log('Using legacy response array format with citations');
          } else {
            console.error('OpenAI Response Debug:', data);
            throw new Error('Could not parse OpenAI response format. Check console for details.');
          }
        } else {
          console.error('OpenAI Response Debug:', data);
          throw new Error('Could not parse OpenAI response format. Check console for details.');
        }
      } else if (selectedAIProvider === 'perplexity') {
        // Implement Perplexity API call
        // ...
        responseText = 'Perplexity API response would appear here';
      } else if (selectedAIProvider === 'claude') {
        // Implement Claude API call
        // ...
        responseText = 'Claude API response would appear here';
      } else if (selectedAIProvider === 'gemini') {
        // Implement Gemini API call
        // ...
        responseText = 'Gemini API response would appear here';
      } else {
        responseText = 'Unsupported provider response format';
      }
      
      setAIResponse(responseText);
      console.log('Received response from AI API');
      
      // Calculate and track cost
      const costInfo = calculateLLMCost(selectedAIProvider, processedPrompt, responseText);
      setCurrentCost(costInfo);
      console.log('Query cost:', costInfo);
    } catch (error: unknown) {
      console.error('Error getting LLM response:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      setAIResponse(`Sorry, there was an error processing your request: ${errorMessage}. Please try again.`);
    } finally {
      setIsLoadingAIResponse(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    currentApiKey, 
    selectedAIProvider, 
    enhancePrompt, 
    savePromptEnhancement, 
    useBulbMode, 
    networkState // Used in savePromptEnhancement function
  ]);

  return {
    aiResponse,
    setAIResponse,
    isLoadingAIResponse,
    setIsLoadingAIResponse,
    selectedAIProvider,
    setSelectedAIProvider,
    currentApiKey,
    setCurrentApiKey,
    showApiKeyInput,
    setShowApiKeyInput,
    enhancedPrompt,
    sendPrompt,
    currentCost,
    enhancePrompt,
    enhancePromptForMagicPanel: enhancePromptForAI  // Use the AI version for Magic panel to show all instructions
  };
}
