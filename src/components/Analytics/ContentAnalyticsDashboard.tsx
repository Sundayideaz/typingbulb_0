import React from 'react';
import { FileText, Target, Layers, BookOpen, Settings } from 'lucide-react';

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

const ContentAnalyticsDashboard: React.FC<Props> = ({ data }) => {
  const totalChars = data.componentBreakdown.reduce((sum, comp) => sum + (comp.avgLength * comp.usage), 0);
  const mostUsedComponent = data.componentBreakdown.reduce((max, comp) => 
    comp.usage > max.usage ? comp : max, { component: 'N/A', usage: 0, avgLength: 0 }
  );
  const longestComponent = data.componentBreakdown.reduce((max, comp) => 
    comp.avgLength > max.avgLength ? comp : max, { component: 'N/A', usage: 0, avgLength: 0 }
  );

  const componentIcons = {
    'Key Concepts': Target,
    'Formatting': Settings,
    'Structure': Layers,
    'Requirements': FileText,
    'Sources': BookOpen
  };

  return (
    <div className="space-y-6">
      {/* Content Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-r from-blue-500 to-blue-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-blue-100 text-sm font-medium">Total Characters</p>
              <p className="text-3xl font-bold">{totalChars.toLocaleString()}</p>
            </div>
            <FileText className="w-8 h-8 text-blue-200" />
          </div>
        </div>

        <div className="bg-gradient-to-r from-green-500 to-green-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-green-100 text-sm font-medium">Avg Enhancement Length</p>
              <p className="text-3xl font-bold">
                {data.totalEnhancements > 0 ? Math.round(totalChars / data.totalEnhancements) : 0}
              </p>
            </div>
            <Layers className="w-8 h-8 text-green-200" />
          </div>
        </div>

        <div className="bg-gradient-to-r from-purple-500 to-purple-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-purple-100 text-sm font-medium">Most Used Component</p>
              <p className="text-lg font-bold">{mostUsedComponent.component}</p>
              <p className="text-sm text-purple-200">{mostUsedComponent.usage} uses</p>
            </div>
            <Target className="w-8 h-8 text-purple-200" />
          </div>
        </div>

        <div className="bg-gradient-to-r from-orange-500 to-orange-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-orange-100 text-sm font-medium">Longest Component</p>
              <p className="text-lg font-bold">{longestComponent.component}</p>
              <p className="text-sm text-orange-200">{Math.round(longestComponent.avgLength)} chars</p>
            </div>
            <BookOpen className="w-8 h-8 text-orange-200" />
          </div>
        </div>
      </div>

      {/* Component Usage Analysis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">
            Component Usage Frequency
          </h3>
          <div className="space-y-4">
            {data.componentBreakdown
              .sort((a, b) => b.usage - a.usage)
              .map((component, index) => {
                const usagePercentage = data.totalEnhancements > 0 
                  ? (component.usage / data.totalEnhancements) * 100 
                  : 0;
                
                const colors = [
                  'bg-blue-500',
                  'bg-green-500', 
                  'bg-purple-500',
                  'bg-orange-500',
                  'bg-red-500'
                ];
                
                const Icon = componentIcons[component.component as keyof typeof componentIcons] || FileText;
                
                return (
                  <div key={component.component} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Icon className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {component.component}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {component.usage}
                        </span>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {usagePercentage.toFixed(1)}% of enhancements
                        </div>
                      </div>
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-3">
                      <div
                        className={`h-3 rounded-full ${colors[index % colors.length]}`}
                        style={{ width: `${usagePercentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        </div>

        {/* Component Length Analysis */}
        <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700">
          <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">
            Average Component Length
          </h3>
          <div className="space-y-4">
            {data.componentBreakdown
              .sort((a, b) => b.avgLength - a.avgLength)
              .map((component, index) => {
                const maxLength = Math.max(...data.componentBreakdown.map(c => c.avgLength));
                const lengthPercentage = maxLength > 0 ? (component.avgLength / maxLength) * 100 : 0;
                
                const colors = [
                  'bg-indigo-500',
                  'bg-pink-500', 
                  'bg-teal-500',
                  'bg-yellow-500',
                  'bg-cyan-500'
                ];
                
                const Icon = componentIcons[component.component as keyof typeof componentIcons] || FileText;
                
                return (
                  <div key={component.component} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Icon className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          {component.component}
                        </span>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-slate-800 dark:text-slate-200">
                          {Math.round(component.avgLength)}
                        </span>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          characters avg
                        </div>
                      </div>
                    </div>
                    <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-3">
                      <div
                        className={`h-3 rounded-full ${colors[index % colors.length]}`}
                        style={{ width: `${lengthPercentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      </div>

      {/* Component Efficiency Matrix */}
      <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700">
        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">
          Component Efficiency Matrix
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {data.componentBreakdown.map((component, index) => {
            const usagePercentage = data.totalEnhancements > 0 
              ? (component.usage / data.totalEnhancements) * 100 
              : 0;
            const efficiency = component.usage > 0 ? component.avgLength / component.usage : 0;
            
            const colors = [
              'from-blue-500 to-blue-600',
              'from-green-500 to-green-600',
              'from-purple-500 to-purple-600',
              'from-orange-500 to-orange-600',
              'from-red-500 to-red-600'
            ];

            const Icon = componentIcons[component.component as keyof typeof componentIcons] || FileText;

            return (
              <div 
                key={component.component}
                className={`bg-gradient-to-r ${colors[index % colors.length]} rounded-lg p-4 text-white`}
              >
                <div className="flex items-center space-x-2 mb-3">
                  <Icon className="w-5 h-5" />
                  <h4 className="font-medium text-sm">{component.component}</h4>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="opacity-90">Usage:</span>
                    <span className="font-bold">{usagePercentage.toFixed(0)}%</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="opacity-90">Avg Length:</span>
                    <span className="font-bold">{Math.round(component.avgLength)}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="opacity-90">Efficiency:</span>
                    <span className="font-bold">{efficiency.toFixed(1)}</span>
                  </div>
                  <div className="mt-2 pt-2 border-t border-white/20">
                    <div className="text-xs opacity-75">
                      {usagePercentage > 75 ? 'High Usage' : 
                       usagePercentage > 50 ? 'Medium Usage' : 'Low Usage'}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Content Quality Insights */}
      <div className="bg-white dark:bg-slate-800 rounded-xl p-6 border border-slate-200 dark:border-slate-700">
        <h3 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">
          Content Quality Insights
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-800">
            <div className="text-3xl font-bold text-blue-600 dark:text-blue-400 mb-2">
              {data.componentBreakdown.filter(c => c.usage > 0).length}
            </div>
            <div className="text-sm text-slate-600 dark:text-slate-400 mb-2">
              Active Components
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-500">
              out of {data.componentBreakdown.length} total
            </div>
          </div>
          
          <div className="text-center p-4 bg-green-50 dark:bg-green-900/20 rounded-lg border border-green-200 dark:border-green-800">
            <div className="text-3xl font-bold text-green-600 dark:text-green-400 mb-2">
              {data.componentBreakdown.length > 0 
                ? Math.round(data.componentBreakdown.reduce((sum, c) => sum + c.usage, 0) / data.componentBreakdown.length)
                : 0}
            </div>
            <div className="text-sm text-slate-600 dark:text-slate-400 mb-2">
              Avg Component Usage
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-500">
              per component type
            </div>
          </div>
          
          <div className="text-center p-4 bg-purple-50 dark:bg-purple-900/20 rounded-lg border border-purple-200 dark:border-purple-800">
            <div className="text-3xl font-bold text-purple-600 dark:text-purple-400 mb-2">
              {data.componentBreakdown.length > 0 
                ? Math.round(data.componentBreakdown.reduce((sum, c) => sum + c.avgLength, 0) / data.componentBreakdown.length)
                : 0}
            </div>
            <div className="text-sm text-slate-600 dark:text-slate-400 mb-2">
              Avg Component Length
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-500">
              characters per component
            </div>
          </div>
        </div>

        {/* Recommendations */}
        <div className="mt-6 p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
          <h4 className="font-medium text-yellow-800 dark:text-yellow-200 mb-2">
            Content Optimization Recommendations
          </h4>
          <ul className="text-sm text-yellow-700 dark:text-yellow-300 space-y-1">
            {data.componentBreakdown.some(c => c.usage < data.totalEnhancements * 0.5) && (
              <li>• Consider increasing usage of underutilized components for more comprehensive enhancements</li>
            )}
            {data.componentBreakdown.some(c => c.avgLength > 500) && (
              <li>• Some components are quite lengthy - consider breaking them into smaller, focused sections</li>
            )}
            {data.componentBreakdown.filter(c => c.usage > 0).length < 3 && (
              <li>• Try using more component types to create richer, more detailed prompt enhancements</li>
            )}
            <li>• Most effective component: {mostUsedComponent.component} - consider this as a template for others</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export { ContentAnalyticsDashboard };
