-- ================================================================================
-- ENHANCED PROMPT ENHANCEMENTS TABLE STRUCTURE PROPOSAL
-- Breaking down components for better analysis and querying
-- ================================================================================

-- Option 1: Enhanced Single Table with Separated Components
CREATE TABLE prompt_enhancements_v2 (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Basic Info
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    category_id UUID REFERENCES prompt_enhancement_categories(id) ON DELETE SET NULL,
    
    -- Prompt Components (Separated for easier analysis)
    original_question TEXT NOT NULL,           -- "how were JPM earnings in 2Q 2025"
    enhanced_prompt TEXT NOT NULL,             -- Full enhanced prompt
    
    -- Enhancement Metadata
    enhancement_type VARCHAR(50) DEFAULT 'bulb_mode', -- 'bulb_mode', 'raw_mode', 'custom'
    formatting_style VARCHAR(50) DEFAULT 'ceo_level', -- 'ceo_level', 'analyst', 'technical'
    
    -- Structure Components (for analysis)
    key_concepts TEXT[],                       -- ["mou", "nrr", "users", "customers", ...]
    response_structure JSONB,                  -- Structured format requirements
    comparison_requirements TEXT[],            -- ["-1Q", "-1Y", "historical_context"]
    
    -- Context & Tagging
    node_ids TEXT[] DEFAULT '{}',
    business_domains TEXT[],                   -- ["financial-metrics", "operational-metrics"]
    industry_tags TEXT[],                      -- ["banking", "earnings", "financial-services"]
    
    -- Quality Metrics
    original_length INTEGER,                   -- Character count of original
    enhanced_length INTEGER,                   -- Character count of enhanced
    enhancement_ratio DECIMAL(5,2),           -- enhanced_length / original_length
    complexity_score INTEGER,                 -- 1-10 based on enhancement sophistication
    
    -- Usage & Performance
    is_active BOOLEAN DEFAULT TRUE,
    usage_count INTEGER DEFAULT 0,            -- How many times this enhancement was used
    ai_response_quality_rating INTEGER,       -- 1-5 user rating of AI response quality
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_used_at TIMESTAMP WITH TIME ZONE
);

-- Option 2: Normalized Structure with Related Tables

-- Main enhancements table
CREATE TABLE prompt_enhancements_normalized (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    category_id UUID REFERENCES prompt_enhancement_categories(id) ON DELETE SET NULL,
    
    original_question TEXT NOT NULL,
    enhanced_prompt TEXT NOT NULL,
    enhancement_type VARCHAR(50) DEFAULT 'bulb_mode',
    formatting_style VARCHAR(50) DEFAULT 'ceo_level',
    
    original_length INTEGER,
    enhanced_length INTEGER,
    enhancement_ratio DECIMAL(5,2),
    complexity_score INTEGER,
    
    is_active BOOLEAN DEFAULT TRUE,
    usage_count INTEGER DEFAULT 0,
    ai_response_quality_rating INTEGER,
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_used_at TIMESTAMP WITH TIME ZONE
);

-- Separate table for key concepts
CREATE TABLE enhancement_key_concepts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    enhancement_id UUID NOT NULL REFERENCES prompt_enhancements_normalized(id) ON DELETE CASCADE,
    concept VARCHAR(100) NOT NULL,
    concept_category VARCHAR(50), -- 'financial', 'operational', 'strategic'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Separate table for response structure requirements
CREATE TABLE enhancement_structure_requirements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    enhancement_id UUID NOT NULL REFERENCES prompt_enhancements_normalized(id) ON DELETE CASCADE,
    section_name VARCHAR(100) NOT NULL,        -- "Top 5 Takeaways", "Financial Metrics"
    section_order INTEGER NOT NULL,
    requirements TEXT,                          -- Specific requirements for this section
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Separate table for node associations
CREATE TABLE enhancement_node_associations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    enhancement_id UUID NOT NULL REFERENCES prompt_enhancements_normalized(id) ON DELETE CASCADE,
    node_id VARCHAR(50) NOT NULL,
    node_layer VARCHAR(50),                    -- "Hidden Layer 2", etc.
    association_strength DECIMAL(3,2),         -- 0.0 to 1.0
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ================================================================================
-- COMPARISON: Current vs Proposed Structures
-- ================================================================================

-- Current Structure Pros:
-- ✅ Simple schema
-- ✅ Fast to implement
-- ✅ All data in one place

-- Current Structure Cons:
-- ❌ Hard to query specific components
-- ❌ Difficult to analyze enhancement patterns
-- ❌ No quality metrics
-- ❌ Limited reporting capabilities

-- Enhanced Structure Pros:
-- ✅ Easy to query specific components
-- ✅ Better analytics and reporting
-- ✅ Quality metrics for improvement
-- ✅ Flexible for future enhancements
-- ✅ Better performance tracking

-- Enhanced Structure Cons:
-- ❌ More complex schema
-- ❌ Migration required
-- ❌ More storage overhead

-- ================================================================================
-- MIGRATION STRATEGY (if we decide to enhance)
-- ================================================================================

-- Step 1: Create new table structure
-- Step 2: Migrate existing data with parsing
-- Step 3: Update application code
-- Step 4: Switch to new structure
-- Step 5: Drop old table

-- Example migration query for existing data:
/*
INSERT INTO prompt_enhancements_v2 (
    user_id, project_id, category_id,
    original_question, enhanced_prompt,
    enhancement_type, formatting_style,
    node_ids, original_length, enhanced_length,
    enhancement_ratio, created_at, updated_at
)
SELECT 
    user_id, project_id, category_id,
    -- Extract original question from content (would need parsing logic)
    SUBSTRING(content FROM 'Question: (.+?)\n') as original_question,
    content as enhanced_prompt,
    CASE WHEN 'bulb-mode' = ANY(tags) THEN 'bulb_mode' ELSE 'raw_mode' END,
    'ceo_level' as formatting_style,
    node_ids,
    -- Would need to calculate these from parsed content
    LENGTH(SUBSTRING(content FROM 'Question: (.+?)\n')) as original_length,
    LENGTH(content) as enhanced_length,
    LENGTH(content)::decimal / LENGTH(SUBSTRING(content FROM 'Question: (.+?)\n')) as enhancement_ratio,
    created_at, updated_at
FROM prompt_enhancements;
*/
