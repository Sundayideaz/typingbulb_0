import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext';

interface ThemeToggleProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

const ThemeToggle: React.FC<ThemeToggleProps> = ({ className = '', size = 'md' }) => {
  const { theme, toggleTheme } = useTheme();

  const sizeClasses = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-12 h-12'
  };

  const iconSizes = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6'
  };

  return (
    <button
      onClick={toggleTheme}
      className={`
        ${sizeClasses[size]}
        relative inline-flex items-center justify-center
        bg-slate-100 hover:bg-slate-200 active:bg-slate-300
        dark:bg-slate-700 dark:hover:bg-slate-600 dark:active:bg-slate-500
        border border-slate-200 dark:border-slate-600
        rounded-lg transition-all duration-200 ease-in-out
        focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
        dark:focus:ring-offset-slate-800
        touch-manipulation
        ${className}
      `}
      title={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
      aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
    >
      <div className="relative">
        {/* Sun icon for light mode */}
        <Sun 
          className={`
            ${iconSizes[size]}
            text-amber-500 transition-all duration-300 ease-in-out
            ${theme === 'dark' ? 'opacity-0 rotate-90 scale-0' : 'opacity-100 rotate-0 scale-100'}
            absolute inset-0
          `}
        />
        
        {/* Moon icon for dark mode */}
        <Moon 
          className={`
            ${iconSizes[size]}
            text-slate-600 dark:text-slate-300 transition-all duration-300 ease-in-out
            ${theme === 'light' ? 'opacity-0 -rotate-90 scale-0' : 'opacity-100 rotate-0 scale-100'}
          `}
        />
      </div>
    </button>
  );
};

export default ThemeToggle;