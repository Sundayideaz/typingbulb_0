import React, { useState } from 'react';
import { Settings, Key } from 'lucide-react';
import APIKeySettings from './APIKeySettings';

interface SettingsButtonProps {
  className?: string;
  variant?: 'icon' | 'button';
  size?: 'sm' | 'md' | 'lg';
}

const SettingsButton: React.FC<SettingsButtonProps> = ({ 
  className = '', 
  variant = 'icon',
  size = 'md'
}) => {
  const [showAPIKeySettings, setShowAPIKeySettings] = useState(false);

  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-5 h-5',
    lg: 'w-6 h-6'
  };

  const buttonSizeClasses = {
    sm: 'p-1.5',
    md: 'p-2',
    lg: 'p-2.5'
  };

  if (variant === 'button') {
    return (
      <>
        <button
          onClick={() => setShowAPIKeySettings(true)}
          className={`flex items-center space-x-2 px-3 py-2 text-sm bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg transition-colors ${className}`}
          title="API Key Settings"
        >
          <Key className={sizeClasses[size]} />
          <span>API Settings</span>
        </button>
        
        <APIKeySettings 
          isOpen={showAPIKeySettings} 
          onClose={() => setShowAPIKeySettings(false)} 
        />
      </>
    );
  }

  return (
    <>
      <button
        onClick={() => setShowAPIKeySettings(true)}
        className={`${buttonSizeClasses[size]} text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors ${className}`}
        title="API Key Settings"
      >
        <Settings className={sizeClasses[size]} />
      </button>
      
      <APIKeySettings 
        isOpen={showAPIKeySettings} 
        onClose={() => setShowAPIKeySettings(false)} 
      />
    </>
  );
};

export default SettingsButton;
