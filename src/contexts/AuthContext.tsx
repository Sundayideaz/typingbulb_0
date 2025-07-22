import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { AuthState, LoginCredentials, RegisterCredentials, ResetPasswordRequest, ResetPasswordConfirm, AuthContextType } from '../types/auth';
import { authService } from '../services/supabaseAuthService';
import { projectStorage } from '../utils/projectStorage';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [authState, setAuthState] = useState<AuthState>({
    user: null,
    loading: true,
    error: null
  });

  useEffect(() => {
    // Check for existing session on mount
    const initializeAuth = async () => {
      try {
        console.log('🔐 Production Auth: Initializing authentication...');
        const user = await authService.getCurrentUser();
        setAuthState(prev => ({
          ...prev,
          user,
          loading: false
        }));
        
        if (user) {
          console.log('✅ Production Auth: User session restored:', user.email);
          // Set the current user ID in the ProjectStorageManager for user isolation
          projectStorage.setCurrentUser(user.id);
          console.log('👤 Auth Context: Set current user in project storage:', user.id);
        } else {
          console.log('ℹ️ Production Auth: No existing session found');
          // Clear the current user ID in the ProjectStorageManager
          projectStorage.setCurrentUser(null);
          console.log('👤 Auth Context: Cleared current user in project storage');
        }
      } catch (error) {
        console.error('❌ Production Auth: Initialization error:', error);
        setAuthState(prev => ({
          ...prev,
          user: null,
          loading: false
        }));
      }
    };

    initializeAuth();
  }, []);

  const login = async (credentials: LoginCredentials) => {
    try {
      setAuthState(prev => ({ ...prev, loading: true, error: null }));
      const user = await authService.login(credentials);
      setAuthState(prev => ({
        ...prev,
        user,
        loading: false,
        error: null
      }));
      // Set the current user ID in the ProjectStorageManager for user isolation
      projectStorage.setCurrentUser(user.id);
      console.log('👤 Auth Context: Set current user in project storage:', user.id);
      console.log('🎉 Production Auth: Login successful for:', user.email);
    } catch (error) {
      console.error('❌ Production Auth: Login failed:', error);
      setAuthState(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Login failed'
      }));
      throw error;
    }
  };

  const register = async (credentials: RegisterCredentials) => {
    try {
      setAuthState(prev => ({ ...prev, loading: true, error: null }));
      const user = await authService.register(credentials);
      setAuthState(prev => ({
        ...prev,
        user,
        loading: false,
        error: null
      }));
      // Set the current user ID in the ProjectStorageManager for user isolation
      projectStorage.setCurrentUser(user.id);
      console.log('👤 Auth Context: Set current user in project storage:', user.id);
      console.log('🎉 Production Auth: Registration successful for:', user.email);
    } catch (error) {
      console.error('❌ Production Auth: Registration failed:', error);
      setAuthState(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Registration failed'
      }));
      throw error;
    }
  };

  const logout = async () => {
    try {
      setAuthState(prev => ({ ...prev, loading: true }));
      await authService.logout();
      setAuthState({
        user: null,
        loading: false,
        error: null
      });
      // Clear the current user ID in the ProjectStorageManager
      projectStorage.setCurrentUser(null);
      console.log('👤 Auth Context: Cleared current user in project storage');
      console.log('👋 Production Auth: Logout successful');
    } catch (error) {
      console.error('❌ Production Auth: Logout error:', error);
      setAuthState(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Logout failed'
      }));
    }
  };

  const resetPassword = async (request: ResetPasswordRequest) => {
    try {
      setAuthState(prev => ({ ...prev, loading: true, error: null }));
      await authService.requestPasswordReset(request);
      setAuthState(prev => ({ ...prev, loading: false }));
      console.log('📧 Production Auth: Password reset email sent');
    } catch (error) {
      console.error('❌ Production Auth: Password reset failed:', error);
      setAuthState(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Password reset request failed'
      }));
      throw error;
    }
  };

  const confirmResetPassword = async (confirm: ResetPasswordConfirm) => {
    try {
      setAuthState(prev => ({ ...prev, loading: true, error: null }));
      await authService.confirmPasswordReset(confirm);
      setAuthState(prev => ({ ...prev, loading: false }));
      console.log('✅ Production Auth: Password reset confirmed');
    } catch (error) {
      console.error('❌ Production Auth: Password reset confirmation failed:', error);
      setAuthState(prev => ({
        ...prev,
        loading: false,
        error: error instanceof Error ? error.message : 'Password reset failed'
      }));
      throw error;
    }
  };

  const refreshUser = async () => {
    try {
      const user = await authService.getCurrentUser();
      setAuthState(prev => ({ ...prev, user }));
    } catch (error) {
      console.error('❌ Production Auth: Refresh user failed:', error);
      setAuthState(prev => ({ ...prev, user: null }));
    }
  };

  const clearError = () => {
    setAuthState(prev => ({ ...prev, error: null }));
  };

  const value: AuthContextType = {
    user: authState.user,
    loading: authState.loading,
    error: authState.error,
    login,
    register,
    logout,
    resetPassword,
    confirmResetPassword,
    clearError,
    refreshUser
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};