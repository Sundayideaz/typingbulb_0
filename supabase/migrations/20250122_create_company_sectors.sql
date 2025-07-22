-- Create company_sectors table for dynamic company-to-sector mapping
CREATE TABLE IF NOT EXISTS company_sectors (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_name VARCHAR(255) NOT NULL UNIQUE,
  sector_name VARCHAR(255) NOT NULL,
  sector_category_id VARCHAR(255),
  description TEXT,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_company_sectors_company_name ON company_sectors(company_name);
CREATE INDEX IF NOT EXISTS idx_company_sectors_sector_name ON company_sectors(sector_name);
CREATE INDEX IF NOT EXISTS idx_company_sectors_active ON company_sectors(is_active);

-- Insert sample data for major companies across different sectors
INSERT INTO company_sectors (company_name, sector_name, sector_category_id, description) VALUES
-- Pharmaceuticals
('roche', 'Pharmaceuticals', '0c0840a2-f348-4c55-9bf2-facc2410106e', 'Swiss multinational healthcare company'),
('pfizer', 'Pharmaceuticals', '0c0840a2-f348-4c55-9bf2-facc2410106e', 'American multinational pharmaceutical corporation'),
('novartis', 'Pharmaceuticals', '0c0840a2-f348-4c55-9bf2-facc2410106e', 'Swiss multinational pharmaceutical company'),
('johnson & johnson', 'Pharmaceuticals', '0c0840a2-f348-4c55-9bf2-facc2410106e', 'American multinational corporation'),
('merck', 'Pharmaceuticals', '0c0840a2-f348-4c55-9bf2-facc2410106e', 'American multinational pharmaceutical company'),
('abbvie', 'Pharmaceuticals', '0c0840a2-f348-4c55-9bf2-facc2410106e', 'American publicly traded biopharmaceutical company'),
('eli lilly', 'Pharmaceuticals', '0c0840a2-f348-4c55-9bf2-facc2410106e', 'American pharmaceutical company'),
('bristol myers squibb', 'Pharmaceuticals', '0c0840a2-f348-4c55-9bf2-facc2410106e', 'American multinational pharmaceutical company'),

-- Technology
('microsoft', 'Technology', 'tech-001', 'American multinational technology corporation'),
('apple', 'Technology', 'tech-001', 'American multinational technology company'),
('google', 'Technology', 'tech-001', 'American multinational technology company'),
('amazon', 'Technology', 'tech-001', 'American multinational technology company'),
('meta', 'Technology', 'tech-001', 'American multinational technology conglomerate'),
('netflix', 'Technology', 'tech-001', 'American subscription streaming service'),
('salesforce', 'Technology', 'tech-001', 'American cloud-based software company'),
('oracle', 'Technology', 'tech-001', 'American multinational computer technology corporation'),

-- Semiconductors
('nvidia', 'Semiconductors', 'tech-002', 'American multinational technology company'),
('intel', 'Semiconductors', 'tech-002', 'American multinational corporation and technology company'),
('amd', 'Semiconductors', 'tech-002', 'American multinational semiconductor company'),
('qualcomm', 'Semiconductors', 'tech-002', 'American multinational corporation'),
('broadcom', 'Semiconductors', 'tech-002', 'American designer, developer and global supplier'),
('micron', 'Semiconductors', 'tech-002', 'American producer of computer memory and computer data storage'),

-- Banking
('jpmorgan', 'Banking', 'fin-001', 'American multinational investment bank'),
('goldman', 'Banking', 'fin-001', 'American multinational investment bank'),
('wells fargo', 'Banking', 'fin-001', 'American multinational financial services company'),
('bank of america', 'Banking', 'fin-001', 'American multinational investment bank'),
('citigroup', 'Banking', 'fin-001', 'American multinational investment bank'),
('morgan stanley', 'Banking', 'fin-001', 'American multinational investment bank'),

-- Financial Services
('visa', 'Financial Services', 'fin-002', 'American multinational financial services corporation'),
('mastercard', 'Financial Services', 'fin-002', 'American multinational financial services corporation'),
('paypal', 'Financial Services', 'fin-002', 'American multinational financial technology company'),
('american express', 'Financial Services', 'fin-002', 'American multinational financial services corporation'),

-- Automotive
('tesla', 'Automotive', 'auto-001', 'American electric vehicle and clean energy company'),
('ford', 'Automotive', 'auto-001', 'American multinational automobile manufacturer'),
('gm', 'Automotive', 'auto-001', 'American multinational automotive manufacturing company'),
('toyota', 'Automotive', 'auto-001', 'Japanese multinational automotive manufacturer'),
('bmw', 'Automotive', 'auto-001', 'German multinational manufacturer of luxury vehicles'),
('mercedes', 'Automotive', 'auto-001', 'German luxury automotive brand'),

-- Energy
('exxon', 'Energy', 'energy-001', 'American multinational oil and gas corporation'),
('chevron', 'Energy', 'energy-001', 'American multinational energy corporation'),
('shell', 'Energy', 'energy-001', 'British multinational oil and gas company'),
('bp', 'Energy', 'energy-001', 'British multinational oil and gas company'),
('conocophillips', 'Energy', 'energy-001', 'American multinational corporation'),

-- Retail
('walmart', 'Retail', 'retail-001', 'American multinational retail corporation'),
('target', 'Retail', 'retail-001', 'American big box department store chain'),
('costco', 'Retail', 'retail-001', 'American multinational corporation'),
('home depot', 'Retail', 'retail-001', 'American multinational home improvement retail corporation'),
('lowes', 'Retail', 'retail-001', 'American retail company specializing in home improvement'),

-- Healthcare
('unitedhealth', 'Healthcare', 'health-001', 'American multinational managed healthcare company'),
('anthem', 'Healthcare', 'health-001', 'American health insurance company'),
('cvs health', 'Healthcare', 'health-001', 'American healthcare company'),

-- Aerospace
('boeing', 'Aerospace', 'aero-001', 'American multinational corporation'),
('lockheed martin', 'Aerospace', 'aero-001', 'American aerospace, arms, defense, information technology'),
('raytheon', 'Aerospace', 'aero-001', 'American multinational aerospace and defense conglomerate')

ON CONFLICT (company_name) DO NOTHING;

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_company_sectors_updated_at 
    BEFORE UPDATE ON company_sectors 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Add RLS (Row Level Security) policies if needed
ALTER TABLE company_sectors ENABLE ROW LEVEL SECURITY;

-- Allow read access to all authenticated users
CREATE POLICY "Allow read access to company_sectors" ON company_sectors
    FOR SELECT USING (auth.role() = 'authenticated' OR auth.role() = 'anon');

-- Allow full access to authenticated users (for management)
CREATE POLICY "Allow full access to authenticated users" ON company_sectors
    FOR ALL USING (auth.role() = 'authenticated');
