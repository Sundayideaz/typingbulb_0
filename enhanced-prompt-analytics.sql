-- ================================================================================
-- COMPREHENSIVE ENHANCED PROMPT ANALYTICS
-- Detailed breakdown and analysis of prompt enhancement components
-- ================================================================================

-- 1. COMPONENT BREAKDOWN SUMMARY
SELECT 
    'ENHANCED PROMPT COMPONENT BREAKDOWN' as analysis_type,
    '' as component,
    0 as length,
    0.0 as percentage
UNION ALL
SELECT 
    'Original Question',
    'User Input',
    original_length,
    ROUND((original_length::decimal / enhanced_length * 100), 2)
FROM enhancement_complete
UNION ALL
SELECT 
    'Key Concepts Section',
    'Business Focus',
    key_concepts_length,
    key_concepts_percentage
FROM enhancement_complete
UNION ALL
SELECT 
    'Formatting Instructions',
    'CEO-Level Style',
    formatting_instructions_length,
    ROUND((formatting_instructions_length::decimal / enhanced_length * 100), 2)
FROM enhancement_complete
UNION ALL
SELECT 
    'Structure Template',
    'Response Framework',
    structure_template_length,
    structure_template_percentage
FROM enhancement_complete
UNION ALL
SELECT 
    'Response Requirements',
    'Detailed Instructions',
    response_requirements_length,
    response_requirements_percentage
FROM enhancement_complete
UNION ALL
SELECT 
    'Sources Template',
    'Citation Framework',
    sources_template_length,
    ROUND((sources_template_length::decimal / enhanced_length * 100), 2)
FROM enhancement_complete
UNION ALL
SELECT 
    'Additional Notes',
    'Real-time Data Guidance',
    additional_notes_length,
    ROUND((additional_notes_length::decimal / enhanced_length * 100), 2)
FROM enhancement_complete
ORDER BY length DESC;

-- 2. ENHANCEMENT VALUE ANALYSIS
SELECT 
    '📊 ENHANCEMENT VALUE ANALYSIS' as section,
    '' as metric,
    '' as value
UNION ALL
SELECT 
    'Original Question Length',
    'Characters',
    original_length::text
FROM enhancement_complete
UNION ALL
SELECT 
    'Enhanced Prompt Length',
    'Characters', 
    enhanced_length::text
FROM enhancement_complete
UNION ALL
SELECT 
    'Enhancement Ratio',
    'Multiplier',
    enhancement_ratio::text || 'x'
FROM enhancement_complete
UNION ALL
SELECT 
    'Value Added Content',
    'Characters',
    (enhanced_length - original_length)::text
FROM enhancement_complete
UNION ALL
SELECT 
    'Largest Component',
    'Response Requirements',
    response_requirements_percentage::text || '%'
FROM enhancement_complete
UNION ALL
SELECT 
    'Structure Framework',
    'Template Sections',
    structure_template_percentage::text || '%'
FROM enhancement_complete;

-- 3. COMPONENT CONTENT SAMPLES
SELECT 
    '🔍 COMPONENT CONTENT SAMPLES' as section,
    '' as component_type,
    '' as content_sample
UNION ALL
SELECT 
    'Key Concepts',
    'Business Focus',
    COALESCE(LEFT(key_concepts_section, 200), 'Not extracted')
FROM enhancement_complete
UNION ALL
SELECT 
    'Formatting Instructions',
    'Style Guide',
    COALESCE(formatting_instructions, 'Not extracted')
FROM enhancement_complete
UNION ALL
SELECT 
    'Structure Template',
    'Response Framework',
    COALESCE(LEFT(structure_template, 300), 'Not extracted')
FROM enhancement_complete
UNION ALL
SELECT 
    'Response Requirements',
    'Detailed Instructions',
    COALESCE(LEFT(response_requirements, 400), 'Not extracted')
FROM enhancement_complete
UNION ALL
SELECT 
    'Additional Notes',
    'Real-time Guidance',
    COALESCE(LEFT(additional_notes, 200), 'Not extracted')
FROM enhancement_complete;

-- 4. EFFICIENCY METRICS
SELECT 
    '⚡ EFFICIENCY METRICS' as section,
    '' as metric,
    '' as calculation
UNION ALL
SELECT 
    'Characters Added per Original Character',
    'Efficiency Ratio',
    ROUND((enhanced_length - original_length)::decimal / original_length, 2)::text
FROM enhancement_complete
UNION ALL
SELECT 
    'Template Reusability',
    'Structure + Requirements',
    ROUND((structure_template_length + response_requirements_length)::decimal / enhanced_length * 100, 2)::text || '%'
FROM enhancement_complete
UNION ALL
SELECT 
    'Business Context Addition',
    'Key Concepts Impact',
    key_concepts_percentage::text || '%'
FROM enhancement_complete
UNION ALL
SELECT 
    'Professional Formatting',
    'CEO-Level Enhancement',
    ROUND((formatting_instructions_length)::decimal / enhanced_length * 100, 2)::text || '%'
FROM enhancement_complete;

-- 5. TEMPLATE COMPONENT ANALYSIS
SELECT 
    '📋 TEMPLATE COMPONENT ANALYSIS' as section,
    '' as component,
    '' as analysis
UNION ALL
SELECT 
    'Most Valuable Component',
    'Response Requirements (' || response_requirements_percentage::text || '%)',
    'Provides detailed formatting and comparison instructions'
FROM enhancement_complete
UNION ALL
SELECT 
    'Structure Framework',
    'Template Sections (' || structure_template_percentage::text || '%)',
    'Defines consistent response organization'
FROM enhancement_complete
UNION ALL
SELECT 
    'Business Context',
    'Key Concepts (' || key_concepts_percentage::text || '%)',
    'Focuses AI on relevant business metrics'
FROM enhancement_complete
UNION ALL
SELECT 
    'Professional Style',
    'CEO Formatting (' || ROUND((formatting_instructions_length)::decimal / enhanced_length * 100, 2)::text || '%)',
    'Ensures executive-level communication'
FROM enhancement_complete
UNION ALL
SELECT 
    'Data Guidance',
    'Real-time Notes (' || ROUND((additional_notes_length)::decimal / enhanced_length * 100, 2)::text || '%)',
    'Handles current data requirements'
FROM enhancement_complete;
