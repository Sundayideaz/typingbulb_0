-- Migration: Import Key GICS Data (Focused Version)

BEGIN;

-- Define project UUID
DO $$
DECLARE
    project_uuid UUID := 'ec5fd17b-2944-4e5d-be96-e042eea1a387'::uuid;
BEGIN
    -- Clear existing data
    DELETE FROM keywords WHERE project_id = project_uuid;
    DELETE FROM keyword_categories WHERE project_id = project_uuid;

    -- Insert sectors
    INSERT INTO keyword_categories (id, project_id, name, description, color, parent_id, gics_sector, gics_code, created_at, updated_at) VALUES
    (gen_random_uuid(), project_uuid, 'Energy', 'GICS Sector: Energy', '#F59E0B', NULL, 'Energy', '10', NOW(), NOW()),
    (gen_random_uuid(), project_uuid, 'Materials', 'GICS Sector: Materials', '#EF4444', NULL, 'Materials', '15', NOW(), NOW()),
    (gen_random_uuid(), project_uuid, 'Industrials', 'GICS Sector: Industrials', '#6B7280', NULL, 'Industrials', '20', NOW(), NOW()),
    (gen_random_uuid(), project_uuid, 'Consumer Discretionary', 'GICS Sector: Consumer Discretionary', '#EC4899', NULL, 'Consumer Discretionary', '25', NOW(), NOW()),
    (gen_random_uuid(), project_uuid, 'Consumer Staples', 'GICS Sector: Consumer Staples', '#14B8A6', NULL, 'Consumer Staples', '30', NOW(), NOW()),
    (gen_random_uuid(), project_uuid, 'Health Care', 'GICS Sector: Health Care', '#10B981', NULL, 'Health Care', '35', NOW(), NOW()),
    (gen_random_uuid(), project_uuid, 'Financials', 'GICS Sector: Financials', '#3B82F6', NULL, 'Financials', '40', NOW(), NOW()),
    (gen_random_uuid(), project_uuid, 'Information Technology', 'GICS Sector: Information Technology', '#8B5CF6', NULL, 'Information Technology', '45', NOW(), NOW()),
    (gen_random_uuid(), project_uuid, 'Communication Services', 'GICS Sector: Communication Services', '#F97316', NULL, 'Communication Services', '50', NOW(), NOW()),
    (gen_random_uuid(), project_uuid, 'Utilities', 'GICS Sector: Utilities', '#84CC16', NULL, 'Utilities', '55', NOW(), NOW()),
    (gen_random_uuid(), project_uuid, 'Real Estate', 'GICS Sector: Real Estate', '#A855F7', NULL, 'Real Estate', '60', NOW(), NOW());

    -- Insert key industry groups
    INSERT INTO keyword_categories (id, project_id, name, description, color, parent_id, gics_sector, gics_industry_group, gics_code, created_at, updated_at) VALUES
    (gen_random_uuid(), project_uuid, 'Pharmaceuticals Biotechnology & Life Sciences', 'GICS Industry Group', '#9CA3AF', 
     (SELECT id FROM keyword_categories WHERE name = 'Health Care' AND project_id = project_uuid), 'Health Care', 'Pharmaceuticals Biotechnology & Life Sciences', '3520', NOW(), NOW()),
    (gen_random_uuid(), project_uuid, 'Banks', 'GICS Industry Group', '#9CA3AF', 
     (SELECT id FROM keyword_categories WHERE name = 'Financials' AND project_id = project_uuid), 'Financials', 'Banks', '4010', NOW(), NOW()),
    (gen_random_uuid(), project_uuid, 'Software & Services', 'GICS Industry Group', '#9CA3AF', 
     (SELECT id FROM keyword_categories WHERE name = 'Information Technology' AND project_id = project_uuid), 'Information Technology', 'Software & Services', '4510', NOW(), NOW()),
    (gen_random_uuid(), project_uuid, 'Semiconductors & Semiconductor Equipment', 'GICS Industry Group', '#9CA3AF', 
     (SELECT id FROM keyword_categories WHERE name = 'Information Technology' AND project_id = project_uuid), 'Information Technology', 'Semiconductors & Semiconductor Equipment', '4530', NOW(), NOW()),
    (gen_random_uuid(), project_uuid, 'Oil Gas & Consumable Fuels', 'GICS Industry Group', '#9CA3AF', 
     (SELECT id FROM keyword_categories WHERE name = 'Energy' AND project_id = project_uuid), 'Energy', 'Oil Gas & Consumable Fuels', '1010', NOW(), NOW());

    -- Insert key companies
    INSERT INTO keywords (id, project_id, category_id, text, description, usage_count, created_at, updated_at) VALUES
    -- Health Care
    (gen_random_uuid(), project_uuid, (SELECT id FROM keyword_categories WHERE name = 'Pharmaceuticals Biotechnology & Life Sciences' AND project_id = project_uuid), 'Johnson & Johnson', 'Company: Johnson & Johnson (JNJ)', 0, NOW(), NOW()),
    (gen_random_uuid(), project_uuid, (SELECT id FROM keyword_categories WHERE name = 'Pharmaceuticals Biotechnology & Life Sciences' AND project_id = project_uuid), 'JNJ', 'Ticker: JNJ', 0, NOW(), NOW()),
    (gen_random_uuid(), project_uuid, (SELECT id FROM keyword_categories WHERE name = 'Pharmaceuticals Biotechnology & Life Sciences' AND project_id = project_uuid), 'Pfizer', 'Company: Pfizer (PFE)', 0, NOW(), NOW()),
    (gen_random_uuid(), project_uuid, (SELECT id FROM keyword_categories WHERE name = 'Pharmaceuticals Biotechnology & Life Sciences' AND project_id = project_uuid), 'PFE', 'Ticker: PFE', 0, NOW(), NOW()),
    -- Financials
    (gen_random_uuid(), project_uuid, (SELECT id FROM keyword_categories WHERE name = 'Banks' AND project_id = project_uuid), 'JPMorgan Chase', 'Company: JPMorgan Chase (JPM)', 0, NOW(), NOW()),
    (gen_random_uuid(), project_uuid, (SELECT id FROM keyword_categories WHERE name = 'Banks' AND project_id = project_uuid), 'JPM', 'Ticker: JPM', 0, NOW(), NOW()),
    (gen_random_uuid(), project_uuid, (SELECT id FROM keyword_categories WHERE name = 'Banks' AND project_id = project_uuid), 'Bank of America', 'Company: Bank of America (BAC)', 0, NOW(), NOW()),
    (gen_random_uuid(), project_uuid, (SELECT id FROM keyword_categories WHERE name = 'Banks' AND project_id = project_uuid), 'BAC', 'Ticker: BAC', 0, NOW(), NOW()),
    -- Technology
    (gen_random_uuid(), project_uuid, (SELECT id FROM keyword_categories WHERE name = 'Software & Services' AND project_id = project_uuid), 'Microsoft', 'Company: Microsoft (MSFT)', 0, NOW(), NOW()),
    (gen_random_uuid(), project_uuid, (SELECT id FROM keyword_categories WHERE name = 'Software & Services' AND project_id = project_uuid), 'MSFT', 'Ticker: MSFT', 0, NOW(), NOW()),
    (gen_random_uuid(), project_uuid, (SELECT id FROM keyword_categories WHERE name = 'Software & Services' AND project_id = project_uuid), 'Salesforce', 'Company: Salesforce (CRM)', 0, NOW(), NOW()),
    (gen_random_uuid(), project_uuid, (SELECT id FROM keyword_categories WHERE name = 'Software & Services' AND project_id = project_uuid), 'CRM', 'Ticker: CRM', 0, NOW(), NOW()),
    (gen_random_uuid(), project_uuid, (SELECT id FROM keyword_categories WHERE name = 'Semiconductors & Semiconductor Equipment' AND project_id = project_uuid), 'NVIDIA', 'Company: NVIDIA (NVDA)', 0, NOW(), NOW()),
    (gen_random_uuid(), project_uuid, (SELECT id FROM keyword_categories WHERE name = 'Semiconductors & Semiconductor Equipment' AND project_id = project_uuid), 'NVDA', 'Ticker: NVDA', 0, NOW(), NOW()),
    (gen_random_uuid(), project_uuid, (SELECT id FROM keyword_categories WHERE name = 'Semiconductors & Semiconductor Equipment' AND project_id = project_uuid), 'Taiwan Semiconductor', 'Company: Taiwan Semiconductor (TSM)', 0, NOW(), NOW()),
    (gen_random_uuid(), project_uuid, (SELECT id FROM keyword_categories WHERE name = 'Semiconductors & Semiconductor Equipment' AND project_id = project_uuid), 'TSM', 'Ticker: TSM', 0, NOW(), NOW()),
    -- Energy
    (gen_random_uuid(), project_uuid, (SELECT id FROM keyword_categories WHERE name = 'Oil Gas & Consumable Fuels' AND project_id = project_uuid), 'Exxon Mobil', 'Company: Exxon Mobil (XOM)', 0, NOW(), NOW()),
    (gen_random_uuid(), project_uuid, (SELECT id FROM keyword_categories WHERE name = 'Oil Gas & Consumable Fuels' AND project_id = project_uuid), 'XOM', 'Ticker: XOM', 0, NOW(), NOW()),
    (gen_random_uuid(), project_uuid, (SELECT id FROM keyword_categories WHERE name = 'Oil Gas & Consumable Fuels' AND project_id = project_uuid), 'Chevron', 'Company: Chevron (CVX)', 0, NOW(), NOW()),
    (gen_random_uuid(), project_uuid, (SELECT id FROM keyword_categories WHERE name = 'Oil Gas & Consumable Fuels' AND project_id = project_uuid), 'CVX', 'Ticker: CVX', 0, NOW(), NOW());

END;
$$;

-- Summary
SELECT 
    'Import Complete' as status,
    (SELECT COUNT(*) FROM keyword_categories WHERE project_id = 'ec5fd17b-2944-4e5d-be96-e042eea1a387'::uuid) as categories,
    (SELECT COUNT(*) FROM keywords WHERE project_id = 'ec5fd17b-2944-4e5d-be96-e042eea1a387'::uuid) as keywords;

COMMIT;
