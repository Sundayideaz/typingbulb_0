import { supabase } from '../utils/supabase';
import { logDebug } from '../utils/logger';

interface CompanyMapping {
  ticker: string;
  companyName: string;
  sectorName: string;
  sectorCategoryId: string;
  description?: string;
}

interface SectorCompanies {
  sectorName: string;
  companies: CompanyMapping[];
}



class UniversalCompanyLookupService {
  private static instance: UniversalCompanyLookupService;
  private companyMappingsCache: Map<string, CompanyMapping[]> = new Map(); // Cache by project_id
  private cacheTimestamps: Map<string, number> = new Map();
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  static getInstance(): UniversalCompanyLookupService {
    if (!UniversalCompanyLookupService.instance) {
      UniversalCompanyLookupService.instance = new UniversalCompanyLookupService();
    }
    return UniversalCompanyLookupService.instance;
  }

  private isCacheValid(projectId: string): boolean {
    const timestamp = this.cacheTimestamps.get(projectId);
    if (!timestamp) return false;
    return Date.now() - timestamp < this.CACHE_DURATION;
  }

  async getAllCompanyMappings(projectId: string): Promise<CompanyMapping[]> {
    logDebug('Getting company mappings for project');
    
    // Check cache first
    if (this.isCacheValid(projectId) && this.companyMappingsCache.has(projectId)) {
      logDebug('Using cached company mappings');
      return this.companyMappingsCache.get(projectId)!;
    }

    try {
      // Get the comprehensive ticker data from projects.nodes JSON
      logDebug('Fetching comprehensive ticker data from projects.nodes');
      const { data: projectData, error: projectError } = await supabase
        .from('projects')
        .select('nodes')
        .eq('id', projectId)
        .single();

      if (projectError) {
        console.error('❌ Error fetching project data:', projectError);
        return [];
      }

      const mappings: CompanyMapping[] = [];

      // Parse the comprehensive ticker data from JSON
      if (projectData?.nodes) {
        let nodesData;
        try {
          // Handle both string and object formats
          nodesData = typeof projectData.nodes === 'string' 
            ? JSON.parse(projectData.nodes) 
            : projectData.nodes;
        } catch (parseError) {
          console.error('❌ Error parsing nodes JSON:', parseError);
          return [];
        }

        // Extract ticker mappings from the nodes structure
        if (nodesData?.nodes && Array.isArray(nodesData.nodes)) {
          logDebug('Processing comprehensive ticker data from nodes');
          
          for (const node of nodesData.nodes) {
            if (node.name === 'Subject' && node.keywords && Array.isArray(node.keywords)) {
              // Process the comprehensive ticker list
              logDebug('Found companies/tickers in Subject node', { count: node.keywords.length });
              
              for (let i = 0; i < node.keywords.length; i += 2) {
                const companyName = node.keywords[i];
                const ticker = node.keywords[i + 1];
                
                // Skip if we don't have both company and ticker
                if (!companyName || !ticker) continue;
                
                // Determine sector based on position in the list (rough categorization)
                let sectorName = 'Technology';
                let sectorCategoryId = 'tech';
                
                // Simple sector detection based on company patterns
                const companyLower = companyName.toLowerCase();
                if (companyLower.includes('pharma') || companyLower.includes('bio') || 
                    ['pfizer', 'johnson', 'merck', 'roche', 'novartis'].some(p => companyLower.includes(p))) {
                  sectorName = 'Healthcare';
                  sectorCategoryId = 'healthcare';
                } else if (['bank', 'financial', 'capital', 'morgan', 'goldman'].some(p => companyLower.includes(p))) {
                  sectorName = 'Financial Services';
                  sectorCategoryId = 'finance';
                } else if (['energy', 'oil', 'exxon', 'chevron', 'shell'].some(p => companyLower.includes(p))) {
                  sectorName = 'Energy';
                  sectorCategoryId = 'energy';
                } else if (['apple', 'microsoft', 'google', 'amazon', 'meta', 'tesla'].some(p => companyLower.includes(p))) {
                  sectorName = 'Technology';
                  sectorCategoryId = 'technology';
                }
                
                mappings.push({
                  ticker: ticker.toUpperCase(),
                  companyName: companyName,
                  sectorName: sectorName,
                  sectorCategoryId: sectorCategoryId,
                  description: `${companyName} (${ticker})`
                });
              }
            }
          }
        }
      }

      // Also get project-specific keywords from keywords table
      logDebug('Fetching project-specific keywords');
      const { data: keywords, error: keywordsError } = await supabase
        .from('keywords')
        .select('text, description')
        .eq('project_id', projectId);

      if (!keywordsError && keywords) {
        logDebug('Found project-specific keywords', { count: keywords.length });
        
        for (const keyword of keywords) {
          const keywordText = keyword.text.toLowerCase();
          
          // Check if this keyword matches any of our comprehensive tickers
          const existingMapping = mappings.find(m => 
            m.ticker.toLowerCase() === keywordText ||
            m.companyName.toLowerCase() === keywordText
          );
          
          if (existingMapping) {
            // Update description with keyword info
            existingMapping.description = keyword.description || existingMapping.description;
          } else {
            // Add as a custom keyword mapping
            mappings.push({
              ticker: keyword.text.toUpperCase(),
              companyName: keyword.text,
              sectorName: 'Custom',
              sectorCategoryId: 'custom',
              description: keyword.description || `Custom keyword: ${keyword.text}`
            });
          }
        }
      }

      // Get company sectors for additional sector information
      logDebug('Fetching company sectors for additional context');
      const { data: companySectors, error: sectorsError } = await supabase
        .from('company_sectors')
        .select('company_name, sector_name, sector_category_id, description')
        .eq('is_active', true);

      if (!sectorsError && companySectors) {
        // Enhance existing mappings with better sector information
        for (const mapping of mappings) {
          const sectorInfo = companySectors.find(cs => 
            cs.company_name.toLowerCase().includes(mapping.companyName.toLowerCase()) ||
            mapping.companyName.toLowerCase().includes(cs.company_name.toLowerCase())
          );
          
          if (sectorInfo) {
            mapping.sectorName = sectorInfo.sector_name;
            mapping.sectorCategoryId = sectorInfo.sector_category_id;
            if (sectorInfo.description) {
              mapping.description = sectorInfo.description;
            }
          }
        }
      }

      logDebug('Created company mappings', { count: mappings.length });
      
      // Cache the results
      this.companyMappingsCache.set(projectId, mappings);
      this.cacheTimestamps.set(projectId, Date.now());
      
      return mappings;
    } catch (error) {
      console.error('❌ Error in getAllCompanyMappings:', error);
      return [];
    }
  }

