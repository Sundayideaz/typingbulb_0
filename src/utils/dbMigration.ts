import { supabase } from './supabase';

/**
 * Migration utility to add the settings column to the projects table
 * This addresses the issue where layer configurations couldn't be saved
 * due to the missing settings column in the database schema.
 */
export const addSettingsColumnToProjectsTable = async (): Promise<{
  success: boolean;
  message: string;
}> => {
  try {
    console.log('🔄 Starting database migration: Adding settings column to projects table');
    
    // Step 1: Add the settings column if it doesn't exist
    const { error: alterError } = await supabase.rpc('execute_sql', {
      sql: 'ALTER TABLE projects ADD COLUMN IF NOT EXISTS settings TEXT;'
    });
    
    if (alterError) {
      console.error('❌ Error adding settings column:', alterError);
      return { 
        success: false, 
        message: `Failed to add settings column: ${alterError.message}` 
      };
    }
    
    // Step 2: Update existing rows to have an empty settings object if null
    const { error: updateError } = await supabase.rpc('execute_sql', {
      sql: "UPDATE projects SET settings = '{}' WHERE settings IS NULL;"
    });
    
    if (updateError) {
      console.error('❌ Error updating null settings:', updateError);
      return { 
        success: false, 
        message: `Failed to update null settings: ${updateError.message}` 
      };
    }
    
    // Step 3: Add a comment to the column (optional but helpful)
    const { error: commentError } = await supabase.rpc('execute_sql', {
      sql: "COMMENT ON COLUMN projects.settings IS 'JSON string containing project settings including layers, keywords, and other configuration';"
    });
    
    if (commentError) {
      console.warn('⚠️ Warning: Could not add comment to settings column:', commentError);
      // Not returning error here as this is optional
    }
    
    console.log('✅ Successfully added settings column to projects table');
    return { 
      success: true, 
      message: 'Successfully added settings column to projects table' 
    };
  } catch (error) {
    console.error('❌ Unexpected error during migration:', error);
    return { 
      success: false, 
      message: `Unexpected error: ${error instanceof Error ? error.message : String(error)}` 
    };
  }
};

/**
 * Verify if the settings column exists in the projects table
 */
export const verifySettingsColumn = async (): Promise<{
  exists: boolean;
  message: string;
}> => {
  try {
    // Query the information schema to check if the column exists
    const { data, error } = await supabase
      .from('information_schema.columns')
      .select('column_name')
      .eq('table_name', 'projects')
      .eq('column_name', 'settings');
    
    if (error) {
      console.error('❌ Error verifying settings column:', error);
      return { 
        exists: false, 
        message: `Failed to verify settings column: ${error.message}` 
      };
    }
    
    const exists = data && data.length > 0;
    
    if (exists) {
      console.log('✅ Settings column exists in projects table');
      return { 
        exists: true, 
        message: 'Settings column exists in projects table' 
      };
    } else {
      console.warn('⚠️ Settings column does not exist in projects table');
      return { 
        exists: false, 
        message: 'Settings column does not exist in projects table' 
      };
    }
  } catch (error) {
    console.error('❌ Unexpected error during verification:', error);
    return { 
      exists: false, 
      message: `Unexpected error: ${error instanceof Error ? error.message : String(error)}` 
    };
  }
};
