-- TypingBulb 6.0 - Normalized Database Schema
-- This migration creates a normalized schema for better performance and scalability

-- =====================================================
-- PROJECTS TABLE (Enhanced)
-- =====================================================
CREATE TABLE IF NOT EXISTS public.projects_v2 (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  is_public BOOLEAN DEFAULT FALSE NOT NULL,
  version INTEGER DEFAULT 2 NOT NULL, -- Schema version for migrations
  
  -- Metadata
  total_nodes INTEGER DEFAULT 0,
  total_keywords INTEGER DEFAULT 0,
  total_categories INTEGER DEFAULT 0,
  last_activated TIMESTAMP WITH TIME ZONE
);

-- =====================================================
-- LAYERS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS public.layers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects_v2(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  position INTEGER NOT NULL,
  color TEXT NOT NULL DEFAULT '#3B82F6',
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  
  -- Constraints
  UNIQUE(project_id, position),
  UNIQUE(project_id, name)
);

-- =====================================================
-- KEYWORD CATEGORIES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS public.keyword_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects_v2(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT '#10B981',
  description TEXT,
  parent_id UUID REFERENCES public.keyword_categories(id) ON DELETE SET NULL,
  
  -- GICS specific fields
  gics_sector TEXT,
  gics_industry_group TEXT,
  gics_industry TEXT,
  gics_sub_industry TEXT,
  gics_code TEXT,
  
  -- Metadata
  keyword_count INTEGER DEFAULT 0,
  usage_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  
  -- Constraints
  UNIQUE(project_id, name),
  CHECK (id != parent_id) -- Prevent self-reference
);

-- =====================================================
-- KEYWORDS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS public.keywords (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects_v2(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.keyword_categories(id) ON DELETE CASCADE,
  text TEXT NOT NULL,
  description TEXT,
  usage_count INTEGER DEFAULT 0,
  
  -- Search optimization
  search_vector tsvector,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  last_used TIMESTAMP WITH TIME ZONE,
  
  -- Constraints
  UNIQUE(project_id, category_id, text)
);

-- =====================================================
-- NODES TABLE
-- =====================================================
-- Drop existing nodes table if it has incompatible schema
DO $$
BEGIN
  -- Check if nodes table exists with wrong layer_id type
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'nodes' 
    AND column_name = 'layer_id' 
    AND data_type = 'text'
  ) THEN
    DROP TABLE IF EXISTS public.nodes CASCADE;
    RAISE NOTICE 'Dropped existing nodes table with incompatible schema';
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.nodes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects_v2(id) ON DELETE CASCADE,
  layer_id UUID NOT NULL REFERENCES public.layers(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  
  -- Position
  x FLOAT NOT NULL DEFAULT 0,
  y FLOAT NOT NULL DEFAULT 0,
  
  -- Activation state
  activated BOOLEAN DEFAULT FALSE,
  activation_strength FLOAT DEFAULT 0 CHECK (activation_strength >= 0 AND activation_strength <= 1),
  last_activated TIMESTAMP WITH TIME ZONE,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  
  -- Constraints
  UNIQUE(project_id, name)
);

