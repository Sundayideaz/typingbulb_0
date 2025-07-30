-- TypingBulb Improved Database Structure
-- This replaces hardcoded mappings with proper database-driven architecture

-- 1. SECTORS TABLE
CREATE TABLE IF NOT EXISTS sectors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sector_name VARCHAR(100) UNIQUE NOT NULL,
  sector_code VARCHAR(20),
  description TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 2. COMPANIES TABLE  
CREATE TABLE IF NOT EXISTS companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticker VARCHAR(10) UNIQUE NOT NULL,
  company_name VARCHAR(255) NOT NULL,
  sector_id UUID REFERENCES sectors(id),
  market_cap BIGINT,
  description TEXT,
  website VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- 3. COMPANY ALIASES (for fuzzy matching)
CREATE TABLE IF NOT EXISTS company_aliases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  alias VARCHAR(255) NOT NULL,
  alias_type VARCHAR(50), -- 'common_name', 'abbreviation', 'former_name', 'ticker'
  created_at TIMESTAMP DEFAULT NOW()
);

-- 4. QUICK KEYWORDS (replaces hardcoded arrays)
CREATE TABLE IF NOT EXISTS quick_keywords (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  keyword VARCHAR(100) NOT NULL,
  keyword_type VARCHAR(50), -- 'company', 'sector', 'general'
  priority INTEGER DEFAULT 0,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT NOW()
);

