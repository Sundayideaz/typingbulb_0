/**
 * AI Configuration Admin Panel
 * 
 * Allows administrators to manage AI response configurations,
 * prompt templates, and response structure requirements.
 * Provides a UI for the database-driven AI configuration system.
 */

import React, { useState, useEffect } from 'react';
import { Settings, RefreshCw, Plus, Trash2, Edit3 } from 'lucide-react';
import AIConfigurationService, { 
  AIConfiguration, 
  AIResponseStructureItem, 
  AIPromptTemplate 
} from '../../services/aiConfigurationService';

const AIConfigurationPanel: React.FC = () => {
  const [config, setConfig] = useState<AIConfiguration | null>(null);
  const [structureItems, setStructureItems] = useState<AIResponseStructureItem[]>([]);
  const [templates, setTemplates] = useState<AIPromptTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const aiConfigService = AIConfigurationService.getInstance();

  // Load configuration data
  const loadData = React.useCallback(async () => {
    try {
      setIsLoading(true);
      const [configData, , templateData] = await Promise.all([
        aiConfigService.getActiveConfiguration(),
        aiConfigService.getResponseStructureItems(),
        aiConfigService.getPromptTemplate('executive_brief')
      ]);

      setConfig(configData);
      // Structure items display is simplified for now
      setStructureItems([]);
      setTemplates(templateData ? [templateData] : []);

    } catch (error) {
      console.error('❌ Failed to load AI configuration:', error);
      setMessage({ type: 'error', text: 'Failed to load configuration data' });
    } finally {
      setIsLoading(false);
    }
  }, [aiConfigService]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Update takeaways count
  const updateTakeawaysCount = async (newCount: number) => {
    if (!config) return;

    try {
      setIsSaving(true);
      const success = await aiConfigService.updateConfiguration(config.id, {
        takeaways_count: newCount
      });

      if (success) {
        setConfig({ ...config, takeaways_count: newCount });
        setMessage({ type: 'success', text: 'Takeaways count updated successfully!' });
        
        // Clear cache to ensure fresh data
        aiConfigService.clearCache();
      } else {
        setMessage({ type: 'error', text: 'Failed to update takeaways count' });
      }
    } catch (error) {
      console.error('❌ Failed to update takeaways count:', error);
      setMessage({ type: 'error', text: 'Error updating takeaways count' });
    } finally {
      setIsSaving(false);
    }
  };

  // Clear message after 3 seconds
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => setMessage(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <RefreshCw className="w-6 h-6 animate-spin text-blue-500" />
        <span className="ml-2 text-gray-600">Loading AI configuration...</span>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center space-x-3 mb-6">
        <Settings className="w-8 h-8 text-blue-600" />
        <div>
          <h1 className="text-2xl font-bold text-gray-900">AI Configuration Panel</h1>
          <p className="text-gray-600">Manage database-driven AI response settings</p>
        </div>
      </div>

      {/* Status Message */}
      {message && (
        <div className={`p-4 rounded-lg ${
          message.type === 'success' 
            ? 'bg-green-50 text-green-800 border border-green-200' 
            : 'bg-red-50 text-red-800 border border-red-200'
        }`}>
          {message.text}
        </div>
      )}

      {/* Takeaways Count Configuration */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
          <Edit3 className="w-5 h-5 mr-2 text-blue-600" />
          Takeaways Count
        </h2>
        
        <div className="flex items-center space-x-4">
          <label className="text-gray-700 font-medium">
            Number of key takeaways to generate:
          </label>
          <input
            type="number"
            min="1"
            max="20"
            value={config?.takeaways_count || 5}
            onChange={(e) => {
              const newCount = parseInt(e.target.value);
              if (newCount >= 1 && newCount <= 20) {
                updateTakeawaysCount(newCount);
              }
            }}
            className="w-20 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={isSaving}
          />
          {isSaving && <RefreshCw className="w-4 h-4 animate-spin text-blue-500" />}
        </div>
        
        <p className="text-sm text-gray-600 mt-2">
          This controls how many key takeaways appear in the "Top X Key Takeaways" section.
        </p>
      </div>

      {/* Response Structure Items */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
          <Plus className="w-5 h-5 mr-2 text-blue-600" />
          Response Structure Requirements
        </h2>
        
        <div className="space-y-3">
          {structureItems.length > 0 ? (
            structureItems.map((item, index) => (
              <div key={item.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-md">
                <div className="flex items-center space-x-3">
                  <span className="text-sm font-medium text-gray-600">#{index + 1}</span>
                  <span className="text-gray-900">{item.description}</span>
                </div>
                <button className="text-red-600 hover:text-red-800">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))
          ) : (
            <div className="text-center py-8 text-gray-500">
              <p>Structure items will be loaded from database</p>
              <p className="text-sm mt-1">Run the database migration to populate default items</p>
            </div>
          )}
        </div>
      </div>

      {/* Prompt Templates */}
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4 flex items-center">
          <Edit3 className="w-5 h-5 mr-2 text-blue-600" />
          Prompt Templates
        </h2>
        
        <div className="space-y-4">
          {templates.map((template) => (
            <div key={template.id} className="border border-gray-200 rounded-md p-4">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-medium text-gray-900">{template.name}</h3>
                <span className={`px-2 py-1 text-xs rounded-full ${
                  template.is_default 
                    ? 'bg-green-100 text-green-800' 
                    : 'bg-gray-100 text-gray-800'
                }`}>
                  {template.is_default ? 'Default' : 'Custom'}
                </span>
              </div>
              
              <div className="text-sm text-gray-600 mb-2">
                Type: <span className="font-medium">{template.template_type}</span>
              </div>
              
              <div className="bg-gray-50 p-3 rounded text-sm font-mono text-gray-700 max-h-32 overflow-y-auto">
                {template.template_content.substring(0, 200)}...
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Actions */}
      <div className="flex justify-between items-center pt-6 border-t border-gray-200">
        <button
          onClick={loadData}
          className="flex items-center space-x-2 px-4 py-2 text-gray-600 hover:text-gray-800"
          disabled={isLoading}
        >
          <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh Data</span>
        </button>

        <div className="text-sm text-gray-500">
          Configuration ID: {config?.id || 'Not loaded'}
        </div>
      </div>

      {/* Database Migration Notice */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h3 className="font-medium text-blue-900 mb-2">🚀 Database Setup Required</h3>
        <p className="text-blue-800 text-sm mb-3">
          To use the database-driven AI configuration, run the migration script:
        </p>
        <code className="bg-blue-100 text-blue-900 px-2 py-1 rounded text-sm">
          database/migrations/create_ai_configuration_tables.sql
        </code>
        <p className="text-blue-700 text-xs mt-2">
          This will create the required tables and populate them with default values.
        </p>
      </div>
    </div>
  );
};

export default AIConfigurationPanel;
