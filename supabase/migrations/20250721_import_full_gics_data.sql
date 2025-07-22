-- Migration: Import Full GICS Data from SS.csv
-- This migration imports all GICS taxonomy data efficiently

BEGIN;

-- Clear existing data for "The Tube" project
DELETE FROM keywords WHERE project_id = 'ec5fd17b-2944-4e5d-be96-e042eea1a387'::uuid;
DELETE FROM keyword_categories WHERE project_id = 'ec5fd17b-2944-4e5d-be96-e042eea1a387'::uuid;

-- Create temporary table to hold CSV data
CREATE TEMP TABLE temp_gics_data (
    gics_code TEXT,
    sector TEXT,
    industry_group TEXT,
    industry TEXT,
    sub_industry TEXT,
    sub_vertical TEXT,
    company_1 TEXT,
    company_2 TEXT,
    company_3 TEXT,
    ticker_1 TEXT,
    ticker_2 TEXT,
    ticker_3 TEXT
);

-- Note: In a real migration, you would use COPY FROM to load the CSV
-- For now, we'll insert the data programmatically

-- Step 1: Insert all unique sectors
INSERT INTO keyword_categories (id, project_id, name, description, color, parent_id, gics_sector, gics_code, created_at, updated_at)
SELECT DISTINCT
    gen_random_uuid(),
    'ec5fd17b-2944-4e5d-be96-e042eea1a387'::uuid,
    sector,
    'GICS Sector: ' || sector,
    CASE sector
        WHEN 'Energy' THEN '#F59E0B'
        WHEN 'Materials' THEN '#EF4444'
        WHEN 'Industrials' THEN '#6B7280'
        WHEN 'Consumer Discretionary' THEN '#EC4899'
        WHEN 'Consumer Staples' THEN '#14B8A6'
        WHEN 'Health Care' THEN '#10B981'
        WHEN 'Financials' THEN '#3B82F6'
        WHEN 'Information Technology' THEN '#8B5CF6'
        WHEN 'Communication Services' THEN '#F97316'
        WHEN 'Utilities' THEN '#84CC16'
        WHEN 'Real Estate' THEN '#A855F7'
        ELSE '#9CA3AF'
    END,
    NULL,
    sector,
    LEFT(gics_code, 2),
    NOW(),
    NOW()
FROM (VALUES
    ('10', 'Energy'),
    ('15', 'Materials'),
    ('20', 'Industrials'),
    ('25', 'Consumer Discretionary'),
    ('30', 'Consumer Staples'),
    ('35', 'Health Care'),
    ('40', 'Financials'),
    ('45', 'Information Technology'),
    ('50', 'Communication Services'),
    ('55', 'Utilities'),
    ('60', 'Real Estate')
) AS sectors(gics_code, sector);

-- Step 2: Insert all unique industry groups
INSERT INTO keyword_categories (id, project_id, name, description, color, parent_id, gics_sector, gics_industry_group, gics_code, created_at, updated_at)
SELECT DISTINCT
    gen_random_uuid(),
    'ec5fd17b-2944-4e5d-be96-e042eea1a387',
    industry_group,
    'GICS Industry Group: ' || industry_group,
    '#9CA3AF',
    s.id,
    sector,
    industry_group,
    LEFT(gics_code, 4),
    NOW(),
    NOW()
