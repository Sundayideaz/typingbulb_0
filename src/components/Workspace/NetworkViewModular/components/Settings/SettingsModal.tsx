// Settings Modal Component
import React, { useState } from 'react';
import { Settings, Key, Palette, Monitor, Globe } from 'lucide-react';
import { Modal } from '../Common/Modal';
import { AIProvider, TokenLimit } from '../../types/networkView.types';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentSettings: {
    aiProvider: AIProvider;
    tokenLimit: TokenLimit;
    theme: 'light' | 'dark' | 'system';
    apiKeys: Record<AIProvider, string>;
  };
  onSettingsChange: (settings: any) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  currentSettings,
  onSettingsChange,
}) => {
  const [activeTab, setActiveTab] = useState<'general' | 'ai' | 'appearance' | 'advanced'>('general');
  const [settings, setSettings] = useState(currentSettings);

  const handleSave = () => {
    onSettingsChange(settings);
    onClose();
  };

  const tabs = [
    { id: 'general', label: 'General', icon: Settings },
    { id: 'ai', label: 'AI Settings', icon: Key },
    { id: 'appearance', label: 'Appearance', icon: Palette },
    { id: 'advanced', label: 'Advanced', icon: Monitor },
  ];

  const renderGeneralSettings = () => (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
          Default AI Provider
        </label>
        <select
          value={settings.aiProvider}
          onChange={(e) => setSettings({ ...settings, aiProvider: e.target.value as AIProvider })}
          className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
        >
          <option value="openai">OpenAI GPT-4</option>
          <option value="claude">Anthropic Claude</option>
          <option value="perplexity">Perplexity AI</option>
          <option value="gemini">Google Gemini</option>
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
          Default Token Limit
        </label>
        <select
          value={settings.tokenLimit}
          onChange={(e) => setSettings({ ...settings, tokenLimit: e.target.value as TokenLimit })}
          className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
        >
          <option value="quick">Quick (500 tokens)</option>
          <option value="detailed">Detailed (2000 tokens)</option>
          <option value="comprehensive">Comprehensive (4000 tokens)</option>
        </select>
      </div>
    </div>
  );

  const renderAISettings = () => (
    <div className="space-y-6">
      <div className="text-sm text-slate-600 dark:text-slate-400 mb-4">
        Configure API keys for different AI providers. Keys are stored locally and never sent to our servers.
      </div>
      
      {(['openai', 'claude', 'perplexity', 'gemini'] as AIProvider[]).map((provider) => (
        <div key={provider}>
          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
            {provider === 'openai' && 'OpenAI API Key'}
            {provider === 'claude' && 'Anthropic API Key'}
            {provider === 'perplexity' && 'Perplexity API Key'}
            {provider === 'gemini' && 'Google Gemini API Key'}
          </label>
          <input
            type="password"
            value={settings.apiKeys[provider] || ''}
            onChange={(e) => setSettings({
              ...settings,
              apiKeys: { ...settings.apiKeys, [provider]: e.target.value }
            })}
            placeholder="Enter API key..."
            className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-md bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100"
          />
        </div>
      ))}
    </div>
  );

  const renderAppearanceSettings = () => (
    <div className="space-y-6">
      <div>
        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
          Theme
        </label>
        <div className="grid grid-cols-3 gap-3">
          {[
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
            { value: 'system', label: 'System' },
          ].map((theme) => (
            <button
              key={theme.value}
              onClick={() => setSettings({ ...settings, theme: theme.value as any })}
              className={`
                p-3 rounded-lg border-2 text-sm font-medium transition-colors
                ${settings.theme === theme.value
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-600 hover:border-slate-300 dark:hover:border-slate-500'
                }
              `}
            >
              {theme.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const renderAdvancedSettings = () => (
    <div className="space-y-6">
      <div className="text-sm text-slate-600 dark:text-slate-400">
        Advanced settings for power users. Change these settings only if you know what you're doing.
      </div>
      
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <div className="font-medium text-slate-700 dark:text-slate-300">Debug Mode</div>
            <div className="text-sm text-slate-500 dark:text-slate-400">Enable detailed logging</div>
          </div>
          <input type="checkbox" className="rounded" />
        </div>
        
        <div className="flex items-center justify-between">
          <div>
            <div className="font-medium text-slate-700 dark:text-slate-300">Performance Mode</div>
            <div className="text-sm text-slate-500 dark:text-slate-400">Optimize for performance over visual quality</div>
          </div>
          <input type="checkbox" className="rounded" />
        </div>
      </div>
    </div>
  );

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Settings" size="lg">
      <div className="flex h-96">
        {/* Sidebar */}
        <div className="w-48 border-r border-slate-200 dark:border-slate-600 pr-4">
          <nav className="space-y-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`
                    w-full flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors
                    ${activeTab === tab.id
                      ? 'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700'
                    }
                  `}
                >
                  <Icon size={16} className="mr-3" />
                  {tab.label}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 pl-6">
          {activeTab === 'general' && renderGeneralSettings()}
          {activeTab === 'ai' && renderAISettings()}
          {activeTab === 'appearance' && renderAppearanceSettings()}
          {activeTab === 'advanced' && renderAdvancedSettings()}
        </div>
      </div>

      {/* Footer */}
      <div className="flex justify-end space-x-3 mt-6 pt-4 border-t border-slate-200 dark:border-slate-600">
        <button
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-slate-100"
        >
          Cancel
        </button>
        <button
          onClick={handleSave}
          className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors"
        >
          Save Changes
        </button>
      </div>
    </Modal>
  );
};

export default SettingsModal;
