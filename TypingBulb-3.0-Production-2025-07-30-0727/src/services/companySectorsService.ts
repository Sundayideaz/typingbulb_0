import { supabase } from '../utils/supabase';

export interface CompanySector {
  id: string;
  company_name: string;
  sector_name: string;
  sector_category_id: string;
  description?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface CompanySectorMapping {
  [companyName: string]: {
    categoryName: string;
    categoryId: string;
    description?: string;
  };
}

class CompanySectorsService {
  private static instance: CompanySectorsService;
  private cache: CompanySectorMapping | null = null;
  private cacheTimestamp: number = 0;
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  static getInstance(): CompanySectorsService {
    if (!CompanySectorsService.instance) {
      CompanySectorsService.instance = new CompanySectorsService();
    }
    return CompanySectorsService.instance;
  }

  /**
   * Get all company-sector mappings from database with caching
   */
  async getCompanySectorMappings(): Promise<CompanySectorMapping> {
    // Check if cache is valid
    const now = Date.now();
    if (this.cache && (now - this.cacheTimestamp) < this.CACHE_DURATION) {
      console.log('📋 Using cached company-sector mappings');
      return this.cache;
    }

    try {
      console.log('🔄 Fetching company-sector mappings from database...');
      
      const { data, error } = await supabase
        .from('company_sectors')
        .select('*')
        .eq('is_active', true)
        .order('company_name');

      if (error) {
        console.error('❌ Error fetching company sectors:', error);
        return this.cache || {}; // Return cached data or empty object
      }

      // Transform database results into mapping object
      const mapping: CompanySectorMapping = {};
      
      if (data) {
        data.forEach((item: CompanySector) => {
          mapping[item.company_name.toLowerCase()] = {
            categoryName: item.sector_name,
            categoryId: item.sector_category_id,
            description: item.description
          };
        });
      }

      // Update cache
      this.cache = mapping;
      this.cacheTimestamp = now;

      console.log(`✅ Loaded ${Object.keys(mapping).length} company-sector mappings from database`);
      return mapping;

    } catch (error) {
      console.error('❌ Exception fetching company sectors:', error);
      return this.cache || {}; // Return cached data or empty object
    }
  }

  /**
   * Get sector information for a specific company
   */
  async getCompanySector(companyName: string): Promise<{ categoryName: string; categoryId: string; description?: string } | null> {
    const mappings = await this.getCompanySectorMappings();
    return mappings[companyName.toLowerCase()] || null;
  }

  /**
   * Get all companies in a specific sector
   */
  async getCompaniesBySector(sectorName: string): Promise<CompanySector[]> {
    const mappings = await this.getCompanySectorMappings();
    const companies: CompanySector[] = [];

    Object.entries(mappings).forEach(([companyName, mapping]) => {
      if (mapping.categoryName.toLowerCase() === sectorName.toLowerCase()) {
        companies.push({
          id: '',
          company_name: companyName,
          sector_name: mapping.categoryName,
          sector_category_id: mapping.categoryId,
          description: mapping.description,
          is_active: true,
          created_at: '',
          updated_at: ''
        });
      }
    });

    return companies.sort((a, b) => a.company_name.localeCompare(b.company_name));
  }

  /**
   * Add a new company-sector mapping
   */
  async addCompanySector(
    companyName: string, 
    sectorName: string, 
    sectorCategoryId: string, 
    description?: string
  ): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('company_sectors')
        .insert({
          company_name: companyName.toLowerCase(),
          sector_name: sectorName,
          sector_category_id: sectorCategoryId,
          description: description
        });

      if (error) {
        console.error('❌ Error adding company sector:', error);
        return false;
      }

      // Invalidate cache
      this.cache = null;
      console.log(`✅ Added company-sector mapping: ${companyName} → ${sectorName}`);
      return true;

    } catch (error) {
      console.error('❌ Exception adding company sector:', error);
      return false;
    }
  }

  /**
   * Update an existing company-sector mapping
   */
  async updateCompanySector(
    companyName: string, 
    sectorName: string, 
    sectorCategoryId: string, 
    description?: string
  ): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('company_sectors')
        .update({
          sector_name: sectorName,
          sector_category_id: sectorCategoryId,
          description: description,
          updated_at: new Date().toISOString()
        })
        .eq('company_name', companyName.toLowerCase());

      if (error) {
        console.error('❌ Error updating company sector:', error);
        return false;
      }

      // Invalidate cache
      this.cache = null;
      console.log(`✅ Updated company-sector mapping: ${companyName} → ${sectorName}`);
      return true;

    } catch (error) {
      console.error('❌ Exception updating company sector:', error);
      return false;
    }
  }

  /**
   * Delete a company-sector mapping
   */
  async deleteCompanySector(companyName: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('company_sectors')
        .delete()
        .eq('company_name', companyName.toLowerCase());

      if (error) {
        console.error('❌ Error deleting company sector:', error);
        return false;
      }

      // Invalidate cache
      this.cache = null;
      console.log(`✅ Deleted company-sector mapping: ${companyName}`);
      return true;

    } catch (error) {
      console.error('❌ Exception deleting company sector:', error);
      return false;
    }
  }

  /**
   * Clear cache (useful for testing or manual refresh)
   */
  clearCache(): void {
    this.cache = null;
    this.cacheTimestamp = 0;
    console.log('🗑️ Company-sector mappings cache cleared');
  }

  /**
   * Get all unique sectors
   */
  async getAllSectors(): Promise<string[]> {
    const mappings = await this.getCompanySectorMappings();
    const sectors = new Set<string>();
    
    Object.values(mappings).forEach(mapping => {
      sectors.add(mapping.categoryName);
    });

    return Array.from(sectors).sort();
  }


}

// Export singleton instance
export const companySectorsService = CompanySectorsService.getInstance();
