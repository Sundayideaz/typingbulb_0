/**
 * Utility to clean up "Private" keywords from TypingBulb system
 * 
 * This utility helps remove any keywords that contain "Private" in their text,
 * which were supposed to be excluded during GICS import but may have slipped through.
 */

import { Keyword } from '../components/Management/keyword/types';
import { Project, ProjectSettings } from '../types';

interface CleanupReport {
  totalKeywordsScanned: number;
  privateKeywordsFound: number;
  privateKeywordsRemoved: number;
  categoriesAffected: string[];
  removedKeywords: string[];
}

/**
 * Identifies keywords that contain "Private" in their text
 */
export const findPrivateKeywords = (keywords: Keyword[]): Keyword[] => {
  return keywords.filter(keyword => 
    keyword.text.toLowerCase().includes('private')
  );
};

/**
 * Removes "Private" keywords from a keywords array
 */
export const removePrivateKeywords = (keywords: Keyword[]): {
  cleanedKeywords: Keyword[];
  removedKeywords: Keyword[];
} => {
  const privateKeywords = findPrivateKeywords(keywords);
  const cleanedKeywords = keywords.filter(keyword => 
    !keyword.text.toLowerCase().includes('private')
  );

  return {
    cleanedKeywords,
    removedKeywords: privateKeywords
  };
};

/**
 * Cleans up "Private" keywords from project settings
 */
export const cleanupPrivateKeywordsFromSettings = (settings: ProjectSettings): {
  cleanedSettings: ProjectSettings;
  report: CleanupReport;
} => {
  const report: CleanupReport = {
    totalKeywordsScanned: 0,
    privateKeywordsFound: 0,
    privateKeywordsRemoved: 0,
    categoriesAffected: [],
    removedKeywords: []
  };

  if (!settings || !settings.keywords) {
    return { cleanedSettings: settings, report };
  }

  const keywords = settings.keywords as Keyword[];
  report.totalKeywordsScanned = keywords.length;

  const { cleanedKeywords, removedKeywords } = removePrivateKeywords(keywords);
  
  report.privateKeywordsFound = removedKeywords.length;
  report.privateKeywordsRemoved = removedKeywords.length;
  report.removedKeywords = removedKeywords.map(kw => kw.text);

  // Track which categories were affected
  const affectedCategoryIds = new Set(removedKeywords.map(kw => kw.categoryId).filter(Boolean));
  report.categoriesAffected = Array.from(affectedCategoryIds);

  const cleanedSettings = {
    ...settings,
    keywords: cleanedKeywords
  };

  return { cleanedSettings, report };
};

/**
 * Cleans up "Private" keywords from localStorage
 */
export const cleanupPrivateKeywordsFromLocalStorage = (): CleanupReport => {
  const report: CleanupReport = {
    totalKeywordsScanned: 0,
    privateKeywordsFound: 0,
    privateKeywordsRemoved: 0,
    categoriesAffected: [],
    removedKeywords: []
  };

  try {
    // Check main keywords storage
    const keywordsKey = 'typingbulb_keywords';
    const storedKeywords = localStorage.getItem(keywordsKey);
    
    if (storedKeywords) {
      const keywords = JSON.parse(storedKeywords) as Keyword[];
      report.totalKeywordsScanned = keywords.length;

      const { cleanedKeywords, removedKeywords } = removePrivateKeywords(keywords);
      
      if (removedKeywords.length > 0) {
        report.privateKeywordsFound = removedKeywords.length;
        report.privateKeywordsRemoved = removedKeywords.length;
        report.removedKeywords = removedKeywords.map(kw => kw.text);

        // Track affected categories
        const affectedCategoryIds = new Set(removedKeywords.map(kw => kw.categoryId).filter(Boolean));
        report.categoriesAffected = Array.from(affectedCategoryIds);

        // Update localStorage with cleaned keywords
        localStorage.setItem(keywordsKey, JSON.stringify(cleanedKeywords));
        
        console.log(`🧹 Cleaned up ${removedKeywords.length} private keywords from localStorage`);
        console.log('Removed keywords:', report.removedKeywords);
      }
    }

    return report;
  } catch (error) {
    console.error('Error cleaning up private keywords from localStorage:', error);
    return report;
  }
};

/**
 * Comprehensive cleanup function that handles both project settings and localStorage
 */
export const performComprehensivePrivateKeywordCleanup = async (
  currentProject: Project | null,
  updateProject: (projectId: string, updates: Partial<Project>) => Promise<void>
): Promise<{
  settingsReport: CleanupReport;
  localStorageReport: CleanupReport;
  totalRemoved: number;
}> => {
  console.log('🧹 Starting comprehensive Private keyword cleanup...');

  // Clean up localStorage
  const localStorageReport = cleanupPrivateKeywordsFromLocalStorage();

  // Clean up project settings
  let settingsReport: CleanupReport = {
    totalKeywordsScanned: 0,
    privateKeywordsFound: 0,
    privateKeywordsRemoved: 0,
    categoriesAffected: [],
    removedKeywords: []
  };

  if (currentProject && currentProject.settings) {
    const { cleanedSettings, report } = cleanupPrivateKeywordsFromSettings(currentProject.settings);
    settingsReport = report;

    // Update project if any private keywords were found
    if (report.privateKeywordsRemoved > 0) {
      try {
        await updateProject(currentProject.id, { settings: cleanedSettings });
        console.log(`✅ Updated project settings, removed ${report.privateKeywordsRemoved} private keywords`);
      } catch (error) {
        console.error('❌ Failed to update project settings:', error);
      }
    }
  }

  const totalRemoved = settingsReport.privateKeywordsRemoved + localStorageReport.privateKeywordsRemoved;

  console.log('🎯 Private keyword cleanup complete:');
  console.log(`- Settings: ${settingsReport.privateKeywordsRemoved} removed`);
  console.log(`- LocalStorage: ${localStorageReport.privateKeywordsRemoved} removed`);
  console.log(`- Total: ${totalRemoved} private keywords removed`);

  return {
    settingsReport,
    localStorageReport,
    totalRemoved
  };
};

/**
 * Preview function to show what would be cleaned up without actually doing it
 */
export const previewPrivateKeywordCleanup = (keywords: Keyword[]): {
  privateKeywords: Keyword[];
  affectedCategories: string[];
  summary: string;
} => {
  const privateKeywords = findPrivateKeywords(keywords);
  const affectedCategoryIds = new Set(privateKeywords.map(kw => kw.categoryId).filter(Boolean));
  const affectedCategories = Array.from(affectedCategoryIds);

  const summary = privateKeywords.length > 0 
    ? `Found ${privateKeywords.length} private keywords across ${affectedCategories.length} categories`
    : 'No private keywords found';

  return {
    privateKeywords,
    affectedCategories,
    summary
  };
};
