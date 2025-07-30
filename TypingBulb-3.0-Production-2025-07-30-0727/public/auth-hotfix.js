// TypingBulb Auth Hotfix - Fixes login issues with null profiles
(function() {
  console.log('🔧 TypingBulb Auth Hotfix: Initializing...');
  
  // Wait for page to load
  window.addEventListener('load', function() {
    // Wait for Supabase to be available
    const checkInterval = setInterval(() => {
      if (window.supabase) {
        clearInterval(checkInterval);
        applyHotfix();
      }
    }, 100);
  });
  
  function applyHotfix() {
    console.log('🔧 TypingBulb Auth Hotfix: Applying fixes...');
    
    // Patch the User object to handle null profiles
    const originalMapUser = window.mapSupabaseUser;
    window.mapSupabaseUser = function(authUser, profile) {
      try {
        // Handle null profile
        if (!profile) {
          console.log('⚠️ Auth Hotfix: Profile is null, creating fallback');
          const email = authUser.email || '';
          profile = {
            first_name: email.split('@')[0] || 'User',
            last_name: '',
            created_at: new Date().toISOString(),
            last_login: new Date().toISOString(),
            avatar_url: null,
            email_verified: authUser.email_confirmed_at !== null,
            role: 'user'
          };
        }
        
        // Call original if it exists
        if (typeof originalMapUser === 'function') {
          return originalMapUser(authUser, profile);
        }
        
        // Fallback implementation
        const email = authUser.email || profile.email || '';
        return {
          id: authUser.id,
          email: email,
          firstName: profile.first_name || email.split('@')[0] || 'User',
          lastName: profile.last_name || '',
          avatarUrl: profile.avatar_url || null,
          createdAt: profile.created_at ? new Date(profile.created_at) : new Date(),
          lastLogin: profile.last_login ? new Date(profile.last_login) : new Date(),
          emailVerified: authUser.email_confirmed_at !== null || !!profile.email_verified,
          role: (profile.role === 'admin' ? 'admin' : 'user')
        };
      } catch (error) {
        console.error('❌ Auth Hotfix: Error in mapUser:', error);
        // Ultimate fallback
        const email = authUser.email || '';
        return {
          id: authUser.id,
          email: email,
          firstName: email.split('@')[0] || 'User',
          lastName: '',
          avatarUrl: null,
          createdAt: new Date(),
          lastLogin: new Date(),
          emailVerified: authUser.email_confirmed_at !== null,
          role: 'user'
        };
      }
    };
    
    // Monkey patch the Supabase client to handle 406 errors
    if (window.supabase && window.supabase.from) {
      const originalFrom = window.supabase.from;
      window.supabase.from = function(table) {
        const result = originalFrom.call(window.supabase, table);
        
        // Patch the select method
        const originalSelect = result.select;
        result.select = function() {
          const query = originalSelect.apply(this, arguments);
          
          // Patch the single method
          const originalSingle = query.single;
          query.single = function() {
            const promise = originalSingle.apply(this, arguments);
            
            // Add error handler for 406 errors
            return promise.catch(error => {
              if (error && (error.code === '406' || error.status === 406)) {
                console.warn('⚠️ Auth Hotfix: Caught 406 error, returning empty result');
                return { data: null, error: null };
              }
              throw error;
            });
          };
          
          return query;
        };
        
        return result;
      };
    }
    
    console.log('✅ TypingBulb Auth Hotfix: Successfully applied');
  }
})();
