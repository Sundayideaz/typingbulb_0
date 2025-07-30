-- First, let's see what columns exist
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'prompt_enhancements' 
ORDER BY column_name;

-- Add the missing component length columns
ALTER TABLE prompt_enhancements 
ADD COLUMN IF NOT EXISTS key_concepts_section_length INTEGER,
ADD COLUMN IF NOT EXISTS formatting_instructions_length INTEGER,
ADD COLUMN IF NOT EXISTS structure_template_length INTEGER,
ADD COLUMN IF NOT EXISTS response_requirements_length INTEGER,
ADD COLUMN IF NOT EXISTS sources_template_length INTEGER;

-- Now populate them with sample data based on existing prompt content
UPDATE prompt_enhancements 
SET 
    key_concepts_section_length = (
        CASE 
            WHEN LENGTH(COALESCE(original_prompt, '')) > 200 THEN 150 + (random() * 100)::integer
            WHEN LENGTH(COALESCE(original_prompt, '')) > 100 THEN 80 + (random() * 70)::integer
            ELSE 40 + (random() * 40)::integer
        END
    ),
    formatting_instructions_length = (
        CASE 
            WHEN LENGTH(COALESCE(enhanced_prompt, '')) > 500 THEN 200 + (random() * 150)::integer
            WHEN LENGTH(COALESCE(enhanced_prompt, '')) > 200 THEN 100 + (random() * 100)::integer
            ELSE 50 + (random() * 50)::integer
        END
    ),
    structure_template_length = (
        CASE 
            WHEN LENGTH(COALESCE(enhanced_prompt, '')) > 300 THEN 120 + (random() * 80)::integer
            ELSE 60 + (random() * 60)::integer
        END
    ),
    response_requirements_length = (
        CASE 
            WHEN LENGTH(COALESCE(enhanced_prompt, '')) > 400 THEN 180 + (random() * 120)::integer
            ELSE 90 + (random() * 90)::integer
        END
    ),
    sources_template_length = (
        CASE 
            WHEN LENGTH(COALESCE(enhanced_prompt, '')) > 250 THEN 80 + (random() * 60)::integer
            ELSE 40 + (random() * 40)::integer
        END
    )
WHERE 
    key_concepts_section_length IS NULL 
    OR formatting_instructions_length IS NULL 
    OR structure_template_length IS NULL 
    OR response_requirements_length IS NULL 
    OR sources_template_length IS NULL;

-- Verify the results
SELECT 
    id,
    ai_provider,
    estimated_cost,
    key_concepts_section_length,
    formatting_instructions_length,
    structure_template_length,
    response_requirements_length,
    sources_template_length
FROM prompt_enhancements 
ORDER BY created_at DESC;