  async findCompany(input: string, projectId: string): Promise<CompanyMapping | null> {
    logDebug('Looking up company for input', { inputLength: input.length });
    
    // Define broad sector terms that should prioritize sector activation over company activation
    const sectorPriorityTerms = [
      'technology', 'tech', 'healthcare', 'health care', 'finance', 'financial', 'banking',
      'energy', 'oil', 'gas', 'utilities', 'consumer', 'retail', 'industrial', 'materials',
      'telecommunications', 'telecom', 'real estate', 'biotech', 'pharmaceutical', 'pharma'
    ];
    
    const inputLower = input.toLowerCase().trim();
    
    // For broad sector terms, return null to force sector lookup instead of company lookup
    if (sectorPriorityTerms.includes(inputLower)) {
      logDebug(`Sector priority term "${input}" detected - skipping company lookup to prioritize sector activation`);
      return null;
    }
    
    const mappings = await this.getAllCompanyMappings(projectId);
    if (mappings.length === 0) {
      console.log('❌ No company mappings available');
      return null;
    }

    const searchTerm = input.trim().toLowerCase();
    
    // 1. Exact ticker match
    let match = mappings.find(m => m.ticker.toLowerCase() === searchTerm);
    if (match) {
      logDebug('Found exact ticker match');
      return match;
    }

    // 2. Exact company name match
    match = mappings.find(m => m.companyName.toLowerCase() === searchTerm);
    if (match) {
      logDebug('Found exact company name match');
      return match;
    }

    // 3. Partial ticker match (starts with)
    match = mappings.find(m => m.ticker.toLowerCase().startsWith(searchTerm));
    if (match) {
      logDebug('Found partial ticker match');
      return match;
    }

    // 4. Partial company name match (contains)
    match = mappings.find(m => m.companyName.toLowerCase().includes(searchTerm));
    if (match) {
      logDebug('Found partial company name match');
      return match;
    }

    logDebug('No match found for input');
    return null;
  }

