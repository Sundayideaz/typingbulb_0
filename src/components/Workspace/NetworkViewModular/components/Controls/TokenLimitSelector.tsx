// Token Limit Selector Component

import React from 'react';
import { Zap, FileText, BookOpen } from 'lucide-react';
import { TokenLimitSelectorProps, TokenLimit } from '../../types/networkView.types';
import { getTokenLimitValue, getTokenLimitDescription } from '../../utils/helpers';

const TOKEN_LIMIT_CONFIG = {
  quick: {
    icon: Zap,
    label: 'Quick',
    color: 'text-yellow-500',
    bgColor: 'bg-yellow-50 dark:bg-yellow-900/20',
    borderColor: 'border-yellow-200 dark:border-yellow-800',
    activeColor: 'bg-yellow-500 text-white',
  },
  detailed: {
    icon: FileText,
    label: 'Detailed',
    color: 'text-blue-500',
    bgColor: 'bg-blue-50 dark:bg-blue-900/20',
    borderColor: 'border-blue-200 dark:border-blue-800',
    activeColor: 'bg-blue-500 text-white',
  },
  comprehensive: {
    icon: BookOpen,
    label: 'Comprehensive',
    color: 'text-purple-500',
    bgColor: 'bg-purple-50 dark:bg-purple-900/20',
    borderColor: 'border-purple-200 dark:border-purple-800',
    activeColor: 'bg-purple-500 text-white',
  },
};

export const TokenLimitSelector: React.FC<TokenLimitSelectorProps> = ({
  value,
  onChange,
  className = '',
}) => {
  return (
    <div 
      className={`token-limit-selector ${className}`}
      data-testid="token-limit-selector"
    >
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
            AI Response Length
          </label>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {getTokenLimitValue(value)} tokens
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2">
          {(Object.keys(TOKEN_LIMIT_CONFIG) as TokenLimit[]).map((limit) => {
            const config = TOKEN_LIMIT_CONFIG[limit];
            const Icon = config.icon;
            const isSelected = value === limit;
            const tokenValue = getTokenLimitValue(limit);
            const description = getTokenLimitDescription(limit);

            return (
              <button
                key={limit}
                onClick={() => onChange(limit)}
                className={`
                  flex items-center space-x-3 p-3 rounded-lg border-2 transition-all duration-200
                  text-left w-full focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2
                  ${isSelected 
                    ? `${config.activeColor} border-transparent shadow-sm` 
                    : `${config.bgColor} ${config.borderColor} hover:border-opacity-60 hover:shadow-sm`
                  }
                `}
                data-testid={`token-limit-${limit}`}
                title={description}
              >
                <div className={`
                  flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center
                  ${isSelected ? 'bg-white/20' : config.bgColor}
                `}>
                  <Icon className={`w-4 h-4 ${isSelected ? 'text-white' : config.color}`} />
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <span className={`
                      text-sm font-medium
                      ${isSelected ? 'text-white' : 'text-slate-800 dark:text-slate-200'}
                    `}>
                      {config.label}
                    </span>
                    <span className={`
                      text-xs font-mono
                      ${isSelected ? 'text-white/80' : 'text-slate-500 dark:text-slate-400'}
                    `}>
                      {tokenValue}
                    </span>
                  </div>
                  <p className={`
                    text-xs mt-0.5
                    ${isSelected ? 'text-white/70' : 'text-slate-500 dark:text-slate-400'}
                  `}>
                    {limit === 'quick' && 'Fast responses, concise answers'}
                    {limit === 'detailed' && 'Balanced depth and speed'}
                    {limit === 'comprehensive' && 'Thorough analysis and detail'}
                  </p>
                </div>

                {isSelected && (
                  <div className="flex-shrink-0">
                    <div className="w-2 h-2 bg-white rounded-full" />
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Usage Tip */}
        <div className="bg-slate-50 dark:bg-slate-800/50 rounded-lg p-3">
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
            <strong>Tip:</strong> Choose Quick for fast interactions, Detailed for balanced responses, 
            or Comprehensive for in-depth analysis. Higher token limits may increase response time and cost.
          </p>
        </div>
      </div>
    </div>
  );
};

// Compact horizontal version for toolbars
export const CompactTokenLimitSelector: React.FC<TokenLimitSelectorProps> = ({
  value,
  onChange,
  className = '',
}) => {
  return (
    <div 
      className={`compact-token-limit-selector ${className}`}
      data-testid="compact-token-limit-selector"
    >
      <div className="flex items-center space-x-1 bg-slate-100 dark:bg-slate-800 rounded-lg p-1">
        <span className="text-xs text-slate-600 dark:text-slate-400 px-2 font-medium">
          Response:
        </span>
        
        {(Object.keys(TOKEN_LIMIT_CONFIG) as TokenLimit[]).map((limit) => {
          const config = TOKEN_LIMIT_CONFIG[limit];
          const Icon = config.icon;
          const isSelected = value === limit;

          return (
            <button
              key={limit}
              onClick={() => onChange(limit)}
              className={`
                flex items-center space-x-1 px-2 py-1 rounded-md text-xs font-medium
                transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500
                ${isSelected
                  ? 'bg-blue-500 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }
              `}
              data-testid={`compact-token-limit-${limit}`}
              title={getTokenLimitDescription(limit)}
            >
              <Icon className="w-3 h-3" />
              <span className="hidden sm:inline">{config.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

// Mini version with just icons
export const MiniTokenLimitSelector: React.FC<TokenLimitSelectorProps> = ({
  value,
  onChange,
  className = '',
}) => {
  return (
    <div 
      className={`mini-token-limit-selector ${className}`}
      data-testid="mini-token-limit-selector"
    >
      <div className="flex items-center space-x-1">
        {(Object.keys(TOKEN_LIMIT_CONFIG) as TokenLimit[]).map((limit) => {
          const config = TOKEN_LIMIT_CONFIG[limit];
          const Icon = config.icon;
          const isSelected = value === limit;

          return (
            <button
              key={limit}
              onClick={() => onChange(limit)}
              className={`
                w-8 h-8 rounded-lg flex items-center justify-center
                transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-blue-500
                ${isSelected
                  ? config.activeColor + ' shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                }
              `}
              data-testid={`mini-token-limit-${limit}`}
              title={getTokenLimitDescription(limit)}
            >
              <Icon className="w-4 h-4" />
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default TokenLimitSelector;
