import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { useProjects } from '../hooks/useProjects';
import { checkIfMigrationNeeded } from '../utils/migrateToSupabase';

/**
 * Component to help users migrate their data from Firebase to Supabase
 * This will be shown when a user logs in and has data in Firebase but not in Supabase
 */
const MigrationHelper: React.FC = () => {
  const { user } = useAuth();
  const { migrateLocalProjects } = useProjects();
  const [needsMigration, setNeedsMigration] = useState<boolean>(false);
  const [isMigrating, setIsMigrating] = useState<boolean>(false);
  const [migrationComplete, setMigrationComplete] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Check if migration is needed when user changes
  useEffect(() => {
    const checkMigration = async () => {
      if (user) {
        try {
          const migrationNeeded = await checkIfMigrationNeeded(user.email);
          setNeedsMigration(migrationNeeded);
        } catch (err) {
          console.error('Error checking migration status:', err);
        }
      } else {
        setNeedsMigration(false);
      }
    };

    checkMigration();
  }, [user]);

  // Handle migration
  const handleMigrate = async () => {
    if (!user) return;

    try {
      setIsMigrating(true);
      setError(null);

      const success = await migrateLocalProjects();

      if (success) {
        setMigrationComplete(true);
        setNeedsMigration(false);
      } else {
        setError('Migration failed. Please try again later.');
      }
    } catch (err) {
      console.error('Migration error:', err);
      setError('An unexpected error occurred during migration.');
    } finally {
      setIsMigrating(false);
    }
  };

  // Don't render anything if migration is not needed
  if (!needsMigration && !migrationComplete) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl p-6 max-w-md w-full">
        <h2 className="text-2xl font-bold mb-4">
          {migrationComplete ? 'Migration Complete!' : 'Data Migration Required'}
        </h2>
        
        {!migrationComplete && (
          <div className="mb-4">
            <p className="mb-2">
              We've detected that you have data stored in our previous system. 
              Would you like to migrate your data to our new cloud storage system?
            </p>
            <p className="text-sm text-gray-600 mb-4">
              This will ensure all your projects are securely stored and accessible 
              from any device. Your existing data will remain untouched.
            </p>
          </div>
        )}

        {migrationComplete && (
          <div className="mb-4">
            <p className="mb-2 text-green-600">
              Your data has been successfully migrated to our new cloud storage system!
            </p>
            <p className="text-sm text-gray-600">
              All your projects are now securely stored in the cloud and accessible 
              from any device. Your local data remains untouched as a backup.
            </p>
          </div>
        )}

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4">
            <p>{error}</p>
          </div>
        )}

        <div className="flex justify-end space-x-3">
          {!migrationComplete ? (
            <>
              <button
                className="px-4 py-2 text-gray-600 hover:text-gray-800"
                onClick={() => setNeedsMigration(false)}
                disabled={isMigrating}
              >
                Skip for Now
              </button>
              <button
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:bg-blue-400"
                onClick={handleMigrate}
                disabled={isMigrating}
              >
                {isMigrating ? (
                  <span className="flex items-center">
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Migrating...
                  </span>
                ) : (
                  'Migrate My Data'
                )}
              </button>
            </>
          ) : (
            <button
              className="px-4 py-2 bg-green-600 text-white rounded hover:bg-green-700"
              onClick={() => setMigrationComplete(false)}
            >
              Continue
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default MigrationHelper;
