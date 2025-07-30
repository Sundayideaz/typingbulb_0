import { v4 as uuidv4 } from 'uuid';
import { Keyword, KeywordCategory } from '../types';

// Define interfaces for our GICS data structure
// Used internally for parsing the CSV structure

interface CategoryHierarchy {
  [sectorName: string]: {
    id: string;
    industryGroups: {
      [groupName: string]: {
        id: string;
        industries: {
          [industryName: string]: {
            id: string;
            subIndustries: {
              [subIndustryName: string]: {
                id: string;
                subVerticals: {
                  [subVerticalName: string]: {
                    id: string;
                    companies: Array<{
                      name: string;
                      ticker: string;
                    }>;
                  };
                };
              };
            };
          };
        };
      };
    };
  };
}

/**
 * Parses a CSV string in GICS format and returns structured keyword categories and keywords
 * @param csvContent The content of the CSV file
 * @returns Object containing keyword categories and keywords arrays
 */
export const parseGICSData = (csvContent: string): { 
  categories: KeywordCategory[],
  keywords: Keyword[] 
} => {

  // Detect delimiter (tab or comma)
  const firstLine = csvContent.split('\n')[0];
  const delimiter = firstLine.includes('\t') ? '\t' : ',';
  console.log(`🔍 GICS PARSER: Detected delimiter: ${delimiter === '\t' ? 'tab' : 'comma'}`);
  console.log(`🔍 GICS PARSER: First line: "${firstLine}"`);
  console.log(`🔍 GICS PARSER: CSV content length: ${csvContent.length} characters`);
  console.log(`🔍 GICS PARSER: Total lines in CSV: ${csvContent.split('\n').length}`);
  
  const lines = csvContent.split('\n');
  const headers = lines[0].split(delimiter).map(h => h.trim());
  
  console.log('Headers detected:', headers);
  
  // Skip header row
  const dataRows = lines.slice(1);
  
  // Initialize our data structures
  const hierarchy: CategoryHierarchy = {};
  const categories: KeywordCategory[] = [];
  const keywords: Keyword[] = [];
  
  // Map to track category IDs
  const categoryMap = new Map<string, string>();
  
  // Process each row in the CSV
  let processedRows = 0;
  dataRows.forEach((row) => {
    if (!row.trim()) return; // Skip empty rows
    
    processedRows++;
    if (processedRows % 100 === 0 || processedRows <= 10) {
      console.log(`🔍 GICS PARSER: Processing row ${processedRows}/${dataRows.length}`);
    }
    
    const values = row.split(delimiter);
    const entry: Record<string, string> = {};
    
    // Map CSV values to our entry object
    headers.forEach((header, index) => {
      entry[header] = values[index]?.trim() || '';
    });
    
    // Debug log for first row
    if (dataRows.indexOf(row) === 0) {
      console.log('First row values:', values);
      console.log('First row entry:', entry);
    }
    
    // Process sector
    if (entry.Sector && !hierarchy[entry.Sector]) {
      const sectorId = uuidv4();
      hierarchy[entry.Sector] = {
        id: sectorId,
        industryGroups: {}
      };
      
      // Add sector as a top-level category
      categories.push({
        id: sectorId,
        name: entry.Sector,
        description: `GICS Sector: ${entry.Sector}`,
        parentId: null,
        color: getCategoryColor(0) // Level 0 color (top level)
      });
      
      categoryMap.set(entry.Sector, sectorId);
    }
    
    // Process industry group
    const sectorData = hierarchy[entry.Sector];
    if (!sectorData) {
      console.error(`Missing sector data for entry:`, entry);
      return; // Skip this row
    }
    
    if (entry.Industry_Group && !sectorData.industryGroups[entry.Industry_Group]) {
      const groupId = uuidv4();
      sectorData.industryGroups[entry.Industry_Group] = {
        id: groupId,
        industries: {}
      };
      
      // Add industry group as a child category of sector
      categories.push({
        id: groupId,
        name: entry.Industry_Group,
        description: `GICS Industry Group: ${entry.Industry_Group}`,
        parentId: sectorData.id,
        color: getCategoryColor(1) // Level 1 color
      });
      
      categoryMap.set(`${entry.Sector}:${entry.Industry_Group}`, groupId);
    }
    
    // Process industry
    const groupData = sectorData.industryGroups[entry.Industry_Group];
    if (!groupData) {
      console.error(`Missing industry group data for entry:`, entry);
      return; // Skip this row
    }
    
    if (entry.Industry && !groupData.industries[entry.Industry]) {
      const industryId = uuidv4();
      groupData.industries[entry.Industry] = {
        id: industryId,
        subIndustries: {}
      };
      
      // Add industry as a child category of industry group
      categories.push({
        id: industryId,
        name: entry.Industry,
        description: `GICS Industry: ${entry.Industry}`,
        parentId: groupData.id,
        color: getCategoryColor(2) // Level 2 color
      });
      
      categoryMap.set(`${entry.Sector}:${entry.Industry_Group}:${entry.Industry}`, industryId);
    }
    
    // Process sub-industry
    const industryData = groupData.industries[entry.Industry];
    if (!industryData) {
      console.error(`Missing industry data for entry:`, entry);
      return; // Skip this row
    }
    
    if (entry.Sub_Industry && !industryData.subIndustries[entry.Sub_Industry]) {
      const subIndustryId = uuidv4();
      industryData.subIndustries[entry.Sub_Industry] = {
        id: subIndustryId,
        subVerticals: {}
      };
      
      // Add sub-industry as a child category of industry
      categories.push({
        id: subIndustryId,
        name: entry.Sub_Industry,
        description: `GICS Sub-Industry: ${entry.Sub_Industry}`,
        parentId: industryData.id,
        color: getCategoryColor(3) // Level 3 color
      });
      
      categoryMap.set(`${entry.Sector}:${entry.Industry_Group}:${entry.Industry}:${entry.Sub_Industry}`, subIndustryId);
    }
    
    // Process sub-vertical
    const subIndustryData = industryData.subIndustries[entry.Sub_Industry];
    if (!subIndustryData) {
      console.error(`Missing sub-industry data for entry:`, entry);
      return; // Skip this row
    }
    
    if (entry.Sub_Vertical && !subIndustryData.subVerticals[entry.Sub_Vertical]) {
      const subVerticalId = uuidv4();
      subIndustryData.subVerticals[entry.Sub_Vertical] = {
        id: subVerticalId,
        companies: []
      };
      
      console.log(`🔍 GICS PARSER: Creating Sub_Vertical category: "${entry.Sub_Vertical}" (ID: ${subVerticalId})`);
      
      // Add sub-vertical as a child category of sub-industry
      categories.push({
        id: subVerticalId,
        name: entry.Sub_Vertical,
        description: `GICS Sub-Vertical: ${entry.Sub_Vertical}`,
        parentId: subIndustryData.id,
        color: getCategoryColor(4) // Level 4 color
      });
      
      categoryMap.set(`${entry.Sector}:${entry.Industry_Group}:${entry.Industry}:${entry.Sub_Industry}:${entry.Sub_Vertical}`, subVerticalId);
    }
    
    // Process companies and tickers
    const subVerticalData = subIndustryData.subVerticals[entry.Sub_Vertical];
    if (!subVerticalData) {
      console.error(`Missing sub-vertical data for entry:`, entry);
      return; // Skip this row
    }
    
    // Process each company and its ticker
    [
      { company: entry.Company_1, ticker: entry.Ticker_1 },
      { company: entry.Company_2, ticker: entry.Ticker_2 },
      { company: entry.Company_3, ticker: entry.Ticker_3 }
    ].forEach(({ company, ticker }) => {
      if (company && ticker) {
        // Add company to sub-vertical
        subVerticalData.companies.push({
          name: company,
          ticker: ticker
        });
        
        // Create keywords for company name and ticker
        const subVerticalId = categoryMap.get(`${entry.Sector}:${entry.Industry_Group}:${entry.Industry}:${entry.Sub_Industry}:${entry.Sub_Vertical}`);
        
        // Add company name as keyword
        keywords.push({
          id: uuidv4(),
          text: company,
          categoryId: subVerticalId || '',
          description: `${company} (${ticker}) - ${entry.Sub_Vertical}, ${entry.Sub_Industry}, ${entry.Industry}, ${entry.Sector}`,
          usageCount: 0
        });
        
        // Add ticker as keyword
        keywords.push({
          id: uuidv4(),
          text: ticker,
          categoryId: subVerticalId || '',
          description: `${company} (${ticker}) - ${entry.Sub_Vertical}, ${entry.Sub_Industry}, ${entry.Industry}, ${entry.Sector}`,
          usageCount: 0
        });
      }
    });
  });
  
  console.log(`🔍 GICS PARSER: Processed ${categories.length} categories and ${keywords.length} keywords`);
  console.log(`🔍 GICS PARSER: Category breakdown:`);
  
  // Count categories by level
  const levelCounts = { sectors: 0, industryGroups: 0, industries: 0, subIndustries: 0, subVerticals: 0 };
  categories.forEach(cat => {
    if (cat.parentId === null) levelCounts.sectors++;
    else if (cat.description?.includes('Industry Group')) levelCounts.industryGroups++;
    else if (cat.description?.includes('GICS Industry:')) levelCounts.industries++;
    else if (cat.description?.includes('Sub-Industry')) levelCounts.subIndustries++;
    else if (cat.description?.includes('Sub-Vertical')) levelCounts.subVerticals++;
  });
  
  console.log(`🔍 GICS PARSER: Sectors: ${levelCounts.sectors}, Industry Groups: ${levelCounts.industryGroups}, Industries: ${levelCounts.industries}, Sub-Industries: ${levelCounts.subIndustries}, Sub-Verticals: ${levelCounts.subVerticals}`);
  
  return { categories, keywords };
};

/**
 * Reads a CSV file and parses it into keyword categories and keywords
 * @param filePath Path to the CSV file
 * @returns Promise resolving to object containing keyword categories and keywords arrays
 */
/**
 * Generate a color based on the hierarchy level
 * @param level The hierarchy level (0 = sector, 1 = industry group, etc.)
 * @returns A hex color string
 */
const getCategoryColor = (level: number): string => {
  // Color palette for different hierarchy levels
  const colors = [
    '#3498db', // Sector (blue)
    '#9b59b6', // Industry Group (purple)
    '#2ecc71', // Industry (green)
    '#e67e22', // Sub-Industry (orange)
    '#e74c3c'  // Sub-Vertical (red)
  ];
  
  return colors[level % colors.length];
};

export const importGICSFile = async (filePath: string): Promise<{ 
  categories: KeywordCategory[],
  keywords: Keyword[] 
}> => {
  try {
    // In a browser environment, we'd use fetch
    // For Node.js, we'd use fs.readFile
    // Since we're in a browser environment, we'll use fetch
    const response = await fetch(filePath);
    const csvContent = await response.text();
    return parseGICSData(csvContent);
  } catch (error) {
    console.error('Error importing GICS file:', error);
    return { categories: [], keywords: [] };
  }
};
