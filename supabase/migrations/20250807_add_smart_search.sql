-- Add smart search capabilities to TypingBulb
-- This leverages PostgreSQL's built-in full-text search + your network structure

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS pg_trgm;
CREATE EXTENSION IF NOT EXISTS unaccent;

-- Add search vector column to nodes
ALTER TABLE public.nodes ADD COLUMN IF NOT EXISTS search_vector tsvector;

-- Create search index for fast lookups
CREATE INDEX IF NOT EXISTS idx_nodes_search_vector ON public.nodes USING GIN(search_vector);
CREATE INDEX IF NOT EXISTS idx_nodes_name_trgm ON public.nodes USING GIN(name gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_nodes_description_trgm ON public.nodes USING GIN(description gin_trgm_ops);

-- Function to update search vector
CREATE OR REPLACE FUNCTION update_node_search_vector()
RETURNS TRIGGER AS $$
BEGIN
  NEW.search_vector := setweight(to_tsvector('english', COALESCE(NEW.name, '')), 'A') ||
                       setweight(to_tsvector('english', COALESCE(NEW.description, '')), 'B');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to automatically update search vector
DROP TRIGGER IF EXISTS trigger_update_node_search_vector ON public.nodes;
CREATE TRIGGER trigger_update_node_search_vector
  BEFORE INSERT OR UPDATE ON public.nodes
  FOR EACH ROW EXECUTE FUNCTION update_node_search_vector();

-- Update existing nodes with search vectors
UPDATE public.nodes SET search_vector = 
  setweight(to_tsvector('english', COALESCE(name, '')), 'A') ||
  setweight(to_tsvector('english', COALESCE(description, '')), 'B');

-- Smart search function that leverages your network structure
CREATE OR REPLACE FUNCTION smart_search_nodes(
  search_query TEXT,
  project_uuid UUID,
  max_results INTEGER DEFAULT 20,
  include_connected BOOLEAN DEFAULT TRUE
)
RETURNS TABLE(
  node_id UUID,
  node_name TEXT,
  node_description TEXT,
  relevance_score REAL,
  search_type TEXT,
  connection_path TEXT[]
) AS $$
DECLARE
  query_ts tsquery;
BEGIN
  -- Convert search query to tsquery
  query_ts := plainto_tsquery('english', search_query);
  
  RETURN QUERY
  WITH direct_matches AS (
    -- Direct full-text search matches
    SELECT 
      n.id,
      n.name,
      n.description,
      ts_rank_cd(n.search_vector, query_ts) as score,
      'direct'::TEXT as type,
      ARRAY[n.name] as path
    FROM public.nodes n
    WHERE n.project_id = project_uuid
      AND n.search_vector @@ query_ts
  ),
  
  fuzzy_matches AS (
    -- Fuzzy matches for typos and variations
    SELECT 
      n.id,
      n.name,
      n.description,
      GREATEST(
        similarity(n.name, search_query),
        similarity(COALESCE(n.description, ''), search_query)
      ) * 0.8 as score,
      'fuzzy'::TEXT as type,
      ARRAY[n.name] as path
    FROM public.nodes n
    WHERE n.project_id = project_uuid
      AND (n.name % search_query OR COALESCE(n.description, '') % search_query)
      AND n.id NOT IN (SELECT id FROM direct_matches)
  ),
  
  connected_matches AS (
    -- Network-connected matches (your competitive advantage!)
    SELECT DISTINCT
      target.id,
      target.name,
      target.description,
      dm.score * 0.6 as score,
      'connected'::TEXT as type,
      ARRAY[source.name, target.name] as path
    FROM direct_matches dm
    JOIN public.connections c ON dm.id = c.source_id
    JOIN public.nodes target ON c.target_id = target.id
    JOIN public.nodes source ON c.source_id = source.id
    WHERE include_connected = TRUE
      AND target.project_id = project_uuid
      AND target.id NOT IN (SELECT id FROM direct_matches)
      AND target.id NOT IN (SELECT id FROM fuzzy_matches)
  )
  
  SELECT * FROM (
    SELECT * FROM direct_matches
    UNION ALL
    SELECT * FROM fuzzy_matches
    UNION ALL  
    SELECT * FROM connected_matches
  ) combined
  ORDER BY score DESC
  LIMIT max_results;
END;
$$ LANGUAGE plpgsql;

-- Function for keyword-based search (leveraging your keywords table)
CREATE OR REPLACE FUNCTION search_by_keywords(
  search_terms TEXT[],
  project_uuid UUID,
  max_results INTEGER DEFAULT 20
)
RETURNS TABLE(
  node_id UUID,
  node_name TEXT,
  matching_keywords TEXT[],
  keyword_count INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    n.id,
    n.name,
    array_agg(k.name) as keywords,
    count(k.id)::INTEGER as keyword_count
  FROM public.nodes n
  JOIN public.node_keywords nk ON n.id = nk.node_id
  JOIN public.keywords k ON nk.keyword_id = k.id
  WHERE n.project_id = project_uuid
    AND k.name = ANY(search_terms)
  GROUP BY n.id, n.name
  ORDER BY keyword_count DESC, n.name
  LIMIT max_results;
END;
$$ LANGUAGE plpgsql;

-- Financial-specific search function
CREATE OR REPLACE FUNCTION financial_search(
  company_name TEXT,
  metric_type TEXT DEFAULT NULL, -- 'revenue', 'profit', 'growth', etc.
  project_uuid UUID DEFAULT NULL
)
RETURNS TABLE(
  node_id UUID,
  node_name TEXT,
  node_description TEXT,
  relevance_score REAL
) AS $$
DECLARE
  search_terms TEXT;
BEGIN
  -- Build search terms based on financial context
  search_terms := company_name;
  
  IF metric_type IS NOT NULL THEN
    search_terms := search_terms || ' ' || 
      CASE metric_type
        WHEN 'revenue' THEN 'revenue sales income earnings'
        WHEN 'profit' THEN 'profit margin earnings net income'
        WHEN 'growth' THEN 'growth increase expansion'
        WHEN 'competition' THEN 'competitor competitive market share'
        ELSE metric_type
      END;
  END IF;
  
  RETURN QUERY
  SELECT * FROM smart_search_nodes(search_terms, project_uuid, 20, TRUE);
END;
$$ LANGUAGE plpgsql;
