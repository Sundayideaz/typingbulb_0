-- Force refresh of PostgREST schema cache
-- This is needed after creating new tables or columns

-- Method 1: Send SIGUSR1 signal to PostgREST (this is what Supabase does internally)
NOTIFY pgrst, 'reload schema';

-- Method 2: Alternative approach - touch the tables to force cache invalidation
SELECT 'Schema cache refresh initiated' as status;

-- Verify the tables exist
SELECT 
    table_name, 
    column_name, 
    data_type 
FROM information_schema.columns 
WHERE table_name IN ('prompt_enhancements', 'prompt_enhancement_categories')
ORDER BY table_name, ordinal_position;
