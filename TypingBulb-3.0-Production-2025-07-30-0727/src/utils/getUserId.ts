import { supabase } from './supabase';

/**
 * Gets the current user ID from the Supabase session
 * Uses multiple methods to ensure we get the user ID if available
 */
export async function getCurrentUserId(): Promise<string | null> {
  let userId = null;
  
  try {
    // Method 1: Try the modern Supabase session API
    const { data: { session } } = await supabase.auth.getSession();
    userId = session?.user?.id;
    
    if (userId) {
      console.log('🔑 Got user ID from Supabase session:', userId);
      return userId;
    }
    
    // Method 2: Try getting the user directly
    const { data: { user } } = await supabase.auth.getUser();
    userId = user?.id;
    
    if (userId) {
      console.log('🔑 Got user ID from Supabase user:', userId);
      return userId;
    }
    
    // Method 3: Fallback to localStorage (older Supabase versions)
    const userJson = localStorage.getItem('supabase.auth.token');
    if (userJson) {
      try {
        const userData = JSON.parse(userJson);
        userId = userData?.currentSession?.user?.id;
        if (userId) {
          console.log('🔑 Got user ID from localStorage fallback:', userId);
          return userId;
        }
      } catch (e) {
        console.error('Failed to parse user data from localStorage:', e);
      }
    }
    
    // Method 4: Try the newer localStorage format
    const localStorageKeys = Object.keys(localStorage);
    const supabaseAuthKey = localStorageKeys.find(key => 
      key.startsWith('sb-') && key.includes('-auth-token')
    );
    
    if (supabaseAuthKey) {
      try {
        const authData = JSON.parse(localStorage.getItem(supabaseAuthKey) || '{}');
        userId = authData?.user?.id;
        if (userId) {
          console.log('🔑 Got user ID from new localStorage format:', userId);
          return userId;
        }
      } catch (e) {
        console.error('Failed to parse user data from new localStorage format:', e);
      }
    }
    
    console.warn('⚠️ No user ID found in any storage location');
    return null;
  } catch (e) {
    console.error('Error getting user ID:', e);
    return null;
  }
}
