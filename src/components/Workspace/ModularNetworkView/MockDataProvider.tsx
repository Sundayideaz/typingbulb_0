import React, { createContext, useContext, ReactNode } from 'react';
import { BaseNetworkState, BaseProject } from './types';

// Mock data context
interface MockDataContextType {
  networkState: BaseNetworkState | null;
  currentProject: BaseProject | null;
  activateByKeyword: (keyword: string) => void;
  resetNetwork: () => void;
}

const MockDataContext = createContext<MockDataContextType | null>(null);

// Mock hooks that provide the test data
export const useMockNetworkState = () => {
  const context = useContext(MockDataContext);
  if (!context) {
    throw new Error('useMockNetworkState must be used within MockDataProvider');
  }
  return {
    networkState: context.networkState,
    activateByKeyword: context.activateByKeyword,
    resetNetwork: context.resetNetwork,
  };
};

export const useMockProjectManager = () => {
  const context = useContext(MockDataContext);
  if (!context) {
    throw new Error('useMockProjectManager must be used within MockDataProvider');
  }
  return {
    currentProject: context.currentProject,
  };
};

// Mock data provider component
interface MockDataProviderProps {
  networkState: BaseNetworkState;
  currentProject: BaseProject;
  children: ReactNode;
}

export const MockDataProvider: React.FC<MockDataProviderProps> = ({
  networkState,
  currentProject,
  children,
}) => {
  const activateByKeyword = (keyword: string) => {
    console.log(`Mock: Activating nodes for keyword: ${keyword}`);
    // In a real implementation, this would update the network state
  };

  const resetNetwork = () => {
    console.log('Mock: Resetting network');
    // In a real implementation, this would reset the network state
  };

  const contextValue: MockDataContextType = {
    networkState,
    currentProject,
    activateByKeyword,
    resetNetwork,
  };

  return (
    <MockDataContext.Provider value={contextValue}>
      <div data-testid="mock-data-provider">
        {children}
      </div>
    </MockDataContext.Provider>
  );
};
