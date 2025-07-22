import React, { useState } from 'react';
import { DollarSign, Info, TrendingUp, Clock } from 'lucide-react';
import { LLMCostInfo, formatCost, getCostBreakdown } from '../../utils/llmCostCalculator';

interface LLMCostDisplayProps {
  costInfo: LLMCostInfo | null;
  sessionTotal: number;
  className?: string;
}

const LLMCostDisplay: React.FC<LLMCostDisplayProps> = ({ 
  costInfo, 
  sessionTotal, 
  className = '' 
}) => {
  const [showDetails, setShowDetails] = useState(false);

  if (!costInfo) return null;

  const { totalCost, currency, model, provider } = costInfo;

  return (
    <div className={`bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800/30 rounded-lg p-3 ${className}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <DollarSign className="w-4 h-4 text-green-600 dark:text-green-400" />
          <div className="flex items-center space-x-2">
            <span className="text-sm font-medium text-green-800 dark:text-green-300">
              Query Cost: {formatCost(totalCost, currency)}
            </span>
            <span className="text-xs text-green-600 dark:text-green-400">
              ({model})
            </span>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          {sessionTotal > 0 && (
            <div className="flex items-center space-x-1 text-xs text-green-600 dark:text-green-400">
              <TrendingUp className="w-3 h-3" />
              <span>Session: {formatCost(sessionTotal, currency)}</span>
            </div>
          )}
          
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="p-1 text-green-600 dark:text-green-400 hover:text-green-800 dark:hover:text-green-200 transition-colors"
            title="Show cost breakdown"
          >
            <Info className="w-4 h-4" />
          </button>
        </div>
      </div>
      
      {showDetails && (
        <div className="mt-3 pt-3 border-t border-green-200 dark:border-green-800/30">
          <div className="text-xs text-green-700 dark:text-green-300 space-y-1">
            <div className="flex items-center space-x-1">
              <Clock className="w-3 h-3" />
              <span>Provider: {provider}</span>
            </div>
            <div>{getCostBreakdown(costInfo)}</div>
            <div className="text-green-600 dark:text-green-400 text-xs mt-2">
              💡 Costs are estimated based on current pricing and may vary
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default LLMCostDisplay;
