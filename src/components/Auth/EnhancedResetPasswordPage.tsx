import React, { useState, useEffect } from 'react';
import { Lock, CheckCircle, AlertCircle, ArrowLeft, Info } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import PasswordInputField from './PasswordInputField';

const EnhancedResetPasswordPage: React.FC = () => {
  const { confirmResetPassword, loading, error, clearError } = useAuth();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const [resetComplete, setResetComplete] = useState(false);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [tokenStatus, setTokenStatus] = useState<'valid' | 'invalid' | 'checking'>('checking');

  useEffect(() => {
    // Extract tokens from URL hash for Supabase
    const extractAndValidateToken = () => {
      setTokenStatus('checking');

      // Supabase sends reset tokens in the URL hash
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      const token = hashParams.get('access_token');
      const type = hashParams.get('type');

      console.log('Reset password page loaded with hash params:', { 
        hasToken: !!token, 
        type,
        url: window.location.href,
        hash: window.location.hash
      });

      if (token && type === 'recovery') {
        setAccessToken(token);
        setTokenStatus('valid');
      } else {
        console.warn('Invalid or missing Supabase reset token in URL hash');
        setTokenStatus('invalid');
      }
    };

    extractAndValidateToken();
    
    // Clean up URL after extracting tokens for security
    if (window.history && window.history.replaceState) {
      const cleanUrl = window.location.pathname;
      window.history.replaceState({}, document.title, cleanUrl);
    }
  }, []);

  // Password strength calculation
  const calculatePasswordStrength = (pwd: string): number => {
    if (!pwd) return 0;
    
    let strength = 0;
    
    // Length check
    if (pwd.length >= 8) strength += 1;
    if (pwd.length >= 12) strength += 1;
    
    // Character variety checks
    if (/[A-Z]/.test(pwd)) strength += 1;
    if (/[a-z]/.test(pwd)) strength += 1;
    if (/[0-9]/.test(pwd)) strength += 1;
    if (/[^A-Za-z0-9]/.test(pwd)) strength += 1;
    
    // Cap at 5
    return Math.min(5, strength);
  };

  const passwordStrength = calculatePasswordStrength(password);

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};
    
    // Password validation
    if (!password) {
      errors.password = 'Password is required';
    } else if (password.length < 8) {
      errors.password = 'Password must be at least 8 characters';
    } else if (passwordStrength < 3) {
      errors.password = 'Password is too weak. Add uppercase, numbers, or symbols.';
    }
    
    // Confirm password validation
    if (!confirmPassword) {
      errors.confirmPassword = 'Please confirm your password';
    } else if (password !== confirmPassword) {
      errors.confirmPassword = 'Passwords do not match';
    }
    
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearError();

    if (!validateForm()) return;

    if (!accessToken) {
      setValidationErrors({ general: 'Invalid reset link. Please request a new password reset.' });
      return;
    }

    try {
      await confirmResetPassword({ 
        token: accessToken, 
        password 
      });
      setResetComplete(true);
    } catch {
      // Error is handled by the auth context
    }
  };

  // Clear validation errors when inputs change
  useEffect(() => {
    if (validationErrors.password && password) {
      setValidationErrors(prev => ({ ...prev, password: '' }));
    }
  }, [password, validationErrors.password]);

  useEffect(() => {
    if (validationErrors.confirmPassword && confirmPassword) {
      setValidationErrors(prev => ({ ...prev, confirmPassword: '' }));
    }
  }, [confirmPassword, validationErrors.confirmPassword]);

  // Token validation error view
  const InvalidTokenView = () => (
    <div className="text-center p-6 bg-red-50 dark:bg-red-900/20 rounded-lg border border-red-200 dark:border-red-800">
      <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-red-100 dark:bg-red-900/50 mb-4">
        <AlertCircle className="text-red-600 dark:text-red-400" size={24} />
      </div>
      <h2 className="text-xl font-semibold text-red-700 dark:text-red-400 mb-2">Invalid Reset Link</h2>
      <p className="text-slate-700 dark:text-slate-300 mb-6">
        This password reset link is invalid or has expired. Please request a new password reset link.
      </p>
      <a 
        href="/auth?mode=forgot-password" 
        className="inline-flex items-center text-blue-600 dark:text-blue-400 hover:underline"
      >
        <ArrowLeft size={16} className="mr-1" />
        Back to Forgot Password
      </a>
    </div>
  );

  // Success view
  const SuccessView = () => (
    <div className="text-center p-6 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
      <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-green-100 dark:bg-green-900/50 mb-4">
        <CheckCircle className="text-green-600 dark:text-green-400" size={24} />
      </div>
      <h2 className="text-xl font-semibold text-green-700 dark:text-green-400 mb-2">Password Reset Successful</h2>
      <p className="text-slate-700 dark:text-slate-300 mb-6">
        Your password has been successfully reset. You can now log in with your new password.
      </p>
      <a 
        href="/auth" 
        className="inline-flex items-center text-blue-600 dark:text-blue-400 hover:underline"
      >
        <ArrowLeft size={16} className="mr-1" />
        Back to Login
      </a>
    </div>
  );

  // Loading state
  const LoadingView = () => (
    <div className="flex flex-col items-center justify-center p-6">
      <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mb-4"></div>
      <p className="text-slate-700 dark:text-slate-300">Verifying your reset link...</p>
    </div>
  );

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-slate-50 dark:bg-slate-900">
      <div className="w-full max-w-md bg-white dark:bg-slate-800 rounded-xl shadow-lg p-6 md:p-8">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-blue-100 dark:bg-blue-900/50 mb-4">
            <Lock className="text-blue-600 dark:text-blue-400" size={24} />
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Reset Your Password</h1>
        </div>

        {/* General error message */}
        {(error || validationErrors.general) && (
          <div className="mb-6 p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
            <p className="text-red-700 dark:text-red-400 text-sm">
              {validationErrors.general || error}
            </p>
          </div>
        )}

        {/* Content based on state */}
        {tokenStatus === 'checking' ? (
          <LoadingView />
        ) : tokenStatus === 'invalid' ? (
          <InvalidTokenView />
        ) : resetComplete ? (
          <SuccessView />
        ) : (
          <>
            <div className="mb-6 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
              <div className="flex">
                <Info size={18} className="text-blue-600 dark:text-blue-400 mr-2 flex-shrink-0 mt-0.5" />
                <p className="text-slate-700 dark:text-slate-300 text-sm">
                  Create a strong password that is at least 8 characters long. Include uppercase letters, numbers, and symbols for better security.
                </p>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              <PasswordInputField
                id="password"
                value={password}
                onChange={setPassword}
                placeholder="Enter your new password"
                label="New Password"
                error={validationErrors.password}
                disabled={loading}
                autoFocus={true}
                showStrengthMeter={true}
              />
              <PasswordInputField
                id="confirmPassword"
                value={confirmPassword}
                onChange={setConfirmPassword}
                placeholder="Confirm your new password"
                label="Confirm Password"
                error={validationErrors.confirmPassword}
                disabled={loading}
              />
              
              <button
                type="submit"
                disabled={loading}
                className={`w-full py-3 px-4 rounded-lg font-medium transition-colors ${
                  loading
                    ? 'bg-slate-300 dark:bg-slate-700 text-slate-500 dark:text-slate-400 cursor-not-allowed'
                    : 'bg-blue-600 hover:bg-blue-700 text-white'
                }`}
              >
                {loading ? (
                  <span className="flex items-center justify-center">
                    <span className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full mr-2"></span>
                    Resetting Password...
                  </span>
                ) : (
                  'Reset Password'
                )}
              </button>
            </form>
            
            <div className="mt-6 text-center">
              <a 
                href="/auth" 
                className="text-sm text-blue-600 dark:text-blue-400 hover:underline"
              >
                Back to Login
              </a>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default EnhancedResetPasswordPage;
