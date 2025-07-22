-- ================================================================================
-- COMPREHENSIVE PROMPT ENHANCEMENTS ANALYSIS
-- Run this entire script in Supabase SQL Editor to see everything
-- ================================================================================

-- 1. TABLE STRUCTURE
SELECT '=== TABLE STRUCTURE ===' as section;
SELECT 
    column_name, 
    data_type, 
    is_nullable, 
    column_default,
    character_maximum_length
FROM information_schema.columns 
WHERE table_name = 'prompt_enhancements' 
ORDER BY ordinal_position;

-- 2. RECORD COUNT
SELECT '=== RECORD COUNT ===' as section;
SELECT COUNT(*) as total_enhancements FROM prompt_enhancements;

-- 3. TABLE EXISTS CHECK
SELECT '=== TABLE STATUS ===' as section;
SELECT 
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'prompt_enhancements') 
        THEN 'Table EXISTS ✅' 
        ELSE 'Table MISSING ❌' 
    END as table_status;

-- 4. RLS POLICIES
SELECT '=== RLS POLICIES ===' as section;
SELECT 
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE tablename = 'prompt_enhancements';

-- 5. COMPREHENSIVE STATISTICS
SELECT '=== STATISTICS ===' as section;
SELECT 
    COUNT(*) as total_records,
    COUNT(DISTINCT user_id) as unique_users,
    COUNT(DISTINCT project_id) as unique_projects,
    ROUND(AVG(LENGTH(content))::numeric, 2) as avg_content_length,
    MIN(created_at) as first_enhancement,
    MAX(created_at) as latest_enhancement,
    COUNT(CASE WHEN created_at >= NOW() - INTERVAL '24 hours' THEN 1 END) as last_24h_count,
    COUNT(CASE WHEN created_at >= NOW() - INTERVAL '7 days' THEN 1 END) as last_7d_count,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_records,
    COUNT(CASE WHEN is_active = false THEN 1 END) as inactive_records
FROM prompt_enhancements;

-- 6. USER ACTIVITY BREAKDOWN
SELECT '=== USER ACTIVITY ===' as section;
SELECT 
    user_id,
    COUNT(*) as enhancement_count,
    ROUND(AVG(LENGTH(content))::numeric, 2) as avg_content_length,
    MAX(created_at) as last_activity,
    MIN(created_at) as first_activity,
    COUNT(CASE WHEN is_active = true THEN 1 END) as active_enhancements
FROM prompt_enhancements 
GROUP BY user_id
ORDER BY enhancement_count DESC;

-- 7. PROJECT BREAKDOWN
SELECT '=== PROJECT BREAKDOWN ===' as section;
SELECT 
    project_id,
    COUNT(*) as enhancement_count,
    ROUND(AVG(LENGTH(content))::numeric, 2) as avg_content_length,
    MAX(created_at) as latest_enhancement,
    COUNT(DISTINCT user_id) as unique_users_in_project
FROM prompt_enhancements 
GROUP BY project_id
ORDER BY enhancement_count DESC;

-- 8. TAG ANALYSIS
SELECT '=== TAG ANALYSIS ===' as section;
SELECT 
    unnest(tags) as tag,
    COUNT(*) as usage_count
FROM prompt_enhancements 
WHERE tags IS NOT NULL AND array_length(tags, 1) > 0
GROUP BY unnest(tags)
ORDER BY usage_count DESC
LIMIT 20;

-- 9. RECENT ACTIVITY (Last 10 records)
SELECT '=== RECENT ACTIVITY (Last 10) ===' as section;
SELECT 
    id,
    user_id,
    project_id,
    category_id,
    LENGTH(content) as content_length,
    array_length(node_ids, 1) as node_count,
    array_length(tags, 1) as tag_count,
    is_active,
    created_at,
    CASE 
        WHEN created_at >= NOW() - INTERVAL '1 hour' THEN 'Last Hour'
        WHEN created_at >= NOW() - INTERVAL '24 hours' THEN 'Last 24h'
        WHEN created_at >= NOW() - INTERVAL '7 days' THEN 'Last Week'
        ELSE 'Older'
    END as recency
