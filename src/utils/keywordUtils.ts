import { Node } from '../types';

/**
 * Determines the category of a keyword based on node keyword categories
 * @param keyword The keyword to categorize
 * @param nodes Array of nodes to search for keyword categories
 * @returns The category ID of the keyword, or 'uncategorized' if not found
 */
export const determineKeywordCategory = (
  keyword: string, 
  nodes: Node[]
): string => {
  // Normalize keyword
  const normalizedKeyword = keyword.toLowerCase().trim();
  

  console.log(`Total nodes to check: ${nodes.length}`);
  
  // First pass: Check all nodes with keywordCategories
  for (const node of nodes) {
    if (node.keywordCategories) {
      for (const [categoryId, keywords] of Object.entries(node.keywordCategories)) {
        const matchingKeyword = keywords.find(k => k.toLowerCase().trim() === normalizedKeyword);
        if (matchingKeyword) {
          console.log(`✅ Found keyword "${normalizedKeyword}" in node "${node.name}" under category "${categoryId}"`);
          console.log(`Node keywords:`, node.keywords);
          console.log(`Node keywordCategories:`, node.keywordCategories);
          return categoryId;
        }
      }
    }
  }
  
  // Second pass: Look for nodes with name matching known categories
  // This helps identify keywords that should be categorized but aren't in keywordCategories yet
  const sectorNode = nodes.find(node => node.name === 'Sectors');
  if (sectorNode && sectorNode.keywords) {
    const normalizedSectorKeywords = sectorNode.keywords.map(k => k.toLowerCase().trim());
    if (normalizedSectorKeywords.includes(normalizedKeyword)) {
      // Find the Sectors category ID from available categories
      const availableCategories = nodes.flatMap(node => 
        node.keywordCategories ? Object.entries(node.keywordCategories) : []
      );
      
      // Look for a category that has 'Sectors' in its name or description
      for (const [categoryId] of availableCategories) {
        if (categoryId.toLowerCase().includes('sector')) {
          console.log(`✅ Found keyword "${normalizedKeyword}" in Sectors node, assigning to category: ${categoryId}`);
          return categoryId;
        }
      }
      
      // If we found the keyword in Sectors node but couldn't identify the category ID,
      // at least return a meaningful category name
      console.log(`✅ Found keyword "${normalizedKeyword}" in Sectors node, using 'sectors' as category`);
      return 'sectors';
    }
  }
  
  // Third pass: Check regular keywords array for any match
  for (const node of nodes) {
    const normalizedNodeKeywords = node.keywords.map(k => k.toLowerCase().trim());
    if (normalizedNodeKeywords.includes(normalizedKeyword)) {
      console.log(`✅ Found keyword "${normalizedKeyword}" in node "${node.name}" regular keywords array`);
      console.log(`Node keywords:`, node.keywords);
      console.log(`Node keywordCategories:`, node.keywordCategories || 'none');
      return 'uncategorized';
    }
  }
  
  console.log(`❌ Keyword "${normalizedKeyword}" not found in any node's keywords or categories`);
  console.log(`First few nodes for reference:`, nodes.slice(0, 3).map(n => ({ name: n.name, keywords: n.keywords })));
  
  return 'uncategorized';
};

/**
 * Gets all keywords from a node, organized by category
 * @param node The node to get keywords from
 * @returns Map of category IDs to arrays of keywords
 */
export const getNodeKeywordsByCategory = (node: Node): Record<string, string[]> => {
  const result: Record<string, string[]> = {
    'uncategorized': []
  };
  
  // Add keywords from regular keywords array to uncategorized
  result.uncategorized = [...node.keywords];
  
  // Add keywords from categories
  if (node.keywordCategories) {
    for (const [categoryId, keywords] of Object.entries(node.keywordCategories)) {
      if (!result[categoryId]) {
        result[categoryId] = [];
      }
      
      // Add keywords to their category
      result[categoryId].push(...keywords);
    }
  }
  
  return result;
};

/**
 * Debug function to check if a keyword exists in any node and where
 * @param keyword The keyword to search for
 * @param nodes Array of nodes to search in
 */
