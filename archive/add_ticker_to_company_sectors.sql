-- Add ticker column to company_sectors table
ALTER TABLE company_sectors 
ADD COLUMN ticker VARCHAR(10);

-- Add some sample ticker data for common companies
UPDATE company_sectors SET ticker = 'MSFT' WHERE company_name = 'Microsoft';
UPDATE company_sectors SET ticker = 'AAPL' WHERE company_name = 'Apple';
UPDATE company_sectors SET ticker = 'GOOGL' WHERE company_name = 'Google';
UPDATE company_sectors SET ticker = 'AMZN' WHERE company_name = 'Amazon';
UPDATE company_sectors SET ticker = 'TSLA' WHERE company_name = 'Tesla';
UPDATE company_sectors SET ticker = 'META' WHERE company_name = 'Meta';
UPDATE company_sectors SET ticker = 'NVDA' WHERE company_name = 'NVIDIA';
UPDATE company_sectors SET ticker = 'NFLX' WHERE company_name = 'Netflix';
UPDATE company_sectors SET ticker = 'CRM' WHERE company_name = 'Salesforce';
UPDATE company_sectors SET ticker = 'ORCL' WHERE company_name = 'Oracle';
UPDATE company_sectors SET ticker = 'IBM' WHERE company_name = 'IBM';
UPDATE company_sectors SET ticker = 'INTC' WHERE company_name = 'Intel';
UPDATE company_sectors SET ticker = 'AMD' WHERE company_name = 'AMD';
UPDATE company_sectors SET ticker = 'UBER' WHERE company_name = 'Uber';
UPDATE company_sectors SET ticker = 'LYFT' WHERE company_name = 'Lyft';
UPDATE company_sectors SET ticker = 'SPOT' WHERE company_name = 'Spotify';
UPDATE company_sectors SET ticker = 'SNAP' WHERE company_name = 'Snapchat';
UPDATE company_sectors SET ticker = 'TWTR' WHERE company_name = 'Twitter';
UPDATE company_sectors SET ticker = 'ZM' WHERE company_name = 'Zoom';
UPDATE company_sectors SET ticker = 'DOCU' WHERE company_name = 'DocuSign';

-- Pharmaceutical companies
UPDATE company_sectors SET ticker = 'PFE' WHERE company_name = 'Pfizer';
UPDATE company_sectors SET ticker = 'JNJ' WHERE company_name = 'Johnson & Johnson';
UPDATE company_sectors SET ticker = 'MRK' WHERE company_name = 'Merck';
UPDATE company_sectors SET ticker = 'ABBV' WHERE company_name = 'AbbVie';
UPDATE company_sectors SET ticker = 'BMY' WHERE company_name = 'Bristol Myers Squibb';
UPDATE company_sectors SET ticker = 'LLY' WHERE company_name = 'Eli Lilly';
UPDATE company_sectors SET ticker = 'GILD' WHERE company_name = 'Gilead Sciences';
UPDATE company_sectors SET ticker = 'AMGN' WHERE company_name = 'Amgen';
UPDATE company_sectors SET ticker = 'BIIB' WHERE company_name = 'Biogen';
UPDATE company_sectors SET ticker = 'REGN' WHERE company_name = 'Regeneron';

-- Create an index on ticker for faster lookups
CREATE INDEX IF NOT EXISTS idx_company_sectors_ticker ON company_sectors(ticker);

-- Create a unique constraint to prevent duplicate tickers
ALTER TABLE company_sectors 
ADD CONSTRAINT unique_ticker UNIQUE (ticker);