FROM prompt_enhancements 
ORDER BY created_at DESC 
LIMIT 10;

-- 10. SAMPLE CONTENT (First 3 with truncated text)
SELECT '=== SAMPLE CONTENT (First 3) ===' as section;
SELECT 
    id,
    user_id,
    project_id,
    category_id,
    LEFT(content, 200) || CASE WHEN LENGTH(content) > 200 THEN '...' ELSE '' END as content_preview,
    node_ids,
    tags,
    is_active,
    created_at,
    updated_at
FROM prompt_enhancements 
ORDER BY created_at DESC 
LIMIT 3;

-- 11. DATA ANALYSIS
SELECT '=== DATA ANALYSIS ===' as section;
SELECT 
    COUNT(CASE WHEN category_id IS NOT NULL THEN 1 END) as records_with_category,
    COUNT(CASE WHEN category_id IS NULL THEN 1 END) as records_without_category,
    COUNT(CASE WHEN tags IS NOT NULL AND array_length(tags, 1) > 0 THEN 1 END) as records_with_tags,
    COUNT(CASE WHEN tags IS NULL OR array_length(tags, 1) = 0 THEN 1 END) as records_without_tags,
    COUNT(CASE WHEN node_ids IS NOT NULL AND array_length(node_ids, 1) > 0 THEN 1 END) as records_with_nodes,
    COUNT(CASE WHEN node_ids IS NULL OR array_length(node_ids, 1) = 0 THEN 1 END) as records_without_nodes
FROM prompt_enhancements;

-- 12. CONTENT QUALITY METRICS
SELECT '=== CONTENT QUALITY ===' as section;
SELECT 
    MIN(LENGTH(content)) as min_content_length,
    MAX(LENGTH(content)) as max_content_length,
    ROUND(AVG(LENGTH(content))::numeric, 2) as avg_content_length,
    COUNT(CASE WHEN LENGTH(content) > 1000 THEN 1 END) as long_content_count,
    COUNT(CASE WHEN LENGTH(content) < 100 THEN 1 END) as short_content_count
FROM prompt_enhancements;

-- 13. SEARCH FOR SPECIFIC PATTERNS
SELECT '=== PATTERN SEARCH ===' as section;
SELECT 
    'Bulb Mode References' as pattern_type,
    COUNT(*) as count
FROM prompt_enhancements 
WHERE original_prompt ILIKE '%bulb%' OR enhanced_prompt ILIKE '%bulb%'
UNION ALL
SELECT 
    'CEO-Level References' as pattern_type,
    COUNT(*) as count
FROM prompt_enhancements 
WHERE original_prompt ILIKE '%CEO%' OR enhanced_prompt ILIKE '%CEO%'
UNION ALL
SELECT 
    'Hidden Layer 2 Tags' as pattern_type,
    COUNT(*) as count
FROM prompt_enhancements 
WHERE 'Hidden Layer 2' = ANY(tags)
UNION ALL
SELECT 
    'Structure References' as pattern_type,
    COUNT(*) as count
FROM prompt_enhancements 
WHERE original_prompt ILIKE '%structure%' OR enhanced_prompt ILIKE '%structure%';

-- 14. FULL CONTENT (if you want to see everything - be careful with large datasets)
-- Uncomment the next section if you want to see full content:

/*
SELECT '=== FULL CONTENT ===' as section;
SELECT 
    id,
    user_id,
    project_id,
    '--- ORIGINAL ---' as separator1,
    original_prompt,
    '--- ENHANCED ---' as separator2,
    enhanced_prompt,
    '--- METADATA ---' as separator3,
    tags,
    metadata,
    created_at,
    updated_at,
    '=================' as separator4
FROM prompt_enhancements 
ORDER BY created_at DESC;
*/

-- 15. SUMMARY
SELECT '=== SUMMARY ===' as section;
SELECT 
    'Analysis Complete' as status,
    NOW() as analysis_time,
    (SELECT COUNT(*) FROM prompt_enhancements) as total_records_analyzed;
