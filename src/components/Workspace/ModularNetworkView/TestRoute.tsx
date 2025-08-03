import React from 'react';
import SimpleModularNetworkView from './SimpleIndex';
import TestModular from './TestModular';

/**
 * Test Route Component for ModularNetworkView
 * Add this to your router to test the modular components
 */
const TestRoute: React.FC = () => {
  const [testMode, setTestMode] = React.useState<'types' | 'simple'>('types');

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <div className="p-4">
        <div className="mb-4">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-4">
            ModularNetworkView Testing
          </h1>
          
          <div className="flex gap-2 mb-4">
            <button
              onClick={() => setTestMode('types')}
              className={`px-4 py-2 rounded ${
                testMode === 'types'
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Test Types Only
            </button>
            <button
              onClick={() => setTestMode('simple')}
              className={`px-4 py-2 rounded ${
                testMode === 'simple'
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Test Simple NetworkView
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg">
          {testMode === 'types' ? (
            <TestModular />
          ) : (
            <div className="h-screen">
              <SimpleModularNetworkView />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TestRoute;
