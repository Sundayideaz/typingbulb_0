import React, { useState } from 'react';
import { Zap, BarChart3, BookOpen, Menu, X, TrendingUp, Settings, Radio, Smartphone, Lightbulb } from 'lucide-react';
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
    },
    {
      id: 'mobile',
      name: 'Mobile',
      icon: Smartphone,
      description: 'Mobile version',
      gradient: 'from-indigo-500 to-purple-600',
      isExternal: true,
      href: '/mobile'
    }
  ];

  const handleNavItemClick = (viewId: ViewMode) => {
    onViewChange(viewId);
    setIsMobileMenuOpen(false);
  };

  return (
    <>
      {/* Desktop Navigation */}
      <nav className="hidden md:block bg-gradient-to-r from-white/90 via-white/85 to-slate-50/90 dark:from-slate-900/90 dark:via-slate-900/85 dark:to-slate-800/90 backdrop-blur-xl border-b border-slate-200/50 dark:border-slate-700/50 px-2 sm:px-4 lg:px-6 py-3 sm:py-4 lg:py-5 transition-all duration-300 shadow-sm">
        <div className="flex items-center justify-between gap-2 lg:gap-4">
          {/* Logo */}
          <div className="flex items-center space-x-3 md:space-x-4 flex-shrink-0">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl blur-sm opacity-75"></div>
              <div className="relative p-2 md:p-2.5 lg:p-3 bg-gradient-to-r from-blue-500 to-purple-600 rounded-2xl shadow-lg">
                <Zap className="w-5 h-5 md:w-6 md:h-6 lg:w-7 lg:h-7 text-white" />
              </div>
            </div>
            <div className="min-w-0">
              <h1 className="text-lg md:text-xl lg:text-2xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 dark:from-slate-100 dark:to-slate-300 bg-clip-text text-transparent truncate">
                TypingBulb
              </h1>
              <div className="flex items-center space-x-2 text-sm text-slate-500 dark:text-slate-400 hidden md:flex">
                <Lightbulb className="w-4 h-4 text-yellow-500 animate-pulse" />
                <span className="font-medium">AI-Powered Insights</span>
              </div>
            </div>
          </div>

          {/* Navigation Items - Mobile: Show only first 3 + menu, Desktop: Show all */}
          <div className="flex items-center space-x-1 md:space-x-2 flex-1 justify-start ml-2 md:ml-8 lg:ml-12">
            {/* Mobile: Show only first 3 items */}
            <div className="flex items-center space-x-1 md:hidden">
              {navItems.slice(0, 3).map(item => {
                const Icon = item.icon;
                const isActive = activeView === item.id;
                
                // Handle external links (like mobile)
                if (item.isExternal) {
                  return (
                    <a
                      key={item.id}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group flex items-center p-2 rounded-lg transition-all duration-200 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200"
                    >
                      <div className="p-1 rounded-md bg-slate-100 dark:bg-slate-700 group-hover:bg-slate-200 dark:group-hover:bg-slate-600">
                        <Icon className="w-4 h-4 text-slate-600 dark:text-slate-300 group-hover:text-slate-800 dark:group-hover:text-slate-200" />
                      </div>
                    </a>
                  );
                }
                
                return (
                  <button
                    key={item.id}
                    onClick={() => onViewChange(item.id as ViewMode)}
                    className={`group flex items-center p-2 rounded-lg transition-all duration-200 ${
                      isActive
                        ? `bg-gradient-to-r ${item.gradient} text-white shadow-md`
                        : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    <div className={`p-1 rounded-md transition-all ${
                      isActive 
                        ? 'bg-white/20' 
                        : 'bg-slate-100 dark:bg-slate-700 group-hover:bg-slate-200 dark:group-hover:bg-slate-600'
                    }`}>
                      <Icon className={`w-4 h-4 transition-all ${
                        isActive 
                          ? 'text-white' 
                          : 'text-slate-600 dark:text-slate-300 group-hover:text-slate-800 dark:group-hover:text-slate-200'
                      }`} />
                    </div>
                  </button>
                );
              })}
              
              {/* Mobile Menu Button */}
              <button
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="flex items-center p-2 rounded-lg transition-all duration-200 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200"
              >
                <div className="p-1 rounded-md bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600">
                  {isMobileMenuOpen ? (
                    <X className="w-4 h-4" />
                  ) : (
                    <Menu className="w-4 h-4" />
                  )}
                </div>
              </button>
            </div>
            
            {/* Desktop: Show all items */}
            <div className="hidden md:flex items-center space-x-2 overflow-x-auto">
              {navItems.map(item => {
                const Icon = item.icon;
                const isActive = activeView === item.id;
                
                // Handle external links (like mobile)
                if (item.isExternal) {
                  return (
                    <a
                      key={item.id}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group relative flex items-center px-4 lg:px-5 py-3 rounded-2xl transition-all duration-300 flex-shrink-0 overflow-hidden text-slate-600 dark:text-slate-300 hover:text-slate-800 dark:hover:text-slate-200 hover:shadow-lg hover:scale-102"
                    >
                      {/* Background Effects */}
                      <div className="absolute inset-0 bg-white/60 dark:bg-slate-800/60 opacity-0 group-hover:opacity-100 transition-all duration-300 rounded-2xl"></div>
                      <div className="absolute inset-0 backdrop-blur-sm opacity-0 group-hover:opacity-100 transition-all duration-300 rounded-2xl"></div>
                      
                      {/* Icon Container */}
                      <div className="relative z-10 p-2.5 rounded-xl transition-all duration-300 bg-slate-100/80 dark:bg-slate-700/80 group-hover:bg-white/90 dark:group-hover:bg-slate-600/90">
                        <Icon className="w-5 h-5 lg:w-6 lg:h-6 transition-all duration-300 text-slate-600 dark:text-slate-300 group-hover:text-slate-800 dark:group-hover:text-slate-200" />
                      </div>
                    </a>
                  );
                }
                
                return (
                  <button
                    key={item.id}
                    onClick={() => onViewChange(item.id as ViewMode)}
                    className={`group relative flex items-center px-4 lg:px-5 py-3 rounded-2xl transition-all duration-300 flex-shrink-0 overflow-hidden ${
                      isActive
                        ? 'text-white shadow-2xl transform scale-105'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-800 dark:hover:text-slate-200 hover:shadow-lg hover:scale-102'
                    }`}
                  >
                    {/* Background Effects */}
                    <div className={`absolute inset-0 transition-all duration-300 rounded-2xl ${
                      isActive 
                        ? `bg-gradient-to-r ${item.gradient} opacity-100` 
                        : 'bg-white/60 dark:bg-slate-800/60 opacity-0 group-hover:opacity-100'
                    }`}></div>
                    <div className={`absolute inset-0 backdrop-blur-sm transition-all duration-300 rounded-2xl ${
                      isActive 
                        ? 'opacity-100' 
                        : 'opacity-0 group-hover:opacity-100'
                    }`}></div>
                    
                    {/* Icon Container */}
                    <div className={`relative z-10 p-2.5 rounded-xl transition-all duration-300 ${
                      isActive 
                        ? 'bg-white/20 backdrop-blur-sm shadow-lg' 
                        : 'bg-slate-100/80 dark:bg-slate-700/80 group-hover:bg-white/90 dark:group-hover:bg-slate-600/90'
                    }`}>
                      <Icon className={`w-5 h-5 lg:w-6 lg:h-6 transition-all duration-300 ${
                        isActive 
                          ? 'text-white drop-shadow-sm' 
                          : 'text-slate-600 dark:text-slate-300 group-hover:text-slate-800 dark:group-hover:text-slate-200'
                      }`} />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>



          {/* Visual Separator */}
          <div className="hidden md:block w-px h-8 bg-gradient-to-b from-transparent via-slate-300/50 to-transparent dark:via-slate-600/50 mx-4"></div>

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

      {/* Mobile Dropdown Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden absolute top-full left-0 right-0 bg-white/95 dark:bg-slate-900/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-700 shadow-lg z-50">
          <div className="px-4 py-3 space-y-2">
            {navItems.slice(3).map(item => {
              const Icon = item.icon;
              const isActive = activeView === item.id;
              
              // Handle external links (like mobile)
              if (item.isExternal) {
                return (
                  <a
                    key={item.id}
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setIsMobileMenuOpen(false)}
                    className="flex items-center space-x-3 p-3 rounded-lg transition-all duration-200 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200"
                  >
                    <div className="p-2 rounded-md bg-slate-100 dark:bg-slate-700 group-hover:bg-slate-200 dark:group-hover:bg-slate-600">
                      <Icon className="w-5 h-5 text-slate-600 dark:text-slate-300" />
                    </div>
                    <span className="font-medium">{item.name}</span>
                  </a>
                );
              }
              
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavItemClick(item.id as ViewMode)}
                  className={`w-full flex items-center space-x-3 p-3 rounded-lg transition-all duration-200 text-left ${
                    isActive
                      ? `bg-gradient-to-r ${item.gradient} text-white shadow-md`
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <div className={`p-2 rounded-md transition-all ${
                    isActive 
                      ? 'bg-white/20' 
                      : 'bg-slate-100 dark:bg-slate-700'
                  }`}>
                    <Icon className={`w-5 h-5 transition-all ${
                      isActive 
                        ? 'text-white' 
                        : 'text-slate-600 dark:text-slate-300'
                    }`} />
                  </div>
                  <span className="font-medium">{item.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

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