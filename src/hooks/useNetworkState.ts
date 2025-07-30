import { useState, useCallback } from 'react';
import { NetworkState, Node, Connection, Scenario, ActivationRecord } from '../types';
import { useUnifiedState } from './useUnifiedState';
import { storage } from '../utils/storage';
import { determineKeywordCategory } from '../utils/keywordUtils';

import DatabaseDrivenCompanyLookupService from '../services/databaseDrivenCompanyLookup';

// Helper function to get category name from category ID
const getCategoryName = (categoryId: string): string => {
  // For now, we'll extract the category name from the available categories
  // This is a simplified approach - in a real app, you'd have a proper category mapping
  const categoryNames: { [key: string]: string } = {
    '0c0840a2-f348-4c55-9bf2-facc2410106e': 'Oncology Drugs',
    '4e70f474-a7a6-416a-954f-02591cea04a9': 'CNS Drugs',
    '26fb460c-d63b-406c-895d-977b80dd9ee5': 'Cardiovascular Drugs',
    'a8ae7048-b001-4b23-a7ab-e72174885b24': 'Diabetes Drugs',
    '7d841b97-fe62-4e74-925c-a8bde8f1c0d0': 'Immunology Drugs',
    '90b34f6c-87d7-48cc-9759-9b1ce690737d': 'Infectious Disease Drugs',
    'cd3bf3fc-ff6e-45a1-9cd4-4f1a0c802c3c': 'Respiratory Drugs',
    // Special categories
    'company': 'Company',
    'sectors': 'Sectors',
    'uncategorized': 'General'
  };
  
  return categoryNames[categoryId] || 'Unknown Category';
};

