/*
  # Fix User Registration Policies

  This migration addresses the "Database error saving new user" issue by:
  1. Adding a policy to allow user profile creation during registration
  2. Ensuring the handle_new_user trigger function exists and works correctly
  3. Adding proper RLS policies for the registration flow

  ## Changes Made
  - Add INSERT policy for authenticated users to create their own profile
  - Create or update the handle_new_user trigger function
  - Ensure the trigger is properly set up on auth.users
*/

-- First, let's create the handle_new_user function if it doesn't exist
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.users (id, email, first_name, last_name, email_verified, role)
  VALUES (
    new.id,
    new.email,
    COALESCE(new.raw_user_meta_data->>'first_name', 'User'),
    COALESCE(new.raw_user_meta_data->>'last_name', ''),
    CASE WHEN new.email_confirmed_at IS NOT NULL THEN true ELSE false END,
    'user'
  );
  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create the trigger on auth.users if it doesn't exist
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Add policy to allow authenticated users to insert their own profile
-- This is needed for cases where the trigger doesn't work or manual profile creation is needed
DROP POLICY IF EXISTS "Users can create own profile" ON users;
CREATE POLICY "Users can create own profile"
  ON users
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Also add a policy for service role to insert user profiles (for the trigger)
DROP POLICY IF EXISTS "Service role can insert user profiles" ON users;
CREATE POLICY "Service role can insert user profiles"
  ON users
  FOR INSERT
  TO service_role
  WITH CHECK (true);

-- Ensure the existing policies are still in place
DO $$
BEGIN
  -- Check if the read policy exists, if not create it
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'users' 
    AND policyname = 'Users can read own profile'
  ) THEN
    CREATE POLICY "Users can read own profile"
      ON users
      FOR SELECT
      TO authenticated
      USING (auth.uid() = id);
  END IF;

  -- Check if the update policy exists, if not create it
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'users' 
    AND policyname = 'Users can update own profile'
  ) THEN
    CREATE POLICY "Users can update own profile"
      ON users
      FOR UPDATE
      TO authenticated
      USING (auth.uid() = id);
  END IF;
END $$;

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT ALL ON public.users TO authenticated;
GRANT USAGE ON SCHEMA public TO service_role;
GRANT ALL ON public.users TO service_role;