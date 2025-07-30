import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function testSaveEnhancement() {
  console.log('🧪 Testing prompt enhancement saving...');
  
  try {
    // Test data
    const testEnhancement = {
      id: 'test-' + Date.now(),
      name: 'Test AI Prompt - ' + new Date().toLocaleString(),
      content: 'This is a test prompt for financial analysis with enhanced formatting instructions.',
      user_id: 'test-user-123', // Using a test user ID
      project_id: 'test-project-456', // Using a test project ID
      node_ids: ['node-1', 'node-2', 'node-3'],
      tags: ['financial-metrics', 'test', 'bulb-mode'],
      is_active: true
    };
    
    console.log('📝 Attempting to save test enhancement...');
    console.log('Data:', {
      id: testEnhancement.id,
      name: testEnhancement.name,
      user_id: testEnhancement.user_id,
      project_id: testEnhancement.project_id,
      node_count: testEnhancement.node_ids.length
    });
    
    // Try to insert the test enhancement
    const { data, error } = await supabase
      .from('prompt_enhancements')
      .insert(testEnhancement)
      .select();
      
    if (error) {
      console.error('❌ Error saving test enhancement:', error);
      
      // Check if it's an auth issue
      if (error.message?.includes('RLS') || error.message?.includes('policy')) {
        console.log('🔐 This might be a Row Level Security (RLS) issue');
        console.log('💡 The user needs to be authenticated for RLS policies to work');
        console.log('💡 In the app, make sure the user is logged in before saving prompts');
      }
      
      return false;
    }
    
    console.log('✅ Test enhancement saved successfully!');
    console.log('Saved data:', data);
    
    // Now try to retrieve it
    console.log('\n🔍 Attempting to retrieve test enhancement...');
    const { data: retrieved, error: retrieveError } = await supabase
      .from('prompt_enhancements')
      .select('*')
      .eq('id', testEnhancement.id);
      
    if (retrieveError) {
      console.error('❌ Error retrieving test enhancement:', retrieveError);
      return false;
    }
    
    if (retrieved && retrieved.length > 0) {
      console.log('✅ Test enhancement retrieved successfully!');
      console.log('Retrieved:', retrieved[0]);
      
      // Clean up - delete the test record
      console.log('\n🧹 Cleaning up test data...');
      const { error: deleteError } = await supabase
        .from('prompt_enhancements')
        .delete()
        .eq('id', testEnhancement.id);
        
      if (deleteError) {
        console.warn('⚠️ Could not clean up test data:', deleteError);
      } else {
        console.log('✅ Test data cleaned up successfully');
      }
      
      return true;
    } else {
      console.log('❌ Test enhancement not found after saving');
      return false;
    }
    
  } catch (err) {
    console.error('❌ Test failed:', err);
    return false;
  }
}

async function checkRLSPolicies() {
  console.log('\n🔐 Checking RLS policies...');
  
  try {
    // Try to query without authentication to see RLS in action
    const { data, error } = await supabase
      .from('prompt_enhancements')
      .select('count')
      .limit(1);
      
    if (error) {
      if (error.message?.includes('RLS') || error.message?.includes('policy')) {
        console.log('✅ RLS is working - queries require authentication');
      } else {
        console.log('❌ Unexpected error:', error);
      }
    } else {
      console.log('⚠️ RLS might not be working - query succeeded without auth');
      console.log('Data:', data);
    }
  } catch (err) {
    console.log('❌ Error checking RLS:', err);
  }
}

async function main() {
  console.log('🎯 Starting prompt enhancement tests...\n');
  
  const saveSuccess = await testSaveEnhancement();
  await checkRLSPolicies();
  
  console.log('\n📊 Test Results:');
  console.log('- Save/Retrieve Test:', saveSuccess ? '✅ PASSED' : '❌ FAILED');
  
  if (saveSuccess) {
    console.log('\n🎉 Prompt enhancement saving is working!');
    console.log('💡 Make sure users are authenticated in the app for RLS to work properly');
  } else {
    console.log('\n❌ Prompt enhancement saving has issues');
    console.log('💡 Check the error messages above for troubleshooting');
  }
}

main();
