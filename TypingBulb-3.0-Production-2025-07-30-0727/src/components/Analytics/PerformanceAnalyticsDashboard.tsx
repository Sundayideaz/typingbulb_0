import React, { useMemo } from 'react';
import { Clock, Zap, ArrowDown, ArrowUp, AlertTriangle } from 'lucide-react';

// Define the interface for the analytics data
interface AnalyticsData {
  totalEnhancements: number;
  totalCost: number;
  avgResponseTime: number;
  enhancementsByDate: Array<{
    date: string;
    count: number;
    cost: number;
    avgResponseTime: number;
  }>;
  topProviders: Array<{
    provider: string;
    count: number;
    cost: number;
    avgResponseTime: number;
  }>;
  componentBreakdown: Array<{
    component: string;
    avgLength: number;
    usage: number;
  }>;
}

interface PerformanceDashboardProps {
  data: AnalyticsData;
}

export const PerformanceAnalyticsDashboard: React.FC<PerformanceDashboardProps> = ({ data }) => {
  const formatResponseTime = (ms: number) => {
    if (ms < 1000) {
      return `${ms.toFixed(0)}ms`;
    } else {
      return `${(ms / 1000).toFixed(2)}s`;
    }
  };

  const getPerformanceStatus = (responseTime: number) => {
    if (responseTime < 1000) {
      return {
        status: 'Excellent',
        color: 'text-green-500',
        bgColor: 'bg-green-100 dark:bg-green-900/20',
        icon: Zap,
      };
    } else if (responseTime < 3000) {
      return {
        status: 'Good',
        color: 'text-yellow-500',
        bgColor: 'bg-yellow-100 dark:bg-yellow-900/20',
        icon: Clock,
      };
    } else {
      return {
        status: 'Needs Improvement',
        color: 'text-red-500',
        bgColor: 'bg-red-100 dark:bg-red-900/20',
        icon: AlertTriangle,
      };
    }
  };

  const chartData = useMemo(() => {
    // Process provider data
    const providerData = data.topProviders?.map((item) => ({
      name: item.provider,
      responseTime: item.avgResponseTime || 0,
      count: item.count,
    })).sort((a, b) => b.count - a.count) || [];

    // Calculate performance categories
    const performanceCategories = [
      { name: 'Fast (<1s)', value: 0, color: '#10B981' },
      { name: 'Medium (1-3s)', value: 0, color: '#F59E0B' },
      { name: 'Slow (>3s)', value: 0, color: '#EF4444' },
    ];

    // Count enhancements in each performance category
    data.enhancementsByDate?.forEach((day) => {
      if (day.avgResponseTime < 1000) {
        performanceCategories[0].value += day.count;
      } else if (day.avgResponseTime < 3000) {
        performanceCategories[1].value += day.count;
      } else {
        performanceCategories[2].value += day.count;
      }
    });

    return {
      providerData,
      performanceCategories,
    };
  }, [data]);

  const performanceStatus = getPerformanceStatus(data.avgResponseTime || 0);
  const StatusIcon = performanceStatus.icon;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-200">
          Performance Analytics
        </h2>
        <div className="text-sm text-slate-500 dark:text-slate-400">
          Based on {data.totalEnhancements} prompt enhancements
        </div>
      </div>

      {/* Performance Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Average Response Time */}
        <div className={`p-6 rounded-lg border border-slate-200 dark:border-slate-700 ${performanceStatus.bgColor}`}>
          <div className="flex flex-col">
            <div className="flex items-center gap-2 mb-2">
              <StatusIcon className={`w-5 h-5 ${performanceStatus.color}`} />
              <h3 className="font-medium text-slate-700 dark:text-slate-300">
                Average Response Time
              </h3>
            </div>
            <div className="flex items-baseline">
              <span className="text-3xl font-bold text-slate-900 dark:text-white">
                {formatResponseTime(data.avgResponseTime || 0)}
              </span>
            </div>
          </div>
          <div className="mt-4 text-sm">
            <span className={`font-medium ${performanceStatus.color}`}>
              {performanceStatus.status}
            </span>
            <span className="text-slate-600 dark:text-slate-400 ml-1">
              performance
            </span>
          </div>
        </div>

        {/* Simple Stats */}
        <div className="p-6 rounded-lg border border-slate-200 dark:border-slate-700">
          <div className="mb-4">
            <h3 className="font-medium text-slate-700 dark:text-slate-300 mb-2">
              Performance Breakdown
            </h3>
            <div className="space-y-2">
              {chartData.performanceCategories.map((category) => (
                <div key={category.name} className="flex items-center justify-between">
                  <div className="flex items-center">
                    <div
                      className="w-3 h-3 rounded-full mr-2"
                      style={{ backgroundColor: category.color }}
                    ></div>
                    <span className="text-sm text-slate-600 dark:text-slate-400">
                      {category.name}
                    </span>
                  </div>
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    {category.value} ({Math.round((category.value / data.totalEnhancements) * 100)}%)
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Response Time Trend */}
        <div className="p-6 rounded-lg border border-slate-200 dark:border-slate-700">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-slate-700 dark:text-slate-300">
              Response Time Trend
            </h3>
            {data.avgResponseTime && data.avgResponseTime < 2000 ? (
              <ArrowDown className="w-5 h-5 text-green-500" />
            ) : (
              <ArrowUp className="w-5 h-5 text-yellow-500" />
            )}
          </div>
          <div className="text-sm text-slate-500 dark:text-slate-400 mb-2">
            <p>Average response time: {formatResponseTime(data.avgResponseTime || 0)}</p>
          </div>
        </div>
      </div>

      {/* Provider Performance */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-lg border border-slate-200 dark:border-slate-700">
          <h3 className="text-lg font-medium text-slate-700 dark:text-slate-300 mb-4">
            Provider Response Times
          </h3>
          <div className="space-y-3">
            {chartData.providerData.slice(0, 5).map((provider) => (
              <div key={provider.name} className="flex flex-col">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-sm text-slate-600 dark:text-slate-400">
                    {provider.name}
                  </span>
                  <span className="text-sm font-medium text-slate-700 dark:text-slate-300">
                    {formatResponseTime(provider.responseTime)}
                  </span>
                </div>
                <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2">
                  <div
                    className="bg-blue-500 h-2 rounded-full"
                    style={{
                      width: `${Math.min(100, (provider.responseTime / 5000) * 100)}%`,
                    }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="p-6 rounded-lg border border-slate-200 dark:border-slate-700">
          <h3 className="text-lg font-medium text-slate-700 dark:text-slate-300 mb-4">
            Performance Categories
          </h3>
          <div className="flex flex-wrap items-center justify-center p-4">
            {chartData.performanceCategories.map((entry, index) => (
              <div key={`cell-${index}`} className="flex items-center mr-6 mb-3">
                <div
                  className="w-4 h-4 rounded-full mr-2"
                  style={{ backgroundColor: entry.color }}
                ></div>
                <span className="text-sm text-slate-600 dark:text-slate-400">
                  {entry.name}: {entry.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recommendations */}
      <div className="p-6 rounded-lg border border-slate-200 dark:border-slate-700">
        <h3 className="text-lg font-medium text-slate-700 dark:text-slate-300 mb-4">
          Performance Recommendations
        </h3>
        <div className="space-y-4">
          {data.avgResponseTime > 2000 && (
            <div className="flex items-start space-x-3">
              <AlertTriangle className="w-5 h-5 text-yellow-500 mt-0.5" />
              <div>
                <h4 className="font-medium text-slate-700 dark:text-slate-300">
                  High Response Times
                </h4>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Your average response time is {formatResponseTime(data.avgResponseTime)}. Consider using faster AI providers or optimizing your prompts.
                </p>
              </div>
            </div>
          )}
          {chartData.providerData.some(p => p.responseTime > 3000) && (
            <div className="flex items-start space-x-3">
              <Clock className="w-5 h-5 text-blue-500 mt-0.5" />
              <div>
                <h4 className="font-medium text-slate-700 dark:text-slate-300">
                  Provider Optimization
                </h4>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Some providers are significantly slower than others. Consider standardizing on the faster providers for better performance.
                </p>
              </div>
            </div>
          )}
          {data.avgResponseTime < 1000 && (
            <div className="flex items-start space-x-3">
              <Zap className="w-5 h-5 text-green-500 mt-0.5" />
              <div>
                <h4 className="font-medium text-slate-700 dark:text-slate-300">
                  Excellent Performance
                </h4>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Your system is performing very well with an average response time under 1 second. Keep up the good work!
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
