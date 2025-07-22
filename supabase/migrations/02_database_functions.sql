-- TypingBulb 6.0 - Database Functions for Performance
-- Optimized functions for common operations

-- =====================================================
-- KEYWORD SEARCH FUNCTION
-- =====================================================
CREATE OR REPLACE FUNCTION search_keywords(
  p_project_id UUID,
  p_search_term TEXT,
  p_category_id UUID DEFAULT NULL,
  p_limit INTEGER DEFAULT 50,
  p_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
  keyword_id UUID,
  keyword_text TEXT,
  keyword_description TEXT,
  category_id UUID,
  category_name TEXT,
  category_color TEXT,
  usage_count INTEGER,
  node_count BIGINT,
  rank REAL
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    k.id,
    k.text,
    k.description,
    k.category_id,
    c.name,
    c.color,
    k.usage_count,
    COUNT(nk.node_id) as node_count,
    ts_rank(k.search_vector, plainto_tsquery('english', p_search_term)) as rank
  FROM keywords k
  JOIN keyword_categories c ON k.category_id = c.id
  LEFT JOIN node_keywords nk ON k.id = nk.keyword_id
  WHERE k.project_id = p_project_id
    AND (p_category_id IS NULL OR k.category_id = p_category_id)
    AND (
      p_search_term = '' OR 
      k.search_vector @@ plainto_tsquery('english', p_search_term) OR
      k.text ILIKE '%' || p_search_term || '%'
    )
  GROUP BY k.id, k.text, k.description, k.category_id, c.name, c.color, k.usage_count, k.search_vector
  ORDER BY 
    CASE WHEN p_search_term = '' THEN k.usage_count ELSE ts_rank(k.search_vector, plainto_tsquery('english', p_search_term)) END DESC,
    k.usage_count DESC,
    k.text
  LIMIT p_limit OFFSET p_offset;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- CATEGORY SEARCH FUNCTION
-- =====================================================
CREATE OR REPLACE FUNCTION search_categories(
  p_project_id UUID,
  p_search_term TEXT,
  p_include_keywords BOOLEAN DEFAULT TRUE,
  p_limit INTEGER DEFAULT 50,
  p_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
  category_id UUID,
  category_name TEXT,
  category_description TEXT,
  category_color TEXT,
  keyword_count INTEGER,
  usage_count INTEGER,
  parent_name TEXT,
  gics_sector TEXT,
  match_type TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    c.id,
    c.name,
    c.description,
    c.color,
    c.keyword_count,
    c.usage_count,
    p.name as parent_name,
    c.gics_sector,
    CASE 
      WHEN c.name ILIKE '%' || p_search_term || '%' THEN 'name'
      WHEN c.description ILIKE '%' || p_search_term || '%' THEN 'description'
      WHEN c.gics_sector ILIKE '%' || p_search_term || '%' THEN 'gics_sector'
      ELSE 'keyword'
    END as match_type
  FROM keyword_categories c
  LEFT JOIN keyword_categories p ON c.parent_id = p.id
  WHERE c.project_id = p_project_id
    AND (
      p_search_term = '' OR
      c.name ILIKE '%' || p_search_term || '%' OR
      c.description ILIKE '%' || p_search_term || '%' OR
      c.gics_sector ILIKE '%' || p_search_term || '%' OR
      (p_include_keywords AND EXISTS (
        SELECT 1 FROM keywords k 
        WHERE k.category_id = c.id 
        AND k.search_vector @@ plainto_tsquery('english', p_search_term)
      ))
    )
  ORDER BY 
    CASE 
      WHEN c.name ILIKE p_search_term || '%' THEN 1
      WHEN c.name ILIKE '%' || p_search_term || '%' THEN 2
      WHEN c.description ILIKE '%' || p_search_term || '%' THEN 3
      ELSE 4
    END,
    c.usage_count DESC,
    c.name
  LIMIT p_limit OFFSET p_offset;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- NODE ACTIVATION FUNCTION
-- =====================================================
CREATE OR REPLACE FUNCTION activate_nodes_by_keyword(
  p_project_id UUID,
  p_keyword TEXT,
  p_activation_mode TEXT DEFAULT 'multiple',
  p_user_id UUID DEFAULT NULL
)
RETURNS TABLE (
  activated_node_ids UUID[],
  total_nodes_activated INTEGER,
  total_connections_activated INTEGER,
  processing_time_ms INTEGER
) AS $$
DECLARE
  start_time TIMESTAMP;
  end_time TIMESTAMP;
  activated_nodes UUID[];
  activated_connections INTEGER;
  history_id UUID;
BEGIN
  start_time := clock_timestamp();
  
  -- Reset nodes if single mode
  IF p_activation_mode = 'single' THEN
    UPDATE nodes 
    SET activated = FALSE, activation_strength = 0 
    WHERE project_id = p_project_id;
  END IF;
  
  -- Find and activate matching nodes
  WITH matching_nodes AS (
    SELECT DISTINCT n.id
    FROM nodes n
    JOIN node_keywords nk ON n.id = nk.node_id
    JOIN keywords k ON nk.keyword_id = k.id
    WHERE n.project_id = p_project_id
      AND (
        k.text ILIKE p_keyword OR
        k.search_vector @@ plainto_tsquery('english', p_keyword)
      )
  ),
  category_matching_nodes AS (
    SELECT DISTINCT n.id
    FROM nodes n
    JOIN node_categories nc ON n.id = nc.node_id
    JOIN keyword_categories cat ON nc.category_id = cat.id
    JOIN keywords k ON k.category_id = cat.id
    WHERE n.project_id = p_project_id
      AND (
        k.text ILIKE p_keyword OR
        k.search_vector @@ plainto_tsquery('english', p_keyword)
      )
  ),
  all_matching AS (
    SELECT id FROM matching_nodes
    UNION
    SELECT id FROM category_matching_nodes
  )
  UPDATE nodes 
  SET 
    activated = TRUE,
    activation_strength = LEAST(activation_strength + 0.3, 1.0),
    last_activated = now()
  WHERE id IN (SELECT id FROM all_matching)
  RETURNING ARRAY_AGG(id);
  
  GET DIAGNOSTICS activated_nodes = ROW_COUNT;
  
  -- Activate connections based on weights
  WITH activated_connections_cte AS (
    UPDATE connections 
    SET activated = TRUE
    WHERE project_id = p_project_id
      AND weight >= 0.5
      AND (
        from_node_id IN (SELECT unnest(activated_node_ids)) OR
        to_node_id IN (SELECT unnest(activated_node_ids))
      )
    RETURNING id
  )
  SELECT COUNT(*) INTO activated_connections FROM activated_connections_cte;
  
  -- Update keyword usage
  UPDATE keywords 
  SET 
    usage_count = usage_count + 1,
    last_used = now()
  WHERE project_id = p_project_id
    AND (
      text ILIKE p_keyword OR
      search_vector @@ plainto_tsquery('english', p_keyword)
    );
  
  end_time := clock_timestamp();
  
  -- Log activation history
  INSERT INTO activation_history (
    project_id, keyword, activated_nodes, activation_mode,
    processing_time_ms, nodes_activated, connections_activated, user_id
  ) VALUES (
    p_project_id, p_keyword, activated_node_ids, p_activation_mode,
    EXTRACT(MILLISECONDS FROM (end_time - start_time))::INTEGER,
    array_length(activated_node_ids, 1), activated_connections, p_user_id
  ) RETURNING id INTO history_id;
  
  RETURN QUERY SELECT 
    activated_node_ids,
    array_length(activated_node_ids, 1)::INTEGER,
    activated_connections,
    EXTRACT(MILLISECONDS FROM (end_time - start_time))::INTEGER;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- BATCH IMPORT FUNCTION
-- =====================================================
CREATE OR REPLACE FUNCTION batch_import_gics_data(
  p_project_id UUID,
  p_categories JSONB,
  p_keywords JSONB,
  p_user_id UUID DEFAULT NULL
)
RETURNS TABLE (
  categories_imported INTEGER,
  keywords_imported INTEGER,
  processing_time_ms INTEGER,
  success BOOLEAN,
  error_message TEXT
) AS $$
DECLARE
  start_time TIMESTAMP;
  end_time TIMESTAMP;
  cat_count INTEGER := 0;
  key_count INTEGER := 0;
  error_msg TEXT := NULL;
BEGIN
  start_time := clock_timestamp();
  
  BEGIN
    -- Import categories
    INSERT INTO keyword_categories (
      id, project_id, name, description, color, 
      gics_sector, gics_industry_group, gics_industry, gics_sub_industry, gics_code
    )
    SELECT 
      (cat->>'id')::UUID,
      p_project_id,
      cat->>'name',
      cat->>'description',
      COALESCE(cat->>'color', '#10B981'),
      cat->>'gics_sector',
      cat->>'gics_industry_group',
      cat->>'gics_industry',
      cat->>'gics_sub_industry',
      cat->>'gics_code'
    FROM jsonb_array_elements(p_categories) AS cat
    ON CONFLICT (project_id, name) DO UPDATE SET
      description = EXCLUDED.description,
      gics_sector = EXCLUDED.gics_sector,
      gics_industry_group = EXCLUDED.gics_industry_group,
      gics_industry = EXCLUDED.gics_industry,
      gics_sub_industry = EXCLUDED.gics_sub_industry,
      gics_code = EXCLUDED.gics_code,
      updated_at = now();
    
    GET DIAGNOSTICS cat_count = ROW_COUNT;
    
    -- Import keywords
    INSERT INTO keywords (
      id, project_id, category_id, text, description
    )
    SELECT 
      (kw->>'id')::UUID,
      p_project_id,
      (kw->>'categoryId')::UUID,
      kw->>'text',
      kw->>'description'
    FROM jsonb_array_elements(p_keywords) AS kw
    ON CONFLICT (project_id, category_id, text) DO UPDATE SET
      description = EXCLUDED.description,
      updated_at = now();
    
    GET DIAGNOSTICS key_count = ROW_COUNT;
    
    -- Update category keyword counts
    UPDATE keyword_categories 
    SET keyword_count = (
      SELECT COUNT(*) FROM keywords k WHERE k.category_id = keyword_categories.id
    )
    WHERE project_id = p_project_id;
    
    -- Update project metadata
    UPDATE projects_v2 
    SET 
      total_categories = (SELECT COUNT(*) FROM keyword_categories WHERE project_id = p_project_id),
      total_keywords = (SELECT COUNT(*) FROM keywords WHERE project_id = p_project_id),
      updated_at = now()
    WHERE id = p_project_id;
    
    end_time := clock_timestamp();
    
    RETURN QUERY SELECT 
      cat_count,
      key_count,
      EXTRACT(MILLISECONDS FROM (end_time - start_time))::INTEGER,
      TRUE,
      NULL::TEXT;
      
  EXCEPTION WHEN OTHERS THEN
    error_msg := SQLERRM;
    end_time := clock_timestamp();
    
    RETURN QUERY SELECT 
      0,
      0,
      EXTRACT(MILLISECONDS FROM (end_time - start_time))::INTEGER,
      FALSE,
      error_msg;
  END;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- PROJECT ANALYTICS FUNCTION
-- =====================================================
CREATE OR REPLACE FUNCTION get_project_analytics(
  p_project_id UUID,
  p_days_back INTEGER DEFAULT 30
)
RETURNS TABLE (
  total_nodes INTEGER,
  total_keywords INTEGER,
  total_categories INTEGER,
  total_connections INTEGER,
  total_activations BIGINT,
  avg_activation_time NUMERIC,
  most_used_keywords JSONB,
  activation_trend JSONB,
  layer_distribution JSONB,
  category_distribution JSONB
) AS $$
DECLARE
  cutoff_date TIMESTAMP := now() - (p_days_back || ' days')::INTERVAL;
BEGIN
  RETURN QUERY
  WITH stats AS (
    SELECT 
      (SELECT COUNT(*) FROM nodes WHERE project_id = p_project_id) as node_count,
      (SELECT COUNT(*) FROM keywords WHERE project_id = p_project_id) as keyword_count,
      (SELECT COUNT(*) FROM keyword_categories WHERE project_id = p_project_id) as category_count,
      (SELECT COUNT(*) FROM connections WHERE project_id = p_project_id) as connection_count
  ),
  activation_stats AS (
    SELECT 
      COUNT(*) as activation_count,
      AVG(processing_time_ms) as avg_time
    FROM activation_history 
    WHERE project_id = p_project_id AND created_at >= cutoff_date
  ),
  top_keywords AS (
    SELECT jsonb_agg(
      jsonb_build_object(
        'keyword', keyword,
        'count', cnt
      ) ORDER BY cnt DESC
    ) as keywords
    FROM (
      SELECT keyword, COUNT(*) as cnt
      FROM activation_history 
      WHERE project_id = p_project_id AND created_at >= cutoff_date
      GROUP BY keyword
      ORDER BY cnt DESC
      LIMIT 10
    ) t
  ),
  daily_activations AS (
    SELECT jsonb_agg(
      jsonb_build_object(
        'date', date_trunc('day', created_at),
        'count', cnt
      ) ORDER BY date_trunc('day', created_at)
    ) as trend
    FROM (
      SELECT date_trunc('day', created_at), COUNT(*) as cnt
      FROM activation_history 
      WHERE project_id = p_project_id AND created_at >= cutoff_date
      GROUP BY date_trunc('day', created_at)
    ) t
  ),
  layer_stats AS (
    SELECT jsonb_agg(
      jsonb_build_object(
        'layer', l.name,
        'count', COALESCE(node_counts.cnt, 0)
      )
    ) as layers
    FROM layers l
    LEFT JOIN (
      SELECT layer_id, COUNT(*) as cnt
      FROM nodes 
      WHERE project_id = p_project_id
      GROUP BY layer_id
    ) node_counts ON l.id = node_counts.layer_id
    WHERE l.project_id = p_project_id
  ),
  category_stats AS (
    SELECT jsonb_agg(
      jsonb_build_object(
        'category', c.name,
        'keyword_count', c.keyword_count,
        'usage_count', c.usage_count
      ) ORDER BY c.usage_count DESC
    ) as categories
    FROM keyword_categories c
    WHERE c.project_id = p_project_id
    LIMIT 20
  )
  SELECT 
    s.node_count::INTEGER,
    s.keyword_count::INTEGER,
    s.category_count::INTEGER,
    s.connection_count::INTEGER,
    COALESCE(a.activation_count, 0),
    COALESCE(a.avg_time, 0),
    COALESCE(tk.keywords, '[]'::jsonb),
    COALESCE(da.trend, '[]'::jsonb),
    COALESCE(ls.layers, '[]'::jsonb),
    COALESCE(cs.categories, '[]'::jsonb)
  FROM stats s
  CROSS JOIN activation_stats a
  CROSS JOIN top_keywords tk
  CROSS JOIN daily_activations da
  CROSS JOIN layer_stats ls
  CROSS JOIN category_stats cs;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- CLEANUP FUNCTION
-- =====================================================
CREATE OR REPLACE FUNCTION cleanup_old_activation_history(
  p_days_to_keep INTEGER DEFAULT 90
)
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM activation_history 
  WHERE created_at < now() - (p_days_to_keep || ' days')::INTERVAL;
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- MIGRATION HELPER FUNCTION
-- =====================================================
CREATE OR REPLACE FUNCTION migrate_legacy_project(
  p_legacy_project_id UUID
)
RETURNS TABLE (
  success BOOLEAN,
  new_project_id UUID,
  nodes_migrated INTEGER,
  keywords_migrated INTEGER,
  categories_migrated INTEGER,
  error_message TEXT
) AS $$
DECLARE
  new_id UUID;
  legacy_data RECORD;
  node_count INTEGER := 0;
  keyword_count INTEGER := 0;
  category_count INTEGER := 0;
  error_msg TEXT := NULL;
BEGIN
  BEGIN
    -- Get legacy project data
    SELECT * INTO legacy_data FROM projects WHERE id = p_legacy_project_id;
    
    IF NOT FOUND THEN
      RETURN QUERY SELECT FALSE, NULL::UUID, 0, 0, 0, 'Legacy project not found';
      RETURN;
    END IF;
    
    -- Create new project
    INSERT INTO projects_v2 (user_id, name, description)
    VALUES (legacy_data.user_id, legacy_data.name, COALESCE(legacy_data.description, ''))
    RETURNING id INTO new_id;
    
    -- Migrate categories from settings
    INSERT INTO keyword_categories (project_id, name, color, description)
    SELECT 
      new_id,
      cat->>'name',
      COALESCE(cat->>'color', '#10B981'),
      cat->>'description'
    FROM jsonb_array_elements(legacy_data.settings->'keywordCategories') AS cat;
    
    GET DIAGNOSTICS category_count = ROW_COUNT;
    
    -- Migrate keywords from settings
    INSERT INTO keywords (project_id, category_id, text, description, usage_count)
    SELECT 
      new_id,
      kc.id,
      kw->>'text',
      kw->>'description',
      COALESCE((kw->>'usageCount')::INTEGER, 0)
    FROM jsonb_array_elements(legacy_data.settings->'keywords') AS kw
    JOIN keyword_categories kc ON kc.project_id = new_id AND kc.name = (kw->>'categoryId');
    
    GET DIAGNOSTICS keyword_count = ROW_COUNT;
    
    -- Create default layers
    INSERT INTO layers (project_id, name, position, color)
    VALUES 
      (new_id, 'Input', 0, '#3B82F6'),
      (new_id, 'Hidden', 1, '#10B981'),
      (new_id, 'Output', 2, '#F59E0B');
    
    -- Migrate nodes from network_state
    INSERT INTO nodes (project_id, layer_id, name, x, y, activated, activation_strength, last_activated)
    SELECT 
      new_id,
      l.id,
      node->>'name',
      COALESCE((node->>'x')::FLOAT, 0),
      COALESCE((node->>'y')::FLOAT, 0),
      COALESCE((node->>'activated')::BOOLEAN, FALSE),
      COALESCE((node->>'activationStrength')::FLOAT, 0),
      CASE WHEN node->>'lastActivated' IS NOT NULL 
           THEN (node->>'lastActivated')::TIMESTAMP 
           ELSE NULL END
    FROM jsonb_array_elements(legacy_data.network_state->'nodes') AS node
    JOIN layers l ON l.project_id = new_id 
      AND l.position = COALESCE((node->>'layer')::INTEGER, 0);
    
    GET DIAGNOSTICS node_count = ROW_COUNT;
    
    RETURN QUERY SELECT TRUE, new_id, node_count, keyword_count, category_count, NULL::TEXT;
    
  EXCEPTION WHEN OTHERS THEN
    error_msg := SQLERRM;
    RETURN QUERY SELECT FALSE, NULL::UUID, 0, 0, 0, error_msg;
  END;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- =====================================================
-- GRANT PERMISSIONS
-- =====================================================

-- Grant execute permissions to authenticated users
GRANT EXECUTE ON FUNCTION search_keywords TO authenticated;
GRANT EXECUTE ON FUNCTION search_categories TO authenticated;
GRANT EXECUTE ON FUNCTION activate_nodes_by_keyword TO authenticated;
GRANT EXECUTE ON FUNCTION batch_import_gics_data TO authenticated;
GRANT EXECUTE ON FUNCTION get_project_analytics TO authenticated;
GRANT EXECUTE ON FUNCTION cleanup_old_activation_history TO authenticated;
GRANT EXECUTE ON FUNCTION migrate_legacy_project TO authenticated;

-- =====================================================
-- FUNCTION COMMENTS
-- =====================================================

COMMENT ON FUNCTION search_keywords IS 'Full-text search for keywords with category filtering and ranking';
COMMENT ON FUNCTION search_categories IS 'Search categories by name, description, GICS data, and associated keywords';
COMMENT ON FUNCTION activate_nodes_by_keyword IS 'Activate nodes based on keyword matching with performance tracking';
COMMENT ON FUNCTION batch_import_gics_data IS 'Efficiently import large datasets of categories and keywords';
COMMENT ON FUNCTION get_project_analytics IS 'Comprehensive analytics for project usage and performance';
COMMENT ON FUNCTION cleanup_old_activation_history IS 'Maintenance function to remove old activation records';
COMMENT ON FUNCTION migrate_legacy_project IS 'Migrate projects from old JSONB format to normalized schema';
