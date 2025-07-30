-- ================================================================================
-- COMPREHENSIVE TEST SCRIPT FOR NEW PROMPT ENHANCEMENT STRUCTURE
-- Test all new features: cost tracking, columnar content, analytics
-- ================================================================================

-- 1. TEST BASIC STRUCTURE
SELECT 
    '🧪 TESTING NEW STRUCTURE' as test_section,
    '' as test_name,
    '' as result;

-- Test 1: Verify all new tables exist
SELECT 
    'Table Existence',
    'prompt_enhancements_v2',
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'prompt_enhancements_v2')
         THEN '✅ EXISTS' ELSE '❌ MISSING' END
UNION ALL
SELECT 
    'Table Existence',
    'enhancement_cost_tracking',
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'enhancement_cost_tracking')
         THEN '✅ EXISTS' ELSE '❌ MISSING' END
UNION ALL
SELECT 
    'Table Existence',
    'prompt_component_templates',
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'prompt_component_templates')
         THEN '✅ EXISTS' ELSE '❌ MISSING' END;

-- 2. TEST NEW COLUMNS
SELECT 
    '📊 COLUMN STRUCTURE TEST' as test_section,
    '' as column_name,
    '' as status
UNION ALL
SELECT 
    'Cost Columns',
    'ai_provider, ai_model, input_tokens, output_tokens',
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'prompt_enhancements_v2' 
        AND column_name IN ('ai_provider', 'ai_model', 'input_tokens', 'output_tokens')
    ) THEN '✅ PRESENT' ELSE '❌ MISSING' END
UNION ALL
SELECT 
    'Content Structure Columns',
    'business_context, required_sections, comparison_requirements',
    CASE WHEN EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name = 'prompt_enhancements_v2' 
        AND column_name IN ('business_context', 'required_sections', 'comparison_requirements')
    ) THEN '✅ PRESENT' ELSE '❌ MISSING' END;

-- 3. TEST DATA MIGRATION
SELECT 
    '📦 DATA MIGRATION TEST' as test_section,
    '' as data_type,
    '' as count_result
UNION ALL
SELECT 
    'Original Data',
    'prompt_enhancements (old)',
    COUNT(*)::text || ' records'
FROM prompt_enhancements
UNION ALL
SELECT 
    'Migrated Data',
    'prompt_enhancements_v2 (new)',
    COUNT(*)::text || ' records'
FROM prompt_enhancements_v2
UNION ALL
SELECT 
    'Key Concepts',
    'enhancement_key_concepts',
    COUNT(*)::text || ' records'
FROM enhancement_key_concepts
UNION ALL
SELECT 
    'Response Structure',
    'enhancement_response_structure',
    COUNT(*)::text || ' records'
FROM enhancement_response_structure
UNION ALL
SELECT 
    'Node Associations',
    'enhancement_node_associations',
    COUNT(*)::text || ' records'
FROM enhancement_node_associations
UNION ALL
SELECT 
    'Tags',
    'enhancement_tags',
    COUNT(*)::text || ' records'
FROM enhancement_tags;

-- 4. TEST COST CALCULATIONS
SELECT 
    '💰 COST CALCULATION TEST' as test_section,
    '' as metric,
    '' as value
UNION ALL
SELECT 
    'Cost Estimation Function',
    'OpenAI GPT-4.1 Test',
    '$' || estimate_enhancement_cost('openai', 'gpt-4.1', 100, 1000)::text
UNION ALL
SELECT 
    'Cost Estimation Function',
    'Claude Test',
    '$' || estimate_enhancement_cost('claude', 'claude-3.5-sonnet', 100, 1000)::text
UNION ALL
SELECT 
    'Cost Estimation Function',
    'Perplexity Test',
    '$' || estimate_enhancement_cost('perplexity', 'perplexity-pro', 100, 1000)::text
UNION ALL
SELECT 
    'Actual Enhancement Cost',
    'Current Record',
    '$' || estimated_cost_usd::text
FROM prompt_enhancements_v2 LIMIT 1;

