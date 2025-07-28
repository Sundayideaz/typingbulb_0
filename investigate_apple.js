const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = 'https://your-project.supabase.co';
const supabaseKey = 'your-anon-key';
const supabase = createClient(supabaseUrl, supabaseKey);

async function investigateApple() {
  console.log('🔍 INVESTIGATING APPLE ACTIVATION ISSUE');
  console.log('=====================================\n');

  try {
    // 1. Check if Apple exists in company_sectors table
    console.log('1. CHECKING COMPANY_SECTORS TABLE:');
    const { data: companySectors, error: companyError } = await supabase
      .from('company_sectors')
      .select('*')
      .ilike('company_name', '%apple%');
    
    console.log('Apple in company_sectors:', companySectors);
    if (companyError) console.error('Company sectors error:', companyError);

    // 2. Check if Apple/AAPL exists in keywords table for the project
    console.log('\n2. CHECKING KEYWORDS TABLE:');
    const projectId = 'ec5fd17b-2944-4e5d-be96-e042eea1a387'; // Netflix/Apple project
    const { data: keywords, error: keywordError } = await supabase
      .from('keywords')
      .select('*')
      .eq('project_id', projectId)
      .or('text.ilike.%apple%,text.ilike.%aapl%');
    
    console.log('Apple/AAPL keywords:', keywords);
    if (keywordError) console.error('Keywords error:', keywordError);

    // 3. Check nodes in the project
    console.log('\n3. CHECKING NODES TABLE:');
    const { data: nodes, error: nodesError } = await supabase
      .from('nodes')
      .select('*')
      .eq('project_id', projectId);
    
    console.log('All nodes in project:', nodes);
    if (nodesError) console.error('Nodes error:', nodesError);

    // 4. Check node_keywords associations
    console.log('\n4. CHECKING NODE_KEYWORDS ASSOCIATIONS:');
    const { data: nodeKeywords, error: nkError } = await supabase
      .from('node_keywords')
      .select(`
        *,
        nodes!inner(name, project_id),
        keywords!inner(text, project_id)
      `)
      .eq('nodes.project_id', projectId)
      .or('keywords.text.ilike.%apple%,keywords.text.ilike.%aapl%');
    
    console.log('Apple/AAPL node-keyword associations:', nodeKeywords);
    if (nkError) console.error('Node-keywords error:', nkError);

    // 5. Test the activate_nodes_by_keyword function directly
    console.log('\n5. TESTING activate_nodes_by_keyword FUNCTION:');
    const { data: activationResult, error: activationError } = await supabase
      .rpc('activate_nodes_by_keyword', {
        p_project_id: projectId,
        p_keyword: 'apple'
      });
    
    console.log('Activation result for "apple":', activationResult);
    if (activationError) console.error('Activation error:', activationError);

    // 6. Test with AAPL
    const { data: aaplResult, error: aaplError } = await supabase
      .rpc('activate_nodes_by_keyword', {
        p_project_id: projectId,
        p_keyword: 'AAPL'
      });
    
    console.log('Activation result for "AAPL":', aaplResult);
    if (aaplError) console.error('AAPL activation error:', aaplError);

    // 7. Check what ticker mappings exist
    console.log('\n7. CHECKING TICKER MAPPINGS:');
    const { data: tickerMappings, error: tickerError } = await supabase
      .from('ticker_mappings')
      .select('*')
      .or('ticker.ilike.%aapl%,company_name.ilike.%apple%');
    
    console.log('Apple ticker mappings:', tickerMappings);
    if (tickerError) console.error('Ticker mappings error:', tickerError);

  } catch (error) {
    console.error('Investigation failed:', error);
  }
}

// Run the investigation
investigateApple();
