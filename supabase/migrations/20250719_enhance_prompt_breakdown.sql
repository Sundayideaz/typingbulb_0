-- ================================================================================
-- ENHANCED PROMPT BREAKDOWN SCHEMA
-- Add detailed breakdown of enhanced prompt components
-- ================================================================================

-- Add new columns to prompt_enhancements_v2 for component breakdown
ALTER TABLE prompt_enhancements_v2 ADD COLUMN IF NOT EXISTS 
    key_concepts_section TEXT;

ALTER TABLE prompt_enhancements_v2 ADD COLUMN IF NOT EXISTS 
    formatting_instructions TEXT;

ALTER TABLE prompt_enhancements_v2 ADD COLUMN IF NOT EXISTS 
    structure_template TEXT;

ALTER TABLE prompt_enhancements_v2 ADD COLUMN IF NOT EXISTS 
    response_requirements TEXT;

ALTER TABLE prompt_enhancements_v2 ADD COLUMN IF NOT EXISTS 
    sources_template TEXT;

ALTER TABLE prompt_enhancements_v2 ADD COLUMN IF NOT EXISTS 
    additional_notes TEXT;

-- Add computed columns for component lengths
ALTER TABLE prompt_enhancements_v2 ADD COLUMN IF NOT EXISTS 
    key_concepts_length INTEGER GENERATED ALWAYS AS (
        COALESCE(LENGTH(key_concepts_section), 0)
    ) STORED;

ALTER TABLE prompt_enhancements_v2 ADD COLUMN IF NOT EXISTS 
    formatting_instructions_length INTEGER GENERATED ALWAYS AS (
        COALESCE(LENGTH(formatting_instructions), 0)
    ) STORED;

ALTER TABLE prompt_enhancements_v2 ADD COLUMN IF NOT EXISTS 
    structure_template_length INTEGER GENERATED ALWAYS AS (
        COALESCE(LENGTH(structure_template), 0)
    ) STORED;

ALTER TABLE prompt_enhancements_v2 ADD COLUMN IF NOT EXISTS 
    response_requirements_length INTEGER GENERATED ALWAYS AS (
        COALESCE(LENGTH(response_requirements), 0)
    ) STORED;

ALTER TABLE prompt_enhancements_v2 ADD COLUMN IF NOT EXISTS 
    sources_template_length INTEGER GENERATED ALWAYS AS (
        COALESCE(LENGTH(sources_template), 0)
    ) STORED;

ALTER TABLE prompt_enhancements_v2 ADD COLUMN IF NOT EXISTS 
    additional_notes_length INTEGER GENERATED ALWAYS AS (
        COALESCE(LENGTH(additional_notes), 0)
    ) STORED;

-- Create a new table for prompt component templates (reusable components)
CREATE TABLE IF NOT EXISTS prompt_component_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    component_type VARCHAR(50) NOT NULL, -- 'key_concepts', 'formatting', 'structure', 'requirements', 'sources', 'notes'
    component_name VARCHAR(100) NOT NULL,
    component_content TEXT NOT NULL,
    
    -- Usage tracking
    usage_count INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    
    -- Metadata
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add indexes for component templates
CREATE INDEX IF NOT EXISTS idx_prompt_templates_type ON prompt_component_templates(component_type);
CREATE INDEX IF NOT EXISTS idx_prompt_templates_user ON prompt_component_templates(user_id);
CREATE INDEX IF NOT EXISTS idx_prompt_templates_active ON prompt_component_templates(is_active);

-- Enable RLS on component templates
ALTER TABLE prompt_component_templates ENABLE ROW LEVEL SECURITY;

-- Create policies for component templates
CREATE POLICY "Users can view their own prompt templates" 
    ON prompt_component_templates FOR SELECT 
    USING (auth.uid() = user_id);

CREATE POLICY "Users can manage their own prompt templates" 
    ON prompt_component_templates FOR ALL 
    USING (auth.uid() = user_id);

-- ================================================================================
-- ENHANCED MIGRATION FUNCTION WITH COMPONENT BREAKDOWN
-- ================================================================================

CREATE OR REPLACE FUNCTION analyze_and_breakdown_enhanced_prompts()
RETURNS TEXT AS $$
DECLARE
    enhancement_record RECORD;
    update_count INTEGER := 0;
    key_concepts_text TEXT;
    formatting_text TEXT;
    structure_text TEXT;
    requirements_text TEXT;
    sources_text TEXT;
    notes_text TEXT;
