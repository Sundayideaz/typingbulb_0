-- Add settings column to projects table
ALTER TABLE public.projects ADD COLUMN IF NOT EXISTS settings TEXT;

-- Add comment to explain the purpose of the column
COMMENT ON COLUMN public.projects.settings IS 'JSON-serialized project settings including layers, theme preferences, and other configuration';