  async getCompaniesBySector(sectorName: string, projectId: string): Promise<SectorCompanies | null> {
    logDebug('Looking up companies in sector');
    
    const mappings = await this.getAllCompanyMappings(projectId);
    if (mappings.length === 0) {
      console.log('❌ No company mappings available');
      return null;
    }

    // Normalize search term and sector names to handle space variations
    const normalizeForMatching = (text: string) => {
      return text.toLowerCase()
        .replace(/\s+/g, '') // Remove all spaces
        .trim();
    };
    
    const normalizedSearchTerm = normalizeForMatching(sectorName);
    
    const sectorCompanies = mappings.filter(m => {
      const normalizedSectorName = normalizeForMatching(m.sectorName);
      // Try both exact match and contains match
      return normalizedSectorName === normalizedSearchTerm || 
             normalizedSectorName.includes(normalizedSearchTerm) ||
             normalizedSearchTerm.includes(normalizedSectorName);
    });
    
    logDebug('Found companies in sector', { 
      searchTerm: sectorName,
      normalizedSearchTerm,
      count: sectorCompanies.length 
    });

    if (sectorCompanies.length === 0) {
      return null;
    }

    return {
      sectorName: sectorCompanies[0].sectorName, // Use the actual sector name from DB
      companies: sectorCompanies
    };
  }

  /**
   * Get all available sectors
   */
  async getAllSectors(projectId: string): Promise<string[]> {
    const mappings = await this.getAllCompanyMappings(projectId);
    const sectors = Array.from(new Set(mappings.map(m => m.sectorName)));
    return sectors.sort();
  }

  /**
   * Add a new ticker-to-company mapping to the database
   */
  async addTickerMapping(ticker: string, companyName: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('ticker_mappings')
        .insert({
          ticker: ticker.toUpperCase(),
          company_name: companyName,
          is_active: true
        });

      if (error) {
        console.error(`❌ Error adding ticker mapping ${ticker} -> ${companyName}:`, error);
        return false;
      }

      logDebug('Successfully added ticker mapping');
      
      // Invalidate cache to force refresh
      this.invalidateCache();
      return true;
    } catch (error) {
      console.error(`❌ Exception adding ticker mapping ${ticker} -> ${companyName}:`, error);
      return false;
    }
  }

  /**
   * Get all ticker mappings from the database
   */
  async getAllTickerMappings(): Promise<Array<{ticker: string, companyName: string}>> {
    try {
      const { data, error } = await supabase
        .from('ticker_mappings')
        .select('ticker, company_name')
        .eq('is_active', true)
        .order('ticker');

      if (error) {
        console.error('❌ Error fetching ticker mappings:', error);
        return [];
      }

      return data?.map(item => ({
        ticker: item.ticker,
        companyName: item.company_name
      })) || [];
    } catch (error) {
      console.error('❌ Exception fetching ticker mappings:', error);
      return [];
    }
  }

  /**
   * Invalidate cache (useful for testing or when data changes)
   */
  invalidateCache(): void {
    this.companyMappingsCache.clear();
    this.cacheTimestamps.clear();
  }

  /**
   * Clear cache for a specific project
   */
  clearCache(projectId: string): void {
    this.companyMappingsCache.delete(projectId);
    this.cacheTimestamps.delete(projectId);
  }
}

export default UniversalCompanyLookupService;
