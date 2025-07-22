import React from 'react';
import { BarChart3, TrendingUp, Clock, Zap } from 'lucide-react';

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

const PromptEnhancementDashboard: React.FC<Props> = ({ data }) => {
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric' 
    });
  };

  return (
    <div className="space-y-6">
      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium">Total Enhancements</p>
              <p className="text-3xl font-bold">{data.totalEnhancements}</p>
            </div>
            <BarChart3 className="w-8 h-8 text-blue-200" />
          </div>
        </div>

        <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm font-medium">Total Cost</p>
              <p className="text-3xl font-bold">${data.totalCost.toFixed(2)}</p>
            </div>
            <TrendingUp className="w-8 h-8 text-green-200" />
          </div>
        </div>

        <div className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm font-medium">Avg Response Time</p>
              <p className="text-3xl font-bold">{data.avgResponseTime.toFixed(0)}ms</p>
            </div>
            <Clock className="w-8 h-8 text-purple-200" />
          </div>
        </div>

        <div className="bg-gradient-to-r from-orange-500 to-orange-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-orange-100 text-sm font-medium">Avg Cost per Enhancement</p>
              <p className="text-3xl font-bold">
                ${data.totalEnhancements > 0 ? (data.totalCost / data.totalEnhancements).toFixed(3) : '0.000'}
              </p>
            </div>
            <Zap className="w-8 h-8 text-orange-200" />
          </div>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Provider Distribution */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">
            AI Provider Usage
          </h3>
          <div className="space-y-4">
            {data.topProviders.slice(0, 5).map((provider, index) => {
              const percentage = (provider.count / data.totalEnhancements) * 100;
              const colors = [
                'bg-blue-500',
                'bg-green-500', 
                'bg-purple-500',
                'bg-orange-500',
                'bg-red-500'
              ];
              
              return (
                <div key={provider.provider} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {provider.provider}
                    </span>
                    <div className="text-right">
                      <span className="text-slate-600 dark:text-slate-400">
                        {provider.count} uses
                      </span>
                      <span className="text-slate-500 dark:text-slate-500 ml-2">
                        (${provider.cost.toFixed(2)})
                      </span>
                    </div>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full ${colors[index % colors.length]}`}
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Usage Timeline */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">
            Usage Timeline (Last 7 Days)
          </h3>
          <div className="space-y-3">
            {data.enhancementsByDate.slice(-7).map((day) => {
              const maxCount = Math.max(...data.enhancementsByDate.map(d => d.count));
              const percentage = maxCount > 0 ? (day.count / maxCount) * 100 : 0;
              
              return (
                <div key={day.date} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      {formatDate(day.date)}
                    </span>
                    <div className="text-right">
                      <span className="text-slate-600 dark:text-slate-400">
                        {day.count} enhancements
                      </span>
                      <span className="text-slate-500 dark:text-slate-500 ml-2">
                        (${day.cost.toFixed(2)})
                      </span>
                    </div>
                  </div>
                  <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                    <div
                      className="h-2 rounded-full bg-gradient-to-r from-blue-500 to-purple-500"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Component Breakdown */}
      <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700">
        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">
          Prompt Component Analysis
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {data.componentBreakdown.map((component, index) => {
            const usagePercentage = data.totalEnhancements > 0 
              ? (component.usage / data.totalEnhancements) * 100 
              : 0;
            
            const colors = [
              'from-blue-500 to-blue-600',
              'from-green-500 to-green-600',
              'from-purple-500 to-purple-600',
              'from-orange-500 to-orange-600',
              'from-red-500 to-red-600'
            ];

            return (
              <div 
                key={component.component}
                className={`bg-gradient-to-r ${colors[index % colors.length]} rounded-lg p-4 text-white`}
              >
                <h4 className="font-medium text-sm mb-2">{component.component}</h4>
                <div className="space-y-1">
                  <div className="text-2xl font-bold">
                    {component.avgLength.toFixed(0)}
                  </div>
                  <div className="text-xs opacity-90">avg chars</div>
                  <div className="text-xs opacity-75">
                    {usagePercentage.toFixed(0)}% usage
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Recent Activity Summary */}
      <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700">
        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">
          Summary Insights
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="text-3xl font-bold text-blue-600 dark:text-blue-400 mb-2">
              {data.topProviders[0]?.provider || 'N/A'}
            </div>
            <div className="text-sm text-slate-600 dark:text-slate-400">
              Most Used Provider
            </div>
          </div>
          
          <div className="text-center">
            <div className="text-3xl font-bold text-green-600 dark:text-green-400 mb-2">
              {data.enhancementsByDate.length > 0 
                ? Math.max(...data.enhancementsByDate.map(d => d.count))
                : 0}
            </div>
            <div className="text-sm text-slate-600 dark:text-slate-400">
              Peak Daily Usage
            </div>
          </div>
          
          <div className="text-center">
            <div className="text-3xl font-bold text-purple-600 dark:text-purple-400 mb-2">
              {data.componentBreakdown.length > 0
                ? data.componentBreakdown.reduce((max, comp) => 
                    comp.usage > max.usage ? comp : max
                  ).component
                : 'N/A'}
            </div>
            <div className="text-sm text-slate-600 dark:text-slate-400">
              Most Used Component
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export { PromptEnhancementDashboard };
