import React from 'react';
import ModularNetworkView from './index';

/**
 * Test component for the ModularNetworkView
 * This can be used to test the modular architecture without affecting the main NetworkView
 */
const ModularNetworkViewTest: React.FC = () => {
  const handleNodeClick = (node: any) => {
    console.log('Node clicked:', node);
  };

  const handleKeywordChange = (keyword: string) => {
    console.log('Keyword changed:', keyword);
  };

  return (
    <div className="h-screen">
      <div className="p-4 bg-yellow-100 dark:bg-yellow-900/20 border-b border-yellow-200 dark:border-yellow-800">
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 bg-yellow-500 rounded-full animate-pulse"></div>
          <span className="text-sm font-medium text-yellow-800 dark:text-yellow-300">
            🧪 Testing Modular NetworkView - This is a parallel implementation
          </span>
        </div>
      </div>
      
      <div className="h-[calc(100vh-4rem)]">
        <ModularNetworkView
          onNodeClick={handleNodeClick}
          onKeywordChange={handleKeywordChange}
        />
      </div>
    </div>
  );
};

export default ModularNetworkViewTest;
