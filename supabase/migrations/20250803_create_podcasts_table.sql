-- Migration: Create podcasts table for Qi Response Podcast Management System
-- Date: 2025-08-03
-- Description: Stores AI-generated financial analysis podcasts with rich metadata

-- Create podcasts table
CREATE TABLE IF NOT EXISTS public.podcasts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    title VARCHAR(500) NOT NULL,
    intro TEXT NOT NULL,
    takeaways JSONB NOT NULL DEFAULT '[]'::jsonb, -- Array of takeaway strings
    conclusion TEXT NOT NULL,
    duration INTEGER, -- Duration in minutes
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    play_count INTEGER DEFAULT 0,
    is_favorite BOOLEAN DEFAULT FALSE,
    tags JSONB DEFAULT '[]'::jsonb, -- Array of tag strings
    company_name VARCHAR(255),
    original_response TEXT NOT NULL -- Original AI response text
);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_podcasts_user_id ON public.podcasts(user_id);
CREATE INDEX IF NOT EXISTS idx_podcasts_created_at ON public.podcasts(created_at);
CREATE INDEX IF NOT EXISTS idx_podcasts_company_name ON public.podcasts(company_name);
CREATE INDEX IF NOT EXISTS idx_podcasts_is_favorite ON public.podcasts(is_favorite);
CREATE INDEX IF NOT EXISTS idx_podcasts_play_count ON public.podcasts(play_count);

-- Create GIN indexes for JSONB columns (for efficient searching)
CREATE INDEX IF NOT EXISTS idx_podcasts_takeaways_gin ON public.podcasts USING GIN(takeaways);
CREATE INDEX IF NOT EXISTS idx_podcasts_tags_gin ON public.podcasts USING GIN(tags);

-- Create full-text search index for searching podcast content
CREATE INDEX IF NOT EXISTS idx_podcasts_search ON public.podcasts 
USING GIN(to_tsvector('english', title || ' ' || intro || ' ' || conclusion || ' ' || original_response));

-- Enable Row Level Security (RLS)
ALTER TABLE public.podcasts ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
-- Users can only see their own podcasts
CREATE POLICY "Users can view their own podcasts" ON public.podcasts
    FOR SELECT USING (auth.uid() = user_id);

-- Users can insert their own podcasts
CREATE POLICY "Users can insert their own podcasts" ON public.podcasts
    FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Users can update their own podcasts
CREATE POLICY "Users can update their own podcasts" ON public.podcasts
    FOR UPDATE USING (auth.uid() = user_id);

-- Users can delete their own podcasts
CREATE POLICY "Users can delete their own podcasts" ON public.podcasts
    FOR DELETE USING (auth.uid() = user_id);

-- Create updated_at trigger
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_podcasts_updated_at 
    BEFORE UPDATE ON public.podcasts 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Grant permissions
GRANT ALL ON public.podcasts TO authenticated;
GRANT ALL ON public.podcasts TO service_role;
