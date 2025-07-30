/**
 * Migration Coordinator for TypingBulb 6.0
 * Orchestrates the migration from legacy JSONB to normalized schema
 */

import { supabase } from '../lib/supabase';
import { EnhancedProjectService } from '../services/enhancedProjectService';
import { EnhancedKeywordService } from '../services/enhancedKeywordService';
import { EnhancedNodeService } from '../services/enhancedNodeService';
import { cacheManager, CacheInvalidator } from './cacheManager';

export interface MigrationStatus {
  phase: 'not_started' | 'schema_check' | 'data_migration' | 'validation' | 'cleanup' | 'completed' | 'error';
  progress: number;
  message: string;
  details?: any;
  error?: string;
  startTime?: Date;
  endTime?: Date;
  migratedProjects?: string[];
  failedProjects?: string[];
}

export interface MigrationOptions {
  validateOnly?: boolean;
  skipBackup?: boolean;
  batchSize?: number;
  dryRun?: boolean;
  projectIds?: string[];
}

export class MigrationCoordinator {
  private projectService: EnhancedProjectService;
  private keywordService: EnhancedKeywordService;
  private nodeService: EnhancedNodeService;
  private status: MigrationStatus;
  private listeners: ((status: MigrationStatus) => void)[] = [];

  constructor() {
    this.projectService = new EnhancedProjectService();
    this.keywordService = new EnhancedKeywordService();
    this.nodeService = new EnhancedNodeService();
    this.status = {
      phase: 'not_started',
      progress: 0,
      message: 'Migration not started'
    };
  }

