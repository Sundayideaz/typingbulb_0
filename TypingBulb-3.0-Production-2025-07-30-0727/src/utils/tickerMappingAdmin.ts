import UniversalCompanyLookupService from '../services/universalCompanyLookup';

/**
 * Admin utility functions for managing ticker mappings
 */
export class TickerMappingAdmin {
  private static service = UniversalCompanyLookupService.getInstance();

  /**
   * Add a new ticker mapping
   */
  static async addMapping(ticker: string, companyName: string): Promise<boolean> {
    return await this.service.addTickerMapping(ticker, companyName);
  }

  /**
   * List all ticker mappings
   */
  static async listAllMappings(): Promise<void> {
    const mappings = await this.service.getAllTickerMappings();
    console.log('\n📋 All Ticker Mappings:');
    console.log('========================');
    mappings.forEach(m => {
      console.log(`${m.ticker.padEnd(8)} → ${m.companyName}`);
    });
    console.log(`\nTotal: ${mappings.length} mappings\n`);
  }

  /**
   * Test a specific input to see what it resolves to
   */
  static async testInput(input: string, projectId?: string): Promise<void> {
    console.log(`\n🧪 Testing input: "${input}"`);
    console.log('='.repeat(30));
    
    // Use a default project ID if none provided
    const testProjectId = projectId || 'test-project-id';
    
    const company = await this.service.findCompany(input, testProjectId);
    if (company) {
      console.log(`✅ Found company: ${company.ticker} (${company.companyName}) in ${company.sectorName}`);
    } else {
      console.log(`❌ No company found for: ${input}`);
      
      // Check if it's a sector
      const sector = await this.service.getCompaniesBySector(input, testProjectId);
      if (sector) {
        console.log(`🏭 Found sector: ${sector.sectorName} with ${sector.companies.length} companies`);
        sector.companies.forEach(c => console.log(`  - ${c.ticker} (${c.companyName})`));
      } else {
        console.log(`❌ No sector found for: ${input}`);
      }
    }
    console.log('');
  }

  /**
   * Bulk add common ticker mappings
   */
  static async addCommonMappings(): Promise<void> {
    const commonMappings = [
      ['MSFT', 'microsoft'],
      ['AAPL', 'apple'],
      ['GOOGL', 'google'],
      ['GOOG', 'google'],
      ['AMZN', 'amazon'],
      ['META', 'meta'],
      ['FB', 'meta'],
      ['NVDA', 'nvidia'],
      ['TSLA', 'tesla'],
      ['PFE', 'pfizer'],
      ['JNJ', 'johnson & johnson'],
      ['MRK', 'merck'],
      ['ABBV', 'abbvie'],
      ['NVS', 'novartis'],
      ['ROCHE', 'roche']
    ];

    console.log('\n📥 Adding common ticker mappings...');
    let added = 0;
    
    for (const [ticker, company] of commonMappings) {
      const success = await this.service.addTickerMapping(ticker, company);
      if (success) {
        added++;
        console.log(`  ✅ ${ticker} → ${company}`);
      } else {
        console.log(`  ⚠️ ${ticker} → ${company} (already exists or error)`);
      }
    }
    
    console.log(`\n🎉 Added ${added} new mappings out of ${commonMappings.length} total\n`);
  }
}

// Make it available globally for console use
declare global {
  interface Window {
    TickerMappingAdmin: typeof TickerMappingAdmin;
  }
}

if (typeof window !== 'undefined') {
  window.TickerMappingAdmin = TickerMappingAdmin;
}