-- =====================================================
-- NODE KEYWORDS (Many-to-Many)
-- =====================================================
CREATE TABLE IF NOT EXISTS public.node_keywords (
  node_id UUID NOT NULL REFERENCES public.nodes(id) ON DELETE CASCADE,
  keyword_id UUID NOT NULL REFERENCES public.keywords(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  
  PRIMARY KEY (node_id, keyword_id)
);

-- =====================================================
-- NODE CATEGORIES (Many-to-Many)
-- =====================================================
CREATE TABLE IF NOT EXISTS public.node_categories (
  node_id UUID NOT NULL REFERENCES public.nodes(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.keyword_categories(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  
  PRIMARY KEY (node_id, category_id)
);

-- =====================================================
-- CONNECTIONS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS public.connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects_v2(id) ON DELETE CASCADE,
  from_node_id UUID NOT NULL REFERENCES public.nodes(id) ON DELETE CASCADE,
  to_node_id UUID NOT NULL REFERENCES public.nodes(id) ON DELETE CASCADE,
  weight FLOAT NOT NULL DEFAULT 0.5 CHECK (weight >= 0 AND weight <= 1),
  activated BOOLEAN DEFAULT FALSE,
  
  -- Category-specific activation
  activates_on_categories UUID[] DEFAULT '{}',
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  
  -- Constraints
  UNIQUE(project_id, from_node_id, to_node_id),
  CHECK (from_node_id != to_node_id) -- Prevent self-connections
);

-- =====================================================
-- SCENARIOS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS public.scenarios (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects_v2(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  keywords TEXT[] DEFAULT '{}',
  expected_nodes UUID[] DEFAULT '{}',
  
  -- Results
  last_run TIMESTAMP WITH TIME ZONE,
  success_rate FLOAT,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  
  -- Constraints
  UNIQUE(project_id, name)
);

-- =====================================================
-- ACTIVATION HISTORY TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS public.activation_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects_v2(id) ON DELETE CASCADE,
  scenario_id UUID REFERENCES public.scenarios(id) ON DELETE SET NULL,
  
  -- Activation details
  keyword TEXT NOT NULL,
  activated_nodes UUID[] DEFAULT '{}',
  activation_mode TEXT NOT NULL DEFAULT 'multiple' CHECK (activation_mode IN ('single', 'multiple')),
  
  -- Performance metrics
  processing_time_ms INTEGER,
  nodes_activated INTEGER DEFAULT 0,
  connections_activated INTEGER DEFAULT 0,
  
  -- Metadata
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now() NOT NULL,
  user_id UUID REFERENCES public.users(id) ON DELETE SET NULL
);

-- =====================================================
-- INDEXES FOR PERFORMANCE
-- =====================================================

-- Projects indexes
CREATE INDEX IF NOT EXISTS idx_projects_v2_user_id ON public.projects_v2(user_id);
CREATE INDEX IF NOT EXISTS idx_projects_v2_updated_at ON public.projects_v2(updated_at DESC);

-- Layers indexes
CREATE INDEX IF NOT EXISTS idx_layers_project_id ON public.layers(project_id);
CREATE INDEX IF NOT EXISTS idx_layers_position ON public.layers(project_id, position);

-- Categories indexes
CREATE INDEX IF NOT EXISTS idx_keyword_categories_project_id ON public.keyword_categories(project_id);
CREATE INDEX IF NOT EXISTS idx_keyword_categories_parent_id ON public.keyword_categories(parent_id);
CREATE INDEX IF NOT EXISTS idx_keyword_categories_gics_code ON public.keyword_categories(gics_code);

-- Keywords indexes
CREATE INDEX IF NOT EXISTS idx_keywords_project_id ON public.keywords(project_id);
CREATE INDEX IF NOT EXISTS idx_keywords_category_id ON public.keywords(category_id);
CREATE INDEX IF NOT EXISTS idx_keywords_text ON public.keywords(project_id, text);
CREATE INDEX IF NOT EXISTS idx_keywords_usage_count ON public.keywords(usage_count DESC);
CREATE INDEX IF NOT EXISTS idx_keywords_search_vector ON public.keywords USING gin(search_vector);

-- Nodes indexes
CREATE INDEX IF NOT EXISTS idx_nodes_project_id ON public.nodes(project_id);
CREATE INDEX IF NOT EXISTS idx_nodes_layer_id ON public.nodes(layer_id);
CREATE INDEX IF NOT EXISTS idx_nodes_activated ON public.nodes(project_id, activated);
CREATE INDEX IF NOT EXISTS idx_nodes_position ON public.nodes(project_id, x, y);

-- Connections indexes
CREATE INDEX IF NOT EXISTS idx_connections_project_id ON public.connections(project_id);
CREATE INDEX IF NOT EXISTS idx_connections_from_node ON public.connections(from_node_id);
CREATE INDEX IF NOT EXISTS idx_connections_to_node ON public.connections(to_node_id);
CREATE INDEX IF NOT EXISTS idx_connections_activated ON public.connections(project_id, activated);

-- Activation history indexes
CREATE INDEX IF NOT EXISTS idx_activation_history_project_id ON public.activation_history(project_id);
CREATE INDEX IF NOT EXISTS idx_activation_history_keyword ON public.activation_history(project_id, keyword);
CREATE INDEX IF NOT EXISTS idx_activation_history_created_at ON public.activation_history(created_at DESC);

-- =====================================================
-- FULL-TEXT SEARCH SETUP
-- =====================================================

-- Update search vector when keywords change
CREATE OR REPLACE FUNCTION update_keyword_search_vector()
RETURNS TRIGGER AS $$
BEGIN
  NEW.search_vector := to_tsvector('english', COALESCE(NEW.text, '') || ' ' || COALESCE(NEW.description, ''));
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS keywords_search_vector_update ON public.keywords;

CREATE TRIGGER keywords_search_vector_update
  BEFORE INSERT OR UPDATE ON public.keywords
  FOR EACH ROW EXECUTE FUNCTION update_keyword_search_vector();

-- =====================================================
-- ROW LEVEL SECURITY
-- =====================================================

-- Enable RLS on all tables
ALTER TABLE public.projects_v2 ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.layers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.keyword_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.keywords ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.node_keywords ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.node_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.scenarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activation_history ENABLE ROW LEVEL SECURITY;

-- Projects policies (drop existing first)
DROP POLICY IF EXISTS "Users can view their own projects" ON public.projects_v2;
CREATE POLICY "Users can view their own projects" ON public.projects_v2
  FOR SELECT USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can view public projects" ON public.projects_v2;
CREATE POLICY "Users can view public projects" ON public.projects_v2
  FOR SELECT USING (is_public = TRUE);

DROP POLICY IF EXISTS "Users can insert their own projects" ON public.projects_v2;
CREATE POLICY "Users can insert their own projects" ON public.projects_v2
  FOR INSERT WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own projects" ON public.projects_v2;
CREATE POLICY "Users can update their own projects" ON public.projects_v2
  FOR UPDATE USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own projects" ON public.projects_v2;
CREATE POLICY "Users can delete their own projects" ON public.projects_v2
  FOR DELETE USING (auth.uid() = user_id);

-- Create policies for tables with direct project_id
DO $$
DECLARE
  table_name TEXT;
  tables TEXT[] := ARRAY[
    'layers', 'keyword_categories', 'keywords', 'nodes', 
    'connections', 'scenarios', 'activation_history'
  ];
BEGIN
  FOREACH table_name IN ARRAY tables
  LOOP
    -- Drop existing policies first
    EXECUTE format('DROP POLICY IF EXISTS "Users can view their own %I" ON public.%I', table_name, table_name);
    EXECUTE format('DROP POLICY IF EXISTS "Users can insert into their own %I" ON public.%I', table_name, table_name);
    EXECUTE format('DROP POLICY IF EXISTS "Users can update their own %I" ON public.%I', table_name, table_name);
    EXECUTE format('DROP POLICY IF EXISTS "Users can delete their own %I" ON public.%I', table_name, table_name);
    
    -- Select policy
    EXECUTE format('
      CREATE POLICY "Users can view their own %I" ON public.%I
        FOR SELECT USING (
          project_id IN (
            SELECT id FROM public.projects_v2 
            WHERE auth.uid() = user_id OR is_public = TRUE
          )
        )', table_name, table_name);
    
    -- Insert policy
    EXECUTE format('
      CREATE POLICY "Users can insert into their own %I" ON public.%I
        FOR INSERT WITH CHECK (
          project_id IN (
            SELECT id FROM public.projects_v2 
            WHERE auth.uid() = user_id
          )
        )', table_name, table_name);
    
    -- Update policy
    EXECUTE format('
      CREATE POLICY "Users can update their own %I" ON public.%I
        FOR UPDATE USING (
          project_id IN (
            SELECT id FROM public.projects_v2 
            WHERE auth.uid() = user_id
          )
        )', table_name, table_name);
    
    -- Delete policy
    EXECUTE format('
      CREATE POLICY "Users can delete their own %I" ON public.%I
        FOR DELETE USING (
          project_id IN (
            SELECT id FROM public.projects_v2 
            WHERE auth.uid() = user_id
          )
        )', table_name, table_name);
  END LOOP;
END $$;

-- =====================================================
-- RLS POLICIES FOR JUNCTION TABLES
-- =====================================================

-- Drop existing junction table policies first
DROP POLICY IF EXISTS "Users can view their own node_keywords" ON public.node_keywords;
DROP POLICY IF EXISTS "Users can insert into their own node_keywords" ON public.node_keywords;
DROP POLICY IF EXISTS "Users can update their own node_keywords" ON public.node_keywords;
DROP POLICY IF EXISTS "Users can delete their own node_keywords" ON public.node_keywords;

DROP POLICY IF EXISTS "Users can view their own node_categories" ON public.node_categories;
DROP POLICY IF EXISTS "Users can insert into their own node_categories" ON public.node_categories;
DROP POLICY IF EXISTS "Users can update their own node_categories" ON public.node_categories;
DROP POLICY IF EXISTS "Users can delete their own node_categories" ON public.node_categories;

-- node_keywords policies (access through nodes)
CREATE POLICY "Users can view their own node_keywords" ON public.node_keywords
  FOR SELECT USING (
    node_id IN (
      SELECT n.id FROM public.nodes n
      JOIN public.projects_v2 p ON n.project_id = p.id
      WHERE p.user_id = auth.uid() OR p.is_public = TRUE
    )
  );

CREATE POLICY "Users can insert into their own node_keywords" ON public.node_keywords
  FOR INSERT WITH CHECK (
    node_id IN (
      SELECT n.id FROM public.nodes n
      JOIN public.projects_v2 p ON n.project_id = p.id
      WHERE p.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update their own node_keywords" ON public.node_keywords
  FOR UPDATE USING (
    node_id IN (
      SELECT n.id FROM public.nodes n
      JOIN public.projects_v2 p ON n.project_id = p.id
      WHERE p.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete their own node_keywords" ON public.node_keywords
  FOR DELETE USING (
    node_id IN (
      SELECT n.id FROM public.nodes n
      JOIN public.projects_v2 p ON n.project_id = p.id
      WHERE p.user_id = auth.uid()
    )
  );

-- node_categories policies (access through nodes)
CREATE POLICY "Users can view their own node_categories" ON public.node_categories
  FOR SELECT USING (
    node_id IN (
      SELECT n.id FROM public.nodes n
      JOIN public.projects_v2 p ON n.project_id = p.id
      WHERE p.user_id = auth.uid() OR p.is_public = TRUE
    )
  );

CREATE POLICY "Users can insert into their own node_categories" ON public.node_categories
  FOR INSERT WITH CHECK (
    node_id IN (
      SELECT n.id FROM public.nodes n
      JOIN public.projects_v2 p ON n.project_id = p.id
      WHERE p.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can update their own node_categories" ON public.node_categories
  FOR UPDATE USING (
    node_id IN (
      SELECT n.id FROM public.nodes n
      JOIN public.projects_v2 p ON n.project_id = p.id
      WHERE p.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can delete their own node_categories" ON public.node_categories
  FOR DELETE USING (
    node_id IN (
      SELECT n.id FROM public.nodes n
      JOIN public.projects_v2 p ON n.project_id = p.id
      WHERE p.user_id = auth.uid()
    )
  );

-- =====================================================
-- UPDATE TRIGGERS
-- =====================================================

-- Function to update timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Add update triggers to all tables with updated_at
DO $$
DECLARE
  table_name TEXT;
  tables TEXT[] := ARRAY[
    'projects_v2', 'layers', 'keyword_categories', 
    'keywords', 'nodes', 'connections', 'scenarios'
  ];
BEGIN
  FOREACH table_name IN ARRAY tables
  LOOP
    -- Drop existing trigger if it exists
    EXECUTE format('DROP TRIGGER IF EXISTS update_%I_updated_at ON public.%I', table_name, table_name);
    
    -- Create the trigger
    EXECUTE format('
      CREATE TRIGGER update_%I_updated_at
        BEFORE UPDATE ON public.%I
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column()', 
      table_name, table_name);
  END LOOP;
END $$;

-- =====================================================
-- ANALYTICS VIEWS
-- =====================================================

-- Project analytics view
CREATE OR REPLACE VIEW public.project_analytics AS
SELECT 
  p.id,
  p.name,
  p.user_id,
  COUNT(DISTINCT n.id) as node_count,
  COUNT(DISTINCT k.id) as keyword_count,
  COUNT(DISTINCT c.id) as category_count,
  COUNT(DISTINCT conn.id) as connection_count,
  COUNT(DISTINCT l.id) as layer_count,
  AVG(k.usage_count) as avg_keyword_usage,
  MAX(ah.created_at) as last_activation,
  COUNT(ah.id) as total_activations,
  p.created_at,
  p.updated_at
FROM public.projects_v2 p
LEFT JOIN public.nodes n ON p.id = n.project_id
LEFT JOIN public.keywords k ON p.id = k.project_id
LEFT JOIN public.keyword_categories c ON p.id = c.project_id
LEFT JOIN public.connections conn ON p.id = conn.project_id
LEFT JOIN public.layers l ON p.id = l.project_id
LEFT JOIN public.activation_history ah ON p.id = ah.project_id
GROUP BY p.id, p.name, p.user_id, p.created_at, p.updated_at;

-- Keyword usage analytics
CREATE OR REPLACE VIEW public.keyword_analytics AS
SELECT 
  k.id,
  k.text,
  k.description,
  k.usage_count,
  c.name as category_name,
  c.color as category_color,
  p.name as project_name,
  COUNT(nk.node_id) as node_associations,
  k.last_used,
  k.created_at
FROM public.keywords k
JOIN public.keyword_categories c ON k.category_id = c.id
JOIN public.projects_v2 p ON k.project_id = p.id
LEFT JOIN public.node_keywords nk ON k.id = nk.keyword_id
GROUP BY k.id, k.text, k.description, k.usage_count, c.name, c.color, p.name, k.last_used, k.created_at;

-- Node activation analytics
CREATE OR REPLACE VIEW public.node_analytics AS
SELECT 
  n.id,
  n.name,
  n.description,
  l.name as layer_name,
  l.position as layer_position,
  p.name as project_name,
  n.activated,
  n.activation_strength,
  n.last_activated,
  COUNT(nk.keyword_id) as keyword_count,
  COUNT(nc.category_id) as category_count,
  COUNT(DISTINCT conn_from.id) + COUNT(DISTINCT conn_to.id) as connection_count,
  n.created_at
FROM public.nodes n
JOIN public.layers l ON n.layer_id = l.id
JOIN public.projects_v2 p ON n.project_id = p.id
LEFT JOIN public.node_keywords nk ON n.id = nk.node_id
LEFT JOIN public.node_categories nc ON n.id = nc.node_id
LEFT JOIN public.connections conn_from ON n.id = conn_from.from_node_id
LEFT JOIN public.connections conn_to ON n.id = conn_to.to_node_id
GROUP BY n.id, n.name, n.description, l.name, l.position, p.name, 
         n.activated, n.activation_strength, n.last_activated, n.created_at;

-- Grant access to views
GRANT SELECT ON public.project_analytics TO authenticated;
GRANT SELECT ON public.keyword_analytics TO authenticated;
GRANT SELECT ON public.node_analytics TO authenticated;

-- =====================================================
-- COMMENTS FOR DOCUMENTATION
-- =====================================================

COMMENT ON TABLE public.projects_v2 IS 'Enhanced projects table with normalized structure and metadata';
COMMENT ON TABLE public.layers IS 'Project layers for organizing nodes';
COMMENT ON TABLE public.keyword_categories IS 'Categories for organizing keywords, supports GICS hierarchy';
COMMENT ON TABLE public.keywords IS 'Individual keywords with full-text search support';
COMMENT ON TABLE public.nodes IS 'Network nodes with position and activation state';
COMMENT ON TABLE public.node_keywords IS 'Many-to-many relationship between nodes and keywords';
COMMENT ON TABLE public.node_categories IS 'Many-to-many relationship between nodes and categories';
COMMENT ON TABLE public.connections IS 'Connections between nodes with weights and activation rules';
COMMENT ON TABLE public.scenarios IS 'Test scenarios for network validation';
COMMENT ON TABLE public.activation_history IS 'History of all network activations for analytics';

COMMENT ON VIEW public.project_analytics IS 'Comprehensive analytics for projects including counts and usage metrics';
COMMENT ON VIEW public.keyword_analytics IS 'Keyword usage statistics and associations';
COMMENT ON VIEW public.node_analytics IS 'Node activation patterns and connection statistics';
