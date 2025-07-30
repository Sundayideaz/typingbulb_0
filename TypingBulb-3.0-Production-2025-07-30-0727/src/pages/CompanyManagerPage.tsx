import React from 'react';
import { SimpleCompanyManager } from '../components/CompanyManager/SimpleCompanyManager';

export const CompanyManagerPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gray-100 py-8">
      <div className="container mx-auto px-4">
        <div className="mb-8 text-center">
          <h1 className="text-4xl font-bold text-gray-900 mb-2">Company Database Manager</h1>
          <p className="text-lg text-gray-600">
            Add companies to your global database for use across all projects
          </p>
        </div>
        
        <SimpleCompanyManager />
        
        <div className="mt-8 text-center">
          <p className="text-sm text-gray-500">
            Companies added here will be available immediately in your network keyword searches
          </p>
        </div>
      </div>
    </div>
  );
};