-- 5. SECTOR KEYWORDS (for sector detection)
CREATE TABLE IF NOT EXISTS sector_keywords (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sector_id UUID REFERENCES sectors(id) ON DELETE CASCADE,
  keyword VARCHAR(100) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- SAMPLE DATA

-- Insert sectors
INSERT INTO sectors (sector_name, sector_code, description) VALUES
('Technology', 'TECH', 'Technology companies including software, hardware, and IT services'),
('Healthcare', 'HLTH', 'Healthcare and pharmaceutical companies'),
('Automotive', 'AUTO', 'Automotive manufacturers and suppliers'),
('Financial Services', 'FINL', 'Banks, insurance, and financial institutions'),
('Energy', 'ENGY', 'Oil, gas, renewable energy companies'),
('Consumer Goods', 'CONS', 'Consumer products and retail companies')
ON CONFLICT (sector_name) DO NOTHING;

-- Insert companies
INSERT INTO companies (ticker, company_name, sector_id, description) VALUES
('AAPL', 'Apple Inc.', (SELECT id FROM sectors WHERE sector_name = 'Technology'), 'Technology company specializing in consumer electronics'),
('GOOGL', 'Alphabet Inc.', (SELECT id FROM sectors WHERE sector_name = 'Technology'), 'Technology conglomerate and parent company of Google'),
('MSFT', 'Microsoft Corporation', (SELECT id FROM sectors WHERE sector_name = 'Technology'), 'Software and cloud computing company'),
('AMZN', 'Amazon.com Inc.', (SELECT id FROM sectors WHERE sector_name = 'Technology'), 'E-commerce and cloud computing company'),
('TSLA', 'Tesla Inc.', (SELECT id FROM sectors WHERE sector_name = 'Automotive'), 'Electric vehicle and clean energy company'),
('BMW', 'BMW Group', (SELECT id FROM sectors WHERE sector_name = 'Automotive'), 'German luxury automotive manufacturer'),
('F', 'Ford Motor Company', (SELECT id FROM sectors WHERE sector_name = 'Automotive'), 'American automotive manufacturer'),
('PFE', 'Pfizer Inc.', (SELECT id FROM sectors WHERE sector_name = 'Healthcare'), 'Pharmaceutical corporation'),
('MRK', 'Merck & Co.', (SELECT id FROM sectors WHERE sector_name = 'Healthcare'), 'Pharmaceutical company')
ON CONFLICT (ticker) DO NOTHING;

-- Insert company aliases for fuzzy matching
INSERT INTO company_aliases (company_id, alias, alias_type) VALUES
((SELECT id FROM companies WHERE ticker = 'AAPL'), 'apple', 'common_name'),
((SELECT id FROM companies WHERE ticker = 'AAPL'), 'appl', 'abbreviation'),
((SELECT id FROM companies WHERE ticker = 'GOOGL'), 'google', 'common_name'),
((SELECT id FROM companies WHERE ticker = 'GOOGL'), 'alphabet', 'official_name'),
((SELECT id FROM companies WHERE ticker = 'MSFT'), 'microsoft', 'common_name'),
((SELECT id FROM companies WHERE ticker = 'MSFT'), 'msft', 'ticker'),
((SELECT id FROM companies WHERE ticker = 'AMZN'), 'amazon', 'common_name'),
((SELECT id FROM companies WHERE ticker = 'AMZN'), 'amzn', 'ticker'),
((SELECT id FROM companies WHERE ticker = 'TSLA'), 'tesla', 'common_name'),
((SELECT id FROM companies WHERE ticker = 'BMW'), 'bmw', 'common_name'),
((SELECT id FROM companies WHERE ticker = 'BMW'), 'bayerische motoren werke', 'full_name'),
((SELECT id FROM companies WHERE ticker = 'F'), 'ford', 'common_name'),
((SELECT id FROM companies WHERE ticker = 'PFE'), 'pfizer', 'common_name'),
((SELECT id FROM companies WHERE ticker = 'MRK'), 'merck', 'common_name'),
((SELECT id FROM companies WHERE ticker = 'MRK'), 'merk', 'misspelling');

-- Insert quick keywords (replaces hardcoded arrays)
INSERT INTO quick_keywords (keyword, keyword_type, priority, active) VALUES
('Apple', 'company', 1, true),
('Google', 'company', 2, true),
('Microsoft', 'company', 3, true),
('Amazon', 'company', 4, true),
('Tesla', 'company', 5, true),
('BMW', 'company', 6, true),
('Ford', 'company', 7, true),
('Pfizer', 'company', 8, true),
('Merck', 'company', 9, true),
('Technology', 'sector', 10, true),
('Healthcare', 'sector', 11, true),
('Automotive', 'sector', 12, true),
('Financial Services', 'sector', 13, true)
ON CONFLICT DO NOTHING;

-- Insert sector keywords for detection
INSERT INTO sector_keywords (sector_id, keyword) VALUES
((SELECT id FROM sectors WHERE sector_name = 'Technology'), 'technology'),
((SELECT id FROM sectors WHERE sector_name = 'Technology'), 'tech'),
((SELECT id FROM sectors WHERE sector_name = 'Technology'), 'software'),
((SELECT id FROM sectors WHERE sector_name = 'Technology'), 'hardware'),
((SELECT id FROM sectors WHERE sector_name = 'Technology'), 'computing'),
((SELECT id FROM sectors WHERE sector_name = 'Healthcare'), 'healthcare'),
((SELECT id FROM sectors WHERE sector_name = 'Healthcare'), 'pharmaceutical'),
((SELECT id FROM sectors WHERE sector_name = 'Healthcare'), 'pharma'),
((SELECT id FROM sectors WHERE sector_name = 'Healthcare'), 'medical'),
((SELECT id FROM sectors WHERE sector_name = 'Automotive'), 'automotive'),
((SELECT id FROM sectors WHERE sector_name = 'Automotive'), 'auto'),
((SELECT id FROM sectors WHERE sector_name = 'Automotive'), 'cars'),
((SELECT id FROM sectors WHERE sector_name = 'Automotive'), 'vehicles'),
((SELECT id FROM sectors WHERE sector_name = 'Financial Services'), 'financial'),
((SELECT id FROM sectors WHERE sector_name = 'Financial Services'), 'banking'),
((SELECT id FROM sectors WHERE sector_name = 'Financial Services'), 'finance');

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_companies_sector_id ON companies(sector_id);
CREATE INDEX IF NOT EXISTS idx_company_aliases_company_id ON company_aliases(company_id);
CREATE INDEX IF NOT EXISTS idx_company_aliases_alias ON company_aliases(alias);
CREATE INDEX IF NOT EXISTS idx_quick_keywords_type ON quick_keywords(keyword_type);
CREATE INDEX IF NOT EXISTS idx_quick_keywords_active ON quick_keywords(active);
CREATE INDEX IF NOT EXISTS idx_sector_keywords_sector_id ON sector_keywords(sector_id);
