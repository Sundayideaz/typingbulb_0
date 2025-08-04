import React, { useState } from 'react';
import { Zap, BarChart3, BookOpen, Menu, X, TrendingUp, Settings, Radio, Smartphone } from 'lucide-react';
import { ViewMode } from '../types';
import { useAuth } from '../contexts/AuthContext';
import { useProjectManager } from '../hooks/useProjectManager';
import UserMenu from './Auth/UserMenu';
import SyncStatusIndicator from './Workspace/SyncStatusIndicator';
// Firebase connection indicator removed
import ThemeToggle from './ThemeToggle';

interface NavigationProps {
  activeView: ViewMode;
  onViewChange: (view: ViewMode) => void;
}

const Navigation: React.FC<NavigationProps> = ({ activeView, onViewChange }) => {
  const { user } = useAuth();
  const { syncStatus, lastSyncTime, connectionLatency } = useProjectManager();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const navItems = [
    {
      id: 'workspace',
      name: 'Workspace',
      icon: BarChart3,
      description: 'Projects and neural networks',
      gradient: 'from-teal-500 to-blue-600'
    },
    {
      id: 'analytics',
      name: 'Analytics',
      icon: TrendingUp,
      description: 'Prompt enhancement insights',
      gradient: 'from-purple-500 to-pink-600'
    },
    {
      id: 'tutorials',
      name: 'Tutorials',
      icon: BookOpen,
      description: 'Learn and explore',
      gradient: 'from-green-500 to-teal-600'
    },
    {
      id: 'podcasts',
      name: 'Podcasts',
      icon: Radio,
      description: 'Lit-Up Your Ideas podcasts',
      gradient: 'from-purple-500 to-blue-600'
    },
    {
      id: 'admin',
      name: 'Admin',
      icon: Settings,
      description: 'Node instructions & settings',
      gradient: 'from-orange-500 to-red-600'
    }
  ];

  const handleNavItemClick = (viewId: ViewMode) => {
    onViewChange(viewId);
    setIsMobileMenuOpen(false);
  };

  return (
    <>
      {/* Desktop Navigation */}
      <nav className="hidden md:block bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm border-b border-slate-200 dark:border-slate-700 px-2 sm:px-4 lg:px-6 py-2 sm:py-3 lg:py-4 transition-all duration-300">
        <div className="flex items-center justify-between gap-2 lg:gap-4">
          {/* Logo */}
          <div className="flex items-center space-x-2 md:space-x-3 flex-shrink-0">
            <div className="p-1.5 md:p-2 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg md:rounded-xl">
              <Zap className="w-4 h-4 md:w-5 md:h-5 lg:w-6 lg:h-6 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base md:text-lg lg:text-xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent truncate">
                Typing Bulb
              </h1>
              <p className="text-xs text-slate-600 dark:text-slate-400 hidden md:block">Thought Stream</p>
            </div>
          </div>

          {/* Navigation Items */}
          <div className="flex items-center space-x-1 md:space-x-2 flex-1 justify-center overflow-x-auto">
            {navItems.map(item => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              
              return (
                <button
                  key={item.id}
                  onClick={() => onViewChange(item.id as ViewMode)}
                  className={`flex items-center space-x-1 md:space-x-2 px-2 md:px-3 lg:px-4 py-1.5 md:py-2 rounded-lg transition-all flex-shrink-0 ${
                    isActive
                      ? `bg-gradient-to-r ${item.gradient} text-white shadow-lg`
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-3 h-3 md:w-4 md:h-4" />
                  <div className="text-left hidden lg:block">
                    <div className="font-medium text-xs md:text-sm">{item.name}</div>
                    <div className="text-xs opacity-75 truncate max-w-24">{item.description}</div>
                  </div>
                  <div className="lg:hidden">
                    <span className="font-medium text-xs md:text-sm truncate">{item.name}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Mobile Version Link */}
          <div className="flex items-center">
            <a
              href="/mobile"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center space-x-1 px-2 md:px-3 py-1.5 md:py-2 rounded-lg transition-all text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200 border border-slate-200 dark:border-slate-700"
              title="Open Mobile Version"
            >
              <Smartphone className="w-3 h-3 md:w-4 md:h-4" />
              <span className="font-medium text-xs md:text-sm hidden md:inline">Mobile</span>
            </a>
          </div>

          {/* Right Side - Theme Toggle, Sync Status and User Menu */}
          <div className="flex items-center space-x-1 md:space-x-2 lg:space-x-4 flex-shrink-0">
            {/* Connection Info */}
            {connectionLatency && (
              <div className="text-xs text-slate-500 dark:text-slate-400 hidden lg:block">
                {connectionLatency}ms
              </div>
            )}

            {/* Connection Status removed */}

            {/* Theme Toggle */}
            <ThemeToggle size="sm" />

            {/* Sync Status Indicator */}
            <SyncStatusIndicator 
              status={syncStatus} 
              lastSyncTime={lastSyncTime || undefined}
              className="scale-90 lg:scale-100"
            />

            {/* User Welcome */}
            {user && (
              <div className="text-sm text-slate-600 dark:text-slate-400 hidden xl:block">
                Welcome back, <span className="font-medium">{user.firstName}</span>
              </div>
            )}

            {/* User Menu */}
            <UserMenu />
          </div>
        </div>
      </nav>

      {/* Mobile Navigation */}
      <nav className="md:hidden bg-white/80 dark:bg-slate-900/80 backdrop-blur-sm border-b border-slate-200 dark:border-slate-700 transition-colors duration-300">
        {/* Mobile Header */}
        <div className="flex items-center justify-between px-4 py-3">
          {/* Logo */}
          <div className="flex items-center space-x-2">
            <div className="p-1.5 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                Typing Bulb
              </h1>
            </div>
          </div>

          {/* Mobile Menu Controls */}
          <div className="flex items-center space-x-2">
            <ThemeToggle size="sm" />
            <SyncStatusIndicator 
              status={syncStatus} 
              lastSyncTime={lastSyncTime || undefined}
              className="scale-75"
            />
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              aria-label="Toggle menu"
            >
              {isMobileMenuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Menu Dropdown */}
        {isMobileMenuOpen && (
          <div className="border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
            <div className="px-4 py-3 space-y-2">
              {/* Navigation Items */}
              {navItems.map(item => {
                const Icon = item.icon;
                const isActive = activeView === item.id;
                
                return (
                  <button
                    key={item.id}
                    onClick={() => handleNavItemClick(item.id as ViewMode)}
                    className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all ${
                      isActive
                        ? `bg-gradient-to-r ${item.gradient} text-white shadow-lg`
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <div className="text-left">
                      <div className="font-medium">{item.name}</div>
                      <div className="text-sm opacity-75">{item.description}</div>
                    </div>
                  </button>
                );
              })}

              {/* User Info */}
              {user && (
                <div className="pt-3 border-t border-slate-200 dark:border-slate-700">
                  <div className="flex items-center justify-between">
                    <div className="text-sm text-slate-600 dark:text-slate-400">
                      Welcome, <span className="font-medium">{user.firstName}</span>
                    </div>
                    <UserMenu />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </nav>

      {/* Mobile Menu Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="md:hidden fixed inset-0 bg-black bg-opacity-25 z-40"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
    </>
  );
};

export default Navigation;