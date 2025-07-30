import React from 'react';
import { KeywordCategoriesManagerV2 } from '../components/Management/KeywordCategoriesManagerV2';
import { useProjectManager } from '../hooks/useProjectManager';

const KeywordTestPage: React.FC = () => {
  const { currentProject } = useProjectManager();

  if (!currentProject) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-900 flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-200 mb-4">
            No Project Selected
          </h1>
          <p className="text-slate-600 dark:text-slate-400">
            Please select a project to test the new keyword management system.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900">
      <div className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-800 dark:text-slate-200 mb-2">
            Keyword Management V2 - Test Page
          </h1>
          <p className="text-slate-600 dark:text-slate-400">
            Testing the new unified keyword service architecture
          </p>
        </div>
        
        <KeywordCategoriesManagerV2 
          projectId={currentProject.id}
          projectName={currentProject.name}
          currentNodeKeywords={[
            'apple', 'technology', 'innovation', 'design', 'mobile',
            'software', 'user experience', 'interface', 'development'
          ]}
        />
        
        <div className="mt-8 bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700 p-6">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">
            Visual Indicators Demo
          </h3>
          <div className="space-y-3 text-sm text-slate-600 dark:text-slate-400">
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 bg-green-100 border border-green-300 rounded"></div>
              <span>Keywords with <strong>green background</strong> and <strong>✓ check icon</strong> are assigned to the current node</span>
            </div>
            <div className="flex items-center space-x-2">
              <div className="w-4 h-4 bg-slate-100 border border-slate-200 rounded"></div>
              <span>Keywords with <strong>gray background</strong> and <strong>tag icon</strong> are available but not assigned</span>
            </div>
            <div className="mt-4 p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800/30 rounded">
              <p className="text-blue-800 dark:text-blue-300">
                <strong>Sample assigned keywords:</strong> apple, technology, innovation, design, mobile, software, user experience, interface, development
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default KeywordTestPage;
