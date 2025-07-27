-- ================================================================================
-- NORMALIZED PROMPT ENHANCEMENTS SCHEMA
-- Separate tables for better analytics and querying
-- ================================================================================

-- 1. MAIN ENHANCEMENTS TABLE (Core data)
CREATE TABLE prompt_enhancements_v2 (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    
    -- Core identifiers
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    category_id UUID REFERENCES prompt_enhancement_categories(id) ON DELETE SET NULL,
    
    -- Original question (extracted from content)
    original_question TEXT NOT NULL,
    
    -- Full enhanced prompt
    enhanced_prompt TEXT NOT NULL,
    
    -- Enhancement metadata
    enhancement_type VARCHAR(50) DEFAULT 'bulb_mode', -- 'bulb_mode', 'raw_mode'
    formatting_style VARCHAR(50) DEFAULT 'ceo_level', -- 'ceo_level', 'analyst'
    
    -- Quality metrics
    original_length INTEGER NOT NULL,
    enhanced_length INTEGER NOT NULL,
    enhancement_ratio DECIMAL(8,2) GENERATED ALWAYS AS (
        CASE WHEN original_length > 0 
        THEN enhanced_length::decimal / original_length 
        ELSE 0 END
    ) STORED,
    
    -- Usage tracking
    is_active BOOLEAN DEFAULT TRUE,
    usage_count INTEGER DEFAULT 0,
    ai_response_quality_rating INTEGER CHECK (ai_response_quality_rating BETWEEN 1 AND 5),
    
    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_used_at TIMESTAMP WITH TIME ZONE
);

-- 2. KEY CONCEPTS TABLE (Business concepts used in enhancement)
CREATE TABLE enhancement_key_concepts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    enhancement_id UUID NOT NULL REFERENCES prompt_enhancements_v2(id) ON DELETE CASCADE,
    
    concept VARCHAR(100) NOT NULL,
    concept_category VARCHAR(50), -- 'financial', 'operational', 'strategic', 'technical'
    concept_order INTEGER, -- Order in which concept appears
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure no duplicate concepts per enhancement
    UNIQUE(enhancement_id, concept)
);

-- 3. RESPONSE STRUCTURE TABLE (Required response format)
CREATE TABLE enhancement_response_structure (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    enhancement_id UUID NOT NULL REFERENCES prompt_enhancements_v2(id) ON DELETE CASCADE,
    
    section_name VARCHAR(100) NOT NULL, -- "Top 5 Takeaways", "Financial Metrics"
    section_order INTEGER NOT NULL,
    section_description TEXT,
    requirements TEXT[], -- ["Compare vs -1Q", "Include percentages"]
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure proper ordering
    UNIQUE(enhancement_id, section_order)
);

-- 4. NODE ASSOCIATIONS TABLE (Which nodes triggered this enhancement)
CREATE TABLE enhancement_node_associations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    enhancement_id UUID NOT NULL REFERENCES prompt_enhancements_v2(id) ON DELETE CASCADE,
    
    node_id VARCHAR(50) NOT NULL,
    node_name VARCHAR(200), -- Store node name for easier querying
    node_layer VARCHAR(50), -- "Hidden Layer 2", "Input Layer"
    activation_strength DECIMAL(3,2) DEFAULT 1.0, -- 0.0 to 1.0
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure no duplicate nodes per enhancement
    UNIQUE(enhancement_id, node_id)
);

-- 5. ENHANCEMENT TAGS TABLE (Flexible tagging system)
CREATE TABLE enhancement_tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    enhancement_id UUID NOT NULL REFERENCES prompt_enhancements_v2(id) ON DELETE CASCADE,
    
    tag VARCHAR(100) NOT NULL,
    tag_category VARCHAR(50), -- 'domain', 'industry', 'format', 'quality'
    tag_source VARCHAR(50) DEFAULT 'system', -- 'system', 'user', 'ai'
    
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    
    -- Ensure no duplicate tags per enhancement
    UNIQUE(enhancement_id, tag)
);

-- ================================================================================
-- INDEXES FOR PERFORMANCE
-- ================================================================================

-- Main table indexes
CREATE INDEX idx_prompt_enh_v2_user_id ON prompt_enhancements_v2(user_id);
CREATE INDEX idx_prompt_enh_v2_project_id ON prompt_enhancements_v2(project_id);
CREATE INDEX idx_prompt_enh_v2_created_at ON prompt_enhancements_v2(created_at DESC);
CREATE INDEX idx_prompt_enh_v2_enhancement_type ON prompt_enhancements_v2(enhancement_type);
CREATE INDEX idx_prompt_enh_v2_active ON prompt_enhancements_v2(is_active) WHERE is_active = true;

-- Concepts indexes
CREATE INDEX idx_enh_concepts_enhancement_id ON enhancement_key_concepts(enhancement_id);
CREATE INDEX idx_enh_concepts_concept ON enhancement_key_concepts(concept);
CREATE INDEX idx_enh_concepts_category ON enhancement_key_concepts(concept_category);

-- Structure indexes
CREATE INDEX idx_enh_structure_enhancement_id ON enhancement_response_structure(enhancement_id);
CREATE INDEX idx_enh_structure_section ON enhancement_response_structure(section_name);

