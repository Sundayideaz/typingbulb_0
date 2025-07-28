import { supabase } from '../utils/supabase';
import { logDebug } from '../utils/logger';

interface CompanyMapping {
  ticker: string;
  companyName: string;
  sectorName: string;
  description?: string;
}

interface SectorCompanies {
  sectorName: string;
  companies: CompanyMapping[];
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
   * Clear the cache to force fresh data load
   */
  clearCache(): void {
    this.companyMappingsCache = [];
    this.cacheTimestamp = 0;
    logDebug('Company mappings cache cleared');
  }
}

export default DatabaseDrivenCompanyLookupService;
