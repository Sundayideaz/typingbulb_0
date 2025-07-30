-- Create ticker_mappings table if it doesn't exist
CREATE TABLE IF NOT EXISTS ticker_mappings (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    ticker VARCHAR(10) NOT NULL,
    company_name VARCHAR(255) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_ticker_mappings_ticker ON ticker_mappings(ticker);
CREATE INDEX IF NOT EXISTS idx_ticker_mappings_company_name ON ticker_mappings(company_name);
CREATE INDEX IF NOT EXISTS idx_ticker_mappings_active ON ticker_mappings(is_active);

-- Create unique constraint to prevent duplicate ticker-company combinations
CREATE UNIQUE INDEX IF NOT EXISTS idx_ticker_mappings_unique 
ON ticker_mappings(ticker, company_name) WHERE is_active = true;

-- Insert common ticker mappings
INSERT INTO ticker_mappings (ticker, company_name, is_active) VALUES
    ('MSFT', 'Microsoft', true),
    ('AAPL', 'Apple', true),
    ('GOOGL', 'Google', true),
    ('GOOG', 'Google', true),
    ('AMZN', 'Amazon', true),
    ('TSLA', 'Tesla', true),
    ('META', 'Meta', true),
    ('NVDA', 'NVIDIA', true),
    ('NFLX', 'Netflix', true),
    ('CRM', 'Salesforce', true),
    ('ORCL', 'Oracle', true),
    ('IBM', 'IBM', true),
    ('INTC', 'Intel', true),
    ('AMD', 'AMD', true),
    ('UBER', 'Uber', true),
    ('LYFT', 'Lyft', true),
    ('SPOT', 'Spotify', true),
    ('SNAP', 'Snapchat', true),
    ('TWTR', 'Twitter', true),
    ('ZM', 'Zoom', true),
    ('DOCU', 'DocuSign', true),
    ('PFE', 'Pfizer', true),
    ('JNJ', 'Johnson & Johnson', true),
    ('MRK', 'Merck', true),
    ('ABBV', 'AbbVie', true),
    ('BMY', 'Bristol Myers Squibb', true),
    ('LLY', 'Eli Lilly', true),
    ('GILD', 'Gilead Sciences', true),
    ('AMGN', 'Amgen', true),
    ('BIIB', 'Biogen', true),
    ('REGN', 'Regeneron', true)
ON CONFLICT (ticker, company_name) WHERE is_active = true DO NOTHING;

-- Create a function to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_ticker_mappings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger to automatically update updated_at
DROP TRIGGER IF EXISTS update_ticker_mappings_updated_at ON ticker_mappings;
CREATE TRIGGER update_ticker_mappings_updated_at
    BEFORE UPDATE ON ticker_mappings
    FOR EACH ROW
    EXECUTE FUNCTION update_ticker_mappings_updated_at();