-- Nodes indexes
CREATE INDEX idx_enh_nodes_enhancement_id ON enhancement_node_associations(enhancement_id);
CREATE INDEX idx_enh_nodes_node_id ON enhancement_node_associations(node_id);
CREATE INDEX idx_enh_nodes_layer ON enhancement_node_associations(node_layer);

-- Tags indexes
CREATE INDEX idx_enh_tags_enhancement_id ON enhancement_tags(enhancement_id);
CREATE INDEX idx_enh_tags_tag ON enhancement_tags(tag);
CREATE INDEX idx_enh_tags_category ON enhancement_tags(tag_category);

-- ================================================================================
-- ROW LEVEL SECURITY
-- ================================================================================

-- Enable RLS on all tables
ALTER TABLE prompt_enhancements_v2 ENABLE ROW LEVEL SECURITY;
ALTER TABLE enhancement_key_concepts ENABLE ROW LEVEL SECURITY;
ALTER TABLE enhancement_response_structure ENABLE ROW LEVEL SECURITY;
ALTER TABLE enhancement_node_associations ENABLE ROW LEVEL SECURITY;
ALTER TABLE enhancement_tags ENABLE ROW LEVEL SECURITY;

-- Main table policies
CREATE POLICY "Users can view their own enhancements" ON prompt_enhancements_v2
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own enhancements" ON prompt_enhancements_v2
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own enhancements" ON prompt_enhancements_v2
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own enhancements" ON prompt_enhancements_v2
    FOR DELETE USING (auth.uid() = user_id);

-- Related tables policies (inherit from main table)
CREATE POLICY "Users can access concepts for their enhancements" ON enhancement_key_concepts
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM prompt_enhancements_v2 
            WHERE id = enhancement_key_concepts.enhancement_id 
            AND user_id = auth.uid()
        )
    );

CREATE POLICY "Users can access structure for their enhancements" ON enhancement_response_structure
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM prompt_enhancements_v2 
            WHERE id = enhancement_response_structure.enhancement_id 
            AND user_id = auth.uid()
        )
    );

CREATE POLICY "Users can access nodes for their enhancements" ON enhancement_node_associations
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM prompt_enhancements_v2 
            WHERE id = enhancement_node_associations.enhancement_id 
            AND user_id = auth.uid()
        )
    );

CREATE POLICY "Users can access tags for their enhancements" ON enhancement_tags
    FOR ALL USING (
        EXISTS (
            SELECT 1 FROM prompt_enhancements_v2 
            WHERE id = enhancement_tags.enhancement_id 
            AND user_id = auth.uid()
        )
    );

-- ================================================================================
-- USEFUL VIEWS FOR COMMON QUERIES
-- ================================================================================

-- Complete enhancement view with all related data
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
         e.usage_count, e.ai_response_quality_rating, e.is_active,
         e.created_at, e.updated_at, e.last_used_at;

-- ================================================================================
-- MIGRATION HELPER FUNCTIONS
-- ================================================================================

-- Function to migrate existing data from old table
CREATE OR REPLACE FUNCTION migrate_existing_enhancements()
RETURNS INTEGER AS $$
DECLARE
    rec RECORD;
    new_enhancement_id UUID;
    migrated_count INTEGER := 0;
BEGIN
    -- Loop through existing enhancements
    FOR rec IN SELECT * FROM prompt_enhancements LOOP
        -- Insert into new main table
        INSERT INTO prompt_enhancements_v2 (
            user_id, project_id, category_id,
            original_question, enhanced_prompt,
            enhancement_type, formatting_style,
            original_length, enhanced_length,
            is_active, created_at, updated_at
        ) VALUES (
            rec.user_id, rec.project_id, rec.category_id,
            -- Extract original question (simple regex - may need refinement)
            COALESCE(
                SUBSTRING(rec.content FROM 'Question: (.+?)(\n|$)'),
                'Migrated from legacy data'
            ),
            rec.content,
            CASE WHEN 'bulb-mode' = ANY(rec.tags) THEN 'bulb_mode' ELSE 'raw_mode' END,
            'ceo_level',
            -- Calculate lengths
            LENGTH(COALESCE(SUBSTRING(rec.content FROM 'Question: (.+?)(\n|$)'), 'Unknown')),
            LENGTH(rec.content),
            rec.is_active,
            rec.created_at,
            rec.updated_at
        ) RETURNING id INTO new_enhancement_id;
        
        -- Migrate node associations
        IF rec.node_ids IS NOT NULL THEN
            INSERT INTO enhancement_node_associations (enhancement_id, node_id, node_layer)
            SELECT new_enhancement_id, unnest(rec.node_ids), 'Hidden Layer 2';
        END IF;
        
        -- Migrate tags
        IF rec.tags IS NOT NULL THEN
            INSERT INTO enhancement_tags (enhancement_id, tag, tag_category, tag_source)
            SELECT new_enhancement_id, unnest(rec.tags), 'legacy', 'migration';
        END IF;
        
        migrated_count := migrated_count + 1;
    END LOOP;
    
    RETURN migrated_count;
END;
$$ LANGUAGE plpgsql;
