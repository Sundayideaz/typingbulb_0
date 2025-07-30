import { supabase } from '../utils/supabase';
import { logDebug } from '../utils/logger';

interface CompanyMapping {
  ticker: string;
  companyName: string;
  sectorName: string;
  description?: string;
}



/**
 * Database-driven company lookup service that uses real database tables
 * instead of hardcoded mappings
 */
class DatabaseDrivenCompanyLookupService {
  private static instance: DatabaseDrivenCompanyLookupService;
  private companyMappingsCache: CompanyMapping[] = [];
  private cacheTimestamp: number = 0;
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  static getInstance(): DatabaseDrivenCompanyLookupService {
    if (!DatabaseDrivenCompanyLookupService.instance) {
      DatabaseDrivenCompanyLookupService.instance = new DatabaseDrivenCompanyLookupService();
    }
    return DatabaseDrivenCompanyLookupService.instance;
  }

  private isCacheValid(): boolean {
    return Date.now() - this.cacheTimestamp < this.CACHE_DURATION;
  }

  /**
   * Get all company mappings from the database
   */
  async getAllCompanyMappings(): Promise<CompanyMapping[]> {
    logDebug('Getting company mappings from database');
    
    // Check cache first
    if (this.isCacheValid() && this.companyMappingsCache.length > 0) {
      logDebug('Using cached company mappings');
      return this.companyMappingsCache;
    }

    try {
      // Get company-sector mappings from the database
      const { data: companySectors, error: companyError } = await supabase
        .from('company_sectors')
        .select('company_name, sector_name');

      if (companyError) {
        console.error('Error fetching company sectors:', companyError);
        return [];
      }

      if (!companySectors || companySectors.length === 0) {
        logDebug('No company sectors found in database');
        return [];
      }

      // Get ticker mappings from the database
      const { data: tickerMappings, error: tickerError } = await supabase
        .from('ticker_mappings')
        .select('ticker, company_name');

      const tickerMap = new Map<string, string>();
      if (!tickerError && tickerMappings) {
        tickerMappings.forEach(mapping => {
          tickerMap.set(mapping.company_name.toLowerCase(), mapping.ticker.toUpperCase());
        });
      }

      // Create mappings from database data
      const mappings: CompanyMapping[] = companySectors.map(cs => {
        const companyNameLower = cs.company_name.toLowerCase();
        const ticker = tickerMap.get(companyNameLower) || 
                      this.generateTickerFromName(cs.company_name);

        return {
          ticker: ticker,
          companyName: cs.company_name,
          sectorName: cs.sector_name,
          description: `${cs.company_name} (${ticker}) - ${cs.sector_name}`
        };
      });

      // Cache the results
      this.companyMappingsCache = mappings;
      this.cacheTimestamp = Date.now();

      logDebug('Successfully loaded company mappings from database', { 
        count: mappings.length 
      });

      return mappings;

    } catch (error) {
      console.error('Failed to load company mappings from database:', error);
      return [];
    }
  }

  /**
   * Find a company by name or ticker
   */
  async findCompany(searchTerm: string): Promise<CompanyMapping | null> {
    const mappings = await this.getAllCompanyMappings();
    const searchLower = searchTerm.toLowerCase();

    // First try exact matches
    let match = mappings.find(m => 
      m.ticker.toLowerCase() === searchLower ||
      m.companyName.toLowerCase() === searchLower
    );

    // If no exact match, try partial matches
    if (!match) {
      match = mappings.find(m => 
        m.companyName.toLowerCase().includes(searchLower) ||
        m.ticker.toLowerCase().includes(searchLower)
      );
    }

    if (match) {
      logDebug('Found company match', { 
        searchTerm, 
        ticker: match.ticker, 
        company: match.companyName,
        sector: match.sectorName 
      });
    } else {
      logDebug('No company match found', { searchTerm });
    }

    return match || null;
  }

  /**
   * Get all unique sector names from the database
   */
  async getAllSectorNames(): Promise<string[]> {
    try {
      const { data, error } = await supabase
        .from('company_sectors')
        .select('sector_name')
        .not('sector_name', 'is', null);

      if (error) {
        console.error('Error fetching sector names:', error);
        return [];
      }

      // Get unique sector names
      const uniqueSectors = [...new Set(data.map(item => item.sector_name))]
        .filter(sector => sector && sector.trim().length > 0);

      logDebug('Loaded sector names from database', { count: uniqueSectors.length });
      return uniqueSectors;
    } catch (error) {
      console.error('Failed to load sector names from database:', error);
      return [];
    }
  }

  /**
   * Check if a keyword matches any sector name from the database
   */
  async findMatchingSectors(keyword: string): Promise<string[]> {
    const allSectors = await this.getAllSectorNames();
    const keywordLower = keyword.toLowerCase();
    
    const matchingSectors = allSectors.filter(sector => {
      const sectorLower = sector.toLowerCase();
      return sectorLower.includes(keywordLower) || 
             keywordLower.includes(sectorLower) ||
             sectorLower === keywordLower;
    });
    
    if (matchingSectors.length > 0) {
      logDebug('Found matching sectors', { keyword, sectors: matchingSectors });
    }
    
    return matchingSectors;
  }

