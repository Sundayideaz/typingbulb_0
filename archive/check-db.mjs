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

async function checkDatabase() {
  console.log('🔍 Checking Supabase connection...');
  
  try {
    // Test basic connection
    const { data: authData } = await supabase.auth.getUser();
    console.log('✅ Supabase connection works');
    
    // Check if prompt_enhancements table exists
    console.log('\n🔍 Checking prompt_enhancements table...');
    const { data, error } = await supabase
      .from('prompt_enhancements')
      .select('id')
      .limit(1);
      
    if (error) {
      if (error.message?.includes('does not exist') || error.code === '42P01') {
        console.log('❌ prompt_enhancements table does NOT exist');
        console.log('📋 Need to run migration: supabase/migrations/20250718_create_prompt_enhancements.sql');
        return false;
      } else {
        console.error('❌ Error checking table:', error);
        return false;
      }
    }
    
    console.log('✅ prompt_enhancements table exists');
    
    // Check for any records
    const { data: records, error: recordsError } = await supabase
      .from('prompt_enhancements')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10);
      
    if (recordsError) {
      console.error('❌ Error fetching records:', recordsError);
      return false;
    }
    
    if (!records || records.length === 0) {
      console.log('ℹ️ Table exists but no prompt enhancements found');
      console.log('💡 This means the saving mechanism might not be working');
    } else {
      console.log(`✅ Found ${records.length} prompt enhancements:`);
      records.forEach((record, i) => {
        console.log(`  ${i + 1}. ${record.name} (${record.created_at})`);
      });
    }
    
    return true;
    
  } catch (err) {
    console.error('❌ Database check failed:', err);
    return false;
  }
}

checkDatabase().then(success => {
  if (success) {
    console.log('\n🎯 Database check completed');
  } else {
    console.log('\n❌ Database check failed');
  }
  process.exit(success ? 0 : 1);
});
