-- Quick script to add sample analytics data to existing prompt enhancements
-- Run this in your Supabase SQL Editor to see analytics immediately

-- First, add the necessary columns (safe to run multiple times)
ALTER TABLE prompt_enhancements 
ADD COLUMN IF NOT EXISTS ai_provider VARCHAR(50),
ADD COLUMN IF NOT EXISTS ai_model VARCHAR(100),
ADD COLUMN IF NOT EXISTS estimated_cost DECIMAL(10,6),
ADD COLUMN IF NOT EXISTS api_response_time INTEGER;

-- Add sample data to existing enhancements
UPDATE prompt_enhancements 
SET 
    ai_provider = CASE 
        WHEN random() < 0.4 THEN 'OpenAI'
        WHEN random() < 0.7 THEN 'Claude'
        WHEN random() < 0.9 THEN 'Perplexity'
        ELSE 'Gemini'
    END,
    ai_model = CASE 
        WHEN ai_provider = 'OpenAI' THEN 'gpt-4.1'
        WHEN ai_provider = 'Claude' THEN 'claude-3.5-sonnet'
        WHEN ai_provider = 'Perplexity' THEN 'perplexity-sonar'
        ELSE 'gemini-pro'
    END,
    estimated_cost = (random() * 0.05 + 0.001)::decimal(10,6),
    api_response_time = (random() * 3000 + 500)::integer
WHERE ai_provider IS NULL;

-- Verify the data was added
SELECT 
    ai_provider,
    COUNT(*) as count,
    AVG(estimated_cost) as avg_cost,
    AVG(api_response_time) as avg_response_time
FROM prompt_enhancements 
WHERE ai_provider IS NOT NULL
GROUP BY ai_provider
ORDER BY count DESC;
