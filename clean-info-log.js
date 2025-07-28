/**
 * Clean Info Log for Technology Activation Debugging
 * Captures all debug information into structured logs for analysis
 */

let capturedLogs = {
  timestamp: null,
  environment: {},
  project: {},
  networkState: {},
  database: {},
  activationTest: {},
  issues: [],
  summary: {}
};

async function generateCleanInfoLog() {
  console.log('📋 CLEAN INFO LOG - Technology Activation Debug');
  console.log('================================================');
  
  const timestamp = new Date().toISOString();
  capturedLogs.timestamp = timestamp;
  console.log(`Timestamp: ${timestamp}`);
  
  // Basic Environment
  console.log('\n🌐 ENVIRONMENT:');
  capturedLogs.environment = {
    url: window.location.href,
    userAgent: navigator.userAgent,
    viewport: { width: window.innerWidth, height: window.innerHeight },
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    language: navigator.language
  };
  console.log(`URL: ${capturedLogs.environment.url}`);
  console.log(`User Agent: ${capturedLogs.environment.userAgent.split(' ')[0]}`);
  console.log(`Viewport: ${capturedLogs.environment.viewport.width}x${capturedLogs.environment.viewport.height}`);
  
  // Project Info
  console.log('\n📈 PROJECT INFO:');
  
  // Get current project ID from localStorage
  const userId = 'aa3bd6ab-0401-4b16-975e-882894bec92a';
  const currentProjectId = localStorage.getItem(`typing-bulb-current-project-${userId}`);
  console.log('Current project ID from localStorage:', currentProjectId);
  
  let currentProject = null;
  
  // If we have a project ID, try to get project data from Supabase
  if (currentProjectId) {
    try {
      const { supabase } = await import('./src/utils/supabase.ts');
      const { data: projectData, error } = await supabase
        .from('projects')
        .select('*')
        .eq('id', currentProjectId)
        .eq('user_id', userId)
        .single();
      
      if (projectData && !error) {
        // Parse the project data
        const parsedData = typeof projectData.data === 'string' 
          ? JSON.parse(projectData.data) 
          : projectData.data;
        
        const parsedSettings = typeof projectData.settings === 'string'
          ? JSON.parse(projectData.settings)
          : projectData.settings;
        
        currentProject = {
          id: projectData.id,
          name: projectData.name,
          data: parsedData,
          settings: parsedSettings,
          created_at: projectData.created_at
        };
        
        console.log('✅ Found project from database:', currentProject.name);
      } else {
        console.log('❌ Error fetching project:', error?.message);
      }
    } catch (dbError) {
      console.log('❌ Database access failed:', dbError.message);
    }
  }
  
  if (currentProject) {
    const keywords = currentProject.settings?.keywords || [];
    const techKeywords = keywords.filter(k => 
      k.text.toLowerCase().includes('tech') || 
      k.text.toLowerCase() === 'technology'
    );
    const categories = currentProject.settings?.keywordCategories || [];
    
    capturedLogs.project = {
      id: currentProject.id,
      name: currentProject.name,
      created_at: currentProject.created_at,
      totalKeywords: keywords.length,
      technologyKeywords: techKeywords,
      keywordCategories: categories,
      allKeywords: keywords
    };
    
    console.log(`Project ID: ${currentProject.id}`);
    console.log(`Project Name: ${currentProject.name}`);
    console.log(`Total Keywords: ${keywords.length}`);
    console.log(`Technology Keywords: ${techKeywords.length}`);
    
    if (techKeywords.length > 0) {
      console.log('Technology Keywords Found:');
      techKeywords.forEach(k => console.log(`  - ${k.text} (${k.categoryId})`));
    }
    
    console.log(`Keyword Categories: ${categories.length}`);
    
  } else {
    capturedLogs.project = { error: 'No current project found' };
    console.log('❌ No current project');
  }
  
  // Network State
  console.log('\n🕸️ NETWORK STATE:');
  
  // Get network state from project data
  let networkState = null;
  
  if (currentProject?.data) {
    networkState = { 
      nodes: currentProject.data.nodes || [], 
      edges: currentProject.data.connections || [] 
    };
    console.log('✅ Found network state from project data');
    console.log(`Nodes: ${networkState.nodes.length}, Connections: ${networkState.edges.length}`);
  } else {
    console.log('❌ No project data available for network state');
  }
  
  if (networkState?.nodes) {
    const targetNodes = ['Subject', 'Sectors', 'Company'];
    const nodeData = {};
    
    targetNodes.forEach(nodeName => {
      const node = networkState.nodes.find(n => n.name === nodeName);
      if (node) {
        const hasTech = node.keywords?.includes('technology');
        const techKeywords = node.keywords?.filter(k => k.toLowerCase().includes('tech')) || [];
        
        nodeData[nodeName] = {
          exists: true,
          hasTechnologyKeyword: hasTech,
          techKeywords: techKeywords,
          totalKeywords: node.keywords?.length || 0,
          allKeywords: node.keywords || [],
          selectedCategories: node.selectedCategories || [],
          keywordCategories: node.keywordCategories || {},
          activated: node.activated || false
        };
        
        console.log(`${nodeName}:`);
        console.log(`  - Exists: ✅`);
        console.log(`  - Has 'technology': ${hasTech ? '✅' : '❌'}`);
        console.log(`  - Tech keywords: ${techKeywords.length} (${techKeywords.join(', ')})`);
        console.log(`  - Total keywords: ${node.keywords?.length || 0}`);
        console.log(`  - Selected categories: ${node.selectedCategories?.length || 0}`);
      } else {
        nodeData[nodeName] = { exists: false };
        console.log(`${nodeName}: ❌ Not found`);
      }
    });
    
    capturedLogs.networkState = {
      totalNodes: networkState.nodes.length,
      targetNodes: nodeData,
      allNodes: networkState.nodes.map(n => ({
        name: n.name,
        type: n.type,
        activated: n.activated,
        keywordsCount: n.keywords?.length || 0,
        hasTechKeywords: n.keywords?.some(k => k.toLowerCase().includes('tech')) || false
      }))
    };
    
    console.log(`Total Nodes: ${networkState.nodes.length}`);
    
  } else {
    capturedLogs.networkState = { error: 'No network state found' };
    console.log('❌ No network state');
  }
  
  // Database Check
  console.log('\n🗄️ DATABASE CHECK:');
  try {
    const { supabase } = await import('./src/utils/supabase.ts');
    
    // Technology companies
    const { data: techCompanies, error } = await supabase
      .from('company_sectors')
      .select('company_name, sector_name')
      .ilike('sector_name', '%technology%')
      .limit(10);
    
    // All sectors check
    const { data: allSectors } = await supabase
      .from('company_sectors')
      .select('sector_name')
      .limit(50);
    
    const uniqueSectors = [...new Set(allSectors?.map(s => s.sector_name) || [])];
    const techSectors = uniqueSectors.filter(s => 
      s.toLowerCase().includes('tech') || 
      s.toLowerCase().includes('software') ||
      s.toLowerCase().includes('information')
    );
    
    // Capture database data
    capturedLogs.database = {
      technologyCompanies: {
        count: techCompanies?.length || 0,
        error: error?.message || null,
        companies: techCompanies || []
      },
      allSectors: {
        total: uniqueSectors.length,
        techRelated: techSectors.length,
        techSectors: techSectors,
        allSectors: uniqueSectors
      }
    };
    
    if (error) {
      console.log(`❌ Database error: ${error.message}`);
    } else {
      console.log(`Technology companies in DB: ${techCompanies?.length || 0}`);
      if (techCompanies?.length > 0) {
        console.log('Sample companies:');
        techCompanies.slice(0, 5).forEach(c => 
          console.log(`  - ${c.company_name} (${c.sector_name})`)
        );
      }
    }
    
    console.log(`Total unique sectors: ${uniqueSectors.length}`);
    
    if (techSectors.length > 0) {
      console.log('Tech-related sectors:');
      techSectors.forEach(s => console.log(`  - ${s}`));
    }
    
  } catch (dbError) {
    capturedLogs.database = { error: dbError.message };
    console.log(`❌ Database access failed: ${dbError.message}`);
  }
  
  // Activation Test
  console.log('\n🧪 ACTIVATION TEST:');
  try {
    const UniversalCompanyLookupService = (await import('./src/services/universalCompanyLookup.ts')).default;
    const lookupService = UniversalCompanyLookupService.getInstance();
    
    // Test company lookup
    console.log('Testing company lookup for "technology"...');
    const companyResult = await lookupService.findCompany('technology', currentProject?.id);
    console.log(`Company lookup: ${companyResult ? '✅ Found' : '❌ Not found'}`);
    
    // Test sector lookup
    console.log('Testing sector lookup for "technology"...');
    const sectorResult = await lookupService.getCompaniesBySector('technology', currentProject?.id);
    console.log(`Sector lookup: ${sectorResult?.companies?.length || 0} companies found`);
    
    // Capture activation test results
    capturedLogs.activationTest = {
      companyLookup: {
        success: !!companyResult,
        result: companyResult
      },
      sectorLookup: {
        success: !!(sectorResult?.companies?.length),
        companiesFound: sectorResult?.companies?.length || 0,
        result: sectorResult
      }
    };
    
  } catch (testError) {
    capturedLogs.activationTest = { error: testError.message };
    console.log(`❌ Activation test failed: ${testError.message}`);
  }
  
  // Summary
  console.log('\n📊 SUMMARY:');
  const issues = [];
  
  if (!currentProject) issues.push('No current project');
  if (!networkState?.nodes) issues.push('No network state');
  
  const subjectNode = networkState?.nodes?.find(n => n.name === 'Subject');
  if (subjectNode && !subjectNode.keywords?.includes('technology')) {
    issues.push('Subject node missing technology keyword');
  }
  
  const sectorsNode = networkState?.nodes?.find(n => n.name === 'Sectors');
  if (sectorsNode && !sectorsNode.keywords?.includes('technology')) {
    issues.push('Sectors node missing technology keyword');
  }
  
  const companyNode = networkState?.nodes?.find(n => n.name === 'Company');
  if (companyNode && !companyNode.keywords?.includes('technology')) {
    issues.push('Company node missing technology keyword');
  }
  
  // Capture issues and summary
  capturedLogs.issues = issues;
  capturedLogs.summary = {
    totalIssues: issues.length,
    hasProject: !!currentProject,
    hasNetworkState: !!(networkState?.nodes),
    nodeStatus: {
      subject: subjectNode ? { exists: true, hasTechKeyword: subjectNode.keywords?.includes('technology') } : { exists: false },
      sectors: sectorsNode ? { exists: true, hasTechKeyword: sectorsNode.keywords?.includes('technology') } : { exists: false },
      company: companyNode ? { exists: true, hasTechKeyword: companyNode.keywords?.includes('technology') } : { exists: false }
    }
  };
  
  if (issues.length > 0) {
    console.log('❌ Issues found:');
    issues.forEach((issue, i) => console.log(`${i + 1}. ${issue}`));
  } else {
    console.log('✅ No obvious issues detected');
  }
  
  console.log('\n💡 NEXT STEPS:');
  console.log('1. Run fixTechnologyActivationDB() to fix database issues');
  console.log('2. Check if technology companies exist in company_sectors table');
  console.log('3. Verify node keyword assignments are saved to project');
  console.log('4. Use saveCapturedLogs() to save all captured data');
  
  console.log('\n================================================');
  console.log('Clean info log complete - Data captured in capturedLogs object');
  console.log('Run saveCapturedLogs() to download the captured data');
}

// Save function to download captured logs
function saveCapturedLogs() {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `technology-activation-debug-${timestamp}.json`;
  
  const dataStr = JSON.stringify(capturedLogs, null, 2);
  const dataBlob = new Blob([dataStr], { type: 'application/json' });
  
  const link = document.createElement('a');
  link.href = URL.createObjectURL(dataBlob);
  link.download = filename;
  link.click();
  
  console.log(`💾 Saved debug data to ${filename}`);
  console.log('File contains all captured logs for analysis');
}

// Function to display captured logs in console
function displayCapturedLogs() {
  console.log('📋 CAPTURED LOGS:');
  console.log('================');
  console.log(JSON.stringify(capturedLogs, null, 2));
}

// Export for execution
window.generateCleanInfoLog = generateCleanInfoLog;
window.saveCapturedLogs = saveCapturedLogs;
window.displayCapturedLogs = displayCapturedLogs;
window.capturedLogs = capturedLogs;

console.log('📋 Clean Info Log loaded');
console.log('🎯 Run generateCleanInfoLog() to capture debug information');
console.log('💾 Run saveCapturedLogs() to download captured data');
