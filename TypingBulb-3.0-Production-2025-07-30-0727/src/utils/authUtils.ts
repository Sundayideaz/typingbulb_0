import { supabase } from './supabase';

/**
 * Gets the current user ID using multiple methods to ensure reliability
 * @returns User ID string or null if not found
 */
export async function getCurrentUserId(allowOfflineMode = true): Promise<string | null> {
  try {
    // Method 1: Try the modern Supabase session API
    const { data: { session } } = await supabase.auth.getSession();
    if (session?.user?.id) {
      console.log('🔑 Got user ID from Supabase session:', session.user.id);
      return session.user.id;
    }
    
    // Method 2: Try getting the user directly
    const { data: { user } } = await supabase.auth.getUser();
    if (user?.id) {
      console.log('🔑 Got user ID from Supabase user:', user.id);
      return user.id;
    }
    
    // Method 3: Try the newer localStorage format
    const localStorageKeys = Object.keys(localStorage);
    const supabaseAuthKey = localStorageKeys.find(key => 
      key.startsWith('sb-') && key.includes('-auth-token')
    );
    
    if (supabaseAuthKey) {
      try {
        const authData = JSON.parse(localStorage.getItem(supabaseAuthKey) || '{}');
        if (authData?.user?.id) {
          console.log('🔑 Got user ID from new localStorage format:', authData.user.id);
          return authData.user.id;
        }
      } catch (e) {
        console.error('Failed to parse user data from new localStorage format:', e);
      }
    }
    
    // Method 4: Fallback to older localStorage format
    const userJson = localStorage.getItem('supabase.auth.token');
    if (userJson) {
      try {
        const userData = JSON.parse(userJson);
        if (userData?.currentSession?.user?.id) {
          console.log('🔑 Got user ID from old localStorage format:', userData.currentSession.user.id);
          return userData.currentSession.user.id;
        }
      } catch (e) {
        console.error('Failed to parse user data from old localStorage format:', e);
      }
    }
    
    console.log('⚠️ No authenticated user ID found');
    
    // For offline mode, generate a temporary user ID if allowed
    if (allowOfflineMode) {
      // Check if we have a stored offline user ID
      const offlineUserId = localStorage.getItem('typingbulb.offline.userId');
      if (offlineUserId) {
        console.log('💾 Using stored offline user ID:', offlineUserId);
        return offlineUserId;
      } else {
        // Generate a new offline user ID
        const newOfflineId = 'offline-' + Math.random().toString(36).substring(2, 15);
        localStorage.setItem('typingbulb.offline.userId', newOfflineId);
        console.log('💾 Created new offline user ID:', newOfflineId);
        return newOfflineId;
      }
    }
    
    console.warn('⚠️ No user ID found in any storage location');
    return null;
  } catch (e) {
    console.error('Error getting user ID:', e);
    return null;
  }
}
