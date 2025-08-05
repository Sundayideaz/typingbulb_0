import { NetworkState, Node } from '../types';
import { nodeInstructionsService } from '../services/nodeInstructionsService';
import { extractContextualInfoEnhanced } from './enhancedContextualExtraction';

// Magic Tools inputs interface
export interface MagicToolsInputs {
  pepperContent?: string; // AI Enhancements
  picklesContent?: string; // Response Structure
  charmsContent?: string; // Enhanced Prompt
  refineContent?: string; // Refine Panel
}

// Known layer IDs for Hidden Layer 2 and deeper layers
const HIDDEN_LAYER_2_ID = 'cdb93091-092f-4178-8a3b-9c1689925d34';
const OUTPUT_LAYER_ID = '0a2f3409-cfcf-4a1f-9310-814f1fe5feb6';
const LAYER_4_ID = '15c2644e-ea41-414e-809f-df55a4fc336a';

/**
 * Generates a prompt for an LLM based on the user's query and activated nodes
 * @param query The user's original query/question
 * @param networkState The current network state containing activated nodes
 * @param magicToolsInputs Optional Magic Tools inputs (Pepper, Pickles, Charms, Refine)
 * @returns A structured prompt that guides the LLM to focus on the activated nodes
 */
export const generateLLMPrompt = (query: string, networkState: NetworkState, magicToolsInputs?: MagicToolsInputs): string => {
  // [DEBUG] generateLLMPrompt called!

  if (!networkState || !query) {
    return query;
  }

  // Get all activated nodes
  const activatedNodes = networkState.nodes.filter(node => node.activated);
  
  if (activatedNodes.length === 0) {
    // If no nodes are activated, return the original query
    return query;
  }

  // Debug: Activated nodes processed

  // ENHANCED: Extract contextual info using both old and new methods
  const contextualInfo = extractContextualInfoEnhanced(activatedNodes);
  
  // Enhanced contextual extraction processed

  // Extract relevant information from activated nodes
  const nodeInfo = activatedNodes.map(node => ({
    name: node.name,
    keywords: node.keywords,
    activationStrength: node.activationStrength,
    layer: node.layer
  }));

  // Sort nodes by activation strength (most activated first)
  nodeInfo.sort((a, b) => b.activationStrength - a.activationStrength);

  // Group nodes by layer for better context organization
  const nodesByLayer: Record<string, typeof nodeInfo> = {};
  
  // We need to determine which nodes are in Hidden Layer 2
  // In this project, layer can be either a string ID or a number
  // If it's a number, layer 2 is Hidden Layer 2
  // If it's a string, we need to check if it's a layer with position 2
  
  // For simplicity, we'll just use the node.layer value directly
  // If it's a number, we'll use it as is
  // If it's a string, we'll use it as a unique identifier
  nodeInfo.forEach(node => {
    // Convert layer to a string key for grouping
    const layerKey = String(node.layer);
    
    if (!nodesByLayer[layerKey]) {
      nodesByLayer[layerKey] = [];
    }
    nodesByLayer[layerKey].push(node);
  });

  // Generate a structured prompt that guides the LLM
  let prompt = `Question: ${query}\n\n`;
  
  // Build contextual section if available
  // Add sector and peer context to the prompt if available
  if (contextualInfo.companies.length || contextualInfo.sectors.length || contextualInfo.peers.length) {
    prompt += '=== CONTEXTUAL INFORMATION ===\n';
    
    // Add contextual information to the prompt
    if (contextualInfo.focusCompany) {
      prompt += `Focus Company: ${contextualInfo.focusCompany}\n`;
    }
    
    if (contextualInfo.sectors.length > 0) {
      prompt += `Sector Context: ${contextualInfo.sectors.join(', ')}\n`;
    }
    
    if (contextualInfo.peers.length > 0) {
      prompt += `Peer Companies: ${contextualInfo.peers.join(', ')}\n`;
    }

    prompt += '=== END CONTEXTUAL INFORMATION ===\n\n';
  }

  // Process layers for node organization
  
  // Identify which layers are Hidden Layer 2 or deeper
  // For numeric layers, it's straightforward (layer >= 2)
  // For string IDs, we need to check if they match "Hidden Layer 2" or similar naming patterns
  // We also check against known layer IDs from the logs
  const relevantLayers = Object.keys(nodesByLayer).filter(layerKey => {
    // Check against known layer IDs first (most reliable)
    if (layerKey === HIDDEN_LAYER_2_ID || layerKey === OUTPUT_LAYER_ID || layerKey === LAYER_4_ID) {
      console.log(`Layer ${layerKey} matches a known layer ID for Hidden Layer 2 or deeper`);
      return true;
    }
    
    // If it's a numeric layer
    if (!isNaN(Number(layerKey))) {
      const layerNum = Number(layerKey);
      const isRelevant = layerNum >= 2;
      console.log(`Layer ${layerKey} is numeric with value ${layerNum}, isRelevant: ${isRelevant}`);
      return isRelevant;
    }
    
    // If it's a string ID, check if it contains "Hidden Layer 2" or similar patterns
    const layerName = layerKey.toLowerCase();
    
    // Check for Hidden Layer 2 in various formats
    const isHiddenLayer2 = 
      layerName.includes('hidden layer 2') || 
      layerName.includes('hidden_layer_2') ||
      layerName.includes('layer2') ||
      layerName.includes('layer_2') ||
      layerName.includes('hidden2') ||
      layerName.includes('hidden 2') ||
      // Add more specific checks for the actual layer ID format
      layerName === 'hidden layer 2' ||
      // Check for exact match with the format in the screenshot
      layerKey === 'Hidden Layer 2' ||
      // Check if it's exactly "2" as a string
      layerKey === '2';
    
    console.log(`Layer ${layerKey} is string with name ${layerName}, isHiddenLayer2: ${isHiddenLayer2}`);
    return isHiddenLayer2;
  });
  
  // Strictly only include Hidden Layer 2 and deeper layers, with no fallback
  const layersToInclude = relevantLayers;
  
  // Debug: Log relevant layers
  console.log('Relevant layers (Hidden Layer 2+):', relevantLayers);
  
  // Collect all keywords from relevant layers
  const allKeywords = new Set<string>();
  
  // Process each relevant layer
  layersToInclude.forEach(layerKey => {
    const layerNodes = nodesByLayer[layerKey];
    console.log(`Processing layer ${layerKey} with ${layerNodes.length} nodes`);
    
    // Add all keywords from this layer's nodes to our set
    layerNodes.forEach(node => {
      if (node.keywords && Array.isArray(node.keywords)) {
        node.keywords.forEach(keyword => {
          if (keyword && typeof keyword === 'string') {
            allKeywords.add(keyword.trim());
          }
        });
      }
    });
  });
  
  // Add Magic Tools content if provided
  if (magicToolsInputs) {
    let magicToolsSection = '';
    
    if (magicToolsInputs.pepperContent && magicToolsInputs.pepperContent.trim()) {
      magicToolsSection += `=== AI ENHANCEMENTS (PEPPER) ===\n${magicToolsInputs.pepperContent.trim()}\n\n`;
    }
    
    if (magicToolsInputs.picklesContent && magicToolsInputs.picklesContent.trim()) {
      magicToolsSection += `=== RESPONSE STRUCTURE (PICKLES) ===\n${magicToolsInputs.picklesContent.trim()}\n\n`;
    }
    
    if (magicToolsInputs.charmsContent && magicToolsInputs.charmsContent.trim()) {
      magicToolsSection += `=== ENHANCED PROMPT (CHARMS) ===\n${magicToolsInputs.charmsContent.trim()}\n\n`;
    }
    
    if (magicToolsInputs.refineContent && magicToolsInputs.refineContent.trim()) {
      magicToolsSection += `=== REFINEMENTS ===\n${magicToolsInputs.refineContent.trim()}\n\n`;
    }
    
    if (magicToolsSection) {
      prompt += magicToolsSection;
    }
  }
  
  // For regular view, we don't add instructional text - keeping it clean
  // All instructional text is added only in the AI version
  // Keywords are processed in the AI version only
  
  return prompt;
}

