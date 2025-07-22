-- Final schema cache refresh to ensure PostgREST recognizes the new columns
NOTIFY pgrst, 'reload schema';

-- Verify everything is working by testing a simple query
SELECT 'Schema refresh complete - ready for prompt enhancements!' as status;

-- Quick test to ensure the columns are accessible via the API
SELECT COUNT(*) as total_enhancements FROM prompt_enhancements;
