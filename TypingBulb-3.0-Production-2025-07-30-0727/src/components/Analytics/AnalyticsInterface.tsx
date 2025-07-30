import React, { useState, useEffect, useCallback } from 'react';
import { useProjectManager } from '../../hooks/useProjectManager';
import { supabase } from '../../utils/supabase';
import { PromptEnhancementDashboard } from './PromptEnhancementDashboard';
import { CostAnalyticsDashboard } from './CostAnalyticsDashboard';
import { ContentAnalyticsDashboard } from './ContentAnalyticsDashboard';
import { PerformanceAnalyticsDashboard } from './PerformanceAnalyticsDashboard';
import { BarChart3, DollarSign, FileText, TrendingUp } from 'lucide-react';
import { AnalyticsData, EnhancementData, ComponentField, TabType, TabConfig } from './types';

const AnalyticsInterface: React.FC = () => {
  const { currentProject } = useProjectManager();
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>('overview');

  const loadAnalyticsData = useCallback(async () => {
    if (!currentProject?.id) return;

    setLoading(true);
    try {
      // Load analytics data from existing prompt_enhancements table
      const { data: enhancementData, error } = await supabase
        .from('prompt_enhancements')
        .select('*')
        .eq('user_id', (await supabase.auth.getUser()).data.user?.id);

      if (error) throw error;

      // Process data for analytics
      const processedData: AnalyticsData = {
        totalEnhancements: enhancementData?.length || 0,
        totalCost: enhancementData?.reduce((sum: number, item: EnhancementData) => sum + (item.estimated_cost || 0), 0) || 0,
        avgResponseTime: enhancementData?.reduce((sum: number, item: EnhancementData) => sum + (item.api_response_time || 0), 0) / (enhancementData?.length || 1) || 0,
        topProviders: [],
        enhancementsByDate: [],
        componentBreakdown: []
      };

      // Calculate provider statistics
      const providerStats = enhancementData?.reduce((acc: Record<string, { count: number; cost: number; totalResponseTime: number }>, item: EnhancementData) => {
        const provider = item.ai_provider || 'Unknown';
        if (!acc[provider]) {
          acc[provider] = { count: 0, cost: 0, totalResponseTime: 0 };
        }
        acc[provider].count++;
        acc[provider].cost += item.estimated_cost || 0;
        acc[provider].totalResponseTime += item.api_response_time || 0;
        return acc;
      }, {} as Record<string, { count: number; cost: number; totalResponseTime: number }>);

      processedData.topProviders = Object.entries(providerStats || {})
        .map(([provider, stats]) => ({
          provider,
          count: (stats as { count: number; cost: number; totalResponseTime: number }).count,
          cost: (stats as { count: number; cost: number; totalResponseTime: number }).cost,
          avgResponseTime: (stats as { count: number; cost: number; totalResponseTime: number }).totalResponseTime / 
                         (stats as { count: number; cost: number; totalResponseTime: number }).count
        }))
        .sort((a, b) => b.count - a.count);

      // Calculate daily statistics
      const dailyStats = enhancementData?.reduce((acc: Record<string, { count: number; cost: number; totalResponseTime: number }>, item: EnhancementData) => {
        const date = new Date(item.created_at).toISOString().split('T')[0];
        if (!acc[date]) {
          acc[date] = { count: 0, cost: 0, totalResponseTime: 0 };
        }
        acc[date].count++;
        acc[date].cost += item.estimated_cost || 0;
        acc[date].totalResponseTime += item.api_response_time || 0;
        return acc;
      }, {} as Record<string, { count: number; cost: number; totalResponseTime: number }>);

      processedData.enhancementsByDate = Object.entries(dailyStats || {})
        .map(([date, stats]) => ({
          date,
          count: (stats as { count: number; cost: number; totalResponseTime: number }).count,
          cost: (stats as { count: number; cost: number; totalResponseTime: number }).cost,
          avgResponseTime: (stats as { count: number; cost: number; totalResponseTime: number }).totalResponseTime / 
                         (stats as { count: number; cost: number; totalResponseTime: number }).count
        }))
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

      // Calculate component breakdown
      const components: ComponentField[] = [
        { name: 'Key Concepts', field: 'key_concepts_section_length' },
        { name: 'Formatting', field: 'formatting_instructions_length' },
        { name: 'Structure', field: 'structure_template_length' },
        { name: 'Requirements', field: 'response_requirements_length' },
        { name: 'Sources', field: 'sources_template_length' }
      ];

      processedData.componentBreakdown = components.map(comp => ({
        component: comp.name,
        avgLength: enhancementData?.reduce((sum: number, item: EnhancementData) => sum + (item[comp.field] as number || 0), 0) / (enhancementData?.length || 1) || 0,
        usage: enhancementData?.filter((item: EnhancementData) => (item[comp.field] as number || 0) > 0).length || 0
      }));

      setAnalyticsData(processedData);
    } catch (error) {
      console.error('Error loading analytics data:', error);
    } finally {
      setLoading(false);
    }
  }, [currentProject?.id]);

  useEffect(() => {
    if (currentProject?.id) {
      loadAnalyticsData();
    }
  }, [currentProject?.id, loadAnalyticsData]);

  const tabs: TabConfig[] = [
    { id: 'overview', name: 'Overview', icon: BarChart3, description: 'General analytics' },
    { id: 'cost', name: 'Cost Analysis', icon: DollarSign, description: 'AI usage costs' },
    { id: 'content', name: 'Content Analysis', icon: FileText, description: 'Prompt components' },
    { id: 'performance', name: 'Performance', icon: TrendingUp, description: 'Response times' }
  ];

  if (!currentProject) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center">
          <BarChart3 className="w-16 h-16 text-slate-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-slate-600 dark:text-slate-300 mb-2">
            No Project Selected
          </h3>
          <p className="text-slate-500 dark:text-slate-400">
            Please select a project to view analytics
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-white dark:bg-slate-900">
      {/* Header */}
      <div className="border-b border-slate-200 dark:border-slate-700 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 dark:text-slate-200">
              Analytics Dashboard
            </h1>
            <p className="text-slate-600 dark:text-slate-400 mt-1">
              Prompt enhancement insights for {currentProject.name}
            </p>
          </div>
          
          {analyticsData && (
            <div className="flex items-center space-x-6 text-sm">
              <div className="text-center">
                <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                  {analyticsData.totalEnhancements}
                </div>
                <div className="text-slate-500 dark:text-slate-400">Enhancements</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-green-600 dark:text-green-400">
                  ${analyticsData.totalCost.toFixed(2)}
                </div>
                <div className="text-slate-500 dark:text-slate-400">Total Cost</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                  {analyticsData.avgResponseTime.toFixed(0)}ms
                </div>
                <div className="text-slate-500 dark:text-slate-400">Avg Response</div>
              </div>
            </div>
          )}
        </div>

        {/* Tab Navigation */}
        <div className="flex space-x-1 mt-6">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all ${
                  isActive
                    ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4" />
                <div className="text-left">
                  <div className="font-medium text-sm">{tab.name}</div>
                  <div className="text-xs opacity-75">{tab.description}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto">
        {loading ? (
          <div className="h-full flex items-center justify-center">
            <div className="text-center">
              <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-slate-600 dark:text-slate-400">Loading analytics...</p>
            </div>
          </div>
        ) : analyticsData ? (
          <div className="p-6">
            {activeTab === 'overview' && (
              <PromptEnhancementDashboard data={analyticsData} />
            )}
            {activeTab === 'cost' && (
              <CostAnalyticsDashboard data={analyticsData} />
            )}
            {activeTab === 'content' && (
              <ContentAnalyticsDashboard data={analyticsData} />
            )}
            {activeTab === 'performance' && (
              <PerformanceAnalyticsDashboard data={analyticsData} />
            )}
          </div>
        ) : (
          <div className="h-full flex items-center justify-center">
            <div className="text-center">
              <BarChart3 className="w-16 h-16 text-slate-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-slate-600 dark:text-slate-300 mb-2">
                No Data Available
              </h3>
              <p className="text-slate-500 dark:text-slate-400">
                Start using prompt enhancements to see analytics
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AnalyticsInterface;
