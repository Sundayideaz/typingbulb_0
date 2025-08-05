// Script to manually create the podcasts table in Supabase
// Run this with: node create_podcasts_table.js

import { createClient } from '@supabase/supabase-js';
import fs from 'fs';
import path from 'path';

// Load environment variables
import dotenv from 'dotenv';
dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY; // You'll need this for admin operations

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env file');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function createPodcastsTable() {
  try {
    console.log('🚀 Creating podcasts table...');
    
    // Read the SQL migration file
    const sqlPath = path.join(process.cwd(), 'supabase', 'migrations', '20250803_create_podcasts_table.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    
    // Execute the SQL
    const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });
    
    if (error) {
      console.error('❌ Error creating table:', error);
      return;
    }
    
    console.log('✅ Podcasts table created successfully!');
    
    // Now run the functions migration
    console.log('🚀 Creating podcast functions...');
    const functionsPath = path.join(process.cwd(), 'supabase', 'migrations', '20250803_podcast_functions.sql');
    const functionsSql = fs.readFileSync(functionsPath, 'utf8');
    
    const { data: funcData, error: funcError } = await supabase.rpc('exec_sql', { sql_query: functionsSql });
    
    if (funcError) {
      console.error('❌ Error creating functions:', funcError);
      return;
    }
    
    console.log('✅ Podcast functions created successfully!');
    console.log('🎉 Database setup complete!');
    
  } catch (err) {
    console.error('❌ Unexpected error:', err);
  }
}

createPodcastsTable();
