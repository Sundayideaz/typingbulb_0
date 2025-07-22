-- Add missing columns to existing prompt_enhancements table
-- This aligns the existing table with what our code expects

-- Add the missing columns that our code needs
ALTER TABLE prompt_enhancements 
ADD COLUMN IF NOT EXISTS content TEXT,
ADD COLUMN IF NOT EXISTS name TEXT,
ADD COLUMN IF NOT EXISTS node_ids TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS tags TEXT[] DEFAULT '{}';

-- Update existing rows to populate the new columns from existing data
UPDATE prompt_enhancements 
SET 
    content = COALESCE(enhanced_prompt, original_question, 'Legacy prompt'),
    name = COALESCE('AI Prompt - ' || created_at::date, 'Legacy Enhancement')
WHERE content IS NULL OR name IS NULL;

-- Make the new columns NOT NULL after populating them
ALTER TABLE prompt_enhancements 
ALTER COLUMN content SET NOT NULL,
ALTER COLUMN name SET NOT NULL;

-- Verify the changes
SELECT 
    table_name, 
    column_name, 
    data_type,
    is_nullable
FROM information_schema.columns 
WHERE table_name = 'prompt_enhancements' 
  AND column_name IN ('content', 'name', 'node_ids', 'tags')
ORDER BY column_name;
