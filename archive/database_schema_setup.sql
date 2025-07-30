-- TypingBulb 3.0 Database-Driven System Schema
-- Run this SQL in your Supabase SQL Editor FIRST before running the setup script

-- =====================================================
-- 1. SECTORS TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS sectors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sector_name TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert basic sectors
INSERT INTO sectors (sector_name, description) VALUES
('Technology', 'Technology and software companies'),
('Healthcare', 'Healthcare and pharmaceutical companies'),
('Automotive', 'Automotive and transportation companies'),
('Financial Services', 'Banking, insurance, and financial companies'),
('Energy', 'Energy, oil, gas, and utilities companies'),
('Consumer Goods', 'Consumer products and retail companies')
ON CONFLICT (sector_name) DO NOTHING;

-- =====================================================
-- 2. COMPANIES TABLE
-- =====================================================
CREATE TABLE IF NOT EXISTS companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticker TEXT NOT NULL UNIQUE,
  company_name TEXT NOT NULL,
  sector_id UUID REFERENCES sectors(id),
  description TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insert sample companies
INSERT INTO companies (ticker, company_name, sector_id) VALUES
('AAPL', 'Apple Inc.', (SELECT id FROM sectors WHERE sector_name = 'Technology')),
('GOOGL', 'Alphabet Inc.', (SELECT id FROM sectors WHERE sector_name = 'Technology')),
('MSFT', 'Microsoft Corporation', (SELECT id FROM sectors WHERE sector_name = 'Technology')),
('AMZN', 'Amazon.com Inc.', (SELECT id FROM sectors WHERE sector_name = 'Technology')),
('TSLA', 'Tesla Inc.', (SELECT id FROM sectors WHERE sector_name = 'Automotive')),
('BMW', 'Bayerische Motoren Werke AG', (SELECT id FROM sectors WHERE sector_name = 'Automotive')),
('F', 'Ford Motor Company', (SELECT id FROM sectors WHERE sector_name = 'Automotive')),
('MRK', 'Merck & Co. Inc.', (SELECT id FROM sectors WHERE sector_name = 'Healthcare')),
('PFE', 'Pfizer Inc.', (SELECT id FROM sectors WHERE sector_name = 'Healthcare')),
('JPM', 'JPMorgan Chase & Co.', (SELECT id FROM sectors WHERE sector_name = 'Financial Services'))
ON CONFLICT (ticker) DO NOTHING;

-- =====================================================
-- 3. COMPANY ALIASES TABLE (for fuzzy matching)
-- =====================================================
CREATE TABLE IF NOT EXISTS company_aliases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  alias TEXT NOT NULL,
  alias_type TEXT DEFAULT 'common_name', -- 'common_name', 'abbreviation', 'misspelling'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(company_id, alias)
);

-- Create index for fast alias lookups
CREATE INDEX IF NOT EXISTS idx_company_aliases_alias ON company_aliases(alias);
CREATE INDEX IF NOT EXISTS idx_company_aliases_company_id ON company_aliases(company_id);

-- =====================================================
-- 4. QUICK KEYWORDS TABLE (for UI buttons)
-- =====================================================
CREATE TABLE IF NOT EXISTS quick_keywords (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  keyword TEXT NOT NULL UNIQUE,
  keyword_type TEXT DEFAULT 'company', -- 'company', 'sector', 'general'
  priority INTEGER DEFAULT 100,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for fast keyword lookups
CREATE INDEX IF NOT EXISTS idx_quick_keywords_active ON quick_keywords(active);
CREATE INDEX IF NOT EXISTS idx_quick_keywords_priority ON quick_keywords(priority);

-- =====================================================
-- 5. SECTOR KEYWORDS TABLE (for sector detection)
-- =====================================================
CREATE TABLE IF NOT EXISTS sector_keywords (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sector_id UUID REFERENCES sectors(id) ON DELETE CASCADE,
  keyword TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(sector_id, keyword)
);

-- Create index for fast sector keyword lookups
CREATE INDEX IF NOT EXISTS idx_sector_keywords_keyword ON sector_keywords(keyword);
CREATE INDEX IF NOT EXISTS idx_sector_keywords_sector_id ON sector_keywords(sector_id);

-- =====================================================
-- 6. ROW LEVEL SECURITY (RLS) POLICIES
-- =====================================================

-- Enable RLS on tables that should be user-scoped (if needed in future)
-- For now, these tables are global and don't need RLS

-- =====================================================
-- 7. HELPFUL VIEWS
-- =====================================================

-- View to get companies with their sector information
CREATE OR REPLACE VIEW companies_with_sectors AS
SELECT 
  c.id,
  c.ticker,
  c.company_name,
  c.description,
  s.sector_name,
  s.id as sector_id,
  c.created_at,
  c.updated_at
FROM companies c
LEFT JOIN sectors s ON c.sector_id = s.id;

-- View to get all aliases with company information
CREATE OR REPLACE VIEW company_aliases_with_info AS
SELECT 
  ca.id,
  ca.alias,
  ca.alias_type,
  c.ticker,
  c.company_name,
  s.sector_name,
  ca.created_at
FROM company_aliases ca
JOIN companies c ON ca.company_id = c.id
LEFT JOIN sectors s ON c.sector_id = s.id;

-- =====================================================
-- 8. FUNCTIONS FOR ENHANCED LOOKUPS
-- =====================================================

-- Function to find company by alias (case-insensitive)
CREATE OR REPLACE FUNCTION find_company_by_alias(search_term TEXT)
RETURNS TABLE (
  ticker TEXT,
  company_name TEXT,
  sector_name TEXT,
  alias TEXT,
  alias_type TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    c.ticker,
    c.company_name,
    s.sector_name,
    ca.alias,
    ca.alias_type
  FROM company_aliases ca
  JOIN companies c ON ca.company_id = c.id
  LEFT JOIN sectors s ON c.sector_id = s.id
  WHERE ca.alias ILIKE search_term;
END;
$$ LANGUAGE plpgsql;

-- Function to find sectors by keyword
CREATE OR REPLACE FUNCTION find_sectors_by_keyword(search_term TEXT)
RETURNS TABLE (
  sector_name TEXT,
  keyword TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    s.sector_name,
    sk.keyword
  FROM sector_keywords sk
  JOIN sectors s ON sk.sector_id = s.id
  WHERE sk.keyword ILIKE search_term;
END;
$$ LANGUAGE plpgsql;

-- =====================================================
-- SETUP COMPLETE MESSAGE
-- =====================================================

DO $$
BEGIN
  RAISE NOTICE '✅ Database schema setup complete!';
  RAISE NOTICE '📋 Tables created: sectors, companies, company_aliases, quick_keywords, sector_keywords';
  RAISE NOTICE '🔍 Views created: companies_with_sectors, company_aliases_with_info';
  RAISE NOTICE '⚡ Functions created: find_company_by_alias, find_sectors_by_keyword';
  RAISE NOTICE '🚀 Ready to run setup_database_driven_system.js';
END $$;
