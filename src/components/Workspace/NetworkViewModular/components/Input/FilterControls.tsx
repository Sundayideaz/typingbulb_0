// Filter Controls Component

import React, { useState } from 'react';
import { Filter, X, ChevronDown, ChevronUp } from 'lucide-react';
import { FilterControlsProps } from '../../types/networkView.types';
import { useNetworkViewState } from '../../hooks/useNetworkViewState';

export const FilterControls: React.FC<FilterControlsProps> = ({
  className = '',
}) => {
  const { state, actions } = useNetworkViewState();
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['sectors']));

  // Toggle section expansion
  const toggleSection = (section: string) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(section)) {
      newExpanded.delete(section);
    } else {
      newExpanded.add(section);
    }
    setExpandedSections(newExpanded);
  };

  // Mock filter data - in real app, this would come from network data
  const filterData = {
    sectors: [
      { id: 'technology', name: 'Technology', count: 45, color: 'bg-blue-500' },
      { id: 'healthcare', name: 'Healthcare', count: 32, color: 'bg-green-500' },
      { id: 'finance', name: 'Finance', count: 28, color: 'bg-yellow-500' },
      { id: 'energy', name: 'Energy', count: 19, color: 'bg-red-500' },
      { id: 'retail', name: 'Retail', count: 15, color: 'bg-purple-500' },
    ],
    companySize: [
      { id: 'large', name: 'Large (1000+ employees)', count: 67 },
      { id: 'medium', name: 'Medium (100-999)', count: 89 },
      { id: 'small', name: 'Small (10-99)', count: 156 },
      { id: 'startup', name: 'Startup (<10)', count: 43 },
    ],
    connectionStrength: [
      { id: 'strong', name: 'Strong (>0.7)', count: 234 },
      { id: 'medium', name: 'Medium (0.3-0.7)', count: 567 },
      { id: 'weak', name: 'Weak (<0.3)', count: 123 },
    ],
    nodeStatus: [
      { id: 'active', name: 'Active', count: 234 },
      { id: 'inactive', name: 'Inactive', count: 567 },
      { id: 'highlighted', name: 'Highlighted', count: 12 },
    ],
  };

  // Clear all filters
  const clearAllFilters = () => {
    actions.clearAllFilters();
  };

  // Get active filter count
  const getActiveFilterCount = () => {
    return (
      state.selectedSectors.length +
      state.selectedCompanySizes.length +
      state.selectedConnectionStrengths.length +
      state.selectedNodeStatuses.length
    );
  };

  const activeFilterCount = getActiveFilterCount();

  return (
    <div className={`space-y-4 ${className}`} data-testid="filter-controls">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Filter className="w-4 h-4 text-slate-600 dark:text-slate-400" />
          <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
            Filters
          </span>
          {activeFilterCount > 0 && (
            <span className="px-2 py-0.5 text-xs bg-blue-100 dark:bg-blue-900 text-blue-800 dark:text-blue-200 rounded-full">
              {activeFilterCount}
            </span>
          )}
        </div>
        
        {activeFilterCount > 0 && (
          <button
            onClick={clearAllFilters}
            className="text-xs text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300 flex items-center space-x-1"
            data-testid="clear-all-filters"
          >
            <X className="w-3 h-3" />
            <span>Clear all</span>
          </button>
        )}
      </div>

      {/* Sectors Filter */}
      <div className="border border-slate-200 dark:border-slate-600 rounded-lg">
        <button
          onClick={() => toggleSection('sectors')}
          className="w-full px-3 py-2 flex items-center justify-between text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          data-testid="toggle-sectors-filter"
        >
          <span>Sectors</span>
          {expandedSections.has('sectors') ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </button>
        
        {expandedSections.has('sectors') && (
          <div className="px-3 pb-3 space-y-2">
            {filterData.sectors.map((sector) => (
              <label
                key={sector.id}
                className="flex items-center space-x-2 cursor-pointer"
                data-testid={`sector-filter-${sector.id}`}
              >
                <input
                  type="checkbox"
                  checked={state.selectedSectors.includes(sector.id)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      actions.addSectorFilter(sector.id);
                    } else {
                      actions.removeSectorFilter(sector.id);
                    }
                  }}
                  className="rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
                />
                <div className={`w-3 h-3 rounded-full ${sector.color}`} />
                <span className="text-sm text-slate-700 dark:text-slate-300 flex-1">
                  {sector.name}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {sector.count}
                </span>
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Company Size Filter */}
      <div className="border border-slate-200 dark:border-slate-600 rounded-lg">
        <button
          onClick={() => toggleSection('companySize')}
          className="w-full px-3 py-2 flex items-center justify-between text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          data-testid="toggle-company-size-filter"
        >
          <span>Company Size</span>
          {expandedSections.has('companySize') ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </button>
        
        {expandedSections.has('companySize') && (
          <div className="px-3 pb-3 space-y-2">
            {filterData.companySize.map((size) => (
              <label
                key={size.id}
                className="flex items-center space-x-2 cursor-pointer"
                data-testid={`company-size-filter-${size.id}`}
              >
                <input
                  type="checkbox"
                  checked={state.selectedCompanySizes.includes(size.id)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      actions.addCompanySizeFilter(size.id);
                    } else {
                      actions.removeCompanySizeFilter(size.id);
                    }
                  }}
                  className="rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-slate-700 dark:text-slate-300 flex-1">
                  {size.name}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {size.count}
                </span>
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Connection Strength Filter */}
      <div className="border border-slate-200 dark:border-slate-600 rounded-lg">
        <button
          onClick={() => toggleSection('connectionStrength')}
          className="w-full px-3 py-2 flex items-center justify-between text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          data-testid="toggle-connection-strength-filter"
        >
          <span>Connection Strength</span>
          {expandedSections.has('connectionStrength') ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </button>
        
        {expandedSections.has('connectionStrength') && (
          <div className="px-3 pb-3 space-y-2">
            {filterData.connectionStrength.map((strength) => (
              <label
                key={strength.id}
                className="flex items-center space-x-2 cursor-pointer"
                data-testid={`connection-strength-filter-${strength.id}`}
              >
                <input
                  type="checkbox"
                  checked={state.selectedConnectionStrengths.includes(strength.id)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      actions.addConnectionStrengthFilter(strength.id);
                    } else {
                      actions.removeConnectionStrengthFilter(strength.id);
                    }
                  }}
                  className="rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-slate-700 dark:text-slate-300 flex-1">
                  {strength.name}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {strength.count}
                </span>
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Node Status Filter */}
      <div className="border border-slate-200 dark:border-slate-600 rounded-lg">
        <button
          onClick={() => toggleSection('nodeStatus')}
          className="w-full px-3 py-2 flex items-center justify-between text-sm font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors"
          data-testid="toggle-node-status-filter"
        >
          <span>Node Status</span>
          {expandedSections.has('nodeStatus') ? (
            <ChevronUp className="w-4 h-4" />
          ) : (
            <ChevronDown className="w-4 h-4" />
          )}
        </button>
        
        {expandedSections.has('nodeStatus') && (
          <div className="px-3 pb-3 space-y-2">
            {filterData.nodeStatus.map((status) => (
              <label
                key={status.id}
                className="flex items-center space-x-2 cursor-pointer"
                data-testid={`node-status-filter-${status.id}`}
              >
                <input
                  type="checkbox"
                  checked={state.selectedNodeStatuses.includes(status.id)}
                  onChange={(e) => {
                    if (e.target.checked) {
                      actions.addNodeStatusFilter(status.id);
                    } else {
                      actions.removeNodeStatusFilter(status.id);
                    }
                  }}
                  className="rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-slate-700 dark:text-slate-300 flex-1 capitalize">
                  {status.name}
                </span>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  {status.count}
                </span>
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Custom Range Filters */}
      <div className="space-y-3">
        <h4 className="text-xs font-medium text-slate-600 dark:text-slate-400 uppercase tracking-wide">
          Custom Ranges
        </h4>
        
        {/* Node Size Range */}
        <div>
          <label className="block text-sm text-slate-700 dark:text-slate-300 mb-2">
            Node Size
          </label>
          <div className="flex items-center space-x-2">
            <input
              type="range"
              min="1"
              max="100"
              value={state.nodeSizeRange[0]}
              onChange={(e) => actions.setNodeSizeRange([parseInt(e.target.value), state.nodeSizeRange[1]])}
              className="flex-1 h-1 bg-slate-200 dark:bg-slate-600 rounded-lg appearance-none cursor-pointer"
              data-testid="node-size-min"
            />
            <span className="text-xs text-slate-500 dark:text-slate-400 w-8">
              {state.nodeSizeRange[0]}
            </span>
          </div>
          <div className="flex items-center space-x-2 mt-1">
            <input
              type="range"
              min="1"
              max="100"
              value={state.nodeSizeRange[1]}
              onChange={(e) => actions.setNodeSizeRange([state.nodeSizeRange[0], parseInt(e.target.value)])}
              className="flex-1 h-1 bg-slate-200 dark:bg-slate-600 rounded-lg appearance-none cursor-pointer"
              data-testid="node-size-max"
            />
            <span className="text-xs text-slate-500 dark:text-slate-400 w-8">
              {state.nodeSizeRange[1]}
            </span>
          </div>
        </div>

        {/* Connection Opacity Range */}
        <div>
          <label className="block text-sm text-slate-700 dark:text-slate-300 mb-2">
            Connection Opacity
          </label>
          <input
            type="range"
            min="0"
            max="1"
            step="0.1"
            value={state.connectionOpacity}
            onChange={(e) => actions.setConnectionOpacity(parseFloat(e.target.value))}
            className="w-full h-1 bg-slate-200 dark:bg-slate-600 rounded-lg appearance-none cursor-pointer"
            data-testid="connection-opacity"
          />
          <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400 mt-1">
            <span>Transparent</span>
            <span>{Math.round(state.connectionOpacity * 100)}%</span>
            <span>Opaque</span>
          </div>
        </div>
      </div>

      {/* Active Filters Summary */}
      {activeFilterCount > 0 && (
        <div className="p-3 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
          <div className="text-sm font-medium text-blue-800 dark:text-blue-200 mb-2">
            Active Filters ({activeFilterCount})
          </div>
          <div className="flex flex-wrap gap-1">
            {state.selectedSectors.map((sectorId) => {
              const sector = filterData.sectors.find(s => s.id === sectorId);
              return sector ? (
                <span
                  key={sectorId}
                  className="inline-flex items-center px-2 py-1 text-xs bg-blue-100 dark:bg-blue-800 text-blue-800 dark:text-blue-200 rounded"
                >
                  {sector.name}
                  <button
                    onClick={() => actions.removeSectorFilter(sectorId)}
                    className="ml-1 hover:text-blue-600 dark:hover:text-blue-300"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ) : null;
            })}
            {/* Add similar tags for other filter types */}
          </div>
        </div>
      )}
    </div>
  );
};

export default FilterControls;
