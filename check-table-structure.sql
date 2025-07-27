-- ================================================================================
-- SIMPLE TABLE STRUCTURE CHECK
-- Run this first to understand what we're working with
-- ================================================================================

-- 1. Check if tables exist
SELECT 
    'TABLE EXISTS CHECK' as info,
    table_name,
    CASE WHEN table_name IS NOT NULL THEN '✅ EXISTS' ELSE '❌ MISSING' END as status
FROM information_schema.tables 
WHERE table_name IN ('prompt_enhancements', 'prompt_enhancement_categories')
ORDER BY table_name;

-- 2. Get exact column structure for prompt_enhancements
SELECT 
    'PROMPT_ENHANCEMENTS COLUMNS' as info,
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'prompt_enhancements' 
ORDER BY ordinal_position;

-- 3. Get exact column structure for categories
SELECT 
    'CATEGORIES COLUMNS' as info,
    column_name, 
    data_type, 
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'prompt_enhancement_categories' 
ORDER BY ordinal_position;

-- 4. Simple record count
SELECT 
    'RECORD COUNTS' as info,
    'prompt_enhancements' as table_name,
    COUNT(*) as record_count
FROM prompt_enhancements
UNION ALL
SELECT 
    'RECORD COUNTS' as info,
    'prompt_enhancement_categories' as table_name,
    COUNT(*) as record_count
FROM prompt_enhancement_categories;

-- 5. Sample data (if any exists)
SELECT 
    'SAMPLE DATA' as info,
    id,
    user_id,
    project_id,
    category_id,
    LENGTH(content) as content_length,
    array_length(node_ids, 1) as node_count,
    array_length(tags, 1) as tag_count,
    is_active,
    created_at
FROM prompt_enhancements 
ORDER BY created_at DESC 
LIMIT 3;
