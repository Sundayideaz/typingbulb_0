-- ================================================================================
-- ADD COST TRACKING AND COLUMNAR CONTENT STRUCTURE
-- Capture API costs and break down content into proper columns
-- ================================================================================

-- 1. ADD COST TRACKING COLUMNS
ALTER TABLE prompt_enhancements_v2 ADD COLUMN IF NOT EXISTS 
    ai_provider VARCHAR(50); -- 'openai', 'claude', 'perplexity', 'gemini'

ALTER TABLE prompt_enhancements_v2 ADD COLUMN IF NOT EXISTS 
    ai_model VARCHAR(100); -- 'gpt-4.1', 'gpt-4o', 'claude-3.5-sonnet', etc.

ALTER TABLE prompt_enhancements_v2 ADD COLUMN IF NOT EXISTS 
    input_tokens INTEGER DEFAULT 0;

ALTER TABLE prompt_enhancements_v2 ADD COLUMN IF NOT EXISTS 
    output_tokens INTEGER DEFAULT 0;

ALTER TABLE prompt_enhancements_v2 ADD COLUMN IF NOT EXISTS 
    total_tokens INTEGER GENERATED ALWAYS AS (
        input_tokens + output_tokens
    ) STORED;

ALTER TABLE prompt_enhancements_v2 ADD COLUMN IF NOT EXISTS 
    estimated_cost_usd DECIMAL(10,6); -- Cost in USD

ALTER TABLE prompt_enhancements_v2 ADD COLUMN IF NOT EXISTS 
    api_response_time_ms INTEGER; -- Response time in milliseconds

ALTER TABLE prompt_enhancements_v2 ADD COLUMN IF NOT EXISTS 
    web_search_enabled BOOLEAN DEFAULT FALSE;

-- 2. ADD STRUCTURED CONTENT COLUMNS (Instead of analyzing the blob)
ALTER TABLE prompt_enhancements_v2 ADD COLUMN IF NOT EXISTS 
    business_context TEXT; -- Key business concepts to focus on

ALTER TABLE prompt_enhancements_v2 ADD COLUMN IF NOT EXISTS 
    response_format VARCHAR(50) DEFAULT 'ceo_structured'; -- 'ceo_structured', 'analyst_detailed', 'executive_summary'

ALTER TABLE prompt_enhancements_v2 ADD COLUMN IF NOT EXISTS 
    required_sections TEXT[]; -- Array of required section names

ALTER TABLE prompt_enhancements_v2 ADD COLUMN IF NOT EXISTS 
    comparison_requirements TEXT[]; -- Array of comparison requirements (e.g., '-1Q', '-1Y')

ALTER TABLE prompt_enhancements_v2 ADD COLUMN IF NOT EXISTS 
    formatting_rules TEXT[]; -- Array of formatting rules

ALTER TABLE prompt_enhancements_v2 ADD COLUMN IF NOT EXISTS 
    citation_style VARCHAR(50) DEFAULT 'sources_section'; -- 'sources_section', 'inline', 'footnotes'

ALTER TABLE prompt_enhancements_v2 ADD COLUMN IF NOT EXISTS 
    priority_focus TEXT; -- 'future_outlook', 'historical_analysis', 'current_performance'

ALTER TABLE prompt_enhancements_v2 ADD COLUMN IF NOT EXISTS 
    industry_context VARCHAR(100); -- 'financial_services', 'technology', 'healthcare', etc.

ALTER TABLE prompt_enhancements_v2 ADD COLUMN IF NOT EXISTS 
    complexity_level VARCHAR(50) DEFAULT 'executive'; -- 'executive', 'analyst', 'detailed', 'summary'

