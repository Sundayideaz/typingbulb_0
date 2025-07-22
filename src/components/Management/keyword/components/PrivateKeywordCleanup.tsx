import React, { useState, useCallback } from 'react';
import { Trash2, Search, AlertTriangle, CheckCircle } from 'lucide-react';
import { 
  performComprehensivePrivateKeywordCleanup,
  previewPrivateKeywordCleanup
} from '../../../../utils/privateKeywordCleanup';
import { Keyword } from '../types';
import { Project } from '../../../../types';

interface PrivateKeywordCleanupProps {
  keywords: Keyword[];
  currentProject: Project | null;
  updateProject: (projectId: string, updates: Partial<Project>) => Promise<boolean>;
  onCleanupComplete: () => void;
}

interface CleanupReport {
  totalKeywordsScanned: number;
  privateKeywordsFound: number;
  privateKeywordsRemoved: number;
  categoriesAffected: string[];
  removedKeywords: string[];
}

export const PrivateKeywordCleanup: React.FC<PrivateKeywordCleanupProps> = ({
  keywords,
  currentProject,
  updateProject,
  onCleanupComplete
}) => {
  const [isScanning, setIsScanning] = useState(false);
  const [isCleaning, setIsCleaning] = useState(false);
  const [scanResults, setScanResults] = useState<{
    privateKeywords: Keyword[];
    affectedCategories: string[];
    summary: string;
  } | null>(null);
  const [cleanupResults, setCleanupResults] = useState<{
    settingsReport: CleanupReport;
    localStorageReport: CleanupReport;
    totalRemoved: number;
  } | null>(null);

  const handleScanForPrivateKeywords = useCallback(() => {
    setIsScanning(true);
    
    try {
      const results = previewPrivateKeywordCleanup(keywords);
      setScanResults(results);
      
      console.log('🔍 Private keyword scan results:', results);
    } catch (error) {
      console.error('❌ Error scanning for private keywords:', error);
    } finally {
      setIsScanning(false);
    }
  }, [keywords]);

  const handleCleanupPrivateKeywords = useCallback(async () => {
    if (!scanResults || scanResults.privateKeywords.length === 0) {
      return;
    }

    setIsCleaning(true);
    
    try {
      const results = await performComprehensivePrivateKeywordCleanup(
        currentProject,
        async (projectId: string, updates: Partial<Project>) => {
          await updateProject(projectId, updates);
        }
      );
      
      setCleanupResults(results);
      
      // Notify parent component that cleanup is complete
      onCleanupComplete();
      
      console.log('✅ Private keyword cleanup completed:', results);
    } catch (error) {
      console.error('❌ Error during private keyword cleanup:', error);
    } finally {
      setIsCleaning(false);
    }
  }, [scanResults, currentProject, updateProject, onCleanupComplete]);

  return (
    <div className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <Trash2 className="h-5 w-5 text-red-600" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
            Private Keyword Cleanup
          </h3>
        </div>
        <button
          onClick={handleScanForPrivateKeywords}
          disabled={isScanning}
          className="flex items-center space-x-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <Search className="h-4 w-4" />
          <span>{isScanning ? 'Scanning...' : 'Scan for Private Keywords'}</span>
        </button>
      </div>

      <div className="text-sm text-gray-600 dark:text-gray-400 mb-4">
        <p>
          This tool helps identify and remove keywords containing "Private" that may have been 
          imported accidentally. The GICS import should have excluded these, but this provides 
          a safety check.
        </p>
      </div>

      {/* Scan Results */}
      {scanResults && (
        <div className="mb-4 p-4 border border-gray-200 dark:border-gray-600 rounded-lg bg-gray-50 dark:bg-gray-700">
          <div className="flex items-center space-x-2 mb-3">
            {scanResults.privateKeywords.length > 0 ? (
              <AlertTriangle className="h-5 w-5 text-yellow-600" />
            ) : (
              <CheckCircle className="h-5 w-5 text-green-600" />
            )}
            <h4 className="font-medium text-gray-900 dark:text-gray-100">
              Scan Results
            </h4>
          </div>
          
          <p className="text-sm text-gray-700 dark:text-gray-300 mb-3">
            {scanResults.summary}
          </p>

          {scanResults.privateKeywords.length > 0 && (
            <>
              <div className="mb-3">
                <h5 className="text-sm font-medium text-gray-800 dark:text-gray-200 mb-2">
                  Private Keywords Found:
                </h5>
                <div className="flex flex-wrap gap-2">
                  {scanResults.privateKeywords.slice(0, 10).map((keyword, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-2 py-1 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 text-xs rounded"
                    >
                      {keyword.text}
                    </span>
                  ))}
                  {scanResults.privateKeywords.length > 10 && (
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      ... and {scanResults.privateKeywords.length - 10} more
                    </span>
                  )}
                </div>
              </div>

              <div className="mb-4">
                <h5 className="text-sm font-medium text-gray-800 dark:text-gray-200 mb-2">
                  Affected Categories: {scanResults.affectedCategories.length}
                </h5>
                <div className="text-xs text-gray-600 dark:text-gray-400">
                  {scanResults.affectedCategories.join(', ')}
                </div>
              </div>

              <button
                onClick={handleCleanupPrivateKeywords}
                disabled={isCleaning}
                className="flex items-center space-x-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Trash2 className="h-4 w-4" />
                <span>
                  {isCleaning 
                    ? 'Cleaning up...' 
                    : `Remove ${scanResults.privateKeywords.length} Private Keywords`
                  }
                </span>
              </button>
            </>
          )}
        </div>
      )}

      {/* Cleanup Results */}
      {cleanupResults && (
        <div className="p-4 border border-green-200 dark:border-green-600 rounded-lg bg-green-50 dark:bg-green-900/20">
          <div className="flex items-center space-x-2 mb-3">
            <CheckCircle className="h-5 w-5 text-green-600" />
            <h4 className="font-medium text-gray-900 dark:text-gray-100">
              Cleanup Complete
            </h4>
          </div>
          
          <div className="text-sm text-gray-700 dark:text-gray-300 space-y-2">
            <p>
              <strong>Total Removed:</strong> {cleanupResults.totalRemoved} private keywords
            </p>
            <p>
              <strong>From Project Settings:</strong> {cleanupResults.settingsReport.privateKeywordsRemoved} keywords
            </p>
            <p>
              <strong>From Local Storage:</strong> {cleanupResults.localStorageReport.privateKeywordsRemoved} keywords
            </p>
            
            {cleanupResults.settingsReport.removedKeywords.length > 0 && (
              <div className="mt-3">
                <p className="font-medium">Removed Keywords:</p>
                <div className="flex flex-wrap gap-1 mt-1">
                  {cleanupResults.settingsReport.removedKeywords.map((keyword, index) => (
                    <span
                      key={index}
                      className="inline-flex items-center px-2 py-1 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 text-xs rounded line-through"
                    >
                      {keyword}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
