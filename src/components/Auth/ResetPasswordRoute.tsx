import React, { useEffect } from 'react';
import EnhancedResetPasswordPage from './EnhancedResetPasswordPage';

/**
 * This component serves as a dedicated route handler for password reset links.
 * It ensures the reset password page is properly displayed regardless of how
 * the user arrives at this route (direct link, email link, etc.)
 */
const ResetPasswordRoute: React.FC = () => {
  useEffect(() => {
    // Extract and log token information for debugging
    const urlParams = new URLSearchParams(window.location.search);
    const hashFragment = window.location.hash;
    
    // Process hash fragment to extract parameters
    let hashParams = new URLSearchParams();
    if (hashFragment) {
      const paramsPart = hashFragment.includes('?') 
        ? hashFragment.split('?')[1] 
        : hashFragment.replace(/^#\/?/, '');
        
      if (paramsPart && paramsPart.includes('=')) {
        hashParams = new URLSearchParams(paramsPart);
      }
    }
    
    // Check for password reset parameters in URL or hash
    const accessToken = urlParams.get('access_token') || hashParams.get('access_token');
    const type = urlParams.get('type') || hashParams.get('type');
    const storedToken = localStorage.getItem('supabase_reset_token');
    
    // Log detailed information for debugging
    console.log('Reset password route accessed', {
      url: window.location.href,
      search: window.location.search,
      hash: window.location.hash,
      accessToken: !!accessToken,
      storedToken: !!storedToken,
      type
    });
    
    // Store token in localStorage if found in URL but not already stored
    if (accessToken && !storedToken) {
      localStorage.setItem('supabase_reset_token', accessToken);
      console.log('Token stored in localStorage from ResetPasswordRoute');
    }
    
    // Set document title for this route
    document.title = 'Reset Password | TypingBulb';
  }, []);

  return <EnhancedResetPasswordPage />;
};

export default ResetPasswordRoute;
