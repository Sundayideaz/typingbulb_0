-- Migration to add settings column to projects table
ALTER TABLE projects ADD COLUMN IF NOT EXISTS settings TEXT;

-- Update existing rows to have an empty settings object if null
UPDATE projects SET settings = '{}' WHERE settings IS NULL;

-- Add comment to the column
COMMENT ON COLUMN projects.settings IS 'JSON string containing project settings including layers, keywords, and other configuration';
