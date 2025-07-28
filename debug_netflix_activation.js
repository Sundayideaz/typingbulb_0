const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://your-project.supabase.co';
const supabaseKey = 'your-anon-key';
const supabase = createClient(supabaseUrl, supabaseKey);

async function debugNetflixActivation() {
  console.log('🎬 DEBUGGING NETFLIX ACTIVATION');
  console.log('================================\n');

  const projectId = 'ec5fd17b-2944-4e5d-be96-e042eea1a387'; // Netflix/Apple project

  try {
    // 1. Check if Netflix exists in database
    console.log('1. CHECKING DATABASE FOR NETFLIX:');
    
    // Check company_sectors
    const { data: netflixCompanySectors, error: companyError } = await supabase
      .from('company_sectors')
      .select('*')
      .ilike('company_name', '%netflix%');
    
    console.log('Netflix in company_sectors:', netflixCompanySectors);
    if (companyError) console.error('Company sectors error:', companyError);

    // Check ticker_mappings
    const { data: netflixTickerMappings, error: tickerError } = await supabase
      .from('ticker_mappings')
      .select('*')
      .or('ticker.ilike.%nflx%,company_name.ilike.%netflix%');
    
    console.log('Netflix ticker mappings:', netflixTickerMappings);
    if (tickerError) console.error('Ticker mappings error:', tickerError);

    // 2. Check project keywords
    console.log('\n2. CHECKING PROJECT KEYWORDS:');
    const { data: keywords, error: keywordError } = await supabase
      .from('keywords')
      .select('*')
      .eq('project_id', projectId)
      .or('text.ilike.%netflix%,text.ilike.%nflx%');
    
    console.log('Netflix keywords in project:', keywords);
    if (keywordError) console.error('Keywords error:', keywordError);

    // 3. Check project nodes
    console.log('\n3. CHECKING PROJECT NODES:');
    const { data: nodes, error: nodesError } = await supabase
      .from('nodes')
      .select('*')
      .eq('project_id', projectId);
    
    console.log('All nodes in project:', nodes);
    if (nodesError) console.error('Nodes error:', nodesError);

    // 4. Test activation function
    console.log('\n4. TESTING ACTIVATION FUNCTION:');
    const { data: activationResult, error: activationError } = await supabase
      .rpc('activate_nodes_by_keyword', {
        p_project_id: projectId,
        p_keyword: 'netflix'
      });
    
    console.log('Activation result for "netflix":', activationResult);
    if (activationError) console.error('Activation error:', activationError);

    // 5. Test with NFLX
    const { data: nflxResult, error: nflxError } = await supabase
      .rpc('activate_nodes_by_keyword', {
        p_project_id: projectId,
        p_keyword: 'NFLX'
      });
    
    console.log('Activation result for "NFLX":', nflxResult);
    if (nflxError) console.error('NFLX activation error:', nflxError);

    // 6. Check node_keywords associations
    console.log('\n6. CHECKING NODE_KEYWORDS ASSOCIATIONS:');
    const { data: nodeKeywords, error: nkError } = await supabase
      .from('node_keywords')
      .select(`
        *,
        nodes!inner(name, project_id),
        keywords!inner(text, project_id)
      `)
      .eq('nodes.project_id', projectId)
      .or('keywords.text.ilike.%netflix%,keywords.text.ilike.%nflx%');
    
    console.log('Netflix node-keyword associations:', nodeKeywords);
    if (nkError) console.error('Node-keywords error:', nkError);

    // 7. Simulate the database-driven lookup
    console.log('\n7. SIMULATING DATABASE-DRIVEN LOOKUP:');
    
    // Get all company-sector mappings
    const { data: allCompanySectors, error: allCompanyError } = await supabase
      .from('company_sectors')
      .select('company_name, sector_name');
    
    if (!allCompanyError && allCompanySectors) {
      // Get all ticker mappings
      const { data: allTickerMappings, error: allTickerError } = await supabase
        .from('ticker_mappings')
        .select('ticker, company_name');
      
      const tickerMap = new Map();
      if (!allTickerError && allTickerMappings) {
        allTickerMappings.forEach(mapping => {
          tickerMap.set(mapping.company_name.toLowerCase(), mapping.ticker.toUpperCase());
        });
      }

      // Create mappings like the new service would
      const mappings = allCompanySectors.map(cs => {
        const companyNameLower = cs.company_name.toLowerCase();
        const ticker = tickerMap.get(companyNameLower) || 
                      cs.company_name.replace(/[^a-zA-Z]/g, '').substring(0, 4).toUpperCase();

        return {
          ticker: ticker,
          companyName: cs.company_name,
          sectorName: cs.sector_name,
          description: `${cs.company_name} (${ticker}) - ${cs.sector_name}`
        };
      });

      // Test finding Netflix
      const netflixSearchTerms = ['netflix', 'Netflix', 'NETFLIX', 'nflx', 'NFLX'];
      
      for (const searchTerm of netflixSearchTerms) {
        const searchLower = searchTerm.toLowerCase();
        
        // Try exact match first
        let match = mappings.find(m => 
          m.ticker.toLowerCase() === searchLower ||
          m.companyName.toLowerCase() === searchLower
        );

        // If no exact match, try partial match
        if (!match) {
          match = mappings.find(m => 
            m.companyName.toLowerCase().includes(searchLower) ||
            m.ticker.toLowerCase().includes(searchLower)
          );
        }

        if (match) {
          console.log(`✅ FOUND "${searchTerm}":`, {
            ticker: match.ticker,
            company: match.companyName,
            sector: match.sectorName
          });
        } else {
          console.log(`❌ NOT FOUND: "${searchTerm}"`);
        }
      }
    }

  } catch (error) {
    console.error('Debug failed:', error);
  }
}

// Run the debug
debugNetflixActivation();
