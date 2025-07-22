-- Add settings column to projects table if it doesn't exist
ALTER TABLE projects ADD COLUMN IF NOT EXISTS settings JSONB;

-- Initialize settings for existing projects
UPDATE projects 
SET settings = '{"theme":"light","visualizationMode":"standard","defaultLayer":0,"autoSave":true,"layers":[{"id":"default-layer","name":"Default Layer","position":0,"color":"#3B82F6","createdAt":"2023-01-01T00:00:00.000Z"}]}'
WHERE settings IS NULL;

-- Verify the column was added
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'projects' AND column_name = 'settings';
