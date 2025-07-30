import React, { useState, useEffect } from 'react';
import { Plus, Search, Building2, Tag, Users, Check, X, Loader2, Trash2 } from 'lucide-react';
import { addCompany, getCompanies, getSectors, searchCompanies, deleteCompany, type CompanyWithSector, type AddCompanyRequest } from '../../api/companies';

export const CompanyManager: React.FC = () => {
  const [companies, setCompanies] = useState<CompanyWithSector[]>([]);
  const [sectors, setSectors] = useState<Array<{ id: string; sector_name: string }>>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddForm, setShowAddForm] = useState(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Form state
  const [formData, setFormData] = useState({
    ticker: '',
    company_name: '',
    sector_name: '',
    aliases: ''
  });

  // Load initial data
  useEffect(() => {
    loadCompanies();
    loadSectors();
  }, []);

  const loadCompanies = async () => {
    setIsLoading(true);
    try {
      // Get companies with sector information
      const companiesData = await lookupService.getAllCompanyMappings();
      setCompanies(companiesData.slice(0, 50)); // Limit to 50 for performance
    } catch (error) {
      console.error('Error loading companies:', error);
      showNotification('error', 'Failed to load companies');
    } finally {
      setIsLoading(false);
    }
  };

  const loadSectors = async () => {
    try {
      const sectorsData = await lookupService.getAllSectorNames();
      setSectors(sectorsData.map(name => ({ id: name, sector_name: name })));
    } catch (error) {
      console.error('Error loading sectors:', error);
    }
  };

  const showNotification = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 5000);
  };

  const handleAddCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      // Add company via the lookup service
      const success = await addCompanyToDatabase(
        formData.ticker.toUpperCase(),
        formData.company_name,
        formData.sector_id,
        formData.aliases.split(',').map(a => a.trim()).filter(a => a)
      );

      if (success) {
        showNotification('success', `${formData.company_name} added successfully!`);
        setFormData({ ticker: '', company_name: '', sector_id: '', aliases: '' });
        setShowAddForm(false);
        await loadCompanies(); // Refresh the list
      } else {
        showNotification('error', 'Failed to add company');
      }
    } catch (error) {
      console.error('Error adding company:', error);
      showNotification('error', 'Error adding company');
    } finally {
      setIsLoading(false);
    }
  };

  // Function to add company to database (using Supabase directly)
  const addCompanyToDatabase = async (ticker: string, companyName: string, sectorName: string, aliases: string[]) => {
    try {
      // This would typically use the Supabase client
      // For now, we'll simulate the API call
      const response = await fetch('/api/companies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ticker,
          company_name: companyName,
          sector_name: sectorName,
          aliases
        })
      });

      return response.ok;
    } catch (error) {
      console.error('Database error:', error);
      return false;
    }
  };

  const filteredCompanies = companies.filter(company =>
    company.company_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    company.ticker.toLowerCase().includes(searchTerm.toLowerCase()) ||
    company.sector_name?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="bg-white rounded-lg shadow-lg p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <Building2 className="w-6 h-6 text-blue-600" />
          <h2 className="text-2xl font-bold text-gray-900">Company Manager</h2>
        </div>
        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Company
        </button>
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

      {/* Add Company Form */}
      {showAddForm && (
        <div className="bg-gray-50 rounded-lg p-6 mb-6 border">
          <h3 className="text-lg font-semibold mb-4">Add New Company</h3>
          <form onSubmit={handleAddCompany} className="grid grid-cols-1 md:grid-cols-2 gap-4">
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

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Sector *
              </label>
              <select
                value={formData.sector_id}
                onChange={(e) => setFormData({ ...formData, sector_id: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                required
              >
                <option value="">Select a sector</option>
                {sectors.map((sector) => (
                  <option key={sector.id} value={sector.sector_name}>
                    {sector.sector_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Aliases (comma-separated)
              </label>
              <input
                type="text"
                value={formData.aliases}
                onChange={(e) => setFormData({ ...formData, aliases: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                placeholder="e.g., apple, aapl corp"
              />
            </div>

            <div className="md:col-span-2 flex gap-3">
              <button
                type="submit"
                disabled={isLoading}
                className="flex items-center gap-2 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                Add Company
              </button>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Search */}
      <div className="mb-6">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            placeholder="Search companies by name, ticker, or sector..."
          />
        </div>
      </div>

      {/* Companies List */}
      <div className="space-y-3">
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="w-6 h-6 animate-spin text-blue-600" />
            <span className="ml-2 text-gray-600">Loading companies...</span>
          </div>
        ) : filteredCompanies.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            {searchTerm ? 'No companies found matching your search.' : 'No companies available.'}
          </div>
        ) : (
          filteredCompanies.map((company) => (
            <div
              key={company.id}
              className="flex items-center justify-between p-4 bg-gray-50 rounded-lg border hover:bg-gray-100 transition-colors"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Building2 className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <h3 className="font-semibold text-gray-900">{company.company_name}</h3>
                  <div className="flex items-center gap-4 text-sm text-gray-600">
                    <span className="flex items-center gap-1">
                      <Tag className="w-3 h-3" />
                      {company.ticker}
                    </span>
                    {company.sector_name && (
                      <span className="flex items-center gap-1">
                        <Users className="w-3 h-3" />
                        {company.sector_name}
                      </span>
                    )}
                  </div>
                </div>
              </div>
              <div className="text-sm text-gray-500">
                Available in network
              </div>
            </div>
          ))
        )}
      </div>

      {/* Statistics */}
      <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-2xl font-bold text-blue-600">{companies.length}</div>
            <div className="text-sm text-blue-800">Total Companies</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-blue-600">{sectors.length}</div>
            <div className="text-sm text-blue-800">Sectors</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-blue-600">{filteredCompanies.length}</div>
            <div className="text-sm text-blue-800">Filtered Results</div>
          </div>
        </div>
      </div>
    </div>
  );
};
