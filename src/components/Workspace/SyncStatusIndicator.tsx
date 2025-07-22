import React from 'react';
import { CloudOff, RefreshCw, AlertCircle, WifiOff, Server } from 'lucide-react';

interface SyncStatusIndicatorProps {
  status: 'synced' | 'syncing' | 'offline' | 'error';
  lastSyncTime?: Date;
  className?: string;
}

const SyncStatusIndicator: React.FC<SyncStatusIndicatorProps> = ({ 
  status, 
  lastSyncTime, 
  className = '' 
}) => {
  const getStatusConfig = () => {
    switch (status) {
      case 'synced':
        return {
          icon: Server,
          color: 'text-green-600 dark:text-green-500',
          bgColor: 'bg-green-50 dark:bg-green-900/30',
          borderColor: 'border-green-200 dark:border-green-800',
          text: 'Synced',
          description: 'All changes saved to cloud API'
        };
      case 'syncing':
        return {
          icon: RefreshCw,
          color: 'text-blue-600 dark:text-blue-500',
          bgColor: 'bg-blue-50 dark:bg-blue-900/30',
          borderColor: 'border-blue-200 dark:border-blue-800',
          text: 'Syncing...',
          description: 'Saving changes to cloud API'
        };
      case 'offline':
        return {
          icon: WifiOff,
          color: 'text-yellow-600 dark:text-yellow-500',
          bgColor: 'bg-yellow-50 dark:bg-yellow-900/30',
          borderColor: 'border-yellow-200 dark:border-yellow-800',
          text: 'Local Only',
          description: 'Cloud API not configured - changes saved locally only'
        };
      case 'error':
        return {
          icon: AlertCircle,
          color: 'text-red-600 dark:text-red-500',
          bgColor: 'bg-red-50 dark:bg-red-900/30',
          borderColor: 'border-red-200 dark:border-red-800',
          text: 'Sync Error',
          description: 'Failed to sync to cloud API'
        };
      default:
        return {
          icon: CloudOff,
          color: 'text-gray-600 dark:text-gray-400',
          bgColor: 'bg-gray-50 dark:bg-gray-800',
          borderColor: 'border-gray-200 dark:border-gray-700',
          text: 'Unknown',
          description: 'Status unknown'
        };
    }
  };

  const config = getStatusConfig();
  const Icon = config.icon;

  return (
    <div className={`group relative ${className}`}>
      <div className={`flex items-center space-x-2 px-3 py-2 rounded-lg border ${config.bgColor} ${config.borderColor} transition-all hover:shadow-sm`}>
        <Icon 
          className={`w-4 h-4 ${config.color} ${status === 'syncing' ? 'animate-spin' : ''}`} 
        />
        <span className={`text-sm font-medium ${config.color}`}>
          {config.text}
        </span>
      </div>

      {/* Tooltip */}
      <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-3 py-2 bg-slate-800 dark:bg-slate-700 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap z-50">
        <div className="font-medium">{config.description}</div>
        {lastSyncTime && status === 'synced' && (
          <div className="text-slate-300 mt-1">
            Last sync: {(lastSyncTime instanceof Date ? lastSyncTime : new Date(lastSyncTime)).toLocaleTimeString()}
          </div>
        )}
        {status === 'offline' && (
          <div className="text-slate-300 mt-1">
            Configure VITE_API_URL in .env for cloud sync
          </div>
        )}
        {status === 'error' && (
          <div className="text-slate-300 mt-1">
            Check console for error details
          </div>
        )}
        <div className="absolute top-full left-1/2 transform -translate-x-1/2 border-4 border-transparent border-t-slate-800 dark:border-t-slate-700"></div>
      </div>
    </div>
  );
};

export default SyncStatusIndicator;