export const debugKeywordPresence = (keyword: string, nodes: Node[]): void => {
  const normalizedKeyword = keyword.toLowerCase().trim();

  console.log(`Checking ${nodes.length} nodes for keyword "${normalizedKeyword}"`);
  
  // Define proper types for our collections
  interface KeywordMatch {
    nodeId: string;
    nodeName: string;
    keywordIndex: number;
    originalKeyword: string;
  }
  
  const foundInNodes: KeywordMatch[] = [];
  const foundInCategories: Record<string, KeywordMatch[]> = {};
  
  // Special focus on Subject node
  const subjectNode = nodes.find(node => node.name === 'Subject');
  if (subjectNode) {
    console.group('%c🎯 SUBJECT NODE ANALYSIS:', 'background: #4a4a4a; color: #ff9; padding: 2px 5px; border-radius: 3px;');
    console.log('Subject node details:', {
      id: subjectNode.id,
      name: subjectNode.name,
      keywords: subjectNode.keywords,
      keywordCategories: subjectNode.keywordCategories || {},
      layer: subjectNode.layer
    });
    
    // Check if "energy" is in any of the Subject node's keywords
    const hasEnergyKeyword = subjectNode.keywords.some(k => 
      k.toLowerCase().trim() === 'energy' || k.toLowerCase().includes('energy'));
    console.log(`Subject node has "energy" keyword: ${hasEnergyKeyword ? 'YES' : 'NO'}`);
    
    // Check if "energy" is in any category that Subject node has
    let hasEnergyCategory = false;
    const energyCategories: string[] = [];
    
    if (subjectNode.keywordCategories) {
      Object.entries(subjectNode.keywordCategories).forEach(([category, keywords]) => {
        if (Array.isArray(keywords)) {
          const hasEnergy = keywords.some(k => k.toLowerCase().trim() === 'energy' || k.toLowerCase().includes('energy'));
          if (hasEnergy) {
            hasEnergyCategory = true;
            energyCategories.push(category);
            console.log(`Found "energy" in Subject node's category: ${category}`);
          }
        }
      });
    }
    console.log(`Subject node has "energy" in categories: ${hasEnergyCategory ? 'YES' : 'NO'}`);
    
    if (energyCategories.length > 0) {
      console.log('Categories containing "energy":', energyCategories);
    }
    console.groupEnd();
  } else {
    console.log('%c❓ Subject node not found in network', 'color: #f66;');
  }
  
  // Check each node
  nodes.forEach(node => {
    // Check regular keywords array
    const normalizedNodeKeywords = node.keywords.map(k => k.toLowerCase().trim());
    const keywordIndex = normalizedNodeKeywords.indexOf(normalizedKeyword);
    
    if (keywordIndex !== -1) {
      foundInNodes.push({
        nodeId: node.id,
        nodeName: node.name,
        keywordIndex,
        originalKeyword: node.keywords[keywordIndex]
      });
    }
    
    // Check keyword categories
    if (node.keywordCategories) {
      Object.entries(node.keywordCategories).forEach(([categoryId, categoryKeywords]) => {
        if (!Array.isArray(categoryKeywords)) return;
        
        const normalizedCategoryKeywords = categoryKeywords.map(k => k.toLowerCase().trim());
        const categoryKeywordIndex = normalizedCategoryKeywords.indexOf(normalizedKeyword);
        
        if (categoryKeywordIndex !== -1) {
          // Initialize the array for this category if it doesn't exist
          if (!foundInCategories[categoryId]) {
            foundInCategories[categoryId] = [];
          }
          
          foundInCategories[categoryId].push({
            nodeId: node.id,
            nodeName: node.name,
            keywordIndex: categoryKeywordIndex,
            originalKeyword: categoryKeywords[categoryKeywordIndex]
          });
        }
      });
    }
  });
  
  // Report findings
  if (foundInNodes.length === 0 && Object.keys(foundInCategories).length === 0) {
    console.log(`❌ Keyword "${normalizedKeyword}" not found in any node`);
  } else {
    if (foundInNodes.length > 0) {
      console.log(`✅ Found in ${foundInNodes.length} nodes' regular keywords array:`, foundInNodes);
    }
    
    if (Object.keys(foundInCategories).length > 0) {
      console.log(`✅ Found in categories:`, foundInCategories);
      console.log(`Total categories containing this keyword: ${Object.keys(foundInCategories).length}`);
    }
  }
  
  // Check for connections between nodes with the keyword
  const nodesWithKeyword = nodes.filter(node => {
    // Check direct keyword match
    const directMatch = node.keywords.some(k => k.toLowerCase().trim() === normalizedKeyword);
    
    // Check category match
    let categoryMatch = false;
    if (node.keywordCategories) {
      categoryMatch = Object.entries(node.keywordCategories).some(([, keywords]) => {
        if (Array.isArray(keywords)) {
          return keywords.some(k => k.toLowerCase().trim() === normalizedKeyword);
        }
        return false;
      });
    }
    
    return directMatch || categoryMatch;
  });
  
  console.log(`%c🔌 NODES WITH KEYWORD "${normalizedKeyword}":`, 'background: #4a4a4a; color: #ff9; padding: 2px 5px;');
  console.log(nodesWithKeyword.map(n => ({ name: n.name, id: n.id, layer: n.layer })));
};

/**
 * Adds a keyword to a node with the specified category
 * @param node The node to add the keyword to
 * @param keyword The keyword to add
 * @param categoryId The category ID to add the keyword to
 * @returns Updated node with the new keyword
 */
export const addKeywordToCategory = (
  node: Node,
  keyword: string,
  categoryId: string = 'uncategorized'
): Node => {
  const trimmedKeyword = keyword.trim();
  if (!trimmedKeyword) return node;
  
  // Create a copy of the node
  const updatedNode = { ...node };
  
  // Always add to regular keywords array for backward compatibility
  if (!updatedNode.keywords.includes(trimmedKeyword)) {
    updatedNode.keywords = [...updatedNode.keywords, trimmedKeyword];
  }
  
  // Add to the specified category
  if (!updatedNode.keywordCategories) {
    updatedNode.keywordCategories = {};
  }
  
  if (!updatedNode.keywordCategories[categoryId]) {
    updatedNode.keywordCategories[categoryId] = [];
  }
  
  if (!updatedNode.keywordCategories[categoryId].includes(trimmedKeyword)) {
    updatedNode.keywordCategories[categoryId] = [
      ...updatedNode.keywordCategories[categoryId],
      trimmedKeyword
    ];
  }
  
  return updatedNode;
};

/**
 * Removes a keyword from a node and all its categories
 * @param node The node to remove the keyword from
 * @param keyword The keyword to remove
 * @returns Updated node with the keyword removed
 */
export const removeKeyword = (node: Node, keyword: string): Node => {
  const trimmedKeyword = keyword.trim();
  if (!trimmedKeyword) return node;
  
  // Create a copy of the node
  const updatedNode = { ...node };
  
  // Remove from regular keywords array
  updatedNode.keywords = updatedNode.keywords.filter(k => k !== trimmedKeyword);
  
  // Remove from all categories
  if (updatedNode.keywordCategories) {
    for (const categoryId of Object.keys(updatedNode.keywordCategories)) {
      updatedNode.keywordCategories[categoryId] = 
        updatedNode.keywordCategories[categoryId].filter(k => k !== trimmedKeyword);
    }
  }
  
  return updatedNode;
};
