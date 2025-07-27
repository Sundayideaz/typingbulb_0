-- ================================================================================
-- ANALYTICS MIGRATION - Add missing columns to existing prompt_enhancements table
-- This will enable analytics without breaking existing data
-- ================================================================================

-- Add analytics columns to existing prompt_enhancements table
ALTER TABLE prompt_enhancements 
ADD COLUMN IF NOT EXISTS ai_provider VARCHAR(50),
ADD COLUMN IF NOT EXISTS ai_model VARCHAR(100),
ADD COLUMN IF NOT EXISTS input_tokens INTEGER,
ADD COLUMN IF NOT EXISTS output_tokens INTEGER,
ADD COLUMN IF NOT EXISTS total_tokens INTEGER,
ADD COLUMN IF NOT EXISTS estimated_cost DECIMAL(10,6),
ADD COLUMN IF NOT EXISTS api_response_time INTEGER,
ADD COLUMN IF NOT EXISTS web_search_used BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS key_concepts_section_length INTEGER,
ADD COLUMN IF NOT EXISTS formatting_instructions_length INTEGER,
ADD COLUMN IF NOT EXISTS structure_template_length INTEGER,
ADD COLUMN IF NOT EXISTS response_requirements_length INTEGER,
ADD COLUMN IF NOT EXISTS sources_template_length INTEGER;

-- Create a view for analytics that works with existing data
CREATE OR REPLACE VIEW enhancement_analytics AS
SELECT 
    id,
    user_id,
    project_id,
    node_id,
    original_prompt,
    enhanced_prompt,
    ai_provider,
    ai_model,
    input_tokens,
    output_tokens,
    total_tokens,
    estimated_cost,
    api_response_time,
    web_search_used,
    key_concepts_section_length,
    formatting_instructions_length,
    structure_template_length,
    response_requirements_length,
    sources_template_length,
    created_at,
    updated_at,
    -- Calculate lengths if not already stored
    COALESCE(key_concepts_section_length, 0) as key_concepts_length,
    COALESCE(formatting_instructions_length, 0) as formatting_length,
    COALESCE(structure_template_length, 0) as structure_length,
    COALESCE(response_requirements_length, 0) as requirements_length,
    COALESCE(sources_template_length, 0) as sources_length
FROM prompt_enhancements
WHERE user_id = auth.uid();

-- Add some sample data for testing (optional)
UPDATE prompt_enhancements 
SET 
    ai_provider = 'OpenAI',
    ai_model = 'gpt-4.1',
    input_tokens = 150,
    output_tokens = 300,
    total_tokens = 450,
    estimated_cost = 0.0135,
    api_response_time = 2500,
    web_search_used = TRUE,
    key_concepts_section_length = 200,
    formatting_instructions_length = 150,
    structure_template_length = 180,
    response_requirements_length = 120,
    sources_template_length = 80
WHERE ai_provider IS NULL
LIMIT 5;

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_prompt_enhancements_analytics_user_created 
ON prompt_enhancements(user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_prompt_enhancements_analytics_provider 
ON prompt_enhancements(ai_provider) WHERE ai_provider IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_prompt_enhancements_analytics_cost 
ON prompt_enhancements(estimated_cost) WHERE estimated_cost IS NOT NULL;
