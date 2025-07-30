-- Check what columns actually exist in the prompt_enhancements table
SELECT column_name, data_type, is_nullable
FROM information_schema.columns 
WHERE table_name = 'prompt_enhancements' 
ORDER BY column_name;

-- Also check a sample row to see the actual data structure
SELECT * FROM prompt_enhancements LIMIT 1;