export const useNetworkState = () => {
  const { currentProject, updateNetworkState: updateUnifiedState } = useUnifiedState();
  const [loading] = useState(false);
  const [error] = useState<string | null>(null);
  const [activationMode, setActivationMode] = useState<'single' | 'multiple'>('multiple');

  const networkState = currentProject?.networkState || null;

  // Update the unified state whenever we make changes
  const updateNetworkState = useCallback((newState: NetworkState, source: string = 'network-manager') => {
    console.log(`🔄 Network state update from ${source}`);
    updateUnifiedState(newState, source);
  }, [updateUnifiedState]);

  const resetNetwork = useCallback(() => {
    if (!networkState || !currentProject) {
      console.warn('resetNetwork called but no networkState or currentProject available');
      return;
    }

    console.log('Resetting network for project:', currentProject.name);

    const updatedNetworkState = {
      ...networkState,
      nodes: networkState.nodes.map(node => ({
        ...node,
        activated: false,
        activationStrength: 0
      })),
      connections: networkState.connections.map(conn => ({
        ...conn,
        activated: false
      })),
      currentScenario: undefined,
      metrics: {
        ...networkState.metrics,
        totalActivations: 0
      }
    };

    updateNetworkState(updatedNetworkState, 'reset-network');
    storage.log('info', 'Network reset');
  }, [networkState, currentProject, updateNetworkState]);

  const activateByKeyword = useCallback(async (keyword: string) => {
    console.log('🚀🚀🚀 ACTIVATE BY KEYWORD FUNCTION CALLED with:', keyword);
    if (!networkState || !currentProject) {
      console.warn('activateByKeyword called but no networkState or currentProject available');
      return;
    }

    console.log('%c🔑 KEYWORD ACTIVATION LOG 🔑', 'background: #4a4a4a; color: #ff9; padding: 2px 5px; border-radius: 3px; font-weight: bold;');
    console.log(`%c📝 Activating keyword: "${keyword}" in project: "${currentProject.name}" (Mode: ${activationMode})`, 'color: #6bf; font-weight: bold;');

    const activatedNodes: string[] = [];
    const searchKeyword = keyword.toLowerCase().trim();
    
    // Initialize category tracking map early
    const nodeActivationCategories = new Map<string, { categoryId: string; categoryName: string }>();
    
    // Split the search keyword into individual words for sentence handling
    const searchWords = searchKeyword.split(/\s+/).filter(word => word.length > 0);
    const isSentence = searchWords.length > 1;
    
    // First pass: Find direct keyword matches
    const directlyActivatedNodeIds = new Set<string>();
    
    // === MULTI-COMPANY SUPPORT ===
    // Split input on multiple delimiters to detect multiple companies
    // Enhanced to handle comparison scenarios: vs, vs., versus, compare
    console.log('🚀 MULTI-COMPANY DETECTION STARTING for keyword:', keyword);
    const NON_COMPANY_WORDS = [
      "earnings", "revenue", "growth", "profit", "sales", "income", "margin", "report", "results", "forecast", "guidance", "dividend", "stock", "price", "share", "valuation"
    ];
    // Split on delimiters but preserve & in company names like "Procter & Gamble"
    // Only split on standalone "and" or comparison operators, not on &
    const companyCandidates = keyword
      .split(/,|\s+and\s+|\/|\s+vs\.?\s+|\s+versus\s+|\s+compare\s+/i)
      .map(s => s.trim())
      .filter(Boolean)
      .filter(candidate => !NON_COMPANY_WORDS.includes(candidate.toLowerCase()));
    console.log('🔍 RAW CANDIDATES:', companyCandidates);
    // Define interface for sector info to avoid 'any' type
    interface SectorInfo {
      categoryId: string;
      categoryName: string;
    }
    
    const foundCompanies: { name: string, sectorInfo: SectorInfo, peers: string[] }[] = [];
    
    // Detect comparison type for better logging (removed ampersand as delimiter)
    const comparisonType = /\bvs\.?\b/i.test(keyword) ? 'vs' : 
                          /\bversus\b/i.test(keyword) ? 'versus' : 
                          /\bcompare\b/i.test(keyword) ? 'compare' : 
                          /\band\b/i.test(keyword) ? 'and' : 
                          /,/.test(keyword) ? 'comma-separated' : 
                          /\//.test(keyword) ? 'slash-separated' : 'single-company';
    
    console.log(`🏢 Checking for multiple companies in: "${keyword}" (${comparisonType} format)`);
    console.log(`🔍 Company candidates: [${companyCandidates.join(', ')}]`);
    
    // Check each candidate for company matches
    for (const candidate of companyCandidates) {
      console.log(`🔍 CHECKING CANDIDATE: "${candidate}"`);
      try {
        // Use database-driven service for consistent lookup
        const lookupService = DatabaseDrivenCompanyLookupService.getInstance();
        const companyMapping = await lookupService.findCompany(candidate);
        console.log(`📊 COMPANY MAPPING RESULT for "${candidate}":`, companyMapping);
        
        if (companyMapping) {
          // Get peers for this company/sector
          const peerCompanies = await lookupService.getCompaniesBySector(companyMapping.sectorName);
          const peers = peerCompanies
            .filter(company => company.companyName.toLowerCase() !== candidate.toLowerCase())
            .slice(0, 5)
            .map(company => company.ticker.toUpperCase());
          
          const sectorInfo = {
            categoryId: companyMapping.sectorName.toLowerCase().replace(/\s+/g, '_'),
            categoryName: companyMapping.sectorName
          };
          
          foundCompanies.push({ 
            name: companyMapping.companyName.toUpperCase(), 
            sectorInfo, 
            peers 
          });
          console.log(`✅ Found company: ${companyMapping.companyName.toUpperCase()} (Sector: ${companyMapping.sectorName})`);
        } else {
          console.log(`❌ No company mapping found for candidate: ${candidate}`);
        }
      } catch (error) {
        console.log(`❌ Error looking up candidate: ${candidate}`, error);
      }
    }
    
    // Log multi-company detection summary
    console.log(`📊 Multi-company detection summary:`);
    console.log(`   Searched for: [${companyCandidates.join(', ')}]`);
    console.log(`   Found: [${foundCompanies.map(fc => fc.name).join(', ')}]`);
    console.log(`   Not found: [${companyCandidates.filter(candidate => 
      !foundCompanies.some(fc => fc.name.toLowerCase() === candidate.toLowerCase())
    ).join(', ')}]`);
    
    // Process multi-company activation
    if (foundCompanies.length > 0) {
      console.log(`🎯 Activating ${foundCompanies.length} companies: [${foundCompanies.map(fc => fc.name).join(', ')}]`);
      
      // Activate Subject node for multi-company queries
      const subjectNode = networkState.nodes.find(n => n.name === 'Subject');
      if (subjectNode) {
        directlyActivatedNodeIds.add(subjectNode.id);
        if (!activatedNodes.includes(subjectNode.id)) {
          activatedNodes.push(subjectNode.id);
        }
      }
      
      // Activate Company node with multiple company names
      const companyNode = networkState.nodes.find(n => 
        n.name === 'Company' || 
        n.nodeType === 'company' || 
        n.metadata?.contextual_type === 'company' ||
        n.name.startsWith('Company_')
      );
      if (companyNode) {
        // Set all companies for multi-company display
        const allCompanyNames = foundCompanies.map(fc => fc.name).join(' | ');
        console.log(`🏷️ [MULTI-COMPANY] Setting Company node category to: "${allCompanyNames}"`);
        nodeActivationCategories.set(companyNode.id, { 
          categoryId: 'company', 
          categoryName: allCompanyNames 
        });
        
        // Store ALL company names in keywords array for multi-company visualization
        companyNode.keywords = foundCompanies.map(fc => fc.name);
        
        directlyActivatedNodeIds.add(companyNode.id);
        if (!activatedNodes.includes(companyNode.id)) {
          activatedNodes.push(companyNode.id);
        }
        
        console.log(`🏷️ Company node activated with ${foundCompanies.length} companies:`, companyNode.keywords);
      }
        
      // Activate Sectors node with multiple sectors
      const sectorsNode = networkState.nodes.find(n => 
        n.name === 'Sectors' || 
        n.nodeType === 'sector' || 
        n.metadata?.contextual_type === 'sector' ||
        n.name.startsWith('Sectors_')
      );
      if (sectorsNode) {
        // Combine all sectors from found companies
        const allSectors = foundCompanies.map(fc => fc.sectorInfo.categoryName);
        const uniqueSectors = [...new Set(allSectors)];
        
        nodeActivationCategories.set(sectorsNode.id, { 
          categoryId: foundCompanies.map(fc => fc.sectorInfo.categoryId).join(','),
          categoryName: uniqueSectors.join(' | ') 
        });
        
        directlyActivatedNodeIds.add(sectorsNode.id);
        if (!activatedNodes.includes(sectorsNode.id)) {
          activatedNodes.push(sectorsNode.id);
        }
        
        console.log(`🏷️ Sectors node activated with sectors: ${uniqueSectors.join(' | ')}`);
      }
        
      // Activate Peers node with combined peers from all companies
      const peersNode = networkState.nodes.find(n => 
        n.name === 'Peers' || 
        n.nodeType === 'peer' || 
        n.metadata?.contextual_type === 'peer' ||
        n.name.startsWith('Peers_')
      );
      if (peersNode) {
        // Combine all peers from all found companies
        const allPeers = foundCompanies.flatMap(fc => fc.peers);
        const uniquePeers = [...new Set(allPeers)];
        
        if (uniquePeers.length > 0) {
          nodeActivationCategories.set(peersNode.id, { 
            categoryId: 'peers', 
            categoryName: uniquePeers.slice(0, 8).join(', ') // Limit to 8 peers for display
          });
          
          directlyActivatedNodeIds.add(peersNode.id);
          if (!activatedNodes.includes(peersNode.id)) {
            activatedNodes.push(peersNode.id);
          }
          
          console.log(`🏷️ Peers node activated with ${uniquePeers.length} unique peers:`, uniquePeers.slice(0, 5));
        }
      }
        
      // Log multi-company activation summary
      console.log(`🎯 Multi-company activation complete:`);
      console.log(`   Companies: ${foundCompanies.map(fc => fc.name).join(', ')}`);
      console.log(`   Sectors: ${[...new Set(foundCompanies.map(fc => fc.sectorInfo.categoryName))].join(', ')}`);
      console.log(`   Total Peers: ${[...new Set(foundCompanies.flatMap(fc => fc.peers))].length}`);
    } else {
      // === SECTOR-BASED COMPANY RETRIEVAL ===
      // Try to detect if the keyword matches any sector in the database
      console.log(`🏢 DATABASE-DRIVEN SECTOR DETECTION STARTING for keyword: "${keyword}"`);
      
      let sectorCompaniesFound = false; // Flag to track if sector companies were found
      
      // Use database-driven sector detection instead of hardcoded keywords
      const lookupService = DatabaseDrivenCompanyLookupService.getInstance();
      const matchingSectors: string[] = [];
      
      // Check each word in the search query against database sectors using enhanced method
      for (const word of searchWords) {
        const sectorsForWord = await lookupService.findMatchingSectorsEnhanced(word);
        matchingSectors.push(...sectorsForWord);
      }
      
      // Remove duplicates
      const uniqueMatchingSectors = [...new Set(matchingSectors)];
      console.log(`📊 [DATABASE] Found ${uniqueMatchingSectors.length} matching sectors:`, uniqueMatchingSectors);
      
      if (uniqueMatchingSectors.length > 0) {
        console.log(`🎯 [DATABASE] Detected matching sectors: [${uniqueMatchingSectors.join(', ')}]`);
        
        // Get all companies for the detected sectors
        const sectorCompanies: Array<{ companyName: string, ticker: string, sectorInfo: { categoryName: string }, peers: string[] }> = [];
        
        for (const matchingSector of uniqueMatchingSectors) {
          try {
            console.log(`🔍 [SECTOR] Looking up companies in sector: "${matchingSector}"`);
            const companiesInSector = await lookupService.getCompaniesBySector(matchingSector);
            
            if (companiesInSector && companiesInSector.length > 0) {
              console.log(`✅ [SECTOR] Found ${companiesInSector.length} companies in sector "${matchingSector}"`);
              
              // Convert to the expected format and add to sectorCompanies
              for (const company of companiesInSector) {
                // Get peers for this company
                const peerCompanies = await lookupService.getCompaniesBySector(company.sectorName);
                const peers = peerCompanies ? peerCompanies.map(p => p.companyName).filter(p => p !== company.companyName) : [];
                
                sectorCompanies.push({
                  companyName: company.companyName,
                  ticker: company.ticker,
                  sectorInfo: {
                    categoryName: company.sectorName
                  },
                  peers: peers.slice(0, 10) // Limit peers to prevent overflow
                });
              }
            } else {
              console.log(`❌ [SECTOR] No companies found for sector: "${matchingSector}"`);
            }
          } catch (error) {
            console.error(`❌ [SECTOR] Error looking up sector "${matchingSector}":`, error);
          }
        }
        
        if (sectorCompanies.length > 0) {
          console.log(`🎉 [SECTOR] Successfully found ${sectorCompanies.length} companies across ${uniqueMatchingSectors.length} sector(s)`);
          sectorCompaniesFound = true; // Set flag to skip single company lookup
          
          // Activate Company node with sector-based companies
          const companyNode = networkState.nodes.find(n => 
            n.name === 'Company' || 
            n.nodeType === 'company' || 
            n.metadata?.contextual_type === 'company' ||
            n.name.startsWith('Company_')
          );
          if (companyNode) {
            const allCompanyNames = sectorCompanies.map(sc => sc.companyName).join(' | ');
            console.log(`🏷️ [SECTOR] Setting Company node category to: "${allCompanyNames}"`);
            nodeActivationCategories.set(companyNode.id, { 
              categoryId: 'sector_companies', 
              categoryName: allCompanyNames 
            });
            
            // Store ALL company names in keywords array for visualization
            companyNode.keywords = sectorCompanies.map(sc => sc.companyName);
            
            directlyActivatedNodeIds.add(companyNode.id);
            if (!activatedNodes.includes(companyNode.id)) {
              activatedNodes.push(companyNode.id);
            }
            
            console.log(`🏷️ [SECTOR] Company node activated with ${sectorCompanies.length} sector companies`);
          }
          
          // Activate Sectors node with detected sectors
          const sectorsNode = networkState.nodes.find(n => 
            n.name === 'Sectors' || 
            n.nodeType === 'sector' || 
            n.metadata?.contextual_type === 'sector' ||
            n.name.startsWith('Sectors_')
          );
          if (sectorsNode) {
            const allSectors = sectorCompanies.map(sc => sc.sectorInfo.categoryName);
            const uniqueSectors = [...new Set(allSectors)];
            
            nodeActivationCategories.set(sectorsNode.id, { 
              categoryId: 'sector_based',
              categoryName: uniqueSectors.join(' | ') 
            });
            
            directlyActivatedNodeIds.add(sectorsNode.id);
            if (!activatedNodes.includes(sectorsNode.id)) {
              activatedNodes.push(sectorsNode.id);
            }
            
            console.log(`🏷️ [SECTOR] Sectors node activated with sectors: ${uniqueSectors.join(' | ')}`);
          }
          
          // Activate Peers node with combined peers from all sector companies
          const peersNode = networkState.nodes.find(n => 
            n.name === 'Peers' || 
            n.nodeType === 'peer' || 
            n.metadata?.contextual_type === 'peer' ||
            n.name.startsWith('Peers_')
          );
          if (peersNode) {
            const allPeers = sectorCompanies.flatMap(sc => sc.peers);
            const uniquePeers = [...new Set(allPeers)];
            
            if (uniquePeers.length > 0) {
              nodeActivationCategories.set(peersNode.id, { 
                categoryId: 'sector_peers', 
                categoryName: uniquePeers.slice(0, 12).join(', ') // Limit to 12 peers for display
              });
              
              directlyActivatedNodeIds.add(peersNode.id);
              if (!activatedNodes.includes(peersNode.id)) {
                activatedNodes.push(peersNode.id);
              }
              
              console.log(`🏷️ [SECTOR] Peers node activated with ${uniquePeers.length} sector peers`);
            }
          }
          
          console.log(`%c🎯 DATABASE-DRIVEN SECTOR ACTIVATION SUMMARY:`, 'background: #2a5934; color: #4ade80; padding: 2px 5px; border-radius: 3px; font-weight: bold;');
          console.log(`   Matching Sectors: [${uniqueMatchingSectors.join(', ')}]`);
          console.log(`   Companies: ${sectorCompanies.length}`);
          console.log(`   Sectors: ${[...new Set(sectorCompanies.map(sc => sc.sectorInfo.categoryName))].join(', ')}`);
          console.log(`   Total Peers: ${[...new Set(sectorCompanies.flatMap(sc => sc.peers))].length}`);
          
          // Skip the single company lookup since we found sector-based companies
        } else {
          console.log(`❌ [DATABASE] No companies found for any detected sectors: [${uniqueMatchingSectors.join(', ')}]`);
          // Continue to single company lookup
        }
      } else {
        console.log(`ℹ️ [DATABASE] No matching sectors found in database for: "${keyword}"`);
        // Continue to single company lookup
      }
      
      // Database-driven single company lookup (only if no sector companies found)
      if (!sectorCompaniesFound) {
        console.log(`🔄 No sector matches found, trying database-driven single-company lookup...`);
        
        let companyMapping = null;
        let matchedCompany = '';
      
      try {
        const lookupService = DatabaseDrivenCompanyLookupService.getInstance();
        
        // First try the full search keyword
        console.log(`🔍 [DATABASE] Trying enhanced database lookup for: "${searchKeyword}"`);
        companyMapping = await lookupService.findCompanyEnhanced(searchKeyword);
        console.log(`📊 [DATABASE] Enhanced lookup result:`, companyMapping);
        

        
        if (companyMapping) {
          matchedCompany = companyMapping.companyName;
          console.log(`✅ [DATABASE] Found company mapping: "${matchedCompany}"`);
        } else if (isSentence) {
          // If it's a multi-word input and no full match, try each word
          for (const word of searchWords) {
            const wordMapping = await lookupService.findCompany(word);
            if (wordMapping) {
              companyMapping = wordMapping;
              matchedCompany = wordMapping.companyName;
              console.log(`🏷️ Found company "${matchedCompany}" for word "${word}" in search: "${keyword}"`);
              break;
            }
          }
        }
        
        // If database lookup fails, check if this looks like a natural language query or invalid input
        if (!companyMapping) {
          const QUERY_INDICATORS = ['what', 'how', 'when', 'where', 'why', 'which', 'who', 'are', 'is', 'do', 'does', 'can', 'will', 'should', 'report', 'show', 'tell', 'find', 'search'];
          const isLikelyQuery = QUERY_INDICATORS.some(indicator => 
            searchKeyword.toLowerCase().includes(indicator.toLowerCase())
          );
          
          // Additional checks for invalid company names
          const isValidCompanyName = searchKeyword.length >= 2 && 
                                   /^[a-zA-Z0-9\s&.-]+$/.test(searchKeyword) && 
                                   !searchKeyword.match(/^(test|example|demo|sample)$/i);
          
          if (isLikelyQuery) {
            console.log(`🚫 [QUERY DETECTED] "${searchKeyword}" appears to be a natural language query, not a company name. Skipping fallback mapping.`);
            // Don't create fallback mapping for queries - leave companyMapping as null
          } else if (!isValidCompanyName) {
            console.log(`🚫 [INVALID INPUT] "${searchKeyword}" doesn't appear to be a valid company name. Skipping fallback mapping.`);
            // Don't create fallback mapping for invalid inputs - leave companyMapping as null
          } else {
            console.log(`🚫 [NO FALLBACK] No database entry found for "${searchKeyword}" and no fallback mapping will be created. System is purely database-driven.`);
            // Don't create any fallback mapping - leave companyMapping as null
            // This ensures the system is purely database-driven
          }
        }
        
        if (companyMapping) {
          // Single company activation logic using database-driven mapping
          const subjectNode = networkState.nodes.find(n => n.name === 'Subject');
          if (subjectNode) {
            directlyActivatedNodeIds.add(subjectNode.id);
            if (!activatedNodes.includes(subjectNode.id)) {
              activatedNodes.push(subjectNode.id);
            }
          }
          
          const companyNode = networkState.nodes.find(n => 
            n.name === 'Company' || 
            n.nodeType === 'company' || 
            n.metadata?.contextual_type === 'company' ||
            n.name.startsWith('Company_')
          );
          if (companyNode) {
            console.log(`🏷️ [SINGLE-COMPANY] Setting Company node category to: "${matchedCompany.toUpperCase()}"`);
            nodeActivationCategories.set(companyNode.id, { 
              categoryId: 'company', 
              categoryName: matchedCompany.toUpperCase() 
            });
            directlyActivatedNodeIds.add(companyNode.id);
            if (!activatedNodes.includes(companyNode.id)) {
              activatedNodes.push(companyNode.id);
            }
          }
          
          const sectorsNode = networkState.nodes.find(n => 
            n.name === 'Sectors' || 
            n.nodeType === 'sector' || 
            n.metadata?.contextual_type === 'sector' ||
            n.name.startsWith('Sectors_')
          );
          if (sectorsNode) {
            nodeActivationCategories.set(sectorsNode.id, { 
              categoryId: companyMapping.sectorName.toLowerCase().replace(/\s+/g, '_'), 
              categoryName: companyMapping.sectorName 
            });
            directlyActivatedNodeIds.add(sectorsNode.id);
            if (!activatedNodes.includes(sectorsNode.id)) {
              activatedNodes.push(sectorsNode.id);
            }
          }
          
          // Get peer companies using database-driven service
          const lookupService = DatabaseDrivenCompanyLookupService.getInstance();
          const peerCompanies = await lookupService.getCompaniesBySector(companyMapping.sectorName);
          const peersNode = networkState.nodes.find(n => 
            n.name === 'Peers' || 
            n.nodeType === 'peer' || 
            n.metadata?.contextual_type === 'peer' ||
            n.name.startsWith('Peers_')
          );
          if (peersNode && peerCompanies.length > 1) {
            const peers = peerCompanies
              .filter(company => company.companyName.toLowerCase() !== matchedCompany.toLowerCase())
              .slice(0, 5)
              .map(company => company.ticker.toUpperCase())
              .join(', ');
              
            nodeActivationCategories.set(peersNode.id, { 
              categoryId: 'peers', 
              categoryName: peers 
            });
            directlyActivatedNodeIds.add(peersNode.id);
            if (!activatedNodes.includes(peersNode.id)) {
              activatedNodes.push(peersNode.id);
            }
          }
          
          console.log(`🏷️ Single company "${matchedCompany}" found - activating relevant nodes`);
        } else {
          console.log(`❌ [DATABASE] Company "${searchKeyword}" not found in database. System is purely database-driven - no activation.`);
          // Return early for purely database-driven system
          return {
            ...networkState,
            nodes: networkState.nodes,
            connections: networkState.connections
          };
        }
      } catch (error) {
        console.error('❌ [DATABASE] Error during database lookup:', error);
        console.log('❌ [DATABASE] Database error - no activation in purely database-driven system.');
        // Return early for purely database-driven system
        return {
          ...networkState,
          nodes: networkState.nodes,
          connections: networkState.connections
        };
      }
      } // End of single company lookup conditional
    }
    
    // Determine keyword category early for logging purposes
    let keywordCategory = determineKeywordCategory(keyword, networkState.nodes);
    
    // Special handling: If keyword matches a node name and category is 'uncategorized',
    // treat it as a company since node names in Quick Keywords are typically companies
    if (keywordCategory === 'uncategorized') {
      const matchingNode = networkState.nodes.find(node => 
        node.name && node.name.toLowerCase() === keyword.toLowerCase()
      );
      if (matchingNode) {
        console.log(`🏢 Node name match found: "${matchingNode.name}" - treating as company`);
        keywordCategory = 'company';
      }
    }
    
    console.log(`%c🏷️ Category: "${keywordCategory}" determined for keyword: "${keyword}"`, 'color: #fc6; font-weight: bold;');
    
    networkState.nodes.forEach(node => {
      let isMatch = false;
      
      // If it's a single word, use exact matching to prevent partial matches like "financial" matching "financials"
      if (!isSentence) {
        // Check direct keyword match in node's manually added keywords
        console.log(`🔍 [DEBUG] Checking node "${node.name}" for keyword "${searchKeyword}"`);
        console.log(`🔍 [DEBUG] Node has ${node.keywords.length} keywords`);
        
        isMatch = node.keywords.some(k => {
          const nodeKeyword = k.toLowerCase().trim();
          const exactMatch = nodeKeyword === searchKeyword;
          // For keywords with special characters like &, use exact match instead of regex
          const regexMatch = searchKeyword.includes('&') ? false : new RegExp(`\\b${searchKeyword}\\b`, 'i').test(nodeKeyword);
          
          if (exactMatch || regexMatch) {
            console.log(`✅ [DEBUG] KEYWORD MATCH FOUND: "${k}" matches "${searchKeyword}"`);
            console.log(`✅ [DEBUG] exactMatch: ${exactMatch}, regexMatch: ${regexMatch}`);
          }
          
          return exactMatch || regexMatch;
        }) || node.name.toLowerCase().trim() === searchKeyword || 
           // Also match node name with word boundaries (avoid regex for keywords with &)
           (searchKeyword.includes('&') ? false : new RegExp(`\\b${searchKeyword}\\b`, 'i').test(node.name.toLowerCase().trim()));
           
        console.log(`🔍 [DEBUG] Node "${node.name}" isMatch result: ${isMatch}`);
        
        if (isMatch) {
          console.log(`🏷️ ${node.name} node activated by DIRECT keyword match`);
          
          // For direct matches, also assign the category from the determined keyword category
          if (keywordCategory && keywordCategory !== 'uncategorized') {
            const categoryName = getCategoryName(keywordCategory);
            nodeActivationCategories.set(node.id, { categoryId: keywordCategory, categoryName });
            console.log(`🏷️ Direct match: ${node.name} assigned category: ${categoryName} (${keywordCategory})`);
          }
        }
        
        // Check if keyword is in any of the node's SELECTED categories
        if (!isMatch && node.keywordCategories) {
          // Get the IDs of categories that this node has selected
          const selectedCategoryIds = Array.isArray(node.selectedCategories) ? 
            node.selectedCategories : 
            [];
            
          // Only check categories that this node has explicitly selected
          if (selectedCategoryIds.length > 0) {
            // Find any node that has keyword categories to get global categories
            const nodeWithCategories = networkState.nodes.find(n => n.keywordCategories);
            const globalKeywordCategories = nodeWithCategories?.keywordCategories || {};
            
            for (const categoryId of selectedCategoryIds) {
              // Check if the keyword exists in the global category
              const globalCategoryKeywords = globalKeywordCategories[categoryId];
              if (Array.isArray(globalCategoryKeywords) && 
                  globalCategoryKeywords.some(k => {
                    const categoryKeyword = k.toLowerCase().trim();
                    // Ensure exact whole word match (case insensitive)
                    return categoryKeyword === searchKeyword || 
                           // Also match with word boundaries (avoid regex for keywords with &)
                           (searchKeyword.includes('&') ? false : new RegExp(`\\b${searchKeyword}\\b`, 'i').test(categoryKeyword));
                  })) {
                isMatch = true;
                // Store the category information for this activation
                const categoryName = getCategoryName(categoryId);
                nodeActivationCategories.set(node.id, { categoryId, categoryName });
                console.log(`🏷️ Node ${node.name} activated by CATEGORY keyword match: ${searchKeyword} in category "${categoryName}" (${categoryId})`);
                break;
              }
            }
          }
        }
      } 
      // For sentences, check if any word in the sentence exactly matches any keyword of the node
      else {
        isMatch = searchWords.some(word => 
          node.keywords.some(k => k.toLowerCase().trim() === word) ||
          node.name.toLowerCase().trim() === word
        );
        
        // Also check category keywords for sentence words
        if (!isMatch && node.keywordCategories) {
          const selectedCategoryIds = Array.isArray(node.selectedCategories) ? 
            node.selectedCategories : 
            [];
            
          if (selectedCategoryIds.length > 0) {
            for (const categoryId of selectedCategoryIds) {
              if (node.keywordCategories[categoryId]) {
                const categoryKeywords = node.keywordCategories[categoryId];
                if (Array.isArray(categoryKeywords)) {
                  isMatch = searchWords.some(word => 
                    categoryKeywords.some(k => k.toLowerCase().trim() === word)
                  );
                  if (isMatch) {
                    console.log(`Node ${node.name} activated by category keyword in sentence: ${searchKeyword} in category ${categoryId}`);
                    break;
                  }
                }
              }
            }
          }
        }
      }

      if (isMatch) {
        directlyActivatedNodeIds.add(node.id);
        activatedNodes.push(node.id);
        console.log('Directly activating node:', node.name, 'with keywords:', node.keywords, 'matched by:', keyword);
      }
    });
    
    // Second pass: Propagate activation through connections based on weights
    // Create a map of node activations (true/false) that we'll update during propagation
    const nodeActivations = new Map<string, boolean>();
    const nodeActivationStrengths = new Map<string, number>();
    // nodeActivationCategories already declared at the top
    
    // Initialize with directly activated nodes or reset all nodes based on activation mode
    networkState.nodes.forEach(node => {
      // In single mode, we only activate the nodes matching the current keyword
      // In multiple mode, we preserve existing activations and add new ones
      const shouldPreserveExistingActivation = activationMode === 'multiple' && node.activated;
      const isDirectlyActivated = directlyActivatedNodeIds.has(node.id);
      
      // A node is active if it's directly activated by the current keyword
      // OR if we're in multiple mode and it was already active
      const isActive = isDirectlyActivated || shouldPreserveExistingActivation;
      
      nodeActivations.set(node.id, isActive);
      
      // Set activation strength
      if (isDirectlyActivated) {
        // Directly activated nodes get a strength boost
        nodeActivationStrengths.set(node.id, Math.min(1, node.activationStrength + 0.3));
      } else if (shouldPreserveExistingActivation) {
        // Preserve existing activation strength for already active nodes in multiple mode
        nodeActivationStrengths.set(node.id, node.activationStrength);
      } else {
        // Inactive nodes get zero strength
        nodeActivationStrengths.set(node.id, 0);
      }
    });
    
    // Propagate activation from input layer to hidden layers
    // We'll use connection weights to determine if activation should propagate
    const ACTIVATION_THRESHOLD = 0.5; // Connections with weight >= this will propagate activation
    
    // Keyword category already determined above
    
    // Log all nodes with their activation status and keywords for debugging
    console.group('%c📊 Nodes Status Before Activation:', 'background: #333; color: #6cf; padding: 2px 5px; border-radius: 3px;');
    networkState.nodes.forEach(node => {
      console.log(
        `%c${node.name} (${node.id})`,
        `color: ${node.activated ? '#6f6' : '#999'}; font-weight: bold;`,
        {
          activated: node.activated,
          keywords: node.keywords,
          keywordCategories: node.keywordCategories || {},
          layer: node.layer,
          directMatch: node.keywords.some(k => k.toLowerCase().trim() === searchKeyword)
        }
      );
    });
    console.groupEnd();
    
    // Log all available categories in the project
    const availableCategories = currentProject.settings?.keywordCategories || [];
    console.log('%c📋 Available categories:', 'color: #6cf;', availableCategories.map(c => `${c.name} (${c.id})`));
    
    // Find connections from activated nodes
    networkState.connections.forEach(conn => {
      // If source node is activated and connection weight is above threshold
      if (nodeActivations.get(conn.fromNodeId) && conn.weight >= ACTIVATION_THRESHOLD) {
        // Get node names for better logging
        const fromNodeName = networkState.nodes.find(n => n.id === conn.fromNodeId)?.name || 'Unknown';
        const toNodeName = networkState.nodes.find(n => n.id === conn.toNodeId)?.name || 'Unknown';
        
        // Check if connection should activate for this category
        // Enhanced logic: If both nodes have the keyword or its category, activate regardless of connection restrictions
        const fromNode = networkState.nodes.find(n => n.id === conn.fromNodeId);
        const toNode = networkState.nodes.find(n => n.id === conn.toNodeId);
        
        // Check if either node has the keyword directly
        const fromNodeHasKeyword = fromNode?.keywords.some(k => {
          const keyword = k.toLowerCase().trim();
          return keyword === searchKeyword || new RegExp(`\\b${searchKeyword}\\b`, 'i').test(keyword);
        });
        const toNodeHasKeyword = toNode?.keywords.some(k => {
          const keyword = k.toLowerCase().trim();
          return keyword === searchKeyword || new RegExp(`\\b${searchKeyword}\\b`, 'i').test(keyword);
        });
        
        // Check if either node has the keyword in its SELECTED categories
        const fromNodeHasCategory = fromNode?.keywordCategories && Array.isArray(fromNode?.selectedCategories) && 
          fromNode.selectedCategories.some(categoryId => {
            const keywords = fromNode.keywordCategories?.[categoryId];
            return Array.isArray(keywords) && keywords.some(k => {
              const keyword = k.toLowerCase().trim();
              return keyword === searchKeyword || new RegExp(`\\b${searchKeyword}\\b`, 'i').test(keyword);
            });
          });
            
        const toNodeHasCategory = toNode?.keywordCategories && Array.isArray(toNode?.selectedCategories) && 
          toNode.selectedCategories.some(categoryId => {
            const keywords = toNode.keywordCategories?.[categoryId];
            return Array.isArray(keywords) && keywords.some(k => {
              const keyword = k.toLowerCase().trim();
              return keyword === searchKeyword || new RegExp(`\\b${searchKeyword}\\b`, 'i').test(keyword);
            });
          });
        
        // If both nodes have the keyword or its category, we should activate this connection
        const bothNodesRelatedToKeyword = 
          (fromNodeHasKeyword || fromNodeHasCategory) && 
          (toNodeHasKeyword || toNodeHasCategory);
        
        // Special case for company activations: if this is a company ticker activation,
        // always allow connections to Company and Sectors nodes
        const isCompanyActivation = /^[A-Z]{2,6}$/.test(keyword.toUpperCase()) && 
                                   toNode && (toNode.name === 'Company' || toNode.name === 'Sectors');
        
        // Original logic as fallback
        const matchesConnectionCategories = !conn.activatesOnCategories || 
                                           conn.activatesOnCategories?.includes(keywordCategory) || 
                                           keywordCategory === 'uncategorized';
        
        // Activate if any condition is met
        const shouldActivate = bothNodesRelatedToKeyword || matchesConnectionCategories || isCompanyActivation;
        
        // Enhanced debugging for connection activation
        console.log(
          `%c🔌 Connection Activation Check for "${keyword}":`,
          'background: #333; color: #ff9; padding: 2px 5px; border-radius: 3px; font-weight: bold;'
        );
        console.log(`Connection ID: ${conn.id}`);
        console.log(`From Node: ${fromNodeName} (${conn.fromNodeId})`);
        console.log(`To Node: ${toNodeName} (${conn.toNodeId})`);
        console.log('Connection Properties:', {
          weight: conn.weight,
          enabled: 'enabled' in conn ? conn.enabled : true,
          activatesOnCategories: conn.activatesOnCategories || 'none',
          keywordCategory,
          shouldActivate,
          // Add detailed keyword and category information
          fromNodeHasKeyword,
          fromNodeHasCategory,
          toNodeHasKeyword,
          toNodeHasCategory,
          bothNodesRelatedToKeyword,
          matchesConnectionCategories
        });
        
        // Log more detailed information for Subject-Sectors connections
        if ((fromNodeName === 'Subject' && toNodeName === 'Sectors') ||
            (fromNodeName === 'Sectors' && toNodeName === 'Subject')) {
          console.log(
            `%c🔍 DETAILED CONNECTION ANALYSIS: ${fromNodeName} → ${toNodeName}`,
            'background: #4a4a4a; color: #fc6; padding: 2px 5px;',
            {
              fromNodeKeywords: fromNode?.keywords,
              fromNodeCategories: fromNode?.keywordCategories,
              toNodeKeywords: toNode?.keywords,
              toNodeCategories: toNode?.keywordCategories,
              keywordFound: fromNodeHasKeyword || toNodeHasKeyword,
              categoryFound: fromNodeHasCategory || toNodeHasCategory,
              activationResult: shouldActivate ? 'WILL ACTIVATE' : 'WILL NOT ACTIVATE'
            }
          );
        }
        // Log connection evaluation
        console.log(
          `%c${shouldActivate ? '✅' : '❌'} Connection: ${fromNodeName} → ${toNodeName} (weight: ${conn.weight.toFixed(2)})`,
          `color: ${shouldActivate ? '#6f6' : '#f66'}; font-weight: bold;`
        );
        
        // Log category matching details
        console.group('Category matching details:');
        console.log(`Connection ID: ${conn.id}`);
        console.log(`Activates on categories: ${conn.activatesOnCategories ? JSON.stringify(conn.activatesOnCategories) : 'All categories'}`);
        console.log(`Keyword category: ${keywordCategory}`);
        console.log(`Category match: ${shouldActivate ? 'YES' : 'NO'}`);
        console.groupEnd();
        
        if (shouldActivate) {
          // Activate the target node
          nodeActivations.set(conn.toNodeId, true);
          
          // Set activation strength based on source node and connection weight
          const sourceStrength = nodeActivationStrengths.get(conn.fromNodeId) || 0;
          const propagatedStrength = sourceStrength * conn.weight;
          const currentStrength = nodeActivationStrengths.get(conn.toNodeId) || 0;
          nodeActivationStrengths.set(conn.toNodeId, Math.max(currentStrength, propagatedStrength));
          
          // Propagate category information from source node to target node
          const sourceCategoryInfo = nodeActivationCategories.get(conn.fromNodeId);
          const targetCategoryInfo = nodeActivationCategories.get(conn.toNodeId);
          
          if (sourceCategoryInfo && !targetCategoryInfo) {
            // Only propagate if target doesn't already have category info
            nodeActivationCategories.set(conn.toNodeId, sourceCategoryInfo);
            console.log(`🏷️ Propagating category "${sourceCategoryInfo.categoryName}" from ${fromNodeName} to ${toNodeName}`);
          } else if (targetCategoryInfo) {
            console.log(`🏷️ Skipping propagation - ${toNodeName} already has category: "${targetCategoryInfo.categoryName}"`);
          }
          
          // Add to activated nodes list if not already included
          if (!activatedNodes.includes(conn.toNodeId)) {
            activatedNodes.push(conn.toNodeId);
            console.log(
              `%c🔄 Propagating activation: ${fromNodeName} (${conn.fromNodeId}) → ${toNodeName} (${conn.toNodeId})`,
              'color: #6f9; font-weight: bold;'
            );
          }
        } else {
          console.log(
            `%c🚫 Skipping connection: ${fromNodeName} → ${toNodeName}`,
            'color: #f99;'
          );
          console.log(`   Reason: Connection requires categories [${conn.activatesOnCategories?.join(', ')}] but keyword is category "${keywordCategory}"`);  
        }
      }
    });
    
    // Apply activation states to nodes
    const updatedNodes = networkState.nodes.map(node => {
      const isActivated = nodeActivations.get(node.id) || false;
      const activationStrength = nodeActivationStrengths.get(node.id) || 0;
      const activationCategoryInfo = nodeActivationCategories.get(node.id);
      
      const result = {
        ...node,
        activated: isActivated,
        activationStrength: isActivated ? activationStrength : Math.max(0, node.activationStrength - 0.1),
        lastActivated: isActivated ? new Date() : node.lastActivated,
        activationCategory: isActivated && activationCategoryInfo ? activationCategoryInfo.categoryId : undefined,
        activationCategoryName: (isActivated && activationCategoryInfo && node.name !== 'Subject') ? activationCategoryInfo.categoryName : undefined
      };
      
      // Debug: Log category activation for key nodes (Subject excluded from category labels)
      if (isActivated && result.activationCategoryName && node.name === 'Sectors') {
        console.log(`🏷️ ${node.name} activated with category: ${result.activationCategoryName}`);
      } else if (isActivated && node.name === 'Subject') {
        console.log(`🏷️ Subject activated (no category label shown)`);
      }
      
      return result;
    });

    // Update connections based on node activations
    const updatedConnections = networkState.connections.map(conn => {
      const fromNodeActivated = nodeActivations.get(conn.fromNodeId) || false;
      const toNodeActivated = nodeActivations.get(conn.toNodeId) || false;
      
      return {
        ...conn,
        activated: fromNodeActivated && toNodeActivated
      };
    });

    // Log activation summary
    console.log('%c📊 ACTIVATION SUMMARY:', 'background: #4a4a4a; color: #ff9; padding: 2px 5px; border-radius: 3px; font-weight: bold;');
    console.log(`Total nodes activated: ${activatedNodes.length} of ${networkState.nodes.length}`);
    console.log('Activated nodes:', activatedNodes.map(id => {
      const node = networkState.nodes.find(n => n.id === id);
      return node ? `${node.name} (${node.id})` : id;
    }));
    
    // Log connection activation summary
    const activatedConnections = updatedConnections.filter(conn => conn.activated);
    
    console.log('%c🔌 CONNECTION SUMMARY:', 'background: #4a4a4a; color: #ff9; padding: 2px 5px; border-radius: 3px; font-weight: bold;');
    console.log(`Total connections activated: ${activatedConnections.length} of ${updatedConnections.length}`);
    
    // Find Subject and Sectors nodes for specific debugging
    const subjectNode = networkState.nodes.find(n => n.name === 'Subject');
    const sectorsNode = networkState.nodes.find(n => n.name === 'Sectors');
    
    if (subjectNode && sectorsNode) {
      console.group('%c🔍 SUBJECT-SECTORS CONNECTION ANALYSIS:', 'background: #4a4a4a; color: #fc6; padding: 2px 5px;');
      console.log('Subject node:', { id: subjectNode.id, activated: subjectNode.activated });
      console.log('Sectors node:', { id: sectorsNode.id, activated: sectorsNode.activated });
      
      // Find direct connections between Subject and Sectors
      const subjectToSectorsConn = networkState.connections.find(conn => 
        conn.fromNodeId === subjectNode.id && conn.toNodeId === sectorsNode.id
      );
      
      const sectorsToSubjectConn = networkState.connections.find(conn => 
        conn.fromNodeId === sectorsNode.id && conn.toNodeId === subjectNode.id
      );
      
      if (subjectToSectorsConn) {
        console.log('Connection from Subject to Sectors exists:', {
          id: subjectToSectorsConn.id,
          weight: subjectToSectorsConn.weight,
          enabled: 'enabled' in subjectToSectorsConn ? subjectToSectorsConn.enabled : true,
          activatesOnCategories: subjectToSectorsConn.activatesOnCategories,
          activated: subjectToSectorsConn.activated
        });
      } else {
        console.log('No direct connection from Subject to Sectors');
      }
      
      if (sectorsToSubjectConn) {
        console.log('Connection from Sectors to Subject exists:', {
          id: sectorsToSubjectConn.id,
          weight: sectorsToSubjectConn.weight,
          enabled: 'enabled' in sectorsToSubjectConn ? sectorsToSubjectConn.enabled : true,
          activatesOnCategories: sectorsToSubjectConn.activatesOnCategories,
          activated: sectorsToSubjectConn.activated
        });
      } else {
        console.log('No direct connection from Sectors to Subject');
      }
      
      console.groupEnd();
    }
    
    if (activatedConnections.length === 0) {
      console.warn('%c⚠️ NO CONNECTIONS ACTIVATED!', 'color: #f93; font-weight: bold; font-size: 14px;');
      console.log('Possible reasons:');
      console.log('1. No connections exist between activated nodes');
      console.log('2. Connections exist but have weight below threshold');
      console.log('3. Connections exist but category restrictions prevent activation');
      console.log('4. Connections exist but are disabled');
      
      // Log potential connections that should have activated
      const potentialConnections = networkState.connections.filter(conn => {
        const sourceActivated = nodeActivations.get(conn.fromNodeId);
        const targetActivated = nodeActivations.get(conn.toNodeId);
        return sourceActivated && targetActivated;
      });
      
      if (potentialConnections.length > 0) {
        console.log('%c🔍 Potential connections that should have activated:', 'color: #fc6;');
        potentialConnections.forEach(conn => {
          const fromNode = networkState.nodes.find(n => n.id === conn.fromNodeId);
          const toNode = networkState.nodes.find(n => n.id === conn.toNodeId);
          console.log({
            id: conn.id,
            from: fromNode ? fromNode.name : conn.fromNodeId,
            to: toNode ? toNode.name : conn.toNodeId,
            weight: conn.weight,
            enabled: 'enabled' in conn ? conn.enabled : true,
            activatesOnCategories: conn.activatesOnCategories
          });
        });
      }
    }
    
    
    const activationRecord: ActivationRecord = {
      id: Date.now().toString(),
      timestamp: new Date(),
      keyword,
      activatedNodes,
      activationPath: activatedNodes,
      strength: activatedNodes.length / networkState.nodes.length
    };
    
    console.log('%c🔍 ACTIVATION RECORD:', 'color: #9cf;', activationRecord);
    console.log('%c🎯 FINAL ACTIVATED NODES:', 'color: #6f6; font-weight: bold;', 
      updatedNodes.filter(n => n.activated).map(n => `${n.name} (${n.activationCategoryName || 'no category'})`));

    const updatedMetrics = {
      ...networkState.metrics,
      totalActivations: networkState.metrics.totalActivations + 1,
      averageActivationTime: Date.now(),
      mostActiveNodes: activatedNodes.slice(0, 3)
    };

    const updatedNetworkState = {
      ...networkState,
      nodes: updatedNodes,
      connections: updatedConnections,
      activationHistory: [...networkState.activationHistory, activationRecord].slice(-100),
      metrics: updatedMetrics
    };

    updateNetworkState(updatedNetworkState, 'keyword-activation');
    storage.log('info', 'Keyword activation', { keyword, activatedNodes: activatedNodes.length });
  }, [networkState, currentProject, updateNetworkState, activationMode]);

  const runScenario = useCallback((scenarioId: string) => {
    if (!networkState || !currentProject) {
      console.warn('runScenario called but no networkState or currentProject available');
      return;
    }

    const scenario = networkState.scenarios.find(s => s.id === scenarioId);
    if (!scenario) {
      console.warn('Scenario not found:', scenarioId);
      return;
    }

    console.log('Running scenario:', scenario.name, 'with keywords:', scenario.keywords);

    resetNetwork();

    scenario.keywords.forEach((keyword, index) => {
      setTimeout(() => {
        console.log('Activating scenario keyword:', keyword);
        activateByKeyword(keyword);
      }, index * 500);
    });

    const updatedNetworkState = {
      ...networkState,
      currentScenario: scenarioId
    };

    updateNetworkState(updatedNetworkState, 'scenario-run');
    storage.log('info', 'Scenario executed', { scenarioId, keywords: scenario.keywords });
  }, [networkState, currentProject, updateNetworkState, activateByKeyword, resetNetwork]);

  const addNode = useCallback((node: Omit<Node, 'id' | 'createdAt'>) => {
    if (!networkState || !currentProject) return;

    const newNode: Node = {
      ...node,
      id: Date.now().toString(),
      createdAt: new Date()
    };

    const updatedNetworkState = {
      ...networkState,
      nodes: [...networkState.nodes, newNode]
    };

    updateNetworkState(updatedNetworkState, 'add-node');
    storage.log('info', 'Node added', { nodeId: newNode.id, name: newNode.name });
  }, [networkState, currentProject, updateNetworkState]);

  const updateNode = useCallback((nodeId: string, updates: Partial<Node>) => {
    if (!networkState || !currentProject) return;

    const updatedNetworkState = {
      ...networkState,
      nodes: networkState.nodes.map(node =>
        node.id === nodeId ? { ...node, ...updates } : node
      )
    };

    updateNetworkState(updatedNetworkState, 'update-node');
    storage.log('info', 'Node updated', { nodeId, updates });
  }, [networkState, currentProject, updateNetworkState]);

  const deleteNode = useCallback((nodeId: string) => {
    console.log('deleteNode called with nodeId:', nodeId);
    console.log('networkState available:', !!networkState);
    console.log('currentProject available:', !!currentProject);
    
    if (!networkState || !currentProject) {
      console.error('Cannot delete node: networkState or currentProject is undefined');
      return;
    }

    // Log the node being deleted for debugging
    const nodeToDelete = networkState.nodes.find(node => node.id === nodeId);
    console.log('Node to delete:', nodeToDelete ? JSON.stringify(nodeToDelete) : 'Not found');
    
    // Convert nodeId to string if it's not already (to handle numeric IDs)
    const nodeIdStr = String(nodeId);
    
    // Log the before and after counts for verification
    const beforeNodeCount = networkState.nodes.length;
    const beforeConnectionCount = networkState.connections.length;
    
    const updatedNetworkState = {
      ...networkState,
      nodes: networkState.nodes.filter(node => String(node.id) !== nodeIdStr),
      connections: networkState.connections.filter(
        conn => String(conn.fromNodeId) !== nodeIdStr && String(conn.toNodeId) !== nodeIdStr
      )
    };
    
    const afterNodeCount = updatedNetworkState.nodes.length;
    const afterConnectionCount = updatedNetworkState.connections.length;
    
    console.log(`Nodes: ${beforeNodeCount} -> ${afterNodeCount} (${beforeNodeCount - afterNodeCount} removed)`);
    console.log(`Connections: ${beforeConnectionCount} -> ${afterConnectionCount} (${beforeConnectionCount - afterConnectionCount} removed)`);
    
    // Only update if something actually changed
    if (beforeNodeCount !== afterNodeCount || beforeConnectionCount !== afterConnectionCount) {
      console.log('Updating network state with node removed');
      updateNetworkState(updatedNetworkState, 'delete-node');
      storage.log('info', 'Node deleted', { nodeId });
    } else {
      console.error('Node deletion failed: No nodes or connections were removed');
    }
  }, [networkState, currentProject, updateNetworkState]);

  const addConnection = useCallback((connection: Omit<Connection, 'id' | 'createdAt'>) => {
    if (!networkState || !currentProject) return;

    const newConnection: Connection = {
      ...connection,
      id: Date.now().toString(),
      createdAt: new Date()
    };

    const updatedNetworkState = {
      ...networkState,
      connections: [...networkState.connections, newConnection]
    };

    updateNetworkState(updatedNetworkState, 'add-connection');
    storage.log('info', 'Connection added', { connectionId: newConnection.id });
  }, [networkState, currentProject, updateNetworkState]);

  const updateConnection = useCallback((connectionId: string, updates: Partial<Connection>) => {
    if (!networkState || !currentProject) return;

    const updatedNetworkState = {
      ...networkState,
      connections: networkState.connections.map(conn =>
        conn.id === connectionId ? { ...conn, ...updates } : conn
      )
    };

    updateNetworkState(updatedNetworkState, 'update-connection');
    storage.log('info', 'Connection updated', { connectionId, updates });
  }, [networkState, currentProject, updateNetworkState]);

  const deleteConnection = useCallback((connectionId: string) => {
    if (!networkState || !currentProject) return;

    const updatedNetworkState = {
      ...networkState,
      connections: networkState.connections.filter(conn => conn.id !== connectionId)
    };

    updateNetworkState(updatedNetworkState, 'delete-connection');
    storage.log('info', 'Connection deleted', { connectionId });
  }, [networkState, currentProject, updateNetworkState]);

  const addScenario = useCallback((scenario: Omit<Scenario, 'id' | 'createdAt'>) => {
    if (!networkState || !currentProject) return;

    const newScenario: Scenario = {
      ...scenario,
      id: Date.now().toString(),
      createdAt: new Date()
    };

    const updatedNetworkState = {
      ...networkState,
      scenarios: [...networkState.scenarios, newScenario]
    };

    updateNetworkState(updatedNetworkState, 'add-scenario');
    storage.log('info', 'Scenario added', { scenarioId: newScenario.id, name: newScenario.name });
  }, [networkState, currentProject, updateNetworkState]);

  const deleteScenario = useCallback((scenarioId: string) => {
    if (!networkState || !currentProject) return;

    const updatedNetworkState = {
      ...networkState,
      scenarios: networkState.scenarios.filter(s => s.id !== scenarioId)
    };

    updateNetworkState(updatedNetworkState, 'delete-scenario');
    storage.log('info', 'Scenario deleted', { scenarioId });
  }, [networkState, currentProject, updateNetworkState]);

  const createCheckpoint = useCallback((name: string, description?: string) => {
    if (!networkState) return false;
    return storage.createCheckpoint(networkState, name, description);
  }, [networkState]);

  const restoreCheckpoint = useCallback((checkpointId: string) => {
    const restoredState = storage.restoreCheckpoint(checkpointId);
    if (restoredState) {
      updateNetworkState(restoredState, 'restore-checkpoint');
      return true;
    }
    return false;
  }, [updateNetworkState]);

  const toggleActivationMode = useCallback(() => {
    setActivationMode(prevMode => prevMode === 'single' ? 'multiple' : 'single');
  }, []);

  return {
    networkState,
    loading,
    error,
    activateByKeyword,
    runScenario,
    addNode,
    updateNode,
    deleteNode,
    addConnection,
    updateConnection,
    deleteConnection,
    addScenario,
    deleteScenario,
    createCheckpoint,
    restoreCheckpoint,
    resetNetwork,
    activationMode,
    toggleActivationMode,
    updateNetworkState
  };
};