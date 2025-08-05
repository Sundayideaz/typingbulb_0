-- ===================================================================
-- PODCASTS TABLE SETUP FOR TYPINGBULB
-- Copy and paste this entire script into your Supabase SQL Editor
-- ===================================================================

-- Drop table if exists (for clean setup)
DROP TABLE IF EXISTS public.podcasts CASCADE;

-- Create podcasts table
CREATE TABLE public.podcasts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    title VARCHAR(500) NOT NULL,
    intro TEXT NOT NULL,
    takeaways JSONB NOT NULL DEFAULT '[]'::jsonb,
    conclusion TEXT NOT NULL,
    duration INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    play_count INTEGER DEFAULT 0,
    is_favorite BOOLEAN DEFAULT FALSE,
    tags JSONB DEFAULT '[]'::jsonb,
    company_name VARCHAR(255),
    original_response TEXT NOT NULL
);

-- Create indexes for better performance
CREATE INDEX idx_podcasts_user_id ON public.podcasts(user_id);
CREATE INDEX idx_podcasts_created_at ON public.podcasts(created_at);
CREATE INDEX idx_podcasts_company_name ON public.podcasts(company_name);
CREATE INDEX idx_podcasts_is_favorite ON public.podcasts(is_favorite);
CREATE INDEX idx_podcasts_play_count ON public.podcasts(play_count);

-- Create GIN indexes for JSONB columns
CREATE INDEX idx_podcasts_takeaways_gin ON public.podcasts USING GIN(takeaways);
CREATE INDEX idx_podcasts_tags_gin ON public.podcasts USING GIN(tags);

-- Create full-text search index
CREATE INDEX idx_podcasts_search ON public.podcasts 
USING GIN(to_tsvector('english', title || ' ' || intro || ' ' || conclusion || ' ' || original_response));

-- Enable Row Level Security
ALTER TABLE public.podcasts ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own podcasts" ON public.podcasts
    FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own podcasts" ON public.podcasts
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own podcasts" ON public.podcasts
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own podcasts" ON public.podcasts
    FOR DELETE USING (auth.uid() = user_id);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create trigger
CREATE TRIGGER update_podcasts_updated_at 
    BEFORE UPDATE ON public.podcasts 
    FOR EACH ROW 
    EXECUTE FUNCTION update_updated_at_column();

-- Grant permissions
GRANT ALL ON public.podcasts TO authenticated;
GRANT ALL ON public.podcasts TO service_role;

-- ===================================================================
-- PODCAST FUNCTIONS
-- ===================================================================

-- Function to increment play count
CREATE OR REPLACE FUNCTION increment_podcast_play_count(podcast_id UUID)
RETURNS void AS $$
BEGIN
    UPDATE public.podcasts 
    SET play_count = play_count + 1 
    WHERE id = podcast_id AND user_id = auth.uid();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to get podcast statistics
CREATE OR REPLACE FUNCTION get_podcast_statistics()
RETURNS TABLE(
    total_podcasts BIGINT,
    total_favorites BIGINT,
    total_play_count BIGINT,
    avg_duration NUMERIC
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COUNT(*)::BIGINT as total_podcasts,
        COUNT(*) FILTER (WHERE is_favorite = true)::BIGINT as total_favorites,
        COALESCE(SUM(play_count), 0)::BIGINT as total_play_count,
        COALESCE(AVG(duration), 0)::NUMERIC as avg_duration
    FROM public.podcasts 
    WHERE user_id = auth.uid();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function for full-text search
CREATE OR REPLACE FUNCTION search_podcasts(search_query TEXT)
RETURNS TABLE(
    id UUID,
    user_id UUID,
    title VARCHAR(500),
    intro TEXT,
    takeaways JSONB,
    conclusion TEXT,
    duration INTEGER,
    created_at TIMESTAMP WITH TIME ZONE,
    updated_at TIMESTAMP WITH TIME ZONE,
    play_count INTEGER,
    is_favorite BOOLEAN,
    tags JSONB,
    company_name VARCHAR(255),
    original_response TEXT,
    rank REAL
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        p.id,
        p.user_id,
        p.title,
        p.intro,
        p.takeaways,
        p.conclusion,
        p.duration,
        p.created_at,
        p.updated_at,
        p.play_count,
        p.is_favorite,
        p.tags,
        p.company_name,
        p.original_response,
        ts_rank(to_tsvector('english', p.title || ' ' || p.intro || ' ' || p.conclusion || ' ' || p.original_response), plainto_tsquery('english', search_query)) as rank
    FROM public.podcasts p
    WHERE p.user_id = auth.uid()
    AND to_tsvector('english', p.title || ' ' || p.intro || ' ' || p.conclusion || ' ' || p.original_response) @@ plainto_tsquery('english', search_query)
    ORDER BY rank DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Grant execute permissions on functions
GRANT EXECUTE ON FUNCTION increment_podcast_play_count(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_podcast_statistics() TO authenticated;
GRANT EXECUTE ON FUNCTION search_podcasts(TEXT) TO authenticated;

-- ===================================================================
-- VERIFICATION
-- ===================================================================

-- Test that the table was created successfully
SELECT 'Podcasts table created successfully!' as status;

-- Show table structure
SELECT column_name, data_type, is_nullable 
FROM information_schema.columns 
WHERE table_name = 'podcasts' 
AND table_schema = 'public'
ORDER BY ordinal_position;
