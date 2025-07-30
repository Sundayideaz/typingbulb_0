import { LucideIcon } from 'lucide-react';

// Analytics-specific types for prompt enhancement data

export interface EnhancementData {
  id: string;
  user_id: string;
  project_id: string;
  node_id: string;
  original_prompt: string;
  enhanced_prompt: string;
  ai_provider?: string;
  ai_model?: string;
  input_tokens?: number;
  output_tokens?: number;
  total_tokens?: number;
  estimated_cost?: number;
  api_response_time?: number;
  web_search_used?: boolean;
  key_concepts_section_length?: number;
  formatting_instructions_length?: number;
  structure_template_length?: number;
  response_requirements_length?: number;
  sources_template_length?: number;
  created_at: string;
  updated_at: string;
}

export interface AnalyticsData {
  totalEnhancements: number;
  totalCost: number;
  avgResponseTime: number;
  topProviders: Array<{ provider: string; count: number; cost: number; avgResponseTime?: number }>;
  enhancementsByDate: Array<{ date: string; count: number; cost: number; avgResponseTime: number }>;
  componentBreakdown: Array<{ component: string; avgLength: number; usage: number }>;
}

export interface ComponentField {
  name: string;
  field: keyof EnhancementData;
}

export type TabType = 'overview' | 'cost' | 'content' | 'performance';

export interface TabConfig {
  id: TabType;
  name: string;
  icon: LucideIcon;
  description: string;
}
