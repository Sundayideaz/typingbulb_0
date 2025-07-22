import React from 'react';
import { DollarSign, TrendingUp, TrendingDown, AlertCircle } from 'lucide-react';

interface AnalyticsData {
  totalEnhancements: number;
  totalCost: number;
  avgResponseTime: number;
  topProviders: Array<{ provider: string; count: number; cost: number }>;
  enhancementsByDate: Array<{ date: string; count: number; cost: number }>;
  componentBreakdown: Array<{ component: string; avgLength: number; usage: number }>;
}

interface Props {
  data: AnalyticsData;
}

const CostAnalyticsDashboard: React.FC<Props> = ({ data }) => {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const calculateCostTrend = () => {
    if (data.enhancementsByDate.length < 2) return null;
    
    const recent = data.enhancementsByDate.slice(-3);
    const older = data.enhancementsByDate.slice(-6, -3);
    
    const recentAvg = recent.reduce((sum, day) => sum + day.cost, 0) / recent.length;
    const olderAvg = older.reduce((sum, day) => sum + day.cost, 0) / older.length;
    
    if (olderAvg === 0) return null;
    
    const trend = ((recentAvg - olderAvg) / olderAvg) * 100;
    return trend;
  };

  const costTrend = calculateCostTrend();
  const avgCostPerEnhancement = data.totalEnhancements > 0 ? data.totalCost / data.totalEnhancements : 0;
  const mostExpensiveProvider = data.topProviders.reduce((max, provider) => 
    provider.cost > max.cost ? provider : max, { provider: 'N/A', cost: 0 }
  );

  return (
    <div className="space-y-6">
      {/* Cost Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm font-medium">Total Spend</p>
              <p className="text-3xl font-bold">${data.totalCost.toFixed(2)}</p>
            </div>
            <DollarSign className="w-8 h-8 text-green-200" />
          </div>
        </div>

        <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium">Cost per Enhancement</p>
              <p className="text-3xl font-bold">${avgCostPerEnhancement.toFixed(3)}</p>
            </div>
            <TrendingUp className="w-8 h-8 text-blue-200" />
          </div>
        </div>

        <div className={`bg-gradient-to-r ${costTrend && costTrend > 0 ? 'from-red-500 to-red-600' : 'from-green-500 to-green-600'} rounded-xl p-6 text-white`}>
          <div className="flex items-center justify-between">
            <div>
              <p className={`${costTrend && costTrend > 0 ? 'text-red-100' : 'text-green-100'} text-sm font-medium`}>
                Cost Trend
              </p>
              <p className="text-3xl font-bold">
                {costTrend ? `${costTrend > 0 ? '+' : ''}${costTrend.toFixed(1)}%` : 'N/A'}
              </p>
            </div>
            {costTrend && costTrend > 0 ? (
              <TrendingUp className="w-8 h-8 text-red-200" />
            ) : (
              <TrendingDown className="w-8 h-8 text-green-200" />
            )}
          </div>
        </div>

        <div className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm font-medium">Most Expensive Provider</p>
              <p className="text-lg font-bold">{mostExpensiveProvider.provider}</p>
              <p className="text-sm text-purple-200">${mostExpensiveProvider.cost.toFixed(2)}</p>
            </div>
            <AlertCircle className="w-8 h-8 text-purple-200" />
          </div>
        </div>
      </div>

      {/* Cost Breakdown by Provider */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">
            Cost by Provider
          </h3>
          <div className="space-y-4">
            {data.topProviders.map((provider, index) => {
              const costPercentage = data.totalCost > 0 ? (provider.cost / data.totalCost) * 100 : 0;
              const avgCostPerUse = provider.count > 0 ? provider.cost / provider.count : 0;
              
              const colors = [
                'bg-blue-500',
                'bg-green-500', 
                'bg-purple-500',
                'bg-orange-500',
                'bg-red-500'
              ];
              
              return (
                <div key={provider.provider} className="space-y-2">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="font-medium text-slate-700 dark:text-slate-300">
                        {provider.provider}
                      </span>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        ${avgCostPerUse.toFixed(4)} per use
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        ${provider.cost.toFixed(2)}
                      </span>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {costPercentage.toFixed(1)}% of total
                      </div>
                    </div>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-3">
                    <div
                      className={`h-3 rounded-full ${colors[index % colors.length]}`}
                      style={{ width: `${costPercentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Daily Cost Trend */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">
            Daily Cost Trend
          </h3>
          <div className="space-y-3">
            {data.enhancementsByDate.slice(-7).map((day) => {
              const maxCost = Math.max(...data.enhancementsByDate.map(d => d.cost));
              const percentage = maxCost > 0 ? (day.cost / maxCost) * 100 : 0;
              const avgCostPerEnhancement = day.count > 0 ? day.cost / day.count : 0;
              
              return (
                <div key={day.date} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {formatDate(day.date)}
                    </span>
                    <div className="text-right">
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        ${day.cost.toFixed(2)}
                      </span>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        ${avgCostPerEnhancement.toFixed(4)} avg
                      </div>
                    </div>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                    <div
                      className="h-2 rounded-full bg-gradient-to-r from-green-500 to-blue-500"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Cost Efficiency Analysis */}
      <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700">
        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">
          Cost Efficiency Analysis
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {data.topProviders.slice(0, 3).map((provider, index) => {
            const efficiency = provider.count > 0 ? provider.cost / provider.count : 0;
            const colors = ['border-blue-500', 'border-green-500', 'border-purple-500'];
            const bgColors = ['bg-blue-50 dark:bg-blue-900/20', 'bg-green-50 dark:bg-green-900/20', 'bg-purple-50 dark:bg-purple-900/20'];
            
            return (
              <div key={provider.provider} className={`border-2 ${colors[index]} ${bgColors[index]} rounded-lg p-4`}>
                <h4 className="font-medium text-slate-800 dark:text-slate-200 mb-3">
                  {provider.provider}
                </h4>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600 dark:text-slate-400">Total Uses:</span>
                    <span className="font-medium">{provider.count}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600 dark:text-slate-400">Total Cost:</span>
                    <span className="font-medium">${provider.cost.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-slate-600 dark:text-slate-400">Cost per Use:</span>
                    <span className="font-bold text-lg">${efficiency.toFixed(4)}</span>
                  </div>
                  <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-600">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Efficiency Rating: {efficiency < 0.01 ? 'Excellent' : efficiency < 0.05 ? 'Good' : 'Moderate'}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Cost Projections */}
      <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700">
        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">
          Cost Projections
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400 mb-2">
              ${(data.totalCost * 7).toFixed(2)}
            </div>
            <div className="text-sm text-slate-600 dark:text-slate-400">
              Weekly Projection
            </div>
          </div>
          
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600 dark:text-green-400 mb-2">
              ${(data.totalCost * 30).toFixed(2)}
            </div>
            <div className="text-sm text-slate-600 dark:text-slate-400">
              Monthly Projection
            </div>
          </div>
          
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-600 dark:text-purple-400 mb-2">
              ${(data.totalCost * 365).toFixed(2)}
            </div>
            <div className="text-sm text-slate-600 dark:text-slate-400">
              Annual Projection
            </div>
          </div>

          <div className="text-center">
            <div className="text-2xl font-bold text-orange-600 dark:text-orange-400 mb-2">
              {data.enhancementsByDate.length > 0 
                ? (data.totalCost / data.enhancementsByDate.length).toFixed(2)
                : '0.00'}
            </div>
            <div className="text-sm text-slate-600 dark:text-slate-400">
              Daily Average
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export { CostAnalyticsDashboard };