  /**
   * Get all companies in a specific sector
   */
  async getCompaniesBySector(sectorName: string): Promise<CompanyMapping[]> {
    const mappings = await this.getAllCompanyMappings();
    const sectorLower = sectorName.toLowerCase();

    const sectorCompanies = mappings.filter(m => 
      m.sectorName.toLowerCase().includes(sectorLower)
    );

    logDebug('Found companies in sector', { 
      sectorName, 
      count: sectorCompanies.length 
    });

    return sectorCompanies;
  }

  /**
   * Get all unique sectors
   */
  async getAllSectors(): Promise<string[]> {
    const mappings = await this.getAllCompanyMappings();
    const sectors = [...new Set(mappings.map(m => m.sectorName))];
    
    logDebug('Found unique sectors', { count: sectors.length, sectors });
    
    return sectors.sort();
  }

  /**
   * Generate a ticker from company name if not found in ticker_mappings
   */
  private generateTickerFromName(companyName: string): string {
    // Simple ticker generation - take first few letters and make uppercase
    const cleaned = companyName.replace(/[^a-zA-Z]/g, '');
    return cleaned.substring(0, 4).toUpperCase();
  }

  /**
   * Get quick keywords from database (replaces hardcoded arrays)
   */
  async getQuickKeywords(): Promise<string[]> {
    try {
      const { data, error } = await supabase
        .from('quick_keywords')
        .select('keyword')
        .eq('active', true)
        .order('priority', { ascending: true });
      
      if (error) {
        console.error('Error fetching quick keywords:', error);
        return [];
      }
      
      const keywords = data?.map(item => item.keyword) || [];
      logDebug('Loaded quick keywords from database', { count: keywords.length });
      return keywords;
    } catch (error) {
      console.error('Failed to load quick keywords from database:', error);
      return [];
    }
  }

  /**
   * Find company using aliases for fuzzy matching
   */
  async findCompanyByAlias(searchTerm: string): Promise<CompanyMapping | null> {
    try {
      const { data, error } = await supabase
        .from('company_aliases')
        .select(`
          alias,
          companies (
            ticker,
            company_name,
            sectors (sector_name)
          )
        `)
        .ilike('alias', searchTerm);
      
      if (error) {
        console.error('Error searching company aliases:', error);
        return null;
      }
      
      if (data && data.length > 0) {
        const match = data[0];
        const company = (match as unknown as { companies: { ticker: string; company_name: string; sectors: { sector_name: string } | null } }).companies;
        const sector = company.sectors;
        
        const result: CompanyMapping = {
          ticker: company.ticker,
          companyName: company.company_name,
          sectorName: sector?.sector_name || 'Unknown',
          description: `Found via alias: ${(match as { alias: string }).alias}`
        };
        
        logDebug('Found company via alias', { 
          searchTerm, 
          alias: match.alias,
          company: result.companyName 
        });
        
        return result;
      }
      
      return null;
    } catch (error) {
      console.error('Failed to search company aliases:', error);
      return null;
    }
  }

  /**
   * Enhanced company search with alias support
   */
  async findCompanyEnhanced(searchTerm: string): Promise<CompanyMapping | null> {
    // First try direct lookup
    let result = await this.findCompany(searchTerm);
    
    // If no direct match, try alias lookup
    if (!result) {
      logDebug('Direct lookup failed, trying alias lookup', { searchTerm });
      result = await this.findCompanyByAlias(searchTerm);
    }
    
    return result;
  }

  /**
   * Get sector keywords from database (replaces hardcoded arrays)
   */
  async getSectorKeywords(): Promise<Record<string, string[]>> {
    try {
      const { data, error } = await supabase
        .from('sector_keywords')
        .select(`
          keyword,
          sectors (sector_name)
        `);
      
      if (error) {
        console.error('Error fetching sector keywords:', error);
        return {};
      }
      
      const sectorKeywords: Record<string, string[]> = {};
      
      data?.forEach(item => {
        const sector = (item.sectors as { sector_name: string } | null)?.sector_name;
        if (sector) {
          if (!sectorKeywords[sector]) {
            sectorKeywords[sector] = [];
          }
          sectorKeywords[sector].push(item.keyword);
        }
      });
      
      logDebug('Loaded sector keywords from database', { 
        sectors: Object.keys(sectorKeywords).length,
        totalKeywords: Object.values(sectorKeywords).flat().length
      });
      
      return sectorKeywords;
    } catch (error) {
      console.error('Failed to load sector keywords from database:', error);
      return {};
    }
  }

  /**
   * Enhanced sector matching using database keywords
   */
  async findMatchingSectorsEnhanced(keyword: string): Promise<string[]> {
    const sectorKeywords = await this.getSectorKeywords();
    const keywordLower = keyword.toLowerCase();
    const matchingSectors: string[] = [];
    
    Object.entries(sectorKeywords).forEach(([sectorName, keywords]) => {
      const hasMatch = keywords.some(k => {
        const keywordLowerCase = k.toLowerCase();
        return keywordLowerCase === keywordLower ||
               keywordLowerCase.includes(keywordLower) ||
               keywordLower.includes(keywordLowerCase);
      });
      
      if (hasMatch) {
        matchingSectors.push(sectorName);
      }
    });
    
    if (matchingSectors.length > 0) {
      logDebug('Found matching sectors via database keywords', { 
        keyword, 
        sectors: matchingSectors 
      });
    }
    
    return matchingSectors;
  }

  /**
   * Clear the cache to force fresh data load
   */
  clearCache(): void {
    this.companyMappingsCache = [];
    this.cacheTimestamp = 0;
    logDebug('Cache cleared');
  }
}

export default DatabaseDrivenCompanyLookupService;
