-- Database functions for podcast management
-- Date: 2025-08-03

-- Function to increment podcast play count
CREATE OR REPLACE FUNCTION increment_podcast_play_count(podcast_id UUID)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    UPDATE public.podcasts 
    SET play_count = play_count + 1,
        updated_at = NOW()
    WHERE id = podcast_id 
    AND user_id = auth.uid();
END;
$$;

-- Function to get podcast statistics for a user
CREATE OR REPLACE FUNCTION get_user_podcast_stats()
RETURNS TABLE (
    total_podcasts BIGINT,
    total_play_count BIGINT,
    favorite_count BIGINT,
    average_duration NUMERIC
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COUNT(*) as total_podcasts,
        COALESCE(SUM(play_count), 0) as total_play_count,
        COUNT(*) FILTER (WHERE is_favorite = true) as favorite_count,
        COALESCE(AVG(duration), 0) as average_duration
    FROM public.podcasts 
    WHERE user_id = auth.uid();
END;
$$;

-- Function to search podcasts with full-text search
CREATE OR REPLACE FUNCTION search_user_podcasts(search_query TEXT)
RETURNS TABLE (
    id UUID,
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
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    RETURN QUERY
    SELECT 
        p.id,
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
        ts_rank(
            to_tsvector('english', p.title || ' ' || p.intro || ' ' || p.conclusion || ' ' || p.original_response),
            plainto_tsquery('english', search_query)
        ) as rank
    FROM public.podcasts p
    WHERE p.user_id = auth.uid()
    AND to_tsvector('english', p.title || ' ' || p.intro || ' ' || p.conclusion || ' ' || p.original_response) 
        @@ plainto_tsquery('english', search_query)
    ORDER BY rank DESC, p.created_at DESC;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION increment_podcast_play_count(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION get_user_podcast_stats() TO authenticated;
GRANT EXECUTE ON FUNCTION search_user_podcasts(TEXT) TO authenticated;
