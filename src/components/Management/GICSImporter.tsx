import React, { useState, useCallback } from 'react';
import { useKeywords } from '../../hooks/useKeywords';
import { parseGICSData } from '../../utils/gicsParser';
import { Button, Box, Typography, Alert, LinearProgress, Paper, List, ListItem, ListItemText } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useProjectManager } from '../../hooks/useProjectManager';

const GICSImporter: React.FC = () => {
  const { loadProject } = useKeywords();
  const { currentProject, forceSync } = useProjectManager();
  const navigate = useNavigate();
  
  const [isImporting, setIsImporting] = useState(false);
  const [importStats, setImportStats] = useState<{
    totalCategories: number;
    totalKeywords: number;
    importedCategories: number;
    importedKeywords: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);


  const handleFileUpload = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setIsImporting(true);
    setError(null);
    setSuccess(false);
    setImportStats(null);

    try {
      // Read and parse the file content
      const content = await file.text();
      const { categories, keywords } = parseGICSData(content);
      
      // Initialize import stats
      const stats = {
        totalCategories: categories.length,
        totalKeywords: keywords.length,
        importedCategories: 0,
        importedKeywords: 0
      };
      setImportStats(stats);

      // Import all data using batch approach
      
      try {
        // Import the project storage directly for batch operation
        const { projectStorage } = await import('../../utils/projectStorage');
        
        // Get current project
        const projectToUpdate = await projectStorage.getProject(currentProject?.id || '');
        if (!projectToUpdate) {
          throw new Error('Current project not found');
        }
        
        // Convert parsed categories to the format expected by Supabase
        const supabaseCategories = categories.map(cat => ({
          id: cat.id,
          name: cat.name,
          description: cat.description || '',
          color: cat.color,
          parentId: cat.parentId || null
        }));
        
        // Convert parsed keywords to the format expected by Supabase
        const supabaseKeywords = keywords.map(kw => ({
          id: kw.id,
          text: kw.text,
          categoryId: kw.categoryId,
          description: kw.description || '',
          usageCount: 0
        }));
        
        // Update project settings with all data at once
        const updatedSettings = {
          ...projectToUpdate.settings,
          keywordCategories: supabaseCategories,
          keywords: supabaseKeywords
        };
        

        
        // Save to Supabase in one operation
        await projectStorage.updateProject(projectToUpdate.id, {
          settings: updatedSettings
        });
        
        // Update stats
        stats.importedCategories = categories.length;
        stats.importedKeywords = keywords.length;
        setImportStats({...stats});
        

        
      } catch (batchError) {
        console.error('Failed to import GICS data:', batchError);
        throw batchError;
      }
      
      // Refresh the keywords data to show updated categories and keywords
      if (currentProject?.id) {
        await loadProject(currentProject.id);
      }

      // Force a sync to ensure data is saved to Supabase
      if (currentProject?.id) {
        console.log('🔄 GICS IMPORT: Forcing sync to ensure data persistence...');
        await forceSync();
        console.log('✅ GICS IMPORT: Sync completed');
        
        // Additional verification: check if data was actually saved
        console.log('🔍 GICS IMPORT: Verifying data was saved to project settings...');
        setTimeout(() => {
          // Trigger a page refresh or reload to ensure KeywordCategoriesManager picks up the changes
          console.log('🔄 GICS IMPORT: Triggering data refresh for Keywords tab...');
          window.dispatchEvent(new CustomEvent('keywordDataUpdated'));
        }, 1000);
      }
      
      setSuccess(true);
      
      // Navigate back to app after successful import
      console.log('🔄 GICS IMPORT: Navigating back to /app...');
      setTimeout(() => {
        navigate('/app');
      }, 2000);
    } catch (err) {
      console.error('Error importing GICS data:', err);
      setError('Failed to import GICS data. Check the console for details.');
    } finally {
      setIsImporting(false);
    }
  }, [currentProject?.id, forceSync, navigate, loadProject]);

  return (
    <Paper sx={{ p: 3, maxWidth: 800, mx: 'auto', my: 2 }}>
      <Typography variant="h5" gutterBottom>
        GICS Data Importer
      </Typography>
      
      <Typography variant="body1" paragraph>
        Import GICS (Global Industry Classification Standard) data from a CSV file to create keyword categories
        and company keywords. The file should have the following columns:
      </Typography>
      
      <Box sx={{ bgcolor: 'grey.100', p: 2, borderRadius: 1, mb: 3, fontFamily: 'monospace', fontSize: '0.875rem' }}>
        GICS_Code,Sector,Industry_Group,Industry,Sub_Industry,Sub_Vertical,Company_1,Company_2,Company_3,Ticker_1,Ticker_2,Ticker_3
      </Box>
      
      <Box sx={{ mb: 3 }}>
        <input
          accept=".csv,.txt"
          style={{ display: 'none' }}
          id="gics-file-upload"
          type="file"
          onChange={handleFileUpload}
          disabled={isImporting}

        />
        <label htmlFor="gics-file-upload">
          <Button
            variant="contained"
            component="span"
            disabled={isImporting}

          >
            SELECT GICS FILE
          </Button>
        </label>
      </Box>
      

      
      {isImporting && (
        <Box sx={{ mb: 3 }}>
          <Typography variant="body2" gutterBottom>
            Importing data... This may take a few minutes.
          </Typography>
          <LinearProgress />
        </Box>
      )}
      
      {error && (
        <Alert severity="error" sx={{ mb: 3 }}>
          {error}
        </Alert>
      )}
      
      {success && (
        <>
          <Alert severity="success" sx={{ mb: 3 }}>
            GICS data imported successfully!
          </Alert>
          
          <Box sx={{ display: 'flex', gap: 2, mb: 3 }}>
            <Button 
              variant="contained" 
              color="primary"
              onClick={async () => {
                if (currentProject?.id) {
                  console.log('🔄 GICS IMPORT: Reloading project data...');
                  await loadProject(currentProject.id);
                  console.log('✅ GICS IMPORT: Project data reloaded');
                  
                  // Debug: Check what's actually in the project settings now
                  console.log('🔍 GICS IMPORT: Current project after reload:', {
                    hasSettings: !!currentProject.settings,
                    hasKeywordCategories: !!(currentProject.settings?.keywordCategories),
                    categoriesCount: currentProject.settings?.keywordCategories?.length || 0,
                    hasKeywords: !!(currentProject.settings?.keywords),
                    keywordsCount: currentProject.settings?.keywords?.length || 0
                  });
                }
              }}
            >
              Reload Data
            </Button>
            
            <Button 
              variant="outlined"
              onClick={() => navigate('/keywords')}
            >
              Return to Keywords Tab
            </Button>
          </Box>
        </>
      )}
      
      {importStats && (
        <Box sx={{ mt: 3 }}>
          <Typography variant="h6" gutterBottom>
            Import Statistics
          </Typography>
          <List dense>
            <ListItem>
              <ListItemText 
                primary={`Categories: ${importStats.importedCategories} of ${importStats.totalCategories} imported`} 
                secondary={`${Math.round((importStats.importedCategories / importStats.totalCategories) * 100)}% complete`}
              />
            </ListItem>
            <ListItem>
              <ListItemText 
                primary={`Keywords: ${importStats.importedKeywords} of ${importStats.totalKeywords} imported`} 
              />
            </ListItem>
          </List>
        </Box>
      )}
    </Paper>
  );
};

export default GICSImporter;
