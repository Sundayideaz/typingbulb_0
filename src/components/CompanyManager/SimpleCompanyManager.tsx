import React, { useState } from 'react';
import { Plus, Building2, Check, X, Loader2 } from 'lucide-react';
import { supabase } from '../../utils/supabase';

interface Notification {
  type: 'success' | 'error';
  message: string;
}

export const SimpleCompanyManager: React.FC = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [notification, setNotification] = useState<Notification | null>(null);
  const [formData, setFormData] = useState({
    ticker: '',
    company_name: '',
    sector_name: 'Technology',
    aliases: '',
    custom_peers: ''
  });

  const sectors = [
    'Technology',
    'Health Care',
    'Financials',
    'Consumer Discretionary',
    'Communication Services',
    'Industrials',
    'Consumer Staples',
    'Energy',
    'Utilities',
    'Real Estate',
    'Materials',
    'Information Technology'
  ];

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 5000);
  };

  const handleAddCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.company_name.trim()) {
      showNotification('error', 'Company name is required');
      return;
    }
    
    setIsLoading(true);

    try {
      // Check if company already exists
      const { data: existingCompany } = await supabase
        .from('company_sectors')
        .select('company_name')
        .eq('company_name', formData.company_name.toLowerCase())
        .eq('is_active', true)
        .single();

      if (existingCompany) {
        showNotification('error', `Company "${formData.company_name}" already exists in the database`);
        setIsLoading(false);
        return;
      }

      // Prepare description with all metadata
      let description = `${formData.company_name}${formData.ticker ? ` (${formData.ticker.toUpperCase()})` : ''} - ${formData.sector_name} sector`;
      if (formData.aliases) {
        description += ` | Aliases: ${formData.aliases}`;
      }
      if (formData.custom_peers) {
        description += ` | Custom Peers: ${formData.custom_peers}`;
      }

      // Add company directly to company_sectors table
      const { error: insertError } = await supabase
        .from('company_sectors')
        .insert({
          company_name: formData.company_name.toLowerCase(),
          sector_name: formData.sector_name,
          sector_category_id: formData.sector_name.toLowerCase().replace(/\s+/g, '_').replace(/&/g, 'and'),
          description: description,
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });

      if (insertError) {
        showNotification('error', `Error adding company: ${insertError.message}`);
        setIsLoading(false);
        return;
      }

      // Add aliases to company_aliases table
      if (formData.aliases) {
        const aliases = formData.aliases.split(',').map(alias => alias.trim());
        for (const alias of aliases) {
          await supabase
            .from('company_aliases')
            .insert({
              company_name: formData.company_name.toLowerCase(),
              alias: alias,
            });
        }
      }

      showNotification('success', `Successfully added ${formData.company_name} to the database`);
      setFormData({
        ticker: '',
        company_name: '',
        sector_name: 'Technology',
        aliases: '',
        custom_peers: ''
      });
    } catch (error) {
      console.error('Error adding company:', error);
      showNotification('error', 'Failed to add company');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-800 rounded-lg shadow-lg p-6 max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Building2 className="w-6 h-6 text-blue-600 dark:text-blue-400" />
        <h2 className="text-2xl font-bold text-gray-900 dark:text-slate-100">Add New Company</h2>
      </div>

      {/* Notification */}
      {notification && (
        <div className={`mb-4 p-4 rounded-lg flex items-center gap-2 ${
          notification.type === 'success' 
            ? 'bg-green-50 dark:bg-green-900/20 text-green-800 dark:text-green-300 border border-green-200 dark:border-green-700' 
            : 'bg-red-50 dark:bg-red-900/20 text-red-800 dark:text-red-300 border border-red-200 dark:border-red-700'
        }`}>
          {notification.type === 'success' ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
          {notification.message}
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleAddCompany} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
              Ticker Symbol *
            </label>
            <input
              type="text"
              value={formData.ticker}
              onChange={(e) => setFormData({ ...formData, ticker: e.target.value.toUpperCase() })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-gray-900 dark:text-slate-100 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="e.g., AAPL"
              required
              maxLength={10}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
              Company Name *
            </label>
            <input
              type="text"
              value={formData.company_name}
              onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-gray-900 dark:text-slate-100 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="e.g., Apple Inc."
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
            Sector *
          </label>
          <select
            value={formData.sector_name}
            onChange={(e) => setFormData({ ...formData, sector_name: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-gray-900 dark:text-slate-100 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            required
          >
            {sectors.map((sector) => (
              <option key={sector} value={sector}>
                {sector}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
            Aliases (comma-separated, optional)
          </label>
          <input
            type="text"
            value={formData.aliases}
            onChange={(e) => setFormData({ ...formData, aliases: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-gray-900 dark:text-slate-100 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="e.g., apple, aapl corp, apple computer"
          />
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
            Additional names users can type to find this company
          </p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-slate-300 mb-2">
            Custom Peer Companies (comma-separated, optional)
          </label>
          <input
            type="text"
            value={formData.custom_peers}
            onChange={(e) => setFormData({ ...formData, custom_peers: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 dark:border-slate-600 bg-white dark:bg-slate-700 text-gray-900 dark:text-slate-100 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="e.g., microsoft, google, amazon"
          />
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
            Specific peer companies beyond automatic sector-based peers
          </p>
        </div>

        <div className="flex gap-3 pt-4">
          <button
            type="submit"
            disabled={isLoading}
            className="flex items-center gap-2 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            {isLoading ? 'Adding...' : 'Add Company'}
          </button>
        </div>
      </form>

      {/* Instructions */}
      <div className="mt-8 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-700">
        <h3 className="font-semibold text-blue-900 dark:text-blue-300 mb-2">How it works:</h3>
        <ul className="text-sm text-blue-800 dark:text-blue-200 space-y-1">
          <li>• Company will be added to your global database</li>
          <li>• Available immediately in all your projects</li>
          <li>• Typing the company name will activate Company, Sector, and Peers nodes</li>
          <li>• <strong>Automatic peers:</strong> Companies in the same sector become peers</li>
          <li>• <strong>Custom peers:</strong> Add specific peer companies beyond sector-based ones</li>
          <li>• Aliases enable fuzzy matching (e.g., "aapl" finds "Apple")</li>
        </ul>
      </div>

      {/* Examples */}
      <div className="mt-4 p-4 bg-gray-50 dark:bg-slate-700 rounded-lg border border-gray-200 dark:border-slate-600">
        <h3 className="font-semibold text-gray-900 dark:text-slate-100 mb-2">Examples to try:</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-gray-700 dark:text-slate-300">
          <div>
            <strong>NVDA</strong> - NVIDIA Corporation<br />
            <span className="text-gray-500 dark:text-slate-400">Sector: Technology</span>
          </div>
          <div>
            <strong>DIS</strong> - The Walt Disney Company<br />
            <span className="text-gray-500 dark:text-slate-400">Sector: Communication Services</span>
          </div>
        </div>
      </div>
    </div>
  );
};
