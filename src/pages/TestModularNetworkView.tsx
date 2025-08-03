// Test page for ModularNetworkView
import React from 'react';
import { TestModularView } from '../components/Workspace/NetworkViewModular/TestModularView';

const TestModularNetworkViewPage: React.FC = () => {
  return (
    <div className="h-screen w-screen bg-slate-50 dark:bg-slate-900">
      <div className="p-4 bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700">
        <h1 className="text-lg font-semibold text-slate-800 dark:text-slate-200">
          Modular NetworkView Test Page
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Testing the modular NetworkView components without modifying the original code
        </p>
      </div>
      <div className="h-[calc(100vh-80px)]">
        <TestModularView />
      </div>
    </div>
  );
};

export default TestModularNetworkViewPage;
