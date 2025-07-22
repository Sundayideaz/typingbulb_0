import React from 'react';
import { LogOut } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';

const UserMenu: React.FC = () => {
  const { user, logout } = useAuth();

  const handleLogout = async () => {
    try {
      await logout();
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  if (!user) return null;

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  return (
    <div className="flex items-center space-x-3">
      {/* User Info Display */}
      <div className="flex items-center space-x-2">
        <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-full flex items-center justify-center text-white text-sm font-medium">
          {getInitials(user.firstName, user.lastName)}
        </div>
        <div className="hidden md:block text-left">
          <div className="text-sm font-medium text-slate-800 dark:text-slate-200">
            {user.firstName} {user.lastName}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">{user.email}</div>
        </div>
      </div>
      
      {/* Logout Button */}
      <button
        onClick={handleLogout}
        className="flex items-center space-x-2 px-3 py-2 rounded-lg bg-red-50 hover:bg-red-100 dark:bg-red-900/20 dark:hover:bg-red-900/30 text-red-600 dark:text-red-400 transition-colors"
        title="Sign Out"
      >
        <LogOut className="w-4 h-4" />
        <span className="hidden sm:inline text-sm font-medium">Sign Out</span>
      </button>
    </div>
  );
};

export default UserMenu;