BEGIN
    -- Loop through existing enhancements in v2 table
    FOR enhancement_record IN 
        SELECT id, enhanced_prompt FROM prompt_enhancements_v2
    LOOP
        -- Extract key concepts section (after "focus on the following key concepts")
        key_concepts_text := CASE 
            WHEN enhanced_prompt ~ 'focus on the following key concepts[^:]*:([^\\n\\n]*)'
            THEN TRIM(SUBSTRING(enhanced_prompt FROM 'focus on the following key concepts[^:]*:([^\\n\\n]*)'))
            ELSE NULL
        END;
        
        -- Extract formatting instructions (CEO formatting line)
        formatting_text := CASE 
            WHEN enhanced_prompt ~ 'Follow professional formatting[^\\n]*'
            THEN TRIM(SUBSTRING(enhanced_prompt FROM 'Follow professional formatting[^\\n]*'))
            ELSE NULL
        END;
        
        -- Extract structure template (## headers)
        structure_text := CASE 
            WHEN enhanced_prompt ~ '## Top 5 Takeaways.*?## Sources'
            THEN TRIM(SUBSTRING(enhanced_prompt FROM '## Top 5 Takeaways.*?(?=Response Requirements:|Note:)'))
            ELSE NULL
        END;
        
        -- Extract response requirements (bullet points)
        requirements_text := CASE 
            WHEN enhanced_prompt ~ 'Response Requirements:.*?(?=## Sources|Note:)'
            THEN TRIM(SUBSTRING(enhanced_prompt FROM 'Response Requirements:(.*?)(?=## Sources|Note:)'))
            ELSE NULL
        END;
        
        -- Extract sources template
        sources_text := CASE 
            WHEN enhanced_prompt ~ '## Sources[^\\n]*'
            THEN TRIM(SUBSTRING(enhanced_prompt FROM '## Sources[^\\n]*'))
            ELSE NULL
        END;
        
        -- Extract additional notes (final note about real-time data)
        notes_text := CASE 
            WHEN enhanced_prompt ~ 'Note: If this question requires.*'
            THEN TRIM(SUBSTRING(enhanced_prompt FROM 'Note: If this question requires.*'))
            ELSE NULL
        END;
        
        -- Update the record with component breakdown
        UPDATE prompt_enhancements_v2 
        SET 
            key_concepts_section = key_concepts_text,
            formatting_instructions = formatting_text,
            structure_template = structure_text,
            response_requirements = requirements_text,
            sources_template = sources_text,
            additional_notes = notes_text,
            updated_at = NOW()
        WHERE id = enhancement_record.id;
        
        update_count := update_count + 1;
    END LOOP;
    
    RETURN 'Successfully analyzed and broke down ' || update_count || ' enhanced prompts into components';
END;
$$ LANGUAGE plpgsql;

-- ================================================================================
-- ENHANCED VIEW WITH COMPONENT BREAKDOWN
-- ================================================================================

DROP VIEW IF EXISTS enhancement_complete;

CREATE VIEW enhancement_complete AS
SELECT 
    e.id,
    e.user_id,
    e.project_id,
    e.category_id,
    e.original_question,
    e.enhanced_prompt,
    e.enhancement_type,
    e.formatting_style,
    e.original_length,
    e.enhanced_length,
    e.enhancement_ratio,
    
    -- Component breakdown
    e.key_concepts_section,
    e.formatting_instructions,
    e.structure_template,
    e.response_requirements,
    e.sources_template,
    e.additional_notes,
    
    -- Component lengths
    e.key_concepts_length,
    e.formatting_instructions_length,
    e.structure_template_length,
    e.response_requirements_length,
    e.sources_template_length,
    e.additional_notes_length,
    
    -- Component percentages
    CASE WHEN e.enhanced_length > 0 
        THEN ROUND((e.key_concepts_length::decimal / e.enhanced_length * 100), 2)
        ELSE 0 
    END as key_concepts_percentage,
    
    CASE WHEN e.enhanced_length > 0 
        THEN ROUND((e.structure_template_length::decimal / e.enhanced_length * 100), 2)
        ELSE 0 
    END as structure_template_percentage,
    
    CASE WHEN e.enhanced_length > 0 
        THEN ROUND((e.response_requirements_length::decimal / e.enhanced_length * 100), 2)
        ELSE 0 
    END as response_requirements_percentage,
    
    e.usage_count,
    e.ai_response_quality_rating,
    e.is_active,
    e.created_at,
    e.updated_at,
    e.last_used_at,
    
    -- Aggregated related data
    COALESCE(
        ARRAY_AGG(DISTINCT c.concept ORDER BY c.concept) 
        FILTER (WHERE c.concept IS NOT NULL), 
        '{}'
    ) as key_concepts,
    
    COALESCE(
        ARRAY_AGG(DISTINCT s.section_name ORDER BY s.section_name) 
        FILTER (WHERE s.section_name IS NOT NULL), 
        '{}'
    ) as response_sections,
    
    COALESCE(
        ARRAY_AGG(DISTINCT n.node_id) 
        FILTER (WHERE n.node_id IS NOT NULL), 
        '{}'
    ) as node_ids,
    
    COALESCE(
        ARRAY_AGG(DISTINCT t.tag) 
        FILTER (WHERE t.tag IS NOT NULL), 
        '{}'
    ) as tags

FROM prompt_enhancements_v2 e
LEFT JOIN enhancement_key_concepts c ON e.id = c.enhancement_id
LEFT JOIN enhancement_response_structure s ON e.id = s.enhancement_id
LEFT JOIN enhancement_node_associations n ON e.id = n.enhancement_id
LEFT JOIN enhancement_tags t ON e.id = t.enhancement_id

GROUP BY e.id, e.user_id, e.project_id, e.category_id, e.original_question, 
         e.enhanced_prompt, e.enhancement_type, e.formatting_style, 
         e.original_length, e.enhanced_length, e.enhancement_ratio,
         e.key_concepts_section, e.formatting_instructions, e.structure_template,
         e.response_requirements, e.sources_template, e.additional_notes,
         e.key_concepts_length, e.formatting_instructions_length, 
         e.structure_template_length, e.response_requirements_length,
         e.sources_template_length, e.additional_notes_length,
         e.usage_count, e.ai_response_quality_rating, e.is_active,
         e.created_at, e.updated_at, e.last_used_at;
