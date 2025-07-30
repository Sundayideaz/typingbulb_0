import { useState, useCallback } from 'react';
import { KeywordCategory, Keyword, MigrationStatus, KeywordMigrationResult } from '../types';
import { migrateKeywordSystem } from '../../../../utils/keywordMigration';
import { useNetworkState } from '../../../../hooks/useNetworkState';
import { useProjectManager } from '../../../../hooks/useProjectManager';

export function useKeywordMigration() {
  const [migrationStatus, setMigrationStatus] = useState<MigrationStatus>('idle');
  const [migrationMessage, setMigrationMessage] = useState('');
  const [showMigrationButton, setShowMigrationButton] = useState(false);
  
  const { networkState } = useNetworkState();
  const { currentProject, updateProject, forceSync } = useProjectManager();

  const checkMigrationNeeded = useCallback((categories: KeywordCategory[], keywords: Keyword[]) => {
    // Safely check if nodes exist and have length > 0
    const hasNodes = networkState?.nodes && networkState.nodes.length > 0;
    
    // IMPORTANT: Only trigger migration if NO categories exist
    // This prevents automatic restoration of predefined categories
    const needsMigration = categories.length === 0 && keywords.length === 0 && hasNodes === true;
    
    console.log('🔍 MIGRATION CHECK:', {
      existingCategories: categories.length,
      existingKeywords: keywords.length,
      hasNodes: hasNodes,
      needsMigration: needsMigration,
      categoryNames: categories.map(c => c.name)
    });
    
    setShowMigrationButton(needsMigration);
    return needsMigration;
  }, [networkState]);

  const runMigration = useCallback(async (existingCategories: KeywordCategory[] = []): Promise<KeywordMigrationResult | null> => {
    if (!networkState?.nodes || networkState?.nodes.length === 0) {
      setMigrationStatus('error');
      setMigrationMessage('No nodes available for migration');
      setTimeout(() => {
        setMigrationStatus('idle');
        setMigrationMessage('');
      }, 3000);
      return null;
    }

    setMigrationStatus('running');
    setMigrationMessage('Analyzing nodes and extracting keywords...');

    try {
      console.log('🔄 MIGRATION: Starting keyword migration...');
      console.log('🔄 MIGRATION: Processing', networkState?.nodes?.length, 'nodes');
      console.log('🔄 MIGRATION: Existing categories:', existingCategories.length);

      // At this point we've already checked that networkState?.nodes exists
      const migrationResult = migrateKeywordSystem(networkState!.nodes, existingCategories);
      
      console.log('✅ MIGRATION: Migration completed successfully');
      console.log('✅ MIGRATION: Categories created:', migrationResult.summary.categoriesCreated);
      console.log('✅ MIGRATION: Keywords extracted:', migrationResult.summary.keywordsExtracted);
      console.log('✅ MIGRATION: Keywords by category:', migrationResult.summary.keywordsByCategory);

      // Save to Supabase if we have a current project
      if (currentProject?.id) {
        const updatedSettings = {
          ...currentProject.settings,
          keywordCategories: migrationResult.categories,
          keywords: migrationResult.keywords
        };

        await updateProject(currentProject.id, { settings: updatedSettings });
        forceSync();
        console.log('✅ MIGRATION: Results saved to Supabase');
      }

      setMigrationStatus('success');
      setMigrationMessage(
        `Migration completed! Created ${migrationResult.summary.categoriesCreated} categories and extracted ${migrationResult.summary.keywordsExtracted} keywords.`
      );
      setShowMigrationButton(false);

      setTimeout(() => {
        setMigrationStatus('idle');
        setMigrationMessage('');
      }, 5000);

      return migrationResult;
    } catch (error) {
      console.error('❌ MIGRATION: Migration failed:', error);
      setMigrationStatus('error');
      setMigrationMessage('Migration failed. Please try again.');
      
      setTimeout(() => {
        setMigrationStatus('idle');
        setMigrationMessage('');
      }, 5000);
      
      return null;
    }
  }, [networkState, currentProject, updateProject, forceSync]);

  return {
    migrationStatus,
    migrationMessage,
    showMigrationButton,
    checkMigrationNeeded,
    runMigration
  };
}
