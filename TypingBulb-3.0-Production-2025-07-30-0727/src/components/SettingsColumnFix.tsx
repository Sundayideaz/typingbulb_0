import React, { useState } from 'react';
import { supabase } from '../utils/supabase';

/**
 * Utility component to diagnose and fix the settings column issue
 * This component helps verify that the settings column exists and is accessible
 */
const SettingsColumnFix: React.FC = () => {
  const [status, setStatus] = useState<'idle' | 'checking' | 'success' | 'error'>('idle');
  const [message, setMessage] = useState<string>('');
  
  interface ProjectData {
    id: string;
    name: string;
    settings: Record<string, unknown>;
  }
  
  const [projectData, setProjectData] = useState<ProjectData | null>(null);

  // Check if the settings column exists and is accessible
  const checkSettingsColumn = async () => {
    try {
      setStatus('checking');
      setMessage('Checking settings column in projects table...');

      // First, check if the column exists in the schema
      const { data: columnData, error: columnError } = await supabase
        .from('information_schema.columns')
        .select('column_name, data_type')
        .eq('table_name', 'projects')
        .eq('column_name', 'settings');

      if (columnError) {
        throw new Error(`Error checking schema: ${columnError.message}`);
      }

      if (!columnData || columnData.length === 0) {
        throw new Error('Settings column does not exist in the projects table schema');
      }

      setMessage(`Found settings column with data type: ${columnData[0].data_type}`);

      // Now try to fetch a project with its settings
      const { data: projectData, error: projectError } = await supabase
        .from('projects')
        .select('id, name, settings')
        .limit(1);

      if (projectError) {
        throw new Error(`Error fetching project: ${projectError.message}`);
      }

      if (!projectData || projectData.length === 0) {
        setMessage('Settings column exists but no projects found to test with');
        setStatus('success');
        return;
      }

      setProjectData(projectData[0]);
      setMessage('Successfully verified settings column and fetched project data');
      setStatus('success');
    } catch (error) {
      console.error('Error checking settings column:', error);
      setMessage(`Error: ${error instanceof Error ? error.message : String(error)}`);
      setStatus('error');
    }
  };

  // Clear the Supabase client cache
  const clearCache = async () => {
    try {
      setStatus('checking');
      setMessage('Attempting to clear Supabase client cache...');
      
      // Force a refresh of the schema cache by making a metadata query
      await supabase.rpc('get_schema_version');
      
      // Reload the page to ensure fresh client initialization
      setMessage('Cache cleared. Reloading page in 3 seconds...');
      setTimeout(() => {
        window.location.reload();
      }, 3000);
    } catch (error) {
      console.error('Error clearing cache:', error);
      setMessage(`Error clearing cache: ${error instanceof Error ? error.message : String(error)}`);
      setStatus('error');
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto bg-white rounded-lg shadow-md dark:bg-gray-800">
      <h2 className="text-2xl font-bold mb-4 text-gray-800 dark:text-white">Settings Column Diagnostic</h2>
      
      <div className="flex space-x-4 mb-6">
        <button
          onClick={checkSettingsColumn}
          disabled={status === 'checking'}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:opacity-50"
        >
          Check Settings Column
        </button>
        
        <button
          onClick={clearCache}
          disabled={status === 'checking'}
          className="px-4 py-2 bg-purple-500 text-white rounded hover:bg-purple-600 disabled:opacity-50"
        >
          Clear Client Cache
        </button>
      </div>
      
      {status !== 'idle' && (
        <div className={`p-4 rounded mb-4 ${
          status === 'checking' ? 'bg-yellow-100 text-yellow-800' :
          status === 'success' ? 'bg-green-100 text-green-800' :
          'bg-red-100 text-red-800'
        }`}>
          <p className="font-medium">{message}</p>
        </div>
      )}
      
      {projectData && (
        <div className="mt-6">
          <h3 className="text-xl font-semibold mb-2 text-gray-700 dark:text-gray-300">Project Data Sample</h3>
          <div className="bg-gray-100 dark:bg-gray-700 p-4 rounded overflow-auto max-h-96">
            <pre className="text-sm text-gray-800 dark:text-gray-300">
              {JSON.stringify(projectData, null, 2)}
            </pre>
          </div>
        </div>
      )}
      
      <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/30 rounded">
        <h3 className="text-lg font-semibold mb-2 text-blue-800 dark:text-blue-300">Troubleshooting Tips</h3>
        <ul className="list-disc pl-5 text-blue-700 dark:text-blue-200">
          <li>The settings column exists in the database as a jsonb type</li>
          <li>If you're seeing schema cache errors, try clearing the client cache</li>
          <li>Check that your Supabase client is properly initialized</li>
          <li>Verify that the user has proper permissions to access the settings column</li>
          <li>If issues persist, try updating the Supabase client library</li>
        </ul>
      </div>
    </div>
  );
};

export default SettingsColumnFix;
