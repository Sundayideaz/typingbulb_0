-- Create prompt_enhancement_categories table
CREATE TABLE IF NOT EXISTS prompt_enhancement_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    description TEXT,
    user_id UUID NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create prompt_enhancements table
CREATE TABLE IF NOT EXISTS prompt_enhancements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    content TEXT NOT NULL,
    category_id UUID REFERENCES prompt_enhancement_categories(id) ON DELETE SET NULL,
    node_ids TEXT[] DEFAULT '{}',
    user_id UUID NOT NULL,
    project_id UUID NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    tags TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_prompt_enhancements_user_id ON prompt_enhancements(user_id);
CREATE INDEX IF NOT EXISTS idx_prompt_enhancements_project_id ON prompt_enhancements(project_id);
CREATE INDEX IF NOT EXISTS idx_prompt_enhancements_category_id ON prompt_enhancements(category_id);
CREATE INDEX IF NOT EXISTS idx_prompt_enhancements_is_active ON prompt_enhancements(is_active);

CREATE INDEX IF NOT EXISTS idx_prompt_enhancement_categories_user_id ON prompt_enhancement_categories(user_id);

-- Enable Row Level Security (RLS)
ALTER TABLE prompt_enhancement_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE prompt_enhancements ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for prompt_enhancement_categories
CREATE POLICY "Users can view their own categories" ON prompt_enhancement_categories
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own categories" ON prompt_enhancement_categories
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own categories" ON prompt_enhancement_categories
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own categories" ON prompt_enhancement_categories
    FOR DELETE USING (auth.uid() = user_id);

-- Create RLS policies for prompt_enhancements
CREATE POLICY "Users can view their own enhancements" ON prompt_enhancements
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own enhancements" ON prompt_enhancements
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own enhancements" ON prompt_enhancements
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own enhancements" ON prompt_enhancements
    FOR DELETE USING (auth.uid() = user_id);

-- Create function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers to automatically update updated_at
CREATE TRIGGER update_prompt_enhancement_categories_updated_at 
    BEFORE UPDATE ON prompt_enhancement_categories 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_prompt_enhancements_updated_at 
    BEFORE UPDATE ON prompt_enhancements 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
