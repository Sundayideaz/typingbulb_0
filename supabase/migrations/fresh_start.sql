-- Start with a clean slate
DROP TABLE IF EXISTS password_resets CASCADE;
DROP TABLE IF EXISTS user_sessions CASCADE;
DROP TABLE IF EXISTS projects CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create users table with simplified schema
CREATE TABLE users (
  id UUID PRIMARY KEY,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  role TEXT DEFAULT 'user'
);

-- Create projects table
CREATE TABLE projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  network_state JSONB NOT NULL DEFAULT '{}',
  settings JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT now(),
  last_modified TIMESTAMPTZ DEFAULT now(),
  is_public BOOLEAN DEFAULT false
);

-- Create user_sessions table
CREATE TABLE user_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  session_token TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now(),
  last_accessed TIMESTAMPTZ DEFAULT now(),
  ip_address TEXT,
  user_agent TEXT
);

-- Create password_resets table
CREATE TABLE password_resets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token TEXT UNIQUE NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  used BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE password_resets ENABLE ROW LEVEL SECURITY;

-- Create policies for users table
CREATE POLICY users_select_policy ON users
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY users_insert_policy ON users
  FOR INSERT WITH CHECK (true);

CREATE POLICY users_update_policy ON users
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY users_delete_policy ON users
  FOR DELETE USING (auth.uid() = id);

-- Create policies for projects table
CREATE POLICY projects_select_policy ON projects
  FOR SELECT USING (user_id = auth.uid() OR is_public = true);

CREATE POLICY projects_insert_policy ON projects
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY projects_update_policy ON projects
  FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY projects_delete_policy ON projects
  FOR DELETE USING (user_id = auth.uid());

-- Create policies for user_sessions table
CREATE POLICY user_sessions_select_policy ON user_sessions
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY user_sessions_insert_policy ON user_sessions
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY user_sessions_update_policy ON user_sessions
  FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY user_sessions_delete_policy ON user_sessions
  FOR DELETE USING (user_id = auth.uid());

-- Create policies for password_resets table
CREATE POLICY password_resets_select_policy ON password_resets
  FOR SELECT USING (user_id = auth.uid());

CREATE POLICY password_resets_insert_policy ON password_resets
  FOR INSERT WITH CHECK (user_id = auth.uid());

CREATE POLICY password_resets_update_policy ON password_resets
  FOR UPDATE USING (user_id = auth.uid());

CREATE POLICY password_resets_delete_policy ON password_resets
  FOR DELETE USING (user_id = auth.uid());

-- Grant permissions
GRANT ALL ON users TO service_role;
GRANT ALL ON projects TO service_role;
GRANT ALL ON user_sessions TO service_role;
GRANT ALL ON password_resets TO service_role;

GRANT ALL ON users TO authenticated;
GRANT ALL ON projects TO authenticated;
GRANT ALL ON user_sessions TO authenticated;
GRANT ALL ON password_resets TO authenticated;

GRANT USAGE ON SCHEMA public TO authenticated;

-- Create a function to handle new user creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, name, created_at, updated_at, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.email),
    NOW(),
    NOW(),
    'user'
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for new user creation
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
