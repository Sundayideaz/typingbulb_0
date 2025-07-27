import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase environment variables');
  console.log('Please ensure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set in your .env file');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function queryPromptEnhancements() {
  console.log('🔍 QUERYING PROMPT ENHANCEMENTS TABLE...\n');

  try {
    // 1. Check if table exists and get basic info
    console.log('📊 TABLE STRUCTURE:');
    const { data: tableInfo, error: tableError } = await supabase
      .from('prompt_enhancements')
      .select('*')
      .limit(0);
    
    if (tableError) {
      console.error('❌ Error accessing table:', tableError.message);
      return;
    }
    
    console.log('✅ Table exists and is accessible\n');

    // 2. Get total count
    console.log('📈 RECORD COUNT:');
    const { count, error: countError } = await supabase
      .from('prompt_enhancements')
      .select('*', { count: 'exact', head: true });
    
    if (countError) {
      console.error('❌ Error getting count:', countError.message);
    } else {
      console.log(`Total records: ${count}\n`);
    }

    // 3. Get all records with details
    console.log('📋 ALL PROMPT ENHANCEMENTS:');
    const { data: enhancements, error: queryError } = await supabase
      .from('prompt_enhancements')
      .select(`
        id,
        user_id,
        project_id,
        original_prompt,
        enhanced_prompt,
        tags,
        metadata,
        created_at,
        updated_at
      `)
      .order('created_at', { ascending: false });

    if (queryError) {
      console.error('❌ Error querying enhancements:', queryError.message);
      return;
    }

    if (!enhancements || enhancements.length === 0) {
      console.log('📭 No prompt enhancements found in the database');
      return;
    }

    // Display each enhancement
    enhancements.forEach((enhancement, index) => {
      console.log(`\n🔸 ENHANCEMENT #${index + 1}:`);
      console.log(`   ID: ${enhancement.id}`);
      console.log(`   User ID: ${enhancement.user_id}`);
      console.log(`   Project ID: ${enhancement.project_id}`);
      console.log(`   Created: ${new Date(enhancement.created_at).toLocaleString()}`);
      console.log(`   Updated: ${new Date(enhancement.updated_at).toLocaleString()}`);
      
      console.log(`\n   📝 ORIGINAL PROMPT (${enhancement.original_prompt?.length || 0} chars):`);
      console.log(`   "${enhancement.original_prompt?.substring(0, 200)}${enhancement.original_prompt?.length > 200 ? '...' : ''}"`);
      
      console.log(`\n   ✨ ENHANCED PROMPT (${enhancement.enhanced_prompt?.length || 0} chars):`);
      console.log(`   "${enhancement.enhanced_prompt?.substring(0, 200)}${enhancement.enhanced_prompt?.length > 200 ? '...' : ''}"`);
      
      console.log(`\n   🏷️ TAGS: ${JSON.stringify(enhancement.tags)}`);
      console.log(`   📊 METADATA: ${JSON.stringify(enhancement.metadata)}`);
      console.log('   ' + '─'.repeat(80));
    });

    // 4. Get statistics
    console.log('\n📊 STATISTICS:');
    console.log(`Total Enhancements: ${enhancements.length}`);
    
    const uniqueUsers = new Set(enhancements.map(e => e.user_id)).size;
    console.log(`Unique Users: ${uniqueUsers}`);
    
    const uniqueProjects = new Set(enhancements.map(e => e.project_id)).size;
    console.log(`Unique Projects: ${uniqueProjects}`);
    
    const avgOriginalLength = enhancements.reduce((sum, e) => sum + (e.original_prompt?.length || 0), 0) / enhancements.length;
    const avgEnhancedLength = enhancements.reduce((sum, e) => sum + (e.enhanced_prompt?.length || 0), 0) / enhancements.length;
    
    console.log(`Average Original Prompt Length: ${Math.round(avgOriginalLength)} characters`);
    console.log(`Average Enhanced Prompt Length: ${Math.round(avgEnhancedLength)} characters`);
    console.log(`Average Enhancement Increase: ${Math.round(avgEnhancedLength - avgOriginalLength)} characters`);

  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

// Run the query
queryPromptEnhancements();
