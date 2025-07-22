import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';
import { fileURLToPath } from 'url';

// Recreate __dirname for ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function globalSetup() {
  // Load environment variables from .env file
  dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

  const supabaseUrl = process.env.VITE_SUPABASE_URL;
  const supabaseAnonKey = process.env.VITE_SUPABASE_ANON_KEY;

  // Explicitly check for environment variables and throw an error if they are missing.
  if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('❌ Missing Supabase environment variables. Please check your .env file.');
  }

  // The check above ensures these are strings, so we can safely create the client.
  const supabase = createClient(supabaseUrl, supabaseAnonKey);

  const testUser = {
    email: 'sunilrajgopal@yahoo.com',
    password: 'Typing@Bulb@123',
    options: {
      data: {
        first_name: 'Test',
        last_name: 'User',
      },
    },
  };

  console.log(`\n🔧 Attempting to register test user: ${testUser.email}`);

  // Try to sign up the user.
  const { error } = await supabase.auth.signUp(testUser);

  // Handle potential errors during sign-up.
  if (error) {
    // If the error is that the user already exists, that's okay.
    if (error.message.includes('User already registered')) {
      console.log('✅ Test user already exists. Setup complete.');
    } else {
      // For any other error, log it and fail the setup.
      console.error('❌ Failed to register test user:', error.message);
      throw error;
    }
  } else {
    console.log('✅ Test user successfully registered. Setup complete.');
  }
}

export default globalSetup;