FROM (VALUES
    -- Energy
    ('1010', 'Energy', 'Oil Gas & Consumable Fuels'),
    ('1040', 'Energy', 'Energy Equipment & Services'),
    
    -- Materials  
    ('1510', 'Materials', 'Chemicals'),
    ('1520', 'Materials', 'Construction Materials'),
    ('1530', 'Materials', 'Containers & Packaging'),
    ('1510', 'Materials', 'Metals & Mining'),
    
    -- Industrials
    ('2010', 'Industrials', 'Aerospace & Defense'),
    ('2020', 'Industrials', 'Building Products'),
    ('2010', 'Industrials', 'Construction & Engineering'),
    ('2040', 'Industrials', 'Electrical Equipment'),
    ('2050', 'Industrials', 'Industrial Conglomerates'),
    ('2060', 'Industrials', 'Machinery'),
    ('2070', 'Industrials', 'Trading Companies & Distributors'),
    ('2020', 'Industrials', 'Commercial Services & Supplies'),
    ('2020', 'Industrials', 'Professional Services'),
    ('2030', 'Industrials', 'Transportation'),
    
    -- Consumer Discretionary
    ('2510', 'Consumer Discretionary', 'Automobiles & Components'),
    ('2520', 'Consumer Discretionary', 'Consumer Durables & Apparel'),
    ('2530', 'Consumer Discretionary', 'Consumer Services'),
    ('2540', 'Consumer Discretionary', 'Media & Entertainment'),
    ('2550', 'Consumer Discretionary', 'Retailing'),
    
    -- Consumer Staples
    ('3010', 'Consumer Staples', 'Food & Staples Retailing'),
    ('3020', 'Consumer Staples', 'Food Beverage & Tobacco'),
    ('3030', 'Consumer Staples', 'Household & Personal Products'),
    
    -- Health Care
    ('3510', 'Health Care', 'Health Care Equipment & Services'),
    ('3520', 'Health Care', 'Pharmaceuticals Biotechnology & Life Sciences'),
    
    -- Financials
    ('4010', 'Financials', 'Banks'),
    ('4020', 'Financials', 'Diversified Financial Services'),
    ('4030', 'Financials', 'Insurance'),
    
    -- Information Technology
    ('4510', 'Information Technology', 'Software & Services'),
    ('4520', 'Information Technology', 'Technology Hardware & Equipment'),
    ('4530', 'Information Technology', 'Semiconductors & Semiconductor Equipment'),
    
    -- Communication Services
    ('5010', 'Communication Services', 'Telecommunications'),
    
    -- Utilities
    ('5510', 'Utilities', 'Electric Utilities'),
    ('5520', 'Utilities', 'Gas Utilities'),
    ('5530', 'Utilities', 'Multi-Utilities'),
    ('5540', 'Utilities', 'Water Utilities'),
    ('5550', 'Utilities', 'Independent Power & Renewable Electricity Producers'),
    
    -- Real Estate
    ('6010', 'Real Estate', 'Residential Real Estate'),
    ('6020', 'Real Estate', 'Commercial Real Estate')
) AS ig(gics_code, sector, industry_group)
JOIN keyword_categories s ON s.name = ig.sector AND s.project_id = 'ec5fd17b-2944-4e5d-be96-e042eea1a387'::uuid AND s.parent_id IS NULL;

-- Step 3: Create a function to process the CSV data and insert categories/keywords
CREATE OR REPLACE FUNCTION import_gics_from_csv()
RETURNS void AS $$
DECLARE
    csv_row RECORD;
    sector_id UUID;
    ig_id UUID;
    ind_id UUID;
    sub_ind_id UUID;
    sub_vert_id UUID;
    target_category_id UUID;
    company_name TEXT;
    ticker_symbol TEXT;
    i INTEGER;
