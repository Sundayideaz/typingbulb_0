-- AI Configuration Tables Migration
-- Creates database-driven AI configuration system to eliminate hardcoded values

-- 1. AI Response Structure Items Table
CREATE TABLE IF NOT EXISTS ai_response_structure_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    is_active BOOLEAN DEFAULT true,
    sort_order INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. AI Prompt Templates Table
CREATE TABLE IF NOT EXISTS ai_prompt_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    template_type VARCHAR(50) NOT NULL CHECK (template_type IN ('executive_brief', 'standard', 'custom')),
    template_content TEXT NOT NULL,
    variables JSONB DEFAULT '[]'::jsonb, -- Array of variable names
    is_active BOOLEAN DEFAULT true,
    is_default BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. AI Configurations Table
CREATE TABLE IF NOT EXISTS ai_configurations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    config_name VARCHAR(255) NOT NULL,
    takeaways_count INTEGER DEFAULT 5,
    prompt_template_id UUID REFERENCES ai_prompt_templates(id),
    response_structure_items JSONB DEFAULT '[]'::jsonb, -- Array of structure item IDs
    is_active BOOLEAN DEFAULT true,
    is_default BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_ai_response_structure_items_active ON ai_response_structure_items(is_active, sort_order);
CREATE INDEX IF NOT EXISTS idx_ai_prompt_templates_type_active ON ai_prompt_templates(template_type, is_active, is_default);
CREATE INDEX IF NOT EXISTS idx_ai_configurations_active_default ON ai_configurations(is_active, is_default);

-- Insert default response structure items
INSERT INTO ai_response_structure_items (name, description, sort_order) VALUES
('Financial Metrics', 'Include specific financial metrics and percentages', 1),
('Industry Benchmarks', 'Compare with industry benchmarks', 2),
('Risk Analysis', 'Highlight key risks and opportunities', 3),
('Actionable Insights', 'Provide actionable insights', 4),
('Market Context', 'Include relevant market context', 5)
ON CONFLICT DO NOTHING;

-- Insert default executive brief template
INSERT INTO ai_prompt_templates (name, template_type, template_content, variables, is_default) VALUES
('Executive Brief Template', 'executive_brief', 
'🎯 **EXECUTIVE BRIEF FORMAT** - Professional CEO-level analysis

Please structure your response with enhanced formatting:

## 🚀 Top {takeawaysCount} Key Takeaways
[📈 Prioritize future outlook insights and strategic implications]
[🎯 Number each takeaway clearly (1-{takeawaysCount})]
[💡 Focus on actionable intelligence and market opportunities]

## 💰 Financial Performance Analysis
[📊 MANDATORY: Compare vs previous quarter (-1Q) and same quarter previous year (-1Y)]
[📈 Include growth rates, margins, and key financial ratios]
[🎯 Highlight trends and inflection points]

## ⚙️ Operational Excellence Metrics
[📊 MANDATORY: Compare vs previous quarter (-1Q) and same quarter previous year (-1Y)]
[🔧 Focus on efficiency, productivity, and operational KPIs]
[📈 Identify operational strengths and improvement areas]

## 📰 Market Intelligence & Recent Developments
[🗞️ Latest relevant news and market developments]
[🌍 Industry trends and competitive landscape]
[📅 Time-sensitive information and upcoming events]

## 🎯 Expert Analysis & Strategic Insights
[👨‍💼 Recent analyst commentary and expert opinions]
[🔮 Forward-looking statements and predictions]
[⚖️ Risk assessment and opportunity analysis]

Response Requirements:
{structureRequirements}

## Sources
[All citations here - never inline]',
'["takeawaysCount", "structureRequirements"]'::jsonb,
true)
ON CONFLICT DO NOTHING;

-- Insert default configuration
INSERT INTO ai_configurations (config_name, takeaways_count, prompt_template_id, is_default) 
SELECT 
    'Default Executive Brief Configuration',
    5,
    pt.id,
    true
FROM ai_prompt_templates pt 
WHERE pt.template_type = 'executive_brief' AND pt.is_default = true
LIMIT 1
ON CONFLICT DO NOTHING;

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Apply triggers
CREATE TRIGGER update_ai_response_structure_items_updated_at 
    BEFORE UPDATE ON ai_response_structure_items 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_ai_prompt_templates_updated_at 
    BEFORE UPDATE ON ai_prompt_templates 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_ai_configurations_updated_at 
    BEFORE UPDATE ON ai_configurations 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Grant permissions (adjust as needed for your setup)
-- GRANT ALL ON ai_response_structure_items TO authenticated;
-- GRANT ALL ON ai_prompt_templates TO authenticated;
-- GRANT ALL ON ai_configurations TO authenticated;
