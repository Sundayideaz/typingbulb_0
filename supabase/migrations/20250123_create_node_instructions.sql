-- Create node_instructions table for storing node-specific AI prompt instructions
CREATE TABLE IF NOT EXISTS node_instructions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  node_name VARCHAR(255) NOT NULL UNIQUE,
  instruction_text TEXT NOT NULL,
  keywords TEXT[], -- Array of specific keywords for this node
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_node_instructions_node_name ON node_instructions(node_name);
CREATE INDEX IF NOT EXISTS idx_node_instructions_active ON node_instructions(is_active);

-- Insert initial data for earnings node
INSERT INTO node_instructions (node_name, instruction_text, keywords) VALUES 
('earnings', 
 'When answering this question, please focus on the following key concepts as applicable: mou, nrr, users, customers, kpis, suppliers, usage, workloads, transactions, subscribers, bookings, billings, revenues, segments, geographies, products, strategy, partnerships, investments, capital expenditure, dividend, share buyback, cash, net debt, leverage', 
 ARRAY['mou', 'nrr', 'users', 'customers', 'kpis', 'suppliers', 'usage', 'workloads', 'transactions', 'subscribers', 'bookings', 'billings', 'revenues', 'segments', 'geographies', 'products', 'strategy', 'partnerships', 'investments', 'capital expenditure', 'dividend', 'share buyback', 'cash', 'net debt', 'leverage'])
ON CONFLICT (node_name) DO NOTHING;

-- Insert additional node instructions
INSERT INTO node_instructions (node_name, instruction_text, keywords) VALUES 
('financial', 
 'When answering this question, please focus on the following financial concepts as applicable: revenue growth, profit margins, cash flow, debt levels, return on equity, operating efficiency, financial ratios, balance sheet strength, income statement analysis, working capital, free cash flow, ebitda, gross margin, operating margin, net margin, current ratio, debt to equity, interest coverage',
 ARRAY['revenue growth', 'profit margins', 'cash flow', 'debt levels', 'return on equity', 'operating efficiency', 'financial ratios', 'balance sheet strength', 'income statement analysis', 'working capital', 'free cash flow', 'ebitda', 'gross margin', 'operating margin', 'net margin', 'current ratio', 'debt to equity', 'interest coverage']),

('market', 
 'When answering this question, please focus on the following market concepts as applicable: market share, competitive landscape, industry trends, customer segments, pricing strategy, market penetration, brand positioning, competitive advantages, market dynamics, growth opportunities, total addressable market, market saturation, customer acquisition cost, customer lifetime value',
 ARRAY['market share', 'competitive landscape', 'industry trends', 'customer segments', 'pricing strategy', 'market penetration', 'brand positioning', 'competitive advantages', 'market dynamics', 'growth opportunities', 'total addressable market', 'market saturation', 'customer acquisition cost', 'customer lifetime value']),

('technology', 
 'When answering this question, please focus on the following technology concepts as applicable: innovation, digital transformation, R&D investments, technology stack, automation, cloud adoption, data analytics, artificial intelligence, cybersecurity, scalability, platform architecture, api integration, software development, tech infrastructure, data management',
 ARRAY['innovation', 'digital transformation', 'R&D investments', 'technology stack', 'automation', 'cloud adoption', 'data analytics', 'artificial intelligence', 'cybersecurity', 'scalability', 'platform architecture', 'api integration', 'software development', 'tech infrastructure', 'data management']),

('operations', 
 'When answering this question, please focus on the following operational concepts as applicable: operational efficiency, supply chain, logistics, manufacturing, quality control, process optimization, cost management, productivity, capacity utilization, inventory management, vendor relationships, operational metrics, performance indicators, resource allocation',
 ARRAY['operational efficiency', 'supply chain', 'logistics', 'manufacturing', 'quality control', 'process optimization', 'cost management', 'productivity', 'capacity utilization', 'inventory management', 'vendor relationships', 'operational metrics', 'performance indicators', 'resource allocation'])
ON CONFLICT (node_name) DO NOTHING;

-- Create function to update the updated_at timestamp
CREATE OR REPLACE FUNCTION update_node_instructions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to automatically update updated_at
CREATE TRIGGER trigger_update_node_instructions_updated_at
  BEFORE UPDATE ON node_instructions
  FOR EACH ROW
  EXECUTE FUNCTION update_node_instructions_updated_at();
