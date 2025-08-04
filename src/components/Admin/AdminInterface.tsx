import React, { useState } from 'react';
import { Settings, Building2, FileText, Users, Radio } from 'lucide-react';
import NodeInstructionsAdmin from './NodeInstructionsAdmin';
import { SimpleCompanyManager } from '../CompanyManager/SimpleCompanyManager';
import PodcastSettingsAdmin from './PodcastSettingsAdmin';

type AdminTab = 'instructions' | 'companies' | 'podcasts';

const AdminInterface: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AdminTab>('instructions');

  const tabs = [
    {
      id: 'instructions' as AdminTab,
      name: 'Node Instructions',
      icon: FileText,
      description: 'Manage AI node instructions and keywords',
      color: 'blue'
    },
    {
      id: 'companies' as AdminTab,
      name: 'Company Database',
      icon: Building2,
      description: 'Add and manage companies for network searches',
      color: 'green'
    },
    {
      id: 'podcasts' as AdminTab,
      name: 'Podcast Settings',
      icon: Radio,
      description: 'Customize podcast preamble, closing, and voice settings',
      color: 'purple'
    }
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case 'instructions':
        return <NodeInstructionsAdmin />;
      case 'companies':
        return (
          <div className="bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-200 dark:border-slate-700">
            <div className="p-6 border-b border-slate-200 dark:border-slate-700">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-green-100 dark:bg-green-900/30 rounded-lg">
                  <Building2 className="w-5 h-5 text-green-600 dark:text-green-400" />
                </div>
                <div>
                  <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                    Company Database Manager
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                    Add companies to your global database for network keyword searches
                  </p>
                </div>
              </div>
            </div>
            <div className="p-6">
              <SimpleCompanyManager />
            </div>
          </div>
        );
      case 'podcasts':
        return <PodcastSettingsAdmin />;
      default:
        return <NodeInstructionsAdmin />;
    }
  };

  return (
    <div className="h-full flex flex-col bg-slate-50 dark:bg-slate-900">
      {/* Header */}
      <div className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg">
            <Settings className="w-6 h-6 text-orange-600 dark:text-orange-400" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              Admin Panel
            </h1>
            <p className="text-slate-600 dark:text-slate-400">
              Manage system settings, instructions, and data
            </p>
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-white dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 px-6">
        <div className="flex space-x-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`
                  flex items-center gap-2 px-4 py-3 text-sm font-medium rounded-t-lg border-b-2 transition-all duration-200
                  ${isActive
                    ? `text-${tab.color}-600 dark:text-${tab.color}-400 border-${tab.color}-500 bg-${tab.color}-50 dark:bg-${tab.color}-900/20`
                    : 'text-slate-600 dark:text-slate-400 border-transparent hover:text-slate-900 dark:hover:text-slate-200 hover:border-slate-300 dark:hover:border-slate-600'
                  }
                `}
              >
                <Icon className="w-4 h-4" />
                {tab.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-auto p-6">
        <div className="max-w-7xl mx-auto">
          {/* Tab Description */}
          <div className="mb-6">
            {tabs.map((tab) => {
              if (activeTab === tab.id) {
                return (
                  <div key={tab.id} className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-400">
                    <Users className="w-4 h-4" />
                    {tab.description}
                  </div>
                );
              }
              return null;
            })}
          </div>

          {/* Content */}
          {renderTabContent()}
        </div>
      </div>
    </div>
  );
};

export default AdminInterface;
