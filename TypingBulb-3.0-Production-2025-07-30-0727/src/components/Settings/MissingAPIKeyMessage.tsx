import React, { useState } from 'react';
import { Key, AlertCircle, Settings } from 'lucide-react';
import APIKeySettings from './APIKeySettings';

interface MissingAPIKeyMessageProps {
  providerName?: string;
  className?: string;
}

const MissingAPIKeyMessage: React.FC<MissingAPIKeyMessageProps> = ({ 
  providerName = 'AI provider',
  className = ''
}) => {
  const [showSettings, setShowSettings] = useState(false);

  return (
    <>
      <div className={`flex flex-col items-center justify-center p-6 text-center space-y-4 ${className}`}>
        <div className="w-16 h-16 bg-orange-100 dark:bg-orange-900/30 rounded-full flex items-center justify-center">
          <Key className="w-8 h-8 text-orange-500" />
        </div>
        
        <div className="space-y-2">
          <h3 className="text-lg font-medium text-slate-700 dark:text-slate-300">
            API Key Required
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-sm">
            To use {providerName}, please configure your API key in settings.
          </p>
        </div>
        
        <button
          onClick={() => setShowSettings(true)}
          className="flex items-center space-x-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
        >
          <Settings className="w-4 h-4" />
          <span>Configure API Keys</span>
        </button>
        
        <div className="flex items-center space-x-2 text-xs text-slate-500 dark:text-slate-400">
          <AlertCircle className="w-4 h-4" />
          <span>Keys are stored securely in your browser</span>
        </div>
      </div>
      
      <APIKeySettings 
        isOpen={showSettings} 
        onClose={() => setShowSettings(false)} 
      />
    </>
  );
};

export default MissingAPIKeyMessage;
