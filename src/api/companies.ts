import { supabase } from '../utils/supabase';

export interface AddCompanyRequest {
  ticker: string;
  company_name: string;
  sector_name: string;
  aliases?: string[];
}

export interface Company {
  id: string;
  ticker: string;
  company_name: string;
  sector_id: string;
  description?: string;
  created_at: string;
  updated_at: string;
}

export interface CompanyWithSector extends Company {
  sectors?: {
    sector_name: string;
  }[] | null;
}

// Add a new company to the database
export async function addCompany(data: AddCompanyRequest): Promise<{ success: boolean; company?: Company; error?: string }> {
  try {
    // First, get the sector ID
    const { data: sector, error: sectorError } = await supabase
      .from('sectors')
      .select('id, sector_name')
      .eq('sector_name', data.sector_name)
      .single();

    if (sectorError || !sector) {
      return { success: false, error: `Sector "${data.sector_name}" not found` };
    }

    // Add the company
    const { data: company, error: companyError } = await supabase
      .from('companies')
      .insert({
        ticker: data.ticker.toUpperCase(),
        company_name: data.company_name,
        sector_id: sector.id,
        description: `${data.company_name} (${data.ticker.toUpperCase()}) - ${data.sector_name} sector`
      })
      .select()
      .single();

    if (companyError) {
      if (companyError.code === '23505') {
        return { success: false, error: `Company with ticker "${data.ticker}" already exists` };
      }
      return { success: false, error: companyError.message };
    }

    // Add default aliases
    const defaultAliases = [
      { alias: data.company_name.toLowerCase(), alias_type: 'lowercase' },
      { alias: data.ticker.toLowerCase(), alias_type: 'ticker' }
    ];

    // Add custom aliases if provided
    if (data.aliases && data.aliases.length > 0) {
      defaultAliases.push(...data.aliases.map(alias => ({
        alias: alias.toLowerCase().trim(),
        alias_type: 'custom'
      })));
    }

    // Add abbreviated name (remove common suffixes)
    const cleanName = data.company_name.toLowerCase()
      .replace(/\s+(inc\.?|corp\.?|corporation|company|co\.?|ltd\.?|llc|group|holdings?)$/i, '')
      .trim();

    if (cleanName !== data.company_name.toLowerCase() && cleanName.length > 2) {
      defaultAliases.push({ alias: cleanName, alias_type: 'abbreviated' });
    }

    // Insert aliases
    const aliasPromises = defaultAliases.map(aliasData =>
      supabase
        .from('company_aliases')
        .insert({
          company_id: company.id,
          alias: aliasData.alias,
          alias_type: aliasData.alias_type
        })
    );

    await Promise.all(aliasPromises);

    return { success: true, company };

  } catch (error) {
    console.error('Error adding company:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
}

// Get all companies with sector information
export async function getCompanies(limit = 100): Promise<{ success: boolean; companies?: CompanyWithSector[]; error?: string }> {
  try {
    const { data: companies, error } = await supabase
      .from('companies')
      .select(`
        id,
        ticker,
        company_name,
        sector_id,
        description,
        created_at,
        updated_at,
        sectors (
          sector_name
        )
      `)
      .order('company_name')
      .limit(limit);

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true, companies: companies || [] };

  } catch (error) {
    console.error('Error fetching companies:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
}

// Get all sectors
export async function getSectors(): Promise<{ success: boolean; sectors?: Array<{ id: string; sector_name: string }>; error?: string }> {
  try {
    const { data: sectors, error } = await supabase
      .from('sectors')
      .select('id, sector_name')
      .order('sector_name');

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true, sectors: sectors || [] };

  } catch (error) {
    console.error('Error fetching sectors:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
}

// Search companies
export async function searchCompanies(searchTerm: string): Promise<{ success: boolean; companies?: CompanyWithSector[]; error?: string }> {
  try {
    const { data: companies, error } = await supabase
      .from('companies')
      .select(`
        id,
        ticker,
        company_name,
        sector_id,
        description,
        created_at,
        updated_at,
        sectors (
          sector_name
        )
      `)
      .or(`company_name.ilike.%${searchTerm}%,ticker.ilike.%${searchTerm}%`)
      .order('company_name')
      .limit(50);

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true, companies: companies || [] };

  } catch (error) {
    console.error('Error searching companies:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
}

// Delete a company (and its aliases)
export async function deleteCompany(companyId: string): Promise<{ success: boolean; error?: string }> {
  try {
    // Delete aliases first (foreign key constraint)
    const { error: aliasError } = await supabase
      .from('company_aliases')
      .delete()
      .eq('company_id', companyId);

    if (aliasError) {
      return { success: false, error: aliasError.message };
    }

    // Delete company
    const { error: companyError } = await supabase
      .from('companies')
      .delete()
      .eq('id', companyId);

    if (companyError) {
      return { success: false, error: companyError.message };
    }

    return { success: true };

  } catch (error) {
    console.error('Error deleting company:', error);
    return { success: false, error: 'An unexpected error occurred' };
  }
}
