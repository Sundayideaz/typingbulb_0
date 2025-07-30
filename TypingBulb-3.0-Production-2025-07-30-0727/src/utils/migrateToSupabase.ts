import { supabase } from '../utils/supabase';
import { v4 as uuidv4 } from 'uuid';

/**
 * Utility to ensure user data exists in Supabase
 * This creates a user profile if it doesn't already exist
 */
export async function ensureUserDataInSupabase(userId: string, email: string): Promise<boolean> {
  try {
    console.log('🔄 Ensuring user data exists in Supabase for:', email);
    
    // Check if user already exists in Supabase users table
    const { data: existingUser, error: userCheckError } = await supabase
      .from('users')
      .select('id')
      .eq('email', email)
      .single();
    
    if (userCheckError && userCheckError.code !== 'PGRST116') {
      console.error('❌ Error checking for existing user:', userCheckError);
      return false;
    }
    
    if (existingUser) {
      console.log('✅ User already exists in Supabase');
      return true;
    }
    
    // Create a new user profile in Supabase
    const { error: insertError } = await supabase
      .from('users')
      .insert({
        id: userId,
        email: email,
        first_name: email.split('@')[0],
        last_name: '',
        avatar_url: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
    
    if (insertError) {
      console.error('❌ Error creating user in Supabase:', insertError);
      return false;
    }
    
    console.log('✅ Created new user profile in Supabase');
    return true;
  } catch (error) {
    console.error('❌ Error in user data setup process:', error);
    return false;
  }
}

/**
 * Check if a user profile exists in Supabase
 */
export async function checkIfUserExists(email: string): Promise<boolean> {
  try {
    // Check if user exists in Supabase
    const { data: existingUser, error } = await supabase
      .from('users')
      .select('id')
      .eq('email', email)
      .single();
    
    if (error && error.code !== 'PGRST116') {
      console.error('❌ Error checking if user exists:', error);
      return false;
    }
    
    return !!existingUser;
  } catch (error) {
    console.error('❌ Error checking migration status:', error);
    return false;
  }
}
