import { supabase } from '../utils/supabase';
import {
  LoginCredentials,
  RegisterCredentials,
  ResetPasswordRequest,
  ResetPasswordConfirm,
  User,
} from '../types/auth';

// Store user profile in localStorage as fallback
const PROFILE_STORAGE_KEY = 'typingbulb_user_profile';

class SupabaseAuthService {
  async login({ email, password }: LoginCredentials): Promise<User> {
    try {
      console.log('🔐 Attempting to sign in with email:', email);
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });

      if (error) throw error;
      console.log('✅ Supabase authentication successful');
      
      const fallbackProfile = {
        id: data.user.id,
        first_name: email.split('@')[0],
        last_name: '',
        email: email,
        created_at: new Date().toISOString(),
        last_login: new Date().toISOString(),
        avatar_url: null,
        role: 'user'
      };
      
      this.storeProfileLocally(data.user.id, fallbackProfile);
      
      try {
        const { data: profileData, error: profileError } = await supabase
          .from('users')
          .select('*')
          .eq('id', data.user.id)
          .single();
        
        if (profileError) {
          console.warn('⚠️ Could not fetch user profile:', profileError);
          
          try {
            const { data: newProfile, error: createError } = await supabase
              .from('users')
              .upsert(fallbackProfile)
              .select('*')
              .single();
              
            if (!createError && newProfile) {
              console.log('✅ Created missing user profile');
              return this.mapSupabaseUser(data.user, newProfile);
            }
          } catch (createProfileError) {
            console.error('❌ Failed to create profile:', createProfileError);
          }
          return this.mapSupabaseUser(data.user, fallbackProfile);
        }
        
        try {
          await supabase
            .from('users')
            .update({ last_login: new Date().toISOString() })
            .eq('id', data.user.id);
          console.log('✅ Updated last login timestamp');
        } catch (updateError) {
          console.warn('⚠️ Could not update lastLogin timestamp:', updateError);
        }
        
        return this.mapSupabaseUser(data.user, profileData);
      } catch (profileFetchError) {
        console.error('❌ Error during profile handling:', profileFetchError);
        return this.mapSupabaseUser(data.user, fallbackProfile);
      }
    } catch (error) {
      console.error('❌ Authentication error:', error);
      
      const authError = error as Error;
      if (authError.message.includes('Invalid login credentials')) {
        throw new Error('Incorrect email or password. Please try again.');
      } else if (authError.message.includes('Email not confirmed')) {
        throw new Error('Please verify your email address before logging in.');
      } else if (authError.message.includes('rate limit')) {
        throw new Error('Too many login attempts. Please try again later.');
      } else if (authError.message.includes('406')) {
        throw new Error('The request is not acceptable. Please try again later.');
      }
      
      throw error;
    }
  }

  async register({ email, password, firstName, lastName }: RegisterCredentials): Promise<User> {
    try {
      console.log('🔐 Attempting to register with:', { email, firstName, lastName });

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            first_name: firstName,
            last_name: lastName,
          },
          emailRedirectTo: `${import.meta.env.VITE_SITE_URL}/auth/callback`,
        },
      });

      if (error) {
        throw error;
      }

      if (!data.user) {
        throw new Error('Registration failed: No user data returned.');
      }

      console.log('✅ User signed up in Supabase Auth. Profile will be created by a trigger.');

      const tempProfile = {
        first_name: firstName,
        last_name: lastName,
        email: email,
      };
      
      this.storeProfileLocally(data.user.id, { ...tempProfile, id: data.user.id });

      return this.mapSupabaseUser(data.user, tempProfile);

    } catch (error) {
      console.error('❌ Registration error:', error);
      
      const authError = error as { message?: string };
      if (authError.message && authError.message.includes('already registered')) {
        throw new Error('This email is already registered. Please use a different email or try logging in.');
      }
      
      throw new Error(`Registration failed: ${authError.message || 'An unknown error occurred.'}`);
    }
  }

  async logout() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      console.error('❌ Logout error:', error);
      throw error;
    }
    console.log('✅ User logged out successfully');
  }

  async getCurrentUser(): Promise<User | null> {
    try {
      const { data } = await supabase.auth.getSession();
      
      if (!data.session || !data.session.user) {
        return null;
      }
      
      const user = data.session.user;
      
      const storedProfile = this.getStoredProfile(user.id);
      
      try {
        const { data: profileData, error: profileError } = await supabase
          .from('users')
          .select('*')
          .eq('id', user.id)
          .single();
        
        if (profileError) {
          console.warn('⚠️ Could not fetch user profile:', profileError);
          return this.mapSupabaseUser(user, storedProfile || {
            first_name: user.email?.split('@')[0] || 'User',
            last_name: '',
            created_at: new Date().toISOString(),
            last_login: new Date().toISOString(),
            avatar_url: null,
            email_verified: user.email_confirmed_at !== null,
            role: 'user'
          });
        }
        
        return this.mapSupabaseUser(user, profileData);
      } catch (error) {
        console.error('❌ Error fetching user profile:', error);
        return storedProfile ? 
          this.mapSupabaseUser(user, storedProfile) : 
          null;
      }
    } catch (error) {
      console.error('❌ Error getting current user:', error);
      return null;
    }
  }

  async requestPasswordReset({ email }: ResetPasswordRequest) {
    const resetUrl = `${window.location.origin}/auth/reset-password`;
    
    console.log(`🔄 Sending password reset email with redirect to: ${resetUrl}`);
    
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: resetUrl,
    });
    
    if (error) {
      console.error('❌ Password reset request error:', error);
      throw error;
    }
    
    console.log('✅ Password reset email sent');
  }

  async confirmPasswordReset({ token, password }: ResetPasswordConfirm) {
    try {
      if (token) {
        console.log('🔑 Using provided token for password reset');
        
        const currentUrl = new URL(window.location.href);
        currentUrl.searchParams.set('access_token', token);
        currentUrl.searchParams.set('type', 'recovery');
        window.history.replaceState({}, document.title, currentUrl.toString());
      }
      
      const { error } = await supabase.auth.updateUser({
        password
      });
      
      window.history.replaceState({}, document.title, window.location.pathname);
      
      if (error) {
        console.error('❌ Password reset confirmation error:', error);
        throw error;
      }
      
      localStorage.removeItem('supabase_reset_token');
      console.log('✅ Password updated successfully');
    } catch (error) {
      console.error('❌ Password reset confirmation error:', error);
      throw error;
    }
  }

  private mapSupabaseUser(authUser: { id: string; email?: string; email_confirmed_at?: string | null }, profile: { first_name?: string; last_name?: string; email?: string; avatar_url?: string | null; created_at?: string; last_login?: string; email_verified?: boolean; role?: string } | null): User {
    try {
      if (!profile) {
        const storedProfile = this.getStoredProfile(authUser.id);
        if (storedProfile) {
          console.log('✅ Using locally stored profile as fallback');
          profile = storedProfile;
        }
      }
      
      const safeProfile = profile || {};
      const email = authUser.email || safeProfile.email || '';
      
      const user = {
        id: authUser.id,
        email: email,
        firstName: safeProfile.first_name || email.split('@')[0] || 'User',
        lastName: safeProfile.last_name || '',
        avatarUrl: safeProfile.avatar_url || null,
        createdAt: safeProfile.created_at ? new Date(safeProfile.created_at) : new Date(),
        lastLogin: safeProfile.last_login ? new Date(safeProfile.last_login) : new Date(),
        emailVerified: authUser.email_confirmed_at !== null || !!safeProfile.email_verified,
        role: (safeProfile.role === 'admin' ? 'admin' : 'user') as 'user' | 'admin',
      };
      
      return user;
    } catch (error) {
      console.error('❌ Error in mapSupabaseUser:', error);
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
        role: 'user' as 'user' | 'admin',
      };
    }
  }
  
  private storeProfileLocally(userId: string, profile: Record<string, unknown>): void {
    try {
      const profiles = JSON.parse(localStorage.getItem(PROFILE_STORAGE_KEY) || '{}');
      profiles[userId] = profile;
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profiles));
      console.log('✅ Stored profile locally as fallback');
    } catch (error) {
      console.error('❌ Failed to store profile locally:', error);
    }
  }
  
  private getStoredProfile(userId: string): Record<string, unknown> | null {
    try {
      const profiles = JSON.parse(localStorage.getItem(PROFILE_STORAGE_KEY) || '{}');
      return profiles[userId] || null;
    } catch (error) {
      console.error('❌ Failed to retrieve stored profile:', error);
      return null;
    }
  }
}

export const authService = new SupabaseAuthService();
