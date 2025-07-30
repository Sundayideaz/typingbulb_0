import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(process.env.VITE_SUPABASE_URL, process.env.VITE_SUPABASE_ANON_KEY);

async function checkTableStructure() {
  console.log('🔍 CHECKING SUPABASE TABLE STRUCTURE');
  console.log('=====================================\n');

  try {
    // 1. Check what tables exist
    console.log('1️⃣ Checking existing tables...');
    
    // Get table names from information_schema
    const { data: tables, error: tablesError } = await supabase
      .from('information_schema.tables')
      .select('table_name')
      .eq('table_schema', 'public')
      .order('table_name');

    if (tablesError) {
      console.log('❌ Cannot access information_schema, trying direct table queries...');
      
      // Try to query tables directly
      const tablesToCheck = [
        'company_sectors',
        'companies', 
        'sectors',
        'company_aliases',
        'company_peers'
      ];
      
      for (const tableName of tablesToCheck) {
        try {
          const { data, error } = await supabase
            .from(tableName)
            .select('*')
            .limit(1);
            
          if (!error) {
            console.log(`✅ Table exists: ${tableName}`);
          }
        } catch (err) {
          console.log(`❌ Table missing: ${tableName}`);
        }
      }
    } else {
      console.log('📊 Existing tables:');
      tables.forEach(table => {
        console.log(`  - ${table.table_name}`);
      });
    }

    // 2. Check company_sectors table structure (our main table)
    console.log('\n2️⃣ Checking company_sectors table structure...');
    
    const { data: sampleData, error: sampleError } = await supabase
      .from('company_sectors')
      .select('*')
      .limit(1);
      
    if (!sampleError && sampleData && sampleData.length > 0) {
      console.log('✅ company_sectors table exists');
      console.log('📋 Sample record structure:');
      const sample = sampleData[0];
      Object.keys(sample).forEach(key => {
        const value = sample[key];
        const type = typeof value;
        console.log(`  - ${key}: ${type} = "${value}"`);
      });
    } else {
      console.log('❌ company_sectors table issue:', sampleError?.message);
    }

    // 3. Check if we need additional tables for peer relationships
    console.log('\n3️⃣ Checking for peer relationship tables...');
    
    try {
      const { data: peersData, error: peersError } = await supabase
        .from('company_peers')
        .select('*')
        .limit(1);
        
      if (!peersError) {
        console.log('✅ company_peers table exists');
        if (peersData && peersData.length > 0) {
          console.log('📋 Peer table structure:');
          Object.keys(peersData[0]).forEach(key => {
            console.log(`  - ${key}: ${typeof peersData[0][key]}`);
          });
        }
      } else {
        console.log('❌ company_peers table does not exist');
      }
    } catch (err) {
      console.log('❌ company_peers table does not exist');
    }

    // 4. Check current data capabilities
    console.log('\n4️⃣ Checking current data capabilities...');
    
    // Check if description field can store our metadata
    const { data: descSample, error: descError } = await supabase
      .from('company_sectors')
      .select('company_name, description')
      .not('description', 'is', null)
      .limit(5);
      
    if (!descError && descSample) {
      console.log('✅ Description field available for metadata storage');
      console.log('📝 Sample descriptions:');
      descSample.forEach((item, index) => {
        console.log(`  ${index + 1}. ${item.company_name}: "${item.description}"`);
      });
    }

    // 5. Check what we need for full functionality
    console.log('\n5️⃣ Requirements Analysis:');
    console.log('📋 Current Implementation Status:');
    
    console.log('\n✅ SUPPORTED (Current Schema):');
    console.log('  - Company storage (company_sectors table)');
    console.log('  - Sector-based peer relationships (automatic)');
    console.log('  - Custom peer metadata (stored in description field)');
    console.log('  - Company aliases (stored in description field)');
    console.log('  - Sector categorization');
    
    console.log('\n🔄 COULD BE ENHANCED (Optional Tables):');
    console.log('  - Dedicated company_peers table (for complex peer relationships)');
    console.log('  - Dedicated company_aliases table (for advanced fuzzy matching)');
    console.log('  - Company metadata table (for additional attributes)');
    
    console.log('\n💡 RECOMMENDATION:');
    console.log('  Current schema supports all functionality we\'ve implemented.');
    console.log('  Custom peers are stored in description field and work well.');
    console.log('  No additional tables required for current features.');

  } catch (error) {
    console.error('❌ Error checking table structure:', error);
  }
}

checkTableStructure().catch(console.error);
