import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../utils/supabase';
import { CheckCircle, XCircle } from 'lucide-react';

/**
 * Component that handles auth callbacks from Supabase
 * This is used for email verification and password reset
 */
const AuthCallback: React.FC = () => {
  const navigate = useNavigate();
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>('loading');
  const [message, setMessage] = useState('Processing your request...');

  useEffect(() => {
    const handleCallback = async () => {
      try {
        // Get the URL hash parameters
        const hash = window.location.hash;
        const params = new URLSearchParams(hash.replace('#', ''));
        
        // Check if this is an email verification callback
        const accessToken = params.get('access_token');
        const refreshToken = params.get('refresh_token');
        const type = params.get('type');
        
        if (accessToken && refreshToken && type === 'signup') {
          // Handle email verification
          const { error } = await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken
          });
          
          if (error) {
            console.error('❌ Error setting session after email verification:', error);
            setStatus('error');
            setMessage('There was a problem verifying your email. Please try again.');
          } else {
            console.log('✅ Email verified successfully');
            setStatus('success');
            setMessage('Your email has been verified! Redirecting to login...');
            
            // Redirect to login after a short delay
            setTimeout(() => {
              navigate('/login');
            }, 3000);
          }
        } else {
          // Not a valid callback
          setStatus('error');
          setMessage('Invalid callback parameters. Please try again or contact support.');
          
          // Redirect to home after a short delay
          setTimeout(() => {
            navigate('/');
          }, 3000);
        }
      } catch (error) {
        console.error('❌ Error processing auth callback:', error);
        setStatus('error');
        setMessage('An unexpected error occurred. Please try again or contact support.');
        
        // Redirect to home after a short delay
        setTimeout(() => {
          navigate('/');
        }, 3000);
      }
    };
    
    handleCallback();
  }, [navigate]);
  
  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100">
      <div className="w-full max-w-md p-8 bg-white rounded-lg shadow-md">
        <div className="flex justify-center mb-6">
          {status === 'loading' && (
            <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          )}
          {status === 'success' && (
            <CheckCircle className="w-16 h-16 text-green-500" />
          )}
          {status === 'error' && (
            <XCircle className="w-16 h-16 text-red-500" />
          )}
        </div>
        
        <h1 className={`text-2xl font-bold text-center mb-4 ${
          status === 'success' ? 'text-green-700' : 
          status === 'error' ? 'text-red-700' : 'text-blue-700'
        }`}>
          {status === 'loading' ? 'Processing' : 
           status === 'success' ? 'Success' : 'Error'}
        </h1>
        
        <p className="text-center text-gray-700">{message}</p>
      </div>
    </div>
  );
};

export default AuthCallback;
