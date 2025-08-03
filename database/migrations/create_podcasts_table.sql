-- Migration: Create podcasts table for Qi Response Podcast feature
-- Run this if you want to move from localStorage to SQL database

CREATE TABLE IF NOT EXISTS podcasts (
    id VARCHAR(36) PRIMARY KEY,
    title VARCHAR(500) NOT NULL,
    intro TEXT NOT NULL,
    takeaways JSON NOT NULL, -- Array of takeaway strings
    conclusion TEXT NOT NULL,
    duration INTEGER, -- Duration in minutes
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    play_count INTEGER DEFAULT 0,
    is_favorite BOOLEAN DEFAULT FALSE,
    tags JSON, -- Array of tag strings
    company_name VARCHAR(255),
    original_response LONGTEXT NOT NULL,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Indexes for better performance
CREATE INDEX idx_podcasts_created_at ON podcasts(created_at);
CREATE INDEX idx_podcasts_company_name ON podcasts(company_name);
CREATE INDEX idx_podcasts_is_favorite ON podcasts(is_favorite);
CREATE INDEX idx_podcasts_play_count ON podcasts(play_count);

-- Full-text search index for searching podcast content
CREATE FULLTEXT INDEX idx_podcasts_search ON podcasts(title, intro, conclusion, original_response);
