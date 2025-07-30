import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function checkNodes() {
  console.log('🔍 Checking nodes for sector classification...');
  
  // Get all nodes
  const { data: nodes, error: nodesError } = await supabase
    .from('nodes')
    .select('*')
    .order('name');
    
  if (nodesError) {
    console.error('❌ Error fetching nodes:', nodesError);
    return;
  }
  
  console.log(`📊 Found ${nodes?.length || 0} nodes total`);
  
  // Look for Sectors node
  const sectorsNode = nodes?.find(node => 
    node.name.toLowerCase().includes('sector')
  );
  
  if (sectorsNode) {
    console.log('\n🎯 Found Sectors node:');
    console.log(`  - Name: ${sectorsNode.name}`);
    console.log(`  - Description: ${sectorsNode.description || 'N/A'}`);
    console.log(`  - Keywords: ${JSON.stringify(sectorsNode.keywords || [])}`);
    console.log(`  - Layer: ${sectorsNode.layer}`);
  }
  
  // Look for nodes with "General Electric" or "GE" in keywords
  const geNodes = nodes?.filter(node => {
    const keywords = node.keywords || [];
    const name = node.name.toLowerCase();
    return keywords.some(k => k.toLowerCase().includes('general electric') || k.toLowerCase().includes('ge')) ||
           name.includes('general electric') || name.includes('ge');
  });
  
  if (geNodes && geNodes.length > 0) {
    console.log('\n⚡ Nodes related to General Electric:');
    geNodes.forEach(node => {
      console.log(`  - Name: ${node.name}`);
      console.log(`  - Keywords: ${JSON.stringify(node.keywords || [])}`);
      console.log(`  - Description: ${node.description || 'N/A'}`);
      console.log('  ---');
    });
  }
  
  // Look for nodes with "Financials" in keywords
  const financialNodes = nodes?.filter(node => {
    const keywords = node.keywords || [];
    const name = node.name.toLowerCase();
    return keywords.some(k => k.toLowerCase().includes('financial')) ||
           name.includes('financial');
  });
  
  if (financialNodes && financialNodes.length > 0) {
    console.log('\n💰 Nodes with "Financials" keywords:');
    financialNodes.forEach(node => {
      console.log(`  - Name: ${node.name}`);
      console.log(`  - Keywords: ${JSON.stringify(node.keywords || [])}`);
      console.log('  ---');
    });
  }
  
  // Check for any nodes that might have sector-related keywords
  const sectorKeywords = ['industrials', 'technology', 'healthcare', 'financials', 'energy', 'utilities'];
  const sectorNodes = nodes?.filter(node => {
    const keywords = (node.keywords || []).map(k => k.toLowerCase());
    return sectorKeywords.some(sector => keywords.includes(sector));
  });
  
  if (sectorNodes && sectorNodes.length > 0) {
    console.log('\n🏭 Nodes with sector keywords:');
    sectorNodes.forEach(node => {
      console.log(`  - Name: ${node.name}`);
      console.log(`  - Keywords: ${JSON.stringify(node.keywords || [])}`);
    });
  }
}

checkNodes().catch(console.error);
