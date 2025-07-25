import { NetworkState, Node } from '../types';
import { nodeInstructionsService } from '../services/nodeInstructionsService';

// Known layer IDs for Hidden Layer 2 and deeper layers
const HIDDEN_LAYER_2_ID = 'cdb93091-092f-4178-8a3b-9c1689925d34';
const OUTPUT_LAYER_ID = '0a2f3409-cfcf-4a1f-9310-814f1fe5feb6';
const LAYER_4_ID = '15c2644e-ea41-414e-809f-df55a4fc336a';

/**
 * Generates a prompt for an LLM based on the user's query and activated nodes
 * @param query The user's original query/question
 * @param networkState The current network state containing activated nodes
 * @returns A structured prompt that guides the LLM to focus on the activated nodes
 */
export const generateLLMPrompt = (query: string, networkState: NetworkState): string => {
  if (!networkState || !query) {
    return query;
  }

  // Get all activated nodes
  const activatedNodes = networkState.nodes.filter(node => node.activated);
  
  if (activatedNodes.length === 0) {
    // If no nodes are activated, return the original query
    return query;
  }

  // Extract all companies, sectors, and peers from activated nodes
  let companyNames: string[] = [];
  let sectorNames: string[] = [];
  let peerCompaniesList: string[] = [];

  const activatedNodesWithCategory = activatedNodes.filter(node => node.activationCategoryName);

  // Collect all companies
  companyNames = activatedNodesWithCategory
    .filter(node => node.name === 'Company')
    .map(node => node.activationCategoryName!);

  // Collect all sectors
  sectorNames = activatedNodesWithCategory
    .filter(node => node.name === 'Sectors')
    .map(node => node.activationCategoryName!);

  // Collect all peers
  peerCompaniesList = activatedNodesWithCategory
    .filter(node => node.name === 'Peers')
    .map(node => node.activationCategoryName!);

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
  
  // Add sector and peer context to the prompt if available
  if (companyNames.length || sectorNames.length || peerCompaniesList.length) {
    prompt += '=== CONTEXTUAL INFORMATION ===\n';
    
    if (companyNames.length > 1) {
      prompt += `Focus Companies: ${companyNames.join(', ')}\n`;
    } else if (companyNames.length === 1) {
      prompt += `Focus Company: ${companyNames[0]}\n`;
    }

    if (companyNames.length > 1 && sectorNames.length > 1) {
      // Map each company to its sector if possible (assume order matches)
      const companySectorPairs = companyNames.map((c, i) => `${c}: ${sectorNames[i] || ''}`);
      prompt += `Sector Context: ${companySectorPairs.join(' | ')}\n`;
    } else if (sectorNames.length === 1 && companyNames.length === 1) {
      prompt += `Sector Context: ${sectorNames[0]} sector\n`;
    } else if (sectorNames.length > 0) {
      prompt += `Sector Context: ${sectorNames.join(', ')}\n`;
    }

    if (companyNames.length > 1 && peerCompaniesList.length > 1) {
      // Map each company to its peer group if possible (assume order matches)
      const companyPeerPairs = companyNames.map((c, i) => `${c}: ${peerCompaniesList[i] || ''}`);
      prompt += `Peer Companies: ${companyPeerPairs.join(' | ')}\n`;
    } else if (peerCompaniesList.length === 1 && companyNames.length === 1) {
      prompt += `Peer Companies: ${peerCompaniesList[0]}\n`;
    } else if (peerCompaniesList.length > 0) {
      prompt += `Peer Companies: ${peerCompaniesList.join(', ')}\n`;
    }

    prompt += '=== END CONTEXTUAL INFORMATION ===\n\n';
  }

  // Debug: Log all layer keys to understand what we're working with
  console.log('Available layers:', Object.keys(nodesByLayer));
  console.log('Nodes by layer:', nodesByLayer);
  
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

  // Sort by activation strength
  activatedNodes.sort((a, b) => b.activationStrength - a.activationStrength);
  
  // Take top 5 most activated nodes
  const topNodes = activatedNodes.slice(0, 5);
  
  return `Activated ${activatedNodes.length} nodes, including: ${topNodes.map(n => n.name).join(', ')}${activatedNodes.length > 5 ? '...' : ''}`;
}

/**
 * Generates a prompt for AI API calls with mandatory instructions included
 * @param query The user's original query/question
 * @param networkState The current network state containing activated nodes
 * @returns A structured prompt with mandatory instructions for AI processing
 */
export const generateLLMPromptForAI = async (query: string, networkState: NetworkState): Promise<string> => {
  // Start with the base prompt (clean version)
  let prompt = generateLLMPrompt(query, networkState);
  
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
