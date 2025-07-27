-- Modify the users table to match the application's expectations
ALTER TABLE users 
  ADD COLUMN first_name TEXT,
  ADD COLUMN last_name TEXT,
  ADD COLUMN email_verified BOOLEAN DEFAULT TRUE,
  ADD COLUMN last_login TIMESTAMPTZ DEFAULT now();

-- Update existing users to split the name field into first_name and last_name
UPDATE users
SET 
  first_name = SPLIT_PART(name, ' ', 1),
  last_name = SUBSTRING(name FROM POSITION(' ' IN name) + 1);

-- Create a function to handle new user creation with the updated schema
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  first_name_value TEXT;
  last_name_value TEXT;
  full_name TEXT;
BEGIN
  -- Get the name from metadata or use email as fallback
  full_name := COALESCE(
    NEW.raw_user_meta_data->>'name',
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'preferred_name',
    NEW.email
  );
  
  -- Split into first and last name
  first_name_value := SPLIT_PART(full_name, ' ', 1);
  last_name_value := SUBSTRING(full_name FROM POSITION(' ' IN full_name) + 1);
  
  -- If there's no space, last_name will be empty
  IF last_name_value = '' THEN
    last_name_value := '';
  END IF;
  
  -- Log the attempt (visible in Supabase logs)
  RAISE LOG 'Attempting to create user profile for: % with name: % % %', NEW.id, full_name, first_name_value, last_name_value;
  
  -- Insert with explicit error handling
  BEGIN
    INSERT INTO public.users (
      id, 
      email, 
      name, 
      first_name, 
      last_name, 
      created_at, 
      updated_at, 
      last_login,
      email_verified,
      role
    )
    VALUES (
      NEW.id,
      NEW.email,
      full_name,
      first_name_value,
      last_name_value,
      NOW(),
      NOW(),
      NOW(),
      TRUE,
      'user'
    );
    RAISE LOG 'Successfully created user profile for: %', NEW.id;
  EXCEPTION WHEN OTHERS THEN
    -- Log the error but don't fail the transaction
    RAISE LOG 'Error creating user profile for %: %', NEW.id, SQLERRM;
  END;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate the trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
