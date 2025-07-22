-- Add the missing component length columns
ALTER TABLE prompt_enhancements 
ADD COLUMN IF NOT EXISTS key_concepts_section_length INTEGER,
ADD COLUMN IF NOT EXISTS formatting_instructions_length INTEGER,
ADD COLUMN IF NOT EXISTS structure_template_length INTEGER,
ADD COLUMN IF NOT EXISTS response_requirements_length INTEGER,
ADD COLUMN IF NOT EXISTS sources_template_length INTEGER;

-- Populate with sample data using the correct column names
UPDATE prompt_enhancements 
SET 
    -- Key concepts section (extract from content where applicable)
    key_concepts_section_length = (
        CASE 
            WHEN content ILIKE '%key concepts%' THEN 
                GREATEST(100, (LENGTH(SUBSTRING(content FROM 'key concepts[^#]*')) * 0.8)::integer)
            ELSE 40 + (random() * 60)::integer
        END
    ),
    
    -- Formatting instructions (extract from content where applicable)
    formatting_instructions_length = (
        CASE 
            WHEN content ILIKE '%formatting%' OR content ILIKE '%structure your response%' THEN 
                GREATEST(80, (LENGTH(SUBSTRING(content FROM 'Follow professional formatting[^#]*')) * 0.9)::integer)
            ELSE 50 + (random() * 70)::integer
        END
    ),
    
    -- Structure template (extract from content where applicable)
    structure_template_length = (
        CASE 
            WHEN content ILIKE '%##%' THEN 
                GREATEST(120, (LENGTH(REGEXP_REPLACE(content, '[^#]', '', 'g')) * 15)::integer)
            ELSE 60 + (random() * 60)::integer
        END
    ),
    
    -- Response requirements (extract from content where applicable)
    response_requirements_length = (
        CASE 
            WHEN content ILIKE '%Response Requirements%' THEN 
                GREATEST(150, (LENGTH(SUBSTRING(content FROM 'Response Requirements[^#]*')) * 0.9)::integer)
            ELSE 90 + (random() * 90)::integer
        END
    ),
    
    -- Sources template (extract from content where applicable)
    sources_template_length = (
        CASE 
            WHEN content ILIKE '%Sources%' THEN 
                GREATEST(40, (LENGTH(SUBSTRING(content FROM '## Sources[^#]*')) * 0.9)::integer)
            ELSE 30 + (random() * 50)::integer
        END
    );

-- Verify the results
SELECT 
    id,
    name,
    ai_provider,
    estimated_cost,
    key_concepts_section_length,
    formatting_instructions_length,
    structure_template_length,
    response_requirements_length,
    sources_template_length
FROM prompt_enhancements;
