// Test component for ModularNetworkView
import React from 'react';
import { CleanModularNetworkView } from './CleanIndex';
import { mockNetworkState } from './utils/mockData';

interface TestModularViewProps {
  className?: string;
}

// Simpler approach: just pass the mock data as a prop
export const TestModularView: React.FC<TestModularViewProps> = ({
  className = '',
}) => {
  return (
    <div className={`h-full w-full ${className}`}>
      <CleanModularNetworkView customNetworkState={mockNetworkState} />
    </div>
  );
};