  /**
   * Add status change listener
   */
  onStatusChange(listener: (status: MigrationStatus) => void): () => void {
    this.listeners.push(listener);
    return () => {
      const index = this.listeners.indexOf(listener);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  /**
   * Get current migration status
   */
  getStatus(): MigrationStatus {
    return { ...this.status };
  }

  /**
   * Update status and notify listeners
   */
  private updateStatus(updates: Partial<MigrationStatus>): void {
    this.status = { ...this.status, ...updates };
    console.log(`🔄 Migration Status: ${this.status.phase} (${this.status.progress}%) - ${this.status.message}`);
    
    this.listeners.forEach(listener => {
      try {
        listener(this.status);
      } catch (error) {
        console.error('Error in migration status listener:', error);
      }
    });
  }

  /**
   * Check if normalized schema exists
   */
  async checkSchemaExists(): Promise<boolean> {
    try {
      const { data, error } = await supabase
        .from('information_schema.tables')
        .select('table_name')
        .eq('table_schema', 'public')
        .in('table_name', ['keyword_categories', 'keywords', 'nodes', 'connections']);

      if (error) throw error;

      const requiredTables = ['keyword_categories', 'keywords', 'nodes', 'connections'];
      const existingTables = data?.map(row => row.table_name) || [];
      
      return requiredTables.every(table => existingTables.includes(table));
    } catch (error) {
      console.error('Error checking schema:', error);
      return false;
    }
  }

  /**
   * Get legacy projects that need migration
   */
  async getLegacyProjects(): Promise<any[]> {
    try {
      const { data, error } = await supabase
        .from('projects')
        .select('id, name, settings, network_state, created_at')
        .not('settings', 'is', null);

      if (error) throw error;

      // Filter projects that have legacy JSONB data
      return (data || []).filter(project => {
        try {
          const settings = typeof project.settings === 'string' 
            ? JSON.parse(project.settings) 
            : project.settings;
          
          return settings && (
            settings.keywordCategories || 
            settings.keywords || 
            settings.layers
          );
        } catch {
          return false;
        }
      });
    } catch (error) {
      console.error('Error getting legacy projects:', error);
      return [];
    }
  }

  /**
   * Run complete migration process
   */
  async runMigration(options: MigrationOptions = {}): Promise<boolean> {
    const startTime = new Date();
    this.updateStatus({
      phase: 'schema_check',
      progress: 0,
      message: 'Starting migration process...',
      startTime,
      migratedProjects: [],
      failedProjects: []
    });

    try {
      // Phase 1: Check schema
      this.updateStatus({
        phase: 'schema_check',
        progress: 10,
        message: 'Checking normalized schema...'
      });

      const schemaExists = await this.checkSchemaExists();
      if (!schemaExists) {
        throw new Error('Normalized schema not found. Please run database migrations first.');
      }

      // Phase 2: Get legacy projects
      this.updateStatus({
        phase: 'data_migration',
        progress: 20,
        message: 'Finding legacy projects...'
      });

      let legacyProjects = await this.getLegacyProjects();
      
      if (options.projectIds) {
        legacyProjects = legacyProjects.filter(p => options.projectIds!.includes(p.id));
      }

      if (legacyProjects.length === 0) {
        this.updateStatus({
          phase: 'completed',
          progress: 100,
          message: 'No legacy projects found to migrate',
          endTime: new Date()
        });
        return true;
      }

      console.log(`📊 Found ${legacyProjects.length} legacy projects to migrate`);

      // Phase 3: Migrate projects
      const batchSize = options.batchSize || 5;
      const migratedProjects: string[] = [];
      const failedProjects: string[] = [];

      for (let i = 0; i < legacyProjects.length; i += batchSize) {
        const batch = legacyProjects.slice(i, i + batchSize);
        const batchProgress = 20 + ((i / legacyProjects.length) * 60);
        
        this.updateStatus({
          progress: batchProgress,
          message: `Migrating batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(legacyProjects.length / batchSize)}...`
        });

        await Promise.allSettled(
          batch.map(async (project) => {
            try {
              await this.migrateProject(project, options.dryRun);
              migratedProjects.push(project.id);
              console.log(`✅ Migrated project: ${project.name} (${project.id})`);
            } catch (error) {
              failedProjects.push(project.id);
              console.error(`❌ Failed to migrate project: ${project.name} (${project.id})`, error);
            }
          })
        );
      }

      // Phase 4: Validation
      this.updateStatus({
        phase: 'validation',
        progress: 85,
        message: 'Validating migrated data...',
        migratedProjects,
        failedProjects
      });

      const validationResults = await this.validateMigration(migratedProjects);

      // Phase 5: Cleanup
      if (!options.dryRun && !options.skipBackup) {
        this.updateStatus({
          phase: 'cleanup',
          progress: 95,
          message: 'Cleaning up cache...'
        });

        // Clear all cache to ensure fresh data
        cacheManager.clear();
      }

      // Completed
      const endTime = new Date();
      const duration = endTime.getTime() - startTime.getTime();
      
      this.updateStatus({
        phase: 'completed',
        progress: 100,
        message: `Migration completed in ${Math.round(duration / 1000)}s. ${migratedProjects.length} projects migrated, ${failedProjects.length} failed.`,
        endTime,
        details: validationResults
      });

      return failedProjects.length === 0;

    } catch (error) {
      this.updateStatus({
        phase: 'error',
        progress: 0,
        message: 'Migration failed',
        error: error instanceof Error ? error.message : 'Unknown error',
        endTime: new Date()
      });
      
      console.error('❌ Migration failed:', error);
      return false;
    }
  }

  /**
   * Migrate a single project
   */
  private async migrateProject(project: any, dryRun = false): Promise<void> {
    console.log(`🔄 Migrating project: ${project.name} (${project.id})`);

    if (dryRun) {
      console.log(`🧪 DRY RUN: Would migrate project ${project.id}`);
      return;
    }

    try {
      // Use the enhanced project service migration function
      await this.projectService.migrateProject(project.id);
      
      // Invalidate cache for this project
      CacheInvalidator.invalidateProject(project.id);
      
    } catch (error) {
      console.error(`❌ Error migrating project ${project.id}:`, error);
      throw error;
    }
  }

  /**
   * Validate migration results
   */
  private async validateMigration(projectIds: string[]): Promise<any> {
    const results = {
      totalProjects: projectIds.length,
      validatedProjects: 0,
      issues: [] as any[]
    };

    for (const projectId of projectIds) {
      try {
        // Check if project exists in new schema
        const project = await this.projectService.getProjectWithAnalytics(projectId);
        if (!project) {
          results.issues.push({
            projectId,
            type: 'missing_project',
            message: 'Project not found in new schema'
          });
          continue;
        }

        // Check categories
        const categories = await this.keywordService.getCategories(projectId);
        
        // Check keywords
        const keywords = await this.keywordService.getKeywords(projectId);
        
        // Check nodes
        const nodes = await this.nodeService.getNodes(projectId);

        console.log(`✅ Validated project ${projectId}: ${categories.length} categories, ${keywords.length} keywords, ${nodes.length} nodes`);
        results.validatedProjects++;

      } catch (error) {
        results.issues.push({
          projectId,
          type: 'validation_error',
          message: error instanceof Error ? error.message : 'Unknown validation error'
        });
      }
    }

    return results;
  }

  /**
   * Rollback migration for a project
   */
  async rollbackProject(projectId: string): Promise<boolean> {
    try {
      console.log(`🔄 Rolling back project: ${projectId}`);

      // Delete normalized data
      await supabase.from('activation_history').delete().eq('project_id', projectId);
      await supabase.from('connections').delete().eq('project_id', projectId);
      await supabase.from('node_keywords').delete().eq('project_id', projectId);
      await supabase.from('node_categories').delete().eq('project_id', projectId);
      await supabase.from('nodes').delete().eq('project_id', projectId);
      await supabase.from('keywords').delete().eq('project_id', projectId);
      await supabase.from('keyword_categories').delete().eq('project_id', projectId);
      await supabase.from('layers').delete().eq('project_id', projectId);

      // Clear cache
      CacheInvalidator.invalidateProject(projectId);

      console.log(`✅ Rolled back project: ${projectId}`);
      return true;

    } catch (error) {
      console.error(`❌ Error rolling back project ${projectId}:`, error);
      return false;
    }
  }

  /**
   * Get migration statistics
   */
  async getMigrationStats(): Promise<any> {
    try {
      const [legacyProjects, migratedProjects] = await Promise.all([
        this.getLegacyProjects(),
        this.getMigratedProjects()
      ]);

      return {
        legacyProjects: legacyProjects.length,
        migratedProjects: migratedProjects.length,
        pendingMigration: legacyProjects.length,
        migrationComplete: legacyProjects.length === 0
      };
    } catch (error) {
      console.error('Error getting migration stats:', error);
      return {
        legacyProjects: 0,
        migratedProjects: 0,
        pendingMigration: 0,
        migrationComplete: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Get projects that have been migrated
   */
  private async getMigratedProjects(): Promise<any[]> {
    try {
      const { data, error } = await supabase
        .from('projects')
        .select('id, name')
        .not('id', 'in', `(${
          (await this.getLegacyProjects()).map(p => `'${p.id}'`).join(',') || "''"
        })`);

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error getting migrated projects:', error);
      return [];
    }
  }

  /**
   * Test migration on a single project (dry run)
   */
  async testMigration(projectId: string): Promise<any> {
    try {
      console.log(`🧪 Testing migration for project: ${projectId}`);

      const legacyProjects = await this.getLegacyProjects();
      const project = legacyProjects.find(p => p.id === projectId);

      if (!project) {
        throw new Error('Project not found or already migrated');
      }

      // Parse legacy data
      const settings = typeof project.settings === 'string' 
        ? JSON.parse(project.settings) 
        : project.settings;

      const networkState = typeof project.network_state === 'string'
        ? JSON.parse(project.network_state)
        : project.network_state;

      return {
        projectId,
        projectName: project.name,
        legacyData: {
          categories: settings?.keywordCategories?.length || 0,
          keywords: settings?.keywords?.length || 0,
          layers: settings?.layers?.length || 0,
          nodes: networkState?.nodes?.length || 0,
          connections: networkState?.connections?.length || 0
        },
        estimatedMigrationTime: this.estimateMigrationTime(settings, networkState),
        potentialIssues: this.identifyPotentialIssues(settings, networkState)
      };

    } catch (error) {
      console.error(`❌ Error testing migration for project ${projectId}:`, error);
      throw error;
    }
  }

  /**
   * Estimate migration time for a project
   */
  private estimateMigrationTime(settings: any, networkState: any): string {
    const categories = settings?.keywordCategories?.length || 0;
    const keywords = settings?.keywords?.length || 0;
    const nodes = networkState?.nodes?.length || 0;
    const connections = networkState?.connections?.length || 0;

    const totalItems = categories + keywords + nodes + connections;
    
    // Rough estimate: 100 items per second
    const estimatedSeconds = Math.max(1, Math.ceil(totalItems / 100));
    
    if (estimatedSeconds < 60) {
      return `${estimatedSeconds} seconds`;
    } else {
      return `${Math.ceil(estimatedSeconds / 60)} minutes`;
    }
  }

  /**
   * Identify potential migration issues
   */
  private identifyPotentialIssues(settings: any, networkState: any): string[] {
    const issues: string[] = [];

    // Check for missing data
    if (!settings?.keywordCategories) {
      issues.push('No keyword categories found');
    }

    if (!settings?.keywords) {
      issues.push('No keywords found');
    }

    if (!networkState?.nodes) {
      issues.push('No nodes found');
    }

    // Check for data integrity issues
    const keywords = settings?.keywords || [];
    const categories = settings?.keywordCategories || [];
    
    const orphanedKeywords = keywords.filter((k: any) => 
      !categories.find((c: any) => c.id === k.categoryId)
    );
    
    if (orphanedKeywords.length > 0) {
      issues.push(`${orphanedKeywords.length} orphaned keywords found`);
    }

    // Check for large datasets
    if (keywords.length > 1000) {
      issues.push('Large keyword dataset may take longer to migrate');
    }

    if ((networkState?.nodes?.length || 0) > 500) {
      issues.push('Large node dataset may take longer to migrate');
    }

    return issues;
  }
}

// Global migration coordinator instance
export const migrationCoordinator = new MigrationCoordinator();

console.log('🔄 Migration Coordinator initialized for TypingBulb 6.0 database migration');
