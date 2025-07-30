import React from 'react';
import { Wand2, CheckCircle, AlertTriangle } from 'lucide-react';
import { MigrationStatus } from '../types';

interface MigrationPanelProps {
  migrationStatus: MigrationStatus;
  migrationMessage: string;
  showMigrationButton: boolean;
  onRunMigration: () => void;
}

export function MigrationPanel({ 
  migrationStatus, 
  migrationMessage, 
  showMigrationButton, 
  onRunMigration 
}: MigrationPanelProps) {
  if (!showMigrationButton && migrationStatus === 'idle') {
    return null;
  }

  const getStatusIcon = () => {
    switch (migrationStatus) {
      case 'running':
        return <Wand2 className="w-5 h-5 animate-spin" />;
      case 'success':
        return <CheckCircle className="w-5 h-5" />;
      case 'error':
        return <AlertTriangle className="w-5 h-5" />;
      default:
        return <Wand2 className="w-5 h-5" />;
    }
  };

  const getStatusColor = () => {
    switch (migrationStatus) {
      case 'running':
        return 'bg-blue-50 text-blue-800 border-blue-200 dark:bg-blue-900/20 dark:text-blue-300 dark:border-blue-800/30';
      case 'success':
        return 'bg-green-50 text-green-800 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800/30';
      case 'error':
        return 'bg-red-50 text-red-800 border-red-200 dark:bg-red-900/20 dark:text-red-300 dark:border-red-800/30';
      default:
        return 'bg-gray-50 text-gray-800 border-gray-200 dark:bg-gray-900/20 dark:text-gray-300 dark:border-gray-800/30';
    }
  };

  return (
    <div className="space-y-4">
      {/* Migration Button */}
      {showMigrationButton && (
        <div className="text-center">
          <button
            onClick={onRunMigration}
            disabled={migrationStatus === 'running'}
            className="inline-flex items-center px-6 py-3 bg-gradient-to-r from-purple-600 to-blue-600 text-white font-medium rounded-lg hover:from-purple-700 hover:to-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-200 shadow-lg hover:shadow-xl"
          >
            <Wand2 className={`w-5 h-5 mr-2 ${migrationStatus === 'running' ? 'animate-spin' : ''}`} />
            {migrationStatus === 'running' ? 'Migrating...' : 'Setup Keywords'}
          </button>
          <p className="text-sm text-gray-600 dark:text-gray-400 mt-2">
            Automatically extract keywords from your existing nodes
          </p>
        </div>
      )}

      {/* Migration Status */}
      {migrationStatus !== 'idle' && migrationMessage && (
        <div className={`flex items-center p-4 rounded-lg border ${getStatusColor()}`}>
          <div className="flex-shrink-0 mr-3">
            {getStatusIcon()}
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium">
              {migrationMessage}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