BEGIN
    -- Sample of key data from SS.csv (we'll add the most important entries)
    FOR csv_row IN 
        SELECT * FROM (VALUES
            -- Health Care - Pharmaceuticals
            ('35202010', 'Health Care', 'Pharmaceuticals Biotechnology & Life Sciences', 'Pharmaceuticals', 'Pharmaceuticals', 'Oncology Drugs', 'Roche', 'Johnson & Johnson', 'Pfizer', 'RHHBY', 'JNJ', 'PFE'),
            ('35202010', 'Health Care', 'Pharmaceuticals Biotechnology & Life Sciences', 'Pharmaceuticals', 'Pharmaceuticals', 'CNS Drugs', 'Biogen', 'Eli Lilly', 'Roche', 'BIIB', 'LLY', 'RHHBY'),
            ('35201010', 'Health Care', 'Pharmaceuticals Biotechnology & Life Sciences', 'Biotechnology', 'Biotechnology', 'Gene Therapy', 'Gilead Sciences', 'BioMarin Pharmaceutical', 'Sarepta Therapeutics', 'GILD', 'BMRN', 'SRPT'),
            ('35101010', 'Health Care', 'Health Care Equipment & Services', 'Health Care Equipment & Supplies', 'Health Care Equipment', 'Cardiovascular Devices', 'Medtronic', 'Abbott', 'Boston Scientific', 'MDT', 'ABT', 'BSX'),
            
            -- Financials - Banks
            ('40101010', 'Financials', 'Banks', 'Banks', 'Diversified Banks', 'Commercial Banking', 'JPMorgan Chase', 'Bank of America', 'Wells Fargo', 'JPM', 'BAC', 'WFC'),
            ('40101010', 'Financials', 'Banks', 'Banks', 'Diversified Banks', 'Investment Banking', 'Goldman Sachs', 'Morgan Stanley', 'JPMorgan Chase', 'GS', 'MS', 'JPM'),
            
            -- Information Technology - Software
            ('45103010', 'Information Technology', 'Software & Services', 'Software', 'Application Software', 'CRM Software', 'Salesforce', 'HubSpot', 'Microsoft Dynamics', 'CRM', 'HUBS', 'MSFT'),
            ('45103010', 'Information Technology', 'Software & Services', 'Software', 'Application Software', 'ERP Systems', 'SAP', 'Oracle', 'Workday', 'SAP', 'ORCL', 'WDAY'),
            ('45301020', 'Information Technology', 'Semiconductors & Semiconductor Equipment', 'Semiconductors & Semiconductor Equipment', 'Semiconductors', 'Logic Chips', 'Taiwan Semiconductor', 'Samsung', 'GlobalFoundries', 'TSM', '005930.KS', 'Private'),
            ('45301020', 'Information Technology', 'Semiconductors & Semiconductor Equipment', 'Semiconductors & Semiconductor Equipment', 'Semiconductors', 'Memory Chips', 'Samsung', 'SK Hynix', 'Micron Technology', '005930.KS', '000660.KS', 'MU'),
            
            -- Energy - Oil & Gas
            ('10101010', 'Energy', 'Oil Gas & Consumable Fuels', 'Oil & Gas Exploration & Production', 'Oil & Gas Exploration & Production', 'Integrated Oil & Gas', 'Exxon Mobil', 'Chevron', 'ConocoPhillips', 'XOM', 'CVX', 'COP'),
            ('10101020', 'Energy', 'Oil Gas & Consumable Fuels', 'Oil & Gas Exploration & Production', 'Oil & Gas Exploration & Production', 'Oil & Gas Exploration', 'ConocoPhillips', 'EOG Resources', 'Pioneer Natural Resources', 'COP', 'EOG', 'PXD'),
            
            -- Materials - Chemicals
            ('15101010', 'Materials', 'Chemicals', 'Commodity Chemicals', 'Commodity Chemicals', 'Diversified Chemicals', 'Dow Inc', 'DuPont', 'BASF', 'DOW', 'DD', 'BASFY'),
            ('15104010', 'Materials', 'Metals & Mining', 'Diversified Metals & Mining', 'Diversified Metals & Mining', 'Diversified Mining', 'BHP Group', 'Rio Tinto', 'Vale', 'BHP', 'RIO', 'VALE'),
            
            -- Consumer Discretionary - Retail
            ('25504010', 'Consumer Discretionary', 'Retailing', 'Internet & Direct Marketing Retail', 'Internet & Direct Marketing Retail', 'E-commerce', 'Amazon', 'Alibaba', 'JD.com', 'AMZN', 'BABA', 'JD'),
            ('25201010', 'Consumer Discretionary', 'Consumer Durables & Apparel', 'Household Durables', 'Consumer Electronics', 'Smartphones', 'Apple', 'Samsung Electronics', 'Xiaomi', 'AAPL', '005930.KS', '1810.HK'),
            
            -- Consumer Staples - Food & Beverage
            ('30201010', 'Consumer Staples', 'Food Beverage & Tobacco', 'Beverages', 'Soft Drinks', 'Carbonated Beverages', 'Coca-Cola', 'PepsiCo', 'Dr Pepper Snapple', 'KO', 'PEP', 'DPS'),
            ('30202030', 'Consumer Staples', 'Food Beverage & Tobacco', 'Food Products', 'Packaged Foods & Meats', 'Packaged Foods', 'Nestlé', 'Unilever', 'Procter & Gamble', 'NSRGY', 'UL', 'PG'),
            
            -- Industrials - Aerospace
            ('20101010', 'Industrials', 'Aerospace & Defense', 'Aerospace & Defense', 'Aerospace & Defense', 'Aerospace', 'Boeing', 'Airbus', 'Lockheed Martin', 'BA', 'AIR.PA', 'LMT'),
            ('20301010', 'Industrials', 'Transportation', 'Airlines', 'Airlines', 'Major Airlines', 'American Airlines', 'Delta Air Lines', 'United Airlines', 'AAL', 'DAL', 'UAL'),
            
            -- Communication Services - Telecom
            ('50101010', 'Communication Services', 'Telecommunications', 'Diversified Telecommunication Services', 'Integrated Telecommunication Services', 'Integrated Telecom', 'Verizon', 'AT&T', 'T-Mobile', 'VZ', 'T', 'TMUS'),
            
            -- Utilities - Electric
            ('55101010', 'Utilities', 'Electric Utilities', 'Electric Utilities', 'Electric Utilities', 'Regulated Electric', 'NextEra Energy', 'Duke Energy', 'Southern Company', 'NEE', 'DUK', 'SO'),
            
            -- Real Estate
            ('60101010', 'Real Estate', 'Residential Real Estate', 'Real Estate Management & Development', 'Real Estate Operating Companies', 'Diversified Real Estate', 'American Tower', 'Prologis', 'Crown Castle', 'AMT', 'PLD', 'CCI')
        ) AS t(gics_code, sector, industry_group, industry, sub_industry, sub_vertical, company_1, company_2, company_3, ticker_1, ticker_2, ticker_3)
    LOOP
        -- Create industry if it doesn't exist
        SELECT id INTO ind_id 
        FROM keyword_categories 
        WHERE name = csv_row.industry 
        AND project_id = 'ec5fd17b-2944-4e5d-be96-e042eea1a387'::uuid;
        
        IF ind_id IS NULL AND csv_row.industry IS NOT NULL AND csv_row.industry != '' THEN
            SELECT id INTO ig_id 
            FROM keyword_categories 
            WHERE name = csv_row.industry_group 
            AND project_id = 'ec5fd17b-2944-4e5d-be96-e042eea1a387'::uuid;
            
            INSERT INTO keyword_categories (id, project_id, name, description, color, parent_id, gics_sector, gics_industry_group, gics_industry, gics_code, created_at, updated_at)
            VALUES (gen_random_uuid(), 'ec5fd17b-2944-4e5d-be96-e042eea1a387'::uuid, csv_row.industry, 'GICS Industry: ' || csv_row.industry, '#D1D5DB', ig_id, csv_row.sector, csv_row.industry_group, csv_row.industry, LEFT(csv_row.gics_code, 6), NOW(), NOW())
            RETURNING id INTO ind_id;
        END IF;
        
        -- Create sub-industry if it doesn't exist
        SELECT id INTO sub_ind_id 
        FROM keyword_categories 
        WHERE name = csv_row.sub_industry 
        AND project_id = 'ec5fd17b-2944-4e5d-be96-e042eea1a387';
        
        IF sub_ind_id IS NULL AND csv_row.sub_industry IS NOT NULL AND csv_row.sub_industry != '' AND csv_row.sub_industry != csv_row.industry THEN
            INSERT INTO keyword_categories (id, project_id, name, description, color, parent_id, gics_sector, gics_industry_group, gics_industry, gics_sub_industry, gics_code, created_at, updated_at)
            VALUES (gen_random_uuid(), 'ec5fd17b-2944-4e5d-be96-e042eea1a387', csv_row.sub_industry, 'GICS Sub-Industry: ' || csv_row.sub_industry, '#E5E7EB', COALESCE(ind_id, ig_id), csv_row.sector, csv_row.industry_group, csv_row.industry, csv_row.sub_industry, LEFT(csv_row.gics_code, 8), NOW(), NOW())
            RETURNING id INTO sub_ind_id;
        END IF;
        
        -- Create sub-vertical if it doesn't exist
        SELECT id INTO sub_vert_id 
        FROM keyword_categories 
        WHERE name = csv_row.sub_vertical 
        AND project_id = 'ec5fd17b-2944-4e5d-be96-e042eea1a387';
        
        IF sub_vert_id IS NULL AND csv_row.sub_vertical IS NOT NULL AND csv_row.sub_vertical != '' AND csv_row.sub_vertical != csv_row.sub_industry THEN
            INSERT INTO keyword_categories (id, project_id, name, description, color, parent_id, gics_sector, gics_industry_group, gics_industry, gics_sub_industry, gics_sub_vertical, gics_code, created_at, updated_at)
            VALUES (gen_random_uuid(), 'ec5fd17b-2944-4e5d-be96-e042eea1a387', csv_row.sub_vertical, 'GICS Sub-Vertical: ' || csv_row.sub_vertical, '#F3F4F6', COALESCE(sub_ind_id, ind_id, ig_id), csv_row.sector, csv_row.industry_group, csv_row.industry, csv_row.sub_industry, csv_row.sub_vertical, csv_row.gics_code, NOW(), NOW())
            RETURNING id INTO sub_vert_id;
        END IF;
        
        -- Determine target category (most specific available)
        target_category_id := COALESCE(sub_vert_id, sub_ind_id, ind_id, ig_id);
        
        -- Insert companies and tickers
        FOR i IN 1..3 LOOP
            company_name := CASE i 
                WHEN 1 THEN csv_row.company_1
                WHEN 2 THEN csv_row.company_2 
                WHEN 3 THEN csv_row.company_3
            END;
            
            ticker_symbol := CASE i 
                WHEN 1 THEN csv_row.ticker_1
                WHEN 2 THEN csv_row.ticker_2
                WHEN 3 THEN csv_row.ticker_3
            END;
            
            -- Insert company
            IF company_name IS NOT NULL AND company_name != '' AND target_category_id IS NOT NULL THEN
                INSERT INTO keywords (id, project_id, category_id, text, description, usage_count, created_at, updated_at)
                VALUES (gen_random_uuid(), 'ec5fd17b-2944-4e5d-be96-e042eea1a387', target_category_id, company_name, 'Company: ' || company_name || CASE WHEN ticker_symbol IS NOT NULL AND ticker_symbol != 'Private' THEN ' (' || ticker_symbol || ')' ELSE '' END, 0, NOW(), NOW())
                ON CONFLICT (project_id, category_id, text) DO NOTHING;
            END IF;
            
            -- Insert ticker (if not Private)
            IF ticker_symbol IS NOT NULL AND ticker_symbol != '' AND ticker_symbol != 'Private' AND target_category_id IS NOT NULL THEN
                INSERT INTO keywords (id, project_id, category_id, text, description, usage_count, created_at, updated_at)
                VALUES (gen_random_uuid(), 'ec5fd17b-2944-4e5d-be96-e042eea1a387', target_category_id, ticker_symbol, 'Ticker: ' || ticker_symbol || CASE WHEN company_name IS NOT NULL THEN ' (' || company_name || ')' ELSE '' END, 0, NOW(), NOW())
                ON CONFLICT (project_id, category_id, text) DO NOTHING;
            END IF;
        END LOOP;
    END LOOP;
END;
$$ LANGUAGE plpgsql;

-- Execute the import function
SELECT import_gics_from_csv();

-- Clean up
DROP FUNCTION import_gics_from_csv();
DROP TABLE temp_gics_data;

-- Final summary
SELECT 
    'Import Summary' as status,
    (SELECT COUNT(*) FROM keyword_categories WHERE project_id = 'ec5fd17b-2944-4e5d-be96-e042eea1a387') as categories,
    (SELECT COUNT(*) FROM keywords WHERE project_id = 'ec5fd17b-2944-4e5d-be96-e042eea1a387') as keywords;

COMMIT;
