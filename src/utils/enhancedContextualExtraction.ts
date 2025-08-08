import { Node } from '../types';

/**
 * Enhanced contextual extraction that works with both old and new node structures
 * @param activatedNodes Array of activated nodes
 * @returns Contextual information object
 */
export function extractContextualInfoEnhanced(activatedNodes: Node[]): {
  focusCompany: string | null;
  companies: string[];
  sectors: string[];
  peers: string[];
} {
  const companies: string[] = [];
  const sectors: string[] = [];
  const peers: string[] = [];
  let focusCompany: string | null = null;
  let maxActivationStrength = 0;

  console.log('[DEBUG] Enhanced extraction - processing nodes:', activatedNodes.map(n => ({
    name: n.name,
    nodeType: n.nodeType,
    metadata: n.metadata,
    activationStrength: n.activationStrength,
    keywords: n.keywords
  })));

  activatedNodes.forEach(node => {
    // NEW METHOD: Use node metadata if available
    if (node.metadata?.contextual_type === 'company' || node.nodeType === 'company') {
      console.log('[DEBUG] Found company node:', node.name);
      // This is a company-representing node
      // Get the actual company from associated keywords
      const companyName = getCompanyNameFromNode(node);
      if (companyName) {
        companies.push(companyName);
        
        if (node.activationStrength > maxActivationStrength) {
          focusCompany = companyName;
          maxActivationStrength = node.activationStrength;
        }
        
        // Get sector for this company
        const sectorName = getSectorForCompany(companyName);
        if (sectorName && sectorName.trim().length > 1 && sectorName.trim() !== 's' && sectorName.trim() !== 'S') {
          sectors.push(sectorName.trim());
        } else if (sectorName) {
          console.log('[DEBUG] Filtered out invalid sector from getSectorForCompany:', sectorName);
        }
      }
    }
    
    // Handle sector nodes (both auto and user-created)
    if (node.metadata?.contextual_type === 'sector' || node.nodeType === 'sector' || node.name.toLowerCase().includes('sector')) {
      const sectorName = (node.metadata?.sector_name || 
                        node.name.replace(/\s*sector\s*/i, '') || 
                        node.name).trim();
      // Filter out invalid sector names (single characters, empty strings, etc.)
      if (sectorName.length > 1 && sectorName !== 's' && sectorName !== 'S') {
        sectors.push(sectorName);
      } else {
        console.log('[DEBUG] Filtered out invalid new-style sector name:', sectorName);
      }
    }
    
    // OLD METHOD: Fallback to original logic (backward compatibility)
    if (node.name === 'Company' && node.activationCategoryName) {
      console.log('[DEBUG] Found old-style Company node with category:', node.activationCategoryName);
      
      // Check if we have a Peers node with multiple companies (sector search)
      const peersNode = activatedNodes.find(n => n.name === 'Peers' && n.activationCategoryName);
      const hasMultiplePeers = peersNode && peersNode.activationCategoryName && peersNode.activationCategoryName.includes(',');
      
      if (hasMultiplePeers) {
        console.log('[DEBUG] Sector search detected - skipping Company node labeling to keep it empty');
        // Don't add to companies array or set focusCompany for sector searches
      } else {
        // Individual company search - proceed with normal labeling
        companies.push(node.activationCategoryName);
        if (node.activationStrength > maxActivationStrength) {
          focusCompany = node.activationCategoryName;
          maxActivationStrength = node.activationStrength;
        }
      }
    }
    
    if (node.name === 'Sectors' && node.activationCategoryName) {
      console.log('[DEBUG] Found old-style Sectors node with category:', node.activationCategoryName);
      // Filter out invalid sector names (single characters, empty strings, etc.)
      const sectorName = node.activationCategoryName.trim();
      if (sectorName.length > 1 && sectorName !== 's' && sectorName !== 'S') {
        sectors.push(sectorName);
      } else {
        console.log('[DEBUG] Filtered out invalid sector name:', sectorName);
      }
    }
    
    if (node.name === 'Peers' && node.activationCategoryName) {
      console.log('[DEBUG] Found old-style Peers node with category:', node.activationCategoryName);
      peers.push(node.activationCategoryName);
    }
  });

  // Get peer companies if we have a focus company and sector
  if (focusCompany && sectors.length > 0) {
    const peerCompanies = getPeerCompaniesSync(focusCompany, sectors[0]);
    peers.push(...peerCompanies);
  }

  const result = {
    focusCompany,
    companies: [...new Set(companies)],
    sectors: [...new Set(sectors)],
    peers: [...new Set(peers)]
  };
  
  console.log('[DEBUG] Enhanced extraction result:', result);
  return result;
}

/**
 * Get company name from node's associated keywords
 */
function getCompanyNameFromNode(node: Node): string | null {
  // Check if node has associated keywords that are companies
  const companyKeywords = node.keywords?.filter(keyword => 
    // Simple check - in a real implementation, this would check against your keywords table
    keyword.toLowerCase() !== node.name.toLowerCase()
  );
  
  if (companyKeywords?.length > 0) {
    // Return the first keyword that looks like a company name
    return companyKeywords[0];
  }
  
  return null;
}

/**
 * Get sector for a company (simplified version)
 */
function getSectorForCompany(companyName: string): string | null {
  // Simplified mapping - in a real implementation, this would use UniversalCompanyLookupService
  const companyLower = companyName.toLowerCase();
  
  if (['netflix', 'nflx', 'apple', 'aapl', 'google', 'googl', 'microsoft', 'msft'].includes(companyLower)) {
    return 'Technology';
  }
  
  return 'Technology'; // Default for now
}

/**
 * Get peer companies for a focus company and sector (simplified version)
 */
function getPeerCompaniesSync(focusCompany: string, sector: string): string[] {
  // Simplified peer mapping - in a real implementation, this would use UniversalCompanyLookupService
  if (sector.toLowerCase().includes('technology')) {
    const techPeers = ['Apple', 'Google', 'Microsoft', 'Amazon'];
    return techPeers.filter(peer => peer.toLowerCase() !== focusCompany.toLowerCase());
  }
  
  return [];
}
