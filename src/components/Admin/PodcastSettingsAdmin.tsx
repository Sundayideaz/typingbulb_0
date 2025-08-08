import React, { useState, useEffect } from 'react';
import { Save, RotateCcw, Radio, Volume2, MessageSquare } from 'lucide-react';

interface PodcastSettings {
  preambleTemplate: string;
  closingTemplate: string;
  voiceSettings: {
    rate: number;
    pitch: number;
    volume: number;
  };
  brandingSettings: {
    showName: string;
    tagline: string;
    disclaimer: string;
  };
}

const DEFAULT_SETTINGS: PodcastSettings = {
  preambleTemplate: `Hi, this is {showName}. Here's what I found on your query.`,
  closingTemplate: `That's all for today's {showName} analysis. Remember, this information is for educational purposes only and should not be considered financial advice. Always do your own research before making investment decisions. Thanks for listening.`,
  voiceSettings: {
    rate: 0.9,
    pitch: 1.0,
    volume: 1.0
  },
  brandingSettings: {
    showName: 'The Lit-Up Pod',
    tagline: 'Your source for data-driven financial analysis',
    disclaimer: 'This information is for educational purposes only and should not be considered financial advice.'
  }
};

const PodcastSettingsAdmin: React.FC = () => {
  const [settings, setSettings] = useState<PodcastSettings>(DEFAULT_SETTINGS);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);

  // Load settings from localStorage on component mount
  useEffect(() => {
    const savedSettings = localStorage.getItem('podcast_settings');
    if (savedSettings) {
      try {
        const parsed = JSON.parse(savedSettings);
        setSettings({ ...DEFAULT_SETTINGS, ...parsed });
      } catch (error) {
        console.error('Error loading podcast settings:', error);
      }
    }
  }, []);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      localStorage.setItem('podcast_settings', JSON.stringify(settings));
      setLastSaved(new Date());
      
      // Show success message
      setTimeout(() => {
        setIsSaving(false);
      }, 500);
    } catch (error) {
      console.error('Error saving podcast settings:', error);
      setIsSaving(false);
    }
  };

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS);
    localStorage.removeItem('podcast_settings');
    setLastSaved(null);
  };

  const updateSettings = (path: string, value: string | number) => {
    setSettings(prev => {
      const newSettings = { ...prev };
      const keys = path.split('.');
      let current: Record<string, unknown> = newSettings;
      
      for (let i = 0; i < keys.length - 1; i++) {
        current = current[keys[i]] as Record<string, unknown>;
      }
      
      current[keys[keys.length - 1]] = value;
      return newSettings;
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-purple-100 dark:bg-purple-900/30 rounded-lg">
            <Radio className="w-5 h-5 text-purple-600 dark:text-purple-400" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
              Podcast Settings
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Customize podcast preamble, closing, and voice settings
            </p>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {lastSaved && (
            <span className="text-xs text-green-600 dark:text-green-400">
              Saved {lastSaved.toLocaleTimeString()}
            </span>
          )}
          <button
            onClick={handleReset}
            className="px-3 py-2 text-sm bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-200 dark:hover:bg-gray-600 transition-colors flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" />
            Reset
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="px-4 py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-lg transition-colors flex items-center gap-2 disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            {isSaving ? 'Saving...' : 'Save Settings'}
          </button>
        </div>
      </div>

      {/* Branding Settings */}
      <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-6">
        <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100 mb-4 flex items-center gap-2">
          <MessageSquare className="w-5 h-5" />
          Branding Settings
        </h3>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Show Name
            </label>
            <input
              type="text"
              value={settings.brandingSettings.showName}
              onChange={(e) => updateSettings('brandingSettings.showName', e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              placeholder="e.g., The Lit-Up Pod"
            />
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Tagline
            </label>
            <input
              type="text"
              value={settings.brandingSettings.tagline}
              onChange={(e) => updateSettings('brandingSettings.tagline', e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-purple-500 focus:border-transparent"
              placeholder="e.g., Your source for data-driven financial analysis"
            />
          </div>
        </div>
      </div>

      {/* Preamble Template */}
      <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-6">
        <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100 mb-4">
          Preamble Template
        </h3>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
          Customize the opening of your podcasts. Use <code className="bg-slate-100 dark:bg-slate-700 px-1 rounded">{'{showName}'}</code> and <code className="bg-slate-100 dark:bg-slate-700 px-1 rounded">{'{companyName}'}</code> as placeholders.
        </p>
        
        <textarea
          value={settings.preambleTemplate}
          onChange={(e) => updateSettings('preambleTemplate', e.target.value)}
          rows={4}
          className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
          placeholder="Enter your podcast opening template..."
        />
      </div>

      {/* Closing Template */}
      <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-6">
        <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100 mb-4">
          Closing Template
        </h3>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
          Customize the closing of your podcasts. Use <code className="bg-slate-100 dark:bg-slate-700 px-1 rounded">{'{showName}'}</code> as a placeholder.
        </p>
        
        <textarea
          value={settings.closingTemplate}
          onChange={(e) => updateSettings('closingTemplate', e.target.value)}
          rows={4}
          className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
          placeholder="Enter your podcast closing template..."
        />
      </div>

      {/* Voice Settings */}
      <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-6">
        <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100 mb-4 flex items-center gap-2">
          <Volume2 className="w-5 h-5" />
          Voice Settings
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Speech Rate: {settings.voiceSettings.rate}
            </label>
            <input
              type="range"
              min="0.5"
              max="2.0"
              step="0.1"
              value={settings.voiceSettings.rate}
              onChange={(e) => updateSettings('voiceSettings.rate', parseFloat(e.target.value))}
              className="w-full h-2 bg-slate-200 dark:bg-slate-600 rounded-lg appearance-none cursor-pointer"
            />
            <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mt-1">
              <span>Slow</span>
              <span>Fast</span>
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Pitch: {settings.voiceSettings.pitch}
            </label>
            <input
              type="range"
              min="0.5"
              max="2.0"
              step="0.1"
              value={settings.voiceSettings.pitch}
              onChange={(e) => updateSettings('voiceSettings.pitch', parseFloat(e.target.value))}
              className="w-full h-2 bg-slate-200 dark:bg-slate-600 rounded-lg appearance-none cursor-pointer"
            />
            <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mt-1">
              <span>Low</span>
              <span>High</span>
            </div>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
              Volume: {settings.voiceSettings.volume}
            </label>
            <input
              type="range"
              min="0.1"
              max="1.0"
              step="0.1"
              value={settings.voiceSettings.volume}
              onChange={(e) => updateSettings('voiceSettings.volume', parseFloat(e.target.value))}
              className="w-full h-2 bg-slate-200 dark:bg-slate-600 rounded-lg appearance-none cursor-pointer"
            />
            <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mt-1">
              <span>Quiet</span>
              <span>Loud</span>
            </div>
          </div>
        </div>
      </div>

      {/* Disclaimer */}
      <div className="bg-white dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700 p-6">
        <h3 className="text-lg font-medium text-slate-900 dark:text-slate-100 mb-4">
          Legal Disclaimer
        </h3>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
          This disclaimer will be included in all podcast closings for legal compliance.
        </p>
        
        <textarea
          value={settings.brandingSettings.disclaimer}
          onChange={(e) => updateSettings('brandingSettings.disclaimer', e.target.value)}
          rows={3}
          className="w-full px-3 py-2 border border-slate-300 dark:border-slate-600 rounded-lg bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
          placeholder="Enter legal disclaimer..."
        />
      </div>
    </div>
  );
};

export default PodcastSettingsAdmin;