-- 3. CREATE COST ANALYSIS TABLE
CREATE TABLE IF NOT EXISTS enhancement_cost_tracking (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    enhancement_id UUID NOT NULL REFERENCES prompt_enhancements_v2(id) ON DELETE CASCADE,
    
    -- API Call Details
    api_call_timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    ai_provider VARCHAR(50) NOT NULL,
    ai_model VARCHAR(100) NOT NULL,
    
    -- Token Usage
    input_tokens INTEGER NOT NULL DEFAULT 0,
    output_tokens INTEGER NOT NULL DEFAULT 0,
    total_tokens INTEGER GENERATED ALWAYS AS (input_tokens + output_tokens) STORED,
    
    -- Cost Details
    input_cost_per_token DECIMAL(12,8), -- Cost per input token
    output_cost_per_token DECIMAL(12,8), -- Cost per output token
    total_cost_usd DECIMAL(10,6), -- Total cost in USD
    
    -- Performance Metrics
    response_time_ms INTEGER,
    success BOOLEAN DEFAULT TRUE,
    error_message TEXT,
    
    -- Features Used
    web_search_enabled BOOLEAN DEFAULT FALSE,
    function_calling_used BOOLEAN DEFAULT FALSE,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add indexes for cost tracking
CREATE INDEX IF NOT EXISTS idx_cost_tracking_enhancement_id ON enhancement_cost_tracking(enhancement_id);
CREATE INDEX IF NOT EXISTS idx_cost_tracking_provider ON enhancement_cost_tracking(ai_provider);
CREATE INDEX IF NOT EXISTS idx_cost_tracking_timestamp ON enhancement_cost_tracking(api_call_timestamp);

-- Enable RLS on cost tracking
ALTER TABLE enhancement_cost_tracking ENABLE ROW LEVEL SECURITY;

-- Create policies for cost tracking
CREATE POLICY "Users can view their enhancement costs" 
    ON enhancement_cost_tracking FOR SELECT 
    USING (EXISTS (
        SELECT 1 FROM prompt_enhancements_v2 e 
        WHERE e.id = enhancement_id AND e.user_id = auth.uid()
    ));

CREATE POLICY "Users can manage their enhancement costs" 
    ON enhancement_cost_tracking FOR ALL 
    USING (EXISTS (
        SELECT 1 FROM prompt_enhancements_v2 e 
        WHERE e.id = enhancement_id AND e.user_id = auth.uid()
    ));

-- 4. CREATE ENHANCED CONTENT STRUCTURE FUNCTION
CREATE OR REPLACE FUNCTION structure_existing_enhancements()
RETURNS TEXT AS $$
DECLARE
    enhancement_record RECORD;
    update_count INTEGER := 0;
BEGIN
    -- Loop through existing enhancements and structure their content
    FOR enhancement_record IN 
        SELECT id, enhanced_prompt FROM prompt_enhancements_v2
        WHERE business_context IS NULL -- Only process unstructured ones
    LOOP
        -- Update with structured content based on the JPM example
        UPDATE prompt_enhancements_v2 
        SET 
            business_context = 'mou, nrr, users, customers, kpis, suppliers, usage, workloads, transactions, subscribers, bookings, billings, revenues, segments, geographies, products, strategy, partnerships, investments, capital expenditure, dividend, share buyback, cash, net debt, leverage',
            response_format = 'ceo_structured',
            required_sections = ARRAY[
                'Top 5 Takeaways',
                'Financial Metrics', 
                'Operational Metrics',
                'Recent News',
                'Analyst Comments',
                'Sources'
            ],
            comparison_requirements = ARRAY[
                'vs previous quarter (-1Q)',
                'vs same quarter previous year (-1Y)',
                'historical context for metrics',
                'percentage changes for metrics'
            ],
            formatting_rules = ARRAY[
                'Top 5 takeaways first - prioritize future outlook insights',
                'Logical section headers',
                'Clear, organized formatting',
                'Historical context for metrics',
                'Citations STRICTLY at the end under Sources section'
            ],
            citation_style = 'sources_section',
            priority_focus = 'future_outlook',
            industry_context = 'financial_services',
            complexity_level = 'executive',
            ai_provider = 'openai', -- Default based on current usage
            ai_model = 'gpt-4.1',
            web_search_enabled = TRUE,
            updated_at = NOW()
        WHERE id = enhancement_record.id;
        
        update_count := update_count + 1;
    END LOOP;
    
    RETURN 'Successfully structured ' || update_count || ' enhancements with columnar content';
END;
$$ LANGUAGE plpgsql;

-- 5. CREATE COST ESTIMATION FUNCTION
CREATE OR REPLACE FUNCTION estimate_enhancement_cost(
    provider VARCHAR(50),
    model VARCHAR(100),
    input_length INTEGER,
    output_length INTEGER
) RETURNS DECIMAL(10,6) AS $$
DECLARE
    input_tokens INTEGER;
    output_tokens INTEGER;
    input_cost_per_1k DECIMAL(8,4);
    output_cost_per_1k DECIMAL(8,4);
    total_cost DECIMAL(10,6);
BEGIN
    -- Estimate tokens (rough: 4 chars = 1 token)
    input_tokens := CEIL(input_length::decimal / 4);
    output_tokens := CEIL(output_length::decimal / 4);
    
    -- Set pricing based on provider and model (as of 2025)
    CASE 
        WHEN provider = 'openai' AND model = 'gpt-4.1' THEN
            input_cost_per_1k := 0.0050;  -- $5 per 1M tokens
            output_cost_per_1k := 0.0150; -- $15 per 1M tokens
        WHEN provider = 'openai' AND model = 'gpt-4o' THEN
            input_cost_per_1k := 0.0025;  -- $2.5 per 1M tokens
            output_cost_per_1k := 0.0100; -- $10 per 1M tokens
        WHEN provider = 'claude' AND model = 'claude-3.5-sonnet' THEN
            input_cost_per_1k := 0.0030;  -- $3 per 1M tokens
            output_cost_per_1k := 0.0150; -- $15 per 1M tokens
        WHEN provider = 'perplexity' THEN
            input_cost_per_1k := 0.0020;  -- $2 per 1M tokens
            output_cost_per_1k := 0.0020; -- $2 per 1M tokens
        ELSE
            input_cost_per_1k := 0.0030;  -- Default estimate
            output_cost_per_1k := 0.0120;
    END CASE;
    
    -- Calculate total cost
    total_cost := (input_tokens * input_cost_per_1k / 1000) + (output_tokens * output_cost_per_1k / 1000);
    
    RETURN total_cost;
END;
$$ LANGUAGE plpgsql;

-- 6. UPDATE THE ENHANCED VIEW WITH COST AND STRUCTURE DATA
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
    
    -- Cost and Performance Data
    e.ai_provider,
    e.ai_model,
    e.input_tokens,
    e.output_tokens,
    e.total_tokens,
    e.estimated_cost_usd,
    e.api_response_time_ms,
    e.web_search_enabled,
    
    -- Structured Content Data
    e.business_context,
    e.response_format,
    e.required_sections,
    e.comparison_requirements,
    e.formatting_rules,
    e.citation_style,
    e.priority_focus,
    e.industry_context,
    e.complexity_level,
    
    -- Component breakdown (from previous migration)
    e.key_concepts_section,
    e.formatting_instructions,
    e.structure_template,
    e.response_requirements,
    e.sources_template,
    e.additional_notes,
    
    -- Component lengths and percentages
    e.key_concepts_length,
    e.formatting_instructions_length,
    e.structure_template_length,
    e.response_requirements_length,
    e.sources_template_length,
    e.additional_notes_length,
    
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
         e.ai_provider, e.ai_model, e.input_tokens, e.output_tokens, e.total_tokens,
         e.estimated_cost_usd, e.api_response_time_ms, e.web_search_enabled,
         e.business_context, e.response_format, e.required_sections, e.comparison_requirements,
         e.formatting_rules, e.citation_style, e.priority_focus, e.industry_context, e.complexity_level,
         e.key_concepts_section, e.formatting_instructions, e.structure_template,
         e.response_requirements, e.sources_template, e.additional_notes,
         e.key_concepts_length, e.formatting_instructions_length, 
         e.structure_template_length, e.response_requirements_length,
         e.sources_template_length, e.additional_notes_length,
         e.usage_count, e.ai_response_quality_rating, e.is_active,
         e.created_at, e.updated_at, e.last_used_at;
