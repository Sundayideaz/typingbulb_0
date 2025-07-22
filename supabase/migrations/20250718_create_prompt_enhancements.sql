-- Create prompt enhancement categories table
CREATE TABLE IF NOT EXISTS prompt_enhancement_categories (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  description TEXT,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create prompt enhancements table
CREATE TABLE IF NOT EXISTS prompt_enhancements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  content TEXT NOT NULL,
  category_id UUID REFERENCES prompt_enhancement_categories(id) ON DELETE SET NULL,
  node_ids TEXT[] DEFAULT '{}',
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  project_id UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  is_active BOOLEAN DEFAULT TRUE,
  tags TEXT[] DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Add indexes for better performance
CREATE INDEX IF NOT EXISTS prompt_enhancements_project_id_idx ON prompt_enhancements(project_id);
CREATE INDEX IF NOT EXISTS prompt_enhancements_user_id_idx ON prompt_enhancements(user_id);
CREATE INDEX IF NOT EXISTS prompt_enhancement_categories_user_id_idx ON prompt_enhancement_categories(user_id);

-- Add RLS policies
ALTER TABLE prompt_enhancements ENABLE ROW LEVEL SECURITY;
ALTER TABLE prompt_enhancement_categories ENABLE ROW LEVEL SECURITY;

-- Create policies for prompt_enhancements
CREATE POLICY "Users can view their own prompt enhancements" 
  ON prompt_enhancements FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own prompt enhancements" 
  ON prompt_enhancements FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own prompt enhancements" 
  ON prompt_enhancements FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own prompt enhancements" 
  ON prompt_enhancements FOR DELETE 
  USING (auth.uid() = user_id);

-- Create policies for prompt_enhancement_categories
CREATE POLICY "Users can view their own prompt enhancement categories" 
  ON prompt_enhancement_categories FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own prompt enhancement categories" 
  ON prompt_enhancement_categories FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own prompt enhancement categories" 
  ON prompt_enhancement_categories FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own prompt enhancement categories" 
  ON prompt_enhancement_categories FOR DELETE 
  USING (auth.uid() = user_id);