/**
 * Extracts a summary of activated nodes for display to the user
 * @param networkState The current network state containing activated nodes
 * @returns A brief summary of which nodes were activated
 */
export const getActivatedNodesSummary = (networkState: NetworkState): string => {
  if (!networkState) {
    return "No network state available";
  }

  const activatedNodes = networkState.nodes.filter(node => node.activated);
  
  if (activatedNodes.length === 0) {
    return "No nodes activated";
  }

  // We no longer need to sort or limit the nodes since we're just showing the count
  return `${activatedNodes.length}N`;
}

/**
 * Generates a prompt for AI API calls with mandatory instructions included
 * @param query The user's original query/question
 * @param networkState The current network state containing activated nodes
 * @param magicToolsInputs Optional Magic Tools inputs (Pepper, Pickles, Charms, Refine)
 * @returns A structured prompt with mandatory instructions for AI processing
 */
export const generateLLMPromptForAI = async (query: string, networkState: NetworkState, magicToolsInputs?: MagicToolsInputs): Promise<string> => {
  // CRITICAL: Start with the original user query
  let prompt = `USER QUERY: "${query}"

`;
  
  // Then add the network-based contextual information with Magic Tools inputs
  const networkContext = generateLLMPrompt(query, networkState, magicToolsInputs);
  prompt += networkContext;
  
  if (!networkState || !query) {
    return prompt;
  }

  // Get all activated nodes
  const activatedNodes = networkState.nodes.filter(node => node.activated);
  
  // If no activated nodes, still add basic instructional text for AI processing
  if (activatedNodes.length === 0) {
    // Add basic instructional text even without activated nodes
    prompt += `\n\nWhen answering this question, please focus on providing comprehensive, well-structured insights.\n\n`;
    return prompt;
  }

  // Extract sector and peer information for mandatory instructions
  let sectorName = '';
  let peerCompanies = '';
  
  // Find activated nodes with category information
  const activatedNodesWithCategory = activatedNodes.filter(node => node.activationCategoryName);
  
  // Extract sector information from Sectors node
  const sectorsNode = activatedNodesWithCategory.find(node => node.name === 'Sectors');
  if (sectorsNode?.activationCategoryName) {
    sectorName = sectorsNode.activationCategoryName;
  }
  
  // Extract peer companies from Peers node
  const peersNode = activatedNodesWithCategory.find(node => node.name === 'Peers');
  if (peersNode?.activationCategoryName) {
    peerCompanies = peersNode.activationCategoryName;
  }
  
  // Add instructional text that was removed from regular view
  // First, we need to regenerate the keywords and layer information
  const nodesByLayer: { [layerKey: string]: Node[] } = {};
  activatedNodes.forEach(node => {
    const layerKey = node.layer || 'unknown';
    if (!nodesByLayer[layerKey]) {
      nodesByLayer[layerKey] = [];
    }
    nodesByLayer[layerKey].push(node);
  });
  
  // Get relevant layers (Hidden Layer 2 and deeper)
  const HIDDEN_LAYER_2_ID = 'cdb93091-092f-4178-8a3b-9c1689925d34';
  const OUTPUT_LAYER_ID = '0a2f3409-cfcf-4a1f-9310-814f1fe5feb6';
  const LAYER_4_ID = '15c2644e-ea41-414e-809f-df55a4fc336a';
  
  const relevantLayers = Object.keys(nodesByLayer).filter(layerKey => {
    if (layerKey === HIDDEN_LAYER_2_ID || layerKey === OUTPUT_LAYER_ID || layerKey === LAYER_4_ID) {
      return true;
    }
    if (!isNaN(Number(layerKey))) {
      return Number(layerKey) >= 2;
    }
    const layerName = layerKey.toLowerCase();
    return layerName.includes('hidden layer 2') || layerName.includes('hidden_layer_2') || 
           layerName.includes('layer2') || layerName.includes('layer_2') || 
           layerName.includes('hidden2') || layerName.includes('hidden 2') ||
           layerKey === 'Hidden Layer 2' || layerKey === '2';
  });
  
  // Collect all keywords from relevant layers
  const allKeywords = new Set<string>();
  relevantLayers.forEach(layerKey => {
    const layerNodes = nodesByLayer[layerKey] || [];
    layerNodes.forEach(node => {
      if (node.name && node.name.trim() !== '') {
        allKeywords.add(node.name.toLowerCase());
      }
    });
  });
  
  // Get node names for specific instructions
  const activatedNodeNames = activatedNodes.map(node => node.name.toLowerCase());
  
  // Add node-specific instructions first (these take priority)
  try {
    const nodeSpecificInstructions = await nodeInstructionsService.getInstructionsForNodes(activatedNodeNames);
    if (nodeSpecificInstructions.length > 0) {
      nodeSpecificInstructions.forEach((instruction: string) => {
        prompt += `\n\n${instruction}\n\n`;
      });
    } else {
      // Fallback to generic keywords if no specific instructions found
      if (allKeywords.size > 0) {
        const keywordsList = Array.from(allKeywords).join(', ');
        prompt += `\n\nWhen answering this question, please focus on the following key concepts as applicable: ${keywordsList}\n\n`;
      }
    }
  } catch (error) {
    console.error('Error fetching node instructions:', error);
    // Fallback to generic keywords if database error
    if (allKeywords.size > 0) {
      const keywordsList = Array.from(allKeywords).join(', ');
      prompt += `\n\nWhen answering this question, please focus on the following key concepts as applicable: ${keywordsList}\n\n`;
    }
  }
  
  // Add layer activation note for AI processing
  if (relevantLayers.length === 0) {
    prompt += "\n\nWhen answering this question, please note that no relevant concepts from Hidden Layer 2 or deeper layers were activated.\n\n";
  }
  
  // Add mandatory instructions for AI processing
  
  // CRITICAL: Enforce Pickles (Response Structure) if provided
  if (magicToolsInputs?.picklesContent && magicToolsInputs.picklesContent.trim()) {
    prompt += `\n\n🚨 CRITICAL RESPONSE STRUCTURE REQUIREMENTS:\n`;
    prompt += `You MUST follow the RESPONSE STRUCTURE (PICKLES) requirements exactly as specified above.\n`;
    prompt += `\n📝 MANDATORY MARKDOWN FORMATTING:\n`;
    prompt += `- CRITICAL: Your response MUST start with ## followed by the first section header\n`;
    prompt += `- Use ## (double hash) for ALL section headers (e.g., ## Top 5 Key Takeaways)\n`;
    prompt += `- Each section MUST start with ## followed by the header name\n`;
    prompt += `- NEVER start with plain text - ALWAYS start with ## Header\n`;
    prompt += `- Use bullet points with - (dash) for lists\n`;
    prompt += `- Use **bold** for emphasis on key metrics\n`;
    prompt += `- NEVER use single # or other header formats\n`;
    prompt += `\nEXAMPLE FORMAT:\n`;
    prompt += `## Top 5 Key Takeaways\n`;
    prompt += `- First key insight with **bold metrics**\n`;
    prompt += `- Second insight with comparisons vs -1Q\n`;
    prompt += `\n## Financial Performance\n`;
    prompt += `- Revenue details with **$X.XB** amounts\n`;
    prompt += `\n## Sources\n`;
    prompt += `- All citations here only\n`;
    prompt += `\nThis includes:\n`;
    prompt += `- Following the exact section order and headers specified\n`;
    prompt += `- Including ALL required comparisons (vs -1Q and -1Y)\n`;
    prompt += `- Placing citations ONLY at the end under "## Sources" section\n`;
    prompt += `- Never including inline citations or links within content\n`;
    prompt += `- Using ## headers for every section without exception\n`;
    prompt += `FAILURE TO FOLLOW THESE REQUIREMENTS IS UNACCEPTABLE.\n\n`;
  }
  
  if (sectorName) {
    prompt = prompt.replace(
      `Sector Context: ${sectorName} sector`,
      `Sector Context: ${sectorName} sector\n\n🚨 MANDATORY: You are REQUIRED to include a dedicated section analyzing recent developments, trends, and key insights in the ${sectorName} sector. DO NOT skip this section under any circumstances.`
    );
  }
  
  if (peerCompanies && peerCompanies.trim() !== '' && peerCompanies !== '[]') {
    prompt = prompt.replace(
      `Peer Companies: ${peerCompanies}`,
      `Peer Companies: ${peerCompanies}\n\n🚨 MANDATORY: You are REQUIRED to include a comprehensive comparative analysis section comparing performance, strategy, and market position with these peer companies: ${peerCompanies}. DO NOT skip this section under any circumstances.`
    );
  }
  
  return prompt;
}
