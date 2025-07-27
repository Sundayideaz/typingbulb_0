import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'fs';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseAnonKey);

async function applyMigration() {
  console.log('🚀 Applying prompt enhancements migration...');
  
  try {
    // Read the migration file
    const migrationSQL = readFileSync('./supabase/migrations/20250718_create_prompt_enhancements.sql', 'utf8');
    
    console.log('📋 Migration SQL loaded, applying to database...');
    
    // Apply the migration
    const { data, error } = await supabase.rpc('exec_sql', { sql: migrationSQL });
    
    if (error) {
      console.error('❌ Error applying migration:', error);
      
      // Try alternative approach - execute each statement separately
      console.log('🔄 Trying alternative approach...');
      
      const statements = migrationSQL
        .split(';')
        .map(stmt => stmt.trim())
        .filter(stmt => stmt.length > 0 && !stmt.startsWith('--'));
      
      for (const statement of statements) {
        console.log('📝 Executing:', statement.substring(0, 50) + '...');
        
        const { error: stmtError } = await supabase.rpc('exec_sql', { sql: statement });
        
        if (stmtError) {
          console.error('❌ Error in statement:', stmtError);
          console.log('Statement was:', statement);
        } else {
          console.log('✅ Statement executed successfully');
        }
      }
    } else {
      console.log('✅ Migration applied successfully!');
    }
    
    // Test if tables were created
    console.log('\n🔍 Verifying table creation...');
    
    const { data: testData, error: testError } = await supabase
      .from('prompt_enhancements')
      .select('id')
      .limit(1);
      
    if (testError) {
      if (testError.message?.includes('does not exist')) {
        console.log('❌ Tables still don\'t exist. Migration may have failed.');
        console.log('💡 You may need to run this migration directly in Supabase SQL editor.');
      } else {
        console.log('✅ Tables exist! Migration successful.');
      }
    } else {
      console.log('✅ prompt_enhancements table is accessible!');
    }
    
  } catch (err) {
    console.error('❌ Migration failed:', err);
    console.log('\n💡 Manual steps:');
    console.log('1. Go to your Supabase dashboard');
    console.log('2. Open SQL Editor');
    console.log('3. Copy and paste the contents of:');
    console.log('   supabase/migrations/20250718_create_prompt_enhancements.sql');
    console.log('4. Execute the SQL');
  }
}

applyMigration();
