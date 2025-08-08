-- Simple Trigram Search for TypingBulb
-- No complexity, just fast PostgreSQL-native search

-- Enable trigram extension
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Create trigram indexes on your existing tables
CREATE INDEX IF NOT EXISTS idx_nodes_name_trgm ON public.nodes USING GIN(name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_nodes_description_trgm ON public.nodes USING GIN(description gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_keywords_text_trgm ON public.keywords USING GIN(text gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_keyword_categories_name_trgm ON public.keyword_categories USING GIN(name gin_trgm_ops);

-- Simple search function that works with your exact schema
CREATE OR REPLACE FUNCTION search_typingbulb(
  search_query TEXT,
  project_uuid UUID,
  max_results INTEGER DEFAULT 20
)
RETURNS TABLE(
  result_id UUID,
  result_name TEXT,
  result_description TEXT,
  similarity_score REAL,
  result_type TEXT
) AS $$
BEGIN
  -- Set a lower similarity threshold for better fuzzy matching
  SET pg_trgm.similarity_threshold = 0.1;
  
  RETURN QUERY
  
  -- Search nodes by name and description (enhanced with better weighting)
  SELECT 
    n.id,
    n.name,
    n.description,
    CASE 
      -- Boost exact name matches
      WHEN LOWER(n.name) = LOWER(search_query) THEN 1.0
      -- Boost partial name matches
      WHEN LOWER(n.name) LIKE '%' || LOWER(search_query) || '%' THEN GREATEST(
        similarity(n.name, search_query) * 0.95,
        similarity(COALESCE(n.description, ''), search_query) * 0.8
      )
      -- Standard trigram similarity with name priority
      ELSE GREATEST(
        similarity(n.name, search_query) * 0.9,
        similarity(COALESCE(n.description, ''), search_query) * 0.7
      )
    END as score,
    'node'::TEXT
  FROM public.nodes n
  WHERE n.project_id = project_uuid
    AND (
      n.name % search_query OR 
      COALESCE(n.description, '') % search_query OR
      LOWER(n.name) LIKE '%' || LOWER(search_query) || '%' OR
      LOWER(COALESCE(n.description, '')) LIKE '%' || LOWER(search_query) || '%'
    )
    AND GREATEST(
      similarity(n.name, search_query),
      similarity(COALESCE(n.description, ''), search_query)
    ) > 0.1
  
  UNION ALL
  
  -- Search through keywords (enhanced with better weighting)
  SELECT DISTINCT
    n.id,
    n.name || ' (via keyword: ' || k.text || ')' as name,
    n.description,
    CASE 
      -- Boost exact keyword matches
      WHEN LOWER(k.text) = LOWER(search_query) THEN 1.0
      -- Boost partial word matches in keywords
      WHEN LOWER(k.text) LIKE '%' || LOWER(search_query) || '%' THEN similarity(k.text, search_query) * 0.9
      -- Standard trigram similarity
      ELSE similarity(k.text, search_query) * 0.85
    END::REAL as score,
    'keyword'::TEXT
  FROM public.nodes n
  JOIN public.node_keywords nk ON n.id = nk.node_id
  JOIN public.keywords k ON nk.keyword_id = k.id
  WHERE n.project_id = project_uuid
    AND (k.text % search_query OR LOWER(k.text) LIKE '%' || LOWER(search_query) || '%')
    AND similarity(k.text, search_query) > 0.1
  
  UNION ALL
  
  -- Search through categories (enhanced with better weighting)
  SELECT DISTINCT
    n.id,
    n.name || ' (via category: ' || kc.name || ')' as name,
    n.description,
    CASE 
      -- Boost exact category matches
      WHEN LOWER(kc.name) = LOWER(search_query) THEN 1.0
      -- Boost partial word matches in categories
      WHEN LOWER(kc.name) LIKE '%' || LOWER(search_query) || '%' THEN similarity(kc.name, search_query) * 0.95
      -- Standard trigram similarity with higher weight for categories
      ELSE similarity(kc.name, search_query) * 0.9
    END as score,
    'category'::TEXT
  FROM public.nodes n
  JOIN public.node_categories nc ON n.id = nc.node_id
  JOIN public.keyword_categories kc ON nc.category_id = kc.id
  WHERE n.project_id = project_uuid
    AND (kc.name % search_query OR LOWER(kc.name) LIKE '%' || LOWER(search_query) || '%')
    AND similarity(kc.name, search_query) > 0.15 -- Better threshold
  
  ORDER BY similarity_score DESC
  LIMIT max_results;
END;
$$ LANGUAGE plpgsql;

-- Network-aware search (uses your connections)
CREATE OR REPLACE FUNCTION search_with_connections(
  search_query TEXT,
  project_uuid UUID,
  include_connected BOOLEAN DEFAULT TRUE,
  max_results INTEGER DEFAULT 20
)
RETURNS TABLE(
  result_id UUID,
  result_name TEXT,
  result_description TEXT,
  similarity_score REAL,
  result_type TEXT,
  connection_path TEXT
) AS $$
BEGIN
  RETURN QUERY
  
  WITH direct_matches AS (
    -- Direct matches from main search
    SELECT * FROM search_typingbulb(search_query, project_uuid, max_results)
  ),
  
  connected_matches AS (
    -- Find nodes connected to direct matches
    SELECT DISTINCT
      target.id,
      target.name,
      target.description,
      dm.similarity_score * c.weight * 0.7 as score, -- Weighted by connection
      'connected'::TEXT as type,
      source.name || ' → ' || target.name as path
    FROM direct_matches dm
    JOIN public.connections c ON dm.result_id = c.from_node_id
    JOIN public.nodes target ON c.to_node_id = target.id
    JOIN public.nodes source ON c.from_node_id = source.id
    WHERE target.project_id = project_uuid
      AND include_connected = TRUE
      AND target.id NOT IN (SELECT result_id FROM direct_matches)
  )
  
  SELECT 
    result_id, result_name, result_description, 
    similarity_score, result_type, 
    result_name as connection_path
  FROM direct_matches
  
  UNION ALL
  
  SELECT * FROM connected_matches
  
  ORDER BY similarity_score DESC
  LIMIT max_results;
END;
$$ LANGUAGE plpgsql;