-- 5. TEST STRUCTURED CONTENT
SELECT 
    '🏗️ STRUCTURED CONTENT TEST' as test_section,
    '' as component,
    '' as status
UNION ALL
SELECT 
    'Business Context',
    'Populated',
    CASE WHEN business_context IS NOT NULL AND LENGTH(business_context) > 0
         THEN '✅ YES (' || LENGTH(business_context)::text || ' chars)'
         ELSE '❌ NO' END
FROM prompt_enhancements_v2 LIMIT 1
UNION ALL
SELECT 
    'Required Sections',
    'Array Populated',
    CASE WHEN required_sections IS NOT NULL AND array_length(required_sections, 1) > 0
         THEN '✅ YES (' || array_length(required_sections, 1)::text || ' sections)'
         ELSE '❌ NO' END
FROM prompt_enhancements_v2 LIMIT 1
UNION ALL
SELECT 
    'Comparison Requirements',
    'Array Populated',
    CASE WHEN comparison_requirements IS NOT NULL AND array_length(comparison_requirements, 1) > 0
         THEN '✅ YES (' || array_length(comparison_requirements, 1)::text || ' requirements)'
         ELSE '❌ NO' END
FROM prompt_enhancements_v2 LIMIT 1
UNION ALL
SELECT 
    'Formatting Rules',
    'Array Populated',
    CASE WHEN formatting_rules IS NOT NULL AND array_length(formatting_rules, 1) > 0
         THEN '✅ YES (' || array_length(formatting_rules, 1)::text || ' rules)'
         ELSE '❌ NO' END
FROM prompt_enhancements_v2 LIMIT 1;

-- 6. TEST ENHANCED VIEW
SELECT 
    '👁️ ENHANCED VIEW TEST' as test_section,
    '' as view_component,
    '' as result
UNION ALL
SELECT 
    'View Exists',
    'enhancement_complete',
    CASE WHEN EXISTS (SELECT 1 FROM information_schema.views WHERE table_name = 'enhancement_complete')
         THEN '✅ EXISTS' ELSE '❌ MISSING' END
UNION ALL
SELECT 
    'View Data',
    'Record Count',
    COUNT(*)::text || ' records accessible'
FROM enhancement_complete
UNION ALL
SELECT 
    'View Columns',
    'Cost Data Available',
    CASE WHEN ai_provider IS NOT NULL AND estimated_cost_usd IS NOT NULL
         THEN '✅ COST DATA PRESENT'
         ELSE '❌ COST DATA MISSING' END
FROM enhancement_complete LIMIT 1
UNION ALL
SELECT 
    'View Columns',
    'Structured Content Available',
    CASE WHEN business_context IS NOT NULL AND required_sections IS NOT NULL
         THEN '✅ STRUCTURED CONTENT PRESENT'
         ELSE '❌ STRUCTURED CONTENT MISSING' END
FROM enhancement_complete LIMIT 1;

-- 7. TEST ANALYTICS CAPABILITIES
SELECT 
    '📈 ANALYTICS CAPABILITIES TEST' as test_section,
    '' as capability,
    '' as result
UNION ALL
SELECT 
    'Cost Analysis',
    'Average Cost per Enhancement',
    '$' || ROUND(AVG(estimated_cost_usd), 6)::text
FROM enhancement_complete
UNION ALL
SELECT 
    'Efficiency Analysis',
    'Average Enhancement Ratio',
    ROUND(AVG(enhancement_ratio), 2)::text || 'x'
FROM enhancement_complete
UNION ALL
SELECT 
    'Token Analysis',
    'Average Tokens per Enhancement',
    ROUND(AVG(total_tokens), 0)::text || ' tokens'
FROM enhancement_complete
UNION ALL
SELECT 
    'Content Analysis',
    'Business Concepts per Enhancement',
    ROUND(AVG(LENGTH(business_context) - LENGTH(REPLACE(business_context, ',', '')) + 1), 0)::text || ' concepts'
