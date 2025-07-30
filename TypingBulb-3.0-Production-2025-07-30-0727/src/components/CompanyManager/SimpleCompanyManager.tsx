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
    aliases: ''
  });

  const sectors = [
    'Technology',
    'Health Care',
    'Financial Services',
    'Consumer Discretionary',
    'Communication Services',
    'Industrials',
    'Consumer Staples',
    'Energy',
    'Utilities',
    'Real Estate',
    'Materials'
  ];

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 5000);
  };

  const handleAddCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Get sector ID
      const { data: sector, error: sectorError } = await supabase
        .from('sectors')
        .select('id')
        .eq('sector_name', formData.sector_name)
        .single();

      if (sectorError || !sector) {
        showNotification('error', `Sector "${formData.sector_name}" not found`);
        setIsLoading(false);
        return;
      }

      // Add company
      const { data: company, error: companyError } = await supabase
        .from('companies')
        .insert({
          ticker: formData.ticker.toUpperCase(),
          company_name: formData.company_name,
          sector_id: sector.id,
          description: `${formData.company_name} (${formData.ticker.toUpperCase()}) - ${formData.sector_name} sector`
        })
        .select()
        .single();

      if (companyError) {
        if (companyError.code === '23505') {
          showNotification('error', `Company with ticker "${formData.ticker}" already exists`);
        } else {
          showNotification('error', `Error adding company: ${companyError.message}`);
        }
        setIsLoading(false);
        return;
      }

      // Add aliases
      const aliases = [
        { alias: formData.company_name.toLowerCase(), alias_type: 'lowercase' },
        { alias: formData.ticker.toLowerCase(), alias_type: 'ticker' }
      ];

      // Add custom aliases if provided
      if (formData.aliases.trim()) {
        const customAliases = formData.aliases.split(',').map(alias => alias.trim().toLowerCase());
        aliases.push(...customAliases.map(alias => ({ alias, alias_type: 'custom' })));
      }

      // Add abbreviated name
      const cleanName = formData.company_name.toLowerCase()
        .replace(/\s+(inc\.?|corp\.?|corporation|company|co\.?|ltd\.?|llc|group|holdings?)$/i, '')
        .trim();

      if (cleanName !== formData.company_name.toLowerCase() && cleanName.length > 2) {
        aliases.push({ alias: cleanName, alias_type: 'abbreviated' });
      }

      // Insert aliases
      for (const aliasData of aliases) {
        await supabase
          .from('company_aliases')
          .insert({
            company_id: company.id,
            alias: aliasData.alias,
            alias_type: aliasData.alias_type
          });
      }

      showNotification('success', `${formData.company_name} added successfully!`);
      setFormData({ ticker: '', company_name: '', sector_name: 'Technology', aliases: '' });

    } catch (error) {
      console.error('Error adding company:', error);
      showNotification('error', 'An unexpected error occurred');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 max-w-2xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Building2 className="w-6 h-6 text-blue-600" />
        <h2 className="text-2xl font-bold text-gray-900">Add New Company</h2>
      </div>

      {/* Notification */}
      {notification && (
        <div className={`mb-4 p-4 rounded-lg flex items-center gap-2 ${
          notification.type === 'success' 
            ? 'bg-green-50 text-green-800 border border-green-200' 
            : 'bg-red-50 text-red-800 border border-red-200'
        }`}>
          {notification.type === 'success' ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
          {notification.message}
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleAddCompany} className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Ticker Symbol *
            </label>
            <input
              type="text"
              value={formData.ticker}
              onChange={(e) => setFormData({ ...formData, ticker: e.target.value.toUpperCase() })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="e.g., AAPL"
              required
              maxLength={10}
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Company Name *
            </label>
            <input
              type="text"
              value={formData.company_name}
              onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="e.g., Apple Inc."
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Sector *
          </label>
          <select
            value={formData.sector_name}
            onChange={(e) => setFormData({ ...formData, sector_name: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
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
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Aliases (comma-separated, optional)
          </label>
          <input
            type="text"
            value={formData.aliases}
            onChange={(e) => setFormData({ ...formData, aliases: e.target.value })}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="e.g., apple, aapl corp, apple computer"
          />
          <p className="text-xs text-gray-500 mt-1">
            Additional names users can type to find this company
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
      <div className="mt-8 p-4 bg-blue-50 rounded-lg border border-blue-200">
        <h3 className="font-semibold text-blue-900 mb-2">How it works:</h3>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Company will be added to your global database</li>
          <li>• Available immediately in all your projects</li>
          <li>• Typing the company name will activate Company, Sector, and Peers nodes</li>
          <li>• Aliases enable fuzzy matching (e.g., "aapl" finds "Apple")</li>
        </ul>
      </div>

      {/* Examples */}
      <div className="mt-4 p-4 bg-gray-50 rounded-lg border">
        <h3 className="font-semibold text-gray-900 mb-2">Examples to try:</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-gray-700">
          <div>
            <strong>NVDA</strong> - NVIDIA Corporation<br />
            <span className="text-gray-500">Sector: Technology</span>
          </div>
          <div>
            <strong>DIS</strong> - The Walt Disney Company<br />
            <span className="text-gray-500">Sector: Communication Services</span>
          </div>
        </div>
      </div>
    </div>
  );
};