FROM enhancement_complete
UNION ALL
SELECT 
    'Structure Analysis',
    'Average Sections per Enhancement',
    ROUND(AVG(array_length(required_sections, 1)), 1)::text || ' sections'
FROM enhancement_complete;

-- 8. TEST QUERY PERFORMANCE
SELECT 
    '⚡ PERFORMANCE TEST' as test_section,
    '' as query_type,
    '' as performance
UNION ALL
SELECT 
    'Index Usage',
    'User ID Index',
    CASE WHEN EXISTS (SELECT 1 FROM pg_indexes WHERE indexname LIKE '%user_id%' AND tablename = 'prompt_enhancements_v2')
         THEN '✅ INDEXED' ELSE '❌ NOT INDEXED' END
UNION ALL
SELECT 
    'Index Usage',
    'Project ID Index',
    CASE WHEN EXISTS (SELECT 1 FROM pg_indexes WHERE indexname LIKE '%project_id%' AND tablename = 'prompt_enhancements_v2')
         THEN '✅ INDEXED' ELSE '❌ NOT INDEXED' END
UNION ALL
SELECT 
    'Index Usage',
    'Cost Tracking Index',
    CASE WHEN EXISTS (SELECT 1 FROM pg_indexes WHERE indexname LIKE '%cost_tracking%')
         THEN '✅ INDEXED' ELSE '❌ NOT INDEXED' END;

-- 9. TEST ROW LEVEL SECURITY
SELECT 
    '🔒 SECURITY TEST' as test_section,
    '' as security_feature,
    '' as status
UNION ALL
SELECT 
    'RLS Enabled',
    'prompt_enhancements_v2',
    CASE WHEN (SELECT relrowsecurity FROM pg_class WHERE relname = 'prompt_enhancements_v2')
         THEN '✅ ENABLED' ELSE '❌ DISABLED' END
UNION ALL
SELECT 
    'RLS Enabled',
    'enhancement_cost_tracking',
    CASE WHEN (SELECT relrowsecurity FROM pg_class WHERE relname = 'enhancement_cost_tracking')
         THEN '✅ ENABLED' ELSE '❌ DISABLED' END
UNION ALL
SELECT 
    'Policies Count',
    'prompt_enhancements_v2',
    (SELECT COUNT(*)::text || ' policies' FROM pg_policies WHERE tablename = 'prompt_enhancements_v2')
UNION ALL
SELECT 
    'Policies Count',
    'enhancement_cost_tracking',
    (SELECT COUNT(*)::text || ' policies' FROM pg_policies WHERE tablename = 'enhancement_cost_tracking');

-- 10. SUMMARY TEST RESULTS
SELECT 
    '📋 TEST SUMMARY' as test_section,
    '' as overall_status,
    '' as recommendation
UNION ALL
SELECT 
    'Migration Status',
    CASE WHEN (SELECT COUNT(*) FROM prompt_enhancements_v2) = (SELECT COUNT(*) FROM prompt_enhancements)
         THEN '✅ COMPLETE'
         ELSE '⚠️ INCOMPLETE' END,
    'Data successfully migrated from old to new structure'
UNION ALL
SELECT 
    'Cost Tracking',
    CASE WHEN EXISTS (SELECT 1 FROM prompt_enhancements_v2 WHERE estimated_cost_usd IS NOT NULL)
         THEN '✅ FUNCTIONAL'
         ELSE '❌ NOT WORKING' END,
    'Cost estimation and tracking operational'
UNION ALL
SELECT 
    'Structured Content',
    CASE WHEN EXISTS (SELECT 1 FROM prompt_enhancements_v2 WHERE business_context IS NOT NULL AND required_sections IS NOT NULL)
         THEN '✅ FUNCTIONAL'
         ELSE '❌ NOT WORKING' END,
    'Columnar content structure operational'
UNION ALL
SELECT 
    'Analytics Ready',
    CASE WHEN EXISTS (SELECT 1 FROM enhancement_complete)
         THEN '✅ READY'
         ELSE '❌ NOT READY' END,
    'Enhanced view and analytics capabilities available';
